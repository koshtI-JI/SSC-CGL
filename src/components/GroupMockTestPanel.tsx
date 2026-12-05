import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Copy,
  KeyRound,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trophy,
  Users,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import type { MockTestDoc, QuestionDoc, ScoringConfig, StudentProfile, SubjectKey } from '../types/exam';
import {
  buildFullGroupStandings,
  buildGroupInviteUrl,
  canStartGroupRoom,
  computeAuthoritativeRemainingSec,
  normalizeRoomCode,
  type GroupRoomDoc,
  type GroupRoomMode,
  type GroupRoomScope,
} from '../utils/groupTestEngine';
import {
  cancelGroupRoomRemote,
  connectGroupRoomWebSocket,
  createGroupRoomRemote,
  fetchGroupRoomRemote,
  joinGroupRoomByCodeRemote,
  listMyGroupRooms,
  setGroupReadyRemote,
  startGroupRoomRemote,
} from '../storage/groupTestClient';
import {
  hardDeleteGroupRoomFromFirestore,
  mergeFirestoreRoomSnapshot,
  subscribeGroupRoomFirestore,
  syncGroupRoomToFirestore,
  syncParticipantToFirestore,
} from '../lib/groupRoomFirestore';
import { DEFAULT_SYLLABUS_CATALOG, flattenSyllabusCatalog } from '../utils/syllabusTaxonomy';
import { matchesExactMicroTopic } from '../utils/microTopicFilter';

interface GroupMockTestPanelProps {
  student: StudentProfile;
  questions: QuestionDoc[];
  tests: MockTestDoc[];
  scoringConfig: ScoringConfig;
  initialInviteCode?: string | null;
  onLaunchGroupExam: (room: GroupRoomDoc) => void;
}

type GroupViewTab = 'rooms' | 'create' | 'join' | 'results';

