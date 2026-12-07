import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CloudCheck,
  CloudOff,
  FileText,
  Play,
  RefreshCw,
  Search,
} from 'lucide-react';
import type {
  CorrectedQuestionOverrideDoc,
  MockTestDoc,
  QuestionDoc,
  RevisionItemDoc,
  ScoringConfig,
  StudentProfile,
  SubjectKey,
} from '../types/exam';
import { getHybridQuestions, loadStaticQuestionsForTier } from '../lib/questionService';
import { createSmartPracticeTest, saveDynamicQuestionsBatch } from '../lib/firestoreService';
import { applyCorrectedQuestionOverrides } from '../utils/sessionAndOverrides';
import { isCoreExamPoolQuestion } from '../utils/sscExamIntelligence';
import {
  computeMicroTopicBadge,
  computeSyllabusProgressSummary,
  matchesExactMicroTopic,
  type MicroTopicProgressRecord,
  type TopicProgressBadge,
} from '../utils/microTopicFilter';
import {
  buildCustomStudyMicroTopic,
  DEFAULT_SYLLABUS_CATALOG,
  findMicroTopicById,
  flattenSyllabusCatalog,
  resolveSemanticTopicQuery,
  searchSyllabusCatalog,
  type FlattenedMicroTopic,
  type SyllabusCatalog,
  type SyllabusNoteDoc,
} from '../utils/syllabusTaxonomy';
import {
  extractMicroTopicSubTopics,
  matchesSubTopicQuestion,
  type SyllabusSubTopic,
} from '../utils/syllabusSubTopics';
import {
  repositorySyncService,
  type RepositorySyncSnapshot,
} from '../storage/repositoryDataAdapter';
import { analyzePyqDataset, getExamPatternConfig } from '../utils/sscExamIntelligence';
import { TopicActionModal } from './TopicActionModal';

type TrackerFilterKey =
  | 'all'
  | 'ga_only'
  | 'not_started'
  | 'in_progress'
  | 'read'
  | 'practiced'
  | 'mastered'
  | 'recently_studied'
  | 'weak'
  | 'without_notes'
  | 'with_questions';

interface SyllabusTrackerPanelProps {
  student: StudentProfile;
  questions: QuestionDoc[];
  dynamicQuestions?: QuestionDoc[];
  correctedOverrides?: Record<string, CorrectedQuestionOverrideDoc>;
  scoringConfig: ScoringConfig;
  revisionItems?: RevisionItemDoc[];
  initialTopicId?: string | null;
  onClearInitialTopic?: () => void;
  onStartTopicTest: (test: MockTestDoc, exactQuestions: QuestionDoc[]) => void;
  onQuestionsUpdated?: () => void;
}

const BADGE_LABEL: Record<TopicProgressBadge, { text: string; cls: string }> = {
  not_started: { text: 'Not Started', cls: 'text-slate-500 dark:text-slate-400' },
  in_progress: { text: 'In Progress', cls: 'text-amber-700 dark:text-amber-400' },
  read: { text: 'Read', cls: 'text-blue-700 dark:text-blue-400' },
  practiced: { text: 'Practiced', cls: 'text-indigo-700 dark:text-indigo-400' },
  mastered: { text: 'Mastered', cls: 'text-emerald-700 dark:text-emerald-400' },
};

