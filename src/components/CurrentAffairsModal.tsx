import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Languages,
  Newspaper,
  RotateCcw,
  Search,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import {
  CURRENT_AFFAIRS_CAPSULES,
  CURRENT_AFFAIRS_CATEGORIES,
  type CurrentAffairsCategory,
} from '../data/currentAffairsCapsule';
import {
  filterCurrentAffairsCapsules,
  loadRevisedCapsuleIds,
  scoreCurrentAffairsQuiz,
  selectRapidCurrentAffairsQuiz,
  toggleRevisedCapsuleId,
} from '../utils/currentAffairsEngine';

interface CurrentAffairsModalProps {
  uid: string;
  onClose: () => void;
}

export const CurrentAffairsModal: React.FC<CurrentAffairsModalProps> = ({ uid, onClose }) => {
  const [mode, setMode] = useState<'capsule' | 'quiz'>('capsule');
  const [lang, setLang] = useState<'en' | 'hi'>('en');
  const [category, setCategory] = useState<CurrentAffairsCategory | 'all'>('all');
  const [query, setQuery] = useState('');
  const [onlyHighYield, setOnlyHighYield] = useState(false);
  const [revisedIds, setRevisedIds] = useState<string[]>(() => loadRevisedCapsuleIds(uid));

  // Rapid Quiz State
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const filteredCapsules = useMemo(
    () =>
      filterCurrentAffairsCapsules({
        category,
        query,
        onlyHighYield,
      }),
    [category, query, onlyHighYield]
  );

  const quizQuestions = useMemo(
    () => selectRapidCurrentAffairsQuiz({ category, limit: 10 }),
    [category]
  );

  const quizScore = useMemo(
    () => scoreCurrentAffairsQuiz(quizQuestions, quizAnswers),
    [quizQuestions, quizAnswers]
  );

  const revisedSet = useMemo(() => new Set(revisedIds), [revisedIds]);
  const revisedPercent = Math.round((revisedIds.length / CURRENT_AFFAIRS_CAPSULES.length) * 100);

  const handleToggleRevised = (id: string) => {
    setRevisedIds(toggleRevisedCapsuleId(uid, id));
  };

  const handleSelectOption = (qId: string, idx: number) => {
    if (quizSubmitted) return;
    setQuizAnswers((prev) => ({ ...prev, [qId]: idx }));
  };

  const handleResetQuiz = () => {
    setQuizAnswers({});
    setQuizSubmitted(false);
  };

  const categoryLabelMap = useMemo(
    () =>
      Object.fromEntries(
        CURRENT_AFFAIRS_CATEGORIES.map((c) => [c.id, lang === 'hi' ? c.labelHi : c.label])
      ),
    [lang]
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="current-affairs-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 sm:p-5 backdrop-blur-xs"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111722] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <div>
            <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
              SSC CGL General Awareness Booster
            </p>
            <h2
              id="current-affairs-modal-title"
              className="mt-0.5 font-display text-lg font-bold text-slate-950 dark:text-white"
            >
              Current Affairs &amp; Monthly GK Capsule (2025–2026)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              High-yield bilingual pointers across Budget, Schemes, Sports, Awards, ISRO &amp; Summits + Rapid SSC Quiz (+2/−0.5).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Current Affairs Capsule"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Mode, Language & Category Toolbar */}
        <div className="space-y-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0d121c] px-5 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 p-1">
              <button
                type="button"
                onClick={() => setMode('capsule')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'capsule'
                    ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Newspaper className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Read Capsules ({CURRENT_AFFAIRS_CAPSULES.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('quiz')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'quiz'
                    ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Rapid Quiz ({quizQuestions.length} Qs)</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLang((prev) => (prev === 'en' ? 'hi' : 'en'))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#141c2c] px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Languages className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                <span>{lang === 'en' ? 'English / हिंदी' : 'हिंदी / English'}</span>
              </button>

              {mode === 'capsule' && (
                <button
                  type="button"
                  onClick={() => setOnlyHighYield((v) => !v)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    onlyHighYield
                      ? 'border-blue-600 bg-blue-700 text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#141c2c] text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Must-Know Only
                </button>
              )}
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setCategory('all');
                handleResetQuiz();
              }}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                category === 'all'
                  ? 'bg-slate-950 dark:bg-blue-600 text-white'
                  : 'bg-white dark:bg-[#141c2c] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              {lang === 'hi' ? 'सभी विषय' : 'All Topics'}
            </button>
            {CURRENT_AFFAIRS_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategory(cat.id);
                  handleResetQuiz();
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  category === cat.id
                    ? 'bg-slate-950 dark:bg-blue-600 text-white'
                    : 'bg-white dark:bg-[#141c2c] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {lang === 'hi' ? cat.labelHi : cat.label}
              </button>
            ))}
          </div>

          {mode === 'capsule' && (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={lang === 'hi' ? 'योजना, पुरस्कार, खेल, बजट खोजें...' : 'Search Budget, ISRO, Gukesh, Ramsar...'}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#141c2c] py-1.5 pl-8 pr-3 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 text-xs font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                <span>
                  Revised: {revisedIds.length}/{CURRENT_AFFAIRS_CAPSULES.length} ({revisedPercent}%)
                </span>
                <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all"
                    style={{ width: `${revisedPercent}%` }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {mode === 'capsule' ? (
            filteredCapsules.length === 0 ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                No capsules matched your search. Clear filters to view all 2025–2026 Current Affairs items.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {filteredCapsules.map((item) => {
                  const isRevised = revisedSet.has(item.id);
                  return (
                    <article
                      key={item.id}
                      className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors ${
                        isRevised
                          ? 'border-emerald-300/80 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/20'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151c29]'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span>
                            {categoryLabelMap[item.category]} · {item.monthLabel}
                          </span>
                          {item.highYield && (
                            <span className="font-semibold text-blue-700 dark:text-blue-400">
                              High Yield
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm font-bold text-slate-950 dark:text-white leading-snug">
                          {lang === 'hi' ? item.titleHi : item.titleEn}
                        </h3>
                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          {lang === 'hi' ? item.summaryHi : item.summaryEn}
                        </p>
                        <div className="rounded-lg bg-slate-100/90 dark:bg-[#0d121c] px-3 py-2 text-[11px] text-slate-700 dark:text-slate-300">
                          <strong className="text-slate-900 dark:text-white">SSC Pointer: </strong>
                          {item.examPointer}
                        </div>
                      </div>

                      <div className="flex items-center justify-end pt-1">
                        <button
                          type="button"
                          onClick={() => handleToggleRevised(item.id)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                            isRevised
                              ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                              : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isRevised ? 'Revised' : 'Mark Revised'}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )
          ) : (
            <div className="space-y-4">
              {quizSubmitted && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 dark:border-blue-800/70 bg-blue-50/70 dark:bg-blue-950/30 p-4">
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                      Rapid Quiz Result (+2 / −0.5 SSC Marking)
                    </div>
                    <div className="font-mono text-lg font-bold text-slate-950 dark:text-white tabular-nums">
                      Score: {quizScore.marks20} / {quizScore.total * 2} · {quizScore.correct} Correct · {quizScore.wrong} Wrong · {quizScore.accuracyPercent}% Accuracy
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetQuiz}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 dark:bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Retake Quiz</span>
                  </button>
                </div>
              )}

              {quizQuestions.map((mcq, qIdx) => {
                const selected = quizAnswers[mcq.id];
                const opts = lang === 'hi' ? mcq.optionsHi : mcq.optionsEn;
                return (
                  <div
                    key={mcq.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151c29] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-950 dark:text-white leading-snug">
                        <span className="mr-1.5 font-mono text-blue-700 dark:text-blue-400">
                          Q{qIdx + 1}.
                        </span>
                        {lang === 'hi' ? mcq.questionHi : mcq.questionEn}
                      </h3>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                        {mcq.monthLabel}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {opts.map((opt, idx) => {
                        const isPicked = selected === idx;
                        const isCorrect = idx === mcq.correctIndex;
                        let style =
                          'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0f141d] text-slate-800 dark:text-slate-200 hover:border-blue-400';

                        if (quizSubmitted) {
                          if (isCorrect) {
                            style =
                              'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200 font-semibold';
                          } else if (isPicked && !isCorrect) {
                            style =
                              'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-950 dark:text-rose-200';
                          }
                        } else if (isPicked) {
                          style =
                            'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-950 dark:text-blue-100 font-semibold';
                        }

                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleSelectOption(mcq.id, idx)}
                            className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${style}`}
                          >
                            <span>
                              <strong className="mr-1.5 font-mono">
                                {String.fromCharCode(65 + idx)}.
                              </strong>
                              {opt}
                            </span>
                            {quizSubmitted && isCorrect && (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                            )}
                            {quizSubmitted && isPicked && !isCorrect && (
                              <XCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {quizSubmitted && (
                      <div className="rounded-lg bg-slate-100/90 dark:bg-[#0d121c] px-3 py-2 text-xs text-slate-700 dark:text-slate-300">
                        <strong className="text-slate-950 dark:text-white">Explanation: </strong>
                        {lang === 'hi' ? mcq.explanationHi : mcq.explanationEn}
                      </div>
                    )}
                  </div>
                );
              })}

              {!quizSubmitted && (
                <div className="flex items-center justify-between pt-2">
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    Attempted {Object.keys(quizAnswers).length} / {quizQuestions.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuizSubmitted(true)}
                    className="rounded-xl bg-blue-700 hover:bg-blue-800 px-5 py-2.5 text-xs font-semibold text-white cursor-pointer transition-colors"
                  >
                    Submit Quiz &amp; View Score
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0d121c] px-5 py-3 text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            Works 100% offline — your revised checklist saves locally on this device.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
