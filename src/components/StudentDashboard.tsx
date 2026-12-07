import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  BookOpen,
  BookOpenCheck,
  Calculator,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Flame,
  Gift,
  HardDriveDownload,
  Keyboard,
  Lock,
  MapPin,
  Megaphone,
  Newspaper,
  Play,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  UserCog,
  Users,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  buildRichStimulusPracticeTest,
  RICH_STIMULUS_GROUPS,
} from '../data/sscRichPassageDiBank';
import { aiGenerateDailyPack, aiGenerateQuestions } from '../lib/aiClient';
import {
  addQuestionsBatchWithIds,
  cacheAllPublishedMocksForOffline,
  claimTaskBonusXp,
  createSmartPracticeTest,
  createTier1FullMock,
  createTier2FullMock,
  creditPopupQuizRewardXp,
  ensureDailyAutomationSuite,
  fetchAllQuestionsOnce,
  saveDynamicQuestionsBatch,
  updateStudentGamificationState,
  updateStudentTierAndGoal,
} from '../lib/firestoreService';
import {
  getHybridQuestions,
  loadLocalMockDetail,
  loadLocalMockManifest,
  loadStaticQuestionsForTier,
} from '../lib/questionService';
import {
  SUBJECT_LABELS,
  type CohortAvatarProfile,
  type CohortTaskDoc,
  type CorrectedQuestionOverrideDoc,
  type DailyStatsDoc,
  type LeaderboardEntry,
  type MockTestDoc,
  type PhysicalChecklistState,
  type ProgressBackupDoc,
  type QuestionDoc,
  type QuestionInput,
  type RevisionItemDoc,
  type ScoringConfig,
  type StudentActivitySummary,
  type StudentProfile,
  type StudentSessionLogDoc,
  type SubjectKey,
  type SupportTicketDoc,
  type TestAttemptDoc,
  type TestDraftDoc,
  type XpLedgerEntryDoc,
} from '../types/exam';
import {
  DEFAULT_PHYSICAL_CHECKLIST,
  DREAM_POST_CATALOG,
  MICRO_SYLLABUS_CHAPTERS,
  resolveDreamPost,
} from '../utils/dreamPostCatalog';
import { evaluateAttemptBenchmark } from '../utils/cutoffEvaluator';
import {
  applyActivityMultiplier,
  buildAdaptiveQuestionSelection,
  buildDailySectionalTestId,
  computeDailyDashboardStats,
  computeLifetimeStudentStats,
  computeRankTierFromStep,
  computeStudentRankTier,
  computeTaskProgress,
  DAILY_MOCK_PREFIX,
  formatSeconds,
  formatWelcomeTitle,
  getAttemptCompletionPercent,
  getAttemptStatusLabel,
  getIstDateKey,
  getQualifyingTestsForTask,
  isAttemptComplete,
  isDailyMockTest,
  isDailySectionalTest,
  isMockExpired,
  isTaskExpired,
  isWithinLast24h,
  rankLeaderboard,
  summarizeCompletedTests,
  summarizePendingTests,
  type LiveSessionOverride,
  type RankTierInfo,
} from '../utils/examEngine';
import {
  computeOfflineReadinessSummary,
  listOfflineMockPacks,
  type OfflineReadinessSummary,
} from '../utils/indexedDbStore';
import {
  applyCorrectedQuestionOverrides,
  POPUP_QUIZ_ACTIVE_INTERVAL_MS,
  pickPopupRewardQuestions,
  shouldTriggerPopupQuiz,
} from '../utils/sessionAndOverrides';
import { isCoreExamPoolQuestion } from '../utils/sscExamIntelligence';
import {
  DEFAULT_PLATFORM_CONFIG,
  type PlatformConfig,
} from '../utils/platformConfig';
import {
  buildAdaptiveDailyStudyPlan,
  computeAspirantCoachSummary,
  isRevisionDueNow,
  type MistakeTagId,
} from '../utils/studyCoach';
import { SSC_VOCAB_DECK } from '../data/sscVocabDeck';
import { loadCalcDrillStats, type CalcDrillStats } from '../utils/calculationDrill';
import {
  computeExamCountdown,
  evaluateMilestoneRewards,
  loadGiftPreferences,
  saveGiftPreferences,
  type GiftAndFocusPreferences,
} from '../utils/giftAndFocusConfig';
import { summarizeVocabProgress } from '../utils/vocabDeck';
import { AspirantCoachCard } from './AspirantCoachCard';
import { CalculationSpeedModal } from './CalculationSpeedModal';
import { CompletedTestsPanel } from './CompletedTestsPanel';
import { CustomMockBuilderModal } from './CustomMockBuilderModal';
import { EditProfileModal } from './EditProfileModal';
import { GiftSettingsModal } from './GiftSettingsModal';
import { GlobalSearchModal } from './GlobalSearchModal';
import { LastMinuteRevisionModal } from './LastMinuteRevisionModal';
import { LeaderboardPanel } from './LeaderboardPanel';
import { NotificationBell } from './NotificationBell';
import { PendingTestsPanel } from './PendingTestsPanel';
import { PopupRewardQuizModal } from './PopupRewardQuizModal';
import { PrintableReportModal } from './PrintableReportModal';
import { ProgressChartPanel } from './ProgressChartPanel';
import { RankBadge, RankLevelUpOverlay } from './RankBadge';
import { RevisionVault } from './RevisionVault';
import { ScratchRewardModal } from './ScratchRewardModal';
import { StudentProfilePanel } from './StudentProfilePanel';
import { StudyFormulaBoosterModal } from './StudyFormulaBoosterModal';
import { SyllabusTopicDropdown, type SelectedSyllabusTopic } from './SyllabusTopicDropdown';
import { TopNav } from './TopNav';
import { SyllabusTrackerPanel } from './SyllabusTrackerPanel';
import { GroupMockTestPanel } from './GroupMockTestPanel';
import { VocabFlashcardsModal } from './VocabFlashcardsModal';
import { YearWisePyqModal } from './YearWisePyqModal';
import { PostCutoffPredictorModal } from './PostCutoffPredictorModal';
import { CurrentAffairsModal } from './CurrentAffairsModal';
import type { GroupRoomDoc } from '../utils/groupTestEngine';
import {
  DEFAULT_SYLLABUS_CATALOG,
  flattenSyllabusCatalog,
  type SyllabusNoteDoc,
} from '../utils/syllabusTaxonomy';
import { repositorySyncService } from '../storage/repositoryDataAdapter';
import { listMyGroupRooms } from '../storage/groupTestClient';

export type StudentTabId =
  | 'overview'
  | 'syllabus'
  | 'groups'
  | 'pending'
  | 'completed'
  | 'progress'
  | 'leaderboard'
  | 'vault'
  | 'profile';

/**
 * Isolated leaf timer: listens to `'getcgl-activity-tick'` without triggering
 * full-dashboard React re-renders every second.
 */
const LiveStudyTimeValue: React.FC<{
  uid: string;
  baseTotalSec: number;
  liveBaselineSec: number;
}> = ({ uid, baseTotalSec, liveBaselineSec }) => {
  const [liveSec, setLiveSec] = useState(liveBaselineSec);

  useEffect(() => {
    setLiveSec(liveBaselineSec);
  }, [liveBaselineSec]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onTick = (evt: Event) => {
      const detail = (evt as CustomEvent<{ uid?: string; activeSec?: number }>).detail;
      if (detail?.uid === uid && typeof detail.activeSec === 'number') {
        setLiveSec(detail.activeSec);
      }
    };
    window.addEventListener('getcgl-activity-tick', onTick);
    return () => window.removeEventListener('getcgl-activity-tick', onTick);
  }, [uid]);

  const deltaSec = Math.max(0, liveSec - liveBaselineSec);
  return <>{formatSeconds(baseTotalSec + deltaSec)}</>;
};

