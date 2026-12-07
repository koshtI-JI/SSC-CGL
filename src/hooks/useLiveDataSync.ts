import { useCallback, useEffect, useState } from 'react';
import {
  autoRecoverAndSyncCloudOps,
  dismissFailedSyncOp,
  getFailedSyncOps,
  getNextPendingSyncDelayMs,
  getSyncHealthState,
  retryFailedSyncOps,
  subscribeAiUsageStats,
  subscribeAllPresence,
  subscribeAttempts,
  subscribeCohortAvatarProfiles,
  subscribeCorrectedQuestionsBank,
  subscribeDailyStatsForStudent,
  subscribeDynamicQuestions,
  subscribeLeaderboard,
  subscribeMockTests,
  subscribePermanentDailyReports,
  subscribeQuestions,
  subscribeReportedQueries,
  subscribeRevisionVault,
  subscribeSessionLogs,
  subscribeStudentInvite,
  subscribeStudentProfile,
  subscribeStudentsAdmin,
  subscribeSupportTickets,
  subscribeSyncHealthState,
  subscribeTasks,
  subscribeTestDrafts,
  subscribeVipInvites,
  subscribeXpLedger,
  syncPendingLocalOpsToCloud,
} from '../lib/firestoreService';
import type {
  AiUsageStatDoc,
  CohortAvatarProfile,
  CohortTaskDoc,
  CorrectedQuestionOverrideDoc,
  DailyStatsDoc,
  LeaderboardEntry,
  MockTestDoc,
  PermanentDailyReportDoc,
  QuestionDoc,
  ReportedQueryDoc,
  RevisionItemDoc,
  StudentPresenceDoc,
  StudentProfile,
  StudentSessionLogDoc,
  SupportTicketDoc,
  TestAttemptDoc,
  TestDraftDoc,
  VipInvite,
  XpLedgerEntryDoc,
} from '../types/exam';
import type { SyncHealthState } from '../utils/cloudFirstSync';
import type { FailedSyncOp } from '../utils/localFallbackStore';

export interface LiveDataSyncOptions {
  activeUid: string | null;
  isAdmin: boolean;
  isAdminPreview: boolean;
  isSignedIn: boolean;
}