export const GroupMockTestPanel: React.FC<GroupMockTestPanelProps> = ({
  student,
  questions,
  scoringConfig,
  initialInviteCode,
  onLaunchGroupExam,
}) => {
  const [tab, setTab] = useState<GroupViewTab>(initialInviteCode ? 'join' : 'rooms');
  const [rooms, setRooms] = useState<GroupRoomDoc[]>([]);
  const [activeRoom, setActiveRoom] = useState<GroupRoomDoc | null>(null);
  const [wsState, setWsState] = useState<'connecting' | 'connected' | 'disconnected'>('disconnected');
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [nowTickMs, setNowTickMs] = useState(Date.now());
  const [loading, setLoading] = useState(false);
  const [readyBusy, setReadyBusy] = useState(false);
  const [starting, setStarting] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const autoLaunchedRoomIdRef = useRef<string | null>(null);

  // Create form state
  const [title, setTitle] = useState('Friends SSC CGL Live Sprint');
  const [mode, setMode] = useState<GroupRoomMode>('live');
  const [scope, setScope] = useState<GroupRoomScope>('sectional');
  const [subjectScope, setSubjectScope] = useState<'full' | SubjectKey>('full');
  const [microTopicId, setMicroTopicId] = useState('ga_history__ancient__indus_valley');
  const [questionCount, setQuestionCount] = useState(10);
  const [durationMinutes, setDurationMinutes] = useState(10);
  const [maxParticipants, setMaxParticipants] = useState(5);
  const [revealAfter, setRevealAfter] = useState(true);
  const [challengeHours, setChallengeHours] = useState(24);

  // Join form state
  const [joinCode, setJoinCode] = useState(initialInviteCode || '');

  const flatTopics = useMemo(() => flattenSyllabusCatalog(DEFAULT_SYLLABUS_CATALOG), []);

  const refreshRooms = async () => {
    setLoading(true);
    try {
      const res = await listMyGroupRooms();
      if (res.ok) {
        setRooms(res.rooms);
        setServerOffsetMs(res.serverNowMs - Date.now());
      } else if (res.error) {
        setBanner({ type: 'err', text: res.error });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refreshRooms();
  }, [student.uid]);

  useEffect(() => {
    if (initialInviteCode) {
      setJoinCode(normalizeRoomCode(initialInviteCode));
      setTab('join');
    }
  }, [initialInviteCode]);

  // Live clock tick for authoritative countdown display
  useEffect(() => {
    const id = setInterval(() => setNowTickMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // Subscribe to real-time WebSocket + Firestore updates for activeRoom
  useEffect(() => {
    if (!activeRoom?.roomId) {
      setWsState('disconnected');
      return;
    }
    const roomId = activeRoom.roomId;
    const disconnectWs = connectGroupRoomWebSocket(roomId, {
      onConnectionChange: setWsState,
      onEvent: (ev) => {
        setServerOffsetMs(ev.serverNowMs - Date.now());
        setActiveRoom(ev.room);
        setRooms((prev) => {
          const exists = prev.some((r) => r.roomId === ev.room.roomId);
          return exists
            ? prev.map((r) => (r.roomId === ev.room.roomId ? ev.room : r))
            : [ev.room, ...prev];
        });
      },
    });
    const unsubFs = subscribeGroupRoomFirestore(roomId, {
      onSummary: (summary) => {
        setActiveRoom((prev) =>
          prev && prev.roomId === roomId ? mergeFirestoreRoomSnapshot(prev, { summary }) : prev
        );
      },
      onParticipants: (participants) => {
        setActiveRoom((prev) =>
          prev && prev.roomId === roomId ? mergeFirestoreRoomSnapshot(prev, { participants }) : prev
        );
      },
      onSubmissions: (submissions) => {
        setActiveRoom((prev) =>
          prev && prev.roomId === roomId ? mergeFirestoreRoomSnapshot(prev, { submissions }) : prev
        );
      },
    });
    return () => {
      disconnectWs();
      unsubFs();
    };
  }, [activeRoom?.roomId]);

  // Simultaneous Auto-Entry: when the room transitions to 'running' after all members are Ready,
  // automatically enter the exam simultaneously for Host and all members.
  useEffect(() => {
    if (!activeRoom) return;
    const alreadySubmitted = Boolean(activeRoom.results?.[student.uid]);
    const me = activeRoom.participants.find((p) => p.uid === student.uid);
    if (
      activeRoom.status === 'running' &&
      me?.ready === true &&
      !alreadySubmitted &&
      autoLaunchedRoomIdRef.current !== activeRoom.roomId
    ) {
      autoLaunchedRoomIdRef.current = activeRoom.roomId;
      onLaunchGroupExam(activeRoom);
    }
  }, [activeRoom, student.uid, onLaunchGroupExam]);

  const previewQuestions = useMemo(() => {
    const eligible = questions.filter((q) => q.verificationStatus !== 'rejected');
    if (scope === 'micro_topic') {
      const topic = flatTopics.find((t) => t.microTopicId === microTopicId);
      if (!topic) return [];
      return eligible
        .filter((q) =>
          matchesExactMicroTopic(q, {
            subjectId: topic.subjectId,
            subSectionId: topic.subSectionId,
            microTopicId: topic.microTopicId,
          })
        )
        .slice(0, questionCount);
    }
    if (scope === 'sectional' && subjectScope !== 'full') {
      return eligible.filter((q) => q.subject === subjectScope).slice(0, questionCount);
    }
    return eligible.slice(0, questionCount);
  }, [questions, scope, subjectScope, microTopicId, questionCount, flatTopics]);

  const handleCreateRoom = async () => {
    if (previewQuestions.length === 0) {
      setBanner({
        type: 'err',
        text: 'No eligible questions found for the selected scope. Choose a different scope or add questions.',
      });
      return;
    }
    setLoading(true);
    setBanner(null);
    try {
      const selectedTopic = flatTopics.find((t) => t.microTopicId === microTopicId);
      const res = await createGroupRoomRemote({
        config: {
          title: title.trim() || 'Friends Group Mock',
          mode,
          scope,
          subjectScope: scope === 'micro_topic' ? (selectedTopic?.examSubjectKey ?? 'ga') : subjectScope,
          subjectId: scope === 'micro_topic' ? selectedTopic?.subjectId : undefined,
          subSectionId: scope === 'micro_topic' ? selectedTopic?.subSectionId : undefined,
          microTopicId: scope === 'micro_topic' ? selectedTopic?.microTopicId : undefined,
          microTopicTitle: scope === 'micro_topic' ? selectedTopic?.titleEn : undefined,
          questionIds: previewQuestions.map((q) => q.id),
          questionCount: previewQuestions.length,
          durationMinutes,
          positiveMarks: scoringConfig.pointsPerCorrect,
          negativeMarks: scoringConfig.negativeMarks,
          maxParticipants,
          revealExplanationsAfterCompletion: revealAfter,
          challengeDeadlineAtMs:
            mode === 'challenge' ? Date.now() + challengeHours * 60 * 60 * 1000 : undefined,
        },
        lockedQuestions: previewQuestions,
      });

      if (!res.ok || !res.room) {
        setBanner({ type: 'err', text: res.error || 'Could not create group room.' });
        return;
      }
      setActiveRoom(res.room);
      setRooms((prev) => [res.room!, ...prev]);
      setTab('rooms');
      void syncGroupRoomToFirestore(res.room, { isCreate: true, actorUid: student.uid });
      setBanner({
        type: 'ok',
        text: `Room ${res.room.roomCode} created. Share the room code or invite link — guests can join with just their Display Name.`,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = async () => {
    const clean = normalizeRoomCode(joinCode);
    if (!clean) {
      setBanner({ type: 'err', text: 'Enter a valid room code.' });
      return;
    }
    setLoading(true);
    setBanner(null);
    try {
      const res = await joinGroupRoomByCodeRemote(clean);
      if (!res.ok || !res.room) {
        setBanner({ type: 'err', text: res.error || 'Unable to join room.' });
        return;
      }
      setActiveRoom(res.room);
      setRooms((prev) =>
        prev.some((r) => r.roomId === res.room!.roomId)
          ? prev.map((r) => (r.roomId === res.room!.roomId ? res.room! : r))
          : [res.room!, ...prev]
      );
      const joinedMe = res.room.participants.find((p) => p.uid === student.uid);
      if (joinedMe) {
        void syncParticipantToFirestore(res.room.roomId, joinedMe);
      }
      setTab('rooms');
      setBanner({ type: 'ok', text: `Joined room "${res.room.config.title}" (${res.room.roomCode}).` });
    } finally {
      setLoading(false);
    }
  };

  const handleCopyInvite = (room: GroupRoomDoc) => {
    const url = buildGroupInviteUrl(room.roomCode, window.location.origin, import.meta.env.BASE_URL || '/');
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const myParticipant = activeRoom?.participants.find((p) => p.uid === student.uid) ?? null;
  const isHost = Boolean(activeRoom && activeRoom.hostUid === student.uid);
  const myAlreadySubmitted = Boolean(activeRoom?.results?.[student.uid]);
  const startGate = useMemo(
    () => (activeRoom ? canStartGroupRoom(activeRoom) : null),
    [activeRoom]
  );
  const standings = useMemo(
    () => (activeRoom ? buildFullGroupStandings(activeRoom) : null),
    [activeRoom]
  );

  const authoritativeRemainingSec = activeRoom
    ? computeAuthoritativeRemainingSec(activeRoom, nowTickMs + serverOffsetMs)
    : 0;

  return (
    <div className="space-y-6" data-testid="group-mock-test-panel">
      {/* Header */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
              Group Mock Tests &amp; Friends Test Room
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Attempt synchronized live mocks together with server-aligned timers or run async Challenge Mode with friends. Private rooms only — never creates public accounts.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refreshRooms()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh Rooms</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 border-t border-slate-200 dark:border-slate-800 pt-3">
          {(
            [
              ['rooms', `My Group Rooms (${rooms.length})`, Users],
              ['create', 'Create Group Test', Plus],
              ['join', 'Join with Room Code', KeyRound],
              ['results', `Completed Results (${rooms.filter((r) => r.status === 'completed' || Object.keys(r.results).length > 0).length})`, Trophy],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                tab === id
                  ? 'bg-slate-900 dark:bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {banner && (
          <div
            className={`rounded-lg px-3.5 py-2.5 text-xs font-medium ${
              banner.type === 'ok'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                : 'bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200 border border-red-200 dark:border-red-800'
            }`}
          >
            {banner.text}
          </div>
        )}
      </section>

      {/* CREATE ROOM VIEW */}
      {tab === 'create' && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 sm:p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            Configure Private Group Room
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Group Test Title
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Session Mode
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMode('live')}
                  className={`rounded-lg px-3 py-2 font-semibold cursor-pointer ${
                    mode === 'live'
                      ? 'bg-blue-700 text-white'
                      : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Live Synchronized Room
                </button>
                <button
                  type="button"
                  onClick={() => setMode('challenge')}
                  className={`rounded-lg px-3 py-2 font-semibold cursor-pointer ${
                    mode === 'challenge'
                      ? 'bg-blue-700 text-white'
                      : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Challenge Mode (Async)
                </button>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Paper Scope
              </label>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as GroupRoomScope)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="full">Mixed / Full Mock</option>
                <option value="sectional">Sectional Subject Mock</option>
                <option value="micro_topic">Exact Micro-Topic Mock</option>
              </select>
            </div>

            {scope === 'sectional' && (
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Subject
                </label>
                <select
                  value={subjectScope}
                  onChange={(e) => setSubjectScope(e.target.value as 'full' | SubjectKey)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="full">All 4 Subjects</option>
                  <option value="quant">Quantitative Aptitude</option>
                  <option value="reasoning">Reasoning</option>
                  <option value="english">English</option>
                  <option value="ga">General Awareness</option>
                </select>
              </div>
            )}

            {scope === 'micro_topic' && (
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Exact Micro-Topic
                </label>
                <select
                  value={microTopicId}
                  onChange={(e) => setMicroTopicId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  {flatTopics.map((t) => (
                    <option key={t.microTopicId} value={t.microTopicId}>
                      {t.subjectTitleEn} / {t.subSectionTitleEn} / {t.titleEn}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Questions
                </label>
                <input
                  type="number"
                  min={2}
                  max={100}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Math.max(2, Number(e.target.value) || 10))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-2.5 py-2 text-xs tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Minutes
                </label>
                <input
                  type="number"
                  min={3}
                  max={120}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Math.max(3, Number(e.target.value) || 10))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-2.5 py-2 text-xs tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Max Friends
                </label>
                <input
                  type="number"
                  min={2}
                  max={8}
                  value={maxParticipants}
                  onChange={(e) => setMaxParticipants(Math.max(2, Math.min(8, Number(e.target.value) || 5)))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-2.5 py-2 text-xs tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            {mode === 'challenge' && (
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Challenge Deadline (Hours from now)
                </label>
                <input
                  type="number"
                  min={1}
                  max={168}
                  value={challengeHours}
                  onChange={(e) => setChallengeHours(Math.max(1, Number(e.target.value) || 24))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 text-xs tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
            )}
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={revealAfter}
              onChange={(e) => setRevealAfter(e.target.checked)}
              className="h-4 w-4 accent-blue-700"
            />
            <span>Keep answer selections private and reveal explanations only after completion</span>
          </label>

          {/* Preview Strip */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1020] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                Room Paper Preview: {previewQuestions.length} locked question(s)
              </div>
              <div className="text-slate-500 dark:text-slate-400">
                Mode: {mode === 'live' ? 'Simultaneous Live Room' : `Async Challenge Mode (${challengeHours}h window)`} · Scoring: +{scoringConfig.pointsPerCorrect} / -{scoringConfig.negativeMarks}
              </div>
            </div>
            <button
              type="button"
              disabled={loading || previewQuestions.length === 0}
              onClick={() => void handleCreateRoom()}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 px-5 py-2.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create Private Room</span>
            </button>
          </div>
        </section>
      )}

      {/* JOIN ROOM VIEW */}
      {tab === 'join' && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 max-w-xl space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            Join a Friend&apos;s Private Room
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Enter the 8-character room code shared by the host. Only authenticated students can join; room access never grants admin privileges.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="e.g. K7M2-P9Q4"
              aria-label="Room Code"
              className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-4 py-2.5 font-mono text-sm uppercase tracking-wider text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              disabled={loading || !joinCode.trim()}
              onClick={() => void handleJoinRoom()}
              className="rounded-xl bg-blue-700 hover:bg-blue-800 px-5 py-2.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              Join Room
            </button>
          </div>
        </section>
      )}

      {/* MY ROOMS & ACTIVE LOBBY / LEADERBOARD */}
      {(tab === 'rooms' || tab === 'results') && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Rooms List */}
          <div className="space-y-2.5">
            {rooms
              .filter((r) => (tab === 'results' ? r.status === 'completed' || Object.keys(r.results).length > 0 : true))
              .map((room) => (
                <button
                  key={room.roomId}
                  type="button"
                  onClick={async () => {
                    const fresh = await fetchGroupRoomRemote(room.roomId);
                    setActiveRoom(fresh.ok && fresh.room ? fresh.room : room);
                  }}
                  className={`w-full text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                    activeRoom?.roomId === room.roomId
                      ? 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/30'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] hover:border-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                      {room.config.title}
                    </span>
                    <span className="font-mono text-xs font-bold text-blue-700 dark:text-blue-400 shrink-0">
                      {room.roomCode}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>{room.config.mode === 'challenge' ? 'Challenge Mode' : 'Live Room'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="uppercase font-semibold">{room.status}</span>
                    <span aria-hidden="true">·</span>
                    <span>{room.participants.length} participants</span>
                  </div>
                </button>
              ))}
            {rooms.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No group test rooms yet. Create a new room or join with a friend&apos;s code.
              </div>
            )}
          </div>

          {/* Active Room Detail: Lobby + Controls + Leaderboard */}
          <div className="lg:col-span-2">
            {activeRoom ? (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-blue-700 dark:text-blue-400">
                        {activeRoom.config.mode === 'challenge' ? 'Group Challenge Mode' : 'Synchronized Live Room'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="uppercase font-semibold">{activeRoom.status}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        {wsState === 'connected' ? (
                          <Wifi className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        ) : (
                          <WifiOff className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                        )}
                        <span>{wsState === 'connected' ? 'Live Sync Connected' : 'Polling / Reconnecting'}</span>
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                      {activeRoom.config.title}
                    </h3>
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {activeRoom.config.questionCount} Qs · {activeRoom.config.durationMinutes} min · Host: {activeRoom.hostName}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1020] px-3 py-1.5 font-mono text-sm font-bold text-slate-900 dark:text-slate-100">
                      {activeRoom.roomCode}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyInvite(activeRoom)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{copiedCode ? 'Invite Copied!' : 'Copy Invite Link'}</span>
                    </button>
                  </div>
                </div>

                {/* Participants & Live Ready Status */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Participants ({activeRoom.participants.length}/{activeRoom.config.maxParticipants})
                      {startGate && (activeRoom.status === 'waiting' || activeRoom.status === 'ready')
                        ? ` · ${startGate.readyCount}/${startGate.totalCount} Ready`
                        : ''}
                    </span>
                    {activeRoom.status === 'running' && (
                      <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {Math.floor(authoritativeRemainingSec / 60)}m {authoritativeRemainingSec % 60}s remaining
                        </span>
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeRoom.participants.map((p) => (
                      <div
                        key={p.uid}
                        data-testid={`lobby-participant-${p.uid}`}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0B1020] px-3.5 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
                            <span className="truncate">{p.displayName}</span>
                            {p.isHost && (
                              <span className="rounded bg-emerald-100 dark:bg-emerald-900/40 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-200">
                                Host
                              </span>
                            )}
                            {p.isGuest && (
                              <span className="rounded bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-200">
                                Guest
                              </span>
                            )}
                          </div>
                          <div className="text-slate-500 dark:text-slate-400">
                            {p.submissionStatus === 'submitted'
                              ? 'Submitted'
                              : p.ready
                                ? 'Ready to begin'
                                : 'Waiting to click Ready'}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-md px-2.5 py-1 font-semibold ${
                            p.submissionStatus === 'submitted'
                              ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200'
                              : p.ready
                                ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200'
                                : 'bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200'
                          }`}
                        >
                          {p.submissionStatus === 'submitted'
                            ? 'Submitted ✓'
                            : p.ready
                              ? 'Ready ✅'
                              : 'Not Ready ⏳'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action Controls */}
                <div className="flex flex-wrap items-center gap-2.5 border-t border-slate-200 dark:border-slate-800 pt-4">
                  {(activeRoom.status === 'waiting' || activeRoom.status === 'ready') && myParticipant && (
                    <button
                      type="button"
                      disabled={readyBusy}
                      data-testid="host-or-member-ready-btn"
                      onClick={async () => {
                        setReadyBusy(true);
                        try {
                          const res = await setGroupReadyRemote(activeRoom.roomId, !myParticipant.ready);
                          if (res.ok && res.room) {
                            setActiveRoom(res.room);
                            const updatedMe = res.room.participants.find((p) => p.uid === student.uid);
                            if (updatedMe) {
                              void syncParticipantToFirestore(res.room.roomId, updatedMe);
                            }
                          }
                        } finally {
                          setReadyBusy(false);
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50 ${
                        myParticipant.ready
                          ? 'border border-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200'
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
                  )}

                  {(activeRoom.status === 'waiting' || activeRoom.status === 'ready') && isHost && (
                    <button
                      type="button"
                      disabled={!startGate?.canStart || starting}
                      data-testid="host-start-test-btn"
                      onClick={async () => {
                        if (!startGate?.canStart || starting) return;
                        setStarting(true);
                        setBanner(null);
                        try {
                          const res = await startGroupRoomRemote(activeRoom.roomId);
                          if (res.ok && res.room) {
                            setActiveRoom(res.room);
                            void syncGroupRoomToFirestore(res.room, { isCreate: false, actorUid: student.uid });
                            autoLaunchedRoomIdRef.current = res.room.roomId;
                            onLaunchGroupExam(res.room);
                          } else if (res.error) {
                            setBanner({ type: 'err', text: res.error });
                          }
                        } finally {
                          setStarting(false);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-5 py-2 text-xs font-semibold text-white cursor-pointer disabled:cursor-not-allowed disabled:bg-slate-400 dark:disabled:bg-slate-700"
                    >
                      {starting ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Play className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>
                        {starting
                          ? 'Starting Synchronized Exam...'
                          : startGate?.canStart
                            ? 'Start Test (All Ready)'
                            : `Waiting for all members to be ready... (${startGate?.readyCount ?? 0}/${startGate?.totalCount ?? 0})`}
                      </span>
                    </button>
                  )}

                  {activeRoom.status === 'running' && !myAlreadySubmitted && (
                    <button
                      type="button"
                      onClick={() => {
                        autoLaunchedRoomIdRef.current = activeRoom.roomId;
                        onLaunchGroupExam(activeRoom);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 px-5 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      <Play className="h-4 w-4" aria-hidden="true" />
                      <span>Enter Group Exam Now</span>
                    </button>
                  )}

                  {isHost && activeRoom.status !== 'completed' && activeRoom.status !== 'cancelled' && (
                    <button
                      type="button"
                      onClick={async () => {
                        const targetRoomId = activeRoom.roomId;
                        const hasFinalizedResults = Object.keys(activeRoom.results || {}).length > 0;
                        const res = await cancelGroupRoomRemote(targetRoomId);
                        if (res.ok && res.room) {
                          if (!hasFinalizedResults && Object.keys(res.room.results || {}).length === 0) {
                            await hardDeleteGroupRoomFromFirestore(targetRoomId);
                            setRooms((prev) => prev.filter((r) => r.roomId !== targetRoomId));
                            setActiveRoom(null);
                            setBanner({
                              type: 'ok',
                              text: 'Temporary room cancelled and permanently removed from active storage.',
                            });
                          } else {
                            setActiveRoom(res.room);
                            setRooms((prev) =>
                              prev.map((r) => (r.roomId === targetRoomId ? res.room! : r))
                            );
                            void syncGroupRoomToFirestore(res.room, { isCreate: false, actorUid: student.uid });
                            setBanner({
                              type: 'ok',
                              text: 'Room cancelled. Existing finalized participant results have been preserved.',
                            });
                          }
                        } else if (res.error) {
                          setBanner({ type: 'err', text: res.error });
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 dark:border-red-800 px-3.5 py-2 text-xs font-semibold text-red-700 dark:text-red-400 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Cancel Room</span>
                    </button>
                  )}
                </div>

                {/* Group Results & Full Top-to-Bottom Standings */}
                {standings && standings.submittedCount > 0 && (
                  <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        <Trophy className="h-4 w-4 text-amber-600" aria-hidden="true" />
                        <span>
                          Group Results &amp; Standings ({standings.submittedCount}/{standings.totalParticipants} Submitted)
                        </span>
                      </h4>
                      <span className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        Canonical Exam Scoring
                      </span>
                    </div>

                    {standings.rows[0]?.submitted && (
                      <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/30 px-4 py-3 text-xs text-amber-950 dark:text-amber-100">
                        <strong>
                          Leader{standings.rows.filter((r) => r.rank === 1).length > 1 ? 's (Tied)' : ''}:
                        </strong>{' '}
                        {standings.rows
                          .filter((r) => r.rank === 1)
                          .map((r) => `${r.displayName}${r.isGuest ? ' [Guest]' : ''} (${r.score}/${r.maxScore}, ${r.accuracy}%)`)
                          .join(' · ')}
                      </div>
                    )}

                    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                      <table className="w-full text-left text-xs tabular-nums">
                        <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300">
                          <tr>
                            <th className="px-3 py-2">Rank</th>
                            <th className="px-3 py-2">Participant</th>
                            <th className="px-3 py-2">Score</th>
                            <th className="px-3 py-2">Accuracy</th>
                            <th className="px-3 py-2">C / W / U</th>
                            <th className="px-3 py-2">Time</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                          {standings.rows.map((r) => (
                            <tr key={r.uid}>
                              <td className="px-3 py-2 font-mono font-bold text-slate-900 dark:text-slate-100">
                                {r.rank !== null ? `#${r.rank}${r.tied ? ' (Tie)' : ''}` : '—'}
                              </td>
                              <td className="px-3 py-2 font-semibold text-slate-900 dark:text-slate-100">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span>{r.displayName}</span>
                                  {r.isHost && (
                                    <span className="rounded bg-emerald-100 dark:bg-emerald-900/40 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-200">
                                      Host
                                    </span>
                                  )}
                                  {r.isGuest && (
                                    <span className="rounded bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-200">
                                      Guest
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="px-3 py-2 font-mono font-bold text-blue-700 dark:text-blue-400">
                                {r.submitted ? `${r.score} / ${r.maxScore}` : 'In Progress'}
                              </td>
                              <td className="px-3 py-2 font-mono">{r.submitted ? `${r.accuracy}%` : '—'}</td>
                              <td className="px-3 py-2 font-mono">
                                {r.submitted ? `${r.correctCount} / ${r.wrongCount} / ${r.skippedCount}` : '—'}
                              </td>
                              <td className="px-3 py-2 font-mono">{r.submitted ? `${r.totalTimeSec}s` : '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-10 text-center text-xs text-slate-500 dark:text-slate-400">
                Select a group room on the left, create a new room, or join with an invitation code.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
