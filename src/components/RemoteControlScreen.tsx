import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  RefreshCw,
  ShieldAlert,
  Wifi,
  WifiOff,
  Wrench,
} from 'lucide-react';
import { APP_RELEASE_MODE, APP_VERSION } from '../utils/appVersion';
import type { RemoteControlState } from '../utils/remoteControl';

interface RemoteControlScreenProps {
  controlState: RemoteControlState;
  checking: boolean;
  isOnline: boolean;
  onRecheckStatus: () => void;
  updateReady?: boolean;
  onApplyUpdate?: () => void;
  isPreviewModal?: boolean;
  onClosePreview?: () => void;
}

export const RemoteControlScreen: React.FC<RemoteControlScreenProps> = ({
  controlState,
  checking,
  isOnline,
  onRecheckStatus,
  updateReady = false,
  onApplyUpdate,
  isPreviewModal = false,
  onClosePreview,
}) => {
  const isDisabled = controlState.status === 'DISABLED';
  const isLeaseExpired =
    controlState.status === 'ACTIVE' &&
    controlState.strictOnlineLease.enabled &&
    controlState.leaseExpiredOffline;
  const isReactivatedInMaintenanceBuild =
    APP_RELEASE_MODE === 'maintenance' && controlState.status === 'ACTIVE' && !isLeaseExpired;

  const badgeLabel = isReactivatedInMaintenanceBuild
    ? 'Service Reactivated'
    : isLeaseExpired
      ? 'Online Verification Required'
      : isDisabled
        ? 'Application Temporarily Disabled'
        : 'Scheduled Maintenance';

  const heading = isReactivatedInMaintenanceBuild
    ? 'Path to CGL is Back Online'
    : isLeaseExpired
      ? 'Reconnect to Verify Application Status'
      : isDisabled
        ? 'Path to CGL is Currently Offline'
        : 'Path to CGL is Under Maintenance';

  const bodyMessage = isReactivatedInMaintenanceBuild
    ? 'The owner has restored ACTIVE status. Reload to fetch the full Path to CGL application release.'
    : isLeaseExpired
      ? 'The configured offline verification lease has expired. Connect to the internet and recheck status to resume.'
      : controlState.message ||
        (isDisabled
          ? 'This application has been taken offline by the owner. Please check back once service is restored.'
          : 'Path to CGL is undergoing scheduled maintenance. Please check back shortly.');

  const accentClasses = isReactivatedInMaintenanceBuild
    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200'
    : isDisabled
      ? 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-200'
      : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200';

  return (
    <div
      role="main"
      data-testid="remote-control-screen"
      data-remote-status={controlState.status}
      className={`${
        isPreviewModal
          ? 'fixed inset-0 z-[100] overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm'
          : 'min-h-screen bg-[#f2f4f7] dark:bg-[#0e131c] p-4'
      } flex items-center justify-center`}
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151b26] p-6 sm:p-8 shadow-xl space-y-6">
        {isPreviewModal && onClosePreview && (
          <div className="flex items-center justify-between rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 px-3 py-2 text-xs text-blue-900 dark:text-blue-200">
            <span className="font-semibold">
              Local Admin UI Preview (does not modify remote production status)
            </span>
            <button
              type="button"
              onClick={onClosePreview}
              className="rounded-md bg-blue-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-800 cursor-pointer"
            >
              Exit Preview
            </button>
          </div>
        )}

        <div className="flex items-start justify-between gap-3">
          <div className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-bold ${accentClasses}`}>
            {isReactivatedInMaintenanceBuild ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : isDisabled ? (
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <Wrench className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{badgeLabel}</span>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
            {isOnline ? (
              <>
                <Wifi className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>Online</span>
              </>
            ) : (
              <>
                <WifiOff className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <span>Offline</span>
              </>
            )}
          </span>
        </div>

        <div className="space-y-2.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {heading}
          </h1>
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {bodyMessage}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/20 p-4 flex items-start gap-3">
          <Database className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          <div className="space-y-1 text-xs text-emerald-950 dark:text-emerald-200">
            <div className="font-bold">Your Local Study Data Is Safe</div>
            <p className="opacity-90 leading-relaxed">
              Your student profile, mock exam attempts, XP history, revision vault, and saved offline backups remain intact in your browser and have not been deleted.
            </p>
          </div>
        </div>

        {controlState.source === 'persisted_offline' && !isOnline && (
          <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/20 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Last confirmed server status (<strong>{controlState.status}</strong>) remains enforced while offline. Reconnect and click <strong>Recheck Status</strong> once service is active.
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            disabled={checking}
            onClick={onRecheckStatus}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1e3a8a] hover:bg-blue-900 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{checking ? 'Checking Status...' : 'Recheck Status'}</span>
          </button>

          {(updateReady || isReactivatedInMaintenanceBuild) && onApplyUpdate && (
            <button
              type="button"
              onClick={onApplyUpdate}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white cursor-pointer"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isReactivatedInMaintenanceBuild ? 'Reload Into Active App' : 'Apply Available Update'}
              </span>
            </button>
          )}
        </div>

        <div className="border-t border-slate-200 dark:border-slate-800 pt-4 grid grid-cols-2 gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
          <div>App Version: {APP_VERSION}</div>
          <div>Delivery: Network-Direct</div>
          <div>Policy: v{controlState.policyVersion} ({controlState.status})</div>
          <div>
            Updated:{' '}
            {controlState.updatedAt
              ? new Date(controlState.updatedAt).toLocaleString()
              : 'Not yet fetched'}
          </div>
        </div>
      </div>
    </div>
  );
};