export function useLiveDataSync(options: LiveDataSyncOptions) {
  const [invites, setInvites] = useState<VipInvite[]>([]);
  const [invitesLoaded, setInvitesLoaded] = useState(false);
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [cohortProfiles, setCohortProfiles] = useState<CohortAvatarProfile[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [questions, setQuestions] = useState<QuestionDoc[]>([]);
  const [dynamicQuestions, setDynamicQuestions] = useState<QuestionDoc[]>([]);
  const [correctedOverrides, setCorrectedOverrides] = useState<Record<string, CorrectedQuestionOverrideDoc>>({});
  const [dailyStatsByDate, setDailyStatsByDate] = useState<Record<string, DailyStatsDoc>>({});
  const [permanentDailyReports, setPermanentDailyReports] = useState<PermanentDailyReportDoc[]>([]);
  const [aiUsageStats, setAiUsageStats] = useState<AiUsageStatDoc[]>([]);
  const [tests, setTests] = useState<MockTestDoc[]>([]);
  const [attempts, setAttempts] = useState<TestAttemptDoc[]>([]);
  const [tasks, setTasks] = useState<CohortTaskDoc[]>([]);
  const [revisionItems, setRevisionItems] = useState<RevisionItemDoc[]>([]);
  const [xpLedger, setXpLedger] = useState<XpLedgerEntryDoc[]>([]);
  const [presences, setPresences] = useState<StudentPresenceDoc[]>([]);
  const [sessionLogs, setSessionLogs] = useState<StudentSessionLogDoc[]>([]);
  const [testDrafts, setTestDrafts] = useState<TestDraftDoc[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicketDoc[]>([]);
  const [reportedQueries, setReportedQueries] = useState<ReportedQueryDoc[]>([]);

  const [syncHealth, setSyncHealth] = useState<SyncHealthState>(() => getSyncHealthState());
  const [failedOps, setFailedOps] = useState<FailedSyncOp[]>(() => getFailedSyncOps());

  useEffect(() => {
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let bootTimer: ReturnType<typeof setTimeout> | null = null;

    const scheduleAutoSyncIfNeeded = (state: SyncHealthState) => {
      if (retryTimer) {
        clearTimeout(retryTimer);
        retryTimer = null;
      }
      if (state.isSyncing || state.status === 'offline' || state.status === 'quota_limited') {
        return;
      }
      const nextDelay = getNextPendingSyncDelayMs();
      if (nextDelay !== null) {
        const delayMs = Math.max(1500, nextDelay);
        retryTimer = setTimeout(() => {
          void autoRecoverAndSyncCloudOps({ forceTransient: false, includePermanentOnce: false });
        }, delayMs);
        return;
      }
      const currentFailed = getFailedSyncOps();
      const hasTransientFailure = currentFailed.some((op) => !op.permanent);
      if (hasTransientFailure) {
        retryTimer = setTimeout(() => {
          void autoRecoverAndSyncCloudOps({ forceTransient: false, includePermanentOnce: false });
        }, 60_000);
      }
    };

    const unsubHealth = subscribeSyncHealthState((state) => {
      setSyncHealth(state);
      setFailedOps(getFailedSyncOps());
      scheduleAutoSyncIfNeeded(state);
    });

    // Automatic boot recovery pass after IndexedDB hydration completes
    bootTimer = setTimeout(() => {
      void autoRecoverAndSyncCloudOps({
        forceTransient: true,
        includePermanentOnce: true,
      });
    }, 1200);

    const handleOnline = () => {
      void autoRecoverAndSyncCloudOps({
        forceTransient: true,
        includePermanentOnce: false,
      });
    };

    const handleVisibilityOrFocus = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      void autoRecoverAndSyncCloudOps({
        forceTransient: false,
        includePermanentOnce: false,
      });
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('online', handleOnline);
      window.addEventListener('focus', handleVisibilityOrFocus);
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    }
    return () => {
      unsubHealth();
      if (retryTimer) clearTimeout(retryTimer);
      if (bootTimer) clearTimeout(bootTimer);
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('focus', handleVisibilityOrFocus);
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      }
    };
  }, []);

  const clearAllSessionState = useCallback(() => {
    setInvites([]);
    setInvitesLoaded(false);
    setStudents([]);
    setCohortProfiles([]);
    setLeaderboard([]);
    setQuestions([]);
    setDynamicQuestions([]);
    setCorrectedOverrides({});
    setDailyStatsByDate({});
    setPermanentDailyReports([]);
    setAiUsageStats([]);
    setTests([]);
    setAttempts([]);
    setTasks([]);
    setRevisionItems([]);
    setXpLedger([]);
    setPresences([]);
    setSessionLogs([]);
    setTestDrafts([]);
    setSupportTickets([]);
    setReportedQueries([]);
  }, []);

  useEffect(() => {
    if (!options.isSignedIn || !options.activeUid) {
      clearAllSessionState();
      return;
    }

    const { isAdmin, activeUid, isAdminPreview } = options;
    const unsubs = [
      subscribeLeaderboard(setLeaderboard),
      subscribeCohortAvatarProfiles(setCohortProfiles),
      subscribeMockTests(isAdmin, setTests),
      subscribeTasks(setTasks),
      subscribeAttempts(isAdmin ? null : activeUid, setAttempts),
      subscribeXpLedger(isAdmin ? null : activeUid, setXpLedger),
      subscribeSessionLogs(isAdmin && !isAdminPreview ? null : activeUid, setSessionLogs),
      subscribeSupportTickets(isAdmin ? null : activeUid, setSupportTickets),
      subscribeDynamicQuestions(setDynamicQuestions),
      subscribeCorrectedQuestionsBank((overridesMap) => {
        setCorrectedOverrides(overridesMap);
      }),
    ];

    if (isAdmin && !isAdminPreview) {
      unsubs.push(
        subscribeVipInvites((nextInvites) => {
          setInvites(nextInvites);
          setInvitesLoaded(true);
        }),
        subscribeStudentsAdmin(setStudents),
        subscribeQuestions(setQuestions),
        subscribeAllPresence(setPresences),
        subscribeReportedQueries(setReportedQueries),
        subscribePermanentDailyReports(null, setPermanentDailyReports),
        subscribeAiUsageStats(setAiUsageStats)
      );
    } else {
      unsubs.push(
        subscribeStudentInvite(activeUid, (inv) => {
          setInvites(inv ? [inv] : []);
          setInvitesLoaded(true);
        }),
        subscribeStudentProfile(activeUid, (prof) => {
          setStudents(prof ? [prof] : []);
        }),
        subscribeRevisionVault(activeUid, setRevisionItems),
        subscribeTestDrafts(activeUid, setTestDrafts),
        subscribeDailyStatsForStudent(activeUid, setDailyStatsByDate)
      );
    }

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [
    options.isSignedIn,
    options.activeUid,
    options.isAdmin,
    options.isAdminPreview,
    clearAllSessionState,
  ]);

  const retrySyncNow = useCallback(async () => {
    return syncPendingLocalOpsToCloud({ force: true });
  }, []);

  const retryFailedNow = useCallback(async (targetKey?: string) => {
    return retryFailedSyncOps(targetKey);
  }, []);

  const dismissFailedOpByKey = useCallback((key: string) => {
    dismissFailedSyncOp(key);
    setFailedOps(getFailedSyncOps());
  }, []);

  const resetSessionCollections = useCallback(() => {
    clearAllSessionState();
  }, [clearAllSessionState]);

  return {
    invites,
    invitesLoaded,
    students,
    cohortProfiles,
    leaderboard,
    questions,
    dynamicQuestions,
    correctedOverrides,
    dailyStatsByDate,
    permanentDailyReports,
    aiUsageStats,
    tests,
    attempts,
    tasks,
    revisionItems,
    xpLedger,
    presences,
    sessionLogs,
    testDrafts,
    supportTickets,
    reportedQueries,
    syncHealth,
    failedOps,
    retrySyncNow,
    retryFailedNow,
    dismissFailedOpByKey,
    resetSessionCollections,
  };
}
