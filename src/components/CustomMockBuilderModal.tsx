import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  Layers,
  Loader2,
  Play,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import {
  createSmartPracticeTest,
  fetchAllQuestionsOnce,
  getNormalizedStarterQuestions,
  saveDynamicQuestionsBatch,
} from '../lib/firestoreService';
import { getHybridQuestions, loadStaticQuestionsForTier } from '../lib/questionService';
import {
  SUBJECT_LABELS,
  type CorrectedQuestionOverrideDoc,
  type DifficultyLevel,
  type ExamTier,
  type MockTestDoc,
  type QuestionDoc,
  type QuestionInput,
  type ScoringConfig,
  type SubjectKey,
} from '../types/exam';
import { extractCustomMockFilterCatalog } from '../utils/examEngine';
import { isCoreExamPoolQuestion } from '../utils/sscExamIntelligence';

interface CustomMockBuilderModalProps {
  uid: string;
  scoringConfig: ScoringConfig;
  selectedTier?: ExamTier;
  firestoreQuestions?: QuestionDoc[];
  dynamicQuestions?: QuestionDoc[];
  correctedOverrides?: Record<string, CorrectedQuestionOverrideDoc>;
  onClose: () => void;
  onTestCreated: (test: MockTestDoc) => void;
}

const SUBJECT_KEYS: SubjectKey[] = ['quant', 'reasoning', 'english', 'ga'];