interface StudentDashboardProps {
  student: StudentProfile;
  tests: MockTestDoc[];
  questions?: QuestionDoc[];
  dynamicQuestions?: QuestionDoc[];
  correctedOverrides?: Record<string, CorrectedQuestionOverrideDoc>;
  dailyStatsByDate?: Record<string, DailyStatsDoc>;
  leaderboard: LeaderboardEntry[];
  cohortProfiles?: CohortAvatarProfile[];
  attempts: TestAttemptDoc[];
  testDrafts?: TestDraftDoc[];
  backupDoc?: ProgressBackupDoc | null;
  tasks: CohortTaskDoc[];
  revisionItems: RevisionItemDoc[];
  xpLedger: XpLedgerEntryDoc[];
  sessionLogs: StudentSessionLogDoc[];
  activitySummary: StudentActivitySummary;
  liveSessionOverride?: LiveSessionOverride;
  scoringConfig: ScoringConfig;
  platformConfig?: PlatformConfig;
  supportTickets?: SupportTicketDoc[];
  dailySyncing?: boolean;
  initialInviteCode?: string | null;
  onActivityContext?: (title: string, subjects?: SubjectKey[]) => void;
  onStartTest: (test: MockTestDoc) => void;
  onStartTopicTest?: (test: MockTestDoc, exactQuestions: QuestionDoc[]) => void;
  onLaunchGroupExam?: (room: GroupRoomDoc) => void;
  onResumeIncompleteAttempt?: (test: MockTestDoc, attemptId: string) => void;
  onProfileUpdated?: (updated: StudentProfile) => void;
  onAckSupportTicket?: (ticketId: string) => void;
  onOpenRules?: () => void;
  onOpenDestSimulator?: () => void;
  onReturnToAdmin?: () => void;
  onSignOut: () => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  student,
  tests,
  questions = [],
  dynamicQuestions = [],
  correctedOverrides,
  dailyStatsByDate,
  leaderboard,
  cohortProfiles = [],
  attempts,
  testDrafts = [],
  backupDoc = null,
  tasks,
  revisionItems,
  xpLedger,
  sessionLogs,
  activitySummary,
  liveSessionOverride,
  scoringConfig,
  platformConfig = DEFAULT_PLATFORM_CONFIG,
  supportTickets = [],
  dailySyncing = false,
  initialInviteCode = null,
  onActivityContext,
  onStartTest,
  onStartTopicTest,
  onLaunchGroupExam,
  onResumeIncompleteAttempt,
  onProfileUpdated,
  onAckSupportTicket,
  onOpenRules,
  onOpenDestSimulator,
  onReturnToAdmin,
  onSignOut,
}) => {
  const [activeTab, setActiveTab] = useState<StudentTabId>(initialInviteCode ? 'groups' : 'overview');
  const [tabHistory, setTabHistory] = useState<StudentTabId[]>([]);
  const [localQuestionPool, setLocalQuestionPool] = useState<QuestionDoc[]>(questions);
  const [staticTierQuestions, setStaticTierQuestions] = useState<QuestionDoc[]>([]);
  const [localMocks, setLocalMocks] = useState<MockTestDoc[]>([]);
  const [globalSearchInitialQuery, setGlobalSearchInitialQuery] = useState('');

  useEffect(() => {
    if (questions.length > 0) {
      setLocalQuestionPool(questions);
      return;
    }
    let alive = true;
    void fetchAllQuestionsOnce()
      .then((qs) => {
        if (alive && qs.length > 0) setLocalQuestionPool(qs);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [questions]);

  useEffect(() => {
    if (initialInviteCode) {
      setActiveTab('groups');
    }
  }, [initialInviteCode]);
  const [testScopeFilter, setTestScopeFilter] = useState<'all' | 'full' | 'quant' | 'reasoning' | 'english' | 'ga'>('all');
  const [selectedMissionTaskId, setSelectedMissionTaskId] = useState<string | null>(null);
  const [scratchTask, setScratchTask] = useState<CohortTaskDoc | null>(null);
  const [claimMsg, setClaimMsg] = useState<string | null>(null);
  const [showPrintReport, setShowPrintReport] = useState(false);
  const [showPastTasks, setShowPastTasks] = useState(false);
  const [showCustomMockBuilder, setShowCustomMockBuilder] = useState(false);
  const [showFormulaBooster, setShowFormulaBooster] = useState(false);
  const [showCalcSpeed, setShowCalcSpeed] = useState(false);
  const [showVocabDeck, setShowVocabDeck] = useState(false);
  const [showLastMinuteRevision, setShowLastMinuteRevision] = useState(false);
  const [showYearWisePyq, setShowYearWisePyq] = useState(false);
  const [showCutoffPredictor, setShowCutoffPredictor] = useState(false);
  const [showCurrentAffairs, setShowCurrentAffairs] = useState(false);
  const [showGiftSettings, setShowGiftSettings] = useState(false);

  const predictorInitialScores = useMemo(() => {
    const completed = attempts.filter(isAttemptComplete);
    const tier1Attempts = completed.filter(
      (a) => a.examTier !== 'tier2' && a.maxScore >= 50
    );
    const tier2Attempts = completed.filter(
      (a) => a.examTier === 'tier2' && a.maxScore >= 90
    );

    const tier1Latest = tier1Attempts[0];
    const tier2Latest = tier2Attempts[0];

    const tier1Score = tier1Latest
      ? Math.round(Math.max(0, Math.min(200, (tier1Latest.score / Math.max(1, tier1Latest.maxScore)) * 200)))
      : 148;
    const tier2Score = tier2Latest
      ? Math.round(Math.max(0, Math.min(390, (tier2Latest.score / Math.max(1, tier2Latest.maxScore)) * 390)))
      : 312;

    return { tier1Score, tier2Score };
  }, [attempts]);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [overviewExamTab, setOverviewExamTab] = useState<'daily' | 'simulator'>('daily');
  const [overviewPracticeTab, setOverviewPracticeTab] = useState<'topic' | 'adaptive' | 'rich' | 'boosters'>('topic');
  const [giftPrefs, setGiftPrefs] = useState<GiftAndFocusPreferences>(() =>
    loadGiftPreferences(student.uid)
  );
  const [calcStats, setCalcStats] = useState<CalcDrillStats>(() =>
    loadCalcDrillStats(student.uid)
  );
  const [vocabTick, setVocabTick] = useState(0);

  useEffect(() => {
    setGiftPrefs(loadGiftPreferences(student.uid));
    setCalcStats(loadCalcDrillStats(student.uid));
    setVocabTick((t) => t + 1);
  }, [student.uid, student.lastResetAtMs]);
  const [showGlobalSearch, setShowGlobalSearch] = useState(false);
  const [globalSearchNotes, setGlobalSearchNotes] = useState<SyllabusNoteDoc[]>([]);
  const [globalSearchGroups, setGlobalSearchGroups] = useState<GroupRoomDoc[]>([]);

  useEffect(() => {
    if (!showGlobalSearch) return;
    let alive = true;
    void Promise.all([
      repositorySyncService.loadSyllabusNotes().catch(() => [] as SyllabusNoteDoc[]),
      listMyGroupRooms().catch(() => ({ ok: false, rooms: [] as GroupRoomDoc[] })),
    ]).then(([notesArr, roomsRes]) => {
      if (!alive) return;
      setGlobalSearchNotes(Array.isArray(notesArr) ? notesArr : []);
      if (roomsRes?.ok && Array.isArray(roomsRes.rooms)) {
        setGlobalSearchGroups(roomsRes.rooms);
      }
    });
    return () => {
      alive = false;
    };
  }, [showGlobalSearch]);
  const [popupQuizOpen, setPopupQuizOpen] = useState(false);
  const [popupQuizQuestions, setPopupQuizQuestions] = useState<QuestionDoc[]>([]);
  const [dailyGoal, setDailyGoal] = useState<number>(() => {
    const profileGoal = Number(student.dailyQuestionTarget);
    if (Number.isFinite(profileGoal) && profileGoal >= 100 && profileGoal <= 1000) {
      return Math.round(profileGoal);
    }
    try {
      const saved = Number(localStorage.getItem(`getcgl_daily_goal_${student.uid}`));
      if (Number.isFinite(saved) && saved >= 100 && saved <= 1000) {
        return Math.round(saved);
      }
    } catch {
      // Ignore storage read error
    }
    return 100;
  });
  useEffect(() => {
    const profileGoal = Number(student.dailyQuestionTarget);
    if (Number.isFinite(profileGoal) && profileGoal >= 100 && profileGoal <= 1000) {
      setDailyGoal(Math.round(profileGoal));
    } else {
      setDailyGoal(100);
    }
  }, [student.uid, student.dailyQuestionTarget, student.lastResetAtMs]);
  const [rankPromotion, setRankPromotion] = useState<{ from: RankTierInfo; to: RankTierInfo } | null>(
    null
  );

  // Smart Adaptive Practice & Revision Vault Re-Test State
  const [pracScope, setPracScope] = useState<'full' | SubjectKey>('full');
  const [pracCount, setPracCount] = useState<number>(15);
  const [includeVaultInPrac, setIncludeVaultInPrac] = useState(true);
  const [includeAiFresh, setIncludeAiFresh] = useState(false);
  const [pracBusy, setPracBusy] = useState(false);
  const [pracError, setPracError] = useState<string | null>(null);

  // Feature 2: Strict Tier-I / Tier-II Separation (SSC CGL 2026)
  const [selectedTier, setSelectedTier] = useState<'tier1' | 'tier2'>(
    student.selectedTier === 'tier2' ? 'tier2' : 'tier1'
  );
  useEffect(() => {
    if (student.selectedTier === 'tier1' || student.selectedTier === 'tier2') {
      setSelectedTier(student.selectedTier);
    }
  }, [student.selectedTier]);

  useEffect(() => {
    let alive = true;
    const reload = () => {
      void Promise.all([
        loadStaticQuestionsForTier(selectedTier, 'all', correctedOverrides),
        loadLocalMockManifest(selectedTier),
      ]).then(([qs, mocks]) => {
        if (!alive) return;
        setStaticTierQuestions(qs);
        setLocalMocks(mocks);
      });
    };
    reload();
    return () => {
      alive = false;
    };
  }, [
    selectedTier,
    correctedOverrides,
    platformConfig.disableBuiltInQuestionBank,
    platformConfig.disableBuiltInMockTests,
  ]);

  const mergedQuestionPool = useMemo(() => {
    const map = new Map<string, QuestionDoc>();
    for (const q of staticTierQuestions) map.set(q.id, q);
    for (const q of localQuestionPool) map.set(q.id, q);
    for (const q of dynamicQuestions) map.set(q.id, q);
    const combined = correctedOverrides
      ? applyCorrectedQuestionOverrides(Array.from(map.values()), correctedOverrides)
      : Array.from(map.values());
    if (selectedTier === 'tier1') {
      return combined.filter(
        (q) =>
          q.verificationStatus !== 'rejected' &&
          q.examTier !== 'tier2' &&
          isCoreExamPoolQuestion(q, 'tier1')
      );
    }
    return combined.filter((q) => q.verificationStatus !== 'rejected');
  }, [staticTierQuestions, localQuestionPool, dynamicQuestions, correctedOverrides, selectedTier]);

  const handleTierChange = (nextTier: 'tier1' | 'tier2') => {
    if (nextTier === selectedTier) return;
    setSelectedTier(nextTier);
    setTier1Error(null);
    setSmartTopicError(null);
    setSmartTopicShortfall(null);
    void updateStudentTierAndGoal(student.uid, { selectedTier: nextTier });
    onProfileUpdated?.({ ...student, selectedTier: nextTier });
  };

  const [tier2Preset, setTier2Preset] = useState<
    'paper1_section1' | 'paper1_section2' | 'compact_100' | 'paper2_statistics' | 'paper3_finance'
  >('paper1_section1');
  const [tier1Busy, setTier1Busy] = useState(false);
  const [tier1Error, setTier1Error] = useState<string | null>(null);

  // Feature 3: Compact Smart Topic Filter State
  const [smartTopicSelection, setSmartTopicSelection] = useState<SelectedSyllabusTopic>({
    slug: 'quant_geometry',
    title: 'Geometry',
    subject: 'quant',
  });
  const [smartTopicCount, setSmartTopicCount] = useState(15);
  const [smartTopicTime, setSmartTopicTime] = useState(15);
  const [smartTopicBusy, setSmartTopicBusy] = useState(false);
  const [smartTopicError, setSmartTopicError] = useState<string | null>(null);
  const [smartTopicShortfall, setSmartTopicShortfall] = useState<{
    topic: string;
    subject: SubjectKey;
    availableCount: number;
    requestedCount: number;
    availableQuestions: QuestionDoc[];
    fallbackMessage: string | null;
  } | null>(null);

  // Feature 4: Dream Post & Inspector Checklist Saving State
  const [gamificationSaving, setGamificationSaving] = useState(false);
  const [pendingStudyTopicId, setPendingStudyTopicId] = useState<string | null>(null);
  const [canonicalProgressMap, setCanonicalProgressMap] = useState<
    Record<string, { bestAccuracy?: number; markedAsRead?: boolean; testsAttempted?: number }>
  >({});

  useEffect(() => {
    let cancelled = false;
    void repositorySyncService.loadStudentSyllabusProgress(student.uid).then((recMap) => {
      if (!cancelled) setCanonicalProgressMap(recMap);
    });
    return () => {
      cancelled = true;
    };
  }, [student.uid, student.lastResetAtMs, activeTab]);

  // Offline IndexedDB Mock Cache State
  const [offlineSummary, setOfflineSummary] = useState<OfflineReadinessSummary>({
    totalPublishedTests: 0,
    offlineReadyTests: 0,
    cachedPacksCount: 0,
    cachedQuestionCount: 0,
    indexedDbSupported: true,
    lastCachedAtMs: null,
  });
  const [offlineCacheBusy, setOfflineCacheBusy] = useState(false);
  const [offlineCacheMsg, setOfflineCacheMsg] = useState<string | null>(null);

  // Pop-up XP Flash Quiz Scheduler (opt-in via Gift & Focus Settings to prevent interruptions)
  useEffect(() => {
    if (!giftPrefs.autoPopupQuizEnabled) return;
    const storageKey = `getcgl_popup_quiz_state_v1_${student.uid}`;
    let lastTickMs = Date.now();
    const loadState = (): { accumulatedActiveMs: number; lastTriggeredAtActiveMs: number } => {
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<{
            accumulatedActiveMs: number;
            lastTriggeredAtActiveMs: number;
          }>;
          if (
            typeof parsed.accumulatedActiveMs === 'number' &&
            typeof parsed.lastTriggeredAtActiveMs === 'number'
          ) {
            return {
              accumulatedActiveMs: parsed.accumulatedActiveMs,
              lastTriggeredAtActiveMs: parsed.lastTriggeredAtActiveMs,
            };
          }
        }
      } catch {
        // Ignore storage read errors
      }
      return { accumulatedActiveMs: 0, lastTriggeredAtActiveMs: 0 };
    };

    const saveState = (st: { accumulatedActiveMs: number; lastTriggeredAtActiveMs: number }) => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(st));
      } catch {
        // Ignore storage write errors
      }
    };

    let alive = true;
    let triggering = false;
    const timer = window.setInterval(async () => {
      if (!alive) return;
      const now = Date.now();
      const delta = Math.max(0, Math.min(60_000, now - lastTickMs));
      lastTickMs = now;
      if (document.visibilityState !== 'visible' || popupQuizOpen || triggering) return;

      const cur = loadState();
      const nextAccumulated = cur.accumulatedActiveMs + delta;
      if (
        shouldTriggerPopupQuiz({
          accumulatedActiveMs: nextAccumulated,
          lastTriggeredAtActiveMs: cur.lastTriggeredAtActiveMs,
          intervalMs: POPUP_QUIZ_ACTIVE_INTERVAL_MS,
          isDisabledInExam: false,
        })
      ) {
        triggering = true;
        saveState({
          accumulatedActiveMs: nextAccumulated,
          lastTriggeredAtActiveMs: nextAccumulated,
        });
        try {
          const pool = await fetchAllQuestionsOnce();
          if (!alive) return;
          const picked = pickPopupRewardQuestions(pool, `${student.uid}_${now}`, 2);
          if (alive && picked.length > 0) {
            setPopupQuizQuestions(picked);
            setPopupQuizOpen(true);
          }
        } catch {
          // Non-fatal
        } finally {
          triggering = false;
        }
      } else {
        saveState({
          accumulatedActiveMs: nextAccumulated,
          lastTriggeredAtActiveMs: cur.lastTriggeredAtActiveMs,
        });
      }
    }, 30_000);

    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [student.uid, popupQuizOpen, giftPrefs.autoPopupQuizEnabled]);

  useEffect(() => {
    let alive = true;
    listOfflineMockPacks()
      .then((packs) => {
        if (!alive) return;
        const cachedQs = packs.flatMap((p) => p.questions);
        setOfflineSummary(
          computeOfflineReadinessSummary({
            tests,
            questions: cachedQs,
            cachedPacks: packs,
          })
        );
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [tests]);

  const handleCacheAllOffline = async () => {
    setOfflineCacheBusy(true);
    setOfflineCacheMsg(null);
    try {
      const targetTests = tests.slice(0, 20);
      const res = await cacheAllPublishedMocksForOffline(targetTests);
      const packs = await listOfflineMockPacks();
      const cachedQs = packs.flatMap((p) => p.questions);
      setOfflineSummary(
        computeOfflineReadinessSummary({
          tests,
          questions: cachedQs,
          cachedPacks: packs,
        })
      );
      setOfflineCacheMsg(
        `Cached ${res.cachedTests} mock packs (${res.totalQuestions} questions) into IndexedDB for instant offline testing.`
      );
    } catch {
      setOfflineCacheMsg('Could not cache all packs right now; starter & saved mocks remain available offline.');
    } finally {
      setOfflineCacheBusy(false);
    }
  };

  const smartTopicSectionRef = useRef<HTMLDivElement | null>(null);
  const missionPanelRef = useRef<HTMLElement | null>(null);

  const navigateTab = (next: StudentTabId) => {
    if (next !== activeTab) {
      setTabHistory((prev) => [...prev.slice(-8), activeTab]);
      setActiveTab(next);
    }
    if (next === 'progress') onActivityContext?.('Progress & Activity Chart');
    else if (next === 'pending') onActivityContext?.('Pending Tests & Drafts');
    else if (next === 'completed') onActivityContext?.('Completed Tests & Revision');
    else if (next === 'vault') onActivityContext?.('Revision Vault');
    else if (next === 'leaderboard') onActivityContext?.('Live Leaderboard');
    else if (next === 'profile') onActivityContext?.('Candidate Profile & Backups');
    else onActivityContext?.('Student Dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackFromSubView = () => {
    const prevTab = tabHistory[tabHistory.length - 1] ?? 'overview';
    setTabHistory((prev) => prev.slice(0, -1));
    const target = prevTab === activeTab ? 'overview' : prevTab;
    setActiveTab(target);
    if (target === 'progress') onActivityContext?.('Progress & Activity Chart');
    else if (target === 'pending') onActivityContext?.('Pending Tests & Drafts');
    else if (target === 'completed') onActivityContext?.('Completed Tests & Revision');
    else if (target === 'vault') onActivityContext?.('Revision Vault');
    else if (target === 'leaderboard') onActivityContext?.('Live Leaderboard');
    else if (target === 'profile') onActivityContext?.('Candidate Profile & Backups');
    else onActivityContext?.('Student Dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectedMissionTask =
    tasks.find((t) => t.id === selectedMissionTaskId && t.active) ?? null;

  const todayDateKey = getIstDateKey();
  const todayDailyTestId = `${DAILY_MOCK_PREFIX}${todayDateKey}`;
  const completedTestIdsSet = useMemo(
    () => new Set(attempts.filter(isAttemptComplete).map((a) => a.testId)),
    [attempts]
  );

  // Combine live Firestore tests (excluding expired mocks & Tier 2 when Tier 1 is active) + 100 local offline mocks
  const combinedAvailableTests = useMemo(() => {
    const byId = new Map<string, MockTestDoc>();
    for (const t of tests) {
      if (isMockExpired(t)) continue;
      if (selectedTier === 'tier1' && (t.examTier === 'tier2' || t.assessmentType === 'tier2_full_mock')) {
        continue;
      }
      byId.set(t.id, t);
    }
    for (const lm of localMocks) {
      if (selectedTier === 'tier1' && lm.examTier === 'tier2') continue;
      if (!byId.has(lm.id)) byId.set(lm.id, lm);
    }
    return Array.from(byId.values());
  }, [tests, localMocks, selectedTier]);

  const launchMaybeLocalTest = async (test: MockTestDoc, incompleteAttemptId?: string) => {
    if (/^mock_\d+$/i.test(test.id) && onStartTopicTest) {
      const detail = await loadLocalMockDetail(test.id, correctedOverrides);
      if (detail && detail.questions.length > 0) {
        onStartTopicTest(detail.test, detail.questions);
        return;
      }
    }
    if (incompleteAttemptId && onResumeIncompleteAttempt) {
      onResumeIncompleteAttempt(test, incompleteAttemptId);
      return;
    }
    onStartTest(test);
  };

  const draftByTestId = useMemo(
    () => new Map(testDrafts.map((d) => [d.testId, d])),
    [testDrafts]
  );

  const pendingSummaryList = useMemo(
    () => summarizePendingTests({ tests: combinedAvailableTests, attempts, drafts: testDrafts }),
    [combinedAvailableTests, attempts, testDrafts]
  );

  const incompleteAttemptByTestId = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of pendingSummaryList) {
      if (p.source === 'incomplete_attempt' && p.latestAttemptId) {
        map.set(p.testId, p.latestAttemptId);
      }
    }
    return map;
  }, [pendingSummaryList]);

  const pendingTestsCount = pendingSummaryList.length;

  const todayDailyTestRaw = combinedAvailableTests.find((t) => t.id === todayDailyTestId) ?? null;
  const todayDailyTest =
    todayDailyTestRaw && !completedTestIdsSet.has(todayDailyTestRaw.id) ? todayDailyTestRaw : null;
  const todayDailyTestCompleted = Boolean(
    todayDailyTestRaw && completedTestIdsSet.has(todayDailyTestRaw.id)
  );
  const todayDailySectionals = (['quant', 'reasoning', 'english', 'ga'] as const)
    .map((sub) => combinedAvailableTests.find((t) => t.id === buildDailySectionalTestId(sub, todayDateKey)))
    .filter((t): t is MockTestDoc => Boolean(t && !completedTestIdsSet.has(t.id)));

  const completedGroupsCount = summarizeCompletedTests(attempts, tests).length;
  const activeAvailableTests = useMemo(
    () => combinedAvailableTests.filter((t) => !completedTestIdsSet.has(t.id)),
    [combinedAvailableTests, completedTestIdsSet]
  );

  const filteredTests = (
    selectedMissionTask
      ? getQualifyingTestsForTask(selectedMissionTask, activeAvailableTests)
      : activeAvailableTests.filter((t) =>
          testScopeFilter === 'all' ? true : t.subjectScope === testScopeFilter
        )
  ).sort((a, b) => {
    if (a.id === todayDailyTestId) return -1;
    if (b.id === todayDailyTestId) return 1;
    if (isDailySectionalTest(a.id) && !isDailySectionalTest(b.id)) return -1;
    if (!isDailySectionalTest(a.id) && isDailySectionalTest(b.id)) return 1;
    return 0;
  });

  const handleOpenMission = (task: CohortTaskDoc) => {
    setSelectedMissionTaskId(task.id);
    if (activeTab !== 'overview') {
      navigateTab('overview');
    }
    window.requestAnimationFrame(() => {
      missionPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const ranked = rankLeaderboard(leaderboard);
  const myRankIndex = ranked.findIndex((e) => e.uid === student.uid);
  const myLb = myRankIndex >= 0 ? ranked[myRankIndex] : null;
  const pendingVaultCount = revisionItems.filter((r) => !r.mastered).length;

  const lifetimeStats = useMemo(() => computeLifetimeStudentStats(attempts), [attempts]);
  const dailyStats = useMemo(
    () =>
      computeDailyDashboardStats({
        uid: student.uid,
        attempts,
        sessionLogs,
        dailyStatsByDate,
        liveOverride: liveSessionOverride,
      }),
    [student.uid, attempts, sessionLogs, dailyStatsByDate, liveSessionOverride]
  );
  const rankTier = useMemo(
    () =>
      computeStudentRankTier({
        totalXp: myLb?.totalXp ?? 0,
        testsCompleted: lifetimeStats.mocksCompleted,
        activeDays: activitySummary.activeDays7d,
        questionsAttempted: lifetimeStats.questionsAttempted,
      }),
    [myLb?.totalXp, lifetimeStats.mocksCompleted, lifetimeStats.questionsAttempted, activitySummary.activeDays7d]
  );

  useEffect(() => {
    const storageKey = `getcgl_rank_step_v1_${student.uid}`;
    const legacyKey = `sankalp_rank_step_v1_${student.uid}`;
    try {
      const raw = localStorage.getItem(storageKey) ?? localStorage.getItem(legacyKey);
      if (!raw) {
        localStorage.setItem(storageKey, String(rankTier.step));
        return;
      }
      const prevStep = Number(raw);
      if (Number.isFinite(prevStep) && prevStep >= 1 && rankTier.step > prevStep) {
        setRankPromotion({
          from: computeRankTierFromStep(prevStep),
          to: rankTier,
        });
        localStorage.setItem(storageKey, String(rankTier.step));
      } else if (!Number.isFinite(prevStep) || rankTier.step !== prevStep) {
        localStorage.setItem(storageKey, String(rankTier.step));
      }
    } catch {
      // Ignore storage access errors
    }
  }, [student.uid, rankTier]);

  const claimedTaskIds = new Set(
    xpLedger.filter((x) => x.sourceType === 'task' && x.uid === student.uid).map((x) => x.refId)
  );
  const allActiveConfigTasks = tasks.filter((t) => t.active);
  const openActiveTasks = allActiveConfigTasks.filter(
    (t) => !claimedTaskIds.has(t.id) && !isTaskExpired(t)
  );
  const pastTasks = allActiveConfigTasks.filter(
    (t) => claimedTaskIds.has(t.id) || isTaskExpired(t)
  );

  const fallbackLeaderboardEntry: LeaderboardEntry = myLb ?? {
    uid: student.uid,
    displayName: student.displayName,
    targetPost: student.targetPost,
    cohortId: 'ssc_cgl_vip',
    totalXp: 0,
    testsAttempted: 0,
    bestScore: 0,
    avgAccuracy: 0,
    totalTimeSec: 0,
  };

  const handleCommitScratchReward = async (task: CohortTaskDoc) => {
    const creditedXp = await claimTaskBonusXp({
      uid: student.uid,
      studentName: student.displayName,
      task,
      currentLeaderboard: fallbackLeaderboardEntry,
      activityMultiplier: activitySummary.rewardMultiplier,
      activityTierLabel: activitySummary.tierLabel,
    });
    setClaimMsg(
      `Reward Claimed: +${creditedXp} Bonus XP (${activitySummary.rewardMultiplier.toFixed(2)}x ${activitySummary.tierLabel}) added for "${task.title}"!`
    );
  };

  const handleLaunchAdaptivePractice = async () => {
    setPracError(null);
    setPracBusy(true);
    try {
      const bankQuestions = mergedQuestionPool.length > 0 ? mergedQuestionPool : await fetchAllQuestionsOnce();
      const recentAttemptedTestQIds = new Set<string>();
      for (const att of attempts.slice(0, 5)) {
        const matched = tests.find((t) => t.id === att.testId);
        matched?.questionIds.forEach((qid) => recentAttemptedTestQIds.add(qid));
      }

      // Bank-first selection (preserves AI tokens; invokes AI only on actual shortfall when enabled)
      const selected = buildAdaptiveQuestionSelection({
        allQuestions: bankQuestions,
        revisionItems,
        recentQuestionIds: recentAttemptedTestQIds,
        subjectScope: pracScope,
        count: pracCount,
        includeRevisionVault: includeVaultInPrac,
        includeMasteredVault: true,
        seedKey: `${student.uid}_${Date.now()}`,
      });

      const qById = new Map(bankQuestions.map((q) => [q.id, q]));
      const chosenQuestions: QuestionDoc[] = selected.questionIds
        .map((id) => qById.get(id))
        .filter((q): q is QuestionDoc => Boolean(q));

      if (chosenQuestions.length < pracCount && platformConfig.aiTutorEnabled && includeAiFresh && pracScope !== 'ga') {
        try {
          const shortfall = pracCount - chosenQuestions.length;
          const data =
            pracScope === 'full'
              ? await aiGenerateDailyPack({
                  dateKey: `prac_${Date.now()}`,
                  perSubject: Math.max(1, Math.min(3, Math.ceil(shortfall / 4))),
                  timeoutMs: 12_000,
                })
              : await aiGenerateQuestions({
                  subject: pracScope,
                  topic: 'SSC CGL High-Yield Practice',
                  difficulty: 'medium',
                  count: Math.min(12, shortfall),
                  timeoutMs: 12_000,
                });
          if (Array.isArray(data.questions) && data.questions.length > 0) {
            const stampedInputs = (data.questions as QuestionInput[]).map((inp) => ({
              ...inp,
              examTier: selectedTier,
            }));
            const saved = await saveDynamicQuestionsBatch(stampedInputs, student.uid);
            if (saved.length > 0) {
              chosenQuestions.push(...saved);
            } else {
              const added = await addQuestionsBatchWithIds(stampedInputs, student.uid);
              added.ids.forEach((id, idx) => {
                chosenQuestions.push({
                  ...stampedInputs[idx],
                  id,
                  createdBy: student.uid,
                  createdAt: Date.now(),
                  updatedAt: Date.now(),
                });
              });
            }
          }
        } catch {
          // Continue cleanly with Bank + Vault questions if AI call times out or fails
        }
      }

      const finalQuestions = chosenQuestions.slice(0, pracCount);
      if (finalQuestions.length === 0) {
        throw new Error('No matching questions found in the Question Bank yet.');
      }

      const scopeTitle =
        pracScope === 'full' ? 'Smart Mixed Practice' : `${SUBJECT_LABELS[pracScope].short} Adaptive Drill`;
      const createdTest = await createSmartPracticeTest({
        uid: student.uid,
        title: `${scopeTitle} (${finalQuestions.length} Qs)`,
        subjectScope: pracScope,
        questionIds: finalQuestions.map((q) => q.id),
        durationMinutes: Math.max(10, Math.min(60, finalQuestions.length)),
        scoringConfig,
        published: false,
        assessmentType: 'adaptive_drill',
        examTier: selectedTier,
      });
      if (onStartTopicTest) {
        onStartTopicTest(createdTest, finalQuestions);
      } else {
        onStartTest(createdTest);
      }
    } catch (err) {
      setPracError(err instanceof Error ? err.message : 'Could not build adaptive practice test.');
    } finally {
      setPracBusy(false);
    }
  };

  const handleLaunchVaultTest = async (opts: {
    subjectScope: 'full' | SubjectKey;
    includeMastered: boolean;
  }) => {
    setPracError(null);
    setPracBusy(true);
    try {
      const bankQuestions = mergedQuestionPool.length > 0 ? mergedQuestionPool : await fetchAllQuestionsOnce();
      const selection = buildAdaptiveQuestionSelection({
        allQuestions: bankQuestions,
        revisionItems,
        subjectScope: opts.subjectScope,
        count: 50,
        onlyRevisionVault: true,
        includeMasteredVault: opts.includeMastered,
        seedKey: `vault_${student.uid}_${Date.now()}`,
      });
      if (selection.questionIds.length === 0) {
        throw new Error('No Revision Vault questions available for this filter right now.');
      }
      const qById = new Map(bankQuestions.map((q) => [q.id, q]));
      const exactQuestions = selection.questionIds
        .map((id) => qById.get(id))
        .filter((q): q is QuestionDoc => Boolean(q));
      const label =
        opts.subjectScope === 'full'
          ? 'Revision Vault Re-Test'
          : `${SUBJECT_LABELS[opts.subjectScope].short} Vault Re-Test`;
      const createdTest = await createSmartPracticeTest({
        uid: student.uid,
        title: `${label} (${selection.questionIds.length} Qs)`,
        subjectScope: opts.subjectScope,
        questionIds: selection.questionIds,
        durationMinutes: Math.max(8, Math.min(60, selection.questionIds.length)),
        scoringConfig,
        published: false,
        assessmentType: 'revision_test',
        examTier: selectedTier,
      });
      if (onStartTopicTest && exactQuestions.length > 0) {
        onStartTopicTest(createdTest, exactQuestions);
      } else {
        onStartTest(createdTest);
      }
    } catch (err) {
      setPracError(err instanceof Error ? err.message : 'Could not start Revision Vault test.');
    } finally {
      setPracBusy(false);
    }
  };

  const handleChangeDailyGoal = (nextGoal: number) => {
    const clamped = Math.max(100, Math.min(1000, Math.round(nextGoal || 100)));
    setDailyGoal(clamped);
    try {
      localStorage.setItem(`getcgl_daily_goal_${student.uid}`, String(clamped));
    } catch {
      // Ignore storage access errors
    }
    void updateStudentTierAndGoal(student.uid, { dailyQuestionTarget: clamped });
    onProfileUpdated?.({ ...student, dailyQuestionTarget: clamped });
  };

  const handleQuickFocusDrill = async (subject: SubjectKey) => {
    setPracScope(subject);
    setPracCount(15);
    setPracError(null);
    setPracBusy(true);
    try {
      const bankQuestions = mergedQuestionPool.length > 0 ? mergedQuestionPool : await fetchAllQuestionsOnce();
      const recentAttemptedTestQIds = new Set<string>();
      for (const att of attempts.slice(0, 5)) {
        const matched = tests.find((t) => t.id === att.testId);
        matched?.questionIds.forEach((qid) => recentAttemptedTestQIds.add(qid));
      }
      const selected = buildAdaptiveQuestionSelection({
        allQuestions: bankQuestions,
        revisionItems,
        recentQuestionIds: recentAttemptedTestQIds,
        subjectScope: subject,
        count: 15,
        includeRevisionVault: true,
        includeMasteredVault: true,
        seedKey: `focus_${student.uid}_${Date.now()}`,
      });
      if (selected.questionIds.length === 0) {
        throw new Error(`No ${SUBJECT_LABELS[subject].short} questions found in the Question Bank yet.`);
      }
      const qById = new Map(bankQuestions.map((q) => [q.id, q]));
      const exactQuestions = selected.questionIds
        .map((id) => qById.get(id))
        .filter((q): q is QuestionDoc => Boolean(q));
      const createdTest = await createSmartPracticeTest({
        uid: student.uid,
        title: `${SUBJECT_LABELS[subject].short} Focus Booster (${selected.questionIds.length} Qs)`,
        subjectScope: subject,
        questionIds: selected.questionIds,
        durationMinutes: Math.max(10, selected.questionIds.length),
        scoringConfig,
        published: false,
        assessmentType: 'focus_booster',
        examTier: selectedTier,
      });
      if (onStartTopicTest && exactQuestions.length > 0) {
        onStartTopicTest(createdTest, exactQuestions);
      } else {
        onStartTest(createdTest);
      }
    } catch (err) {
      setPracError(err instanceof Error ? err.message : 'Could not launch focus drill.');
    } finally {
      setPracBusy(false);
    }
  };

  const handleLaunchTier1Mock = async () => {
    setTier1Error(null);
    setTier1Busy(true);
    try {
      const test =
        selectedTier === 'tier2'
          ? await createTier2FullMock({ uid: student.uid, preset: tier2Preset })
          : await createTier1FullMock({ uid: student.uid });
      onStartTest(test);
    } catch (err) {
      setTier1Error(
        err instanceof Error
          ? err.message
          : `Unable to initialize ${selectedTier === 'tier2' ? 'Tier-II' : 'Tier-I'} Full Mock.`
      );
    } finally {
      setTier1Busy(false);
    }
  };

  const launchTopicQuestionsAsTest = async (opts: {
    subject: SubjectKey;
    title: string;
    questionsToRun: QuestionDoc[];
    durationMinutes: number;
  }) => {
    const pos = selectedTier === 'tier2' ? 3 : scoringConfig.pointsPerCorrect;
    const neg = selectedTier === 'tier2' ? 1 : scoringConfig.negativeMarks;
    const fallbackDoc: MockTestDoc = {
      id: `topic_${opts.subject}_${Date.now()}`,
      title: `${opts.title} · Topic Drill (${opts.questionsToRun.length} Qs)`,
      subjectScope: opts.subject,
      durationMinutes: opts.durationMinutes,
      positiveMarks: pos,
      negativeMarks: neg,
      questionIds: opts.questionsToRun.map((q) => q.id),
      questionCount: opts.questionsToRun.length,
      published: false,
      createdBy: student.uid,
      examTier: selectedTier,
      assessmentType: 'topic_drill',
      topicTag: opts.title,
      updatedAt: Date.now(),
    };
    if (onStartTopicTest) {
      onStartTopicTest(fallbackDoc, opts.questionsToRun);
      return;
    }
    const createdTest = await createSmartPracticeTest({
      uid: student.uid,
      title: fallbackDoc.title,
      subjectScope: opts.subject,
      questionIds: fallbackDoc.questionIds,
      durationMinutes: opts.durationMinutes,
      scoringConfig,
      published: false,
      assessmentType: 'topic_drill',
      examTier: selectedTier,
      topicTag: opts.title,
    });
    onStartTest(createdTest);
  };

  const handleLaunchSmartTopicTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSmartTopicError(null);
    setSmartTopicShortfall(null);
    if (!smartTopicSelection?.title.trim()) {
      setSmartTopicError('Select a Subject or Topic from the syllabus dropdown to start.');
      return;
    }
    setSmartTopicBusy(true);
    try {
      const res = await getHybridQuestions({
        tier: selectedTier,
        subject: smartTopicSelection.subject,
        topic: smartTopicSelection.title,
        microTopicId: smartTopicSelection.slug,
        count: smartTopicCount,
        allowAi: platformConfig.aiTutorEnabled,
        firestoreQuestions: localQuestionPool,
        dynamicQuestions,
        overrides: correctedOverrides,
        onSaveDynamicQuestions: (inputs) => saveDynamicQuestionsBatch(inputs, student.uid),
      });

      if (res.questions.length === 0) {
        setSmartTopicError(
          res.fallbackMessage ||
            `Is topic ke questions abhi generate nahi ho sakte, abhi sirf 0 questions available hain.`
        );
        return;
      }

      if (res.questions.length < smartTopicCount) {
        setSmartTopicShortfall({
          topic: smartTopicSelection.title,
          subject: smartTopicSelection.subject,
          availableCount: res.questions.length,
          requestedCount: smartTopicCount,
          availableQuestions: res.questions,
          fallbackMessage: res.fallbackMessage,
        });
        return;
      }

      await launchTopicQuestionsAsTest({
        subject: smartTopicSelection.subject,
        title: smartTopicSelection.title,
        questionsToRun: res.questions,
        durationMinutes: smartTopicTime,
      });
    } catch (err) {
      setSmartTopicError(err instanceof Error ? err.message : 'Unable to start Smart Topic test.');
    } finally {
      setSmartTopicBusy(false);
    }
  };

  const handleConfirmReducedSmartTopic = async () => {
    if (!smartTopicShortfall || smartTopicShortfall.availableQuestions.length === 0) return;
    setSmartTopicError(null);
    setSmartTopicBusy(true);
    try {
      const { subject, topic, availableQuestions } = smartTopicShortfall;
      setSmartTopicShortfall(null);
      await launchTopicQuestionsAsTest({
        subject,
        title: topic,
        questionsToRun: availableQuestions,
        durationMinutes: smartTopicTime,
      });
    } catch (err) {
      setSmartTopicError(err instanceof Error ? err.message : 'Unable to start Smart Topic test.');
    } finally {
      setSmartTopicBusy(false);
    }
  };

  const handleSwitchBroadSmartTopic = async () => {
    if (!smartTopicShortfall) return;
    const subLabel = SUBJECT_LABELS[smartTopicShortfall.subject].short;
    const targetSub = smartTopicShortfall.subject;
    const targetCount = smartTopicShortfall.requestedCount;
    setSmartTopicError(null);
    setSmartTopicBusy(true);
    try {
      const res = await getHybridQuestions({
        tier: selectedTier,
        subject: targetSub,
        count: targetCount,
        allowAi: platformConfig.aiTutorEnabled,
        firestoreQuestions: localQuestionPool,
        dynamicQuestions,
        overrides: correctedOverrides,
        onSaveDynamicQuestions: (inputs) => saveDynamicQuestionsBatch(inputs, student.uid),
      });
      if (res.questions.length === 0) {
        setSmartTopicError(
          res.fallbackMessage ||
            `Is topic ke questions abhi generate nahi ho sakte, abhi sirf 0 questions available hain.`
        );
        return;
      }
      setSmartTopicShortfall(null);
      await launchTopicQuestionsAsTest({
        subject: targetSub,
        title: subLabel,
        questionsToRun: res.questions,
        durationMinutes: smartTopicTime,
      });
    } catch (err) {
      setSmartTopicError(err instanceof Error ? err.message : 'Unable to start broader subject test.');
    } finally {
      setSmartTopicBusy(false);
    }
  };

  const handleTargetPostChange = async (nextPost: string) => {
    if (!nextPost.trim() || nextPost === student.targetPost) return;
    setGamificationSaving(true);
    try {
      const updated = await updateStudentGamificationState(student.uid, {
        targetPost: nextPost,
      });
      onProfileUpdated?.(updated);
    } catch {
      onProfileUpdated?.({ ...student, targetPost: nextPost });
    } finally {
      setGamificationSaving(false);
    }
  };

  const handleTogglePhysicalItem = async (field: keyof PhysicalChecklistState) => {
    const base = student.physicalChecklist ?? DEFAULT_PHYSICAL_CHECKLIST;
    const nextChecklist: PhysicalChecklistState = {
      ...base,
      [field]: !base[field],
    };
    onProfileUpdated?.({ ...student, physicalChecklist: nextChecklist });
    setGamificationSaving(true);
    try {
      const updated = await updateStudentGamificationState(student.uid, {
        physicalChecklist: nextChecklist,
      });
      onProfileUpdated?.(updated);
    } catch {
      // Optimistic state already updated
    } finally {
      setGamificationSaving(false);
    }
  };

  const resolvedDreamPost = useMemo(
    () => resolveDreamPost(student.targetPost),
    [student.targetPost]
  );

  const syllabusMastery = student.syllabusMastery ?? {};
  const legacyToCanonicalStats = useMemo(() => {
    const bySlug: Record<string, { mastered: boolean; bestAccuracy: number; attemptsCount: number }> = {};
    const flat = flattenSyllabusCatalog(DEFAULT_SYLLABUS_CATALOG);
    for (const ch of MICRO_SYLLABUS_CHAPTERS) {
      const legacy = syllabusMastery[ch.slug];
      const canonical = flat.find((t) => t.legacySlug === ch.slug);
      const rec = canonical ? canonicalProgressMap[canonical.microTopicId] : undefined;
      const bestAccuracy = Math.max(legacy?.bestAccuracy ?? 0, rec?.bestAccuracy ?? 0);
      const attemptsCount = Math.max(legacy?.attempts ?? 0, rec?.testsAttempted ?? 0);
      const mastered = Boolean(legacy?.mastered) || bestAccuracy >= 60;
      bySlug[ch.slug] = { mastered, bestAccuracy, attemptsCount };
    }
    return bySlug;
  }, [syllabusMastery, canonicalProgressMap]);

  const masteredChapterCount = useMemo(
    () => MICRO_SYLLABUS_CHAPTERS.filter((ch) => Boolean(legacyToCanonicalStats[ch.slug]?.mastered)).length,
    [legacyToCanonicalStats]
  );

  const aspirantCoach = useMemo(
    () =>
      computeAspirantCoachSummary({
        targetPost: student.targetPost,
        displayName: giftPrefs.nickname || student.displayName,
        attempts,
        sessionLogs,
        pendingVaultCount,
        dailyGoal,
        todayDailyStats: dailyStatsByDate?.[getIstDateKey()] ?? null,
      }),
    [
      student.targetPost,
      student.displayName,
      giftPrefs.nickname,
      attempts,
      sessionLogs,
      pendingVaultCount,
      dailyGoal,
      dailyStatsByDate,
    ]
  );

  const dueRevisionCount = useMemo(
    () => revisionItems.filter((r) => isRevisionDueNow(r)).length,
    [revisionItems]
  );

  const vocabSummary = useMemo(() => {
    void vocabTick;
    return summarizeVocabProgress(SSC_VOCAB_DECK, student.uid);
  }, [student.uid, vocabTick]);

  const examCountdown = useMemo(
    () => computeExamCountdown(giftPrefs.targetDateIso),
    [giftPrefs.targetDateIso]
  );

  const giftMilestones = useMemo(
    () =>
      evaluateMilestoneRewards(
        {
          currentStreakDays: aspirantCoach.streak.currentStreakDays,
          questionsAttempted: lifetimeStats.questionsAttempted,
          mocksCompleted: lifetimeStats.mocksCompleted,
          calcBestQpm: calcStats.bestQpm,
          vocabMasteredCount: vocabSummary.masteredCount,
        },
        giftPrefs
      ),
    [
      aspirantCoach.streak.currentStreakDays,
      lifetimeStats.questionsAttempted,
      lifetimeStats.mocksCompleted,
      calcStats.bestQpm,
      vocabSummary.masteredCount,
      giftPrefs,
    ]
  );

  const navBackButton =
    activeTab !== 'overview'
      ? { label: 'Back', onClick: handleBackFromSubView }
      : selectedMissionTask
        ? { label: 'All Tests', onClick: () => setSelectedMissionTaskId(null) }
        : onReturnToAdmin
          ? { label: 'Back to Admin', onClick: onReturnToAdmin }
          : null;

  return (
    <div className="min-h-screen bg-arena-backdrop text-slate-900 dark:text-slate-100 transition-colors">
      <TopNav
        tabs={[
          { id: 'overview', label: 'Today' },
          { id: 'syllabus', label: 'Study & Syllabus' },
          { id: 'groups', label: 'Group Rooms' },
          {
            id: 'vault',
            label: pendingVaultCount > 0 ? `Revision Vault (${pendingVaultCount})` : 'Revision Vault',
          },
          { id: 'progress', label: 'Analytics' },
          { id: 'profile', label: 'Profile' },
        ]}
        activeTab={
          activeTab === 'pending' || activeTab === 'completed'
            ? 'overview'
            : activeTab === 'leaderboard'
              ? 'progress'
              : activeTab
        }
        backButton={navBackButton}
        onOpenGlobalSearch={(q) => {
          setGlobalSearchInitialQuery(q ?? '');
          setShowGlobalSearch(true);
        }}
        onOpenRules={giftPrefs.calmFocusMode ? undefined : onOpenRules}
        notificationSlot={
          <NotificationBell
            tests={combinedAvailableTests}
            tasks={tasks}
            supportTickets={supportTickets}
            pendingVaultCount={pendingVaultCount}
            onLaunchTest={(t) => void launchMaybeLocalTest(t)}
            onNavigateTab={(tabId) => navigateTab(tabId as StudentTabId)}
            onAckSupportTicket={onAckSupportTicket}
          />
        }
        onSelectTab={(id) => {
          navigateTab(id as StudentTabId);
        }}
        onSignOut={onSignOut}
      />

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
        {platformConfig.maintenanceBanner.trim().length > 0 && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/35 px-4 py-3 text-xs text-amber-950 dark:text-amber-100"
          >
            <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            <p className="font-medium leading-relaxed">{platformConfig.maintenanceBanner}</p>
          </div>
        )}
        {/* Personal Arena Header: Exam Countdown, Study Tools & Core Signals */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="studio-surface relative overflow-hidden rounded-2xl p-6 sm:p-7"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-blue-600/90 via-indigo-500/70 to-transparent"
          />
          <div className="relative flex flex-col gap-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex items-start gap-4 min-w-0">
                {student.avatarDataUrl ? (
                  <img
                    src={student.avatarDataUrl}
                    alt={student.displayName}
                    className="h-14 w-14 sm:h-16 sm:w-16 rounded-2xl object-cover border border-slate-200 dark:border-white/[0.12] shrink-0 shadow-xs"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-2xl bg-slate-950 dark:bg-blue-600/20 border border-slate-900 dark:border-blue-400/30 font-display text-xl sm:text-2xl font-extrabold text-white dark:text-blue-200 shadow-xs"
                  >
                    {(giftPrefs.nickname || student.displayName || 'A').trim().charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs">
                    {!giftPrefs.calmFocusMode && <RankBadge tier={rankTier} variant="hero" />}
                    <span className="font-mono text-[11px] font-medium text-slate-600 dark:text-slate-300">
                      {!giftPrefs.calmFocusMode ? `Slot #${student.slotNumber} · ` : ''}
                      {student.targetPost} ({resolvedDreamPost.tier1Cutoff}/200)
                    </span>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                    <button
                      type="button"
                      onClick={() => setShowGiftSettings(true)}
                      className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold cursor-pointer transition-colors hover:underline ${
                        examCountdown.hasDate
                          ? 'text-blue-700 dark:text-blue-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {examCountdown.hasDate
                          ? `${examCountdown.daysRemaining}d left · ${giftPrefs.targetExamName}`
                          : `Set ${giftPrefs.targetExamName} Date`}
                      </span>
                    </button>
                  </div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white [text-wrap:balance]">
                    {formatWelcomeTitle(student.targetPost, giftPrefs.nickname || student.displayName)}
                  </h1>
                  {giftPrefs.dailyNote.trim() && (
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      {giftPrefs.dailyNote}
                    </p>
                  )}
                  {!giftPrefs.calmFocusMode && (
                    <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      XP Rule (&ge;60% correct): +{scoringConfig.xpAttemptBase} base · +{scoringConfig.xpPerCorrect}{' '}
                      XP/correct · +{scoringConfig.xpAccuracyBonus} bonus at &ge;
                      {scoringConfig.xpAccuracyThreshold}%
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowGiftSettings(true)}
                className="self-start inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 dark:border-white/[0.1] bg-slate-50/90 dark:bg-white/[0.04] px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.08] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer transition-all"
              >
                <Gift className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <span className="font-mono tabular-nums">
                  {giftMilestones.filter((m) => m.unlocked).length}/{giftMilestones.length}
                </span>
                <span>Rewards</span>
              </button>
            </div>

            {/* Unified High-ROI Daily Study Tools Strip */}
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Exam Tier Filter"
                className="inline-flex rounded-xl border border-slate-200/90 dark:border-white/[0.1] bg-slate-100 dark:bg-[#0f141d] p-0.5 shrink-0"
              >
                <button
                  type="button"
                  onClick={() => handleTierChange('tier1')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                    selectedTier === 'tier1'
                      ? 'bg-blue-700 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Tier-I
                </button>
                <button
                  type="button"
                  onClick={() => handleTierChange('tier2')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                    selectedTier === 'tier2'
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Tier-II
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowCalcSpeed(true)}
                className="btn-cta-sheen inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-slate-950/15 dark:shadow-blue-600/20 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer transition-all"
              >
                <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                <span>5-Min Speed Drill</span>
              </button>
              <button
                type="button"
                onClick={() => setShowVocabDeck(true)}
                className="studio-interactive inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-[#141c2c] px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/[0.08] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpenCheck className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                <span>Vocab Cards ({vocabSummary.dueCount} due)</span>
              </button>
              <button
                type="button"
                onClick={() => setShowLastMinuteRevision(true)}
                className="studio-interactive inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-[#141c2c] px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/[0.08] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Star className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" aria-hidden="true" />
                <span>Last-Minute ★</span>
              </button>
              {onOpenDestSimulator && (
                <button
                  type="button"
                  onClick={onOpenDestSimulator}
                  className="studio-interactive inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-[#141c2c] px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/[0.08] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Keyboard className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                  <span>DEST &amp; Computer</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowYearWisePyq(true)}
                className="studio-interactive inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-[#141c2c] px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/[0.08] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CalendarDays className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>Year-Wise PYQs</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCurrentAffairs(true)}
                className="studio-interactive inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-[#141c2c] px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/[0.08] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Newspaper className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                <span>Current Affairs</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCutoffPredictor(true)}
                className="studio-interactive inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-[#141c2c] px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/[0.08] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <TrendingUp className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>Cutoff Predictor</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCustomMockBuilder(true)}
                className="studio-interactive inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-[#141c2c] px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/[0.08] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                <span>Custom Blueprint</span>
              </button>
              {pendingTestsCount > 0 && (
                <button
                  type="button"
                  onClick={() => navigateTab('pending')}
                  className="studio-interactive inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-300/80 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100/70 dark:hover:bg-amber-500/20 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Clock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  <span>Pending ({pendingTestsCount})</span>
                </button>
              )}
            </div>
          </div>

          {giftPrefs.calmFocusMode ? (
            <div className="mt-6 space-y-4 border-t border-slate-200/80 dark:border-white/[0.08] pt-5">
              <div className="grid grid-cols-1 divide-y sm:grid-cols-3 sm:divide-y-0 sm:divide-x divide-slate-200/80 dark:divide-white/[0.08]">
                <div className="py-3 sm:py-1 sm:pr-5">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    Today Accuracy
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between font-mono tabular-nums">
                    <span className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                      {dailyStats.todayAccuracyPct}%
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {lifetimeStats.mocksCompleted} mocks done
                    </span>
                  </div>
                </div>
                <div className="py-3 sm:py-1 sm:px-5">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    Study Streak
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between font-mono tabular-nums">
                    <span className="inline-flex items-center gap-1.5 text-2xl font-bold text-amber-700 dark:text-amber-400">
                      <Flame className="h-5 w-5" aria-hidden="true" />
                      {aspirantCoach.streak.currentStreakDays}d
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Best {aspirantCoach.streak.bestStreakDays}d · {calcStats.bestQpm.toFixed(1)} QPM
                    </span>
                  </div>
                </div>
                <div className="py-3 sm:py-1 sm:pl-5">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    Due Revision Today
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between font-mono tabular-nums">
                    <span className="text-2xl font-bold text-blue-700 dark:text-blue-400">
                      {dueRevisionCount + vocabSummary.dueCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigateTab('vault')}
                      className="font-sans text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      {dueRevisionCount} Vault · {vocabSummary.dueCount} Vocab →
                    </button>
                  </div>
                </div>
              </div>

              {(() => {
                const nextLocked = giftMilestones.find((m) => !m.unlocked);
                const latestUnlocked = [...giftMilestones].reverse().find((m) => m.unlocked);
                return (
                  <button
                    type="button"
                    onClick={() => setShowGiftSettings(true)}
                    className="w-full flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-white/[0.03] px-4 py-2.5 text-left text-xs hover:border-slate-300 dark:hover:border-white/[0.15] cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Gift className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                      <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {nextLocked
                          ? `Next Treat (${nextLocked.title} · ${nextLocked.progressText}): ${nextLocked.rewardText}`
                          : `All ${giftMilestones.length} Milestones Unlocked! Latest: ${latestUnlocked?.rewardText ?? ''}`}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 shrink-0">
                      Customize Treats →
                    </span>
                  </button>
                );
              })()}
            </div>
          ) : (
            <>
              <div className="mt-6 grid grid-cols-2 gap-y-4 border-t border-slate-200/80 dark:border-white/[0.08] pt-5 sm:grid-cols-5 sm:divide-x sm:divide-slate-200/80 dark:sm:divide-white/[0.08]">
                <div className="pr-4">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    Cohort Rank
                  </div>
                  <div className="mt-1.5 font-mono text-2xl font-bold text-slate-950 dark:text-white tabular-nums">
                    {myRankIndex >= 0 ? `#${myRankIndex + 1} / ${ranked.length}` : '—'}
                  </div>
                </div>
                <div className="sm:px-4">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    Total XP
                  </div>
                  <motion.div
                    key={myLb?.totalXp ?? 0}
                    initial={{ scale: 1.08 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.35 }}
                    className="mt-1.5 font-mono text-2xl font-bold text-blue-700 dark:text-blue-400 tabular-nums"
                  >
                    {myLb?.totalXp ?? 0} XP
                  </motion.div>
                </div>
                <div className="pr-4 sm:px-4">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    Today Average Accuracy
                  </div>
                  <div className="mt-1.5 font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {dailyStats.todayAccuracyPct}%
                  </div>
                </div>
                <div className="sm:px-4">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    Study Time
                  </div>
                  <div className="mt-1.5 font-mono text-2xl font-bold text-slate-950 dark:text-white tabular-nums">
                    <LiveStudyTimeValue
                      uid={student.uid}
                      baseTotalSec={dailyStats.todayStudyTimeSec}
                      liveBaselineSec={liveSessionOverride?.activeDurationSec ?? 0}
                    />
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-1 sm:pl-4">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    Reward Rate
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTab('progress')}
                    className="mt-1.5 text-left font-mono text-lg sm:text-xl font-bold text-amber-700 dark:text-amber-400 hover:underline tabular-nums cursor-pointer"
                  >
                    {dailyStats.todayRewardMultiplier.toFixed(2)}x · {dailyStats.todayRewardTierLabel}
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 rounded-xl border border-slate-200/70 dark:border-slate-800/80 bg-slate-50/60 dark:bg-[#0f141d]/80 px-4 py-3 sm:grid-cols-3">
                <div>
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Total Mock Completed</div>
                  <div className="mt-0.5 font-mono text-base font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {lifetimeStats.mocksCompleted}{' '}
                    <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                      ({lifetimeStats.totalSubmissions} submitted)
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Total Question Attempted</div>
                  <div className="mt-0.5 font-mono text-base font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {dailyStats.totalQuestionsAttemptedAllTime}{' '}
                    <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                      / {lifetimeStats.questionsFaced} faced
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Total Correct Questions</div>
                  <div className="mt-0.5 font-mono text-base font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {dailyStats.todayCorrectQuestions}{' '}
                    <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                      / {dailyStats.todayQuestionsAttempted} Qs today
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}
        </motion.section>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
        {activeTab === 'syllabus' && (
          <SyllabusTrackerPanel
            student={student}
            questions={mergedQuestionPool}
            dynamicQuestions={dynamicQuestions}
            correctedOverrides={correctedOverrides}
            scoringConfig={scoringConfig}
            revisionItems={revisionItems}
            initialTopicId={pendingStudyTopicId}
            onClearInitialTopic={() => setPendingStudyTopicId(null)}
            onStartTopicTest={(topicTest, exactQuestions) => {
              if (onStartTopicTest) {
                onStartTopicTest(topicTest, exactQuestions);
              } else {
                onStartTest(topicTest);
              }
            }}
            onQuestionsUpdated={() => {
              void fetchAllQuestionsOnce().then((qs) => {
                if (qs.length > 0) setLocalQuestionPool(qs);
              });
            }}
          />
        )}

        {activeTab === 'groups' && (
          <GroupMockTestPanel
            student={student}
            questions={mergedQuestionPool}
            dynamicQuestions={dynamicQuestions}
            correctedOverrides={correctedOverrides}
            tests={combinedAvailableTests}
            scoringConfig={scoringConfig}
            initialInviteCode={initialInviteCode}
            onLaunchGroupExam={(room) => {
              if (onLaunchGroupExam) {
                onLaunchGroupExam(room);
              }
            }}
          />
        )}

        {activeTab === 'pending' && (
          <PendingTestsPanel
            tests={tests}
            attempts={attempts}
            testDrafts={testDrafts}
            revisionItems={revisionItems}
            onBack={handleBackFromSubView}
            onResumeDraft={onStartTest}
            onResumeIncompleteAttempt={(test, attemptId) => {
              if (onResumeIncompleteAttempt) {
                onResumeIncompleteAttempt(test, attemptId);
              } else {
                onStartTest(test);
              }
            }}
            onOpenVault={() => navigateTab('vault')}
          />
        )}

        {activeTab === 'profile' && (
          <StudentProfilePanel
            student={student}
            backupDoc={backupDoc}
            attempts={attempts}
            revisionItems={revisionItems}
            sessionLogs={sessionLogs}
            tests={tests}
            minFullMockQuestions={platformConfig.minFullMockQuestions}
            onProfileUpdated={(updated) => onProfileUpdated?.(updated)}
            onPrintReport={() => setShowPrintReport(true)}
            onOpenRules={onOpenRules}
            onOpenGiftSettings={() => setShowGiftSettings(true)}
            onBack={handleBackFromSubView}
          />
        )}

        {activeTab === 'completed' && (
          <CompletedTestsPanel
            uid={student.uid}
            loginId={student.loginId}
            studentName={student.displayName}
            targetPost={student.targetPost}
            attempts={attempts}
            tests={tests}
            revisionItems={revisionItems}
            scoringConfig={scoringConfig}
            platformConfig={platformConfig}
            onBack={handleBackFromSubView}
            onLaunchRevisionTest={onStartTest}
          />
        )}

        {activeTab === 'progress' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => navigateTab('leaderboard')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131924] px-3.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Award className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                <span>View Cohort Leaderboard</span>
              </button>
            </div>
            <ProgressChartPanel
              studentName={student.displayName}
              summary={activitySummary}
              attempts={attempts}
              tests={combinedAvailableTests}
              minFullMockQuestions={platformConfig.minFullMockQuestions}
              sessionLogs={sessionLogs}
              revisionItems={revisionItems}
              totalXp={myLb?.totalXp ?? 0}
              cohortEntries={leaderboard}
              liveSessionOverride={liveSessionOverride}
              targetBenchmarkCutoff={resolvedDreamPost.tier1Cutoff}
              targetPostLabel={resolvedDreamPost.label}
              showAttendanceTable={true}
              onPrintReport={() => setShowPrintReport(true)}
            />
            <LeaderboardPanel
              entries={leaderboard}
              profiles={cohortProfiles}
              attempts={attempts}
              currentUid={student.uid}
              recentLedger={xpLedger}
              sessionLogs={sessionLogs}
            />
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 pt-4">
              <button
                type="button"
                onClick={handleBackFromSubView}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#faf9f6] dark:bg-[#1e2431] px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to Mocks &amp; Tasks</span>
              </button>
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#faf9f6] dark:bg-[#1e2431] px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to Top</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'leaderboard' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => navigateTab('progress')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131924] px-3.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <span>Open Progress &amp; Analytics</span>
              </button>
            </div>
            <LeaderboardPanel
              entries={leaderboard}
              profiles={cohortProfiles}
              attempts={attempts}
              currentUid={student.uid}
              recentLedger={xpLedger}
              sessionLogs={sessionLogs}
            />
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 pt-4">
              <button
                type="button"
                onClick={handleBackFromSubView}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#faf9f6] dark:bg-[#1e2431] px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to Mocks &amp; Tasks</span>
              </button>
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#faf9f6] dark:bg-[#1e2431] px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to Top</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'vault' && (
          <RevisionVault
            uid={student.uid}
            loginId={student.loginId}
            studentName={student.displayName}
            items={revisionItems}
            attempts={attempts}
            tests={combinedAvailableTests}
            questions={mergedQuestionPool}
            dynamicQuestions={dynamicQuestions}
            correctedOverrides={correctedOverrides}
            selectedTier={selectedTier}
            scoringConfig={scoringConfig}
            launchingTest={pracBusy}
            onBack={handleBackFromSubView}
            onLaunchVaultTest={handleLaunchVaultTest}
            onLaunchAdaptiveMiniMock={onStartTest}
          />
        )}

        {activeTab === 'overview' && (
          <div className="space-y-6">
            <AspirantCoachCard
              coach={aspirantCoach}
              dailyGoalValue={dailyGoal}
              onChangeDailyGoal={handleChangeDailyGoal}
              onQuickFocusDrill={handleQuickFocusDrill}
              onOpenFormulaBooster={() => setShowFormulaBooster(true)}
              pracBusy={pracBusy}
            />

            {/* Continue Learning + Transparent Adaptive Daily Study Plan */}
            {(() => {
              const dueRevisionCount = revisionItems.filter((r) => isRevisionDueNow(r)).length;
              const activeDraftTest = testDrafts
                .map((d) => ({ draft: d, test: tests.find((t) => t.id === d.testId) }))
                .find((pair) => Boolean(pair.test));
              const tagCounts: Partial<Record<MistakeTagId, number>> = {};
              for (const item of revisionItems) {
                if (!item.mastered && item.mistakeTag) {
                  const k = item.mistakeTag as MistakeTagId;
                  tagCounts[k] = (tagCounts[k] ?? 0) + 1;
                }
              }
              const weeklyStudyMinutes = Math.round(activitySummary.totalStudyMinutes || 0);
              const adaptivePlan = buildAdaptiveDailyStudyPlan({
                coach: aspirantCoach,
                dueRevisionCount,
                weeklyStudyMinutes,
                pendingVaultTotal: pendingVaultCount,
                mistakeTagCounts: tagCounts,
              });

              return (
                <section className="studio-surface rounded-2xl p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 dark:border-white/[0.08] pb-3">
                    <div>
                      <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                        Continue Learning &amp; Adaptive Today Plan
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Transparent rule-based daily steps tuned to your due Revision Vault cards, subject accuracy, and mistake history
                      </p>
                    </div>
                    {activeDraftTest?.test && (
                      <button
                        type="button"
                        onClick={() => onStartTest(activeDraftTest.test!)}
                        className="btn-cta-sheen inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer shrink-0 transition-colors"
                      >
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Resume Paused: {activeDraftTest.test.title.slice(0, 28)}</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
                    {adaptivePlan.map((step) => (
                      <div
                        key={step.id}
                        className="studio-interactive flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.025] p-4 hover:border-blue-300/80 dark:hover:border-blue-500/35 hover:bg-white dark:hover:bg-[#172133]"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-[11px] font-mono font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
                            <span>~{step.targetMinutes} min</span>
                          </div>
                          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug">
                            {step.title}
                          </h3>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                            {step.reason}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={pracBusy}
                          onClick={() => {
                            if (step.actionType === 'revision_vault') navigateTab('vault');
                            else if (step.actionType === 'focus_drill' && step.focusSubject) {
                              void handleQuickFocusDrill(step.focusSubject);
                            } else if (step.actionType === 'dest_practice' && onOpenDestSimulator) {
                              onOpenDestSimulator();
                            } else {
                              navigateTab('syllabus');
                            }
                          }}
                          className="w-full rounded-lg border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-[#141c2c] px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-blue-500 dark:hover:border-blue-400 hover:text-blue-700 dark:hover:text-blue-300 cursor-pointer disabled:opacity-50 transition-colors"
                        >
                          {step.actionLabel} →
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })()}

            {/* Unified 2-Column Exam & Practice Studio (Calm, Zero-Overlap Layout) */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left Card: Exam & Daily Mock Center (Daily Mock | Tier-I / Tier-II CBT Engine) */}
              <section
                className={`studio-surface rounded-2xl border-t-2 ${
                  overviewExamTab === 'simulator' && selectedTier === 'tier2'
                    ? 'border-t-emerald-600 dark:border-t-emerald-500'
                    : 'border-t-blue-700 dark:border-t-blue-500'
                } p-6 space-y-4 lg:col-span-6`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {overviewExamTab === 'daily' ? "Today's Daily Mock" : 'SSC CGL 2026 Exam Engine'}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {overviewExamTab === 'daily'
                        ? 'Fresh daily full blend + 4 quick sectional sprints'
                        : selectedTier === 'tier2'
                          ? 'Paper-I Sectional & Combined Mains Simulator (+3 / -1)'
                          : 'Official 100-question 4-section Tier-I CBT simulator (+2 / -0.50)'}
                    </p>
                  </div>
                  <div
                    role="group"
                    aria-label="Exam Hub Mode"
                    className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#0f141d] p-1"
                  >
                    <button
                      type="button"
                      onClick={() => setOverviewExamTab('daily')}
                      className={`rounded-md px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                        overviewExamTab === 'daily'
                          ? 'bg-blue-700 text-white'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      Daily Mock
                    </button>
                    <button
                      type="button"
                      onClick={() => setOverviewExamTab('simulator')}
                      className={`rounded-md px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                        overviewExamTab === 'simulator'
                          ? 'bg-blue-700 text-white'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      Tier-I / II CBT
                    </button>
                  </div>
                </div>

                {overviewExamTab === 'daily' ? (
                  <div className="space-y-4">
                    {dailySyncing && !todayDailyTest && !todayDailyTestCompleted ? (
                      <div className="py-2 text-xs text-slate-600 dark:text-slate-400">
                        Generating today&apos;s fresh bilingual SSC CGL Daily Mock automatically...
                      </div>
                    ) : todayDailyTest ? (
                      <>
                        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0f141d] p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700 dark:text-blue-400">
                              <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                              <span>{todayDailyTest.title}</span>
                            </span>
                            <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                              {todayDailyTest.questionCount} Qs · {todayDailyTest.durationMinutes}m
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onStartTest(todayDailyTest)}
                              className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap cursor-pointer transition-colors"
                            >
                              <Play className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>
                                {draftByTestId.has(todayDailyTest.id)
                                  ? `Resume Daily Mock (Q${draftByTestId.get(todayDailyTest.id)!.currentIdx + 1})`
                                  : "Attempt Today's Daily Mock"}
                              </span>
                            </button>
                            {pendingVaultCount > 0 && (
                              <button
                                type="button"
                                disabled={pracBusy}
                                onClick={() =>
                                  handleLaunchVaultTest({ subjectScope: 'full', includeMastered: false })
                                }
                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/40 disabled:opacity-50 whitespace-nowrap cursor-pointer transition-colors"
                              >
                                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Re-Test {pendingVaultCount} Vault Mistakes</span>
                              </button>
                            )}
                          </div>
                        </div>
                        {todayDailySectionals.length > 0 && (
                          <div className="space-y-2">
                            <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                              Daily Sectional Sprints
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {todayDailySectionals.map((sec) => (
                                <button
                                  key={sec.id}
                                  type="button"
                                  onClick={() => onStartTest(sec)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#18202c] px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-blue-400 hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer transition-colors"
                                >
                                  <Play className="h-3 w-3 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                                  <span>{SUBJECT_LABELS[sec.subjectScope as SubjectKey]?.short ?? sec.subjectScope} ({sec.questionCount}Q)</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    ) : todayDailyTestCompleted ? (
                      <div className="space-y-3">
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          <span>Today&apos;s Daily Live Mock completed</span>
                        </div>
                        {todayDailySectionals.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {todayDailySectionals.map((sec) => (
                              <button
                                key={sec.id}
                                type="button"
                                onClick={() => onStartTest(sec)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#18202c] px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-blue-400 cursor-pointer transition-colors"
                              >
                                <Play className="h-3 w-3 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                                <span>{SUBJECT_LABELS[sec.subjectScope as SubjectKey]?.short ?? sec.subjectScope} ({sec.questionCount}Q)</span>
                              </button>
                            ))}
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => navigateTab('completed')}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#faf9f6] dark:bg-[#18202c] px-3.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                        >
                          <span>Review Solutions in Completed ({completedGroupsCount})</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Generate today&apos;s fresh Daily Live Mock &amp; 4 Sectional Sprints from verified bank + AI.
                        </p>
                        <button
                          type="button"
                          disabled={pracBusy}
                          onClick={async () => {
                            setPracBusy(true);
                            try {
                              await ensureDailyAutomationSuite({
                                scoringConfig,
                                revisionItems,
                                examTier: selectedTier,
                              });
                            } finally {
                              setPracBusy(false);
                            }
                          }}
                          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer transition-colors"
                        >
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{pracBusy ? 'Creating Daily Suite...' : "Create Today's Daily Mock & Sectionals"}</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div
                        role="group"
                        aria-label="Tier-I or Tier-II Exam Mode Toggle"
                        className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#0f141d] p-1"
                      >
                        <button
                          type="button"
                          aria-pressed={selectedTier === 'tier1'}
                          onClick={() => handleTierChange('tier1')}
                          className={`rounded-md px-3.5 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                            selectedTier === 'tier1'
                              ? 'bg-blue-700 text-white'
                              : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          Tier-I
                        </button>
                        <button
                          type="button"
                          aria-pressed={selectedTier === 'tier2'}
                          onClick={() => handleTierChange('tier2')}
                          className={`rounded-md px-3.5 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                            selectedTier === 'tier2'
                              ? 'bg-emerald-700 text-white'
                              : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          Tier-II · Mains
                        </button>
                      </div>
                    </div>

                    {selectedTier === 'tier2' && (
                      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Tier-II Paper Preset">
                        {(
                          [
                            { id: 'paper1_section1', label: 'Section-I · Math + GI (60 Qs)' },
                            { id: 'paper1_section2', label: 'Section-II · Eng + GA (70 Qs)' },
                            { id: 'compact_100', label: 'Combined Sim (100 Qs)' },
                            ...(student.optInPaper2Jso
                              ? [{ id: 'paper2_statistics', label: 'Paper-II · Statistics (JSO)' } as const]
                              : []),
                            ...(student.optInPaper3Aao
                              ? [{ id: 'paper3_finance', label: 'Paper-III · Finance (AAO)' } as const]
                              : []),
                          ] as const
                        ).map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              setTier2Preset(preset.id);
                              setTier1Error(null);
                            }}
                            className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                              tier2Preset === preset.id
                                ? 'border-emerald-700 bg-emerald-700 text-white'
                                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0f141d] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    )}

                    {tier1Error && (
                      <p className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-3 py-2 text-xs text-red-900 dark:text-red-200">
                        {tier1Error}
                      </p>
                    )}

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 text-xs">
                      <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-[#0f141d] px-3 py-2">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">Questions</div>
                        <div className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                          {selectedTier === 'tier1'
                            ? '100 Qs (25×4)'
                            : tier2Preset === 'paper1_section1'
                              ? '60 Qs (30+30)'
                              : tier2Preset === 'paper1_section2'
                                ? '70 Qs (45+25)'
                                : tier2Preset === 'paper2_statistics' || tier2Preset === 'paper3_finance'
                                  ? 'Up to 100 Qs'
                                  : '100 Qs (Weighted)'}
                        </div>
                      </div>
                      <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-[#0f141d] px-3 py-2">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">Total Timer</div>
                        <div className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                          {selectedTier === 'tier1'
                            ? '60 Minutes'
                            : tier2Preset === 'compact_100'
                              ? '100 Minutes'
                              : tier2Preset === 'paper2_statistics' || tier2Preset === 'paper3_finance'
                                ? 'Up to 120 Min'
                                : '60 Minutes'}
                        </div>
                      </div>
                      <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-[#0f141d] px-3 py-2">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">Max Marks</div>
                        <div className="font-mono font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                          {selectedTier === 'tier1'
                            ? '200 Marks'
                            : tier2Preset === 'paper1_section1'
                              ? '180 Marks'
                              : tier2Preset === 'paper1_section2'
                                ? '210 Marks'
                                : tier2Preset === 'paper2_statistics' || tier2Preset === 'paper3_finance'
                                  ? '200 Marks'
                                  : '300 Marks'}
                        </div>
                      </div>
                      <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-[#0f141d] px-3 py-2">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">Marking</div>
                        <div className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {selectedTier === 'tier2' &&
                          tier2Preset !== 'paper2_statistics' &&
                          tier2Preset !== 'paper3_finance'
                            ? '+3.0 / -1.00'
                            : '+2.0 / -0.50'}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {selectedTier === 'tier1'
                          ? 'Order: GI & Reasoning → General Awareness → Quant → English'
                          : tier2Preset === 'paper1_section1'
                            ? 'Paper-I Section-I: Mathematical Abilities (30) + GI & Reasoning (30)'
                            : tier2Preset === 'paper1_section2'
                              ? 'Paper-I Section-II: English Language (45) + General Awareness (25)'
                              : tier2Preset === 'paper2_statistics'
                                ? 'Optional Paper-II (JSO): Statistics isolated pool'
                                : tier2Preset === 'paper3_finance'
                                  ? 'Optional Paper-III (AAO): Finance & Economics isolated pool'
                                  : 'Paper-I Sim: Quant (25) → Reasoning (25) → English (30) → GA (20)'}
                      </span>
                      <button
                        type="button"
                        disabled={tier1Busy}
                        onClick={handleLaunchTier1Mock}
                        className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer transition-colors ${
                          selectedTier === 'tier2'
                            ? 'bg-emerald-700 hover:bg-emerald-800'
                            : 'bg-blue-700 hover:bg-blue-800'
                        }`}
                      >
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {tier1Busy
                            ? 'Assembling Verified Qs...'
                            : selectedTier === 'tier1'
                              ? 'Start Tier-I Full Mock'
                              : tier2Preset === 'paper1_section1'
                                ? 'Start Tier-II Section-I (60 Qs)'
                                : tier2Preset === 'paper1_section2'
                                  ? 'Start Tier-II Section-II (70 Qs)'
                                  : tier2Preset === 'paper2_statistics'
                                    ? 'Start Paper-II (Statistics)'
                                    : tier2Preset === 'paper3_finance'
                                      ? 'Start Paper-III (Finance/Eco)'
                                      : 'Start Tier-II Combined Sim'}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </section>

              {/* Right Card: Unified Practice Studio (Topic-Wise | Adaptive Weak Mix | Speed & Vocab) */}
              <section
                ref={smartTopicSectionRef}
                className="rounded-2xl border border-slate-200/90 dark:border-slate-800 border-t-2 border-t-indigo-600 dark:border-t-indigo-500 bg-white dark:bg-[#131924] p-6 space-y-4 lg:col-span-6 scroll-mt-6 shadow-[0_4px_16px_-6px_rgba(15,23,42,0.06)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                      <span>Practice Studio</span>
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Topic-wise drills, weak-spot mixed sets, or 5-minute daily boosters
                    </p>
                  </div>
                  <div
                    role="group"
                    aria-label="Practice Studio Mode"
                    className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#0f141d] p-1"
                  >
                    {(
                      [
                        { id: 'topic', label: 'Topic Drill' },
                        { id: 'adaptive', label: 'Adaptive Mix' },
                        { id: 'rich', label: 'RC & DI Sets' },
                        { id: 'boosters', label: 'Speed & Vocab' },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setOverviewPracticeTab(t.id)}
                        className={`rounded-md px-2.5 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                          overviewPracticeTab === t.id
                            ? 'bg-indigo-700 text-white'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {overviewPracticeTab === 'topic' && (
                  <>
                    {smartTopicError && (
                      <p className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-3 py-2 text-xs text-red-900 dark:text-red-200">
                        {smartTopicError}
                      </p>
                    )}

                    {smartTopicShortfall && (
                      <div className="rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs space-y-2.5">
                        <div className="font-semibold text-amber-950 dark:text-amber-100">
                          {smartTopicShortfall.fallbackMessage ||
                            `Is topic ke questions abhi generate nahi ho sakte, abhi sirf ${smartTopicShortfall.availableCount} questions available hain.`}
                        </div>
                        <p className="text-[11px] text-amber-800 dark:text-amber-200">
                          Requested {smartTopicShortfall.requestedCount} Qs in &ldquo;{smartTopicShortfall.topic}&rdquo;. Start with the available verified questions or broaden to {SUBJECT_LABELS[smartTopicShortfall.subject].short}:
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={smartTopicBusy}
                            onClick={() => void handleConfirmReducedSmartTopic()}
                            className="rounded-lg bg-amber-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-amber-800 disabled:opacity-50 cursor-pointer"
                          >
                            Start with {smartTopicShortfall.availableCount} Verified {smartTopicShortfall.topic} Qs
                          </button>
                          <button
                            type="button"
                            disabled={smartTopicBusy}
                            onClick={() => void handleSwitchBroadSmartTopic()}
                            className="rounded-lg border border-amber-400 dark:border-amber-600 bg-white dark:bg-[#11151d] px-3 py-1.5 text-[11px] font-semibold text-amber-950 dark:text-amber-100 hover:bg-amber-100/70 dark:hover:bg-amber-900/30 disabled:opacity-50 cursor-pointer"
                          >
                            Switch to Broad {SUBJECT_LABELS[smartTopicShortfall.subject].short} ({smartTopicShortfall.requestedCount} Qs)
                          </button>
                        </div>
                      </div>
                    )}

                    <form onSubmit={handleLaunchSmartTopicTest} className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end">
                      <div className="sm:col-span-6">
                        <label
                          htmlFor="smart-topic-dropdown-trigger"
                          className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400"
                        >
                          Syllabus Topic
                        </label>
                        <div className="mt-1">
                          <SyllabusTopicDropdown
                            value={smartTopicSelection}
                            onChange={(next) => {
                              setSmartTopicSelection(next);
                              setSmartTopicShortfall(null);
                              setSmartTopicError(null);
                            }}
                            syllabusMastery={syllabusMastery}
                            disabled={smartTopicBusy}
                          />
                        </div>
                      </div>

                      <div className="sm:col-span-3">
                        <label
                          htmlFor="smart-topic-count"
                          className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400"
                        >
                          Questions
                        </label>
                        <input
                          id="smart-topic-count"
                          type="number"
                          min={1}
                          max={50}
                          value={smartTopicCount}
                          onChange={(e) => {
                            setSmartTopicCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)));
                            setSmartTopicShortfall(null);
                          }}
                          className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-[#faf9f6] dark:bg-[#11151d] px-3 py-2 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label
                          htmlFor="smart-topic-time"
                          className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400"
                        >
                          Timer (m)
                        </label>
                        <input
                          id="smart-topic-time"
                          type="number"
                          min={1}
                          max={180}
                          value={smartTopicTime}
                          onChange={(e) => setSmartTopicTime(Math.max(1, Math.min(180, Number(e.target.value) || 1)))}
                          className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-[#faf9f6] dark:bg-[#11151d] px-3 py-2 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums"
                        />
                      </div>

                      <div className="sm:col-span-12 pt-1">
                        <button
                          type="submit"
                          disabled={smartTopicBusy}
                          className="w-full inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-slate-900 dark:bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-blue-600 disabled:opacity-50 cursor-pointer transition-colors"
                        >
                          <Play className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{smartTopicBusy ? 'Preparing Topic Test...' : 'Start Topic Test'}</span>
                        </button>
                      </div>
                    </form>
                  </>
                )}

                {overviewPracticeTab === 'adaptive' && (
                  <div className="space-y-3">
                    {pracError && (
                      <p className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-3 py-2 text-xs text-red-900 dark:text-red-200">
                        {pracError}
                      </p>
                    )}

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end">
                      <div className="sm:col-span-5">
                        <label htmlFor="prac-scope" className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          Section Focus
                        </label>
                        <select
                          id="prac-scope"
                          value={pracScope}
                          onChange={(e) => setPracScope(e.target.value as 'full' | SubjectKey)}
                          className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-[#faf9f6] dark:bg-[#11151d] px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100"
                        >
                          <option value="full">Mixed SSC CGL (All 4)</option>
                          <option value="quant">Quantitative Aptitude</option>
                          <option value="reasoning">General Intelligence</option>
                          <option value="english">English Comprehension</option>
                          <option value="ga">General Awareness</option>
                        </select>
                      </div>

                      <div className="sm:col-span-3">
                        <label htmlFor="prac-count" className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          Questions
                        </label>
                        <select
                          id="prac-count"
                          value={pracCount}
                          onChange={(e) => setPracCount(Number(e.target.value))}
                          className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-[#faf9f6] dark:bg-[#11151d] px-3 py-2 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100"
                        >
                          <option value={10}>10 Qs (10m)</option>
                          <option value={15}>15 Qs (15m)</option>
                          <option value={25}>25 Qs (25m)</option>
                          <option value={40}>40 Qs (40m)</option>
                        </select>
                      </div>

                      <div className="sm:col-span-4">
                        <button
                          type="button"
                          disabled={pracBusy}
                          onClick={handleLaunchAdaptivePractice}
                          className="w-full inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                        >
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{pracBusy ? 'Preparing...' : 'Launch Mix'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-700 dark:text-slate-300">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={includeVaultInPrac}
                          onChange={(e) => setIncludeVaultInPrac(e.target.checked)}
                          className="accent-blue-700"
                        />
                        <span>Include Revision Vault ({pendingVaultCount} pending)</span>
                      </label>
                      <label
                        className={`inline-flex items-center gap-1.5 ${
                          platformConfig.aiTutorEnabled ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'
                        }`}
                      >
                        <input
                          type="checkbox"
                          disabled={!platformConfig.aiTutorEnabled}
                          checked={platformConfig.aiTutorEnabled ? includeAiFresh : false}
                          onChange={(e) => setIncludeAiFresh(e.target.checked)}
                          className="accent-blue-700"
                        />
                        <span>
                          {platformConfig.aiTutorEnabled
                            ? 'Add fresh AI Qs (+5s)'
                            : 'AI paused'}
                        </span>
                      </label>
                    </div>
                  </div>
                )}

                {overviewPracticeTab === 'rich' && (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Split-screen TCS iON Reading Comprehension, Cloze Tests &amp; interactive SVG Data Interpretation charts:
                    </p>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {RICH_STIMULUS_GROUPS.map((grp) => (
                        <button
                          key={grp.groupId}
                          type="button"
                          onClick={() => {
                            const built = buildRichStimulusPracticeTest(grp.groupId);
                            if (built && onStartTopicTest) {
                              onStartTopicTest(built.test, built.questions);
                            }
                          }}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0f141d] p-3 text-left hover:border-blue-500 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                                grp.mode === 'di'
                                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                  : 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300'
                              }`}
                            >
                              {grp.mode === 'di' ? 'SVG Chart DI' : grp.mode === 'cloze' ? 'Cloze Passage' : 'Editorial RC'}
                            </span>
                            <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                              {grp.durationMinutes}m · +{grp.positiveMarks}/-{grp.negativeMarks}
                            </span>
                          </div>
                          <div className="mt-2 text-xs font-bold text-slate-900 dark:text-white leading-snug">
                            {grp.title}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                            {grp.subtitle}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {overviewPracticeTab === 'boosters' && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <button
                      type="button"
                      onClick={() => setShowCalcSpeed(true)}
                      className="rounded-xl border border-blue-200 dark:border-blue-800/70 bg-blue-50/70 dark:bg-blue-950/30 p-3.5 text-left hover:border-blue-400 cursor-pointer transition-colors"
                    >
                      <Calculator className="h-4 w-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                      <div className="mt-2 text-xs font-bold text-slate-900 dark:text-white">5-Min Speed Drill</div>
                      <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                        Squares, cubes &amp; % fractions
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowVocabDeck(true)}
                      className="rounded-xl border border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/70 dark:bg-indigo-950/30 p-3.5 text-left hover:border-indigo-400 cursor-pointer transition-colors"
                    >
                      <BookOpenCheck className="h-4 w-4 text-indigo-700 dark:text-indigo-400" aria-hidden="true" />
                      <div className="mt-2 text-xs font-bold text-slate-900 dark:text-white">Vocab SM-2 Cards</div>
                      <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                        {vocabSummary.dueCount} due · Hindi tricks
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowLastMinuteRevision(true)}
                      className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 text-left hover:border-amber-400 cursor-pointer transition-colors"
                    >
                      <Star className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                      <div className="mt-2 text-xs font-bold text-slate-900 dark:text-white">Last-Minute ★</div>
                      <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                        Starred formulas &amp; vocab
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowYearWisePyq(true)}
                      className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 p-3.5 text-left hover:border-emerald-400 cursor-pointer transition-colors"
                    >
                      <CalendarDays className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                      <div className="mt-2 text-xs font-bold text-slate-900 dark:text-white">Year-Wise PYQ Papers</div>
                      <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                        2022–2025 Tier-I &amp; Tier-II shifts
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCurrentAffairs(true)}
                      className="rounded-xl border border-sky-200 dark:border-sky-800/70 bg-sky-50/70 dark:bg-sky-950/30 p-3.5 text-left hover:border-sky-400 cursor-pointer transition-colors"
                    >
                      <Newspaper className="h-4 w-4 text-sky-700 dark:text-sky-400" aria-hidden="true" />
                      <div className="mt-2 text-xs font-bold text-slate-900 dark:text-white">Current Affairs 2025–26</div>
                      <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                        Bilingual GK capsules + rapid quiz
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCutoffPredictor(true)}
                      className="rounded-xl border border-violet-200 dark:border-violet-800/70 bg-violet-50/70 dark:bg-violet-950/30 p-3.5 text-left hover:border-violet-400 cursor-pointer transition-colors"
                    >
                      <TrendingUp className="h-4 w-4 text-violet-700 dark:text-violet-400" aria-hidden="true" />
                      <div className="mt-2 text-xs font-bold text-slate-900 dark:text-white">Post Cutoff Predictor</div>
                      <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                        UR/OBC/EWS/SC/ST rank &amp; posts
                      </div>
                    </button>
                  </div>
                )}
              </section>
            </div>

            {/* Dream Post Benchmark Strip (Full 135-Topic Map stays in Study & Syllabus tab when Calm Focus Mode is on) */}
            <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-4 shadow-[0_4px_16px_-6px_rgba(15,23,42,0.06)]">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                    <span>Target Post &amp; Syllabus Progress</span>
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {masteredChapterCount} / {MICRO_SYLLABUS_CHAPTERS.length} chapters mastered · Tier-I benchmark {resolvedDreamPost.tier1Cutoff}/200 ({resolvedDreamPost.ministry})
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    id="dream-post-select"
                    aria-label="Target Post"
                    value={student.targetPost}
                    disabled={gamificationSaving}
                    onChange={(e) => void handleTargetPostChange(e.target.value)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-[#faf9f6] dark:bg-[#11151d] px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100"
                  >
                    {!DREAM_POST_CATALOG.some((p) => p.label === student.targetPost) && (
                      <option value={student.targetPost}>{student.targetPost}</option>
                    )}
                    {DREAM_POST_CATALOG.map((post) => (
                      <option key={post.id} value={post.label}>
                        {post.label}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => setActiveTab('syllabus')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/40 cursor-pointer"
                  >
                    <span>Open Official SSC CGL Study Workspace →</span>
                  </button>
                </div>
              </div>

              {resolvedDreamPost.isInspector && resolvedDreamPost.physicalStandards && (
                <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/20 p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-200">
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      <span>Physical Standards Checklist ({resolvedDreamPost.label})</span>
                    </span>
                    <span className="text-[11px] text-amber-800 dark:text-amber-300">
                      Manual readiness self-verification
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-xs">
                    {(
                      [
                        { key: 'height', label: 'Height', desc: resolvedDreamPost.physicalStandards.height },
                        { key: 'walking', label: 'Walking', desc: resolvedDreamPost.physicalStandards.walking },
                        { key: 'cycling', label: 'Cycling', desc: resolvedDreamPost.physicalStandards.cycling },
                      ] as const
                    ).map((item) => {
                      const checked = Boolean(student.physicalChecklist?.[item.key]);
                      return (
                        <label
                          key={item.key}
                          className={`flex items-start gap-2 rounded-lg border px-3 py-2 cursor-pointer transition-colors ${
                            checked
                              ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-100'
                              : 'border-amber-200 dark:border-amber-800/60 bg-[#faf9f6] dark:bg-[#11151d] text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => void handleTogglePhysicalItem(item.key)}
                            className="mt-0.5 accent-emerald-600"
                          />
                          <div>
                            <div className="font-semibold">{item.label}</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">{item.desc}</div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {!giftPrefs.calmFocusMode && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 border-t border-slate-200 dark:border-slate-800 pt-4">
                  {(['quant', 'reasoning', 'english', 'ga'] as const).map((sub) => {
                    const chapters = MICRO_SYLLABUS_CHAPTERS.filter((c) => c.subject === sub);
                    return (
                      <div
                        key={sub}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0f141d] p-3.5 space-y-2.5"
                      >
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          {SUBJECT_LABELS[sub].en}
                        </div>
                        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                          {chapters.map((ch) => {
                            const entry = syllabusMastery[ch.slug];
                            const mergedStats = legacyToCanonicalStats[ch.slug];
                            const isMastered = Boolean(mergedStats?.mastered);
                            const bestPct = mergedStats?.bestAccuracy ?? entry?.bestAccuracy ?? 0;
                            const topicAttemptsCount = mergedStats?.attemptsCount ?? entry?.attempts ?? 0;
                            return (
                              <div
                                key={ch.slug}
                                className={`flex items-center justify-between gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                                  isMastered
                                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-900 dark:text-emerald-200'
                                    : 'border-slate-200 dark:border-slate-700 bg-[#faf9f6] dark:bg-[#131924] text-slate-700 dark:text-slate-300 hover:border-blue-400'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOverviewPracticeTab('topic');
                                    setSmartTopicSelection({
                                      slug: ch.slug,
                                      title: ch.title,
                                      subject: ch.subject,
                                    });
                                    smartTopicSectionRef.current?.scrollIntoView({
                                      behavior: 'smooth',
                                      block: 'center',
                                    });
                                  }}
                                  className="flex flex-1 min-w-0 items-center justify-between gap-1 text-left cursor-pointer"
                                >
                                  <span className="truncate">{ch.title}</span>
                                  <span className="inline-flex items-center gap-1 shrink-0">
                                    {topicAttemptsCount > 0 && (
                                      <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500 tabular-nums">
                                        {topicAttemptsCount}×
                                      </span>
                                    )}
                                    {isMastered ? (
                                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                                    ) : bestPct > 0 ? (
                                      <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                                        {Math.round(bestPct)}%
                                      </span>
                                    ) : null}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPendingStudyTopicId(ch.slug);
                                    setActiveTab('syllabus');
                                  }}
                                  title={`Study ${ch.title} notes & concepts`}
                                  aria-label={`Read ${ch.title}`}
                                  className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer shrink-0"
                                >
                                  <BookOpen className="h-3 w-3" aria-hidden="true" />
                                  <span>Read</span>
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Available Mock Tests OR Active Mission Qualifying Tests */}
            <section
              ref={missionPanelRef}
              className={`space-y-4 scroll-mt-6 ${giftPrefs.calmFocusMode ? 'lg:col-span-12' : 'lg:col-span-7'}`}
            >
              {selectedMissionTask ? (
                (() => {
                  const mProg = computeTaskProgress(selectedMissionTask, attempts);
                  const mClaimed = claimedTaskIds.has(selectedMissionTask.id);
                  const scaledBonusXp = applyActivityMultiplier(
                    selectedMissionTask.bonusXp,
                    activitySummary.rewardMultiplier
                  );
                  const remaining = Math.max(0, mProg.targetCount - mProg.completedCount);
                  const subjectName =
                    selectedMissionTask.targetSubject === 'all'
                      ? 'any SSC CGL Mock or Sectional'
                      : SUBJECT_LABELS[selectedMissionTask.targetSubject].en;

                  return (
                    <div className="rounded-2xl border-2 border-blue-600 bg-[#faf9f6] dark:bg-[#181d27] p-5 shadow-xs space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedMissionTaskId(null)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#1e2431] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>All Tests ({tests.length})</span>
                        </button>
                        <span className="font-mono text-xs font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                          Mission Reward: +{scaledBonusXp} Bonus XP
                          {scaledBonusXp !== selectedMissionTask.bonusXp
                            ? ` (Base ${selectedMissionTask.bonusXp} × ${activitySummary.rewardMultiplier.toFixed(2)}x)`
                            : ''}
                        </span>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
                          Active Mission Briefing
                        </p>
                        <h2 className="mt-0.5 font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                          {selectedMissionTask.title}
                        </h2>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                          {selectedMissionTask.description}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#141923] p-3.5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            Qualifying Rule: Answer &ge;60% correct on {mProg.targetCount} unique published/daily test(s) covering{' '}
                            <span className="text-blue-700 dark:text-blue-400">{subjectName}</span>
                          </span>
                          <span className="font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                            {mProg.completedCount} / {mProg.targetCount} done
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full bg-blue-700 transition-all"
                            style={{ width: `${mProg.percent}%` }}
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <span className="text-xs text-slate-600">
                            {mClaimed
                              ? `Reward Claimed (+${scaledBonusXp} XP tier)`
                              : mProg.isExpired
                                ? `Mission expired on ${selectedMissionTask.dueDate}.`
                                : mProg.isEligible
                                  ? 'Mission complete! Scratch your card to claim Bonus XP.'
                                  : `${remaining} more unique qualifying test${remaining > 1 ? 's' : ''} needed below to unlock Scratch Card`}
                          </span>
                          {!mClaimed && !mProg.isExpired && mProg.isEligible && (
                            <button
                              type="button"
                              onClick={() => {
                                setClaimMsg(null);
                                setScratchTask(selectedMissionTask);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                            >
                              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Scratch &amp; Claim +{scaledBonusXp} XP</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                      Live Mock &amp; Sectional Tests
                    </h2>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={offlineCacheBusy || tests.length === 0}
                        onClick={() => void handleCacheAllOffline()}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#faf9f6] dark:bg-[#18202c] px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                      >
                        <HardDriveDownload className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        <span>
                          {offlineCacheBusy
                            ? 'Caching Offline...'
                            : offlineSummary.cachedPacksCount > 0
                              ? `Offline Ready (${offlineSummary.cachedPacksCount} packs)`
                              : 'Cache Mocks Offline'}
                        </span>
                      </button>
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {filteredTests.length} pending · {completedGroupsCount} completed
                      </span>
                    </div>
                  </div>
                  {offlineCacheMsg && (
                    <p className="rounded-lg border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/30 px-3 py-2 text-xs text-emerald-900 dark:text-emerald-200">
                      {offlineCacheMsg}
                    </p>
                  )}

                  {activeAvailableTests.length > 0 && (
                    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter mock tests by subject">
                      {(
                        [
                          { id: 'all', label: `All (${activeAvailableTests.length})` },
                          { id: 'full', label: `Full / Tier-I & II (${activeAvailableTests.filter((t) => t.subjectScope === 'full').length})` },
                          { id: 'quant', label: `Quant (${activeAvailableTests.filter((t) => t.subjectScope === 'quant').length})` },
                          { id: 'reasoning', label: `Reasoning (${activeAvailableTests.filter((t) => t.subjectScope === 'reasoning').length})` },
                          { id: 'english', label: `English (${activeAvailableTests.filter((t) => t.subjectScope === 'english').length})` },
                          { id: 'ga', label: `GA / GS (${activeAvailableTests.filter((t) => t.subjectScope === 'ga').length})` },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setTestScopeFilter(opt.id)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            testScopeFilter === opt.id
                              ? 'bg-blue-700 text-white'
                              : 'border border-slate-200 dark:border-slate-700 bg-[#faf9f6] dark:bg-[#1e2431] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}

              {selectedMissionTask && (
                <div className="flex items-center justify-between pt-1">
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    Qualifying Tests for This Mission ({filteredTests.length})
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Direct subject drills listed first
                  </span>
                </div>
              )}

              {filteredTests.length === 0 ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#faf9f6] dark:bg-[#131924] p-8 text-center space-y-3">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {tests.length === 0
                      ? 'No mock tests published yet.'
                      : activeAvailableTests.length === 0
                        ? 'All published mock tests completed!'
                        : selectedMissionTask
                          ? 'No remaining uncompleted tests match this mission subject.'
                          : 'No tests match this subject filter.'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {tests.length === 0
                      ? 'New SSC CGL mock tests will appear here as soon as they are published.'
                      : activeAvailableTests.length === 0
                        ? 'Review solutions or build a revision test inside the Completed Archive tab.'
                        : selectedMissionTask
                          ? 'Check Completed Archive to review solved mocks or switch back to All Tests.'
                          : 'Select "All" above to view all pending SSC CGL mocks.'}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {(selectedMissionTask || testScopeFilter !== 'all') && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedMissionTaskId(null);
                          setTestScopeFilter('all');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#faf9f6] dark:bg-[#18202c] px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Back to All Tests</span>
                      </button>
                    )}
                    {completedGroupsCount > 0 && (
                      <button
                        type="button"
                        onClick={() => navigateTab('completed')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                      >
                        <span>View Completed Archive ({completedGroupsCount})</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#faf9f6] dark:bg-[#131924] overflow-hidden">
                  {filteredTests.map((test) => {
                    const pastAttempts = attempts.filter((a) => a.testId === test.id);
                    const draft = draftByTestId.get(test.id);
                    const incompleteAttId = !draft ? incompleteAttemptByTestId.get(test.id) : undefined;
                    const scopeLabel =
                      test.subjectScope === 'full'
                        ? 'Full SSC CGL Tier-I'
                        : SUBJECT_LABELS[test.subjectScope].en;

                    const statusLabel = draft
                      ? `Paused at Q${draft.currentIdx + 1}/${test.questionCount}`
                      : incompleteAttId
                        ? 'Pending (<60%)'
                        : isDailyMockTest(test.id)
                          ? 'Daily Mock'
                          : isDailySectionalTest(test.id)
                            ? 'Daily Sectional'
                            : selectedMissionTask
                              ? 'Mission Qualifier'
                              : null;

                    return (
                      <article
                        key={test.id}
                        className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50/70 dark:hover:bg-[#171f2c] transition-colors"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                              {test.title}
                            </h3>
                            {statusLabel && (
                              <>
                                <span className="text-slate-400 dark:text-slate-600" aria-hidden="true">
                                  ·
                                </span>
                                <span
                                  className={`font-semibold ${
                                    incompleteAttId
                                      ? 'text-amber-700 dark:text-amber-400'
                                      : 'text-blue-700 dark:text-blue-400'
                                  }`}
                                >
                                  {statusLabel}
                                </span>
                              </>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                            {scopeLabel} · {test.questionCount} Qs · {test.durationMinutes} min · +{test.positiveMarks} / -{test.negativeMarks}
                            {draft
                              ? ` · ${draft.answeredCount}/${test.questionCount} answered (${formatSeconds(draft.secondsLeft)} left)`
                              : pastAttempts.length > 0
                                ? ` · Attempted ${pastAttempts.length}x`
                                : ''}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => void launchMaybeLocalTest(test, incompleteAttId)}
                          className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                            incompleteAttId
                              ? 'bg-amber-600 hover:bg-amber-700'
                              : 'bg-blue-700 hover:bg-blue-800'
                          }`}
                        >
                          <Play className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {draft
                              ? 'Resume Test'
                              : incompleteAttId
                                ? 'Resume & Complete'
                                : selectedMissionTask
                                  ? 'Start Mission Test'
                                  : 'Launch TCS iON Test'}
                          </span>
                        </button>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Attempt History (24-Hour Window; full history remains in Revision Vault) */}
              <div className="pt-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Recent Test Submissions
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigateTab('vault')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#faf9f6] dark:bg-[#18202c] px-3 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    <span>Open Revision Vault &amp; Review Mode</span>
                  </button>
                </div>
                {(() => {
                  const recent24hAttempts = attempts.filter((a) => isWithinLast24h(a)).slice(0, 8);
                  if (recent24hAttempts.length === 0) {
                    return (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#faf9f6] dark:bg-[#131924] p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                        {attempts.length === 0
                          ? 'Complete your first mock test to record live score, section timings, and XP.'
                          : 'No test submissions in the last 24 hours — older tests live permanently in Revision Vault Test History.'}
                      </div>
                    );
                  }
                  return (
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#faf9f6] dark:bg-[#131924]">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                          <th className="px-4 py-3 font-semibold">Test</th>
                          <th className="px-4 py-3 text-right font-semibold">Score &amp; Cut-Off</th>
                          <th className="px-4 py-3 text-right font-semibold">Accuracy</th>
                          <th className="px-4 py-3 text-right font-semibold">Time</th>
                          <th className="px-4 py-3 text-right font-semibold">XP</th>
                          <th className="px-4 py-3 text-right font-semibold">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {recent24hAttempts.map((att) => {
                          const complete = isAttemptComplete(att);
                          const statusText = getAttemptStatusLabel(att);
                          const pct = getAttemptCompletionPercent(att);
                          const matchingTest = tests.find((t) => t.id === att.testId);
                          const benchEval = evaluateAttemptBenchmark({
                            score: att.score,
                            maxScore: att.maxScore,
                            accuracy: att.accuracy,
                            isComplete: complete,
                            assessmentType: att.assessmentType ?? matchingTest?.assessmentType,
                            examTier: att.examTier ?? matchingTest?.examTier,
                            subjectScope: att.subjectScope,
                            topicTag: att.topicTag ?? matchingTest?.topicTag,
                            questionCount:
                              att.correctCount + att.wrongCount + att.skippedCount,
                            testId: att.testId,
                            testTitle: att.testTitle,
                            examMode: matchingTest?.examMode,
                            targetPost: student.targetPost,
                            examCycle: platformConfig.activeCutoffCycle,
                            category: platformConfig.activeCutoffCategory,
                            benchmarks: platformConfig.cutoffBenchmarks,
                            minFullMockQuestions: platformConfig.minFullMockQuestions,
                          });
                          return (
                            <tr key={att.id} className="hover:bg-slate-100/70 dark:hover:bg-[#171f2c]">
                              <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                                <div>{att.testTitle}</div>
                                <div className="mt-0.5 text-[11px]">
                                  {!complete ? (
                                    <span className="font-semibold text-amber-700 dark:text-amber-400">
                                      Pending (&lt;60% correct · {pct}% · 0 XP)
                                    </span>
                                  ) : att.skippedCount > 0 ? (
                                    <span className="font-semibold text-amber-700 dark:text-amber-400">
                                      {statusText} · {att.skippedCount} in Vault
                                    </span>
                                  ) : att.xpEarned === 0 ? (
                                    <span className="font-medium text-slate-500 dark:text-slate-400">
                                      Practice Replay
                                    </span>
                                  ) : (
                                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                      {statusText}
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="px-4 py-3 text-right font-mono tabular-nums">
                                <div className="font-semibold text-slate-900 dark:text-slate-100">
                                  {att.score} / {att.maxScore}
                                </div>
                                <div
                                  className={`text-[10px] font-semibold ${
                                    benchEval.tone === 'emerald'
                                      ? 'text-emerald-700 dark:text-emerald-400'
                                      : benchEval.tone === 'blue'
                                        ? 'text-blue-700 dark:text-blue-400'
                                        : 'text-amber-700 dark:text-amber-400'
                                  }`}
                                >
                                  {benchEval.cutoffMarks !== null && benchEval.deltaMarks !== null
                                    ? `${benchEval.deltaMarks >= 0 ? '+' : ''}${benchEval.deltaMarks} vs ${benchEval.mode === 'official_benchmark' ? 'Official' : 'Target'} (${benchEval.cutoffMarks})`
                                    : `${benchEval.assessmentLabel} · ${benchEval.scorePercent}%`}
                                </div>
                              </td>
                              <td className="px-4 py-3 text-right font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">
                                {att.accuracy}%
                              </td>
                              <td className="px-4 py-3 text-right font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="h-3 w-3" aria-hidden="true" />
                                  {formatSeconds(att.totalTimeSec)}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right font-mono font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                                +{att.xpEarned}
                              </td>
                              <td className="px-4 py-3 text-right whitespace-nowrap">
                                {!complete ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (matchingTest) {
                                        if (onResumeIncompleteAttempt) {
                                          onResumeIncompleteAttempt(matchingTest, att.id);
                                        } else {
                                          onStartTest(matchingTest);
                                        }
                                      } else {
                                        navigateTab('pending');
                                      }
                                    }}
                                    className="inline-flex items-center gap-1 rounded-lg bg-amber-600 hover:bg-amber-700 px-2.5 py-1.5 text-[11px] font-semibold text-white whitespace-nowrap cursor-pointer"
                                  >
                                    <Play className="h-3 w-3" aria-hidden="true" />
                                    <span>Resume &amp; Complete</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => navigateTab('vault')}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#faf9f6] dark:bg-[#18202c] px-2.5 py-1 text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                                  >
                                    <span>Review</span>
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  );
                })()}
              </div>
            </section>

            {/* Right Column: Tasks + Mini Leaderboard (hidden in Calm Focus Mode) */}
            {!giftPrefs.calmFocusMode && (
            <aside className="space-y-6 lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#faf9f6] dark:bg-[#131924] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Active Cohort Tasks
                  </h2>
                  <Target className="h-4 w-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                </div>

                {claimMsg && (
                  <p className="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 p-2.5 text-xs font-medium text-emerald-900 dark:text-emerald-200">
                    {claimMsg}
                  </p>
                )}

                {openActiveTasks.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    All active missions completed or awaiting tomorrow&apos;s fresh daily sprint!
                  </p>
                ) : (
                  <div className="space-y-3">
                    {openActiveTasks.map((task) => {
                      const prog = computeTaskProgress(task, attempts);
                      const isMissionOpen = selectedMissionTask?.id === task.id;
                      const qualifyingCount = getQualifyingTestsForTask(
                        task,
                        activeAvailableTests
                      ).length;
                      const scaledBonusXp = applyActivityMultiplier(
                        task.bonusXp,
                        activitySummary.rewardMultiplier
                      );
                      return (
                        <div
                          key={task.id}
                          className={`rounded-lg border p-3.5 space-y-2 transition-colors ${
                            isMissionOpen
                              ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30 ring-1 ring-blue-600'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#141923] hover:border-blue-300 dark:hover:border-blue-700'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleOpenMission(task)}
                            className="w-full text-left space-y-2 cursor-pointer"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                  {task.title}
                                </div>
                                <div className="text-xs text-slate-600 dark:text-slate-400">
                                  {task.description}
                                </div>
                              </div>
                              <span
                                title={`Base ${task.bonusXp} XP × ${activitySummary.rewardMultiplier.toFixed(2)}x (${activitySummary.tierLabel})`}
                                className="font-mono text-xs font-bold text-blue-700 dark:text-blue-400 whitespace-nowrap tabular-nums"
                              >
                                +{scaledBonusXp} XP
                              </span>
                            </div>

                            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                              <span>
                                Progress: {prog.completedCount} / {prog.targetCount} unique tests
                              </span>
                              <span>Due: {task.dueDate}</span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                              <div
                                className="h-full bg-blue-700 dark:bg-blue-500 transition-all"
                                style={{ width: `${prog.percent}%` }}
                              />
                            </div>

                            <div className="flex items-center justify-between pt-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                              <span>
                                {isMissionOpen
                                  ? `Showing ${qualifyingCount} qualifying test${qualifyingCount === 1 ? '' : 's'}`
                                  : `View ${qualifyingCount} qualifying test${qualifyingCount === 1 ? '' : 's'}`}
                              </span>
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </div>
                          </button>

                          {prog.isEligible && (
                            <button
                              type="button"
                              onClick={() => {
                                setClaimMsg(null);
                                setScratchTask(task);
                              }}
                              className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-xs hover:bg-amber-400 transition-colors cursor-pointer"
                            >
                              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Scratch &amp; Claim +{scaledBonusXp} XP</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {pastTasks.length > 0 && (
                  <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
                    <button
                      type="button"
                      aria-expanded={showPastTasks}
                      onClick={() => setShowPastTasks((v) => !v)}
                      className="flex w-full items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                    >
                      <span>Completed &amp; Past Missions ({pastTasks.length})</span>
                      {showPastTasks ? (
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                    {showPastTasks && (
                      <ul className="mt-2.5 space-y-2">
                        {pastTasks.map((pt) => {
                          const wasClaimed = claimedTaskIds.has(pt.id);
                          return (
                            <li
                              key={pt.id}
                              className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#141923] px-3 py-2 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="truncate font-semibold text-slate-800 dark:text-slate-200">
                                  {pt.title}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                  Due: {pt.dueDate}
                                </div>
                              </div>
                              {wasClaimed ? (
                                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
                                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Claimed</span>
                                </span>
                              ) : (
                                <span className="font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                                  Expired
                                </span>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#faf9f6] dark:bg-[#131924] p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Top Cohort Standings
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigateTab('leaderboard')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    <Award className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Full Board</span>
                  </button>
                </div>

                {ranked.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Waiting for first cohort test submission.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                    {ranked.map((r, i) => (
                      <li key={r.uid} className="flex items-center justify-between py-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                            #{i + 1}
                          </span>
                          <span className="font-medium text-slate-900 dark:text-slate-100">
                            {r.displayName} {r.uid === student.uid ? '(You)' : ''}
                          </span>
                        </div>
                        <span className="font-mono text-xs font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                          {r.totalXp} XP
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </aside>
            )}
            </div>
          </div>
        )}
          </motion.div>
        </AnimatePresence>
      </main>

      {rankPromotion && (
        <RankLevelUpOverlay
          fromTier={rankPromotion.from}
          toTier={rankPromotion.to}
          onDismiss={() => setRankPromotion(null)}
        />
      )}

      {scratchTask && (
        <ScratchRewardModal
          task={scratchTask}
          currentTotalXp={myLb?.totalXp ?? 0}
          activityMultiplier={activitySummary.rewardMultiplier}
          activityTierLabel={activitySummary.tierLabel}
          onClaimCommit={handleCommitScratchReward}
          onClose={() => setScratchTask(null)}
        />
      )}

      {showCustomMockBuilder && (
        <CustomMockBuilderModal
          uid={student.uid}
          scoringConfig={scoringConfig}
          selectedTier={selectedTier}
          firestoreQuestions={localQuestionPool}
          dynamicQuestions={dynamicQuestions}
          correctedOverrides={correctedOverrides}
          onClose={() => setShowCustomMockBuilder(false)}
          onTestCreated={(createdTest) => {
            setShowCustomMockBuilder(false);
            onStartTest(createdTest);
          }}
        />
      )}

      {showFormulaBooster && (
        <StudyFormulaBoosterModal uid={student.uid} onClose={() => setShowFormulaBooster(false)} />
      )}

      {showCalcSpeed && (
        <CalculationSpeedModal
          uid={student.uid}
          onClose={() => setShowCalcSpeed(false)}
          onStatsUpdated={(nextStats) => setCalcStats(nextStats)}
        />
      )}

      {showVocabDeck && (
        <VocabFlashcardsModal
          uid={student.uid}
          onClose={() => setShowVocabDeck(false)}
          onProgressChanged={() => setVocabTick((v) => v + 1)}
        />
      )}

      {showLastMinuteRevision && (
        <LastMinuteRevisionModal
          uid={student.uid}
          revisionItems={revisionItems}
          questionsList={mergedQuestionPool}
          onClose={() => setShowLastMinuteRevision(false)}
          onOpenFormulaBooster={() => setShowFormulaBooster(true)}
          onOpenVocabCards={() => setShowVocabDeck(true)}
          onOpenRevisionVault={() => navigateTab('vault')}
        />
      )}

      {showYearWisePyq && (
        <YearWisePyqModal
          onClose={() => setShowYearWisePyq(false)}
          onStartPaper={(paper) => {
            setShowYearWisePyq(false);
            void launchMaybeLocalTest(paper);
          }}
        />
      )}

      {showCutoffPredictor && (
        <PostCutoffPredictorModal
          initialTier={selectedTier}
          initialTier1Score={predictorInitialScores.tier1Score}
          initialTier2Score={predictorInitialScores.tier2Score}
          onClose={() => setShowCutoffPredictor(false)}
        />
      )}

      {showCurrentAffairs && (
        <CurrentAffairsModal
          uid={student.uid}
          onClose={() => setShowCurrentAffairs(false)}
        />
      )}

      {showGiftSettings && (
        <GiftSettingsModal
          studentName={student.displayName}
          initialPrefs={giftPrefs}
          milestones={giftMilestones}
          onSave={(next) => {
            const saved = saveGiftPreferences(student.uid, next);
            setGiftPrefs(saved);
          }}
          onClose={() => setShowGiftSettings(false)}
        />
      )}

      {showEditProfileModal && (
        <EditProfileModal
          student={student}
          onProfileUpdated={(updated) => onProfileUpdated?.(updated)}
          onClose={() => setShowEditProfileModal(false)}
        />
      )}

      {showPrintReport && (
        <PrintableReportModal
          studentName={student.displayName}
          loginId={student.loginId}
          slotNumber={student.slotNumber}
          targetPost={student.targetPost}
          rank={myRankIndex >= 0 ? myRankIndex + 1 : null}
          totalCohortSize={ranked.length}
          totalXp={myLb?.totalXp ?? 0}
          avgAccuracy={myLb?.avgAccuracy ?? 0}
          summary={activitySummary}
          attempts={attempts}
          sessionLogs={sessionLogs}
          onClose={() => setShowPrintReport(false)}
        />
      )}

      <GlobalSearchModal
        open={showGlobalSearch}
        initialQuery={globalSearchInitialQuery}
        onClose={() => setShowGlobalSearch(false)}
        tests={combinedAvailableTests}
        revisionItems={revisionItems}
        questionsList={mergedQuestionPool}
        notes={globalSearchNotes}
        groupRooms={globalSearchGroups}
        onSelectMock={(t) => void launchMaybeLocalTest(t)}
        onSelectSyllabusTopic={(subject, title, microTopicId) => {
          const found = MICRO_SYLLABUS_CHAPTERS.find(
            (c) => c.subject === subject && (c.title === title || c.slug === microTopicId)
          );
          if (found) {
            setSmartTopicSelection({
              slug: found.slug,
              title: found.title,
              subject,
            });
            setActiveTab('overview');
            window.setTimeout(() => {
              smartTopicSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 80);
          } else {
            navigateTab('syllabus');
          }
        }}
        onOpenRevisionVault={() => navigateTab('vault')}
        onOpenFormulaSheet={() => setShowFormulaBooster(true)}
        onOpenGroupExams={() => navigateTab('groups')}
      />

      <PopupRewardQuizModal
        open={popupQuizOpen}
        questions={popupQuizQuestions}
        onClose={() => setPopupQuizOpen(false)}
        onClaimReward={async (res) => {
          const xp = await creditPopupQuizRewardXp({
            uid: student.uid,
            studentName: student.displayName,
            targetPost: student.targetPost,
            correctCount: res.correctCount,
            totalCount: res.totalCount,
            bonusXp: res.xpAwarded,
            currentLeaderboard: fallbackLeaderboardEntry,
          });
          if (xp > 0) {
            setClaimMsg(`Surprise Flash Quiz Reward: +${xp} Bonus XP added to your standings!`);
          }
        }}
      />
    </div>
  );
};

