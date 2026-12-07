import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  Play,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  aiGenerateTopicQuickRevision,
  type TopicQuickRevisionSummary,
} from '../lib/aiClient';
import { createMockTest, saveDynamicQuestionsBatch } from '../lib/firestoreService';
import { getHybridQuestions } from '../lib/questionService';
import type { MockTestDoc, QuestionDoc, RevisionItemDoc, ScoringConfig, StudentProfile } from '../types/exam';
import {
  computeMicroTopicBadge,
  selectExactMicroTopicQuestions,
  type MicroTopicProgressRecord,
} from '../utils/microTopicFilter';
import { isSafeExternalPdfUrl, parseSafeMarkdownBlocks } from '../utils/safeMarkdown';
import type { FlattenedMicroTopic, SyllabusNoteDoc } from '../utils/syllabusTaxonomy';
import {
  extractMicroTopicSubTopics,
  selectSubTopicQuestions,
  type SyllabusSubTopic,
} from '../utils/syllabusSubTopics';

interface TopicActionModalProps {
  topic: FlattenedMicroTopic;
  initialSubTopic?: SyllabusSubTopic | null;
  student: StudentProfile;
  progress: MicroTopicProgressRecord | undefined;
  notes: SyllabusNoteDoc[];
  allQuestions: QuestionDoc[];
  scoringConfig: ScoringConfig;
  revisionItems?: RevisionItemDoc[];
  initialMode?: 'actions' | 'reader' | 'test_setup';
  onToggleRead: (topic: FlattenedMicroTopic, nextRead: boolean) => Promise<void>;
  onStartTopicTest: (test: MockTestDoc, exactQuestions: QuestionDoc[]) => void;
  onQuestionsAdded?: () => void;
  onClose: () => void;
}

const BADGE_META = {
  not_started: { label: 'Not Started', tone: 'text-slate-600 dark:text-slate-400' },
  in_progress: { label: 'In Progress', tone: 'text-amber-700 dark:text-amber-400' },
  read: { label: 'Read', tone: 'text-blue-700 dark:text-blue-400' },
  practiced: { label: 'Practiced', tone: 'text-indigo-700 dark:text-indigo-400' },
  mastered: { label: 'Mastered', tone: 'text-emerald-700 dark:text-emerald-400' },
} as const;

