import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Edit3,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {
  addQuestionsBatchWithIds,
  deleteQuestion,
  resolveReportedQueryWithOverride,
  updateQuestionVerificationStatus,
} from '../lib/firestoreService';
import {
  SUBJECT_LABELS,
  type DifficultyLevel,
  type QuestionDoc,
  type QuestionInput,
  type QuestionVerificationStatus,
  type SubjectKey,
} from '../types/exam';
import {
  isVerifiedForScoredExam,
  normalizeQuestionInputFromV2OrLegacy,
} from '../utils/questionSchema';
import { analyzePyqDataset, classifyQuestionCategory } from '../utils/sscExamIntelligence';
import { recordAdminAuditEntry } from '../utils/adminAuditTrail';
import { WipeQuestionsModal } from './WipeQuestionsModal';

interface AdminQuestionBankPanelProps {
  adminUid: string;
  adminEmail: string;
  questions: QuestionDoc[];
  onNotify: (type: 'ok' | 'err', text: string) => void;
}

type StatusFilter =
  | 'all'
  | 'needs_review'
  | 'verified'
  | 'rejected'
  | 'missing_explanation'
  | 'untagged';

const STATUS_LABEL: Record<QuestionVerificationStatus | 'default', { label: string; cls: string }> = {
  admin_verified: {
    label: 'Admin Verified',
    cls: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-300',
  },
  verified_pyq: {
    label: 'Verified PYQ',
    cls: 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800/70 dark:bg-blue-950/40 dark:text-blue-300',
  },
  ai_generated_unverified: {
    label: 'AI Unverified',
    cls: 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-300',
  },
  pending_review: {
    label: 'Pending Review',
    cls: 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-300',
  },
  rejected: {
    label: 'Rejected',
    cls: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300',
  },
  default: {
    label: 'Verified (Legacy)',
    cls: 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
};

export const AdminQuestionBankPanel: React.FC<AdminQuestionBankPanelProps> = ({
  adminUid,
  adminEmail,
  questions,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectKey>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 25;
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [bulkBusy, setBulkBusy] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<QuestionDoc | null>(null);
  const [editTopic, setEditTopic] = useState('');
  const [editDifficulty, setEditDifficulty] = useState<DifficultyLevel>('medium');
  const [editStem, setEditStem] = useState('');
  const [editOptions, setEditOptions] = useState<[string, string, string, string]>(['', '', '', '']);
  const [editCorrectIdx, setEditCorrectIdx] = useState<0 | 1 | 2 | 3>(0);
  const [editExplanation, setEditExplanation] = useState('');
  const [editTrick, setEditTrick] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showJsonImport, setShowJsonImport] = useState(false);
  const [jsonDraft, setJsonDraft] = useState('');
  const [importing, setImporting] = useState(false);
  const [showWipeModal, setShowWipeModal] = useState(false);

  const openEditModal = (q: QuestionDoc) => {
    setEditingQuestion(q);
    setEditTopic(q.topic || '');
    setEditDifficulty(q.difficulty || 'medium');
    setEditStem(q.questionEn || '');
    setEditOptions([...q.optionsEn] as [string, string, string, string]);
    setEditCorrectIdx(q.correctIndex ?? 0);
    setEditExplanation(q.explanationEn || '');
    setEditTrick(q.shortTrick || '');
  };

  const handleSaveInlineEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion) return;
    setSavingEdit(true);
    try {
      await resolveReportedQueryWithOverride({
        questionId: editingQuestion.id,
        updatedBy: adminEmail || adminUid,
        override: {
          subject: editingQuestion.subject,
          topic: editTopic.trim() || 'General',
          difficulty: editDifficulty,
          questionEn: editStem.trim(),
          ...(editingQuestion.questionHi ? { questionHi: editingQuestion.questionHi } : {}),
          optionsEn: editOptions.map((o) => o.trim()) as [string, string, string, string],
          ...(editingQuestion.optionsHi ? { optionsHi: editingQuestion.optionsHi } : {}),
          correctIndex: editCorrectIdx,
          ...(editExplanation.trim() ? { explanationEn: editExplanation.trim() } : {}),
          ...(editingQuestion.explanationHi ? { explanationHi: editingQuestion.explanationHi } : {}),
          ...(editTrick.trim() ? { shortTrick: editTrick.trim() } : {}),
        },
        adminNotes: 'Inline edit from Admin Question Bank',
      });
      onNotify('ok', `Updated question "${editingQuestion.id}" cleanly.`);
      setEditingQuestion(null);
    } catch (err) {
      onNotify('err', err instanceof Error ? err.message : 'Failed to save question edit.');
    } finally {
      setSavingEdit(false);
    }
  };

  const pyqReport = useMemo(() => analyzePyqDataset(questions), [questions]);
  const [showPyqBreakdown, setShowPyqBreakdown] = useState(false);

  const stats = useMemo(() => {
    let verified = 0;
    let needsReview = 0;
    let rejected = 0;
    for (const q of questions) {
      if (q.verificationStatus === 'rejected') rejected += 1;
      else if (
        q.verificationStatus === 'ai_generated_unverified' ||
        q.verificationStatus === 'pending_review'
      ) {
        needsReview += 1;
      } else if (isVerifiedForScoredExam(q)) {
        verified += 1;
      }
    }
    return { total: questions.length, verified, needsReview, rejected };
  }, [questions]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return questions.filter((q) => {
      if (subjectFilter !== 'all' && q.subject !== subjectFilter) return false;
      if (statusFilter === 'needs_review') {
        if (
          q.verificationStatus !== 'ai_generated_unverified' &&
          q.verificationStatus !== 'pending_review'
        ) {
          return false;
        }
      } else if (statusFilter === 'verified') {
        if (!isVerifiedForScoredExam(q)) return false;
      } else if (statusFilter === 'rejected') {
        if (q.verificationStatus !== 'rejected') return false;
      } else if (statusFilter === 'missing_explanation') {
        if (q.explanationEn && q.explanationEn.trim().length > 0) return false;
      } else if (statusFilter === 'untagged') {
        if (q.microTopicId && q.microTopicId.trim().length > 0) return false;
      }
      if (!needle) return true;
      return (
        q.questionEn.toLowerCase().includes(needle) ||
        (q.questionHi ?? '').toLowerCase().includes(needle) ||
        q.topic.toLowerCase().includes(needle) ||
        q.id.toLowerCase().includes(needle)
      );
    });
  }, [questions, search, subjectFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageQuestions = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const selectedList = Object.keys(selectedIds).filter((id) => selectedIds[id]);

  const handleBulkStatus = async (nextStatus: 'admin_verified' | 'rejected') => {
    if (selectedList.length === 0 || bulkBusy) return;
    setBulkBusy(true);
    try {
      for (const qId of selectedList) {
        await updateQuestionVerificationStatus({
          questionId: qId,
          verificationStatus: nextStatus,
          verifiedBy: adminEmail || adminUid,
        });
      }
      recordAdminAuditEntry({
        action: 'bulk_action',
        actor: adminEmail || adminUid,
        targetId: `${selectedList.length} questions`,
        summary: `Bulk updated ${selectedList.length} questions to ${nextStatus}`,
      });
      setSelectedIds({});
      onNotify(
        'ok',
        `Bulk updated ${selectedList.length} question(s) to ${nextStatus === 'admin_verified' ? 'Admin Verified' : 'Rejected'}.`
      );
    } catch (err) {
      onNotify('err', err instanceof Error ? err.message : 'Bulk status update failed.');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleSetStatus = async (
    q: QuestionDoc,
    nextStatus: 'admin_verified' | 'rejected'
  ) => {
    setBusyId(q.id);
    try {
      await updateQuestionVerificationStatus({
        questionId: q.id,
        verificationStatus: nextStatus,
        verifiedBy: adminEmail || adminUid,
      });
      onNotify(
        'ok',
        nextStatus === 'admin_verified'
          ? `Approved "${q.id}" — eligible for official Tier-I/II scored exams.`
          : `Marked "${q.id}" as Rejected — excluded from all exams and student search.`
      );
    } catch (err) {
      onNotify('err', err instanceof Error ? err.message : 'Failed to update question status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (q: QuestionDoc) => {
    setBusyId(q.id);
    try {
      await deleteQuestion(q.id);
      onNotify('ok', `Hard-deleted question "${q.id}" from active storage.`);
    } catch (err) {
      onNotify('err', err instanceof Error ? err.message : 'Failed to delete question.');
    } finally {
      setBusyId(null);
    }
  };

  const handleBulkJsonImport = async () => {
    if (!jsonDraft.trim()) {
      onNotify('err', 'Paste a JSON array of questions first.');
      return;
    }
    setImporting(true);
    try {
      const rawParsed: unknown = JSON.parse(jsonDraft);
      const rows = Array.isArray(rawParsed) ? rawParsed : [rawParsed];
      const validQuestions: QuestionInput[] = [];
      let skippedCount = 0;
      for (const row of rows) {
        const normalized = normalizeQuestionInputFromV2OrLegacy(row);
        if (normalized.item) {
          validQuestions.push({
            ...normalized.item,
            verificationStatus: normalized.item.verificationStatus ?? 'admin_verified',
          });
        } else {
          skippedCount += 1;
        }
      }
      if (validQuestions.length === 0) {
        onNotify(
          'err',
          'No valid questions found. Every question requires 4 distinct options and a valid correctIndex (0–3).'
        );
        return;
      }
      const res = await addQuestionsBatchWithIds(validQuestions, adminUid);
      setJsonDraft('');
      setShowJsonImport(false);
      onNotify(
        'ok',
        `Imported ${res.ids.length} verified question(s) into the Question Bank${skippedCount > 0 ? ` (${skippedCount} invalid row(s) skipped)` : ''}.`
      );
    } catch (err) {
      onNotify('err', err instanceof Error ? err.message : 'Bulk JSON import failed.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              Academic Quality Gate
            </p>
            <h2 className="mt-0.5 font-display text-lg font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <Database className="h-4 w-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
              <span>Question Bank &amp; Verification Review Queue</span>
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 max-w-2xl">
              Only verified questions enter official SSC CGL Tier-I &amp; Tier-II mocks. Approve or reject AI-generated questions here, import validated JSON batches, or hard-delete obsolete items.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowJsonImport((v) => !v)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#18202c] px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
              <span>{showJsonImport ? 'Close JSON Import' : 'Bulk JSON Import'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowWipeModal(true)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-rose-300 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/30 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Wipe Bank</span>
            </button>
          </div>
        </div>

        {/* Summary Metrics */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0f1520] px-4 py-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Total Live</div>
            <div className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white tabular-nums">
              {stats.total}
            </div>
          </div>
          <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 px-4 py-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Exam-Eligible Verified
            </div>
            <div className="mt-1 font-display text-xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {stats.verified}
            </div>
          </div>
          <div className="rounded-xl border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 px-4 py-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              Needs Admin Review
            </div>
            <div className="mt-1 font-display text-xl font-bold text-amber-700 dark:text-amber-400 tabular-nums">
              {stats.needsReview}
            </div>
          </div>
          <div className="rounded-xl border border-rose-200/80 dark:border-rose-900/50 bg-rose-50/50 dark:bg-rose-950/20 px-4 py-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-400">
              Rejected / Excluded
            </div>
            <div className="mt-1 font-display text-xl font-bold text-rose-700 dark:text-rose-400 tabular-nums">
              {stats.rejected}
            </div>
          </div>
        </div>

        {/* Honest Empirical PYQ & Distribution Analysis */}
        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0f1520] px-4 py-3 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-slate-700 dark:text-slate-300 font-medium">
              {pyqReport.scopeNote}
            </span>
            <button
              type="button"
              onClick={() => setShowPyqBreakdown((v) => !v)}
              className="text-blue-700 dark:text-blue-400 font-semibold hover:underline cursor-pointer shrink-0"
            >
              {showPyqBreakdown ? 'Hide PYQ Breakdown' : 'View Year & Topic Coverage'}
            </button>
          </div>
          {showPyqBreakdown && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-slate-200 dark:border-slate-800 pt-2.5">
              <div>
                <div className="text-[11px] font-semibold text-slate-500 mb-1">Year / Tag Coverage</div>
                <div className="flex flex-wrap gap-1.5">
                  {pyqReport.yearBreakdown.slice(0, 6).map((y) => (
                    <span
                      key={y.year}
                      className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] px-2 py-0.5 text-[11px] font-mono"
                    >
                      {y.year}: {y.count}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-slate-500 mb-1">Top Active Topics</div>
                <div className="flex flex-wrap gap-1.5">
                  {pyqReport.topTopics.slice(0, 6).map((tp) => (
                    <span
                      key={`${tp.subject}_${tp.topic}`}
                      className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] px-2 py-0.5 text-[11px]"
                    >
                      {tp.topic} ({tp.count})
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {showJsonImport && (
          <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 p-4 space-y-3">
            <div className="text-xs font-semibold text-slate-900 dark:text-white">
              Bulk Import Validated Question JSON Array
            </div>
            <textarea
              rows={5}
              value={jsonDraft}
              onChange={(e) => setJsonDraft(e.target.value)}
              placeholder='[{"subject":"quant","topic":"Percentage","difficulty":"medium","questionEn":"...","optionsEn":["A","B","C","D"],"correctIndex":1,"explanationEn":"..."}]'
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] p-3 font-mono text-xs text-slate-900 dark:text-slate-100"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowJsonImport(false)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={importing}
                onClick={() => void handleBulkJsonImport()}
                className="rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
              >
                {importing ? 'Validating & Saving...' : 'Validate & Import'}
              </button>
            </div>
          </div>
        )}

        {/* Filter Bar */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by question stem (EN/HI), topic, or ID..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>
          <select
            aria-label="Filter by subject"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value as 'all' | SubjectKey)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-100"
          >
            <option value="all">All Subjects</option>
            {(['quant', 'reasoning', 'english', 'ga'] as const).map((sub) => (
              <option key={sub} value={sub}>
                {SUBJECT_LABELS[sub].short}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by verification status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-100"
          >
            <option value="all">All Statuses ({stats.total})</option>
            <option value="needs_review">Needs Review ({stats.needsReview})</option>
            <option value="verified">Exam-Eligible Verified ({stats.verified})</option>
            <option value="rejected">Rejected ({stats.rejected})</option>
            <option value="missing_explanation">Missing Explanation</option>
            <option value="untagged">Untagged Canonical Micro-Topic</option>
          </select>
        </div>

        {/* Question List & Bulk Toolbar */}
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
            No questions match the current filter.
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-medium text-slate-500 dark:text-slate-400">
                Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(filtered.length, safePage * PAGE_SIZE)} of{' '}
                {filtered.length} matching question(s)
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const next: Record<string, boolean> = { ...selectedIds };
                    pageQuestions.forEach((pq) => {
                      next[pq.id] = true;
                    });
                    setSelectedIds(next);
                  }}
                  className="rounded border border-slate-300 dark:border-slate-700 px-2 py-1 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Select Page
                </button>
                {selectedList.length > 0 && (
                  <>
                    <button
                      type="button"
                      disabled={bulkBusy}
                      onClick={() => void handleBulkStatus('admin_verified')}
                      className="rounded bg-emerald-700 px-2.5 py-1 font-semibold text-white cursor-pointer disabled:opacity-50"
                    >
                      Approve ({selectedList.length})
                    </button>
                    <button
                      type="button"
                      disabled={bulkBusy}
                      onClick={() => void handleBulkStatus('rejected')}
                      className="rounded border border-amber-400 bg-amber-50 dark:bg-amber-950/30 px-2.5 py-1 font-semibold text-amber-800 dark:text-amber-300 cursor-pointer disabled:opacity-50"
                    >
                      Reject ({selectedList.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedIds({})}
                      className="rounded border border-slate-300 dark:border-slate-700 px-2 py-1 text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      Clear
                    </button>
                  </>
                )}
              </div>
            </div>
            {pageQuestions.map((q) => {
              const badge = STATUS_LABEL[q.verificationStatus ?? 'default'];
              const isBusy = busyId === q.id;
              return (
                <article
                  key={q.id}
                  className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0f1520] p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedIds[q.id])}
                        onChange={(e) =>
                          setSelectedIds((prev) => ({ ...prev, [q.id]: e.target.checked }))
                        }
                        aria-label={`Select ${q.id}`}
                        className="h-3.5 w-3.5 accent-blue-700 cursor-pointer"
                      />
                      <span className="font-mono font-semibold text-slate-500 dark:text-slate-400">
                        {q.id}
                      </span>
                      <span className="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] px-2 py-0.5 font-semibold text-slate-700 dark:text-slate-200">
                        {SUBJECT_LABELS[q.subject].short}
                      </span>
                      <span className="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] px-2 py-0.5 text-slate-600 dark:text-slate-300">
                        {q.topic}
                      </span>
                      <span className={`rounded border px-2 py-0.5 font-semibold ${badge.cls}`}>
                        {badge.label}
                      </span>
                      <span className="rounded border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-300">
                        {classifyQuestionCategory(q)}
                      </span>
                      {q.verifiedBy && (
                        <span className="text-[10px] text-slate-400">
                          by {q.verifiedBy}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(q)}
                        aria-label={`Edit ${q.id}`}
                        className="inline-flex items-center gap-1 rounded-md border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 px-2.5 py-1 text-[11px] font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-100 cursor-pointer"
                      >
                        <Edit3 className="h-3 w-3" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      {q.verificationStatus !== 'admin_verified' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleSetStatus(q, 'admin_verified')}
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-700 hover:bg-emerald-800 px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-50 cursor-pointer"
                        >
                          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                          <span>Approve</span>
                        </button>
                      )}
                      {q.verificationStatus !== 'rejected' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleSetStatus(q, 'rejected')}
                          className="inline-flex items-center gap-1 rounded-md border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-100 disabled:opacity-50 cursor-pointer"
                        >
                          <XCircle className="h-3 w-3" aria-hidden="true" />
                          <span>Reject</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDelete(q)}
                        aria-label={`Delete ${q.id}`}
                        className="inline-flex items-center gap-1 rounded-md border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/30 px-2 py-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                    {q.questionEn}
                  </p>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 text-[11px]">
                    {q.optionsEn.map((opt, idx) => (
                      <div
                        key={idx}
                        className={`rounded-md border px-2.5 py-1.5 flex items-center gap-1.5 ${
                          idx === q.correctIndex
                            ? 'border-emerald-300 bg-emerald-50/70 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200 font-semibold'
                            : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111A2E] text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {idx === q.correctIndex && (
                          <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        )}
                        <span className="font-mono font-bold">{['A', 'B', 'C', 'D'][idx]}.</span>
                        <span className="truncate">{opt}</span>
                      </div>
                    ))}
                  </div>
                  {!q.explanationEn?.trim() && (
                    <p className="inline-flex items-center gap-1 text-[11px] text-amber-700 dark:text-amber-400">
                      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                      <span>Missing detailed explanation</span>
                    </p>
                  )}
                </article>
              );
            })}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2 text-xs">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                  Page {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {editingQuestion && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Question"
        >
          <form
            onSubmit={handleSaveInlineEdit}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 space-y-3 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Edit Question ({editingQuestion.id})
              </h3>
              <button
                type="button"
                onClick={() => setEditingQuestion(null)}
                aria-label="Close edit modal"
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Topic</label>
                <input
                  type="text"
                  value={editTopic}
                  onChange={(e) => setEditTopic(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Difficulty</label>
                <select
                  value={editDifficulty}
                  onChange={(e) => setEditDifficulty(e.target.value as DifficultyLevel)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-2.5 py-1.5"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Correct Option</label>
                <select
                  value={editCorrectIdx}
                  onChange={(e) => setEditCorrectIdx(Number(e.target.value) as 0 | 1 | 2 | 3)}
                  className="w-full rounded-lg border border-emerald-400 dark:border-emerald-700 bg-white dark:bg-[#0B1020] px-2.5 py-1.5 font-semibold"
                >
                  <option value={0}>Option A</option>
                  <option value={1}>Option B</option>
                  <option value={2}>Option C</option>
                  <option value={3}>Option D</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Question Stem (English)</label>
              <textarea
                rows={3}
                value={editStem}
                onChange={(e) => setEditStem(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] p-2.5"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(['A', 'B', 'C', 'D'] as const).map((ltr, idx) => (
                <div key={ltr}>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Option {ltr}</label>
                  <input
                    type="text"
                    value={editOptions[idx]}
                    onChange={(e) => {
                      const next = [...editOptions] as [string, string, string, string];
                      next[idx] = e.target.value;
                      setEditOptions(next);
                    }}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-2.5 py-1.5"
                  />
                </div>
              ))}
            </div>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Explanation (English)</label>
              <textarea
                rows={2}
                value={editExplanation}
                onChange={(e) => setEditExplanation(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] p-2.5"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Short Trick (Optional)</label>
              <input
                type="text"
                value={editTrick}
                onChange={(e) => setEditTrick(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-2.5 py-1.5"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingQuestion(null)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="rounded-lg bg-emerald-700 hover:bg-emerald-800 px-4 py-2 font-semibold text-white cursor-pointer disabled:opacity-50"
              >
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      <WipeQuestionsModal
        open={showWipeModal}
        liveQuestionCount={questions.length}
        onClose={() => setShowWipeModal(false)}
        onWiped={(deletedCount) => {
          setShowWipeModal(false);
          onNotify('ok', `Hard-deleted ${deletedCount} question(s) from the Question Bank.`);
        }}
        onError={(msg) => onNotify('err', msg)}
      />
    </div>
  );
};
