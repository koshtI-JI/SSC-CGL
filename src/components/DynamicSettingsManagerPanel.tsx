import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Languages,
  RotateCcw,
  Save,
  Shield,
  Sliders,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { useConfig } from '../context/ConfigContext';
import {
  DEFAULT_SCORING_CONFIG,
  type CutoffBenchmarkConfig,
  type ScoringConfig,
  type SscCategoryKey,
} from '../types/exam';
import {
  DEFAULT_PLATFORM_CONFIG,
  normalizePlatformConfig,
  type PlatformConfig,
} from '../utils/platformConfig';
import { Plus, Trash2 } from 'lucide-react';
import { restoreBuiltInContentBanks } from '../lib/firestoreService';
import { AdminAiKeyPoolPanel } from './AdminAiKeyPoolPanel';
import { WipeContentModal, type WipeContentScope } from './WipeContentModal';

interface DynamicSettingsManagerPanelProps {
  onNotify?: (type: 'ok' | 'err', text: string) => void;
}

export const DynamicSettingsManagerPanel: React.FC<DynamicSettingsManagerPanelProps> = ({
  onNotify,
}) => {
  const {
    scoringConfig,
    platformConfig,
    updateScoringConfig,
    updatePlatformConfig,
  } = useConfig();

  const [savingConfig, setSavingConfig] = useState(false);
  const [wipeScope, setWipeScope] = useState<WipeContentScope | null>(null);
  const [restoringBanks, setRestoringBanks] = useState(false);
  const [draftPlatform, setDraftPlatform] = useState<PlatformConfig>(platformConfig);
  const [draftScoring, setDraftScoring] = useState<ScoringConfig>(scoringConfig);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [newBenchmark, setNewBenchmark] = useState<{
    examCycle: string;
    tier: 'tier1' | 'tier2';
    category: SscCategoryKey;
    postGroup: string;
    maxScore: number;
    cutoffMarks: number;
    sourceLabel: string;
    verifiedAt: string;
    isOfficial: boolean;
  }>({
    examCycle: 'SSC CGL 2024',
    tier: 'tier1',
    category: 'UR',
    postGroup: 'All Other Posts (List-III)',
    maxScore: 200,
    cutoffMarks: 153.18,
    sourceLabel: 'SSC Official Tier-I Notice',
    verifiedAt: '',
    isOfficial: false,
  });

  useEffect(() => {
    setDraftPlatform(platformConfig);
  }, [platformConfig]);

  useEffect(() => {
    setDraftScoring(scoringConfig);
  }, [scoringConfig]);

  const report = (type: 'ok' | 'err', text: string) => {
    setStatusMsg({ type, text });
    onNotify?.(type, text);
  };

  const handleSavePlatform = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      const normalized = normalizePlatformConfig(draftPlatform);
      const res = await updatePlatformConfig(normalized);
      report(
        'ok',
        res.remoteSynced
          ? 'Platform feature flags & runtime settings saved and synced to Firestore.'
          : 'Platform settings saved locally (remote Firestore settings/platform rule requires DRAFT_firestore.rules deployment).'
      );
    } catch (err) {
      report('err', err instanceof Error ? err.message : 'Failed to save platform settings.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleResetPlatformDefaults = async () => {
    setSavingConfig(true);
    try {
      setDraftPlatform(DEFAULT_PLATFORM_CONFIG);
      await updatePlatformConfig(DEFAULT_PLATFORM_CONFIG);
      report('ok', 'Restored platform feature flags & timers to official Path to CGL defaults.');
    } catch (err) {
      report('err', err instanceof Error ? err.message : 'Failed to reset platform defaults.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleSaveScoring = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      await updateScoringConfig({
        pointsPerCorrect: Math.max(0, Math.min(20, Number(draftScoring.pointsPerCorrect) || 0)),
        negativeMarks: Math.max(0, Math.min(10, Number(draftScoring.negativeMarks) || 0)),
        xpAttemptBase: Math.max(0, Math.min(500, Math.round(Number(draftScoring.xpAttemptBase) || 0))),
        xpPerCorrect: Math.max(0, Math.min(100, Math.round(Number(draftScoring.xpPerCorrect) || 0))),
        xpAccuracyThreshold: Math.max(
          0,
          Math.min(100, Math.round(Number(draftScoring.xpAccuracyThreshold) || 0))
        ),
        xpAccuracyBonus: Math.max(
          0,
          Math.min(1000, Math.round(Number(draftScoring.xpAccuracyBonus) || 0))
        ),
      });
      report('ok', 'Live SSC scoring & XP defaults updated.');
    } catch (err) {
      report('err', err instanceof Error ? err.message : 'Failed to save scoring defaults.');
    } finally {
      setSavingConfig(false);
    }
  };

  const toggleFlag = (
    key: 'strictCameraDefault' | 'dailyAutoMockEnabled' | 'githubReportsEnabled' | 'aiTutorEnabled'
  ) => {
    setDraftPlatform((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  return (
    <div className="space-y-6">
      {statusMsg && (
        <div
          role="status"
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium ${
            statusMsg.type === 'ok'
              ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-900 dark:text-emerald-200'
              : 'border-red-200 dark:border-red-800/70 bg-red-50 dark:bg-red-950/35 text-red-900 dark:text-red-200'
          }`}
        >
          {statusMsg.type === 'ok' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Content Reset & Custom-Only Mode (Mock Tests & Question Bank) */}
      <section className="rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50/40 dark:bg-rose-950/20 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400">
              Admin Content Control · Custom-Only Mode
            </p>
            <h2 className="mt-0.5 font-display text-base font-bold text-slate-950 dark:text-white">
              Remove All Mock Tests &amp; Question Bank
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 max-w-2xl">
              Clear all cloud + built-in Mock Tests and/or Question Bank items to start with a clean 0-item slate and upload your own custom questions &amp; tests. Student accounts, login credentials, and past scores stay safe.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
            <span
              className={`rounded-md px-2.5 py-1 ${
                platformConfig.disableBuiltInQuestionBank
                  ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200'
                  : 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
              }`}
            >
              Built-In Question Bank: {platformConfig.disableBuiltInQuestionBank ? 'Removed' : 'Active'}
            </span>
            <span
              className={`rounded-md px-2.5 py-1 ${
                platformConfig.disableBuiltInMockTests
                  ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200'
                  : 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
              }`}
            >
              Built-In Mocks: {platformConfig.disableBuiltInMockTests ? 'Removed' : 'Active'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setWipeScope('mocks')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 dark:border-rose-800 bg-white dark:bg-[#111A2E] px-3.5 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Remove All Mock Tests</span>
          </button>
          <button
            type="button"
            onClick={() => setWipeScope('questions')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 dark:border-rose-800 bg-white dark:bg-[#111A2E] px-3.5 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Remove All Questions</span>
          </button>
          <button
            type="button"
            onClick={() => setWipeScope('all')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 px-4 py-2 text-xs font-bold text-white cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Remove Everything (Mocks + Questions)</span>
          </button>

          {(platformConfig.disableBuiltInQuestionBank || platformConfig.disableBuiltInMockTests) && (
            <button
              type="button"
              disabled={restoringBanks}
              onClick={async () => {
                setRestoringBanks(true);
                try {
                  await restoreBuiltInContentBanks({ questionBank: true, mockTests: true });
                  report('ok', 'Restored all built-in offline Question Banks and Mock Tests.');
                } catch (err) {
                  report('err', err instanceof Error ? err.message : 'Failed to restore built-in banks.');
                } finally {
                  setRestoringBanks(false);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400 dark:border-emerald-700 bg-white dark:bg-[#111A2E] px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{restoringBanks ? 'Restoring...' : 'Restore Built-In Banks'}</span>
            </button>
          )}
        </div>
      </section>

      <AdminAiKeyPoolPanel onNotify={report} />

      <WipeContentModal
        open={wipeScope !== null}
        scope={wipeScope ?? 'all'}
        onClose={() => setWipeScope(null)}
        onCompleted={(res) => {
          setWipeScope(null);
          if (res.scope === 'all') {
            report(
              'ok',
              `All Mock Tests (${res.mocksDeleted} cloud) & Question Bank (${res.questionsDeleted + res.dynamicQuestionsDeleted} cloud) cleared. Built-in banks hidden — ready for your own content.`
            );
          } else if (res.scope === 'mocks') {
            report(
              'ok',
              `All Mock Tests removed (${res.mocksDeleted} cloud${res.builtInMocksHidden ? ' + built-in offline mocks cleared' : ''}).`
            );
          } else {
            report(
              'ok',
              `All Questions removed (${res.questionsDeleted + res.dynamicQuestionsDeleted} cloud${res.builtInQuestionsHidden ? ' + built-in offline bank cleared' : ''}).`
            );
          }
        }}
        onError={(msg) => report('err', msg)}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Platform Feature Flags & Runtime Policy */}
        <form
          onSubmit={handleSavePlatform}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-5 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="flex items-center gap-2.5">
              <Sliders className="h-5 w-5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  Dynamic Platform Settings &amp; Feature Flags
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Control default exam language, daily auto-mock scheduling, proctoring defaults, and auto-logout guard.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={savingConfig}
              onClick={() => void handleResetPlatformDefaults()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Defaults</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="plat-default-lang"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                <Languages className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                <span>Default Exam Language</span>
              </label>
              <select
                id="plat-default-lang"
                value={draftPlatform.defaultLanguage}
                onChange={(e) =>
                  setDraftPlatform((prev) => ({
                    ...prev,
                    defaultLanguage: e.target.value === 'hi' ? 'hi' : 'en',
                  }))
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100"
              >
                <option value="en">English Primary (Bilingual Hindi Toggle)</option>
                <option value="hi">Hindi Primary · हिन्दी (Bilingual English Toggle)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="plat-offline-logout"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                <Shield className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                <span>Offline Auto-Logout Guard (sec)</span>
              </label>
              <input
                id="plat-offline-logout"
                type="number"
                min={30}
                max={600}
                step={10}
                value={draftPlatform.offlineAutoLogoutSec}
                onChange={(e) =>
                  setDraftPlatform((prev) => ({
                    ...prev,
                    offlineAutoLogoutSec: Number(e.target.value),
                  }))
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100"
              />
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Clamped 30s–600s. Ignored while an exam is active so tests never abort mid-paper.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(
              [
                {
                  key: 'dailyAutoMockEnabled',
                  label: 'Daily Auto Mock Engine',
                  desc: 'Automatically assemble today’s Live Daily Mock & 4 Sectional Sprints.',
                },
                {
                  key: 'strictCameraDefault',
                  label: 'Strict Camera Proctoring Default',
                  desc: 'Prompt webcam & fullscreen readiness before full mocks.',
                },
                {
                  key: 'aiTutorEnabled',
                  label: 'AI Study Coach & Translator',
                  desc: 'Enable optional BYOK AI Tutor & Hindi question translator.',
                },
                {
                  key: 'githubReportsEnabled',
                  label: 'Cohort Report Exports',
                  desc: 'Enable per-student JSON, Markdown & PDF cohort exports.',
                },
              ] as const
            ).map((item) => {
              const enabled = draftPlatform[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => toggleFlag(item.key)}
                  className={`flex items-start justify-between gap-3 rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                    enabled
                      ? 'border-blue-300 dark:border-blue-800/70 bg-blue-50/60 dark:bg-blue-950/25'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1020]'
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {item.label}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                      {item.desc}
                    </p>
                  </div>
                  {enabled ? (
                    <ToggleRight className="h-5 w-5 shrink-0 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                  ) : (
                    <ToggleLeft className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          <div>
            <label
              htmlFor="plat-banner"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Cohort Announcement / Maintenance Banner (optional, max 240 chars)
            </label>
            <input
              id="plat-banner"
              type="text"
              maxLength={240}
              value={draftPlatform.maintenanceBanner}
              onChange={(e) =>
                setDraftPlatform((prev) => ({
                  ...prev,
                  maintenanceBanner: e.target.value,
                }))
              }
              placeholder="e.g., Sunday 8 PM Tier-I All-India Rank Sprint live in Mocks tab"
              className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>

          {/* Active Cutoff Scope & Full-Mock Badge Threshold */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1020] p-4 space-y-3">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Benchmark Evaluation Scope &amp; Full Mock Qualification
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="plat-cutoff-cycle" className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Active Exam Cycle
                </label>
                <input
                  id="plat-cutoff-cycle"
                  type="text"
                  maxLength={48}
                  value={draftPlatform.activeCutoffCycle}
                  onChange={(e) =>
                    setDraftPlatform((prev) => ({ ...prev, activeCutoffCycle: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="plat-cutoff-cat" className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Benchmark Category
                </label>
                <select
                  id="plat-cutoff-cat"
                  value={draftPlatform.activeCutoffCategory}
                  onChange={(e) =>
                    setDraftPlatform((prev) => ({
                      ...prev,
                      activeCutoffCategory: e.target.value as SscCategoryKey,
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100"
                >
                  <option value="UR">UR (Unreserved)</option>
                  <option value="OBC">OBC</option>
                  <option value="EWS">EWS</option>
                  <option value="SC">SC</option>
                  <option value="ST">ST</option>
                </select>
              </div>
              <div>
                <label htmlFor="plat-min-fullmock" className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Min Qs for Full Mock Badge
                </label>
                <input
                  id="plat-min-fullmock"
                  type="number"
                  min={25}
                  max={200}
                  value={draftPlatform.minFullMockQuestions}
                  onChange={(e) =>
                    setDraftPlatform((prev) => ({
                      ...prev,
                      minFullMockQuestions: Number(e.target.value),
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Sectional, Smart Topic, and Drill attempts never match official cutoffs. Full mocks with &ge;{draftPlatform.minFullMockQuestions} Qs also qualify for the 90% Full Mock Ace badge.
            </p>
          </div>

          <button
            type="submit"
            disabled={savingConfig}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{savingConfig ? 'Saving Settings...' : 'Save Platform Settings'}</span>
          </button>
        </form>

        {/* Official Scoring Defaults Quick Card */}
        <form
          onSubmit={handleSaveScoring}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-4 lg:col-span-5"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Scoring &amp; XP Policy
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Synced directly with live Firestore <code className="font-mono">settings/scoring</code>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDraftScoring(DEFAULT_SCORING_CONFIG)}
              className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Load +2 / -0.5 Defaults
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="dyn-pos" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                +Marks / Correct
              </label>
              <input
                id="dyn-pos"
                type="number"
                step="0.5"
                value={draftScoring.pointsPerCorrect}
                onChange={(e) =>
                  setDraftScoring((p) => ({ ...p, pointsPerCorrect: Number(e.target.value) }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="dyn-neg" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                -Negative / Wrong
              </label>
              <input
                id="dyn-neg"
                type="number"
                step="0.25"
                value={draftScoring.negativeMarks}
                onChange={(e) =>
                  setDraftScoring((p) => ({ ...p, negativeMarks: Number(e.target.value) }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="dyn-xp-base" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Attempt Base XP
              </label>
              <input
                id="dyn-xp-base"
                type="number"
                value={draftScoring.xpAttemptBase}
                onChange={(e) =>
                  setDraftScoring((p) => ({ ...p, xpAttemptBase: Number(e.target.value) }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="dyn-xp-corr" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                XP / Correct
              </label>
              <input
                id="dyn-xp-corr"
                type="number"
                value={draftScoring.xpPerCorrect}
                onChange={(e) =>
                  setDraftScoring((p) => ({ ...p, xpPerCorrect: Number(e.target.value) }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="dyn-xp-thr" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Accuracy Bonus %
              </label>
              <input
                id="dyn-xp-thr"
                type="number"
                value={draftScoring.xpAccuracyThreshold}
                onChange={(e) =>
                  setDraftScoring((p) => ({ ...p, xpAccuracyThreshold: Number(e.target.value) }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="dyn-xp-bon" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Accuracy Bonus XP
              </label>
              <input
                id="dyn-xp-bon"
                type="number"
                value={draftScoring.xpAccuracyBonus}
                onChange={(e) =>
                  setDraftScoring((p) => ({ ...p, xpAccuracyBonus: Number(e.target.value) }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingConfig}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 dark:bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-blue-600 disabled:opacity-50 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{savingConfig ? 'Saving Scoring...' : 'Save Live Scoring Policy'}</span>
          </button>
        </form>
      </div>

      {/* Cutoff Benchmark Registry Manager */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              Configured SSC CGL Cutoff &amp; Practice Benchmarks
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pre-seeded historical records stay read-only as Practice Targets until you add an explicitly verified official record (with verification date &amp; source).
            </p>
          </div>
          <button
            type="button"
            disabled={savingConfig}
            onClick={() => void handleSavePlatform({ preventDefault: () => {} } as React.FormEvent)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Save Benchmark Registry</span>
          </button>
        </div>

        <div className="space-y-2">
          {draftPlatform.cutoffBenchmarks.map((bm) => (
            <div
              key={bm.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1020] px-3.5 py-2.5 text-xs"
            >
              <div className="space-y-0.5">
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  {bm.examCycle} · {bm.tier === 'tier2' ? 'Tier-II' : 'Tier-I'} · {bm.category} · {bm.postGroup}
                  <span className="ml-2 font-mono text-[11px] font-bold text-blue-700 dark:text-blue-400">
                    {bm.isOfficial ? 'Official Verified' : 'Practice Target'}
                    {bm.readOnly ? ' · Read-Only' : ''}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                  Cutoff: {bm.cutoffMarks} / {bm.maxScore} · Source: {bm.sourceLabel}
                  {bm.verifiedAt ? ` · Verified ${bm.verifiedAt}` : ''}
                </div>
              </div>
              {!bm.readOnly && (
                <button
                  type="button"
                  aria-label={`Remove benchmark ${bm.examCycle} ${bm.category}`}
                  onClick={() =>
                    setDraftPlatform((prev) => ({
                      ...prev,
                      cutoffBenchmarks: prev.cutoffBenchmarks.filter((item) => item.id !== bm.id),
                    }))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 dark:border-red-800/60 bg-red-50 dark:bg-red-950/30 px-2.5 py-1 text-[11px] font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0E1629] p-4 sm:grid-cols-4 text-xs">
          <div>
            <label htmlFor="bm-cycle" className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Exam Cycle
            </label>
            <input
              id="bm-cycle"
              type="text"
              value={newBenchmark.examCycle}
              onChange={(e) => setNewBenchmark((b) => ({ ...b, examCycle: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="bm-tier" className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Tier / Category
            </label>
            <div className="mt-1 flex gap-1.5">
              <select
                id="bm-tier"
                value={newBenchmark.tier}
                onChange={(e) =>
                  setNewBenchmark((b) => ({
                    ...b,
                    tier: e.target.value === 'tier2' ? 'tier2' : 'tier1',
                    maxScore: e.target.value === 'tier2' ? 390 : 200,
                  }))
                }
                className="w-1/2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-2 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="tier1">Tier-I</option>
                <option value="tier2">Tier-II</option>
              </select>
              <select
                aria-label="Benchmark category"
                value={newBenchmark.category}
                onChange={(e) =>
                  setNewBenchmark((b) => ({ ...b, category: e.target.value as SscCategoryKey }))
                }
                className="w-1/2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-2 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="UR">UR</option>
                <option value="OBC">OBC</option>
                <option value="EWS">EWS</option>
                <option value="SC">SC</option>
                <option value="ST">ST</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="bm-marks" className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Cutoff / Max Score
            </label>
            <div className="mt-1 flex gap-1.5">
              <input
                id="bm-marks"
                type="number"
                step="0.01"
                value={newBenchmark.cutoffMarks}
                onChange={(e) =>
                  setNewBenchmark((b) => ({ ...b, cutoffMarks: Number(e.target.value) }))
                }
                className="w-1/2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-2 py-1.5 font-mono text-xs text-slate-900 dark:text-slate-100"
              />
              <input
                aria-label="Maximum marks"
                type="number"
                value={newBenchmark.maxScore}
                onChange={(e) =>
                  setNewBenchmark((b) => ({ ...b, maxScore: Number(e.target.value) }))
                }
                className="w-1/2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-2 py-1.5 font-mono text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
          <div>
            <label htmlFor="bm-verified" className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Verified Date (for Official)
            </label>
            <input
              id="bm-verified"
              type="date"
              value={newBenchmark.verifiedAt}
              onChange={(e) =>
                setNewBenchmark((b) => ({
                  ...b,
                  verifiedAt: e.target.value,
                  isOfficial: Boolean(e.target.value),
                }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="bm-group" className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Post Group / Reference Name
            </label>
            <input
              id="bm-group"
              type="text"
              value={newBenchmark.postGroup}
              onChange={(e) => setNewBenchmark((b) => ({ ...b, postGroup: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="bm-source" className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Source Reference
            </label>
            <input
              id="bm-source"
              type="text"
              value={newBenchmark.sourceLabel}
              onChange={(e) => setNewBenchmark((b) => ({ ...b, sourceLabel: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => {
                if (!newBenchmark.examCycle.trim() || newBenchmark.maxScore <= 0) return;
                const entry: CutoffBenchmarkConfig = {
                  id: `bm_${Date.now().toString(36)}`,
                  examCycle: newBenchmark.examCycle.trim(),
                  tier: newBenchmark.tier,
                  category: newBenchmark.category,
                  postGroup: newBenchmark.postGroup.trim() || 'General',
                  isOfficial: Boolean(newBenchmark.verifiedAt.trim()),
                  maxScore: Math.max(1, newBenchmark.maxScore),
                  cutoffMarks: Math.max(0, Math.min(newBenchmark.maxScore, newBenchmark.cutoffMarks)),
                  sourceLabel: newBenchmark.sourceLabel.trim() || 'Admin Added',
                  verifiedAt: newBenchmark.verifiedAt.trim(),
                  readOnly: false,
                };
                setDraftPlatform((prev) => ({
                  ...prev,
                  cutoffBenchmarks: [...prev.cutoffBenchmarks, entry],
                }));
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 dark:bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-blue-600 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Benchmark</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
