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
import type {
  CorrectedQuestionOverrideDoc,
  MockTestDoc,
  QuestionDoc,
  ScoringConfig,
  StudentProfile,
  SubjectKey,
} from '../types/exam';
import { getHybridQuestions, loadStaticQuestionsForTier } from '../lib/questionService';
import { saveDynamicQuestionsBatch } from '../lib/firestoreService';
import { applyCorrectedQuestionOverrides } from '../utils/sessionAndOverrides';
import { isCoreExamPoolQuestion } from '../utils/sscExamIntelligence';
import { extractMicroTopicSubTopics, matchesSubTopicQuestion } from '../utils/syllabusSubTopics';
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
  isGatewayFallbackStatus,
  joinGroupRoomByCodeRemote,
  listMyGroupRooms,
  setGroupReadyRemote,
  startGroupRoomRemote,
} from '../storage/groupTestClient';
import {
  cancelGroupRoomInFirestore,
  createGroupRoomInFirestore,
  fetchGroupRoomFromFirestore,
  hardDeleteGroupRoomFromFirestore,
  joinGroupRoomByCodeInFirestore,
  listMyGroupRoomsFromFirestore,
  mergeFirestoreRoomSnapshot,
  setGroupReadyInFirestore,
  startGroupRoomInFirestore,
  subscribeGroupRoomFirestore,
  syncGroupRoomToFirestore,
  syncParticipantToFirestore,
} from '../lib/groupRoomFirestore';
import { DEFAULT_SYLLABUS_CATALOG, flattenSyllabusCatalog } from '../utils/syllabusTaxonomy';
import { matchesExactMicroTopic } from '../utils/microTopicFilter';

interface GroupMockTestPanelProps {
  student: StudentProfile;
  questions: QuestionDoc[];
  dynamicQuestions?: QuestionDoc[];
  correctedOverrides?: Record<string, CorrectedQuestionOverrideDoc>;
  tests: MockTestDoc[];
  scoringConfig: ScoringConfig;
  initialInviteCode?: string | null;
  onLaunchGroupExam: (room: GroupRoomDoc) => void;
}

type GroupViewTab = 'rooms' | 'create' | 'join' | 'results';

