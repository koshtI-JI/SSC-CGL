import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  Check,
  CheckCircle2,
  Database,
  Download,
  Eye,
  Flag,
  Headset,
  History,
  Layers,
  LayoutDashboard,
  Plus,
  RotateCcw,
  Save,
  Send,
  Settings,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useConfig } from '../context/ConfigContext';
import {
  addQuestionsBatchWithIds,
  adminAdjustLeaderboardXp,
  createCohortTask,
  createCustomMockFromBlueprintPaper,
  createMockTest,
  deleteCohortTask,
  deleteMockTest,
  dismissReportedQueryNoChange,
  ensureDailyAutomationSuite,
  fetchAllStudentsRevisionVaultsAdmin,
  resolveReportedQueryWithOverride,
  resolveSupportTicket,
  restoreBuiltInContentBanks,
  saveScoringConfig,
  subscribePendingLocalSyncCount,
  toggleCohortTask,
  toggleMockTestPublish,
} from '../lib/firestoreService';
import {
  loadLocalMockManifest,
  loadStaticQuestionsForTier,
  subscribeBuiltInContentSuppression,
} from '../lib/questionService';
import { WipeContentModal, type WipeContentScope } from './WipeContentModal';
import { loadAdminAuditLog, recordAdminAuditEntry } from '../utils/adminAuditTrail';
import {
  SUBJECT_LABELS,
  type AiUsageStatDoc,
  type CameraPolicy,
  type CohortTaskDoc,
  type CorrectedQuestionOverrideDoc,
  type DifficultyLevel,
  type LeaderboardEntry,
  type MockTestDoc,
  type PermanentDailyReportDoc,
  type QuestionDoc,
  type QuestionInput,
  type ReportedQueryDoc,
  type RevisionItemDoc,
  type ScoringConfig,
  type StudentPresenceDoc,
  type StudentProfile,
  type StudentSessionLogDoc,
  type SubjectKey,
  type SupportTicketDoc,
  type TestAttemptDoc,
  type VipInvite,
  type XpLedgerEntryDoc,
} from '../types/exam';
import {
  assembleBlueprintCustomMock,
  buildPortableCustomMockJson,
  parsePortableCustomMockJson,
  type CustomMockBlueprintSlot,
} from '../utils/adminCommandCenter';
import { MICRO_SYLLABUS_CHAPTERS } from '../utils/dreamPostCatalog';
import {
  buildDailySectionalTestId,
  DAILY_MOCK_PREFIX,
  formatDateTimeShort,
  getLocalDateKey,
  isPresenceOnline,
  toLocalDateKey,
} from '../utils/examEngine';
import {
  applyCorrectedQuestionOverrides,
  filterRealCohortRecords,
  isRealCohortStudentUid,
} from '../utils/sessionAndOverrides';
import { partitionReportsByStatus } from '../utils/dataReplacementPolicy';
import type { SyncHealthState } from '../utils/cloudFirstSync';
import { AdminCohortProgressSection } from './AdminCohortProgressSection';
import { AdminGroupExamHistoryPanel } from './AdminGroupExamHistoryPanel';
import { AdminLiveProctorPanel } from './AdminLiveProctorPanel';
import { AdminQuestionBankPanel } from './AdminQuestionBankPanel';
import { AdminUserManagementTab } from './AdminUserManagementTab';
import { DynamicSettingsManagerPanel } from './DynamicSettingsManagerPanel';
import { LeaderboardPanel } from './LeaderboardPanel';
import { NotificationBell } from './NotificationBell';
import { TopNav } from './TopNav';

const AdminSyllabusManagerPanel = lazy(() =>
  import('./AdminSyllabusManagerPanel').then((m) => ({ default: m.AdminSyllabusManagerPanel }))
);

interface AdminControlCenterProps {
  adminUid: string;
  adminEmail: string;
  invites: VipInvite[];
  invitesLoaded?: boolean;
  students: StudentProfile[];
  presences: StudentPresenceDoc[];
  sessionLogs: StudentSessionLogDoc[];
  leaderboard: LeaderboardEntry[];
  questions: QuestionDoc[];
  dynamicQuestions?: QuestionDoc[];
  correctedOverrides?: Record<string, CorrectedQuestionOverrideDoc>;
  permanentDailyReports?: PermanentDailyReportDoc[];
  aiUsageStats?: AiUsageStatDoc[];
  tests: MockTestDoc[];
  attempts: TestAttemptDoc[];
  tasks: CohortTaskDoc[];
  xpLedger: XpLedgerEntryDoc[];
  scoringConfig: ScoringConfig;
  githubReportsEnabled?: boolean;
  supportTickets?: SupportTicketDoc[];
  reportedQueries?: ReportedQueryDoc[];
  syncHealth?: SyncHealthState;
  failedOpsCount?: number;
  onPreviewAsStudent: () => void;
  onAdminIdUpdated?: (nextAdminId: string) => void;
  onSignOut: () => void;
}

type AdminTab =
  | 'analytics'
  | 'cohort'
  | 'questions'
  | 'syllabus'
  | 'tests'
  | 'group_history'
  | 'reports'
  | 'tickets'
  | 'proctoring'
  | 'audit'
  | 'gamification'
  | 'settings';

