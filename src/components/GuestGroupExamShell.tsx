import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Loader2,
  LogOut,
  ShieldAlert,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  DEFAULT_SCORING_CONFIG,
  type MockTestDoc,
  type ScoringConfig,
} from '../types/exam';
import {
  canStartGroupRoom,
  computeAuthoritativeRemainingSec,
  type GroupRoomDoc,
} from '../utils/groupTestEngine';
import type { OneTimeGuestSession } from '../utils/guestSession';
import {
  connectGroupRoomWebSocket,
  fetchGroupRoomRemote,
  isGatewayFallbackStatus,
  setGroupReadyRemote,
  submitGroupAttemptRemote,
} from '../storage/groupTestClient';
import {
  fetchGroupRoomFromFirestore,
  mergeFirestoreRoomSnapshot,
  setGroupReadyInFirestore,
  submitGroupAttemptInFirestore,
  subscribeGroupRoomFirestore,
  syncGroupSubmissionToFirestore,
  syncParticipantToFirestore,
} from '../lib/groupRoomFirestore';

const TcsIonTestEngine = lazy(() =>
  import('./TcsIonTestEngine').then((m) => ({ default: m.TcsIonTestEngine }))
);

interface GuestGroupExamShellProps {
  guestSession: OneTimeGuestSession;
  initialRoom: GroupRoomDoc;
  scoringConfig?: ScoringConfig;
  routeBlockedNotice?: string | null;
  onDismissRouteNotice?: () => void;
  onEndGuestSession: () => Promise<void> | void;
}

