import React, { useEffect, useState } from 'react';
import { CalendarDays, Gift, Save, Sparkles, X } from 'lucide-react';
import {
  DEFAULT_GIFT_PREFERENCES,
  type GiftAndFocusPreferences,
  type MilestoneRewardItem,
} from '../utils/giftAndFocusConfig';

interface GiftSettingsModalProps {
  studentName: string;
  initialPrefs: GiftAndFocusPreferences;
  milestones: MilestoneRewardItem[];
  onSave: (next: GiftAndFocusPreferences) => void;
  onClose: () => void;
}

export const GiftSettingsModal: React.FC<GiftSettingsModalProps> = ({
  studentName,
  initialPrefs,
  milestones,
  onSave,
  onClose,
}) => {
  const [nickname, setNickname] = useState(initialPrefs.nickname);
  const [targetExamName, setTargetExamName] = useState(initialPrefs.targetExamName);
  const [targetDateIso, setTargetDateIso] = useState(initialPrefs.targetDateIso);
  const [dailyNote, setDailyNote] = useState(initialPrefs.dailyNote);
  const [calmFocusMode, setCalmFocusMode] = useState(initialPrefs.calmFocusMode);
  const [autoPopupQuizEnabled, setAutoPopupQuizEnabled] = useState(
    initialPrefs.autoPopupQuizEnabled
  );
  const [customTreats, setCustomTreats] = useState<Record<string, string>>({
    ...DEFAULT_GIFT_PREFERENCES.customTreats,
    ...(initialPrefs.customTreats ?? {}),
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      nickname,
      targetExamName,
      targetDateIso,
      dailyNote,
      calmFocusMode,
      autoPopupQuizEnabled,
      customTreats,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gift-settings-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs overflow-y-auto"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-6 shadow-2xl space-y-5 my-auto"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400">
              <Gift className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="gift-settings-title"
                className="font-display text-lg font-bold text-slate-900 dark:text-white"
              >
                Exam Countdown, Focus &amp; Milestone Rewards
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Personalize {studentName}&apos;s exam date, encouragement note, calm study mode, and reward treats
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Exam & Gift Settings"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
          <div>
            <label htmlFor="gift-nickname" className="block font-semibold text-slate-700 dark:text-slate-300">
              Personal Nickname (optional)
            </label>
            <input
              id="gift-nickname"
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder={studentName}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0f141d] px-3 py-2 text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="gift-exam-name" className="block font-semibold text-slate-700 dark:text-slate-300">
              Target Exam Title
            </label>
            <input
              id="gift-exam-name"
              type="text"
              value={targetExamName}
              onChange={(e) => setTargetExamName(e.target.value)}
              placeholder="SSC CGL 2026 Tier-I"
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0f141d] px-3 py-2 text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="gift-exam-date" className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
              <CalendarDays className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <span>Exam Date</span>
            </label>
            <input
              id="gift-exam-date"
              type="date"
              value={targetDateIso}
              onChange={(e) => setTargetDateIso(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0f141d] px-3 py-2 font-mono text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="text-xs">
          <label htmlFor="gift-daily-note" className="block font-semibold text-slate-700 dark:text-slate-300">
            Daily Encouragement Note (shown cleanly in dashboard hero)
          </label>
          <input
            id="gift-daily-note"
            type="text"
            value={dailyNote}
            onChange={(e) => setDailyNote(e.target.value)}
            placeholder="Roz thoda, par roz — consistency wins seats."
            className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0f141d] px-3 py-2 text-slate-900 dark:text-slate-100"
          />
        </div>

        {/* Focus Toggles */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs">
          <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0f141d] p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={calmFocusMode}
              onChange={(e) => setCalmFocusMode(e.target.checked)}
              className="mt-0.5 accent-blue-700"
            />
            <div>
              <div className="font-bold text-slate-900 dark:text-white">Calm Focus Mode (Recommended)</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Hides XP leaderboard &amp; heavy cohort clutter from Today so studying stays peaceful.
              </div>
            </div>
          </label>
          <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0f141d] p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={autoPopupQuizEnabled}
              onChange={(e) => setAutoPopupQuizEnabled(e.target.checked)}
              className="mt-0.5 accent-blue-700"
            />
            <div>
              <div className="font-bold text-slate-900 dark:text-white">Surprise Flash Quiz Popups</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Off by default so reading isn&apos;t interrupted unexpectedly.
              </div>
            </div>
          </label>
        </div>

        {/* Custom Milestone Treats */}
        <div className="space-y-2.5 text-xs">
          <div className="inline-flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
            <Sparkles className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
            <span>Milestone Reward Notes (unlocked automatically as she progresses)</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 max-h-52 overflow-y-auto pr-1">
            {milestones.map((m) => (
              <div
                key={m.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0f141d] p-2.5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-slate-900 dark:text-slate-100">{m.title}</span>
                  <span className="font-mono text-slate-500 dark:text-slate-400">{m.progressText}</span>
                </div>
                <input
                  type="text"
                  value={customTreats[m.id] ?? m.rewardText}
                  onChange={(e) =>
                    setCustomTreats((prev) => ({ ...prev, [m.id]: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131924] px-2.5 py-1.5 text-[11px] text-slate-900 dark:text-slate-100"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 dark:border-slate-800 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs font-bold text-white cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Save Personal Settings</span>
          </button>
        </div>
      </form>
    </div>
  );
};