export const CustomMockBuilderModal: React.FC<CustomMockBuilderModalProps> = ({
  uid,
  scoringConfig,
  selectedTier = 'tier1',
  firestoreQuestions,
  dynamicQuestions = [],
  correctedOverrides,
  onClose,
  onTestCreated,
}) => {
  const [tier, setTier] = useState<ExamTier>(selectedTier);
  const [bankQuestions, setBankQuestions] = useState<QuestionDoc[]>(() =>
    getNormalizedStarterQuestions()
  );
  const [loadingBank, setLoadingBank] = useState(true);
  const [filterValue, setFilterValue] = useState<string>('all');
  const [difficulty, setDifficulty] = useState<DifficultyLevel | 'all'>('all');
  const [questionCount, setQuestionCount] = useState<number>(25);
  const [timeLimitMinutes, setTimeLimitMinutes] = useState<number>(30);
  const [creating, setCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shortfallNotice, setShortfallNotice] = useState<{
    message: string;
    availableQuestions: QuestionDoc[];
    label: string;
    subjectScope: 'full' | SubjectKey;
  } | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingBank(true);
    Promise.all([
      loadStaticQuestionsForTier(tier, 'all', correctedOverrides),
      firestoreQuestions && firestoreQuestions.length > 0
        ? Promise.resolve(firestoreQuestions)
        : fetchAllQuestionsOnce(),
    ])
      .then(([staticTierQs, remoteQs]) => {
        if (!active) return;
        const byId = new Map<string, QuestionDoc>();
        for (const q of staticTierQs) byId.set(q.id, q);
        for (const q of [...remoteQs, ...dynamicQuestions]) {
          if (tier === 'tier1' && (q.examTier === 'tier2' || !isCoreExamPoolQuestion(q, 'tier1'))) {
            continue;
          }
          byId.set(q.id, q);
        }
        const merged = Array.from(byId.values());
        if (merged.length > 0) {
          setBankQuestions(merged);
        }
      })
      .catch(() => {
        // Keep starter bank cleanly
      })
      .finally(() => {
        if (active) setLoadingBank(false);
      });
    return () => {
      active = false;
    };
  }, [tier, firestoreQuestions, dynamicQuestions, correctedOverrides]);

  const difficultyFilteredBank = useMemo(() => {
    if (difficulty === 'all') return bankQuestions;
    return bankQuestions.filter((q) => q.difficulty === difficulty);
  }, [bankQuestions, difficulty]);

  const catalog = useMemo(
    () => extractCustomMockFilterCatalog(difficultyFilteredBank),
    [difficultyFilteredBank]
  );

  const selectedExactCount = useMemo(() => {
    if (filterValue === 'all') return catalog.totalCount;
    if (filterValue.startsWith('subject:')) {
      const sub = filterValue.slice('subject:'.length) as SubjectKey;
      return catalog.subjectCounts[sub] ?? 0;
    }
    if (filterValue.startsWith('topic:')) {
      return catalog.topics.find((t) => t.value === filterValue)?.count ?? 0;
    }
    return catalog.totalCount;
  }, [catalog, filterValue]);

  const launchQuestionsAsMock = async (
    pickedQuestions: QuestionDoc[],
    label: string,
    subjectScope: 'full' | SubjectKey
  ) => {
    const safeMinutes = Math.max(5, Math.min(90, Math.round(timeLimitMinutes || 10)));
    const created = await createSmartPracticeTest({
      uid,
      title: `${label} (${pickedQuestions.length} Qs · ${tier === 'tier2' ? 'Tier-II' : 'Tier-I'})`,
      subjectScope,
      questionIds: pickedQuestions.map((q) => q.id),
      durationMinutes: safeMinutes,
      scoringConfig,
      published: false,
      assessmentType: 'custom_practice',
      examTier: tier,
    });
    onTestCreated(created);
  };

  const handleStartCustomTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setShortfallNotice(null);
    setCreating(true);

    try {
      const safeCount = Math.max(5, Math.min(50, Math.round(questionCount || 10)));

      if (filterValue === 'all') {
        // Pull proportional balanced questions from the active tier bank (bank-first, AI only if needed)
        const perSubject = Math.max(1, Math.floor(safeCount / 4));
        const remainder = safeCount - perSubject * 4;
        const collected: QuestionDoc[] = [];
        const usedIds = new Set<string>();
        let anyFallback: string | null = null;

        for (let i = 0; i < SUBJECT_KEYS.length; i += 1) {
          const sub = SUBJECT_KEYS[i];
          const target = perSubject + (i < remainder ? 1 : 0);
          const res = await getHybridQuestions({
            tier,
            subject: sub,
            difficulty,
            count: target,
            allowAi: true,
            firestoreQuestions,
            dynamicQuestions,
            overrides: correctedOverrides,
            excludeIds: usedIds,
            onSaveDynamicQuestions: (inputs: QuestionInput[]) =>
              saveDynamicQuestionsBatch(inputs, uid),
          });
          for (const q of res.questions) {
            usedIds.add(q.id);
            collected.push(q);
          }
          if (res.fallbackMessage) anyFallback = res.fallbackMessage;
        }

        if (collected.length < safeCount) {
          const msg =
            anyFallback ||
            `Is topic ke questions abhi generate nahi ho sakte, abhi sirf ${collected.length} questions available hain.`;
          setShortfallNotice({
            message: msg,
            availableQuestions: collected,
            label: 'Combined Custom Mock',
            subjectScope: 'full',
          });
          return;
        }
        await launchQuestionsAsMock(collected.slice(0, safeCount), 'Combined Custom Mock', 'full');
        return;
      }

      let targetSubject: SubjectKey = 'quant';
      let targetTopic: string | undefined;
      let label = 'Custom Practice';

      if (filterValue.startsWith('subject:')) {
        targetSubject = filterValue.slice('subject:'.length) as SubjectKey;
        label = `${SUBJECT_LABELS[targetSubject].short} Practice`;
      } else if (filterValue.startsWith('topic:')) {
        const rest = filterValue.slice('topic:'.length);
        const sepIdx = rest.indexOf('::');
        targetSubject = (sepIdx >= 0 ? rest.slice(0, sepIdx) : 'quant') as SubjectKey;
        targetTopic = sepIdx >= 0 ? rest.slice(sepIdx + 2) : rest;
        label = targetTopic;
      }

      const hybrid = await getHybridQuestions({
        tier,
        subject: targetSubject,
        topic: targetTopic,
        difficulty,
        count: safeCount,
        allowAi: true,
        firestoreQuestions,
        dynamicQuestions,
        overrides: correctedOverrides,
        onSaveDynamicQuestions: (inputs: QuestionInput[]) =>
          saveDynamicQuestionsBatch(inputs, uid),
      });

      if (hybrid.questions.length < safeCount) {
        setShortfallNotice({
          message:
            hybrid.fallbackMessage ||
            `Is topic ke questions abhi generate nahi ho sakte, abhi sirf ${hybrid.questions.length} questions available hain.`,
          availableQuestions: hybrid.questions,
          label,
          subjectScope: targetSubject,
        });
        return;
      }

      await launchQuestionsAsMock(hybrid.questions, label, targetSubject);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to build custom mock test.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-mock-builder-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto"
    >
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1625] shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1020] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="h-5 w-5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
            <div>
              <h2
                id="custom-mock-builder-title"
                className="font-display text-base font-bold text-slate-900 dark:text-slate-100"
              >
                Custom Mock Test Builder
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Uses offline bank first · AI fills any topic shortfall automatically &amp; saves to bank
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close Custom Mock Test Builder"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleStartCustomTest} className="p-6 space-y-5">
          {errorMsg && (
            <div className="rounded-lg border border-red-200 dark:border-red-800/60 bg-red-50 dark:bg-red-950/30 px-3.5 py-2.5 text-xs font-medium text-red-900 dark:text-red-200">
              {errorMsg}
            </div>
          )}

          {shortfallNotice && (
            <div
              role="alert"
              className="rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/35 p-3.5 text-xs text-amber-950 dark:text-amber-100 space-y-2.5"
            >
              <div className="flex items-start gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{shortfallNotice.message}</span>
              </div>
              {shortfallNotice.availableQuestions.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={creating}
                    onClick={() => {
                      setCreating(true);
                      void launchQuestionsAsMock(
                        shortfallNotice.availableQuestions,
                        shortfallNotice.label,
                        shortfallNotice.subjectScope
                      ).finally(() => setCreating(false));
                    }}
                    className="rounded-lg bg-amber-700 hover:bg-amber-800 px-3 py-1.5 font-semibold text-white cursor-pointer"
                  >
                    Start Test with {shortfallNotice.availableQuestions.length} Available Qs
                  </button>
                  <button
                    type="button"
                    onClick={() => setShortfallNotice(null)}
                    className="rounded-lg border border-amber-400 dark:border-amber-700 px-3 py-1.5 font-semibold cursor-pointer"
                  >
                    Adjust Filter
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Tier Separation + Difficulty Row */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <span className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Exam Tier (Strict Separation)
              </span>
              <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1020] p-1">
                {(['tier1', 'tier2'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setTier(t);
                      setShortfallNotice(null);
                    }}
                    className={`rounded-md py-1.5 text-xs font-bold cursor-pointer ${
                      tier === t
                        ? 'bg-blue-700 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {t === 'tier1' ? 'Tier-I Only' : 'Tier-II Mains'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="custom-mock-difficulty" className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Difficulty Filter
              </label>
              <select
                id="custom-mock-difficulty"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel | 'all')}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1020] px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100"
              >
                <option value="all">All Levels Mixed</option>
                <option value="easy">Easy (Foundation)</option>
                <option value="moderate">Moderate (SSC Standard)</option>
                <option value="hard">Hard (Rank Booster)</option>
              </select>
            </div>
          </div>

          {/* Input 1: Subject / Topic Dropdown */}
          <div className="space-y-1.5">
            <label
              htmlFor="custom-mock-subject-topic"
              className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              <span className="inline-flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                <span>1. Subject / Topic</span>
              </span>
              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {selectedExactCount} in bank{loadingBank ? ' · syncing...' : ''}
              </span>
            </label>
            <select
              id="custom-mock-subject-topic"
              value={filterValue}
              onChange={(e) => {
                setFilterValue(e.target.value);
                setShortfallNotice(null);
              }}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1020] px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
            >
              <option value="all">
                All Subjects Combined ({catalog.totalCount} Qs in {tier === 'tier2' ? 'Tier-II' : 'Tier-I'})
              </option>
              <optgroup label="By SSC CGL Subject">
                <option value="subject:quant">
                  Maths / Quantitative Aptitude ({catalog.subjectCounts.quant} Qs)
                </option>
                <option value="subject:reasoning">
                  General Intelligence &amp; Reasoning ({catalog.subjectCounts.reasoning} Qs)
                </option>
                <option value="subject:english">
                  English Comprehension ({catalog.subjectCounts.english} Qs)
                </option>
                <option value="subject:ga">
                  General Awareness / GS ({catalog.subjectCounts.ga} Qs)
                </option>
              </optgroup>
              {SUBJECT_KEYS.map((sub) => {
                const subTopics = catalog.topics.filter((t) => t.subject === sub);
                if (subTopics.length === 0) return null;
                return (
                  <optgroup key={sub} label={`${SUBJECT_LABELS[sub].short} Topics`}>
                    {subTopics.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.topic} ({t.count} Qs)
                      </option>
                    ))}
                  </optgroup>
                );
              })}
            </select>

            {selectedExactCount < questionCount && !loadingBank && !shortfallNotice && (
              <p className="text-[11px] text-indigo-700 dark:text-indigo-300">
                Bank has {selectedExactCount} Qs for this selection — remaining {questionCount - selectedExactCount} Qs will be auto-generated &amp; saved to the Question Bank when you click Start Test.
              </p>
            )}
          </div>

          {/* Input 2: Number of Questions */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="custom-mock-q-count-input"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                <Sparkles className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                <span>2. Number of Questions</span>
              </label>
              <div className="flex items-center gap-2">
                {([10, 25, 50] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setQuestionCount(preset)}
                    className={`rounded-md px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors cursor-pointer ${
                      questionCount === preset
                        ? 'bg-blue-700 text-white'
                        : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#16213A] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
                <input
                  id="custom-mock-q-count-input"
                  type="number"
                  min={5}
                  max={50}
                  value={questionCount}
                  onChange={(e) =>
                    setQuestionCount(Math.max(5, Math.min(50, Number(e.target.value) || 5)))
                  }
                  className="w-16 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1020] px-2.5 py-1 text-right font-mono text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums"
                />
              </div>
            </div>
            <input
              aria-label="Number of Questions Slider"
              type="range"
              min={5}
              max={50}
              step={1}
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full accent-blue-700 cursor-pointer"
            />
            <div className="flex justify-between font-mono text-[10px] text-slate-400 dark:text-slate-500">
              <span>5 Qs</span>
              <span>25 Qs</span>
              <span>50 Qs</span>
            </div>
          </div>

          {/* Input 3: Time Limit (Minutes) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="custom-mock-time-input"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                <Clock className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                <span>3. Time Limit (Minutes)</span>
              </label>
              <div className="flex items-center gap-2">
                {([10, 30, 60] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTimeLimitMinutes(preset)}
                    className={`rounded-md px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors cursor-pointer ${
                      timeLimitMinutes === preset
                        ? 'bg-blue-700 text-white'
                        : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#16213A] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {preset}m
                  </button>
                ))}
                <input
                  id="custom-mock-time-input"
                  type="number"
                  min={5}
                  max={90}
                  value={timeLimitMinutes}
                  onChange={(e) =>
                    setTimeLimitMinutes(Math.max(5, Math.min(90, Number(e.target.value) || 5)))
                  }
                  className="w-16 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1020] px-2.5 py-1 text-right font-mono text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums"
                />
              </div>
            </div>
            <input
              aria-label="Time Limit Minutes Slider"
              type="range"
              min={5}
              max={90}
              step={1}
              value={timeLimitMinutes}
              onChange={(e) => setTimeLimitMinutes(Number(e.target.value))}
              className="w-full accent-blue-700 cursor-pointer"
            />
            <div className="flex justify-between font-mono text-[10px] text-slate-400 dark:text-slate-500">
              <span>5 Min</span>
              <span>30 Min</span>
              <span>60 Min</span>
              <span>90 Min</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1020] px-4 py-3 text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center justify-between gap-2">
            <span>
              Tier: <strong>{tier === 'tier2' ? 'Tier-II' : 'Tier-I'}</strong> · Scoring:{' '}
              <strong>+{scoringConfig.pointsPerCorrect}</strong> / <strong>-{scoringConfig.negativeMarks}</strong>
            </span>
            <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
              {questionCount} Qs · {timeLimitMinutes} Min
            </span>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 dark:border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16213A] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
            >
              {creating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Preparing Hybrid Mock...</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Start Test</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