export const GuestGroupExamShell: React.FC<GuestGroupExamShellProps> = ({
  guestSession,
  initialRoom,
  scoringConfig = DEFAULT_SCORING_CONFIG,
  routeBlockedNotice,
  onDismissRouteNotice,
  onEndGuestSession,
}) => {
  const [room, setRoom] = useState<GroupRoomDoc>(initialRoom);
  const [wsState, setWsState] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [nowTickMs, setNowTickMs] = useState(Date.now());
  const [readyBusy, setReadyBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [inExam, setInExam] = useState<boolean>(false);
  const autoEnteredRef = useRef<boolean>(false);

  // Clock tick for lobby / countdown display
  useEffect(() => {
    const id = window.setInterval(() => setNowTickMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const refreshRoomFromServer = useCallback(async (): Promise<GroupRoomDoc | null> => {
    const res = await fetchGroupRoomRemote(guestSession.roomId, guestSession.token);
    if (res.ok && res.room) {
      if (typeof res.serverNowMs === 'number') {
        setServerOffsetMs(res.serverNowMs - Date.now());
      }
      setRoom(res.room);
      return res.room;
    }
    if (isGatewayFallbackStatus(res.statusCode)) {
      const fsRes = await fetchGroupRoomFromFirestore(guestSession.roomId, room.lockedQuestions);
      if (fsRes.ok && fsRes.room) {
        setRoom(fsRes.room);
        return fsRes.room;
      }
    }
    return null;
  }, [guestSession.roomId, guestSession.token, room.lockedQuestions]);

  // Real-time WebSocket subscription (primary transport)
  useEffect(() => {
    const disconnect = connectGroupRoomWebSocket(guestSession.roomId, {
      tokenOverride: guestSession.token,
      onConnectionChange: setWsState,
      onEvent: (ev) => {
        setServerOffsetMs(ev.serverNowMs - Date.now());
        setRoom(ev.room);
      },
    });
    return disconnect;
  }, [guestSession.roomId, guestSession.token]);

  // Real-time Firestore onSnapshot subscription (redundant mirror)
  useEffect(() => {
    const unsub = subscribeGroupRoomFirestore(guestSession.roomId, {
      onSummary: (summary) => {
        setRoom((prev) => mergeFirestoreRoomSnapshot(prev, { summary }));
      },
      onParticipants: (participants) => {
        setRoom((prev) => mergeFirestoreRoomSnapshot(prev, { participants }));
      },
      onSubmissions: (submissions) => {
        setRoom((prev) => mergeFirestoreRoomSnapshot(prev, { submissions }));
      },
    });
    return unsub;
  }, [guestSession.roomId]);

  const myParticipant = useMemo(
    () => room.participants.find((p) => p.uid === guestSession.guestUid) ?? null,
    [room.participants, guestSession.guestUid]
  );

  // Simultaneous automatic start: ONLY transition guest automatically into the exam
  // when they were Ready in the lobby and the Host officially started the room.
  useEffect(() => {
    const alreadySubmitted = Boolean(room.results?.[guestSession.guestUid]);
    if (
      room.status === 'running' &&
      myParticipant?.ready === true &&
      !alreadySubmitted &&
      !autoEnteredRef.current
    ) {
      autoEnteredRef.current = true;
      setInExam(true);
    }
  }, [room.status, room.results, myParticipant?.ready, guestSession.guestUid]);

  const startGate = useMemo(() => canStartGroupRoom(room), [room]);

  const syntheticTest = useMemo<MockTestDoc>(
    () => ({
      id: `group_${room.roomId}`,
      title: `[Group] ${room.config.title}`,
      subjectScope: room.config.subjectScope,
      durationMinutes: room.config.durationMinutes,
      questionIds: room.lockedQuestions.map((q) => q.id),
      questionCount: room.lockedQuestions.length,
      positiveMarks: room.config.positiveMarks,
      negativeMarks: room.config.negativeMarks,
      published: true,
      createdBy: room.hostUid,
      cameraPolicy: 'optional',
      topicTag: room.config.microTopicId || room.config.microTopicTitle,
    }),
    [room]
  );

  const handleToggleReady = async () => {
    if (readyBusy || !myParticipant) return;
    setReadyBusy(true);
    setErrorMsg(null);
    try {
      const nextReady = !myParticipant.ready;
      const res = await setGroupReadyRemote(room.roomId, nextReady, guestSession.token);
      let updatedRoom = res.ok ? res.room : undefined;
      let updatedViaFirestore = false;
      if (!updatedRoom && isGatewayFallbackStatus(res.statusCode)) {
        const fsReady = await setGroupReadyInFirestore({
          room,
          uid: guestSession.guestUid,
          ready: nextReady,
        });
        if (fsReady.ok && fsReady.room) {
          updatedRoom = fsReady.room;
          updatedViaFirestore = true;
        } else {
          setErrorMsg(fsReady.error || res.error || 'Could not update Ready status.');
          return;
        }
      }
      if (!updatedRoom) {
        setErrorMsg(res.error || 'Could not update Ready status.');
        return;
      }
      setRoom(updatedRoom);
      if (!updatedViaFirestore) {
        const updatedMe = updatedRoom.participants.find((p) => p.uid === guestSession.guestUid);
        if (updatedMe) {
          void syncParticipantToFirestore(updatedRoom.roomId, updatedMe);
        }
      }
    } finally {
      setReadyBusy(false);
    }
  };

  if (inExam) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#F6F8FC] dark:bg-[#0e121a] text-sm font-medium text-slate-600 dark:text-slate-300">
            Entering Synchronized Group Exam...
          </div>
        }
      >
        <TcsIonTestEngine
          key={syntheticTest.id}
          uid={guestSession.guestUid}
          loginId={guestSession.guestUid}
          studentName={guestSession.displayName}
          targetPost="Group Exam Guest"
          test={syntheticTest}
          scoringConfig={{
            ...scoringConfig,
            pointsPerCorrect: room.config.positiveMarks,
            negativeMarks: room.config.negativeMarks,
          }}
          currentLeaderboard={null}
          cameraPolicy="optional"
          overrideQuestions={room.lockedQuestions}
          lockedDeadlineAtMs={room.endsAtMs}
          isGroupExam
          isGuestParticipant
          groupRoom={room}
          groupLiveSyncConnected={wsState === 'connected'}
          onGroupRoomRefresh={refreshRoomFromServer}
          onGroupExamSubmitted={async ({ responses, totalTimeSec, autoSubmitted }) => {
            const effectiveScoring = {
              ...scoringConfig,
              pointsPerCorrect: room.config.positiveMarks,
              negativeMarks: room.config.negativeMarks,
            };
            const res = await submitGroupAttemptRemote({
              roomId: room.roomId,
              responses,
              totalTimeSec,
              scoringConfig: effectiveScoring,
              autoSubmitted,
              tokenOverride: guestSession.token,
            });
            let finalRoom = res.ok ? res.room : undefined;
            let submittedViaFirestore = false;
            if (!finalRoom && isGatewayFallbackStatus(res.statusCode)) {
              const fsSub = await submitGroupAttemptInFirestore({
                room,
                uid: guestSession.guestUid,
                displayName: guestSession.displayName,
                isGuest: true,
                responses,
                totalTimeSec,
                scoringConfig: effectiveScoring,
                autoSubmitted,
              });
              if (fsSub.ok && fsSub.room) {
                finalRoom = fsSub.room;
                submittedViaFirestore = true;
              } else {
                throw new Error(fsSub.error || res.error || 'Failed to save your group exam submission.');
              }
            }
            if (!finalRoom) {
              throw new Error(res.error || 'Failed to save your group exam submission.');
            }
            setRoom(finalRoom);
            if (!submittedViaFirestore) {
              const myResult = finalRoom.results?.[guestSession.guestUid];
              if (myResult) {
                void syncGroupSubmissionToFirestore(finalRoom, myResult);
              }
            }
            return finalRoom;
          }}
          onExit={() => void onEndGuestSession()}
        />
      </Suspense>
    );
  }

  const remainingSec = computeAuthoritativeRemainingSec(room, nowTickMs + serverOffsetMs);

  return (
    <div
      className="min-h-screen bg-[#F6F8FC] dark:bg-[#0B1020] text-slate-900 dark:text-slate-100"
      data-testid="guest-group-lobby-shell"
    >
      {/* Minimal Sandboxed Guest Header — ZERO dashboard/profile/history links */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1629] px-4 py-3.5 sm:px-6">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="font-display text-base font-bold text-slate-900 dark:text-white">
              Path to CGL
            </span>
            <span className="rounded bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 text-[11px] font-bold text-amber-900 dark:text-amber-200">
              One-Time Guest Room
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {guestSession.displayName}{' '}
              <span className="rounded bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 text-[10px] font-semibold">
                Guest
              </span>
            </span>
            <button
              type="button"
              onClick={() => void onEndGuestSession()}
              data-testid="guest-lobby-exit-btn"
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 dark:border-red-800 bg-white dark:bg-[#16213A] px-3 py-1.5 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Exit &amp; End Guest Session</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-5">
        {routeBlockedNotice && (
          <div
            role="alert"
            data-testid="guest-route-blocked-banner"
            className="flex items-start justify-between gap-3 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 p-4 text-xs text-amber-950 dark:text-amber-100"
          >
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" aria-hidden="true" />
              <div>
                <strong>Sandboxed Guest Access:</strong> {routeBlockedNotice}
              </div>
            </div>
            {onDismissRouteNotice && (
              <button
                type="button"
                onClick={onDismissRouteNotice}
                className="font-semibold underline shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            )}
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-3.5 text-xs font-medium text-red-900 dark:text-red-200"
          >
            {errorMsg}
          </div>
        )}

        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-blue-700 dark:text-blue-400">
                  Synchronized Group Lobby
                </span>
                <span aria-hidden="true">·</span>
                <span className="uppercase font-semibold">{room.status}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  {wsState === 'connected' ? (
                    <Wifi className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <WifiOff className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                  )}
                  <span>{wsState === 'connected' ? 'Live Sync Connected' : 'Reconnecting...'}</span>
                </span>
              </div>
              <h1 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
                {room.config.title}
              </h1>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {room.config.questionCount} Questions · {room.config.durationMinutes} min · Host:{' '}
                {room.hostName}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1020] px-4 py-2 text-center">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Room Code
              </div>
              <div className="font-mono text-base font-bold text-blue-700 dark:text-blue-400">
                {room.roomCode}
              </div>
            </div>
          </div>

          {/* Live Participants List with Ready ✅ / Not Ready ⏳ */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                <Users className="h-4 w-4 text-blue-600" aria-hidden="true" />
                <span>
                  Joined Participants ({room.participants.length} / {room.config.maxParticipants}) ·{' '}
                  {startGate.readyCount}/{startGate.totalCount} Ready
                </span>
              </span>
              {room.status === 'running' && (
                <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-700 dark:text-amber-400">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {Math.floor(remainingSec / 60)}m {remainingSec % 60}s remaining
                  </span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {room.participants.map((p) => {
                const isMe = p.uid === guestSession.guestUid;
                return (
                  <div
                    key={p.uid}
                    data-testid={`guest-lobby-participant-${p.uid}`}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-xs ${
                      isMe
                        ? 'border-blue-400 dark:border-blue-700 bg-blue-50/50 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0B1020]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                        <span className="truncate">{p.displayName}</span>
                        {isMe && (
                          <span className="rounded bg-blue-100 dark:bg-blue-900/60 px-1.5 py-0.5 text-[10px] font-bold text-blue-800 dark:text-blue-200">
                            You
                          </span>
                        )}
                        {p.isHost && (
                          <span className="rounded bg-emerald-100 dark:bg-emerald-900/50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-200">
                            Host
                          </span>
                        )}
                        {p.isGuest && (
                          <span className="rounded bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-200">
                            Guest
                          </span>
                        )}
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-md px-2.5 py-1 font-semibold ${
                        p.ready
                          ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200'
                          : 'bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200'
                      }`}
                    >
                      {p.ready ? 'Ready ✅' : 'Not Ready ⏳'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mandatory Ready Action Bar */}
          {(room.status === 'waiting' || room.status === 'ready') && myParticipant && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-200 dark:border-slate-800 pt-5">
              <div className="text-xs text-slate-600 dark:text-slate-400">
                {startGate.canStart ? (
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    All members are Ready! Waiting for Host ({room.hostName}) to start the test — your exam will launch automatically.
                  </span>
                ) : (
                  <span>
                    Click <strong>Ready</strong> to confirm you are set. The Host can only start once 100% of members are Ready.
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={readyBusy}
                onClick={() => void handleToggleReady()}
                data-testid="guest-ready-toggle-btn"
                className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-50 ${
                  myParticipant.ready
                    ? 'border border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                    : 'bg-blue-700 hover:bg-blue-800 text-white'
                }`}
              >
                {readyBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{myParticipant.ready ? 'Ready ✅ (Click to Undo)' : 'Mark Ready'}</span>
              </button>
            </div>
          )}

          {room.status === 'running' && !room.results?.[guestSession.guestUid] && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-200 dark:border-slate-800 pt-5">
              <div className="text-xs text-slate-600 dark:text-slate-400">
                The Host has started this Group Exam. Click below when you are ready to enter the test screen.
              </div>
              <button
                type="button"
                onClick={() => {
                  autoEnteredRef.current = true;
                  setInExam(true);
                }}
                data-testid="guest-manual-enter-exam-btn"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-700 hover:bg-blue-800 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
              >
                <span>Enter Group Exam Now</span>
              </button>
            </div>
          )}

          {room.status === 'cancelled' && (
            <div className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-4 text-xs font-semibold text-red-800 dark:text-red-200">
              This group exam room was cancelled by the Host. Click Exit &amp; End Guest Session above.
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
