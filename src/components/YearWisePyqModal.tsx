import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Clock, FileCheck2, Play, X } from 'lucide-react';
import {
  loadLocalMockManifest,
  subscribeBuiltInContentSuppression,
} from '../lib/questionService';
import type { MockTestDoc } from '../types/exam';

interface YearWisePyqModalProps {
  onClose: () => void;
  onStartPaper: (paper: MockTestDoc) => void;
}

const YEARS = ['all', '2025', '2024', '2023', '2022'] as const;
type YearFilter = (typeof YEARS)[number];
type TierFilter = 'all' | 'tier1' | 'tier2';

function extractYearFromMock(mock: MockTestDoc): string {
  const src = `${mock.topicTag || ''} ${mock.title || ''}`;
  const m = src.match(/\b(202[2-5])\b/);
  return m ? m[1] : '2024';
}

export const YearWisePyqModal: React.FC<YearWisePyqModalProps> = ({
  onClose,
  onStartPaper,
}) => {
  const [papers, setPapers] = useState<MockTestDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [yearFilter, setYearFilter] = useState<YearFilter>('all');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const [t1, t2] = await Promise.all([
          loadLocalMockManifest('tier1'),
          loadLocalMockManifest('tier2'),
        ]);
        const combined = [...t1, ...t2].filter((m) => m.subjectScope === 'full');
        // Prioritize explicit "Year-Wise PYQ" shift papers first, then year-tagged full mocks
        combined.sort((a, b) => {
          const aExact = /year-wise pyq/i.test(a.topicTag || '') ? 0 : 1;
          const bExact = /year-wise pyq/i.test(b.topicTag || '') ? 0 : 1;
          if (aExact !== bExact) return aExact - bExact;
          return Number(extractYearFromMock(b)) - Number(extractYearFromMock(a));
        });
        if (mounted) {
          setPapers(combined);
        }
      } catch {
        if (mounted) setPapers([]);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    void load();
    const unsub = subscribeBuiltInContentSuppression(() => {
      void load();
    });
    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  const filtered = useMemo(() => {
    return papers.filter((p) => {
      if (tierFilter !== 'all' && (p.examTier || 'tier1') !== tierFilter) return false;
      if (yearFilter !== 'all' && extractYearFromMock(p) !== yearFilter) return false;
      return true;
    });
  }, [papers, tierFilter, yearFilter]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="year-wise-pyq-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 sm:p-5 backdrop-blur-xs"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111722] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <div>
            <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
              Official Pattern Shift Archive
            </p>
            <h2
              id="year-wise-pyq-title"
              className="mt-0.5 font-display text-lg font-bold text-slate-950 dark:text-white"
            >
              Year-Wise SSC CGL Previous Year Papers (2022–2025)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Full-length Tier-I (100 Qs · 200 Marks) &amp; Tier-II Paper-I (130 Qs · 390 Marks) shift papers in real TCS iON interface.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Year-Wise Papers"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0d121c] px-5 py-3">
          <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 p-1">
            {YEARS.map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setYearFilter(yr)}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  yearFilter === yr
                    ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {yr === 'all' ? 'All Years' : yr}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 p-1">
            {(
              [
                { id: 'all', label: 'All Tiers' },
                { id: 'tier1', label: 'Tier-I (200)' },
                { id: 'tier2', label: 'Tier-II (390)' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTierFilter(t.id)}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tierFilter === t.id
                    ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Papers List */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
              Loading authentic year-wise SSC CGL papers...
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No papers match the selected Year &amp; Tier filter. Switch to &quot;All Years&quot; to browse the complete archive.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {filtered.map((paper) => {
                const yr = extractYearFromMock(paper);
                const isT2 = paper.examTier === 'tier2';
                const maxMarks = (paper.questionCount || paper.questionIds.length || (isT2 ? 130 : 100)) * paper.positiveMarks;
                return (
                  <div
                    key={paper.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151c29] p-4 transition-colors hover:border-blue-400 dark:hover:border-blue-500/60"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                          {yr}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{isT2 ? 'Tier-II Paper-I' : 'Tier-I Full Exam'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{maxMarks} Marks</span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-950 dark:text-white leading-snug">
                        {paper.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <FileCheck2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          {paper.questionCount || paper.questionIds.length} Qs
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          {paper.durationMinutes} min
                        </span>
                        <span>
                          +{paper.positiveMarks} / −{paper.negativeMarks}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onStartPaper(paper);
                      }}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer transition-colors"
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Start Full Paper</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0d121c] px-5 py-3 text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
            <CalendarDays className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            {filtered.length} full official-pattern papers ready offline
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