export const GroupMockTestPanel: React.FC<GroupMockTestPanelProps> = ({
  student,
  questions,
  dynamicQuestions = [],
  correctedOverrides,
  scoringConfig,
  initialInviteCode,
  onLaunchGroupExam,
}) => {
  const activeTier = student.selectedTier === 'tier2' ? 'tier2' : 'tier1';
  const [staticTierQuestions, setStaticTierQuestions] = useState<QuestionDoc[]>([]);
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
  const [subTopicId, setSubTopicId] = useState<string>('all');
  const [questionCount, setQuestionCount] = useState(10);
  const [durationMinutes, setDurationMinutes] = useState(10);
  const [maxParticipants, setMaxParticipants] = useState(5);
  const [revealAfter, setRevealAfter] = useState(true);
  const [challengeMinutes, setChallengeMinutes] = useState(60);

  // Join form state
  const [joinCode, setJoinCode] = useState(initialInviteCode || '');

  const flatTopics = useMemo(() => flattenSyllabusCatalog(DEFAULT_SYLLABUS_CATALOG), []);
  const selectedMicroTopicObj = useMemo(
    () => flatTopics.find((t) => t.microTopicId === microTopicId) ?? null,
    [flatTopics, microTopicId]
  );
  const availableSubTopics = useMemo(
    () => (selectedMicroTopicObj ? extractMicroTopicSubTopics(selectedMicroTopicObj) : []),
    [selectedMicroTopicObj]
  );

  useEffect(() => {
    setSubTopicId('all');
  }, [microTopicId]);

  useEffect(() => {
    let alive = true;
    void loadStaticQuestionsForTier(activeTier, 'all', correctedOverrides)
      .then((qs) => {
        if (alive) setStaticTierQuestions(qs);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [activeTier, correctedOverrides]);

  const mergedQuestions = useMemo(() => {
    const byId = new Map<string, QuestionDoc>();
    for (const q of staticTierQuestions) byId.set(q.id, q);
    for (const q of questions) byId.set(q.id, q);
    for (const q of dynamicQuestions) byId.set(q.id, q);
    const list = correctedOverrides
      ? applyCorrectedQuestionOverrides(Array.from(byId.values()), correctedOverrides)
      : Array.from(byId.values());
    return activeTier === 'tier1'
      ? list.filter((q) => q.examTier !== 'tier2' && isCoreExamPoolQuestion(q, 'tier1'))
      : list;
  }, [staticTierQuestions, questions, dynamicQuestions, correctedOverrides, activeTier]);

  const refreshRooms = async () => {
    setLoading(true);
    try {
      const [remoteRes, fsRooms] = await Promise.all([
        listMyGroupRooms(),
        listMyGroupRoomsFromFirestore(student.uid, mergedQuestions).catch(() => [] as GroupRoomDoc[]),
      ]);
      const mergedMap = new Map<string, GroupRoomDoc>();
      for (const r of fsRooms) {
        mergedMap.set(r.roomId, r);
      }
      if (remoteRes.ok) {
        setServerOffsetMs(remoteRes.serverNowMs - Date.now());
        for (const r of remoteRes.rooms) {
          const prev = mergedMap.get(r.roomId);
          if (!prev || r.updatedAtMs >= prev.updatedAtMs) {
            mergedMap.set(r.roomId, r);
          }
        }
      }
      const combined = Array.from(mergedMap.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
      setRooms(combined);
      if (!remoteRes.ok && fsRooms.length === 0 && !isGatewayFallbackStatus(remoteRes.statusCode) && remoteRes.error) {
        setBanner({ type: 'err', text: remoteRes.error });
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
    const eligible = mergedQuestions.filter((q) => q.verificationStatus !== 'rejected');
    if (scope === 'micro_topic') {
      const topic = selectedMicroTopicObj;
      if (!topic) return [];
      const parentKey = {
        subjectId: topic.subjectId,
        subSectionId: topic.subSectionId,
        microTopicId: topic.microTopicId,
      };
      const topicMatches = eligible.filter((q) => matchesExactMicroTopic(q, parentKey));
      if (subTopicId !== 'all') {
        const chosenSub = availableSubTopics.find((st) => st.subTopicId === subTopicId);
        if (chosenSub) {
          return topicMatches
            .filter((q) => matchesSubTopicQuestion(q, parentKey, chosenSub))
            .slice(0, questionCount);
        }
      }
      return topicMatches.slice(0, questionCount);
    }
    if (scope === 'sectional' && subjectScope !== 'full') {
      return eligible.filter((q) => q.subject === subjectScope).slice(0, questionCount);
    }
    return eligible.slice(0, questionCount);
  }, [
    mergedQuestions,
    scope,
    subjectScope,
    selectedMicroTopicObj,
    subTopicId,
    availableSubTopics,
    questionCount,
  ]);

  const handleCreateRoom = async () => {
    setLoading(true);
    setBanner(null);
    try {
      let lockedPool = previewQuestions;
      let shortfallNotice: string | null = null;
      const chosenSub =
        scope === 'micro_topic' && subTopicId !== 'all'
          ? availableSubTopics.find((st) => st.subTopicId === subTopicId) ?? null
          : null;

      if (lockedPool.length < questionCount) {
        const targetSub: SubjectKey =
          scope === 'micro_topic'
            ? selectedMicroTopicObj?.examSubjectKey ?? 'ga'
            : subjectScope === 'full'
              ? 'quant'
              : subjectScope;
        const hybrid = await getHybridQuestions({
          tier: activeTier,
          subject: targetSub,
          topic: scope === 'micro_topic' ? selectedMicroTopicObj?.titleEn : undefined,
          microTopicId: scope === 'micro_topic' ? selectedMicroTopicObj?.microTopicId : undefined,
          subTopicId: chosenSub?.subTopicId,
          subTopicTitle: chosenSub?.titleEn,
          count: questionCount,
          allowAi: true,
          firestoreQuestions: questions,
          dynamicQuestions,
          overrides: correctedOverrides,
          onSaveDynamicQuestions: (inputs) => saveDynamicQuestionsBatch(inputs, student.uid),
        });
        const mergedById = new Map<string, QuestionDoc>();
        for (const q of lockedPool) mergedById.set(q.id, q);
        for (const q of hybrid.questions) {
          if (mergedById.size >= questionCount) break;
          mergedById.set(q.id, q);
        }
        lockedPool = Array.from(mergedById.values()).slice(0, questionCount);
        if (hybrid.fallbackMessage && lockedPool.length < questionCount) {
          shortfallNotice = hybrid.fallbackMessage;
        }
      }

      if (lockedPool.length === 0) {
        setBanner({
          type: 'err',
          text:
            shortfallNotice ||
            'No eligible questions found for the selected scope. Choose a different scope or add questions.',
        });
        return;
      }

      const selectedTopic = selectedMicroTopicObj;
      const roomConfig = {
        title: title.trim() || 'Friends Group Mock',
        mode,
        scope,
        subjectScope: (scope === 'micro_topic' ? (selectedTopic?.examSubjectKey ?? 'ga') : subjectScope) as 'full' | SubjectKey,
        subjectId: scope === 'micro_topic' ? selectedTopic?.subjectId : undefined,
        subSectionId: scope === 'micro_topic' ? selectedTopic?.subSectionId : undefined,
        microTopicId: scope === 'micro_topic' ? selectedTopic?.microTopicId : undefined,
        microTopicTitle:
          scope === 'micro_topic'
            ? chosenSub
              ? `${selectedTopic?.titleEn} — ${chosenSub.titleEn}`
              : selectedTopic?.titleEn
            : undefined,
        questionIds: lockedPool.map((q) => q.id),
        questionCount: lockedPool.length,
        durationMinutes,
        positiveMarks: scoringConfig.pointsPerCorrect,
        negativeMarks: scoringConfig.negativeMarks,
        maxParticipants,
        revealExplanationsAfterCompletion: revealAfter,
        challengeDeadlineAtMs:
          mode === 'challenge' ? Date.now() + challengeMinutes * 60 * 1000 : undefined,
      };

      const res = await createGroupRoomRemote({
        config: roomConfig,
        lockedQuestions: lockedPool,
      });

      let createdRoom = res.ok ? res.room : undefined;
      let createdViaFirestore = false;

      if (!createdRoom && isGatewayFallbackStatus(res.statusCode)) {
        const fsRes = await createGroupRoomInFirestore({
          hostUid: student.uid,
          hostName: student.displayName,
          config: roomConfig,
          lockedQuestions: lockedPool,
        });
        if (fsRes.ok && fsRes.room) {
          createdRoom = fsRes.room;
          createdViaFirestore = true;
        } else {
          setBanner({ type: 'err', text: fsRes.error || res.error || 'Could not create group room.' });
          return;
        }
      }

      if (!createdRoom) {
        setBanner({ type: 'err', text: res.error || 'Could not create group room.' });
        return;
      }

      setActiveRoom(createdRoom);
      setRooms((prev) => [createdRoom!, ...prev.filter((r) => r.roomId !== createdRoom!.roomId)]);
      setTab('rooms');
      if (!createdViaFirestore) {
        void syncGroupRoomToFirestore(createdRoom, { isCreate: true, actorUid: student.uid });
      }
      setBanner({
        type: 'ok',
        text: shortfallNotice
          ? `Room ${createdRoom.roomCode} created with ${lockedPool.length} questions. ${shortfallNotice}`
          : `Room ${createdRoom.roomCode} created. Share the room code or invite link — guests can join with just their Display Name.`,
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
      let joinedRoom = res.ok ? res.room : undefined;
      let joinedViaFirestore = false;
      if (!joinedRoom && isGatewayFallbackStatus(res.statusCode)) {
        const fsJoin = await joinGroupRoomByCodeInFirestore({
          roomCode: clean,
          actorUid: student.uid,
          displayName: student.displayName,
          isGuest: false,
          localPool: mergedQuestions,
        });
        if (fsJoin.ok && fsJoin.room) {
          joinedRoom = fsJoin.room;
          joinedViaFirestore = true;
        } else {
          setBanner({ type: 'err', text: fsJoin.error || res.error || 'Unable to join room.' });
          return;
        }
      }
      if (!joinedRoom) {
        setBanner({ type: 'err', text: res.error || 'Unable to join room.' });
        return;
      }
      setActiveRoom(joinedRoom);
      setRooms((prev) =>
        prev.some((r) => r.roomId === joinedRoom!.roomId)
          ? prev.map((r) => (r.roomId === joinedRoom!.roomId ? joinedRoom! : r))
          : [joinedRoom!, ...prev]
      );
      if (!joinedViaFirestore) {
        const joinedMe = joinedRoom.participants.find((p) => p.uid === student.uid);
        if (joinedMe) {
          void syncParticipantToFirestore(joinedRoom.roomId, joinedMe);
        }
      }
      setTab('rooms');
      setBanner({ type: 'ok', text: `Joined room "${joinedRoom.config.title}" (${joinedRoom.roomCode}).` });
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
              <>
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
                {availableSubTopics.length > 0 && (
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Subtopic (Optional)
                    </label>
                    <select
                      value={subTopicId}
                      onChange={(e) => setSubTopicId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                    >
                      <option value="all">All Subtopics ({availableSubTopics.length})</option>
                      {availableSubTopics.map((st) => (
                        <option key={st.subTopicId} value={st.subTopicId}>
                          {st.titleEn}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </>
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
                  Challenge Deadline (Minutes from now)
                </label>
                <input
                  type="number"
                  min={5}
                  max={10080}
                  value={challengeMinutes}
                  onChange={(e) => setChallengeMinutes(Math.max(5, Math.min(10080, Number(e.target.value) || 60)))}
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
                Room Paper Preview: {previewQuestions.length} bank question(s) ready{previewQuestions.length < questionCount ? ` (+ AI shortfall fill to ${questionCount})` : ''}
              </div>
              <div className="text-slate-500 dark:text-slate-400">
                Mode: {mode === 'live' ? 'Simultaneous Live Room' : `Async Challenge Mode (${challengeMinutes}m window)`} · Scoring: +{scoringConfig.pointsPerCorrect} / -{scoringConfig.negativeMarks}
              </div>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleCreateRoom()}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 px-5 py-2.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{loading ? 'Preparing Room...' : 'Create Private Room'}</span>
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
                    if (fresh.ok && fresh.room) {
                      setActiveRoom(fresh.room);
                      return;
                    }
                    if (isGatewayFallbackStatus(fresh.statusCode)) {
                      const fsFresh = await fetchGroupRoomFromFirestore(room.roomId, mergedQuestions);
                      if (fsFresh.ok && fsFresh.room) {
                        setActiveRoom(fsFresh.room);
                        return;
                      }
                    }
                    setActiveRoom(room);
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
                          const nextReady = !myParticipant.ready;
                          const res = await setGroupReadyRemote(activeRoom.roomId, nextReady);
                          let updatedRoom = res.ok ? res.room : undefined;
                          let updatedViaFirestore = false;
                          if (!updatedRoom && isGatewayFallbackStatus(res.statusCode)) {
                            const fsReady = await setGroupReadyInFirestore({
                              room: activeRoom,
                              uid: student.uid,
                              ready: nextReady,
                            });
                            if (fsReady.ok && fsReady.room) {
                              updatedRoom = fsReady.room;
                              updatedViaFirestore = true;
                            } else if (fsReady.error) {
                              setBanner({ type: 'err', text: fsReady.error });
                            }
                          }
                          if (updatedRoom) {
                            setActiveRoom(updatedRoom);
                            if (!updatedViaFirestore) {
                              const updatedMe = updatedRoom.participants.find((p) => p.uid === student.uid);
                              if (updatedMe) {
                                void syncParticipantToFirestore(updatedRoom.roomId, updatedMe);
                              }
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
                          let startedRoom = res.ok ? res.room : undefined;
                          let startedViaFirestore = false;
                          if (!startedRoom && isGatewayFallbackStatus(res.statusCode)) {
                            const fsStart = await startGroupRoomInFirestore({
                              room: activeRoom,
                              actorUid: student.uid,
                            });
                            if (fsStart.ok && fsStart.room) {
                              startedRoom = fsStart.room;
                              startedViaFirestore = true;
                            } else {
                              setBanner({ type: 'err', text: fsStart.error || res.error || 'Could not start room.' });
                              return;
                            }
                          }
                          if (startedRoom) {
                            setActiveRoom(startedRoom);
                            if (!startedViaFirestore) {
                              void syncGroupRoomToFirestore(startedRoom, { isCreate: false, actorUid: student.uid });
                            }
                            autoLaunchedRoomIdRef.current = startedRoom.roomId;
                            onLaunchGroupExam(startedRoom);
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
                        let cancelledRoom = res.ok ? res.room : undefined;
                        let cancelledViaFirestore = false;
                        if (!cancelledRoom && isGatewayFallbackStatus(res.statusCode)) {
                          const fsCancel = await cancelGroupRoomInFirestore(activeRoom, student.uid);
                          if (fsCancel.ok && fsCancel.room) {
                            cancelledRoom = fsCancel.room;
                            cancelledViaFirestore = true;
                          } else {
                            setBanner({ type: 'err', text: fsCancel.error || res.error || 'Could not cancel room.' });
                            return;
                          }
                        }
                        if (cancelledRoom) {
                          if (!hasFinalizedResults && Object.keys(cancelledRoom.results || {}).length === 0) {
                            if (!cancelledViaFirestore) {
                              await hardDeleteGroupRoomFromFirestore(targetRoomId);
                            }
                            setRooms((prev) => prev.filter((r) => r.roomId !== targetRoomId));
                            setActiveRoom(null);
                            setBanner({
                              type: 'ok',
                              text: 'Temporary room cancelled and permanently removed from active storage.',
                            });
                          } else {
                            setActiveRoom(cancelledRoom);
                            setRooms((prev) =>
                              prev.map((r) => (r.roomId === targetRoomId ? cancelledRoom! : r))
                            );
                            if (!cancelledViaFirestore) {
                              void syncGroupRoomToFirestore(cancelledRoom, { isCreate: false, actorUid: student.uid });
                            }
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
