import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, BookOpenCheck, Flag, Sparkles, Star, X } from 'lucide-react';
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
    // If user hasn't starred formulas yet, show top 6 high-yield starter formulas cleanly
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
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] shadow-2xl my-auto">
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
                Your starred formulas, tricky PYQ vocab, and due Vault traps in one calm sheet
              </p>
            </div>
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
                : 'Top Formulas (Starter)'}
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
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {tab === 'formulas' && (
            <>
              {!hasCustomStarredFormulas && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/25 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200">
                  <span>
                    Showing 6 high-yield default formulas. Star your own tough formulas in the Formula Sheet!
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
              {starredFormulas.map((f) => (
                <article
                  key={f.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0f141d] p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase text-blue-700 dark:text-blue-400">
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
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    {f.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {f.content}
                  </p>
                  {f.examTip && (
                    <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                      Shortcut: {f.examTip}
                    </p>
                  )}
                </article>
              ))}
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
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0f141d] p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase text-indigo-700 dark:text-indigo-400">
                        {v.category} · {v.examFreqLabel}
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
                    <p className="text-xs text-slate-700 dark:text-slate-300">
                      {v.englishMeaning} — <strong>{v.hindiMeaning}</strong>
                    </p>
                    <p className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      <span>{v.memoryTrick}</span>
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
                    return (
                      <article
                        key={item.questionId}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0f141d] p-4 space-y-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="font-semibold text-blue-700 dark:text-blue-400">
                            {q.subject.toUpperCase()} · {q.topic}
                          </span>
                          <span>
                            {item.mistakeTag
                              ? `Tag: ${item.mistakeTag}`
                              : item.lastSelectedIndex === -1
                                ? 'Bookmarked / Skipped'
                                : 'SM-2 Due'}
                          </span>
                        </div>
                        <p className="font-semibold text-slate-900 dark:text-slate-100 leading-relaxed">
                          {q.questionEn}
                        </p>
                        <p className="text-emerald-700 dark:text-emerald-400 font-semibold">
                          Answer: {q.optionsEn[q.correctIndex] ?? '—'}
                        </p>
                        {q.explanationEn && (
                          <p className="text-[11px] text-slate-600 dark:text-slate-400">
                            {q.explanationEn}
                          </p>
                        )}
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