export const TopicActionModal: React.FC<TopicActionModalProps> = ({
  topic,
  initialSubTopic = null,
  student,
  progress,
  notes,
  allQuestions,
  scoringConfig,
  revisionItems = [],
  initialMode,
  onToggleRead,
  onStartTopicTest,
  onQuestionsAdded,
  onClose,
}) => {
  const isCustomTopic = topic.microTopicId.startsWith('custom__');
  const [viewMode, setViewMode] = useState<'actions' | 'reader' | 'test_setup'>(
    initialMode ?? (isCustomTopic ? 'reader' : 'actions')
  );
  const [activeSubTopic, setActiveSubTopic] = useState<SyllabusSubTopic | null>(initialSubTopic);
  const [selectedNoteIdx, setSelectedNoteIdx] = useState(0);
  const [readBusy, setReadBusy] = useState(false);

  // AI Quick Revision state
  const [aiRevision, setAiRevision] = useState<TopicQuickRevisionSummary | null>(null);
  const [aiRevisionLoading, setAiRevisionLoading] = useState(false);
  const [revealedMiniCheck, setRevealedMiniCheck] = useState<Record<number, boolean>>({});
  const [revealedVaultIds, setRevealedVaultIds] = useState<Record<string, boolean>>({});

  // Strict Micro-Topic / Subtopic Test setup state
  const [requestedCount, setRequestedCount] = useState<number>(10);
  const [includeAiPractice, setIncludeAiPractice] = useState<boolean>(true);
  const [genBusy, setGenBusy] = useState(false);
  const [launchBusy, setLaunchBusy] = useState(false);
  const [localGeneratedQs, setLocalGeneratedQs] = useState<QuestionDoc[]>([]);
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const subTopics = useMemo(() => extractMicroTopicSubTopics(topic), [topic]);

  const handleSelectScope = (nextSubTopic: SyllabusSubTopic | null, nextMode?: 'actions' | 'reader' | 'test_setup') => {
    setActiveSubTopic(nextSubTopic);
    setAiRevision(null);
    setRevealedMiniCheck({});
    setStatusMessage(null);
    if (nextMode) setViewMode(nextMode);
  };

  const activeNotes = useMemo(
    () => notes.filter((n) => !n.archived && n.microTopicId === topic.microTopicId),
    [notes, topic.microTopicId]
  );

  const combinedQuestions = useMemo(() => {
    const byId = new Map<string, QuestionDoc>();
    for (const q of allQuestions) byId.set(q.id, q);
    for (const q of localGeneratedQs) byId.set(q.id, q);
    return Array.from(byId.values());
  }, [allQuestions, localGeneratedQs]);

  const topicVaultMistakes = useMemo(() => {
    const titleLower = topic.titleEn.trim().toLowerCase();
    const aliasSet = new Set(topic.aliases.map((a) => a.trim().toLowerCase()));
    const qById = new Map(combinedQuestions.map((q) => [q.id, q]));

    return revisionItems
      .filter((item) => !item.mastered)
      .map((item) => ({ item, question: qById.get(item.questionId) }))
      .filter((pair): pair is { item: RevisionItemDoc; question: QuestionDoc } => {
        if (!pair.question) return false;
        const q = pair.question;
        if (q.microTopicId && q.microTopicId === topic.microTopicId) return true;
        const qTopic = String(q.topic || '').trim().toLowerCase();
        if (qTopic && (qTopic === titleLower || aliasSet.has(qTopic))) return true;
        if (q.subject === topic.examSubjectKey && titleLower.length >= 4 && qTopic.includes(titleLower)) {
          return true;
        }
        return false;
      });
  }, [revisionItems, combinedQuestions, topic.microTopicId, topic.titleEn, topic.aliases, topic.examSubjectKey]);

  const fullChapterPool = useMemo(
    () =>
      selectExactMicroTopicQuestions(
        combinedQuestions,
        {
          subjectId: topic.subjectId,
          subSectionId: topic.subSectionId,
          microTopicId: topic.microTopicId,
        },
        requestedCount,
        { includeAiUnverified: includeAiPractice }
      ),
    [combinedQuestions, topic.subjectId, topic.subSectionId, topic.microTopicId, requestedCount, includeAiPractice]
  );

  const exactPool = useMemo(() => {
    if (!activeSubTopic) return fullChapterPool;
    return selectSubTopicQuestions(
      combinedQuestions,
      {
        subjectId: topic.subjectId,
        subSectionId: topic.subSectionId,
        microTopicId: topic.microTopicId,
      },
      activeSubTopic,
      requestedCount,
      { includeAiUnverified: includeAiPractice }
    );
  }, [
    activeSubTopic,
    fullChapterPool,
    combinedQuestions,
    topic.subjectId,
    topic.subSectionId,
    topic.microTopicId,
    requestedCount,
    includeAiPractice,
  ]);

  const activeScopeTitleEn = activeSubTopic ? activeSubTopic.titleEn : topic.titleEn;
  const activeScopeTitleHi = activeSubTopic ? activeSubTopic.titleHi || topic.titleHi : topic.titleHi;

  const badgeKey = computeMicroTopicBadge(progress);
  const badgeInfo = BADGE_META[badgeKey];
  const isRead = Boolean(progress?.markedAsRead);

  const currentNote = activeNotes[selectedNoteIdx] ?? activeNotes[0] ?? null;
  const parsedMarkdownBlocks = useMemo(() => {
    if (!currentNote) return [];
    if (currentNote.contentType === 'markdown' || currentNote.contentType === 'text') {
      return parseSafeMarkdownBlocks(currentNote.content);
    }
    return [];
  }, [currentNote]);

  const safePdfUrl = useMemo(() => {
    if (!currentNote?.pdfUrl) return null;
    const check = isSafeExternalPdfUrl(currentNote.pdfUrl);
    return check.ok ? check.normalizedUrl ?? null : null;
  }, [currentNote]);

  const handleReadCheckboxChange = async (checked: boolean) => {
    if (readBusy) return;
    setReadBusy(true);
    try {
      await onToggleRead(topic, checked);
    } finally {
      setReadBusy(false);
    }
  };

  const handleLoadAiQuickRevision = async () => {
    if (aiRevisionLoading) return;
    setAiRevisionLoading(true);
    try {
      const summary = await aiGenerateTopicQuickRevision({
        microTopicId: topic.microTopicId,
        titleEn: topic.titleEn,
        titleHi: topic.titleHi,
        subjectTitleEn: topic.subjectTitleEn,
        subSectionTitleEn: topic.subSectionTitleEn,
        descriptionEn: topic.descriptionEn,
        descriptionHi: topic.descriptionHi,
        subTopicId: activeSubTopic?.subTopicId,
        subTopicTitle: activeSubTopic?.titleEn,
      });
      setAiRevision(summary);
    } finally {
      setAiRevisionLoading(false);
    }
  };

  useEffect(() => {
    if (viewMode === 'reader' && activeNotes.length === 0 && !aiRevision && !aiRevisionLoading) {
      void handleLoadAiQuickRevision();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode, activeSubTopic?.subTopicId, topic.microTopicId]);

  const handleGenerateShortfallPractice = async () => {
    if (genBusy || exactPool.shortfallCount <= 0) return;
    setGenBusy(true);
    setStatusMessage(null);
    try {
      const activeTier = student.selectedTier === 'tier2' ? 'tier2' : 'tier1';
      const existingIds = new Set(exactPool.exactQuestions.map((q) => q.id));
      const res = await getHybridQuestions({
        tier: activeTier,
        subject: topic.examSubjectKey,
        topic: topic.titleEn,
        microTopicId: topic.microTopicId,
        subTopicId: activeSubTopic?.subTopicId,
        subTopicTitle: activeSubTopic?.titleEn,
        count: Math.min(exactPool.shortfallCount, 15),
        allowAi: true,
        firestoreQuestions: combinedQuestions,
        excludeIds: existingIds,
        onSaveDynamicQuestions: (inputs) => saveDynamicQuestionsBatch(inputs, student.uid),
      });

      const freshDocs = res.questions.filter((q) => !existingIds.has(q.id));
      if (freshDocs.length === 0) {
        setStatusMessage({
          type: 'err',
          text:
            res.fallbackMessage ||
            `Is topic ke questions abhi generate nahi ho sakte, abhi sirf ${exactPool.availableCount} questions available hain.`,
        });
        return;
      }

      setLocalGeneratedQs((prev) => [...prev, ...freshDocs]);
      setIncludeAiPractice(true);
      onQuestionsAdded?.();
      setStatusMessage({
        type: 'ok',
        text: res.fallbackMessage
          ? `${freshDocs.length} questions added to bank. ${res.fallbackMessage}`
          : activeSubTopic
            ? `Loaded & saved ${freshDocs.length} practice MCQs focused on "${activeSubTopic.titleEn}" inside ${topic.titleEn}.`
            : `Loaded & saved ${freshDocs.length} practice MCQs tagged to ${topic.titleEn}.`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to generate AI practice questions.',
      });
    } finally {
      setGenBusy(false);
    }
  };

  const handleLaunchExactTest = async () => {
    if (launchBusy || exactPool.exactQuestions.length === 0) return;
    setLaunchBusy(true);
    setStatusMessage(null);
    try {
      const qs = exactPool.exactQuestions;
      const durationMinutes = Math.max(5, Math.ceil(qs.length * 1.0));
      const testTitle = activeSubTopic
        ? `Subtopic Test: ${activeSubTopic.titleEn} · ${topic.titleEn} (${qs.length} Qs)`
        : `Topic Test: ${topic.titleEn} (${qs.length} Qs)`;
      const testId = await createMockTest({
        title: testTitle,
        subjectScope: topic.examSubjectKey,
        durationMinutes,
        positiveMarks: scoringConfig.pointsPerCorrect,
        negativeMarks: scoringConfig.negativeMarks,
        questionIds: qs.map((q) => q.id),
        published: true,
        createdBy: student.uid,
        assessmentType: 'smart_topic',
        topicTag: topic.microTopicId,
      });

      const doc: MockTestDoc = {
        id: testId,
        title: testTitle,
        subjectScope: topic.examSubjectKey,
        durationMinutes,
        positiveMarks: scoringConfig.pointsPerCorrect,
        negativeMarks: scoringConfig.negativeMarks,
        questionIds: qs.map((q) => q.id),
        questionCount: qs.length,
        published: true,
        createdBy: student.uid,
        assessmentType: 'smart_topic',
        topicTag: topic.microTopicId,
      };
      onStartTopicTest(doc, qs);
      onClose();
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not launch topic test.',
      });
    } finally {
      setLaunchBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="topic-action-modal-title"
    >
      <div className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#161b24] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{topic.subjectTitleEn}</span>
              <span aria-hidden="true">/</span>
              <span>{topic.subSectionTitleEn}</span>
              {activeSubTopic && (
                <>
                  <span aria-hidden="true">/</span>
                  <button
                    type="button"
                    onClick={() => handleSelectScope(null)}
                    className="font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    {topic.titleEn}
                  </button>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className={`font-semibold ${badgeInfo.tone}`}>{badgeInfo.label}</span>
            </div>
            <h2
              id="topic-action-modal-title"
              className="mt-1 font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100"
            >
              {activeScopeTitleEn}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {activeSubTopic
                ? `Subtopic Focus inside ${topic.titleEn}${activeSubTopic.titleHi ? ` · ${activeSubTopic.titleHi}` : ''}`
                : activeScopeTitleHi}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close topic dialog"
            className="rounded-lg p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Mode Switcher Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#11151d] px-5 py-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewMode('actions')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'actions'
                  ? 'bg-slate-900 dark:bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              Topic Overview
            </button>
            <button
              type="button"
              onClick={() => setViewMode('reader')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'reader'
                  ? 'bg-slate-900 dark:bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              {activeSubTopic ? 'Study Subtopic' : 'Study Full Chapter'}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('test_setup')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'test_setup'
                  ? 'bg-slate-900 dark:bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              {activeSubTopic ? 'Subtopic Test' : 'Full Chapter Test'}
            </button>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>{activeNotes.length} notes</span>
            <span aria-hidden="true">·</span>
            <span>{exactPool.availableCount} exact Qs</span>
          </div>
        </div>

        {/* Scope Selector Strip: Switch between Full Chapter and Any Subtopic anytime */}
        {!isCustomTopic && subTopics.length > 0 && (
          <div
            className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141922] px-5 py-2.5 flex items-center gap-2 overflow-x-auto"
            aria-label="Study and test scope selector"
          >
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
              Scope:
            </span>
            <button
              type="button"
              onClick={() => handleSelectScope(null)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeSubTopic === null
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              Full Chapter ({subTopics.length})
            </button>
            {subTopics.map((st, idx) => {
              const selected = activeSubTopic?.subTopicId === st.subTopicId;
              return (
                <button
                  key={st.subTopicId}
                  type="button"
                  onClick={() => handleSelectScope(st)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selected
                      ? 'bg-blue-700 text-white font-semibold'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {String(idx + 1).padStart(2, '0')}. {st.titleEn}
                </button>
              );
            })}
          </div>
        )}

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {viewMode === 'actions' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setViewMode('reader')}
                  className="text-left rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1a202c] p-5 hover:border-blue-500 dark:hover:border-blue-500 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-2.5 text-blue-700 dark:text-blue-400">
                    <BookOpen className="h-5 w-5" aria-hidden="true" />
                    <span className="font-display text-base font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-700 dark:group-hover:text-blue-400">
                      {activeSubTopic ? 'Study This Subtopic' : 'Study Full Chapter (Padhna Hai)'}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeSubTopic
                      ? `Generate focused bilingual study notes, formulas, traps, and recall checks strictly for "${activeSubTopic.titleEn}".`
                      : 'Open bilingual Markdown or PDF chapter notes, generate an AI Quick Revision Summary covering all subtopics, and mark this chapter as read.'}
                  </p>
                  <div className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {activeNotes.length > 0
                      ? `${activeNotes.length} admin chapter note(s) available`
                      : 'AI Quick Revision ready immediately'}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setViewMode('test_setup')}
                  className="text-left rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1a202c] p-5 hover:border-emerald-600 dark:hover:border-emerald-500 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-2.5 text-emerald-700 dark:text-emerald-400">
                    <Play className="h-5 w-5" aria-hidden="true" />
                    <span className="font-display text-base font-bold text-slate-900 dark:text-slate-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400">
                      {activeSubTopic ? 'Take Subtopic Test' : 'Take Full Chapter Test (Test Dena Hai)'}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeSubTopic
                      ? `Launch a focused test strictly on "${activeSubTopic.titleEn}" or generate targeted AI MCQs for this subtopic.`
                      : 'Launch an exact micro-topic mock test covering the complete chapter. Parent-subject and sibling chapters are never mixed in.'}
                  </p>
                  <div className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                    {exactPool.availableCount} exact question(s) ready
                  </div>
                </button>
              </div>

              {/* Subtopics Breakdown inside Overview */}
              {!isCustomTopic && subTopics.length > 0 && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#11151d] overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        Subtopics Inside {topic.titleEn} ({subTopics.length})
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Study or test any individual subtopic below, or stay on Full Chapter above
                      </div>
                    </div>
                    {activeSubTopic && (
                      <button
                        type="button"
                        onClick={() => handleSelectScope(null)}
                        className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        Switch to Full Chapter
                      </button>
                    )}
                  </div>
                  <div className="divide-y divide-slate-200/70 dark:divide-slate-800">
                    {subTopics.map((st, idx) => (
                      <div
                        key={st.subTopicId}
                        className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
                      >
                        <div className="flex items-baseline gap-2 min-w-0">
                          <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {st.titleEn}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleSelectScope(st, 'reader')}
                            className="rounded-md border border-blue-200 dark:border-blue-800 bg-white dark:bg-[#161b24] px-2.5 py-1 text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 whitespace-nowrap cursor-pointer"
                          >
                            Study
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSelectScope(st, 'test_setup')}
                            className="rounded-md border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-[#161b24] px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 whitespace-nowrap cursor-pointer"
                          >
                            Test
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Explicit Mark as Read control */}
              <label className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#11151d] p-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRead}
                  disabled={readBusy}
                  onChange={(e) => void handleReadCheckboxChange(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-blue-700"
                />
                <div className="min-w-0 flex-1">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Mark as Read / Padh Liya
                  </span>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {isRead && progress?.lastReadAtMs
                      ? `Marked read on ${new Date(progress.lastReadAtMs).toLocaleString()}. Reading marks progress as Read — earn Mastery by scoring 60%+ correct on an exact topic test.`
                      : 'Check once you finish revising this chapter. Opening the reader alone will never silently mark it as read.'}
                  </p>
                </div>
              </label>

              {/* Progress Snapshot */}
              <div className="grid grid-cols-3 gap-3 border-t border-slate-200 dark:border-slate-800 pt-4 text-xs">
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Tests Attempted</div>
                  <div className="mt-1 font-mono text-base font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {progress?.testsAttempted ?? 0}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Best Accuracy</div>
                  <div className="mt-1 font-mono text-base font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {progress?.bestAccuracy ? `${progress.bestAccuracy}%` : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Last Studied</div>
                  <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {progress?.lastReadAtMs || progress?.lastPracticedAtMs
                      ? new Date(
                          Math.max(progress.lastReadAtMs || 0, progress.lastPracticedAtMs || 0)
                        ).toLocaleDateString()
                      : 'Never'}
                  </div>
                </div>
              </div>
            </>
          )}

          {viewMode === 'reader' && (
            <div className="space-y-5">
              {/* Mark as Read bar inside Reader */}
              <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#11151d] px-4 py-3 cursor-pointer">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={isRead}
                    disabled={readBusy}
                    onChange={(e) => void handleReadCheckboxChange(e.target.checked)}
                    className="h-4 w-4 accent-blue-700"
                  />
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Mark as Read / Padh Liya
                  </span>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {readBusy
                    ? 'Saving...'
                    : isRead && progress?.lastReadAtMs
                      ? `Saved · ${new Date(progress.lastReadAtMs).toLocaleTimeString()}`
                      : 'Not marked read'}
                </span>
              </label>

              {activeSubTopic && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/20 px-4 py-3 text-xs">
                  <div className="text-blue-950 dark:text-blue-100">
                    <strong>Subtopic Focus:</strong> {activeSubTopic.titleEn} (inside {topic.titleEn})
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectScope(null, 'reader')}
                    className="font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Study Full Chapter Instead
                  </button>
                </div>
              )}

              {activeNotes.length > 0 && currentNote ? (
                <div className="space-y-4">
                  {activeNotes.length > 1 && (
                    <div className="flex flex-wrap gap-2">
                      {activeNotes.map((n, idx) => (
                        <button
                          key={n.noteId}
                          type="button"
                          onClick={() => setSelectedNoteIdx(idx)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                            idx === selectedNoteIdx
                              ? 'bg-blue-700 text-white'
                              : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {n.title} ({n.language.toUpperCase()} · v{n.version})
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                    <div>
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                        {currentNote.title}
                      </h3>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                          {currentNote.verificationStatus === 'admin_verified'
                            ? 'Admin-Verified Notes'
                            : 'Uploaded Chapter Notes'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Version {currentNote.version}</span>
                        <span aria-hidden="true">·</span>
                        <span>{currentNote.language.toUpperCase()}</span>
                      </div>
                    </div>
                  </div>

                  {currentNote.summary && (
                    <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 p-3.5 text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                      <strong className="font-semibold">Quick Chapter Summary: </strong>
                      {currentNote.summary}
                    </div>
                  )}

                  {currentNote.contentType === 'pdf_url' && safePdfUrl ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 p-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <FileText className="h-5 w-5 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                              Approved PDF Material
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {safePdfUrl}
                            </div>
                          </div>
                        </div>
                        <a
                          href={safePdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 shrink-0"
                        >
                          <span>Open PDF</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  ) : currentNote.contentType === 'pdf_data' && currentNote.content.startsWith('data:application/pdf') ? (
                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                      <object
                        data={currentNote.content}
                        type="application/pdf"
                        className="w-full h-[460px]"
                      >
                        <div className="p-6 text-center text-xs text-slate-600 dark:text-slate-300">
                          Inline PDF preview is not supported by this browser.
                          <a
                            href={currentNote.content}
                            download={`${topic.microTopicId}.pdf`}
                            className="ml-2 font-semibold text-blue-700 underline"
                          >
                            Download PDF Note
                          </a>
                        </div>
                      </object>
                    </div>
                  ) : (
                    <article className="space-y-3.5 text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                      {parsedMarkdownBlocks.map((block, idx) => {
                        if (block.type === 'heading') {
                          const cls =
                            block.level === 1
                              ? 'font-display text-lg font-bold text-slate-900 dark:text-slate-100 pt-2'
                              : block.level === 2
                                ? 'font-display text-base font-bold text-slate-900 dark:text-slate-100 pt-1'
                                : 'font-semibold text-sm text-slate-900 dark:text-slate-100';
                          return (
                            <div key={idx} className={cls}>
                              {block.text}
                            </div>
                          );
                        }
                        if (block.type === 'callout') {
                          return (
                            <div
                              key={idx}
                              className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 text-xs text-amber-950 dark:text-amber-100"
                            >
                              <strong className="font-semibold">{block.label}: </strong>
                              {block.text}
                            </div>
                          );
                        }
                        if (block.type === 'list') {
                          const ListTag = block.ordered ? 'ol' : 'ul';
                          return (
                            <ListTag
                              key={idx}
                              className={`space-y-1.5 pl-5 ${block.ordered ? 'list-decimal' : 'list-disc'}`}
                            >
                              {block.items.map((item, i) => (
                                <li key={i}>{item}</li>
                              ))}
                            </ListTag>
                          );
                        }
                        if (block.type === 'table') {
                          return (
                            <div key={idx} className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
                              <table className="w-full text-left text-xs">
                                <thead className="bg-slate-50 dark:bg-slate-800/70">
                                  <tr>
                                    {block.headers.map((h, hi) => (
                                      <th key={hi} className="px-3 py-2 font-semibold text-slate-700 dark:text-slate-200">
                                        {h}
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                  {block.rows.map((row, ri) => (
                                    <tr key={ri}>
                                      {row.map((cell, ci) => (
                                        <td key={ci} className="px-3 py-2 text-slate-700 dark:text-slate-300">
                                          {cell}
                                        </td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          );
                        }
                        return <p key={idx}>{block.text}</p>;
                      })}
                    </article>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#11151d] p-6 text-center space-y-3">
                  <BookOpen className="mx-auto h-7 w-7 text-slate-400" aria-hidden="true" />
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                    {activeSubTopic
                      ? `Study Notes for ${activeSubTopic.titleEn}`
                      : 'No Admin Chapter Notes Uploaded Yet'}
                  </h3>
                  <p className="mx-auto max-w-md text-xs text-slate-600 dark:text-slate-400">
                    Generate a structured bilingual revision sheet below strictly for{' '}
                    <strong>{activeScopeTitleEn}</strong>.
                  </p>
                  <button
                    type="button"
                    disabled={aiRevisionLoading}
                    onClick={() => void handleLoadAiQuickRevision()}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
                  >
                    {aiRevisionLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>
                      {activeSubTopic
                        ? `Generate Study Notes for "${activeSubTopic.titleEn}"`
                        : 'AI Quick Revision Summary & Key Facts'}
                    </span>
                  </button>
                </div>
              )}

              {/* Optional AI Quick Revision button even when notes exist */}
              {activeNotes.length > 0 && !aiRevision && (
                <div className="pt-2">
                  <button
                    type="button"
                    disabled={aiRevisionLoading}
                    onClick={() => void handleLoadAiQuickRevision()}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {aiRevisionLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                    )}
                    <span>
                      {activeSubTopic
                        ? `AI Quick Revision for "${activeSubTopic.titleEn}"`
                        : 'AI Quick Revision Summary & Key Facts'}
                    </span>
                  </button>
                </div>
              )}

              {/* Structured 9-Section AI / Deterministic Quick Revision Card */}
              {aiRevision && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#19202d] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                    <h4 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                      Quick Revision Summary — {aiRevision.titleEn}
                    </h4>
                    <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                      {aiRevision.source === 'ai_generated_unverified'
                        ? 'AI-Generated (Unverified)'
                        : 'Structured Study Guide (Offline Fallback)'}
                    </span>
                  </div>
                  <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 rounded-lg px-3 py-2">
                    {aiRevision.disclaimer}
                  </p>
                  <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    <div>
                      <strong className="text-slate-900 dark:text-slate-100">1. Quick Chapter Overview: </strong>
                      {aiRevision.overview}
                    </div>
                    {Array.isArray(aiRevision.importantFormulas) && aiRevision.importantFormulas.length > 0 && (
                      <div>
                        <strong className="text-slate-900 dark:text-slate-100">
                          2. Important Formulas / Rules / Key Provisions:
                        </strong>
                        <ul className="mt-1 list-disc pl-5 space-y-1">
                          {aiRevision.importantFormulas.map((x, i) => <li key={i}>{x}</li>)}
                        </ul>
                      </div>
                    )}
                    {Array.isArray(aiRevision.shortTricks) && aiRevision.shortTricks.length > 0 && (
                      <div>
                        <strong className="text-slate-900 dark:text-slate-100">
                          3. Exam Short Tricks &amp; Elimination Shortcuts:
                        </strong>
                        <ul className="mt-1 list-disc pl-5 space-y-1">
                          {aiRevision.shortTricks.map((x, i) => <li key={i}>{x}</li>)}
                        </ul>
                      </div>
                    )}
                    {Array.isArray(aiRevision.solvedExamples) && aiRevision.solvedExamples.length > 0 && (
                      <div>
                        <strong className="text-slate-900 dark:text-slate-100">4. Solved Example(s):</strong>
                        <div className="mt-1.5 space-y-2">
                          {aiRevision.solvedExamples.map((ex, i) => (
                            <div
                              key={i}
                              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#11151d] p-2.5 space-y-1"
                            >
                              <div className="font-semibold text-slate-900 dark:text-slate-100">{ex.problem}</div>
                              <div className="text-emerald-800 dark:text-emerald-300">{ex.solution}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    <div>
                      <strong className="text-slate-900 dark:text-slate-100">5. Important Dates &amp; Events:</strong>
                      <ul className="mt-1 list-disc pl-5 space-y-1">
                        {aiRevision.importantDatesAndEvents.map((x, i) => <li key={i}>{x}</li>)}
                      </ul>
                    </div>
                    <div>
                      <strong className="text-slate-900 dark:text-slate-100">6. Important Facts:</strong>
                      <ul className="mt-1 list-disc pl-5 space-y-1">
                        {aiRevision.importantFacts.map((x, i) => <li key={i}>{x}</li>)}
                      </ul>
                    </div>
                    <div>
                      <strong className="text-slate-900 dark:text-slate-100">7. Frequently Tested Concepts:</strong>
                      <ul className="mt-1 list-disc pl-5 space-y-1">
                        {aiRevision.frequentlyTestedConcepts.map((x, i) => <li key={i}>{x}</li>)}
                      </ul>
                    </div>
                    <div>
                      <strong className="text-slate-900 dark:text-slate-100">8. One-Line Revision Points:</strong>
                      <ul className="mt-1 list-disc pl-5 space-y-1">
                        {aiRevision.oneLineRevisionPoints.map((x, i) => <li key={i}>{x}</li>)}
                      </ul>
                    </div>
                    <div>
                      <strong className="text-slate-900 dark:text-slate-100">9. Important Terminology &amp; Possible SSC Areas:</strong>
                      <ul className="mt-1 list-disc pl-5 space-y-1">
                        {aiRevision.importantTerminology.map((x, i) => <li key={i}>{x}</li>)}
                        {aiRevision.possibleSscQuestionAreas.map((x, i) => <li key={`a_${i}`}>{x}</li>)}
                      </ul>
                    </div>
                    {Array.isArray(aiRevision.commonMistakes) && aiRevision.commonMistakes.length > 0 && (
                      <div className="rounded-lg border border-rose-200 dark:border-rose-900/50 bg-rose-50/60 dark:bg-rose-950/20 p-3">
                        <strong className="text-rose-900 dark:text-rose-200">
                          10. Common Mistakes &amp; Exam Traps to Avoid:
                        </strong>
                        <ul className="mt-1 list-disc pl-5 space-y-1 text-rose-900/90 dark:text-rose-200/90">
                          {aiRevision.commonMistakes.map((x, i) => <li key={i}>{x}</li>)}
                        </ul>
                      </div>
                    )}
                    {Array.isArray(aiRevision.practiceQuestions) && aiRevision.practiceQuestions.length > 0 && (
                      <div className="rounded-lg border border-blue-200 dark:border-blue-900/50 bg-blue-50/50 dark:bg-blue-950/20 p-3 space-y-2">
                        <strong className="text-blue-900 dark:text-blue-200">
                          11. Active-Recall Mini Check:
                        </strong>
                        {aiRevision.practiceQuestions.map((pq, idx) => (
                          <div key={idx} className="space-y-1 border-t border-blue-200/60 dark:border-blue-900/40 pt-2 first:border-t-0 first:pt-0">
                            <p className="font-medium text-slate-900 dark:text-slate-100">{pq.question}</p>
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedMiniCheck((prev) => ({ ...prev, [idx]: !prev[idx] }))
                              }
                              className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                            >
                              {revealedMiniCheck[idx] ? 'Hide Answer' : 'Show Answer'}
                            </button>
                            {revealedMiniCheck[idx] && (
                              <p className="text-emerald-800 dark:text-emerald-300 font-medium">{pq.answer}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div className="rounded-lg bg-slate-50 dark:bg-[#11151d] p-3">
                        <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
                          Short Hindi Revision
                        </div>
                        <p>{aiRevision.shortHindiRevision}</p>
                      </div>
                      <div className="rounded-lg bg-slate-50 dark:bg-[#11151d] p-3">
                        <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
                          Short English Revision
                        </div>
                        <p>{aiRevision.shortEnglishRevision}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {topicVaultMistakes.length > 0 && (
                <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/50 dark:bg-amber-950/20 p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-amber-900 dark:text-amber-200">
                      Revision Vault Mistakes Linked to {topic.titleEn} ({topicVaultMistakes.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setViewMode('test_setup')}
                      className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      Practice Topic Test →
                    </button>
                  </div>
                  <div className="space-y-2">
                    {topicVaultMistakes.slice(0, 4).map(({ item, question }) => {
                      const shown = Boolean(revealedVaultIds[item.id]);
                      return (
                        <div
                          key={item.id}
                          className="rounded-lg border border-amber-200/80 dark:border-amber-900/50 bg-white dark:bg-[#161b24] p-3 text-xs space-y-1.5"
                        >
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {question.questionEn}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedVaultIds((prev) => ({ ...prev, [item.id]: !shown }))
                            }
                            className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            {shown ? 'Hide Correct Answer' : 'Reveal Correct Answer'}
                          </button>
                          {shown && (
                            <div className="text-emerald-700 dark:text-emerald-400 font-semibold">
                              Correct: {question.optionsEn[question.correctIndex]}
                              {question.shortTrick && (
                                <div className="mt-1 text-[11px] font-normal text-amber-800 dark:text-amber-300">
                                  Trick: {question.shortTrick}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {viewMode === 'test_setup' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#11151d] p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {activeSubTopic
                      ? `Strict Subtopic Focus: ${activeSubTopic.titleEn}`
                      : `Strict Full Chapter Guarantee: ${topic.titleEn}`}
                  </div>
                  {activeSubTopic && (
                    <button
                      type="button"
                      onClick={() => handleSelectScope(null, 'test_setup')}
                      className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
                    >
                      Switch to Full Chapter Test ({fullChapterPool.availableCount} Qs)
                    </button>
                  )}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {activeSubTopic
                    ? `Filtered strictly to "${activeSubTopic.titleEn}" inside ${topic.titleEn}. Sibling subtopics and other chapters are never mixed in.`
                    : `Questions are filtered strictly by exact canonical IDs (${topic.microTopicId}) covering all ${subTopics.length} subtopics. Parent-subject and sibling-chapter questions are never mixed into this test.`}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Target Question Count
                  </label>
                  <div className="flex items-center gap-2">
                    {[5, 10, 15, 25].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setRequestedCount(cnt)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold tabular-nums cursor-pointer ${
                          requestedCount === cnt
                            ? 'bg-blue-700 text-white'
                            : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {cnt} Qs
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Question Provenance Filter
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={includeAiPractice}
                      onChange={(e) => setIncludeAiPractice(e.target.checked)}
                      className="h-4 w-4 accent-blue-700"
                    />
                    <span>Include clearly labeled AI Practice (Unverified) MCQs</span>
                  </label>
                </div>
              </div>

              {/* Provenance Breakdown */}
              <div className="grid grid-cols-3 gap-3 rounded-xl border border-slate-200 dark:border-slate-700 p-4 text-xs">
                <div>
                  <div className="text-slate-500 dark:text-slate-400">
                    {activeSubTopic ? 'Subtopic Available' : 'Exact Available'}
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {exactPool.availableCount}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Verified / Bank</div>
                  <div className="mt-1 font-mono text-lg font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {exactPool.verifiedQuestions.length}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">AI Practice (Unverified)</div>
                  <div className="mt-1 font-mono text-lg font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                    {exactPool.aiUnverifiedQuestions.length}
                  </div>
                </div>
              </div>

              {exactPool.shortfallCount > 0 && (
                <div className="rounded-xl border border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/30 p-4 space-y-2.5">
                  <div className="flex items-start gap-2 text-xs text-amber-950 dark:text-amber-200">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                    <div>
                      <strong>
                        {activeSubTopic ? 'Subtopic' : 'Exact-Topic'} Shortfall ({exactPool.availableCount} of {requestedCount} available):
                      </strong>{' '}
                      We will NOT pull broader parent-subject questions. You can generate AI Practice MCQs tagged strictly to{' '}
                      <strong>{activeScopeTitleEn}</strong>
                      {activeSubTopic && fullChapterPool.availableCount > exactPool.availableCount
                        ? `, or switch to the Full Chapter Test (${fullChapterPool.availableCount} Qs available).`
                        : '.'}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={genBusy}
                      onClick={() => void handleGenerateShortfallPractice()}
                      className="inline-flex items-center gap-2 rounded-lg border border-amber-400 dark:border-amber-700 bg-white dark:bg-[#19202d] px-3.5 py-2 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100/60 cursor-pointer disabled:opacity-60"
                    >
                      {genBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>
                        Generate {Math.min(exactPool.shortfallCount, 10)} AI Practice MCQs for {activeSubTopic ? 'Subtopic' : 'Chapter'}
                      </span>
                    </button>
                    {activeSubTopic && (
                      <button
                        type="button"
                        onClick={() => handleSelectScope(null, 'test_setup')}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161b24] px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Switch to Full Chapter Test ({fullChapterPool.availableCount} Qs)
                      </button>
                    )}
                  </div>
                </div>
              )}

              {statusMessage && (
                <div
                  className={`rounded-lg px-3.5 py-2.5 text-xs font-medium ${
                    statusMessage.type === 'ok'
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                      : 'bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200 border border-red-200 dark:border-red-800'
                  }`}
                >
                  {statusMessage.text}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={launchBusy || exactPool.exactQuestions.length === 0}
                  onClick={() => void handleLaunchExactTest()}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-5 py-2.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                >
                  {launchBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {exactPool.exactQuestions.length > 0
                      ? activeSubTopic
                        ? `Start Subtopic Test (${exactPool.exactQuestions.length} Qs)`
                        : `Start Full Chapter Test (${exactPool.exactQuestions.length} Qs)`
                      : activeSubTopic
                        ? 'No Subtopic Questions Yet'
                        : 'No Exact-Topic Questions Yet'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
