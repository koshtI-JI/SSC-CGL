import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpenCheck,
  CheckCircle2,
  Eye,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { SSC_VOCAB_DECK, type VocabCategory } from '../data/sscVocabDeck';
import {
  filterVocabDeck,
  getAllVocabSrsStates,
  rateVocabCard,
  summarizeVocabProgress,
  toggleVocabStar,
} from '../utils/vocabDeck';
import type { SrsReviewQuality } from '../utils/studyCoach';
import { recordDailyQuestionActivity } from '../lib/firestoreService';

interface VocabFlashcardsModalProps {
  uid: string;
  onClose: () => void;
  onProgressChanged?: () => void;
}

const CATEGORY_TABS: Array<{ id: 'all' | VocabCategory; label: string }> = [
  { id: 'all', label: 'All Deck' },
  { id: 'ows', label: 'One-Word (OWS)' },
  { id: 'idiom', label: 'Idioms' },
  { id: 'synonym', label: 'Synonyms' },
  { id: 'antonym', label: 'Antonyms' },
];

export const VocabFlashcardsModal: React.FC<VocabFlashcardsModalProps> = ({
  uid,
  onClose,
  onProgressChanged,
}) => {
  const [category, setCategory] = useState<'all' | VocabCategory>('all');
  const [dueOnly, setDueOnly] = useState(true);
  const [starredOnly, setStarredOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [version, setVersion] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [cursorIdx, setCursorIdx] = useState(0);

  const srsMap = useMemo(() => {
    void version;
    return getAllVocabSrsStates(uid);
  }, [uid, version]);

  const summary = useMemo(() => {
    void version;
    return summarizeVocabProgress(SSC_VOCAB_DECK, uid);
  }, [uid, version]);

  const filteredCards = useMemo(() => {
    void version;
    return filterVocabDeck(SSC_VOCAB_DECK, uid, {
      category,
      dueOnly,
      starredOnly,
      searchQuery,
    });
  }, [uid, category, dueOnly, starredOnly, searchQuery, version]);

  const safeIdx = filteredCards.length > 0 ? cursorIdx % filteredCards.length : 0;
  const currentCard = filteredCards[safeIdx] ?? null;
  const currentState = currentCard ? srsMap[currentCard.id] : undefined;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (!currentCard) return;

      if (e.key === ' ') {
        e.preventDefault();
        setFlipped((v) => !v);
      } else if (e.key === '1' && flipped) {
        handleRate('again');
      } else if (e.key === '2' && flipped) {
        handleRate('good');
      } else if (e.key.toLowerCase() === 's') {
        handleToggleStar();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentCard, flipped, filteredCards.length]);

  const handleRate = (quality: SrsReviewQuality) => {
    if (!currentCard) return;
    rateVocabCard(uid, currentCard.id, quality);
    void recordDailyQuestionActivity({
      uid,
      studentName: 'Aspirant',
      subject: 'english',
      attemptedCount: 1,
      correctCount: quality === 'good' || quality === 'easy' ? 1 : 0,
      timeSec: 12,
    });
    setFlipped(false);
    setVersion((v) => v + 1);
    if (quality === 'again' || !dueOnly) {
      setCursorIdx((prev) => (filteredCards.length > 1 ? prev + 1 : 0));
    }
    onProgressChanged?.();
  };

  const handleToggleStar = () => {
    if (!currentCard) return;
    toggleVocabStar(uid, currentCard.id);
    setVersion((v) => v + 1);
    onProgressChanged?.();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="vocab-flashcards-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs overflow-y-auto"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-6 shadow-2xl space-y-4 my-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-400">
              <BookOpenCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="vocab-flashcards-title"
                className="font-display text-lg font-bold text-slate-900 dark:text-white"
              >
                PYQ Vocab Flashcards (SM-2)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                High-frequency SSC CGL OWS, Idioms &amp; Word Pairs with Hindi tricks · Space to flip
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Vocab Flashcards"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Summary Counters */}
        <div className="grid grid-cols-4 gap-2 text-xs">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0f141d] px-3 py-2">
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Due Today</div>
            <div className="font-mono text-base font-bold text-blue-700 dark:text-blue-400 tabular-nums">
              {summary.dueCount}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0f141d] px-3 py-2">
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Scheduled</div>
            <div className="font-mono text-base font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {summary.total - summary.dueCount}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0f141d] px-3 py-2">
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Mastered</div>
            <div className="font-mono text-base font-bold text-indigo-700 dark:text-indigo-400 tabular-nums">
              {summary.masteredCount}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0f141d] px-3 py-2">
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Starred ★</div>
            <div className="font-mono text-base font-bold text-amber-600 dark:text-amber-400 tabular-nums">
              {summary.starredCount}
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setCategory(t.id);
                  setCursorIdx(0);
                  setFlipped(false);
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                  category === t.id
                    ? 'bg-indigo-700 text-white'
                    : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0f141d] text-slate-700 dark:text-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setDueOnly((v) => !v);
                setCursorIdx(0);
                setFlipped(false);
              }}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                dueOnly
                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              {dueOnly ? 'Due Only' : 'All Cards'}
            </button>
            <button
              type="button"
              onClick={() => {
                setStarredOnly((v) => !v);
                setCursorIdx(0);
                setFlipped(false);
              }}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                starredOnly
                  ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              <Star className="h-3 w-3" aria-hidden="true" />
              <span>Starred</span>
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCursorIdx(0);
            }}
            placeholder="Search word, Hindi meaning, or idiom..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0f141d] pl-8 pr-3 py-2 text-xs text-slate-900 dark:text-slate-100"
          />
        </div>

        {/* Active Flashcard */}
        {!currentCard ? (
          <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-8 text-center space-y-3">
            <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {dueOnly ? 'All due vocab cards reviewed for now!' : 'No vocab cards match this filter.'}
            </p>
            <div className="flex justify-center gap-2">
              {dueOnly && (
                <button
                  type="button"
                  onClick={() => setDueOnly(false)}
                  className="rounded-lg bg-indigo-700 px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  Browse Full 48-Card Deck
                </button>
              )}
              {starredOnly && (
                <button
                  type="button"
                  onClick={() => setStarredOnly(false)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Show Unstarred Too
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div
              onClick={() => setFlipped((v) => !v)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter') setFlipped((v) => !v);
              }}
              className="rounded-2xl border-2 border-slate-200 dark:border-slate-700/80 bg-gradient-to-br from-slate-50 to-white dark:from-[#0f141d] dark:to-[#161e2e] p-6 cursor-pointer transition-colors hover:border-indigo-400 dark:hover:border-indigo-600 select-none"
            >
              <div className="flex items-center justify-between gap-2 pb-3">
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="rounded-md bg-indigo-100 dark:bg-indigo-950/70 px-2 py-0.5 font-bold uppercase text-indigo-800 dark:text-indigo-300">
                    {currentCard.category} · {currentCard.partOfSpeech}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 font-medium">
                    {currentCard.examFreqLabel}
                  </span>
                  <span className="font-mono text-slate-400 dark:text-slate-500 tabular-nums">
                    #{safeIdx + 1}/{filteredCards.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleStar();
                  }}
                  aria-label="Star for Last-Minute Revision"
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                    currentState?.starred
                      ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-amber-400'
                  }`}
                >
                  <Star
                    className={`h-3.5 w-3.5 ${currentState?.starred ? 'fill-amber-400 text-amber-500' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{currentState?.starred ? 'Starred' : 'Star'}</span>
                </button>
              </div>

              <div className="py-4 text-center space-y-2">
                <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  {currentCard.term}
                </h3>
                {!flipped && (
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-400 pt-2">
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Tap card or press Space to reveal Hindi meaning &amp; trick</span>
                  </p>
                )}
              </div>

              {flipped && (
                <div className="mt-3 border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3 text-left">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                    <div className="rounded-xl bg-white dark:bg-[#0f141d] border border-slate-200/80 dark:border-slate-800 p-3">
                      <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                        English Meaning
                      </div>
                      <div className="mt-1 font-semibold text-slate-900 dark:text-slate-100 leading-relaxed">
                        {currentCard.englishMeaning}
                      </div>
                    </div>
                    <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-800/50 p-3">
                      <div className="text-[10px] font-bold uppercase text-amber-800 dark:text-amber-300">
                        Hindi Meaning
                      </div>
                      <div className="mt-1 font-semibold text-amber-950 dark:text-amber-100 leading-relaxed">
                        {currentCard.hindiMeaning}
                      </div>
                    </div>
                  </div>

                  {currentCard.exampleSentence && (
                    <div className="rounded-xl bg-slate-50 dark:bg-[#0f141d] border border-slate-200/80 dark:border-slate-800 p-2.5 text-xs">
                      <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mr-1.5">
                        Usage:
                      </span>
                      <span className="italic text-slate-700 dark:text-slate-300">
                        &ldquo;{currentCard.exampleSentence}&rdquo;
                      </span>
                    </div>
                  )}

                  <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/25 border border-indigo-200/70 dark:border-indigo-800/50 p-3 text-xs space-y-1">
                    <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-indigo-800 dark:text-indigo-300">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      <span>Memory Trick</span>
                    </div>
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {currentCard.memoryTrick}
                    </p>
                    <p className="text-[11px] font-mono text-indigo-700 dark:text-indigo-300 pt-0.5">
                      {currentCard.synonymAntonymHint}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Swipe / SM-2 Action Row */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => handleRate('again')}
                className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-300 dark:border-red-800/70 bg-red-50 dark:bg-red-950/30 px-3 py-2.5 text-xs font-bold text-red-800 dark:text-red-200 hover:bg-red-100 dark:hover:bg-red-900/40 cursor-pointer transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Dobara Puchna</span>
              </button>
              <button
                type="button"
                onClick={() => handleRate('hard')}
                className="rounded-xl border border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/30 px-3 py-2.5 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/40 cursor-pointer transition-colors"
              >
                Hard (1d)
              </button>
              <button
                type="button"
                onClick={() => handleRate('good')}
                className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-3 py-2.5 text-xs font-bold text-white cursor-pointer transition-colors"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Yaad Ho Gaya</span>
              </button>
              <button
                type="button"
                onClick={() => handleRate('easy')}
                className="rounded-xl border border-blue-300 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 px-3 py-2.5 text-xs font-bold text-blue-800 dark:text-blue-200 hover:bg-blue-100 dark:hover:bg-blue-900/40 cursor-pointer transition-colors"
              >
                Easy (4d+)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
