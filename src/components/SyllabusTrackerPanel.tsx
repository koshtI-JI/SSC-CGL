import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CloudCheck,
  CloudOff,
  FileText,
  RefreshCw,
  Search,
} from 'lucide-react';
import type { MockTestDoc, QuestionDoc, RevisionItemDoc, ScoringConfig, StudentProfile } from '../types/exam';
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
  scoringConfig,
  revisionItems = [],
  initialTopicId,
  onClearInitialTopic,
  onStartTopicTest,
  onQuestionsUpdated,
}) => {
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
  const [selectedTopic, setSelectedTopic] = useState<FlattenedMicroTopic | null>(null);
  const [loading, setLoading] = useState(true);
  const [showPatternGuide, setShowPatternGuide] = useState(false);

  const patternConfig2026 = useMemo(() => getExamPatternConfig('2026'), []);
  const activePyqReport = useMemo(() => analyzePyqDataset(questions), [questions]);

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
      setSelectedTopic(found);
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
    for (const q of questions) {
      if (!q.subjectId || !q.subSectionId || !q.microTopicId) continue;
      if (q.verificationStatus === 'rejected') continue;
      map[q.microTopicId] = (map[q.microTopicId] ?? 0) + 1;
    }
    return map;
  }, [questions]);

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
              Three-level bilingual SSC CGL roadmap. Select any micro-topic to study notes, mark read, or launch a strict exact-chapter test.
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
            <div className="text-xs text-slate-500 dark:text-slate-400">Mastered (&ge;80%)</div>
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
            <button
              type="button"
              onClick={() => setSelectedTopic(buildCustomStudyMicroTopic(searchQuery, semanticResolution))}
              className="rounded-lg bg-blue-700 hover:bg-blue-800 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer shrink-0"
            >
              Study &ldquo;{semanticResolution.rawQuery}&rdquo; Now
            </button>
          </div>
          {semanticResolution.suggestions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400 mr-1">
                Closest chapters:
              </span>
              {semanticResolution.suggestions.map((m) => (
                <button
                  key={m.topic.microTopicId}
                  type="button"
                  onClick={() => setSelectedTopic(m.topic)}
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

      {/* 3-Level Hierarchical Accordion */}
      <section className="space-y-3">
        {filteredSubjects.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161b24] p-8 text-center space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              No exact catalog tree items matched your filter. You can still study this topic immediately in the interactive Study Workspace or clear filters.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {searchQuery.trim().length >= 2 && (
                <button
                  type="button"
                  onClick={() =>
                    setSelectedTopic(
                      buildCustomStudyMicroTopic(searchQuery, semanticResolution ?? undefined)
                    )
                  }
                  className="rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  Open Study Sheet for &ldquo;{searchQuery.trim()}&rdquo;
                </button>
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
            const isSubjOpen = Boolean(searchQuery.trim()) || Boolean(expandedSubjects[subj.subjectId]);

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
                        Boolean(searchQuery.trim()) ||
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

                          {/* Level 3: Micro-Topic Cards */}
                          {isSubOpen && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 px-5 sm:px-7 pb-4 pt-1">
                              {sub.microTopics.map((topic) => {
                                const rec = progressByTopic[topic.microTopicId];
                                const badge = computeMicroTopicBadge(rec);
                                const badgeMeta = BADGE_LABEL[badge];
                                const qCount = questions.filter((q) =>
                                  matchesExactMicroTopic(q, {
                                    subjectId: topic.subjectId,
                                    subSectionId: topic.subSectionId,
                                    microTopicId: topic.microTopicId,
                                  })
                                ).length;
                                const nCount = noteCountByTopic[topic.microTopicId] ?? 0;

                                const flatTopic: FlattenedMicroTopic = {
                                  ...topic,
                                  subjectTitleEn: subj.titleEn,
                                  subjectTitleHi: subj.titleHi,
                                  subSectionTitleEn: sub.titleEn,
                                  subSectionTitleHi: sub.titleHi,
                                  isGeneralAwarenessGroup: subj.isGeneralAwarenessGroup,
                                };

                                return (
                                  <button
                                    key={topic.microTopicId}
                                    type="button"
                                    onClick={() => setSelectedTopic(flatTopic)}
                                    className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#171d28] p-4 hover:border-blue-600 dark:hover:border-blue-500 transition-colors cursor-pointer"
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="min-w-0">
                                        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                          {topic.titleEn}
                                        </div>
                                        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                          {topic.titleHi}
                                        </div>
                                      </div>
                                      <span className={`text-xs font-semibold whitespace-nowrap shrink-0 ${badgeMeta.cls}`}>
                                        {badgeMeta.text}
                                      </span>
                                    </div>

                                    <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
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

      {selectedTopic && (
        <TopicActionModal
          topic={selectedTopic}
          student={student}
          progress={progressByTopic[selectedTopic.microTopicId]}
          notes={notes}
          allQuestions={questions}
          scoringConfig={scoringConfig}
          revisionItems={revisionItems}
          onToggleRead={handleToggleRead}
          onStartTopicTest={onStartTopicTest}
          onQuestionsAdded={onQuestionsUpdated}
          onClose={() => setSelectedTopic(null)}
        />
      )}
    </div>
  );
};
