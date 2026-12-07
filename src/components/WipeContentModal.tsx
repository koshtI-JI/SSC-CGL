import React, { useEffect, useState } from 'react';
import { AlertTriangle, ShieldAlert, Trash2, X } from 'lucide-react';
import { wipeAllQuestionsAndMocks } from '../lib/firestoreService';

export type WipeContentScope = 'questions' | 'mocks' | 'all';

export interface WipeContentResult {
  scope: WipeContentScope;
  questionsDeleted: number;
  dynamicQuestionsDeleted: number;
  mocksDeleted: number;
  builtInQuestionsHidden: boolean;
  builtInMocksHidden: boolean;
}

interface WipeContentModalProps {
  open: boolean;
  scope: WipeContentScope;
  cloudQuestionCount?: number;
  builtInQuestionCount?: number;
  cloudMockCount?: number;
  builtInMockCount?: number;
  onClose: () => void;
  onCompleted: (result: WipeContentResult) => void;
  onError: (msg: string) => void;
}

const SCOPE_META: Record<
  WipeContentScope,
  {
    title: string;
    subtitle: string;
    phrase: string;
    confirmLabel: string;
    buttonText: string;
  }
> = {
  questions: {
    title: 'Remove All Question Bank Questions',
    subtitle: 'Wipes Cloud + AI Dynamic questions & clears built-in offline bank',
    phrase: 'REMOVE QUESTIONS',
    confirmLabel: 'I understand all Question Bank questions will be cleared until I add my own.',
    buttonText: 'Remove All Questions',
  },
  mocks: {
    title: 'Remove All Mock Tests',
    subtitle: 'Wipes Cloud Cohort Mocks, clears 42 built-in offline mocks & pauses auto-daily mocks',
    phrase: 'REMOVE MOCKS',
    confirmLabel: 'I understand all Mock Tests will be cleared until I create my own.',
    buttonText: 'Remove All Mock Tests',
  },
  all: {
    title: 'Remove All Mock Tests & Question Bank',
    subtitle: 'Complete clean slate (0 Mock Tests · 0 Questions) so you can upload your own',
    phrase: 'REMOVE ALL',
    confirmLabel: 'I want a clean slate — remove every Mock Test and every Question Bank item.',
    buttonText: 'Remove Everything Now',
  },
};