export const AdminControlCenter: React.FC<AdminControlCenterProps> = ({
  adminUid,
  adminEmail,
  invites,
  invitesLoaded = true,
  students,
  presences,
  sessionLogs,
  leaderboard,
  questions,
  dynamicQuestions = [],
  correctedOverrides = {},
  permanentDailyReports = [],
  aiUsageStats = [],
  tests,
  attempts,
  tasks,
  xpLedger,
  scoringConfig,
  githubReportsEnabled = true,
  supportTickets = [],
  reportedQueries = [],
  syncHealth,
  failedOpsCount = 0,
  onPreviewAsStudent,
  onAdminIdUpdated,
  onSignOut,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('analytics');
  const [tabHistory, setTabHistory] = useState<AdminTab[]>([]);
  const [bannerMsg, setBannerMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [ticketReplies, setTicketReplies] = useState<Record<string, string>>({});
  const [resolvingTicketId, setResolvingTicketId] = useState<string | null>(null);
  const [resolvingReportId, setResolvingReportId] = useState<string | null>(null);
  const [reportDrafts, setReportDrafts] = useState<
    Record<
      string,
      {
        subject: SubjectKey;
        topic: string;
        difficulty: DifficultyLevel;
        questionEn: string;
        questionHi: string;
        optionsEn: [string, string, string, string];
        optionsHi: [string, string, string, string];
        correctIndex: 0 | 1 | 2 | 3;
        explanationEn: string;
        explanationHi: string;
        shortTrick: string;
        adminNotes: string;
      }
    >
  >({});

  const { platformConfig } = useConfig();
  const [wipeScope, setWipeScope] = useState<WipeContentScope | null>(null);
  const [restoringMocks, setRestoringMocks] = useState(false);
  const [staticTier1, setStaticTier1] = useState<QuestionDoc[]>([]);
  const [staticTier2, setStaticTier2] = useState<QuestionDoc[]>([]);
  const [localMocksManifest, setLocalMocksManifest] = useState<MockTestDoc[]>([]);
  const [localManifestFilter, setLocalManifestFilter] = useState<'all' | 'tier1' | 'tier2'>('all');

  useEffect(() => {
    let alive = true;
    const reloadStaticBanks = () => {
      void Promise.all([
        loadStaticQuestionsForTier('tier1', 'all'),
        loadStaticQuestionsForTier('tier2', 'all'),
        loadLocalMockManifest('all'),
      ]).then(([t1, t2, manifest]) => {
        if (!alive) return;
        setStaticTier1(t1);
        setStaticTier2(t2);
        setLocalMocksManifest(manifest);
      });
    };
    reloadStaticBanks();
    const unsubSuppression = subscribeBuiltInContentSuppression(reloadStaticBanks);
    return () => {
      alive = false;
      unsubSuppression();
    };
  }, [platformConfig.disableBuiltInQuestionBank, platformConfig.disableBuiltInMockTests]);

  const mergeQuestionsForTier = (tier: 'tier1' | 'tier2'): QuestionDoc[] => {
    const byId = new Map<string, QuestionDoc>();
    const staticPool = tier === 'tier2' ? staticTier2 : staticTier1;
    for (const q of staticPool) {
      byId.set(q.id, q);
    }
    for (const q of [...dynamicQuestions, ...questions]) {
      const qTier: 'tier1' | 'tier2' = q.examTier === 'tier2' ? 'tier2' : 'tier1';
      if (qTier === tier) {
        byId.set(q.id, q);
      }
    }
    return applyCorrectedQuestionOverrides(Array.from(byId.values()), correctedOverrides);
  };

  const tier1BankQuestions = useMemo(
    () => mergeQuestionsForTier('tier1'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [staticTier1, dynamicQuestions, questions, correctedOverrides]
  );

  const tier2BankQuestions = useMemo(
    () => mergeQuestionsForTier('tier2'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [staticTier2, dynamicQuestions, questions, correctedOverrides]
  );

  const allMergedQuestions = useMemo(() => {
    const byId = new Map<string, QuestionDoc>();
    for (const q of [...tier1BankQuestions, ...tier2BankQuestions]) {
      byId.set(q.id, q);
    }
    return Array.from(byId.values());
  }, [tier1BankQuestions, tier2BankQuestions]);

  const navigateAdminTab = (next: AdminTab) => {
    if (next !== activeTab) {
      setTabHistory((prev) => [...prev.slice(-8), activeTab]);
      setActiveTab(next);
    }
    setBannerMsg(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackAdminTab = () => {
    const prevTab = tabHistory[tabHistory.length - 1] ?? 'analytics';
    setTabHistory((prev) => prev.slice(0, -1));
    setActiveTab(prevTab === activeTab ? 'analytics' : prevTab);
    setBannerMsg(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [revisionVaultByUid, setRevisionVaultByUid] = useState<Record<string, RevisionItemDoc[]>>({});

  // Blueprint Custom Mock JSON Builder State
  const [bpTier, setBpTier] = useState<'tier1' | 'tier2'>('tier1');
  const [bpTitle, setBpTitle] = useState('Chapter Blueprint Mock');
  const [bpDuration, setBpDuration] = useState('30');
  const [bpPosMarks, setBpPosMarks] = useState(String(scoringConfig.pointsPerCorrect));
  const [bpNegMarks, setBpNegMarks] = useState(String(scoringConfig.negativeMarks));
  const [bpSlotSubject, setBpSlotSubject] = useState<SubjectKey>('quant');
  const [bpSlotTopic, setBpSlotTopic] = useState('quant_percentage');
  const [bpSlotCount, setBpSlotCount] = useState('5');
  const [bpSlots, setBpSlots] = useState<CustomMockBlueprintSlot[]>([
    { subject: 'quant', chapterSlugOrTopic: 'quant_percentage', count: 5 },
    { subject: 'ga', chapterSlugOrTopic: 'ga_polity', count: 5 },
  ]);
  const [bpBusy, setBpBusy] = useState(false);
  const [bpCameraPolicy, setBpCameraPolicy] = useState<CameraPolicy>('optional');
  const bpImportInputRef = useRef<HTMLInputElement | null>(null);

  const bpPoolQuestions = bpTier === 'tier2' ? tier2BankQuestions : tier1BankQuestions;
  const bpAssembled = useMemo(
    () =>
      assembleBlueprintCustomMock({
        allQuestions: bpPoolQuestions,
        slots: bpSlots,
        seedKey: bpTitle || 'blueprint',
      }),
    [bpPoolQuestions, bpSlots, bpTitle]
  );

  const realInvites = useMemo(
    () => invites.filter((i) => isRealCohortStudentUid(i.id)),
    [invites]
  );
  const realVipUids = useMemo(
    () => new Set(realInvites.map((i) => i.id)),
    [realInvites]
  );
  const realStudents = useMemo(
    () => filterRealCohortRecords(students, (s) => s.uid, realVipUids),
    [students, realVipUids]
  );
  const realPresences = useMemo(
    () => filterRealCohortRecords(presences, (p) => p.uid, realVipUids),
    [presences, realVipUids]
  );
  const realSessionLogs = useMemo(
    () => filterRealCohortRecords(sessionLogs, (s) => s.uid, realVipUids),
    [sessionLogs, realVipUids]
  );
  const realLeaderboard = useMemo(
    () => filterRealCohortRecords(leaderboard, (l) => l.uid, realVipUids),
    [leaderboard, realVipUids]
  );
  const realAttempts = useMemo(
    () => filterRealCohortRecords(attempts, (a) => a.uid, realVipUids),
    [attempts, realVipUids]
  );
  const realXpLedger = useMemo(
    () => filterRealCohortRecords(xpLedger, (x) => x.uid, realVipUids),
    [xpLedger, realVipUids]
  );

  React.useEffect(() => {
    return subscribePendingLocalSyncCount(setPendingSyncCount);
  }, []);

  useEffect(() => {
    if (activeTab !== 'analytics') return;
    const uids = Array.from(
      new Set([...realInvites.map((i) => i.id), ...realStudents.map((s) => s.uid)])
    );
    if (uids.length === 0) return;
    let alive = true;
    void fetchAllStudentsRevisionVaultsAdmin(uids)
      .then((res) => {
        if (alive) setRevisionVaultByUid(res);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [activeTab, realInvites, realStudents]);

  // Gamification / Scoring Formula / Tasks / Manual XP
  const [formulaDraft, setFormulaDraft] = useState<ScoringConfig>(scoringConfig);
  React.useEffect(() => {
    setFormulaDraft(scoringConfig);
    setBpPosMarks(String(scoringConfig.pointsPerCorrect));
    setBpNegMarks(String(scoringConfig.negativeMarks));
    setTestPosMarks(String(scoringConfig.pointsPerCorrect));
    setTestNegMarks(String(scoringConfig.negativeMarks));
  }, [scoringConfig]);

  const [adjUid, setAdjUid] = useState('');
  const [adjDelta, setAdjDelta] = useState('25');
  const [adjReason, setAdjReason] = useState('');

  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskTargetTests, setTaskTargetTests] = useState('2');
  const [taskSubject, setTaskSubject] = useState<'all' | SubjectKey>('ga');
  const [taskBonusXp, setTaskBonusXp] = useState('50');
  const [taskDueDate, setTaskDueDate] = useState(() => toLocalDateKey(Date.now() + 7 * 86_400_000));

  // Test Composer
  const [testTier, setTestTier] = useState<'tier1' | 'tier2'>('tier1');
  const [testTitle, setTestTitle] = useState('');
  const [testScope, setTestScope] = useState<'full' | SubjectKey>('full');
  const [testDuration, setTestDuration] = useState('60');
  const [testPosMarks, setTestPosMarks] = useState(String(scoringConfig.pointsPerCorrect));
  const [testNegMarks, setTestNegMarks] = useState(String(scoringConfig.negativeMarks));
  const [testCameraPolicy, setTestCameraPolicy] = useState<CameraPolicy>('optional');
  const [selectedQIds, setSelectedQIds] = useState<string[]>([]);
  const [composerSubjectFilter, setComposerSubjectFilter] = useState<'all' | SubjectKey>('all');
  const [weeklyAutoBusy, setWeeklyAutoBusy] = useState(false);

  const notify = (type: 'ok' | 'err', text: string) => {
    setBannerMsg({ type, text });
  };

  const handleSaveFormula = async (e: React.FormEvent) => {
    e.preventDefault();
    const safeFormula: ScoringConfig = {
      pointsPerCorrect:
        Number.isFinite(formulaDraft.pointsPerCorrect) && formulaDraft.pointsPerCorrect >= 0
          ? formulaDraft.pointsPerCorrect
          : scoringConfig.pointsPerCorrect,
      negativeMarks:
        Number.isFinite(formulaDraft.negativeMarks) && formulaDraft.negativeMarks >= 0
          ? formulaDraft.negativeMarks
          : scoringConfig.negativeMarks,
      xpAttemptBase:
        Number.isFinite(formulaDraft.xpAttemptBase) && formulaDraft.xpAttemptBase >= 0
          ? Math.round(formulaDraft.xpAttemptBase)
          : scoringConfig.xpAttemptBase,
      xpPerCorrect:
        Number.isFinite(formulaDraft.xpPerCorrect) && formulaDraft.xpPerCorrect >= 0
          ? Math.round(formulaDraft.xpPerCorrect)
          : scoringConfig.xpPerCorrect,
      xpAccuracyThreshold:
        Number.isFinite(formulaDraft.xpAccuracyThreshold) &&
        formulaDraft.xpAccuracyThreshold >= 0 &&
        formulaDraft.xpAccuracyThreshold <= 100
          ? Math.round(formulaDraft.xpAccuracyThreshold)
          : scoringConfig.xpAccuracyThreshold,
      xpAccuracyBonus:
        Number.isFinite(formulaDraft.xpAccuracyBonus) && formulaDraft.xpAccuracyBonus >= 0
          ? Math.round(formulaDraft.xpAccuracyBonus)
          : scoringConfig.xpAccuracyBonus,
    };
    try {
      await saveScoringConfig(safeFormula);
      recordAdminAuditEntry({
        action: 'scoring_update',
        actor: adminEmail || adminUid,
        targetId: 'scoring_config',
        summary: `Updated scoring +${safeFormula.pointsPerCorrect}/-${safeFormula.negativeMarks}, XP base=${safeFormula.xpAttemptBase}`,
      });
      notify('ok', 'Dynamic XP & Marking Formula updated across all live tests.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Failed to save formula.');
    }
  };

  const handleAdjustXp = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = realLeaderboard.find((l) => l.uid === adjUid) ?? realLeaderboard[0];
    const delta = Number(adjDelta);
    if (!target || !Number.isFinite(delta) || delta === 0 || Math.abs(delta) > 5000 || adjReason.trim().length < 2) {
      notify('err', 'Select a student, enter non-zero XP delta (-5000 to +5000), and provide a reason (min 2 chars).');
      return;
    }
    try {
      await adminAdjustLeaderboardXp({
        adminUid,
        targetEntry: target,
        deltaXp: delta,
        reason: adjReason,
      });
      setAdjReason('');
      notify('ok', `Adjusted ${target.displayName} by ${delta >= 0 ? `+${delta}` : delta} XP.`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Failed to adjust XP.');
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim() || !taskDesc.trim()) {
      notify('err', 'Task title and description are required.');
      return;
    }
    try {
      const parsedTarget = Number(taskTargetTests);
      const parsedBonus = Number(taskBonusXp);
      await createCohortTask({
        title: taskTitle,
        description: taskDesc,
        targetTests: Number.isFinite(parsedTarget) && parsedTarget >= 1 ? Math.round(parsedTarget) : 1,
        targetSubject: taskSubject,
        bonusXp: Number.isFinite(parsedBonus) && parsedBonus >= 1 ? Math.round(parsedBonus) : 25,
        dueDate: taskDueDate,
        active: true,
      });
      setTaskTitle('');
      setTaskDesc('');
      notify('ok', 'Cohort task published to all 5 VIP students.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Failed to create task.');
    }
  };

  const handleCreateTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testTitle.trim() || selectedQIds.length === 0) {
      notify('err', 'Provide a test title and select at least 1 question.');
      return;
    }
    try {
      const parsedPos = Number(testPosMarks);
      const parsedNeg = Number(testNegMarks);
      const parsedDur = Number(testDuration);
      const positiveMarks =
        testPosMarks.trim() !== '' && Number.isFinite(parsedPos) && parsedPos >= 0
          ? parsedPos
          : scoringConfig.pointsPerCorrect;
      const negativeMarks =
        testNegMarks.trim() !== '' && Number.isFinite(parsedNeg) && parsedNeg >= 0
          ? parsedNeg
          : scoringConfig.negativeMarks;
      await createMockTest({
        title: testTitle,
        subjectScope: testScope,
        durationMinutes: Number.isFinite(parsedDur) && parsedDur >= 1 ? Math.round(parsedDur) : 60,
        positiveMarks,
        negativeMarks,
        questionIds: selectedQIds,
        published: true,
        cameraPolicy: testCameraPolicy,
        examTier: testTier,
        assessmentType:
          testScope !== 'full'
            ? 'sectional'
            : selectedQIds.length >= 90
              ? testTier === 'tier2' || positiveMarks >= 3
                ? 'tier2_full_mock'
                : 'tier1_full_mock'
              : 'custom_practice',
        createdBy: adminUid,
      });
      setTestTitle('');
      setSelectedQIds([]);
      notify('ok', `Mock test (${testTier === 'tier2' ? 'Tier 2' : 'Tier 1'}) published live to the 5 VIP students.`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Failed to publish test.');
    }
  };

  const onlineProctorCount = useMemo(
    () => realPresences.filter((p) => isPresenceOnline(p)).length,
    [realPresences]
  );

  const cohortTests = useMemo(
    () => tests.filter((t) => !t.id.startsWith('prac_') && !t.id.startsWith('group_')),
    [tests]
  );

  const openTicketsCount = useMemo(
    () => supportTickets.filter((t) => t.status === 'open').length,
    [supportTickets]
  );

  const sortedTickets = useMemo(
    () =>
      [...supportTickets].sort((a, b) => {
        if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
        return b.createdAtMs - a.createdAtMs;
      }),
    [supportTickets]
  );

  const partitionedReports = useMemo(
    () => partitionReportsByStatus(reportedQueries),
    [reportedQueries]
  );
  const openReportsCount = partitionedReports.pending.length;
  const completedReportsCount = partitionedReports.completed.length;

  const questionsById = useMemo(() => {
    const map = new Map<string, QuestionDoc>();
    for (const q of allMergedQuestions) {
      map.set(q.id, q);
    }
    return map;
  }, [allMergedQuestions]);

  const getReportDraft = (rep: ReportedQueryDoc) => {
    if (reportDrafts[rep.id]) return reportDrafts[rep.id];
    const bankQ = questionsById.get(rep.questionId);
    const snap = rep.questionSnapshot;
    const optsEnRaw = bankQ?.optionsEn ?? snap?.optionsEn ?? ['', '', '', ''];
    const optsHiRaw = bankQ?.optionsHi ?? snap?.optionsHi ?? ['', '', '', ''];
    return {
      subject: bankQ?.subject ?? snap?.subject ?? 'quant',
      topic: bankQ?.topic ?? snap?.topic ?? 'General',
      difficulty: bankQ?.difficulty ?? snap?.difficulty ?? 'medium',
      questionEn: bankQ?.questionEn ?? snap?.questionEn ?? '',
      questionHi: bankQ?.questionHi ?? snap?.questionHi ?? '',
      optionsEn: [
        optsEnRaw[0] ?? '',
        optsEnRaw[1] ?? '',
        optsEnRaw[2] ?? '',
        optsEnRaw[3] ?? '',
      ] as [string, string, string, string],
      optionsHi: [
        optsHiRaw[0] ?? '',
        optsHiRaw[1] ?? '',
        optsHiRaw[2] ?? '',
        optsHiRaw[3] ?? '',
      ] as [string, string, string, string],
      correctIndex: (bankQ?.correctIndex ?? snap?.correctIndex ?? 0) as 0 | 1 | 2 | 3,
      explanationEn: bankQ?.explanationEn ?? snap?.explanationEn ?? '',
      explanationHi: bankQ?.explanationHi ?? snap?.explanationHi ?? '',
      shortTrick: bankQ?.shortTrick ?? snap?.shortTrick ?? '',
      adminNotes: rep.adminNotes ?? '',
    };
  };

  const patchReportDraft = (
    rep: ReportedQueryDoc,
    patch: Partial<ReturnType<typeof getReportDraft>>
  ) => {
    setReportDrafts((prev) => ({
      ...prev,
      [rep.id]: {
        ...getReportDraft(rep),
        ...patch,
      },
    }));
  };

  const handleSaveReportOverride = async (rep: ReportedQueryDoc) => {
    const draft = getReportDraft(rep);
    setResolvingReportId(rep.id);
    try {
      await resolveReportedQueryWithOverride({
        reportId: rep.id,
        questionId: rep.questionId,
        updatedBy: adminEmail || adminUid,
        override: {
          subject: draft.subject,
          topic: draft.topic,
          difficulty: draft.difficulty,
          questionEn: draft.questionEn,
          ...(draft.questionHi.trim() ? { questionHi: draft.questionHi.trim() } : {}),
          optionsEn: draft.optionsEn,
          ...(draft.optionsHi.every((o) => o.trim().length > 0) ? { optionsHi: draft.optionsHi } : {}),
          correctIndex: draft.correctIndex,
          ...(draft.explanationEn.trim() ? { explanationEn: draft.explanationEn.trim() } : {}),
          ...(draft.explanationHi.trim() ? { explanationHi: draft.explanationHi.trim() } : {}),
          ...(draft.shortTrick.trim() ? { shortTrick: draft.shortTrick.trim() } : {}),
        },
        adminNotes: draft.adminNotes,
      });
      setReportDrafts((prev) => {
        if (!(rep.id in prev)) return prev;
        const next = { ...prev };
        delete next[rep.id];
        return next;
      });
      notify(
        'ok',
        `Updated canonical Question Bank & global corrected_questions_bank override for "${rep.questionId}", and moved report from ${rep.studentName} to Completed.`
      );
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Failed to save question override.');
    } finally {
      setResolvingReportId(null);
    }
  };

  const handleDismissReport = async (rep: ReportedQueryDoc) => {
    const draft = getReportDraft(rep);
    setResolvingReportId(rep.id);
    try {
      await dismissReportedQueryNoChange({
        reportId: rep.id,
        dismissedBy: adminEmail || adminUid,
        adminNotes: draft.adminNotes.trim() || undefined,
      });
      notify('ok', `Dismissed report for "${rep.questionId}" (existing question kept intact).`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Failed to dismiss report.');
    } finally {
      setResolvingReportId(null);
    }
  };

  const handleResolveTicket = async (ticket: SupportTicketDoc) => {
    setResolvingTicketId(ticket.id);
    try {
      await resolveSupportTicket(ticket.id, ticketReplies[ticket.id] ?? '');
      notify('ok', `Ticket resolved for ${ticket.studentName}. Push notification sent.`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Failed to resolve ticket.');
    } finally {
      setResolvingTicketId(null);
    }
  };

  const pendingReviewQuestionsCount = useMemo(
    () =>
      questions.filter(
        (q) =>
          q.verificationStatus === 'ai_generated_unverified' ||
          q.verificationStatus === 'pending_review'
      ).length,
    [questions]
  );

  const sidebarGroups: Array<{
    group: string;
    items: Array<{
      id: AdminTab;
      label: string;
      badge?: string | number;
      badgeTone?: 'blue' | 'amber' | 'emerald';
      icon: React.ComponentType<{ className?: string }>;
    }>;
  }> = [
    {
      group: 'Overview',
      items: [{ id: 'analytics', label: 'Analytics & Health', icon: LayoutDashboard }],
    },
    {
      group: 'Students',
      items: [
        {
          id: 'cohort',
          label: 'VIP Accounts',
          badge: `${realInvites.length}/5`,
          badgeTone: 'blue',
          icon: Users,
        },
      ],
    },
    {
      group: 'Academic Management',
      items: [
        {
          id: 'questions',
          label: 'Question Bank & Review',
          badge: pendingReviewQuestionsCount > 0 ? pendingReviewQuestionsCount : allMergedQuestions.length,
          badgeTone: pendingReviewQuestionsCount > 0 ? 'amber' : 'blue',
          icon: Database,
        },
        { id: 'syllabus', label: 'Syllabus & Notes', icon: BookOpen },
      ],
    },
    {
      group: 'Examinations',
      items: [
        {
          id: 'tests',
          label: 'Mock Tests & Blueprints',
          badge: cohortTests.length + localMocksManifest.length,
          badgeTone: 'blue',
          icon: Layers,
        },
        { id: 'group_history', label: 'Group Exam History', icon: History },
      ],
    },
    {
      group: 'Quality & Support',
      items: [
        {
          id: 'reports',
          label: 'Wrong-Q Reports',
          badge: openReportsCount > 0 ? openReportsCount : undefined,
          badgeTone: 'amber',
          icon: Flag,
        },
        {
          id: 'tickets',
          label: 'Support Tickets',
          badge: openTicketsCount > 0 ? openTicketsCount : undefined,
          badgeTone: 'amber',
          icon: Headset,
        },
      ],
    },
    {
      group: 'Monitoring',
      items: [
        {
          id: 'proctoring',
          label: 'Live Proctoring',
          badge: onlineProctorCount > 0 ? onlineProctorCount : undefined,
          badgeTone: 'emerald',
          icon: Activity,
        },
        { id: 'audit', label: 'Audit & AI Usage', icon: History },
      ],
    },
    {
      group: 'Platform Management',
      items: [
        { id: 'gamification', label: 'XP & Tasks', icon: Sparkles },
        { id: 'settings', label: 'Settings & Cutoffs', icon: Sliders },
      ],
    },
  ];

  const mobileNavTabs = sidebarGroups.flatMap((g) =>
    g.items.map((item) => ({
      id: item.id,
      label: item.badge !== undefined ? `${item.label} (${item.badge})` : item.label,
    }))
  );

  return (
    <div className="min-h-screen bg-arena-backdrop text-slate-900 dark:text-slate-100 transition-colors">
      <TopNav
        tabs={mobileNavTabs}
        activeTab={activeTab}
        hidePrimaryTabs={true}
        brandSubtitle="Admin Control Center"
        backButton={
          activeTab !== 'analytics'
            ? { label: 'Back', onClick: handleBackAdminTab }
            : null
        }
        notificationSlot={
          <NotificationBell
            tests={tests}
            tasks={tasks}
            onNavigateTab={(tabId) => {
              if (tabId === 'overview') navigateAdminTab('tests');
            }}
          />
        }
        onSelectTab={(id) => navigateAdminTab(id as AdminTab)}
        onSignOut={onSignOut}
      />

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:flex lg:items-start lg:gap-6">
        {/* Desktop Grouped Sidebar */}
        <aside
          aria-label="Admin sections"
          className="studio-surface hidden lg:block w-60 shrink-0 sticky top-[76px] max-h-[calc(100vh-92px)] overflow-y-auto rounded-2xl p-3 space-y-4"
        >
          {sidebarGroups.map((section) => (
            <div key={section.group} className="space-y-1">
              <div className="px-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400 dark:text-slate-500">
                {section.group}
              </div>
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateAdminTab(item.id)}
                      className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-all cursor-pointer ${
                        active
                          ? 'bg-slate-950 text-white dark:bg-blue-600 dark:text-white shadow-xs'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100/90 dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <Icon
                          className={`h-3.5 w-3.5 shrink-0 ${
                            active ? 'text-white' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge !== undefined && (
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                            active
                              ? 'bg-white/20 text-white'
                              : item.badgeTone === 'amber'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
                                : item.badgeTone === 'emerald'
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                                  : 'bg-slate-100 text-slate-700 dark:bg-white/[0.08] dark:text-slate-300'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </aside>

        <main className="min-w-0 flex-1 space-y-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Super Admin Control Center · Signed in as {adminEmail}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white">
                Cohort Telemetry &amp; Content Operations
              </h1>
            </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
              {realStudents.length} active VIPs · {questions.length} live questions · {realAttempts.length} attempts
            </span>
            <button
              type="button"
              onClick={onPreviewAsStudent}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-[#141c2c] px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/[0.08] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
              <span>Preview Student View</span>
            </button>
          </div>
        </div>

        {bannerMsg && (
          <div
            role="status"
            className={`rounded-xl border px-4 py-3 text-sm font-medium ${
              bannerMsg.type === 'ok'
                ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-900 dark:text-emerald-200'
                : 'border-red-200 dark:border-red-800/70 bg-red-50 dark:bg-red-950/35 text-red-900 dark:text-red-200'
            }`}
          >
            {bannerMsg.text}
          </div>
        )}

        {/* 1. DEEP ANALYTICS */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            {/* Admin Operations & Engineering Health Overview */}
            <section
              aria-label="Admin Operations and Engineering Health Overview"
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#faf9f6] dark:bg-[#181d27] p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    Operations &amp; Engineering Health Overview
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Cohort stability, sync queue health, open queue, and scheduled health status (no secrets exposed).
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] p-3">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Cohort &amp; Account Health</div>
                  <div className="mt-1 font-display font-bold text-slate-900 dark:text-slate-100">
                    {realStudents.length}/5 VIPs · {realAttempts.length} attempts
                  </div>
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-400">
                    Stable UIDs active · Legacy snapshots read-only
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] p-3">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Sync Health &amp; Queue</div>
                  <div className="mt-1 font-display font-bold text-slate-900 dark:text-slate-100">
                    {syncHealth?.status ?? (pendingSyncCount > 0 ? 'pending' : 'synced')} ({pendingSyncCount} pending)
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400">
                    {failedOpsCount} failed op(s){syncHealth?.lastError ? ` · ${syncHealth.lastError}` : ''}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] p-3">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Open Bugs &amp; Support Queue</div>
                  <div className="mt-1 font-display font-bold text-slate-900 dark:text-slate-100">
                    {openReportsCount} Q-reports · {openTicketsCount} tickets
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400">
                    Review student reports &amp; support requests
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-slate-600 dark:text-slate-400">
                <strong>Latest verified improvements:</strong> M1 Scoring/Post-Mortem · M2 Cutoff Separation · M3 Strict Topic Filter · M4 Required Camera Freeze · M5 Typed History · M6 UID Leaderboard Photos · M7 90% Full-Mock Badge.
              </div>
            </section>

            <LeaderboardPanel
              entries={realLeaderboard}
              profiles={realStudents}
              attempts={realAttempts}
              recentLedger={[]}
              sessionLogs={realSessionLogs}
            />

            <AdminCohortProgressSection
              invites={realInvites}
              students={realStudents}
              leaderboard={realLeaderboard}
              attempts={realAttempts}
              sessionLogs={realSessionLogs}
              questions={allMergedQuestions}
              revisionVaultByUid={revisionVaultByUid}
              xpLedger={realXpLedger}
              permanentDailyReports={permanentDailyReports}
              githubReportsEnabled={githubReportsEnabled}
            />
          </div>
        )}

        {/* LIVE CAMERA & EXAM PROCTORING */}
        {activeTab === 'proctoring' && (
          <AdminLiveProctorPanel
            adminUid={adminUid}
            invites={realInvites}
            students={realStudents}
            presences={realPresences}
          />
        )}

        {/* 2. VIP COHORT (5 SLOTS) + ADMIN SECURITY */}
        {activeTab === 'cohort' && (
          <AdminUserManagementTab
            adminEmail={adminEmail}
            invites={realInvites}
            invitesLoaded={invitesLoaded}
            students={realStudents}
            leaderboard={realLeaderboard}
            attempts={realAttempts}
            presences={realPresences}
            pendingSyncCount={pendingSyncCount}
            onAdminIdUpdated={onAdminIdUpdated}
            onNotify={notify}
          />
        )}

        {/* 3. GAMIFICATION: DYNAMIC XP FORMULA, MANUAL ADJUSTMENT, TASKS */}
        {activeTab === 'gamification' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleSaveFormula}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#faf9f6] dark:bg-[#181d27] p-6 space-y-4 lg:col-span-5"
            >
              <div className="flex items-center gap-2">
                <Settings className="h-4 w-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  Dynamic XP &amp; Marking Formula
                </h2>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Adjust these multipliers anytime; all future test submissions compute XP and default marks using these live rules.
              </p>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cfg-pos" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Default +Marks / Correct
                  </label>
                  <input
                    id="cfg-pos"
                    type="number"
                    step="0.5"
                    value={formulaDraft.pointsPerCorrect}
                    onChange={(e) =>
                      setFormulaDraft({ ...formulaDraft, pointsPerCorrect: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="cfg-neg" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Default -Negative / Wrong
                  </label>
                  <input
                    id="cfg-neg"
                    type="number"
                    step="0.25"
                    value={formulaDraft.negativeMarks}
                    onChange={(e) =>
                      setFormulaDraft({ ...formulaDraft, negativeMarks: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="cfg-base" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Attempt Base XP
                  </label>
                  <input
                    id="cfg-base"
                    type="number"
                    value={formulaDraft.xpAttemptBase}
                    onChange={(e) =>
                      setFormulaDraft({ ...formulaDraft, xpAttemptBase: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="cfg-per-corr" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    XP per Correct Answer
                  </label>
                  <input
                    id="cfg-per-corr"
                    type="number"
                    value={formulaDraft.xpPerCorrect}
                    onChange={(e) =>
                      setFormulaDraft({ ...formulaDraft, xpPerCorrect: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="cfg-acc-thr" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Accuracy Bonus Threshold %
                  </label>
                  <input
                    id="cfg-acc-thr"
                    type="number"
                    value={formulaDraft.xpAccuracyThreshold}
                    onChange={(e) =>
                      setFormulaDraft({
                        ...formulaDraft,
                        xpAccuracyThreshold: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="cfg-acc-bon" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    High Accuracy Bonus XP
                  </label>
                  <input
                    id="cfg-acc-bon"
                    type="number"
                    value={formulaDraft.xpAccuracyBonus}
                    onChange={(e) =>
                      setFormulaDraft({ ...formulaDraft, xpAccuracyBonus: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-lg bg-blue-700 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
              >
                Save Live Scoring Formula
              </button>

              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#131720] p-4 space-y-2">
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Activity-Weighted Reward Multiplier (Auto-Scaled)
                </p>
                <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                  Mock Test XP and Scratch-Card Task Bonuses automatically scale by how active each student is and how many subjects they study:
                </p>
                <ul className="space-y-1 text-[11px] font-mono text-slate-700 dark:text-slate-300">
                  <li>0.85x Low Activity (&lt;10m study, &lt;15 Qs)</li>
                  <li>1.00x Regular (baseline activity)</li>
                  <li>1.15x Active Learner (20m+ study &amp; 2+ subjects / 20+ Qs)</li>
                  <li>1.25x Dedicated (45m+ study, 3+ subjects, 30+ Qs)</li>
                  <li>1.40x Top Hustler (90m+ study, all 4 subjects, 2+ days, 60+ Qs)</li>
                </ul>
              </div>
            </form>

            <div className="space-y-6 lg:col-span-7">
              {/* Manual Leaderboard XP Adjustment */}
              <form
                onSubmit={handleAdjustXp}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#faf9f6] dark:bg-[#181d27] p-6 space-y-4"
              >
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  Leaderboard XP Adjustment (Audited)
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <select
                    aria-label="Select student for XP adjustment"
                    value={adjUid || realLeaderboard[0]?.uid || ''}
                    onChange={(e) => setAdjUid(e.target.value)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-[#faf9f6] dark:bg-[#11151d] px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100"
                  >
                    {realLeaderboard.length === 0 ? (
                      <option value="">No active students</option>
                    ) : (
                      realLeaderboard.map((l) => (
                        <option key={l.uid} value={l.uid}>
                          {l.displayName} ({l.totalXp} XP)
                        </option>
                      ))
                    )}
                  </select>
                  <input
                    type="number"
                    aria-label="XP Delta"
                    value={adjDelta}
                    onChange={(e) => setAdjDelta(e.target.value)}
                    placeholder="+25 or -10"
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-[#faf9f6] dark:bg-[#11151d] px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100"
                  />
                  <input
                    type="text"
                    aria-label="Adjustment Reason"
                    value={adjReason}
                    onChange={(e) => setAdjReason(e.target.value)}
                    placeholder="Reason (e.g. Daily streak bonus)"
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-[#faf9f6] dark:bg-[#11151d] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
                <button
                  type="submit"
                  disabled={realLeaderboard.length === 0}
                  className="rounded-lg bg-slate-900 dark:bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-blue-600 disabled:opacity-50 cursor-pointer"
                >
                  Apply XP Adjustment
                </button>
              </form>

              {/* Task Manager */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#faf9f6] dark:bg-[#181d27] p-6 space-y-4">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  Daily &amp; Weekly Bonus Tasks
                </h2>
                <form onSubmit={handleCreateTask} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="Task Title (e.g. GS Sprint)"
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <input
                    type="text"
                    value={taskDesc}
                    onChange={(e) => setTaskDesc(e.target.value)}
                    placeholder="Give 2 GS Quizzes today to earn 50 Bonus XP"
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <div className="flex gap-2">
                    <select
                      aria-label="Target Subject"
                      value={taskSubject}
                      onChange={(e) => setTaskSubject(e.target.value as 'all' | SubjectKey)}
                      className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                    >
                      <option value="all">All Subjects</option>
                      <option value="quant">Quant</option>
                      <option value="reasoning">Reasoning</option>
                      <option value="english">English</option>
                      <option value="ga">General Awareness</option>
                    </select>
                    <input
                      type="number"
                      aria-label="Target Tests Count"
                      value={taskTargetTests}
                      onChange={(e) => setTaskTargetTests(e.target.value)}
                      min={1}
                      max={50}
                      className="w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-2.5 py-2 font-mono text-xs text-slate-900 dark:text-slate-100"
                      title="Target tests count"
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      aria-label="Bonus XP"
                      value={taskBonusXp}
                      onChange={(e) => setTaskBonusXp(e.target.value)}
                      placeholder="Bonus XP"
                      className="w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-2.5 py-2 font-mono text-xs text-slate-900 dark:text-slate-100"
                    />
                    <input
                      type="date"
                      aria-label="Due Date"
                      value={taskDueDate}
                      onChange={(e) => setTaskDueDate(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                    >
                      Assign Task to Cohort
                    </button>
                  </div>
                </form>

                {tasks.length > 0 && (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800 pt-2">
                    {tasks.map((t) => (
                      <li key={t.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {t.title} · +{t.bonusXp} XP
                          </div>
                          <div className="text-slate-500 dark:text-slate-400">
                            {t.description} ({t.targetTests}x {t.targetSubject}, due {t.dueDate})
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await toggleCohortTask(t.id, !t.active);
                              } catch (err) {
                                notify('err', err instanceof Error ? err.message : 'Failed to toggle task status.');
                              }
                            }}
                            className={`font-semibold underline cursor-pointer ${
                              t.active ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {t.active ? 'Active' : 'Paused'}
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete task ${t.title}`}
                            onClick={async () => {
                              try {
                                await deleteCohortTask(t.id);
                              } catch (err) {
                                notify('err', err instanceof Error ? err.message : 'Failed to delete task.');
                              }
                            }}
                            className="text-slate-500 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 5. MOCK TEST COMPOSER */}
        {activeTab === 'tests' && (
          <div className="space-y-6">
            <section className="flex flex-col gap-4 rounded-xl border border-blue-200 dark:border-blue-800/70 bg-blue-50/50 dark:bg-blue-950/25 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  Zero-Effort Daily Mock &amp; Sectional Automation
                </h2>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  Auto-generates today&apos;s Daily Live Full Mock AND all 4 subject Daily Sectional Sprints (Quant, Reasoning, English, GA). Pre-generate the full 7-day schedule in one click.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <span className="rounded border border-slate-200 dark:border-slate-700 bg-[#faf9f6] dark:bg-[#181d27] px-2.5 py-1.5 font-mono text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {(() => {
                    const tk = getLocalDateKey();
                    const fullOk = tests.some((t) => t.id === `${DAILY_MOCK_PREFIX}${tk}`);
                    const secCount = (['quant', 'reasoning', 'english', 'ga'] as const).filter((s) =>
                      tests.some((t) => t.id === buildDailySectionalTestId(s, tk))
                    ).length;
                    return `Today: Full ${fullOk ? '✓' : 'Pending'} · Sectionals ${secCount}/4`;
                  })()}
                </span>
                <button
                  type="button"
                  disabled={weeklyAutoBusy}
                  onClick={async () => {
                    setWeeklyAutoBusy(true);
                    let mocksCreated = 0;
                    let sectionalsCreated = 0;
                    try {
                      const base = new Date();
                      for (let offset = 0; offset < 7; offset += 1) {
                        const target = new Date(base);
                        target.setDate(base.getDate() + offset);
                        const res = await ensureDailyAutomationSuite({
                          scoringConfig,
                          forceDateKey: getLocalDateKey(target),
                        });
                        if (res.dailyMockCreated) mocksCreated += 1;
                        sectionalsCreated += res.sectionalsCreated;
                      }
                      notify(
                        'ok',
                        mocksCreated > 0 || sectionalsCreated > 0
                          ? `Auto-generated +${mocksCreated} Daily Full Mock(s) and +${sectionalsCreated} Daily Sectional Test(s) for the upcoming week!`
                          : 'All 7 upcoming Daily Full Mocks & 28 Sectional Sprints are already active and published.'
                      );
                    } catch (err) {
                      notify('err', err instanceof Error ? err.message : 'Auto-generation failed.');
                    } finally {
                      setWeeklyAutoBusy(false);
                    }
                  }}
                  className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
                >
                  {weeklyAutoBusy ? 'Generating 7-Day Suite...' : 'Auto-Create 7 Days (Mocks + Sectionals)'}
                </button>
              </div>
            </section>

            {/* MOCK TESTS & QUESTION BANK QUICK RESET CONTROLS */}
            <section className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h2 className="font-display text-sm font-bold text-slate-950 dark:text-white">
                  Fresh Start / Remove Built-In &amp; Cloud Mock Tests
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Want to upload your own mock tests &amp; questions from scratch? Clear all existing Mock Tests or wipe both Mock Tests &amp; Question Bank to 0 in one step.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {platformConfig.disableBuiltInMockTests && (
                  <button
                    type="button"
                    disabled={restoringMocks}
                    onClick={async () => {
                      setRestoringMocks(true);
                      try {
                        await restoreBuiltInContentBanks({ mockTests: true });
                        notify('ok', 'Restored 42 built-in offline mock tests.');
                      } catch (err) {
                        notify('err', err instanceof Error ? err.message : 'Failed to restore built-in mocks.');
                      } finally {
                        setRestoringMocks(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400 dark:border-amber-700 bg-white dark:bg-[#111A2E] px-3 py-2 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-50 dark:hover:bg-amber-950/40 cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{restoringMocks ? 'Restoring...' : 'Restore Built-In Mocks'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setWipeScope('mocks')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 dark:border-rose-800 bg-white dark:bg-[#181d27] px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Remove All Mock Tests</span>
                </button>
                <button
                  type="button"
                  onClick={() => setWipeScope('all')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Remove All Mocks &amp; Questions</span>
                </button>
              </div>
            </section>

            {/* BLUEPRINT CUSTOM MOCK JSON BUILDER */}
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#faf9f6] dark:bg-[#181d27] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Layers className="h-5 w-5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                      Chapter-Blueprint Custom Mock Builder (JSON + Instant Publish)
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Pick exact chapter/topic quotas to assemble a balanced paper, download as a portable JSON file for offline distribution, or publish live immediately.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={bpImportInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      setBpBusy(true);
                      try {
                        const text = await file.text();
                        const parsed = parsePortableCustomMockJson(text);
                        const qInputs: QuestionInput[] = parsed.paper.questions.map((q) => ({
                          subject: q.subject,
                          topic: q.topic,
                          difficulty: q.difficulty,
                          yearTag: q.yearTag,
                          source: q.source || 'Custom Mock JSON',
                          questionEn: q.questionEn,
                          ...(q.questionHi ? { questionHi: q.questionHi } : {}),
                          optionsEn: q.optionsEn,
                          ...(q.optionsHi ? { optionsHi: q.optionsHi } : {}),
                          correctIndex: q.correctIndex,
                          ...(q.explanationEn ? { explanationEn: q.explanationEn } : {}),
                          ...(q.explanationHi ? { explanationHi: q.explanationHi } : {}),
                          ...(q.shortTrick ? { shortTrick: q.shortTrick } : {}),
                        }));
                        const { ids: savedIds } = await addQuestionsBatchWithIds(qInputs, adminUid);
                        await createCustomMockFromBlueprintPaper({
                          uid: adminUid,
                          title: parsed.paper.title,
                          subjectScope: parsed.paper.subjectScope,
                          durationMinutes: parsed.paper.durationMinutes,
                          positiveMarks: parsed.paper.positiveMarks,
                          negativeMarks: parsed.paper.negativeMarks,
                          questionIds: savedIds,
                          published: parsed.paper.published,
                        });
                        notify('ok', `Imported "${parsed.paper.title}" (${savedIds.length} Qs) and published to students.`);
                      } catch (err) {
                        notify('err', err instanceof Error ? err.message : 'Failed to import custom mock JSON.');
                      } finally {
                        setBpBusy(false);
                      }
                    }}
                    className="hidden"
                    aria-label="Import Custom Mock Paper JSON"
                  />
                  <button
                    type="button"
                    disabled={bpBusy}
                    onClick={() => bpImportInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#faf9f6] dark:bg-[#1e2431] px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Import Mock JSON</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
                <div className="sm:col-span-2">
                  <label htmlFor="bp-title" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Blueprint Mock Title
                  </label>
                  <input
                    id="bp-title"
                    type="text"
                    value={bpTitle}
                    onChange={(e) => setBpTitle(e.target.value)}
                    placeholder="e.g., Arithmetic + Polity Target Drill"
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="bp-tier" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Exam Tier (Strict)
                  </label>
                  <select
                    id="bp-tier"
                    value={bpTier}
                    onChange={(e) => setBpTier(e.target.value as 'tier1' | 'tier2')}
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100"
                  >
                    <option value="tier1">Tier 1 Only ({tier1BankQuestions.length} Qs)</option>
                    <option value="tier2">Tier 2 Only ({tier2BankQuestions.length} Qs)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="bp-dur" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Duration (min)
                  </label>
                  <input
                    id="bp-dur"
                    type="number"
                    min={1}
                    max={240}
                    value={bpDuration}
                    onChange={(e) => setBpDuration(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-3 py-1.5 font-mono text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="bp-pos" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      +Marks
                    </label>
                    <input
                      id="bp-pos"
                      type="number"
                      step="0.5"
                      value={bpPosMarks}
                      onChange={(e) => setBpPosMarks(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="bp-neg" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      -Marks
                    </label>
                    <input
                      id="bp-neg"
                      type="number"
                      step="0.25"
                      value={bpNegMarks}
                      onChange={(e) => setBpNegMarks(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
                <div className="sm:col-span-5 flex flex-wrap items-center gap-3 pt-1 text-xs">
                  <label htmlFor="bp-cam-policy" className="font-semibold text-slate-700 dark:text-slate-300">
                    Camera Proctoring Policy:
                  </label>
                  <select
                    id="bp-cam-policy"
                    value={bpCameraPolicy}
                    onChange={(e) => setBpCameraPolicy(e.target.value as CameraPolicy)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-2.5 py-1 text-xs font-semibold text-slate-900 dark:text-slate-100"
                  >
                    <option value="optional">Optional (Allow non-camera fallback)</option>
                    <option value="required">Required (Block launch &amp; pause if camera drops)</option>
                  </select>
                </div>
              </div>

              {/* Add Chapter Quota Row */}
              <div className="flex flex-wrap items-end gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#131720] p-3">
                <div>
                  <label htmlFor="bp-sub" className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    Section
                  </label>
                  <select
                    id="bp-sub"
                    value={bpSlotSubject}
                    onChange={(e) => {
                      const nextSub = e.target.value as SubjectKey;
                      setBpSlotSubject(nextSub);
                      const firstChap = MICRO_SYLLABUS_CHAPTERS.find((c) => c.subject === nextSub);
                      if (firstChap) setBpSlotTopic(firstChap.slug);
                    }}
                    className="mt-1 rounded-md border border-slate-300 dark:border-slate-700 bg-[#faf9f6] dark:bg-[#181d27] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                  >
                    <option value="quant">Quant</option>
                    <option value="reasoning">Reasoning</option>
                    <option value="english">English</option>
                    <option value="ga">GA</option>
                  </select>
                </div>
                <div className="flex-1 min-w-[180px]">
                  <label htmlFor="bp-topic" className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    Chapter / Topic
                  </label>
                  <select
                    id="bp-topic"
                    value={bpSlotTopic}
                    onChange={(e) => setBpSlotTopic(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-[#faf9f6] dark:bg-[#181d27] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                  >
                    {MICRO_SYLLABUS_CHAPTERS.filter((c) => c.subject === bpSlotSubject).map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="w-20">
                  <label htmlFor="bp-cnt" className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    Qs
                  </label>
                  <input
                    id="bp-cnt"
                    type="number"
                    min={1}
                    max={50}
                    value={bpSlotCount}
                    onChange={(e) => setBpSlotCount(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-[#faf9f6] dark:bg-[#181d27] px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const cnt = Math.max(1, Math.min(50, Number(bpSlotCount) || 5));
                    setBpSlots((prev) => [
                      ...prev,
                      { subject: bpSlotSubject, chapterSlugOrTopic: bpSlotTopic, count: cnt },
                    ]);
                  }}
                  className="inline-flex items-center gap-1 rounded-md bg-slate-900 dark:bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-blue-600 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Topic Slot</span>
                </button>
              </div>

              {bpSlots.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {bpSlots.map((slot, idx) => {
                    const chap = MICRO_SYLLABUS_CHAPTERS.find((c) => c.slug === slot.chapterSlugOrTopic);
                    return (
                      <span
                        key={`${slot.chapterSlugOrTopic}_${idx}`}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#131720] px-2.5 py-1 text-xs font-semibold text-slate-800 dark:text-slate-200"
                      >
                        <span>
                          {SUBJECT_LABELS[slot.subject].short}: {chap?.title || slot.chapterSlugOrTopic} ({slot.count} Qs)
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove slot ${chap?.title || slot.chapterSlugOrTopic}`}
                          onClick={() => setBpSlots((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-slate-500 hover:text-red-600 cursor-pointer"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 pt-3">
                <div className="text-xs text-slate-600 dark:text-slate-300 space-y-0.5">
                  <div>
                    Assembled Preview:{' '}
                    <strong className="font-mono text-slate-900 dark:text-white">
                      {bpAssembled.questionIds.length} questions matched
                    </strong>{' '}
                    ({bpAssembled.subjectScope === 'full' ? 'Multi-Section Full' : SUBJECT_LABELS[bpAssembled.subjectScope].short})
                  </div>
                  {bpAssembled.shortfalls.length > 0 && (
                    <div className="text-[11px] text-amber-700 dark:text-amber-400">
                      Bank shortfall:{' '}
                      {bpAssembled.shortfalls
                        .map((sf) => `${sf.label} (${sf.matched}/${sf.requested})`)
                        .join(', ')}
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={bpAssembled.questionIds.length === 0}
                    onClick={() => {
                      const payload = buildPortableCustomMockJson({
                        title: bpTitle || 'Chapter Blueprint Mock',
                        durationMinutes: Number(bpDuration) || 30,
                        positiveMarks: Number(bpPosMarks) || scoringConfig.pointsPerCorrect,
                        negativeMarks: Number(bpNegMarks) || scoringConfig.negativeMarks,
                        published: true,
                        assembled: bpAssembled,
                      });
                      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `custom-mock-${(bpTitle || 'paper').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                      URL.revokeObjectURL(url);
                      notify('ok', `Downloaded "${payload.paper.title}" (${payload.paper.questions.length} Qs) as Mock JSON.`);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#faf9f6] dark:bg-[#1e2431] px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Download Mock JSON</span>
                  </button>
                  <button
                    type="button"
                    disabled={bpBusy || !bpTitle.trim() || bpAssembled.questionIds.length === 0}
                    onClick={async () => {
                      setBpBusy(true);
                      try {
                        const created = await createCustomMockFromBlueprintPaper({
                          uid: adminUid,
                          title: bpTitle.trim(),
                          subjectScope: bpAssembled.subjectScope,
                          durationMinutes: Number(bpDuration) || 30,
                          positiveMarks: Number(bpPosMarks) || scoringConfig.pointsPerCorrect,
                          negativeMarks: Number(bpNegMarks) || scoringConfig.negativeMarks,
                          questionIds: bpAssembled.questionIds,
                          published: true,
                          cameraPolicy: bpCameraPolicy,
                          examTier: bpTier,
                        });
                        notify('ok', `Published ${bpTier === 'tier2' ? 'Tier 2' : 'Tier 1'} blueprint mock "${created.title}" (${created.questionCount} Qs) live to students.`);
                      } catch (err) {
                        notify('err', err instanceof Error ? err.message : 'Failed to publish blueprint mock.');
                      } finally {
                        setBpBusy(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{bpBusy ? 'Publishing...' : 'Publish Blueprint Mock'}</span>
                  </button>
                </div>
              </div>
            </section>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleCreateTest}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#faf9f6] dark:bg-[#181d27] p-6 space-y-4 lg:col-span-7"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                  Compose &amp; Publish Mock Test
                </h2>
                <select
                  aria-label="Composer Exam Tier"
                  value={testTier}
                  onChange={(e) => {
                    setTestTier(e.target.value as 'tier1' | 'tier2');
                    setSelectedQIds([]);
                  }}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-2.5 py-1 text-xs font-semibold text-slate-900 dark:text-slate-100"
                >
                  <option value="tier1">Tier 1 Bank ({tier1BankQuestions.length} Qs)</option>
                  <option value="tier2">Tier 2 Bank ({tier2BankQuestions.length} Qs)</option>
                </select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="test-title" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Test Title
                  </label>
                  <input
                    id="test-title"
                    type="text"
                    value={testTitle}
                    onChange={(e) => setTestTitle(e.target.value)}
                    placeholder="e.g., SSC CGL Tier-I Live Mock #01"
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="test-scope" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Test Scope
                  </label>
                  <select
                    id="test-scope"
                    value={testScope}
                    onChange={(e) => setTestScope(e.target.value as 'full' | SubjectKey)}
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100"
                  >
                    <option value="full">Full SSC CGL {testTier === 'tier2' ? 'Tier-II' : 'Tier-I'}</option>
                    <option value="quant">Quantitative Aptitude Sectional</option>
                    <option value="reasoning">Reasoning Sectional</option>
                    <option value="english">English Sectional</option>
                    <option value="ga">General Awareness Quiz</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="test-dur" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Duration (Minutes)
                  </label>
                  <input
                    id="test-dur"
                    type="number"
                    min={1}
                    max={240}
                    value={testDuration}
                    onChange={(e) => setTestDuration(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="test-pos" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Marks / Correct
                  </label>
                  <input
                    id="test-pos"
                    type="number"
                    step="0.5"
                    value={testPosMarks}
                    onChange={(e) => setTestPosMarks(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="test-neg" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Negative Marking / Wrong
                  </label>
                  <input
                    id="test-neg"
                    type="number"
                    step="0.25"
                    value={testNegMarks}
                    onChange={(e) => setTestNegMarks(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="test-cam-policy" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Camera Proctoring Policy
                  </label>
                  <select
                    id="test-cam-policy"
                    value={testCameraPolicy}
                    onChange={(e) => setTestCameraPolicy(e.target.value as CameraPolicy)}
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100"
                  >
                    <option value="optional">Optional (Allow fallback without webcam)</option>
                    <option value="required">Required (Block launch &amp; pause timer if camera lost)</option>
                  </select>
                </div>
              </div>

              {(() => {
                const composerPool = testTier === 'tier2' ? tier2BankQuestions : tier1BankQuestions;
                const filteredComposerPool = composerPool.filter(
                  (q) => composerSubjectFilter === 'all' || q.subject === composerSubjectFilter
                );
                return (
              <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Select {testTier === 'tier2' ? 'Tier 2' : 'Tier 1'} Questions ({selectedQIds.length} / 100 selected)
                  </span>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Filter composer questions"
                      value={composerSubjectFilter}
                      onChange={(e) =>
                        setComposerSubjectFilter(e.target.value as 'all' | SubjectKey)
                      }
                      className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-2 py-1 text-xs text-slate-900 dark:text-slate-100"
                    >
                      <option value="all">All Sections ({composerPool.length})</option>
                      <option value="quant">Quant</option>
                      <option value="reasoning">Reasoning</option>
                      <option value="english">English</option>
                      <option value="ga">GA</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedQIds(filteredComposerPool.slice(0, 100).map((q) => q.id));
                      }}
                      className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      Select Filtered
                    </button>
                  </div>
                </div>

                <div className="max-h-64 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredComposerPool.length === 0 ? (
                    <p className="p-4 text-xs text-slate-500 dark:text-slate-400">
                      No {testTier === 'tier2' ? 'Tier 2' : 'Tier 1'} questions available yet.
                    </p>
                  ) : (
                    filteredComposerPool.slice(0, 120).map((q) => {
                      const checked = selectedQIds.includes(q.id);
                      return (
                        <label
                          key={q.id}
                          className="flex items-start gap-3 p-3 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              setSelectedQIds((prev) =>
                                checked
                                  ? prev.filter((id) => id !== q.id)
                                  : prev.length < 100
                                    ? [...prev, q.id]
                                    : prev
                              );
                            }}
                            className="mt-0.5 accent-blue-700"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="font-medium text-slate-900 dark:text-slate-100 line-clamp-1">
                              {q.questionEn}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {SUBJECT_LABELS[q.subject].short} · {q.topic} · {q.difficulty}
                            </div>
                          </div>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>
                );
              })()}

              <button
                type="submit"
                disabled={selectedQIds.length === 0}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Publish Mock Test</span>
              </button>
            </form>

            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#faf9f6] dark:bg-[#181d27] p-6 space-y-4 lg:col-span-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  Cohort Mock Tests ({cohortTests.length})
                </h2>
                {cohortTests.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setWipeScope('mocks')}
                    className="inline-flex items-center gap-1 rounded-md border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 px-2.5 py-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/50 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    <span>Remove All</span>
                  </button>
                )}
              </div>

              {cohortTests.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">No mock tests published yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[300px] overflow-y-auto pr-1">
                  {cohortTests.map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {t.title}{' '}
                          <span className="ml-1 rounded bg-slate-200/80 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] uppercase text-slate-700 dark:text-slate-300">
                            {t.examTier === 'tier2' ? 'Tier 2' : 'Tier 1'}
                          </span>
                        </div>
                        <div className="text-slate-500 dark:text-slate-400">
                          {t.questionCount} Qs · {t.durationMinutes}m · +{t.positiveMarks}/-{t.negativeMarks}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await toggleMockTestPublish(t.id, !t.published);
                            } catch (err) {
                              notify('err', err instanceof Error ? err.message : 'Failed to toggle publish state.');
                            }
                          }}
                          className={`font-semibold underline cursor-pointer ${
                            t.published ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {t.published ? 'Published' : 'Draft'}
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete test ${t.title}`}
                          onClick={async () => {
                            try {
                              await deleteMockTest(t.id);
                            } catch (err) {
                              notify('err', err instanceof Error ? err.message : 'Failed to delete mock test.');
                            }
                          }}
                          className="text-slate-500 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Offline Local Mock Bank ({localMocksManifest.length})
                  </h3>
                  <select
                    aria-label="Filter offline mocks by tier"
                    value={localManifestFilter}
                    onChange={(e) => setLocalManifestFilter(e.target.value as 'all' | 'tier1' | 'tier2')}
                    className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-2 py-1 text-[11px] font-semibold"
                  >
                    <option value="all">All ({localMocksManifest.length})</option>
                    <option value="tier1">Tier 1 ({localMocksManifest.filter((m) => m.examTier !== 'tier2').length})</option>
                    <option value="tier2">Tier 2 ({localMocksManifest.filter((m) => m.examTier === 'tier2').length})</option>
                  </select>
                </div>
                {localMocksManifest.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-3 text-center text-[11px] text-slate-500 dark:text-slate-400">
                    {platformConfig.disableBuiltInMockTests
                      ? 'Built-in offline mocks are removed (Custom-only mode active).'
                      : 'No offline mocks loaded.'}
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[220px] overflow-y-auto pr-1">
                    {localMocksManifest
                      .filter((m) => localManifestFilter === 'all' || (m.examTier ?? 'tier1') === localManifestFilter)
                      .map((m) => (
                        <li key={m.id} className="flex items-center justify-between gap-2 py-2 text-[11px]">
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-slate-800 dark:text-slate-200">
                              {m.title}
                            </div>
                            <div className="text-slate-500 dark:text-slate-400">
                              {m.questionCount} Qs · {m.durationMinutes}m · +{m.positiveMarks}/-{m.negativeMarks}
                            </div>
                          </div>
                          <span className="shrink-0 rounded bg-blue-50 dark:bg-blue-950/40 px-1.5 py-0.5 font-mono text-[10px] font-bold text-blue-700 dark:text-blue-300 uppercase">
                            {m.examTier === 'tier2' ? 'Tier 2' : 'Tier 1'}
                          </span>
                        </li>
                      ))}
                  </ul>
                )}
              </div>
            </section>
            </div>
          </div>
        )}

        {/* 5D. REPORTED QUESTIONS & ADMIN ANSWER OVERRIDE */}
        {activeTab === 'reports' && (
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#faf9f6] dark:bg-[#181d27] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <Flag className="h-5 w-5 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                    Reported Queries &amp; Global Answer/Solution Overrides
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Review student-flagged errors across live reviews and Vault cards. Saving updates the canonical Question Bank AND syncs globally to corrected_questions_bank across all Tier-1/Tier-2 static &amp; dynamic banks, then moves the report to Completed.
                  </p>
                </div>
              </div>
              <span className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#131720] px-3 py-1 font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                {openReportsCount} pending · {completedReportsCount} completed
              </span>
            </div>

            {reportedQueries.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                No question or AI solution error reports submitted by students yet.
              </p>
            ) : (
              <div className="space-y-6">
                {(
                  [
                    {
                      key: 'pending',
                      heading: `Pending Reports (${openReportsCount})`,
                      emptyText: 'All reported queries have been resolved and moved to Completed.',
                      items: partitionedReports.pending,
                    },
                    {
                      key: 'completed',
                      heading: `Completed Reports (${completedReportsCount})`,
                      emptyText: 'No completed reports yet.',
                      items: partitionedReports.completed,
                    },
                  ] as const
                ).map((section) => (
                  <div key={section.key} className="space-y-3" data-testid={`reports-section-${section.key}`}>
                    <h3 className="font-display text-sm font-bold text-slate-800 dark:text-slate-200">
                      {section.heading}
                    </h3>
                    {section.items.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-slate-200 dark:border-slate-800 py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                        {section.emptyText}
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {section.items.map((rep) => {
                          const isOpen = rep.status === 'open';
                          const draft = getReportDraft(rep);
                          return (
                    <article
                      key={rep.id}
                      className={`rounded-xl border p-5 space-y-4 ${
                        isOpen
                          ? 'border-rose-300 dark:border-rose-800/70 bg-rose-50/35 dark:bg-rose-950/15'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#131720]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200">
                              QID: {rep.questionId}
                            </span>
                            <span className="rounded bg-slate-200/80 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-300">
                              {rep.sourceContext}
                            </span>
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                                isOpen
                                  ? 'bg-rose-200 dark:bg-rose-900/60 text-rose-950 dark:text-rose-200'
                                  : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                              }`}
                            >
                              {isOpen ? 'Open Report' : 'Resolved & Overridden'}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-rose-800 dark:text-rose-300">
                            Issue: {rep.reason}
                          </p>
                          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            Reported by {rep.studentName} (@{rep.loginId}) · {formatDateTimeShort(rep.createdAtMs)}
                          </p>
                        </div>
                      </div>

                      {rep.aiExplanationSnapshot && (
                        <div className="rounded-lg border border-blue-200 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/25 p-3 text-xs text-slate-700 dark:text-slate-300">
                          <div className="font-bold text-blue-900 dark:text-blue-300 mb-1">
                            Snapshot of AI Explanation Reported:
                          </div>
                          <p className="whitespace-pre-wrap leading-relaxed">{rep.aiExplanationSnapshot}</p>
                        </div>
                      )}

                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#faf9f6] dark:bg-[#181d27] p-4 space-y-3 text-xs">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                              Subject
                            </label>
                            <select
                              value={draft.subject}
                              onChange={(e) =>
                                patchReportDraft(rep, { subject: e.target.value as SubjectKey })
                              }
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                            >
                              <option value="quant">Quant</option>
                              <option value="reasoning">Reasoning</option>
                              <option value="english">English</option>
                              <option value="ga">GA / GK</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                              Topic
                            </label>
                            <input
                              type="text"
                              value={draft.topic}
                              onChange={(e) => patchReportDraft(rep, { topic: e.target.value })}
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                              Difficulty
                            </label>
                            <select
                              value={draft.difficulty}
                              onChange={(e) =>
                                patchReportDraft(rep, { difficulty: e.target.value as DifficultyLevel })
                              }
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                            >
                              <option value="easy">Easy</option>
                              <option value="medium">Medium</option>
                              <option value="hard">Hard</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                              Verified Correct Option
                            </label>
                            <select
                              value={draft.correctIndex}
                              onChange={(e) =>
                                patchReportDraft(rep, {
                                  correctIndex: Number(e.target.value) as 0 | 1 | 2 | 3,
                                })
                              }
                              className="w-full rounded-lg border border-emerald-400 dark:border-emerald-700 bg-white dark:bg-[#11151d] px-2.5 py-1.5 font-semibold text-xs text-emerald-800 dark:text-emerald-300"
                            >
                              <option value={0}>Option A</option>
                              <option value={1}>Option B</option>
                              <option value={2}>Option C</option>
                              <option value={3}>Option D</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                              Question Stem (English)
                            </label>
                            <textarea
                              rows={2}
                              value={draft.questionEn}
                              onChange={(e) => patchReportDraft(rep, { questionEn: e.target.value })}
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] p-2 text-xs text-slate-900 dark:text-slate-100"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                              Question Stem (Hindi - Optional)
                            </label>
                            <textarea
                              rows={2}
                              value={draft.questionHi}
                              onChange={(e) => patchReportDraft(rep, { questionHi: e.target.value })}
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] p-2 text-xs text-slate-900 dark:text-slate-100"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {(['A', 'B', 'C', 'D'] as const).map((ltr, optIdx) => (
                            <div key={ltr} className="grid grid-cols-2 gap-1.5">
                              <input
                                type="text"
                                aria-label={`Report ${rep.id} Option ${ltr} EN`}
                                value={draft.optionsEn[optIdx]}
                                onChange={(e) => {
                                  const next = [...draft.optionsEn] as [string, string, string, string];
                                  next[optIdx] = e.target.value;
                                  patchReportDraft(rep, { optionsEn: next });
                                }}
                                placeholder={`Option ${ltr} (EN)`}
                                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                              />
                              <input
                                type="text"
                                aria-label={`Report ${rep.id} Option ${ltr} HI`}
                                value={draft.optionsHi[optIdx]}
                                onChange={(e) => {
                                  const next = [...draft.optionsHi] as [string, string, string, string];
                                  next[optIdx] = e.target.value;
                                  patchReportDraft(rep, { optionsHi: next });
                                }}
                                placeholder={`विकल्प ${ltr} (HI)`}
                                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#11151d] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                              />
                            </div>
                          ))}
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                              Corrected Explanation (English)
                            </label>
                            <textarea
                              rows={2}
                              value={draft.explanationEn}
                              onChange={(e) => patchReportDraft(rep, { explanationEn: e.target.value })}
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] p-2 text-xs text-slate-900 dark:text-slate-100"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                              Corrected Explanation (Hindi - Optional)
                            </label>
                            <textarea
                              rows={2}
                              value={draft.explanationHi}
                              onChange={(e) => patchReportDraft(rep, { explanationHi: e.target.value })}
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] p-2 text-xs text-slate-900 dark:text-slate-100"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <input
                            type="text"
                            value={draft.shortTrick}
                            onChange={(e) => patchReportDraft(rep, { shortTrick: e.target.value })}
                            placeholder="Verified Short Trick (optional)"
                            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                          />
                          <input
                            type="text"
                            value={draft.adminNotes}
                            onChange={(e) => patchReportDraft(rep, { adminNotes: e.target.value })}
                            placeholder="Admin resolution notes (optional)"
                            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                          />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          {rep.resolvedAtMs ? (
                            <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                              Last updated {formatDateTimeShort(rep.resolvedAtMs)}
                            </span>
                          ) : (
                            <span />
                          )}
                          <div className="flex flex-wrap items-center gap-2">
                            {rep.status === 'open' && (
                              <button
                                type="button"
                                disabled={resolvingReportId === rep.id}
                                onClick={() => void handleDismissReport(rep)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                              >
                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Dismiss (No Change)</span>
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={resolvingReportId === rep.id}
                              onClick={() => void handleSaveReportOverride(rep)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                            >
                              <Save className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>
                                {resolvingReportId === rep.id
                                  ? 'Saving Override...'
                                  : 'Save Override & Update Question Bank'}
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 6. SUPPORT TICKETS & BUG REPORTS */}
        {activeTab === 'tickets' && (
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#faf9f6] dark:bg-[#181d27] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <Headset className="h-5 w-5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                    Student Support Tickets &amp; Bug Reports
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Issues reported in the student Admin Support tab appear here. Clicking &ldquo;Mark as Resolved&rdquo; sends an instant push notification to that student.
                  </p>
                </div>
              </div>
              <span className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#131720] px-3 py-1 font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                {openTicketsCount} open · {supportTickets.length - openTicketsCount} resolved
              </span>
            </div>

            {sortedTickets.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                No support tickets or bug reports submitted yet.
              </p>
            ) : (
              <div className="space-y-3">
                {sortedTickets.map((t) => {
                  const isOpen = t.status === 'open';
                  return (
                    <article
                      key={t.id}
                      className={`rounded-xl border p-4 space-y-3 ${
                        isOpen
                          ? 'border-amber-300 dark:border-amber-700/60 bg-amber-50/40 dark:bg-amber-950/15'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#131720]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                              {t.subject}
                            </h3>
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                                isOpen
                                  ? 'bg-amber-200 dark:bg-amber-900/60 text-amber-950 dark:text-amber-200'
                                  : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                              }`}
                            >
                              {isOpen ? 'Unresolved' : 'Resolved'}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                            From: {t.studentName} (@{t.loginId}) · {formatDateTimeShort(t.createdAtMs)}
                          </p>
                        </div>
                      </div>

                      <p className="rounded-lg border border-slate-200 dark:border-slate-800 bg-[#faf9f6] dark:bg-[#181d27] p-3 text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                        {t.message}
                      </p>

                      {isOpen ? (
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                          <input
                            type="text"
                            value={ticketReplies[t.id] ?? ''}
                            onChange={(e) =>
                              setTicketReplies((prev) => ({ ...prev, [t.id]: e.target.value }))
                            }
                            placeholder="Optional admin note to student (e.g., Fixed in latest update)"
                            className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                          />
                          <button
                            type="button"
                            disabled={resolvingTicketId === t.id}
                            onClick={() => void handleResolveTicket(t)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 whitespace-nowrap cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {resolvingTicketId === t.id ? 'Resolving...' : 'Mark as Resolved'}
                            </span>
                          </button>
                        </div>
                      ) : (
                        <div className="text-[11px] text-emerald-800 dark:text-emerald-300 font-medium">
                          Resolved{t.resolvedAtMs ? ` on ${formatDateTimeShort(t.resolvedAtMs)}` : ''}
                          {t.adminReply ? ` · Note: "${t.adminReply}"` : ''}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* 7. DYNAMIC PLATFORM SETTINGS & FEATURE FLAGS */}
        {activeTab === 'settings' && <DynamicSettingsManagerPanel onNotify={notify} />}

        {/* 7A. ADMIN MANAGE SYLLABUS & NOTES (LAZY-LOADED) */}
        {activeTab === 'syllabus' && (
          <Suspense
            fallback={
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                Loading Syllabus &amp; Notes Manager...
              </div>
            }
          >
            <AdminSyllabusManagerPanel adminId={adminEmail} questions={questions} />
          </Suspense>
        )}

        {/* 7B. QUESTION BANK & VERIFICATION REVIEW QUEUE */}
        {activeTab === 'questions' && (
          <AdminQuestionBankPanel
            adminUid={adminUid}
            adminEmail={adminEmail}
            questions={questions}
            dynamicQuestions={dynamicQuestions}
            correctedOverrides={correctedOverrides}
            onNotify={notify}
          />
        )}

        {/* 7E. GROUP EXAM HISTORY */}
        {activeTab === 'group_history' && <AdminGroupExamHistoryPanel />}

        {/* 7E-ALT. ADMIN AUDIT LOG & REAL FIRESTORE AI USAGE TELEMETRY */}
        {activeTab === 'audit' && (() => {
          const auditEntries = loadAdminAuditLog();
          const sortedAiStats = [...aiUsageStats].sort(
            (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
          );
          const totalCalls = sortedAiStats.reduce((sum, s) => sum + Math.max(0, s.callsCount || 1), 0);
          const totalPromptTokens = sortedAiStats.reduce((sum, s) => sum + Math.max(0, s.promptTokens || 0), 0);
          const totalCompletionTokens = sortedAiStats.reduce((sum, s) => sum + Math.max(0, s.completionTokens || 0), 0);
          const totalTokens = sortedAiStats.reduce((sum, s) => sum + Math.max(0, s.totalTokens || 0), 0);
          return (
            <section className="space-y-5">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      AI API Usage &amp; Token Ledger (Live Firestore Telemetry)
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Verified server/AI API calls and actual reported token usage recorded in Firestore aiUsageStats (zero browser estimates)
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b0f17] p-3">
                    <div className="text-[11px] font-sans text-slate-500">Real AI API Calls</div>
                    <div className="mt-1 text-lg font-bold text-slate-900 dark:text-white">{totalCalls}</div>
                  </div>
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b0f17] p-3">
                    <div className="text-[11px] font-sans text-slate-500">Total Reported Tokens</div>
                    <div className="mt-1 text-lg font-bold text-blue-700 dark:text-blue-400">{totalTokens}</div>
                  </div>
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b0f17] p-3">
                    <div className="text-[11px] font-sans text-slate-500">Prompt Tokens</div>
                    <div className="mt-1 text-lg font-bold text-slate-900 dark:text-white">{totalPromptTokens}</div>
                  </div>
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b0f17] p-3">
                    <div className="text-[11px] font-sans text-slate-500">Completion Tokens</div>
                    <div className="mt-1 text-lg font-bold text-emerald-700 dark:text-emerald-400">{totalCompletionTokens}</div>
                  </div>
                </div>

                {sortedAiStats.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                    No AI API requests recorded in Firestore aiUsageStats yet. Static banks run with 0 API tokens.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300">
                        <tr>
                          <th className="px-3 py-2">Time</th>
                          <th className="px-3 py-2">Student</th>
                          <th className="px-3 py-2">Feature</th>
                          <th className="px-3 py-2">Model</th>
                          <th className="px-3 py-2 text-right">Prompt</th>
                          <th className="px-3 py-2 text-right">Completion</th>
                          <th className="px-3 py-2 text-right">Total Tokens</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {sortedAiStats.slice(0, 50).map((row) => (
                          <tr key={row.id}>
                            <td className="px-3 py-2 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                              {row.createdAtMs ? formatDateTimeShort(row.createdAtMs) : '—'}
                            </td>
                            <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">
                              {row.studentName || row.uid}
                            </td>
                            <td className="px-3 py-2 font-mono text-[11px] text-blue-700 dark:text-blue-400">
                              {row.feature}
                            </td>
                            <td className="px-3 py-2 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                              {row.model}
                            </td>
                            <td className="px-3 py-2 text-right font-mono tabular-nums">{row.promptTokens}</td>
                            <td className="px-3 py-2 text-right font-mono tabular-nums">{row.completionTokens}</td>
                            <td className="px-3 py-2 text-right font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                              {row.totalTokens}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-3">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Admin Content &amp; Governance Audit Trail ({auditEntries.length})
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Tracks question edits, verification approvals/rejections, report dismissals/overrides, and scoring updates. Historical student attempt scores remain untouched.
                  </p>
                </div>
                {auditEntries.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    No admin audit events logged in this browser yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300">
                        <tr>
                          <th className="px-3 py-2">Time</th>
                          <th className="px-3 py-2">Actor</th>
                          <th className="px-3 py-2">Action</th>
                          <th className="px-3 py-2">Target</th>
                          <th className="px-3 py-2">Summary</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {auditEntries.slice(0, 60).map((row) => (
                          <tr key={row.id}>
                            <td className="px-3 py-2 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                              {formatDateTimeShort(row.createdAtMs)}
                            </td>
                            <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">{row.actor}</td>
                            <td className="px-3 py-2 font-mono text-[11px] text-blue-700 dark:text-blue-400">{row.action}</td>
                            <td className="px-3 py-2 font-mono text-[11px] text-slate-600 dark:text-slate-300">{row.targetId}</td>
                            <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{row.summary}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          );
        })()}

        {activeTab !== 'analytics' && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 pt-4">
            <button
              type="button"
              onClick={handleBackAdminTab}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1e2431] px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to {tabHistory.length > 0 ? 'Previous Tab' : 'Deep Analytics'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1e2431] px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Top</span>
            </button>
          </div>
        )}
        </main>
      </div>

      <WipeContentModal
        open={wipeScope !== null}
        scope={wipeScope ?? 'mocks'}
        cloudQuestionCount={questions.length + dynamicQuestions.length}
        builtInQuestionCount={
          new Set([...staticTier1.map((q) => q.id), ...staticTier2.map((q) => q.id)]).size
        }
        cloudMockCount={cohortTests.length}
        builtInMockCount={localMocksManifest.length}
        onClose={() => setWipeScope(null)}
        onCompleted={(res) => {
          setWipeScope(null);
          setSelectedQIds([]);
          if (res.scope === 'all') {
            notify(
              'ok',
              `Clean slate ready: removed ${res.mocksDeleted} cloud mock(s), ${res.questionsDeleted + res.dynamicQuestionsDeleted} cloud/AI question(s), and cleared built-in banks.`
            );
          } else if (res.scope === 'mocks') {
            notify(
              'ok',
              `Removed ${res.mocksDeleted} cloud mock test(s)${res.builtInMocksHidden ? ' and cleared all built-in offline mocks (Total = 0)' : ''}.`
            );
          } else {
            notify(
              'ok',
              `Removed ${res.questionsDeleted + res.dynamicQuestionsDeleted} cloud/AI question(s)${res.builtInQuestionsHidden ? ' and cleared built-in offline bank (Total = 0)' : ''}.`
            );
          }
        }}
        onError={(msg) => notify('err', msg)}
      />
    </div>
  );
};
