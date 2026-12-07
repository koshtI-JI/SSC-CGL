import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  BookmarkCheck,
  Calculator,
  FileText,
  HelpCircle,
  Search,
  StickyNote,
  Users,
  X,
} from 'lucide-react';
import type { MockTestDoc, QuestionDoc, RevisionItemDoc, SubjectKey } from '../types/exam';
import type { SyllabusNoteDoc } from '../utils/syllabusTaxonomy';
import type { GroupRoomDoc } from '../utils/groupTestEngine';
import {
  searchGlobalStudyItems,
  type GlobalSearchCategory,
  type GlobalSearchMatch,
  type GlobalSearchTierFilter,
} from '../utils/sessionAndOverrides';

interface GlobalSearchModalProps {
  open: boolean;
  initialQuery?: string;
  onClose: () => void;
  tests: MockTestDoc[];
  revisionItems: RevisionItemDoc[];
  questionsMap?: Record<string, QuestionDoc>;
  questionsList?: QuestionDoc[];
  notes?: SyllabusNoteDoc[];
  groupRooms?: GroupRoomDoc[];
  onSelectMock: (test: MockTestDoc) => void;
  onSelectSyllabusTopic: (subject: SubjectKey, title: string, microTopicId?: string) => void;
  onOpenRevisionVault: () => void;
  onOpenFormulaSheet?: () => void;
  onOpenGroupExams?: () => void;
}

const CATEGORY_TABS: Array<{ id: GlobalSearchCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'syllabus', label: 'Syllabus' },
  { id: 'mock', label: 'Mocks' },
  { id: 'question', label: 'Questions' },
  { id: 'formula', label: 'Formulas' },
  { id: 'note', label: 'Notes' },
  { id: 'vault', label: 'Vault' },
  { id: 'group', label: 'Groups' },
];

export function GlobalSearchModal({
  open,
  initialQuery = '',
  onClose,
  tests,
  revisionItems,
  questionsMap,
  questionsList,
  notes,
  groupRooms,
  onSelectMock,
  onSelectSyllabusTopic,
  onOpenRevisionVault,
  onOpenFormulaSheet,
  onOpenGroupExams,
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState(initialQuery);
  const [categoryFilter, setCategoryFilter] = useState<GlobalSearchCategory>('all');
  const [tierFilter, setTierFilter] = useState<GlobalSearchTierFilter>('all');
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectKey>('all');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setCategoryFilter('all');
      setTierFilter('all');
      setSubjectFilter('all');
      return;
    }
    if (initialQuery) {
      setQuery(initialQuery);
    }
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 40);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, initialQuery, onClose]);

  const matches = useMemo(
    () =>
      searchGlobalStudyItems({
        query,
        tests,
        revisionItems,
        questionsMap,
        questionsList,
        notes,
        groupRooms,
        categoryFilter,
        tierFilter,
        subjectFilter,
        limitPerKind: categoryFilter === 'all' ? 5 : 15,
      }),
    [
      query,
      tests,
      revisionItems,
      questionsMap,
      questionsList,
      notes,
      groupRooms,
      categoryFilter,
      tierFilter,
      subjectFilter,
    ]
  );

  if (!open) return null;

  const handleSelect = (match: GlobalSearchMatch) => {
    onClose();
    if (match.kind === 'mock') {
      onSelectMock(match.test);
    } else if (match.kind === 'syllabus') {
      onSelectSyllabusTopic(match.subject, match.title.replace(/\s*\([^)]*\)\s*$/, ''), match.microTopicId);
    } else if (match.kind === 'question') {
      onSelectSyllabusTopic(match.subject, match.topic);
    } else if (match.kind === 'note') {
      onSelectSyllabusTopic(match.subject, match.title, match.microTopicId);
    } else if (match.kind === 'formula') {
      if (onOpenFormulaSheet) onOpenFormulaSheet();
      else onSelectSyllabusTopic(match.subject, match.topic);
    } else if (match.kind === 'group') {
      if (onOpenGroupExams) onOpenGroupExams();
    } else {
      onOpenRevisionVault();
    }
  };

  const renderIcon = (kind: GlobalSearchMatch['kind']) => {
    switch (kind) {
      case 'mock':
        return <FileText className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />;
      case 'syllabus':
        return <BookOpen className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />;
      case 'question':
        return <HelpCircle className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />;
      case 'note':
        return <StickyNote className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />;
      case 'formula':
        return <Calculator className="h-4 w-4 text-violet-600 dark:text-violet-400" aria-hidden="true" />;
      case 'group':
        return <Users className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />;
      default:
        return <BookmarkCheck className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />;
    }
  };

  const actionLabel = (kind: GlobalSearchMatch['kind']): string => {
    switch (kind) {
      case 'mock':
        return 'Launch Mock';
      case 'syllabus':
        return 'Open Topic';
      case 'question':
        return 'Practice Topic';
      case 'note':
        return 'Read Note';
      case 'formula':
        return 'Formula Sheet';
      case 'group':
        return 'Group Room';
      default:
        return 'Open Vault';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 p-4 pt-12 sm:pt-20 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Unified Global Search"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E1629] shadow-2xl">
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 px-4 py-3.5">
          <Search className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search syllabus (EN/हिन्दी), questions, formulas, notes, mocks, vault..."
            aria-label="Search syllabus, questions, formulas, notes, mocks, and vault"
            className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close global search"
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Unified Filter Bar: Category + Tier + Subject */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#10141c] px-4 py-2">
          <div className="flex items-center gap-1 overflow-x-auto">
            {CATEGORY_TABS.map((tab) => {
              const active = categoryFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <select
              aria-label="Filter by exam tier"
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value as GlobalSearchTierFilter)}
              className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181f2c] px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200"
            >
              <option value="all">All Tiers</option>
              <option value="tier1">Tier-I</option>
              <option value="tier2">Tier-II</option>
            </select>
            <select
              aria-label="Filter by subject"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value as 'all' | SubjectKey)}
              className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181f2c] px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200"
            >
              <option value="all">All Subjects</option>
              <option value="quant">Quant</option>
              <option value="reasoning">Reasoning</option>
              <option value="english">English</option>
              <option value="ga">GA / GK</option>
            </select>
          </div>
        </div>

        {/* Results */}
        <div className="max-h-[56vh] overflow-y-auto p-3 space-y-1">
          {matches.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No matching syllabus topics, questions, notes, formulas, or mocks found.
            </div>
          ) : (
            matches.map((match) => (
              <button
                key={match.id}
                type="button"
                onClick={() => handleSelect(match)}
                className="w-full flex items-start gap-3 rounded-lg border border-transparent hover:border-slate-200 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/70 px-3 py-2.5 text-left transition-colors cursor-pointer"
              >
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                  {renderIcon(match.kind)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                    {match.title}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {match.subtitle}
                  </p>
                </div>
                <span className="shrink-0 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  {actionLabel(match.kind)}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