export const WipeContentModal: React.FC<WipeContentModalProps> = ({
  open,
  scope,
  cloudQuestionCount,
  builtInQuestionCount,
  cloudMockCount,
  builtInMockCount,
  onClose,
  onCompleted,
  onError,
}) => {
  const [acknowledged, setAcknowledged] = useState(false);
  const [hideBuiltIn, setHideBuiltIn] = useState(true);
  const [typedPhrase, setTypedPhrase] = useState('');
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setAcknowledged(false);
      setHideBuiltIn(true);
      setTypedPhrase('');
      setLocalError(null);
    }
  }, [open, scope]);

  if (!open) return null;

  const meta = SCOPE_META[scope];
  const canConfirm = acknowledged && typedPhrase.trim().toUpperCase() === meta.phrase && !busy;

  const handleClose = () => {
    if (busy) return;
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canConfirm) return;
    setBusy(true);
    setLocalError(null);
    try {
      const clearQuestions = scope === 'questions' || scope === 'all';
      const clearMocks = scope === 'mocks' || scope === 'all';
      const res = await wipeAllQuestionsAndMocks({
        clearQuestions,
        clearMocks,
        disableBuiltInQuestions: clearQuestions && hideBuiltIn,
        disableBuiltInMocks: clearMocks && hideBuiltIn,
      });
      if (res.error) {
        onError(res.error);
      }
      onCompleted({
        scope,
        questionsDeleted: res.questionsDeleted,
        dynamicQuestionsDeleted: res.dynamicQuestionsDeleted,
        mocksDeleted: res.mocksDeleted,
        builtInQuestionsHidden: clearQuestions && hideBuiltIn,
        builtInMocksHidden: clearMocks && hideBuiltIn,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to clear selected content.';
      setLocalError(msg);
      onError(msg);
    } finally {
      setBusy(false);
    }
  };

  const showQuestions = scope === 'questions' || scope === 'all';
  const showMocks = scope === 'mocks' || scope === 'all';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wipe-content-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-2xl border border-rose-300 dark:border-rose-800/80 bg-white dark:bg-[#111A2E] p-5 sm:p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3
                id="wipe-content-modal-title"
                className="font-display text-base font-bold text-slate-950 dark:text-white"
              >
                {meta.title}
              </h3>
              <p className="text-[11px] font-medium text-rose-700 dark:text-rose-400">
                {meta.subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleClose}
            aria-label="Close remove content dialog"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-40"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 p-3.5 text-xs text-rose-950 dark:text-rose-100 space-y-2">
          <div className="flex items-center gap-1.5 font-bold">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
            <span>What gets removed right now</span>
          </div>
          <ul className="list-disc pl-5 space-y-1 text-[11px] leading-relaxed">
            {showQuestions && (
              <li>
                Deletes{' '}
                {typeof cloudQuestionCount === 'number' ? (
                  <span className="font-mono font-bold">{cloudQuestionCount}</span>
                ) : (
                  'all'
                )}{' '}
                cloud/AI Question Bank items and clears{' '}
                {typeof builtInQuestionCount === 'number' ? (
                  <span className="font-mono font-bold">{builtInQuestionCount}</span>
                ) : (
                  'all'
                )}{' '}
                built-in offline questions.
              </li>
            )}
            {showMocks && (
              <li>
                Deletes{' '}
                {typeof cloudMockCount === 'number' ? (
                  <span className="font-mono font-bold">{cloudMockCount}</span>
                ) : (
                  'all'
                )}{' '}
                Firestore Cohort Mock Tests, clears{' '}
                {typeof builtInMockCount === 'number' ? (
                  <span className="font-mono font-bold">{builtInMockCount}</span>
                ) : (
                  'all'
                )}{' '}
                built-in offline mocks, and pauses Daily Auto-Mock generation.
              </li>
            )}
            <li>
              <strong>Safe:</strong> Student accounts, login credentials, past exam results, and XP are{' '}
              <strong>never deleted</strong>.
            </li>
            <li>
              You can add your own custom questions &amp; mock tests immediately — or click{' '}
              <strong>Restore Built-In</strong> anytime later.
            </li>
          </ul>
        </div>

        <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1020] p-3 text-xs text-slate-800 dark:text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={hideBuiltIn}
            onChange={(e) => setHideBuiltIn(e.target.checked)}
            disabled={busy}
            className="mt-0.5 h-4 w-4 rounded accent-blue-700"
          />
          <span className="leading-snug">
            <strong>Also hide built-in offline bank</strong> (Recommended — sets total count to{' '}
            <span className="font-mono font-bold">0</span> for both Admin &amp; Students across devices).
          </span>
        </label>

        <label className="flex items-start gap-2.5 rounded-lg border border-rose-200/80 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/15 p-3 text-xs text-slate-900 dark:text-slate-100 cursor-pointer">
          <input
            type="checkbox"
            checked={acknowledged}
            onChange={(e) => setAcknowledged(e.target.checked)}
            disabled={busy}
            className="mt-0.5 h-4 w-4 rounded accent-rose-600"
          />
          <span className="leading-snug">{meta.confirmLabel}</span>
        </label>

        <div className="space-y-1.5">
          <label
            htmlFor="wipe-content-phrase-input"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Type <span className="font-mono font-bold text-rose-700 dark:text-rose-400">{meta.phrase}</span> to confirm
          </label>
          <input
            id="wipe-content-phrase-input"
            type="text"
            value={typedPhrase}
            onChange={(e) => setTypedPhrase(e.target.value)}
            disabled={busy}
            placeholder={meta.phrase}
            autoComplete="off"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 font-mono text-xs font-bold tracking-wide text-slate-900 dark:text-white focus:border-rose-500 focus:outline-none"
          />
        </div>

        {localError && (
          <p className="rounded-lg border border-rose-300 bg-rose-50 dark:bg-rose-950/40 dark:border-rose-800 px-3 py-2 text-xs text-rose-800 dark:text-rose-200">
            {localError}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={handleClose}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canConfirm}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 px-4 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{busy ? 'Removing...' : meta.buttonText}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
