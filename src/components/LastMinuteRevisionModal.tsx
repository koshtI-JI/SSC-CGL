import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, BookOpenCheck, CheckCircle2, Flag, Lightbulb, Sparkles, Star, X } from 'lucide-react';
import { SSC_VOCAB_DECK } from '../data/sscVocabDeck';
import type { QuestionDoc, RevisionItemDoc } from '../types/exam';
import { loadStarredIds, toggleStarredId } from '../utils/giftAndFocusConfig';
import { isRevisionDueNow } from '../utils/studyCoach';
import { getAllVocabSrsStates, toggleVocabStar } from '../utils/vocabDeck';
import { BOOSTER_ENTRIES, loadSavedAiFormulas } from './StudyFormulaBoosterModal';

interface LastMinuteRevisionModalProps {
  uid: string;
  revisionItems: RevisionItemDoc[];
  questionsList: QuestionDoc[];
  onClose: () => void;
  onOpenFormulaBooster: () => void;
  onOpenVocabCards: () => void;
  onOpenRevisionVault: () => void;
}

export const LastMinuteRevisionModal: React.FC<LastMinuteRevisionModalProps> = ({
  uid,
  revisionItems,
  questionsList,
  onClose,
  onOpenFormulaBooster,
  onOpenVocabCards,
  onOpenRevisionVault,
}) => {
  const [tab, setTab] = useState<'formulas' | 'vocab' | 'vault'>('formulas');
  const [lang, setLang] = useState<'en' | 'hi'>('en');
  const [starredFormulaIds, setStarredFormulaIds] = useState<string[]>(() =>
    loadStarredIds(uid, 'formula')
  );
  const [vocabVersion, setVocabVersion] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const starredFormulas = useMemo(() => {
    const set = new Set(starredFormulaIds);
    const saved = loadSavedAiFormulas();
    const combined = [...BOOSTER_ENTRIES, ...saved];
    const matched = combined.filter((item) => set.has(item.id));
    // If user hasn't starred formulas yet, show top 6 high-yield starter formulas with full worked examples
    return matched.length > 0 ? matched : BOOSTER_ENTRIES.slice(0, 6);
  }, [starredFormulaIds]);

  const hasCustomStarredFormulas = starredFormulaIds.length > 0;

  const starredVocab = useMemo(() => {
    void vocabVersion;
    const states = getAllVocabSrsStates(uid);
    return SSC_VOCAB_DECK.filter((c) => Boolean(states[c.id]?.starred));
  }, [uid, vocabVersion]);

  const questionLookup = useMemo(() => {
    const m = new Map<string, QuestionDoc>();
    for (const q of questionsList) m.set(q.id, q);
    return m;
  }, [questionsList]);

  const urgentVaultItems = useMemo(() => {
    return revisionItems
      .filter((item) => !item.mastered && (item.lastSelectedIndex === -1 || isRevisionDueNow(item)))
      .slice(0, 25);
  }, [revisionItems]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="last-minute-rev-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs overflow-y-auto"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] shadow-2xl my-auto">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400">
              <Star className="h-5 w-5 fill-amber-400 text-amber-500" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="last-minute-rev-title"
                className="font-display text-lg font-bold text-slate-900 dark:text-white"
              >
                Last-Minute Revision Mode
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Clear beginner-friendly concept logic, step-by-step method, and solved SSC examples for quick mastery
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div
              className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#0f141d] p-0.5"
              role="group"
              aria-label="Explanation language"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                  lang === 'en'
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('hi')}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                  lang === 'hi'
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                हिं + EN
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Last-Minute Revision"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Sub Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0f141d] px-6 py-3">
          <button
            type="button"
            onClick={() => setTab('formulas')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              tab === 'formulas'
                ? 'bg-blue-700 text-white'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131924] text-slate-700 dark:text-slate-300'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {hasCustomStarredFormulas
                ? `Starred Formulas (${starredFormulas.length})`
                : 'Top Formulas (Explained)'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTab('vocab')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              tab === 'vocab'
                ? 'bg-indigo-700 text-white'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131924] text-slate-700 dark:text-slate-300'
            }`}
          >
            <BookOpenCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Starred Vocab ({starredVocab.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('vault')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              tab === 'vault'
                ? 'bg-amber-600 text-white'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131924] text-slate-700 dark:text-slate-300'
            }`}
          >
            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Urgent Vault ({urgentVaultItems.length})</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {tab === 'formulas' && (
            <>
              {!hasCustomStarredFormulas && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/25 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200">
                  <span>
                    Showing 6 core high-yield concepts with full step-by-step examples. Star any formula in the Formula Sheet to pin it here!
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenFormulaBooster();
                    }}
                    className="rounded-lg bg-amber-600 px-3 py-1 text-[11px] font-bold text-white cursor-pointer"
                  >
                    Open Formula Sheet →
                  </button>
                </div>
              )}
              {starredFormulas.map((f) => {
                const extra = f as (typeof BOOSTER_ENTRIES)[number];
                const titleText = lang === 'hi' && extra.titleHi ? extra.titleHi : f.title;
                const coreText = lang === 'hi' && extra.contentHi ? extra.contentHi : f.content;
                const whyText = lang === 'hi' && extra.whyItWorksHi ? extra.whyItWorksHi : extra.whyItWorks;
                const stepsList =
                  lang === 'hi' && extra.stepByStepHi && extra.stepByStepHi.length > 0
                    ? extra.stepByStepHi
                    : extra.stepByStep;
                const exampleText =
                  lang === 'hi' && extra.workedExampleHi
                    ? extra.workedExampleHi
                    : extra.workedExample || f.example;
                const tipText = lang === 'hi' && extra.examTipHi ? extra.examTipHi : f.examTip;

                return (
                  <article
                    key={f.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0f141d] p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-blue-100 dark:bg-blue-950/50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-blue-800 dark:text-blue-300">
                        {f.subject} · {f.topic}
                      </span>
                      {hasCustomStarredFormulas && (
                        <button
                          type="button"
                          onClick={() => setStarredFormulaIds(toggleStarredId(uid, 'formula', f.id))}
                          className="text-[11px] font-semibold text-amber-600 hover:underline cursor-pointer"
                        >
                          ★ Unstar
                        </button>
                      )}
                    </div>

                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {titleText}
                    </h3>

                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131b2b] p-3 text-xs leading-relaxed text-slate-800 dark:text-slate-200 font-medium">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                        {lang === 'hi' ? 'मुख्य नियम / सूत्र' : 'Core Rule / Formula'}
                      </span>
                      {coreText}
                    </div>

                    {whyText && (
                      <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-800/50 bg-indigo-50/60 dark:bg-indigo-950/20 p-3 text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-indigo-800 dark:text-indigo-300 mb-1">
                          <Lightbulb className="h-3 w-3" aria-hidden="true" />
                          {lang === 'hi' ? 'ऐसा क्यों होता है (आसान समझ)' : 'Why It Works (Plain Intuition)'}
                        </span>
                        <p>{whyText}</p>
                      </div>
                    )}

                    {stepsList && stepsList.length > 0 && (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131b2b] p-3 text-xs space-y-1.5">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          {lang === 'hi' ? 'एग्जाम में हल करने का तरीका' : 'How To Apply Step-by-Step'}
                        </span>
                        <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                          {stepsList.map((st, idx) => (
                            <li key={idx} className="leading-relaxed">
                              {st}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {exampleText && (
                      <div className="rounded-xl border border-blue-200/80 dark:border-blue-800/50 bg-blue-50/60 dark:bg-blue-950/25 p-3 text-xs leading-relaxed text-slate-900 dark:text-slate-100 whitespace-pre-line font-mono">
                        <span className="block font-sans text-[10px] font-bold uppercase tracking-wider text-blue-800 dark:text-blue-300 mb-1">
                          {lang === 'hi' ? 'हल किया हुआ SSC उदाहरण' : 'Solved SSC Example'}
                        </span>
                        {exampleText}
                      </div>
                    )}

                    {tipText && (
                      <p className="rounded-lg border border-emerald-200/80 dark:border-emerald-800/50 bg-emerald-50/70 dark:bg-emerald-950/25 px-3 py-2 text-xs font-medium text-emerald-900 dark:text-emerald-200">
                        <strong>{lang === 'hi' ? 'एग्जाम शॉर्टकट / सावधानी:' : 'Exam Shortcut & Trap:'}</strong>{' '}
                        {tipText}
                      </p>
                    )}
                  </article>
                );
              })}
            </>
          )}

          {tab === 'vocab' && (
            <>
              {starredVocab.length === 0 ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0f141d] p-8 text-center space-y-3">
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    No starred vocabulary cards yet. Tap the ★ Star button on any tricky word or idiom in Vocab Flashcards!
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenVocabCards();
                    }}
                    className="rounded-lg bg-indigo-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    Open Vocab Flashcards →
                  </button>
                </div>
              ) : (
                starredVocab.map((v) => (
                  <article
                    key={v.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0f141d] p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase text-indigo-700 dark:text-indigo-400">
                        {v.category} · {v.partOfSpeech} · {v.examFreqLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          toggleVocabStar(uid, v.id, false);
                          setVocabVersion((x) => x + 1);
                        }}
                        className="text-[11px] font-semibold text-amber-600 hover:underline cursor-pointer"
                      >
                        ★ Unstar
                      </button>
                    </div>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {v.term}
                    </h3>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      <strong>English:</strong> {v.englishMeaning}
                      <br />
                      <strong>Hindi:</strong> {v.hindiMeaning}
                    </p>
                    {v.exampleSentence && (
                      <p className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131b2b] px-3 py-1.5 text-xs italic text-slate-700 dark:text-slate-300">
                        &ldquo;{v.exampleSentence}&rdquo;
                      </p>
                    )}
                    <p className="inline-flex items-start gap-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                      <Sparkles className="h-3.5 w-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                      <span>
                        {v.memoryTrick} ({v.synonymAntonymHint})
                      </span>
                    </p>
                  </article>
                ))
              )}
            </>
          )}

          {tab === 'vault' && (
            <>
              {urgentVaultItems.length === 0 ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0f141d] p-8 text-center space-y-2">
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    Zero urgent mistakes due right now!
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenRevisionVault();
                      }}
                      className="rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
                    >
                      Practice All in Revision Vault →
                    </button>
                  </div>
                  {urgentVaultItems.map((item) => {
                    const q = questionLookup.get(item.questionId);
                    if (!q) return null;
                    const qStem = lang === 'hi' && q.questionHi ? q.questionHi : q.questionEn;
                    const qOpts = lang === 'hi' && q.optionsHi?.length ? q.optionsHi : q.optionsEn;
                    const qExp = lang === 'hi' && q.explanationHi ? q.explanationHi : q.explanationEn;
                    const wrongPicked =
                      item.lastSelectedIndex >= 0 && item.lastSelectedIndex !== q.correctIndex
                        ? qOpts[item.lastSelectedIndex]
                        : null;

                    return (
                      <article
                        key={item.questionId}
                        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0f141d] p-4 space-y-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="font-semibold text-blue-700 dark:text-blue-400">
                            {q.subject.toUpperCase()} · {q.topic}
                          </span>
                          <span>
                            {item.mistakeTag
                              ? `Mistake Tag: ${item.mistakeTag}`
                              : item.lastSelectedIndex === -1
                                ? 'Bookmarked / Skipped'
                                : 'Due for Review'}
                          </span>
                        </div>
                        <p className="font-semibold text-sm text-slate-900 dark:text-slate-100 leading-relaxed">
                          {qStem}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 dark:bg-emerald-950/50 px-2.5 py-1 font-semibold text-emerald-800 dark:text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Correct: {qOpts[q.correctIndex] ?? '—'}
                          </span>
                          {wrongPicked && (
                            <span className="rounded-md bg-rose-100 dark:bg-rose-950/40 px-2.5 py-1 font-medium text-rose-800 dark:text-rose-300">
                              Your Last Pick: {wrongPicked}
                            </span>
                          )}
                        </div>
                        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131b2b] p-3 space-y-1">
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            {lang === 'hi' ? 'विस्तृत हल और कारण' : 'Detailed Solution & Why It Works'}
                          </span>
                          <p className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                            {qExp || 'Review the core formula/rule for this topic to lock the correct option pattern.'}
                          </p>
                          {q.shortTrick && (
                            <p className="pt-1 font-medium text-indigo-700 dark:text-indigo-300">
                              Quick Trick: {q.shortTrick}
                            </p>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