export const SyllabusTrackerPanel: React.FC<SyllabusTrackerPanelProps> = ({
  student,
  questions,
  dynamicQuestions = [],
  correctedOverrides,
  scoringConfig,
  revisionItems = [],
  initialTopicId,
  onClearInitialTopic,
  onStartTopicTest,
  onQuestionsUpdated,
}) => {
  const activeTier = student.selectedTier === 'tier2' ? 'tier2' : 'tier1';
  const [staticTierQuestions, setStaticTierQuestions] = useState<QuestionDoc[]>([]);
  const [catalog, setCatalog] = useState<SyllabusCatalog>(DEFAULT_SYLLABUS_CATALOG);
  const [notes, setNotes] = useState<SyllabusNoteDoc[]>([]);
  const [progressByTopic, setProgressByTopic] = useState<Record<string, MicroTopicProgressRecord>>({});
  const [syncSnap, setSyncSnap] = useState<RepositorySyncSnapshot>(() =>
    repositorySyncService.getSnapshot()
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<TrackerFilterKey>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [expandedSubjects, setExpandedSubjects] = useState<Record<string, boolean>>({
    ga_history: true,
    ga_polity: true,
  });
  const [expandedSubSections, setExpandedSubSections] = useState<Record<string, boolean>>({
    ga_history__ancient: true,
  });
  const [expandedMicroTopics, setExpandedMicroTopics] = useState<Record<string, boolean>>({});
  const [modalLaunch, setModalLaunch] = useState<{
    topic: FlattenedMicroTopic;
    subTopic: SyllabusSubTopic | null;
    initialMode: 'actions' | 'reader' | 'test_setup';
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [showPatternGuide, setShowPatternGuide] = useState(false);
  const [instantTestBusy, setInstantTestBusy] = useState(false);
  const [instantTestMsg, setInstantTestMsg] = useState<string | null>(null);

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
    if (activeTier === 'tier1') {
      return list.filter((q) => q.examTier !== 'tier2' && isCoreExamPoolQuestion(q, 'tier1'));
    }
    return list;
  }, [staticTierQuestions, questions, dynamicQuestions, correctedOverrides, activeTier]);

  const openTopicModal = (
    topic: FlattenedMicroTopic,
    subTopic: SyllabusSubTopic | null = null,
    initialMode: 'actions' | 'reader' | 'test_setup' = 'actions'
  ) => {
    setModalLaunch({ topic, subTopic, initialMode });
  };

  const handleLaunchMissingTopicTest = async (rawTopic: string, subjectHint?: SubjectKey) => {
    const cleanTopic = rawTopic.trim();
    if (!cleanTopic || instantTestBusy) return;
    setInstantTestBusy(true);
    setInstantTestMsg(null);
    try {
      const targetSubject: SubjectKey = subjectHint ?? 'ga';
      const res = await getHybridQuestions({
        tier: activeTier,
        subject: targetSubject,
        topic: cleanTopic,
        count: 10,
        allowAi: true,
        firestoreQuestions: questions,
        dynamicQuestions,
        overrides: correctedOverrides,
        onSaveDynamicQuestions: (inputs) => saveDynamicQuestionsBatch(inputs, student.uid),
      });
      if (res.questions.length === 0) {
        setInstantTestMsg(
          res.fallbackMessage ||
            `Is topic ke questions abhi generate nahi ho sakte, abhi sirf 0 questions available hain.`
        );
        return;
      }
      if (res.generatedCount > 0) {
        onQuestionsUpdated?.();
      }
      const createdTest = await createSmartPracticeTest({
        uid: student.uid,
        title: `Topic Drill: ${cleanTopic} (${res.questions.length} Qs)`.slice(0, 120),
        subjectScope: targetSubject,
        questionIds: res.questions.map((q) => q.id),
        durationMinutes: Math.max(5, res.questions.length),
        scoringConfig,
        published: false,
        assessmentType: 'smart_topic',
        topicTag: cleanTopic.slice(0, 80),
        examTier: activeTier,
      });
      onStartTopicTest(createdTest, res.questions);
    } catch (err) {
      setInstantTestMsg(
        err instanceof Error ? err.message : 'Could not build instant topic test right now.'
      );
    } finally {
      setInstantTestBusy(false);
    }
  };

  const patternConfig2026 = useMemo(() => getExamPatternConfig('2026'), []);
  const activePyqReport = useMemo(() => analyzePyqDataset(mergedQuestions), [mergedQuestions]);

  useEffect(() => {
    const unsub = repositorySyncService.subscribe(setSyncSnap);
    return unsub;
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [cat, loadedNotes, loadedProgress] = await Promise.all([
        repositorySyncService.loadSyllabusCatalog(),
        repositorySyncService.loadSyllabusNotes(),
        repositorySyncService.loadStudentSyllabusProgress(student.uid),
      ]);
      setCatalog(cat);
      setNotes(loadedNotes);

      // Seed existing legacy syllabusMastery into canonical progress without overwriting newer records
      const merged: Record<string, MicroTopicProgressRecord> = { ...loadedProgress };
      const flat = flattenSyllabusCatalog(cat);
      if (student.syllabusMastery) {
        for (const t of flat) {
          const legacyHit =
            (t.legacySlug && student.syllabusMastery[t.legacySlug]) ||
            student.syllabusMastery[t.microTopicId];
          if (legacyHit && !merged[t.microTopicId]) {
            merged[t.microTopicId] = {
              microTopicId: t.microTopicId,
              subjectId: t.subjectId,
              subSectionId: t.subSectionId,
              markedAsRead: false,
              testsAttempted: legacyHit.attempts || 0,
              bestAccuracy: legacyHit.bestAccuracy || 0,
              lastPracticedAtMs: legacyHit.updatedAtMs,
              updatedAtMs: legacyHit.updatedAtMs || Date.now(),
            };
          }
        }
      }
      setProgressByTopic(merged);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student.uid]);

  useEffect(() => {
    if (!initialTopicId) return;
    const flat = flattenSyllabusCatalog(catalog);
    const found =
      findMicroTopicById(catalog, initialTopicId) ||
      flat.find((t) => t.legacySlug === initialTopicId || t.microTopicId === initialTopicId);
    if (found) {
      openTopicModal(found, null, 'actions');
      onClearInitialTopic?.();
    }
  }, [initialTopicId, catalog, onClearInitialTopic]);

  const semanticResolution = useMemo(() => {
    if (searchQuery.trim().length < 2) return null;
    return resolveSemanticTopicQuery(searchQuery, catalog);
  }, [searchQuery, catalog]);

  const progressSummary = useMemo(
    () => computeSyllabusProgressSummary(catalog, progressByTopic),
    [catalog, progressByTopic]
  );

  const exactQuestionCountByTopic = useMemo(() => {
    const map: Record<string, number> = {};
    for (const q of mergedQuestions) {
      if (!q.subjectId || !q.subSectionId || !q.microTopicId) continue;
      if (q.verificationStatus === 'rejected') continue;
      map[q.microTopicId] = (map[q.microTopicId] ?? 0) + 1;
    }
    return map;
  }, [mergedQuestions]);

  const noteCountByTopic = useMemo(() => {
    const map: Record<string, number> = {};
    for (const n of notes) {
      if (n.archived) continue;
      map[n.microTopicId] = (map[n.microTopicId] ?? 0) + 1;
    }
    return map;
  }, [notes]);

  const filteredSubjects = useMemo(() => {
    const searched = searchSyllabusCatalog(catalog, searchQuery);
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

    return searched
      .filter((s) => {
        if (subjectFilter !== 'all' && s.subjectId !== subjectFilter) return false;
        if (activeFilter === 'ga_only' && !s.isGeneralAwarenessGroup) return false;
        return true;
      })
      .map((subj) => ({
        ...subj,
        subSections: subj.subSections
          .map((sub) => ({
            ...sub,
            microTopics: sub.microTopics.filter((t) => {
              const rec = progressByTopic[t.microTopicId];
              const badge = computeMicroTopicBadge(rec);
              const qCount = exactQuestionCountByTopic[t.microTopicId] ?? 0;
              const nCount = noteCountByTopic[t.microTopicId] ?? 0;

              switch (activeFilter) {
                case 'not_started':
                  return badge === 'not_started';
                case 'in_progress':
                  return badge === 'in_progress' || badge === 'read' || badge === 'practiced';
                case 'read':
                  return Boolean(rec?.markedAsRead);
                case 'practiced':
                  return (rec?.testsAttempted ?? 0) > 0;
                case 'mastered':
                  return badge === 'mastered';
                case 'recently_studied':
                  return Math.max(rec?.lastReadAtMs || 0, rec?.lastPracticedAtMs || 0) >= sevenDaysAgo;
                case 'weak':
                  return (rec?.testsAttempted ?? 0) > 0 && (rec?.bestAccuracy ?? 0) < 70;
                case 'without_notes':
                  return nCount === 0;
                case 'with_questions':
                  return qCount > 0;
                default:
                  return true;
              }
            }),
          }))
          .filter((sub) => sub.microTopics.length > 0),
      }))
      .filter((subj) => subj.subSections.length > 0);
  }, [
    catalog,
    searchQuery,
    subjectFilter,
    activeFilter,
    progressByTopic,
    exactQuestionCountByTopic,
    noteCountByTopic,
  ]);

  const handleToggleRead = async (topic: FlattenedMicroTopic, nextRead: boolean) => {
    const now = Date.now();
    const prev = progressByTopic[topic.microTopicId];
    const nextRecord: MicroTopicProgressRecord = {
      microTopicId: topic.microTopicId,
      subjectId: topic.subjectId,
      subSectionId: topic.subSectionId,
      markedAsRead: nextRead,
      lastReadAtMs: nextRead ? now : prev?.lastReadAtMs,
      testsAttempted: prev?.testsAttempted ?? 0,
      bestAccuracy: prev?.bestAccuracy ?? 0,
      lastPracticedAtMs: prev?.lastPracticedAtMs,
      updatedAtMs: now,
    };
    const nextMap = {
      ...progressByTopic,
      [topic.microTopicId]: nextRecord,
    };
    setProgressByTopic(nextMap);
    await repositorySyncService.saveStudentSyllabusProgress(student.uid, nextMap);
  };

  const syncStatusLabel = (() => {
    switch (syncSnap.status) {
      case 'synced_github':
        return 'Synced to Private GitHub Repo';
      case 'synced_local_gateway':
        return 'Synced to Local Gateway Store';
      case 'pending_sync':
        return `Waiting to Sync (${syncSnap.pendingCount})`;
      case 'sync_failed':
        return 'Sync Failed (Saved Locally)';
      case 'conflict':
        return 'Conflict Requiring Recovery';
      default:
        return 'Locally Saved';
    }
  })();

  return (
    <div className="space-y-6" data-testid="syllabus-tracker-panel">
      {/* Header & Overall Progress Summary */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161b24] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
              Syllabus &amp; Topic Tracker
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Four-level bilingual SSC CGL roadmap. Click any chapter to expand its subtopics, or study &amp; test either the full chapter or any single subtopic.
            </p>
          </div>
          <div className="flex items-center gap-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              {syncSnap.status === 'synced_github' || syncSnap.status === 'synced_local_gateway' ? (
                <CloudCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              ) : (
                <CloudOff className="h-4 w-4 text-amber-600" aria-hidden="true" />
              )}
              <span>{syncStatusLabel}</span>
            </span>
            <button
              type="button"
              onClick={() => setShowPatternGuide((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 px-3 py-1.5 font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/40 cursor-pointer"
            >
              <span>{showPatternGuide ? 'Hide Official Pattern & PYQ Coverage' : 'Exam Pattern & PYQ Coverage'}</span>
            </button>
            <button
              type="button"
              onClick={() => void loadData()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Progress KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 border-t border-slate-200 dark:border-slate-800 pt-4">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Overall Syllabus</div>
            <div className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {progressSummary.overall.completionPercent}%
            </div>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-blue-700 transition-all"
                style={{ width: `${progressSummary.overall.completionPercent}%` }}
              />
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {progressSummary.overall.completedCount} / {progressSummary.overall.totalActiveTopics} active
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">General Awareness (6 Groups)</div>
            <div className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {progressSummary.generalAwareness.completionPercent}%
            </div>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-emerald-600 transition-all"
                style={{ width: `${progressSummary.generalAwareness.completionPercent}%` }}
              />
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {progressSummary.generalAwareness.completedCount} / {progressSummary.generalAwareness.totalActiveTopics} topics
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Marked Read</div>
            <div className="mt-1 font-mono text-2xl font-bold text-blue-700 dark:text-blue-400 tabular-nums">
              {progressSummary.overall.readCount}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {progressSummary.overall.remainingCount} remaining
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Practiced Topics</div>
            <div className="mt-1 font-mono text-2xl font-bold text-indigo-700 dark:text-indigo-400 tabular-nums">
              {progressSummary.overall.practicedCount}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Attempted topic tests
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Mastered (&ge;60%)</div>
            <div className="mt-1 font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {progressSummary.overall.masteredCount}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {progressSummary.overall.masteryPercent}% mastered
            </div>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search English, Hindi (e.g. सिन्धु घाटी), or alias (Article 32)..."
                aria-label="Search syllabus topics in English or Hindi"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              aria-label="Filter by subject"
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11151d] px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100"
            >
              <option value="all">All Subjects ({catalog.subjects.filter((s) => !s.archived).length})</option>
              {catalog.subjects
                .filter((s) => !s.archived)
                .map((s) => (
                  <option key={s.subjectId} value={s.subjectId}>
                    {s.titleEn} ({s.titleHi})
                  </option>
                ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'All'],
                ['ga_only', 'GA Only'],
                ['not_started', 'Not Started'],
                ['in_progress', 'In Progress'],
                ['read', 'Read'],
                ['mastered', 'Mastered'],
                ['recently_studied', 'Recently Studied'],
                ['weak', 'Weak (<70%)'],
                ['without_notes', 'Without Notes'],
                ['with_questions', 'With Questions'],
              ] as Array<[TrackerFilterKey, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveFilter(key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeFilter === key
                    ? 'bg-slate-900 dark:bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {showPatternGuide && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161b24] p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div>
              <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                SSC CGL {patternConfig2026.examYear} Official Pattern &amp; Active PYQ Pool Coverage
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {patternConfig2026.sourceNote}
              </p>
            </div>
            <span className="font-mono text-[11px] font-semibold text-blue-700 dark:text-blue-400">
              {activePyqReport.verifiedPyqCount} PYQ · {activePyqReport.adminVerifiedCount} Verified Bank · {activePyqReport.aiOrUnverifiedCount} AI Practice
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#11151d] p-3.5 space-y-2">
              <div className="font-bold text-slate-900 dark:text-slate-100">
                Tier-I ({patternConfig2026.tier1.totalQuestions} Qs · {patternConfig2026.tier1.maxMarks} Marks · {patternConfig2026.tier1.durationMinutes}m · Qualifying)
              </div>
              <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                {patternConfig2026.tier1.sections.map((s) => (
                  <li key={s.id} className="flex justify-between">
                    <span>{s.label}</span>
                    <span className="font-mono font-semibold">{s.questions} Qs · {s.maxMarks}M</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#11151d] p-3.5 space-y-2">
              <div className="font-bold text-slate-900 dark:text-slate-100">
                Tier-II Paper-I ({patternConfig2026.tier2.paper1MeritQuestions} Merit Qs · {patternConfig2026.tier2.paper1MeritMaxMarks} Marks + Qualifying Computer &amp; DEST)
              </div>
              <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                {patternConfig2026.tier2.sections.slice(0, 6).map((s) => (
                  <li key={s.id} className="flex justify-between gap-2">
                    <span className="truncate">{s.label}</span>
                    <span className="font-mono font-semibold shrink-0">
                      {s.subject === 'dest' ? `${patternConfig2026.tier2.destKeyDepressions} keys` : `${s.questions} Qs`}
                      {s.qualifyingOnly ? ' (Qual)' : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            <strong>Empirical Dataset Scope:</strong> {activePyqReport.scopeNote}
          </p>
        </section>
      )}

      {/* Semantic Topic Suggestions & Custom Study Bridge */}
      {semanticResolution && (
        <section className="rounded-2xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/20 px-4 py-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-blue-950 dark:text-blue-200">
              {semanticResolution.sscRelevanceSummary}
            </span>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openTopicModal(buildCustomStudyMicroTopic(searchQuery, semanticResolution), null, 'reader')}
                className="rounded-lg bg-blue-700 hover:bg-blue-800 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                Study &ldquo;{semanticResolution.rawQuery}&rdquo; Now
              </button>
              <button
                type="button"
                disabled={instantTestBusy}
                onClick={() =>
                  void handleLaunchMissingTopicTest(
                    semanticResolution.rawQuery,
                    semanticResolution.suggestions[0]?.topic.examSubjectKey
                  )
                }
                className="rounded-lg bg-emerald-700 hover:bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
              >
                {instantTestBusy ? 'Generating Test...' : `Generate & Test "${semanticResolution.rawQuery}"`}
              </button>
            </div>
          </div>
          {instantTestMsg && (
            <p className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-950 dark:text-amber-200">
              {instantTestMsg}
            </p>
          )}
          {semanticResolution.suggestions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400 mr-1">
                Closest chapters:
              </span>
              {semanticResolution.suggestions.map((m) => (
                <button
                  key={m.topic.microTopicId}
                  type="button"
                  onClick={() => openTopicModal(m.topic, null, 'actions')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-white dark:bg-[#161b24] px-2.5 py-1 text-xs font-medium text-slate-800 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
                >
                  <span>{m.topic.titleEn}</span>
                  <span className="text-[10px] text-blue-700 dark:text-blue-400 tabular-nums">
                    {m.score}%
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 4-Level Hierarchical Accordion (Subject -> SubSection -> Chapter -> Subtopics) */}
      <section className="space-y-3">
        {filteredSubjects.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161b24] p-8 text-center space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              No exact catalog tree items matched your filter. You can still study this topic immediately in the interactive Study Workspace or clear filters.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {searchQuery.trim().length >= 2 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      openTopicModal(
                        buildCustomStudyMicroTopic(searchQuery, semanticResolution ?? undefined),
                        null,
                        'reader'
                      )
                    }
                    className="rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    Open Study Sheet for &ldquo;{searchQuery.trim()}&rdquo;
                  </button>
                  <button
                    type="button"
                    disabled={instantTestBusy}
                    onClick={() =>
                      void handleLaunchMissingTopicTest(
                        searchQuery.trim(),
                        semanticResolution?.suggestions[0]?.topic.examSubjectKey
                      )
                    }
                    className="rounded-lg bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                  >
                    {instantTestBusy ? 'Generating Test...' : `Generate Test for "${searchQuery.trim()}"`}
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSubjectFilter('all');
                  setActiveFilter('all');
                }}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Reset Search &amp; Filters
              </button>
            </div>
          </div>
        ) : (
          filteredSubjects.map((subj) => {
            const subjStats = progressSummary.bySubject[subj.subjectId];
            const hasActiveFilter = activeFilter !== 'all' || subjectFilter !== 'all' || Boolean(searchQuery.trim());
            const isSubjOpen = hasActiveFilter || Boolean(expandedSubjects[subj.subjectId]);

            return (
              <div
                key={subj.subjectId}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161b24] overflow-hidden"
              >
                {/* Level 1: Subject Header */}
                <button
                  type="button"
                  aria-expanded={isSubjOpen}
                  onClick={() =>
                    setExpandedSubjects((prev) => ({
                      ...prev,
                      [subj.subjectId]: !isSubjOpen,
                    }))
                  }
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {isSubjOpen ? (
                      <ChevronDown className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                          {subj.titleEn}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {subj.titleHi}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {subj.subSections.length} subsections · {subjStats?.completedCount ?? 0} / {subjStats?.totalActiveTopics ?? 0} completed · {subjStats?.masteredCount ?? 0} mastered
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="hidden sm:block w-24 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-blue-700"
                        style={{ width: `${subjStats?.completionPercent ?? 0}%` }}
                      />
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                      {subjStats?.completionPercent ?? 0}%
                    </span>
                  </div>
                </button>

                {/* Level 2: SubSections */}
                {isSubjOpen && (
                  <div className="border-t border-slate-200 dark:border-slate-800 divide-y divide-slate-200/80 dark:divide-slate-800">
                    {subj.subSections.map((sub) => {
                      const subStats = progressSummary.bySubSection[sub.subSectionId];
                      const isSubOpen =
                        hasActiveFilter ||
                        Boolean(expandedSubSections[sub.subSectionId]);

                      return (
                        <div key={sub.subSectionId} className="bg-slate-50/40 dark:bg-[#121720]">
                          <button
                            type="button"
                            aria-expanded={isSubOpen}
                            onClick={() =>
                              setExpandedSubSections((prev) => ({
                                ...prev,
                                [sub.subSectionId]: !isSubOpen,
                              }))
                            }
                            className="w-full flex items-center justify-between gap-3 px-6 py-3 text-left hover:bg-slate-100/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {isSubOpen ? (
                                <ChevronDown className="h-3.5 w-3.5 text-slate-500 shrink-0" aria-hidden="true" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5 text-slate-500 shrink-0" aria-hidden="true" />
                              )}
                              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
                                {sub.titleEn}
                              </span>
                              <span className="text-xs text-slate-500 dark:text-slate-400 truncate hidden sm:inline">
                                · {sub.titleHi}
                              </span>
                            </div>
                            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                              {subStats?.completedCount ?? 0}/{subStats?.totalActiveTopics ?? sub.microTopics.length}
                            </span>
                          </button>

                          {/* Level 3: Expandable Micro-Topic Cards + Level 4 Subtopics */}
                          {isSubOpen && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 px-5 sm:px-7 pb-4 pt-1">
                              {sub.microTopics.map((topic) => {
                                const rec = progressByTopic[topic.microTopicId];
                                const badge = computeMicroTopicBadge(rec);
                                const badgeMeta = BADGE_LABEL[badge];
                                const parentKey = {
                                  subjectId: topic.subjectId,
                                  subSectionId: topic.subSectionId,
                                  microTopicId: topic.microTopicId,
                                };
                                const topicQuestions = mergedQuestions.filter((q) =>
                                  matchesExactMicroTopic(q, parentKey)
                                );
                                const qCount = topicQuestions.length;
                                const nCount = noteCountByTopic[topic.microTopicId] ?? 0;
                                const subTopics = extractMicroTopicSubTopics(topic);
                                const trimmedSearch = searchQuery.trim().toLowerCase();
                                const hasSubTopicSearchMatch =
                                  trimmedSearch.length >= 2 &&
                                  subTopics.some(
                                    (st) =>
                                      st.titleEn.toLowerCase().includes(trimmedSearch) ||
                                      (st.titleHi || '').toLowerCase().includes(trimmedSearch) ||
                                      st.keywords.some((k) => k.includes(trimmedSearch))
                                  );
                                const isTopicOpen =
                                  expandedMicroTopics[topic.microTopicId] !== undefined
                                    ? Boolean(expandedMicroTopics[topic.microTopicId])
                                    : hasSubTopicSearchMatch;

                                const flatTopic: FlattenedMicroTopic = {
                                  ...topic,
                                  subjectTitleEn: subj.titleEn,
                                  subjectTitleHi: subj.titleHi,
                                  subSectionTitleEn: sub.titleEn,
                                  subSectionTitleHi: sub.titleHi,
                                  isGeneralAwarenessGroup: subj.isGeneralAwarenessGroup,
                                };

                                return (
                                  <div
                                    key={topic.microTopicId}
                                    data-testid={`micro-topic-card-${topic.microTopicId}`}
                                    className={`rounded-xl border transition-colors overflow-hidden bg-white dark:bg-[#171d28] ${
                                      isTopicOpen
                                        ? 'md:col-span-2 border-blue-500/70 dark:border-blue-500/60'
                                        : 'border-slate-200 dark:border-slate-700/80 hover:border-blue-600 dark:hover:border-blue-500'
                                    }`}
                                  >
                                    {/* Clickable Chapter Header -> Expands/Collapses Subtopics */}
                                    <button
                                      type="button"
                                      aria-expanded={isTopicOpen}
                                      onClick={() =>
                                        setExpandedMicroTopics((prev) => ({
                                          ...prev,
                                          [topic.microTopicId]: !isTopicOpen,
                                        }))
                                      }
                                      className="w-full text-left p-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors cursor-pointer"
                                    >
                                      <div className="flex items-start justify-between gap-2.5">
                                        <div className="flex items-start gap-2.5 min-w-0">
                                          {isTopicOpen ? (
                                            <ChevronDown
                                              className="mt-0.5 h-4 w-4 text-blue-700 dark:text-blue-400 shrink-0"
                                              aria-hidden="true"
                                            />
                                          ) : (
                                            <ChevronRight
                                              className="mt-0.5 h-4 w-4 text-slate-400 shrink-0"
                                              aria-hidden="true"
                                            />
                                          )}
                                          <div className="min-w-0">
                                            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                              {topic.titleEn}
                                            </div>
                                            <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                              {topic.titleHi}
                                            </div>
                                          </div>
                                        </div>
                                        <span className={`text-xs font-semibold whitespace-nowrap shrink-0 ${badgeMeta.cls}`}>
                                          {badgeMeta.text}
                                        </span>
                                      </div>

                                      <div className="mt-3 pl-6 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                                        <span className="font-medium text-blue-700 dark:text-blue-400">
                                          {subTopics.length} subtopics
                                        </span>
                                        <span aria-hidden="true">·</span>
                                        <span>{qCount} exact Qs</span>
                                        <span aria-hidden="true">·</span>
                                        <span>{rec?.testsAttempted ?? 0} tests</span>
                                        <span aria-hidden="true">·</span>
                                        <span>Best: {rec?.bestAccuracy ? `${rec.bestAccuracy}%` : '—'}</span>
                                        {nCount > 0 && (
                                          <>
                                            <span aria-hidden="true">·</span>
                                            <span className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 font-medium">
                                              <FileText className="h-3 w-3" aria-hidden="true" />
                                              {nCount} notes
                                            </span>
                                          </>
                                        )}
                                        {rec?.markedAsRead && (
                                          <>
                                            <span aria-hidden="true">·</span>
                                            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                              Read
                                            </span>
                                          </>
                                        )}
                                      </div>
                                    </button>

                                    {/* Expanded Drawer: Full Chapter Actions + Individual Subtopics */}
                                    {isTopicOpen && (
                                      <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#11151d]">
                                        {/* Full Chapter Action Bar */}
                                        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-slate-200/80 dark:border-slate-800">
                                          <div className="min-w-0">
                                            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                                              Complete Chapter · {topic.titleEn}
                                            </div>
                                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                              Study or take a full test covering all {subTopics.length} subtopics together
                                            </div>
                                          </div>
                                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                                            <button
                                              type="button"
                                              aria-label={`Study full chapter: ${topic.titleEn}`}
                                              onClick={() => openTopicModal(flatTopic, null, 'reader')}
                                              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 px-3 py-1.5 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                            >
                                              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                                              <span>Study Full Chapter</span>
                                            </button>
                                            <button
                                              type="button"
                                              aria-label={`Test full chapter: ${topic.titleEn}`}
                                              onClick={() => openTopicModal(flatTopic, null, 'test_setup')}
                                              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                            >
                                              <Play className="h-3.5 w-3.5" aria-hidden="true" />
                                              <span>Full Chapter Test</span>
                                            </button>
                                            <button
                                              type="button"
                                              aria-label={`Overview and progress: ${topic.titleEn}`}
                                              onClick={() => openTopicModal(flatTopic, null, 'actions')}
                                              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161b24] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                            >
                                              Overview
                                            </button>
                                          </div>
                                        </div>

                                        {/* Level 4: Individual Subtopics List */}
                                        <div className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
                                          {subTopics.map((st, stIdx) => {
                                            const stQCount = topicQuestions.filter((q) =>
                                              matchesSubTopicQuestion(q, parentKey, st)
                                            ).length;
                                            const isSearchHit =
                                              trimmedSearch.length >= 2 &&
                                              (st.titleEn.toLowerCase().includes(trimmedSearch) ||
                                                (st.titleHi || '').toLowerCase().includes(trimmedSearch));

                                            return (
                                              <div
                                                key={st.subTopicId}
                                                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 sm:px-5 py-2.5 transition-colors ${
                                                  isSearchHit
                                                    ? 'bg-blue-50/80 dark:bg-blue-950/30'
                                                    : 'hover:bg-white/80 dark:hover:bg-[#171d28]/70'
                                                }`}
                                              >
                                                <div className="flex items-start gap-2.5 min-w-0">
                                                  <span className="font-mono text-[11px] font-semibold text-slate-400 dark:text-slate-500 tabular-nums pt-0.5 shrink-0">
                                                    {String(stIdx + 1).padStart(2, '0')}.
                                                  </span>
                                                  <div className="min-w-0">
                                                    <div className="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200">
                                                      {st.titleEn}
                                                    </div>
                                                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                                      {st.titleHi && <span>{st.titleHi}</span>}
                                                      {st.titleHi && <span aria-hidden="true">·</span>}
                                                      <span>
                                                        {stQCount > 0
                                                          ? `${stQCount} matched Qs`
                                                          : 'AI Study & Practice Ready'}
                                                      </span>
                                                    </div>
                                                  </div>
                                                </div>

                                                <div className="flex items-center gap-2 pl-6 sm:pl-0 shrink-0">
                                                  <button
                                                    type="button"
                                                    aria-label={`Study subtopic: ${st.titleEn}`}
                                                    onClick={() => openTopicModal(flatTopic, st, 'reader')}
                                                    className="inline-flex items-center gap-1 rounded-lg border border-blue-200 dark:border-blue-800/80 bg-white dark:bg-[#161b24] px-2.5 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                                  >
                                                    <BookOpen className="h-3 w-3" aria-hidden="true" />
                                                    <span>Study</span>
                                                  </button>
                                                  <button
                                                    type="button"
                                                    aria-label={`Test subtopic: ${st.titleEn}`}
                                                    onClick={() => openTopicModal(flatTopic, st, 'test_setup')}
                                                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 dark:border-emerald-800/80 bg-white dark:bg-[#161b24] px-2.5 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                                  >
                                                    <Play className="h-3 w-3" aria-hidden="true" />
                                                    <span>Test</span>
                                                  </button>
                                                </div>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>

      {/* Provenance Note */}
      <footer className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#11151d] px-4 py-3 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5">
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {catalog.provenance.source} ({catalog.provenance.version} · {catalog.provenance.reviewStatus})
          </span>
        </span>
        <span>{catalog.provenance.disclaimer}</span>
      </footer>

      {modalLaunch && (
        <TopicActionModal
          key={`${modalLaunch.topic.microTopicId}__${modalLaunch.subTopic?.subTopicId || 'full'}__${modalLaunch.initialMode}`}
          topic={modalLaunch.topic}
          initialSubTopic={modalLaunch.subTopic}
          initialMode={modalLaunch.initialMode}
          student={student}
          progress={progressByTopic[modalLaunch.topic.microTopicId]}
          notes={notes}
          allQuestions={mergedQuestions}
          scoringConfig={scoringConfig}
          revisionItems={revisionItems}
          onToggleRead={handleToggleRead}
          onStartTopicTest={onStartTopicTest}
          onQuestionsAdded={onQuestionsUpdated}
          onClose={() => setModalLaunch(null)}
        />
      )}
    </div>
  );
};
