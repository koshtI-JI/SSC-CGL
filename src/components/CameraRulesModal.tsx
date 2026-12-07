import React, { useState } from 'react';
import { AlertCircle, Camera, ShieldCheck, X } from 'lucide-react';
import type { MockTestDoc } from '../types/exam';
import { CAMERA_PROCTOR_LIMITATION_NOTE } from '../utils/cameraPolicy';

interface CameraRulesModalProps {
  test: MockTestDoc;
  busy: boolean;
  errorMsg: string | null;
  onGrantAndStart: (strictCameraRequired: boolean) => Promise<void>;
  onContinueWithoutCamera: () => void;
  onCancel: () => void;
}

export const CameraRulesModal: React.FC<CameraRulesModalProps> = ({
  test,
  busy,
  errorMsg,
  onGrantAndStart,
  onContinueWithoutCamera,
  onCancel,
}) => {
  const adminCameraRequired = test.cameraPolicy === 'required';
  const [checked, setChecked] = useState(false);
  const [strictCameraRequired, setStrictCameraRequired] = useState(adminCameraRequired);
  const effectiveStrictRequired = adminCameraRequired || strictCameraRequired;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="camera-rules-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3.5">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-blue-50 dark:bg-blue-950/40 p-2.5 text-blue-700 dark:text-blue-400">
              <Camera className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="camera-rules-title"
                className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
              >
                Strict Exam Rules &amp; Camera Proctoring
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Before starting <strong className="text-slate-800 dark:text-slate-200">{test.title}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            aria-label="Cancel and return"
            className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {adminCameraRequired && (
          <div className="rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/35 px-3.5 py-2.5 text-xs font-semibold text-red-900 dark:text-red-200">
            Mandatory Webcam Proctoring Active: Admin policy requires a live camera feed for this test. If your camera turns off or is disconnected mid-exam, the timer pauses until camera access is restored.
          </div>
        )}

        <ul className="space-y-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1020] p-4 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          <li className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" aria-hidden="true" />
            <span>
              <strong>Live Camera Proctoring:</strong>{' '}
              {adminCameraRequired
                ? 'A live camera stream is strictly required before launch and continuously monitored throughout the exam.'
                : 'When a webcam is available, it stays active for discipline verification. If camera access is denied or no webcam exists, the exam launches safely in non-camera mode unless Strict Camera Lock is enabled.'}
            </span>
          </li>
          <li className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" aria-hidden="true" />
            <span>
              <strong>One-Time Rule Consent:</strong> Once you allow camera access here, future optional-camera tests launch directly unless permission is revoked.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" aria-hidden="true" />
            <span>
              <strong>&ge;60% Correct Completion Rule:</strong> Score at least 60% correct answers to mark the test Completed, earn XP, and appear on the cohort leaderboard. Wrong/skipped items auto-save to Pending &amp; Revision Vault.
            </span>
          </li>
        </ul>

        <div className="space-y-2">
          <label className="flex items-start gap-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] p-3.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => setChecked(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-blue-700"
            />
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              {adminCameraRequired
                ? 'I agree to the exam rules and consent to continuous live camera proctoring for this test'
                : 'I agree to the exam rules and allow camera check if a webcam is connected'}
            </span>
          </label>

          <label
            className={`flex items-center gap-2.5 px-1 text-[11px] select-none ${
              adminCameraRequired
                ? 'text-slate-500 dark:text-slate-400 cursor-not-allowed'
                : 'text-slate-600 dark:text-slate-400 cursor-pointer'
            }`}
          >
            <input
              type="checkbox"
              checked={effectiveStrictRequired}
              disabled={adminCameraRequired}
              onChange={(e) => setStrictCameraRequired(e.target.checked)}
              className="h-3.5 w-3.5 accent-blue-700"
            />
            <span>
              {adminCameraRequired
                ? 'Strict Camera Lock enforced by Admin exam policy (cannot be disabled)'
                : 'Enforce Strict Camera Lock (block launch & pause exam if camera disconnects)'}
            </span>
          </label>
          <p className="px-1 text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
            {CAMERA_PROCTOR_LIMITATION_NOTE}
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/35 p-3 text-xs text-amber-950 dark:text-amber-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16213A] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Not Now
          </button>
          {!effectiveStrictRequired && !adminCameraRequired && (
            <button
              type="button"
              disabled={!checked || busy}
              onClick={onContinueWithoutCamera}
              className="rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 px-4 py-2 text-xs font-semibold text-blue-800 dark:text-blue-200 hover:bg-blue-100 dark:hover:bg-blue-900/50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              Start Without Camera
            </button>
          )}
          <button
            type="button"
            disabled={!checked || busy}
            onClick={() => void onGrantAndStart(effectiveStrictRequired)}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{busy ? 'Checking Camera...' : 'Enable Camera & Start Test'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
