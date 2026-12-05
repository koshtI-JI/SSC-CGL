import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  Lock,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Wifi,
  WifiOff,
  Wrench,
} from 'lucide-react';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import type { RemoteControlController } from '../hooks/useRemoteControl';
import { APP_BUILD_TIME, APP_RELEASE_MODE, APP_VERSION } from '../utils/appVersion';
import {
  getLastLegacyCleanupSummary,
  runLegacyServiceWorkerCleanup,
  type LegacySwCleanupSummary,
} from '../utils/legacySwCleanup';
import {
  buildControlWorkflowUrl,
  evaluateControlWriteAuthorization,
  validateControlWorkflowInputs,
  type RemoteAppStatus,
} from '../utils/remoteControl';
import { RemoteControlScreen } from './RemoteControlScreen';

interface AdminAppControlPanelProps {
  remoteControl: RemoteControlController;
}

function formatTs(ms: number | null): string {
  if (!ms || !Number.isFinite(ms)) return 'Not yet recorded';
  return new Date(ms).toLocaleString();
}

export const AdminAppControlPanel: React.FC<AdminAppControlPanelProps> = ({
  remoteControl,
}) => {
  const { isOnline } = useNetworkStatus();
  const { state: rc } = remoteControl;
  const [draftStatus, setDraftStatus] = useState<RemoteAppStatus>(rc.status);
  const [draftMessage, setDraftMessage] = useState<string>(
    rc.message ||
      'Path to CGL is temporarily unavailable for scheduled maintenance. Your locally saved study progress is safe.'
  );
  const [draftMinVersion, setDraftMinVersion] = useState<string>(rc.minimumAppVersion);
  const [copiedPayload, setCopiedPayload] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [showLocalPreview, setShowLocalPreview] = useState(false);
  const [cleanupBusy, setCleanupBusy] = useState(false);
  const [cleanupSummary, setCleanupSummary] = useState<LegacySwCleanupSummary | null>(() =>
    getLastLegacyCleanupSummary()
  );

  const authEvaluation = useMemo(
    () =>
      evaluateControlWriteAuthorization({
        role: 'admin',
        // Frontend-only Admin session is NEVER treated as server-side Firebase Admin auth
        hasServerVerifiedAdminAuth: false,
      }),
    []
  );

  const validation = useMemo(
    () =>
      validateControlWorkflowInputs({
        status: draftStatus,
        message: draftMessage,
        minimumAppVersion: draftMinVersion,
        latestAppVersion: rc.latestAppVersion || APP_VERSION,
      }),
    [draftStatus, draftMessage, draftMinVersion, rc.latestAppVersion]
  );

  const workflowUrl = useMemo(() => buildControlWorkflowUrl(), []);

  const payloadJson = useMemo(() => {
    if (!validation.ok || !validation.payload) return '';
    return JSON.stringify(validation.payload, null, 2);
  }, [validation]);

  const handleCopyPayload = async () => {
    if (!payloadJson) return;
    try {
      await navigator.clipboard.writeText(payloadJson);
      setCopiedPayload(true);
      setTimeout(() => setCopiedPayload(false), 2000);
    } catch {
      setActionFeedback('Clipboard write unavailable in this browser context.');
    }
  };

  const handleCheckStatus = async () => {
    setActionFeedback(null);
    await remoteControl.checkNow();
    setActionFeedback('Checked app-control.json directly via no-store network fetch.');
  };

  const handleRunLegacyCleanup = async () => {
    setCleanupBusy(true);
    setActionFeedback(null);
    try {
      const result = await runLegacyServiceWorkerCleanup();
      setCleanupSummary(result);
      setActionFeedback(
        `Scoped cleanup completed: unregistered ${result.unregisteredScopes.length} legacy worker(s) and removed ${result.deletedCaches.length} owned cache(s). Student IndexedDB & LocalStorage preserved.`
      );
    } finally {
      setCleanupBusy(false);
    }
  };

  const statusTone =
    rc.status === 'ACTIVE'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200'
      : rc.status === 'MAINTENANCE'
        ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200'
        : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/30 dark:text-rose-200';

  return (
    <div className="space-y-6" data-testid="admin-app-control-panel">
      {/* Header & Top Operational Status */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Application Control &amp; Network Delivery
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Monitor remote availability policy, installed release version, and scoped legacy Service Worker cleanup. Permanent Service Worker caching is disabled.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold ${statusTone}`}>
              {rc.status === 'ACTIVE' ? (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : rc.status === 'MAINTENANCE' ? (
                <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>State: {rc.status}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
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
        </div>

        {/* Diagnostic Metrics Grid (No Credentials, Secrets, or Student PII) */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1020] p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Installed Version
            </div>
            <div className="mt-1 font-mono text-sm font-bold text-slate-900 dark:text-slate-100">
              {APP_VERSION}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Mode: {APP_RELEASE_MODE} · Min: {rc.minimumAppVersion || 'None'}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1020] p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Latest Published Version
            </div>
            <div className="mt-1 font-mono text-sm font-bold text-slate-900 dark:text-slate-100">
              {rc.latestAppVersion || APP_VERSION}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Refresh: Standard HTTP Network
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1020] p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Service Worker Architecture
            </div>
            <div className="mt-1 font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400">
              Removed (Network-Direct)
            </div>
            <div className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Legacy cleaned: {cleanupSummary ? `${cleanupSummary.unregisteredScopes.length} SW / ${cleanupSummary.deletedCaches.length} cache` : 'Active at startup'}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1020] p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Remote Policy Source
            </div>
            <div className="mt-1 font-mono text-sm font-bold text-slate-900 dark:text-slate-100">
              {rc.source}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Policy v{rc.policyVersion} · Offline Lease: {rc.strictOnlineLease.enabled ? 'On' : 'Off'}
            </div>
          </div>
        </div>

        {/* Safe Diagnostic Details */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1020] p-4 grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
          <div>
            <span className="font-semibold text-slate-500 dark:text-slate-400">Last Successful Status Check: </span>
            <span className="font-mono text-slate-800 dark:text-slate-200">{formatTs(rc.lastSuccessAtMs)}</span>
          </div>
          <div>
            <span className="font-semibold text-slate-500 dark:text-slate-400">Last Maintenance Change: </span>
            <span className="font-mono text-slate-800 dark:text-slate-200">
              {rc.updatedAt ? new Date(rc.updatedAt).toLocaleString() : 'None recorded'}
            </span>
          </div>
          <div>
            <span className="font-semibold text-slate-500 dark:text-slate-400">Last Legacy SW Cleanup: </span>
            <span className="font-mono text-slate-800 dark:text-slate-200">
              {formatTs(cleanupSummary?.completedAtMs ?? null)}
            </span>
          </div>
          <div>
            <span className="font-semibold text-slate-500 dark:text-slate-400">App Shell Caching: </span>
            <span className="font-mono text-slate-800 dark:text-slate-200">Disabled (Browser HTTP Only)</span>
          </div>
          <div>
            <span className="font-semibold text-slate-500 dark:text-slate-400">Build Timestamp: </span>
            <span className="font-mono text-slate-800 dark:text-slate-200">{APP_BUILD_TIME}</span>
          </div>
          <div>
            <span className="font-semibold text-slate-500 dark:text-slate-400">Remote Control Workflow: </span>
            <span className="font-mono text-slate-800 dark:text-slate-200">app-control.yml (Owner workflow_dispatch)</span>
          </div>
          <div className="sm:col-span-2">
            <span className="font-semibold text-slate-500 dark:text-slate-400">Configured Maintenance Message: </span>
            <span className="text-slate-800 dark:text-slate-200">
              {rc.message || '(none — application is ACTIVE)'}
            </span>
          </div>
          {(rc.lastError || cleanupSummary?.error) && (
            <div className="sm:col-span-2 text-rose-700 dark:text-rose-300 font-mono text-[11px]">
              Diagnostic Note: {rc.lastError || cleanupSummary?.error}
            </div>
          )}
        </div>

        {/* Live Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={remoteControl.checking}
            onClick={() => void handleCheckStatus()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1e3a8a] hover:bg-blue-900 px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${remoteControl.checking ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{remoteControl.checking ? 'Checking Status...' : 'Check Remote Status'}</span>
          </button>

          <button
            type="button"
            disabled={cleanupBusy}
            onClick={() => void handleRunLegacyCleanup()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] hover:bg-slate-50 dark:hover:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 disabled:opacity-60 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{cleanupBusy ? 'Cleaning Legacy Caches...' : 'Clean Legacy SW & Caches'}</span>
          </button>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reload From Network</span>
          </button>
        </div>

        {actionFeedback && (
          <div
            role="status"
            className="rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 px-3.5 py-2 text-xs text-blue-900 dark:text-blue-200"
          >
            {actionFeedback}
          </div>
        )}
      </div>

      {/* Secure Owner-Authenticated Control Workflow Composer */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-5">
        <div className="flex items-start gap-3 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs text-amber-950 dark:text-amber-200">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
          <div className="space-y-1">
            <div className="font-bold">Server-Authoritative Control Boundary</div>
            <p className="leading-relaxed opacity-90">
              {authEvaluation.reason} No GitHub PAT or Firebase Admin credential is stored in the browser.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-4">
            <div>
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Target Remote State (Workflow Input Draft)
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(['ACTIVE', 'MAINTENANCE', 'DISABLED'] as const).map((statusOption) => (
                  <button
                    key={statusOption}
                    type="button"
                    onClick={() => setDraftStatus(statusOption)}
                    className={`rounded-lg border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                      draftStatus === statusOption
                        ? statusOption === 'ACTIVE'
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : statusOption === 'MAINTENANCE'
                            ? 'border-amber-600 bg-amber-600 text-white'
                            : 'border-rose-600 bg-rose-600 text-white'
                        : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {statusOption}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="rc-maintenance-message"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Maintenance / Disabled Message
              </label>
              <textarea
                id="rc-maintenance-message"
                rows={3}
                maxLength={300}
                value={draftMessage}
                onChange={(e) => setDraftMessage(e.target.value)}
                placeholder="Explain maintenance window or shutdown status cleanly to students..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="rc-min-version"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Minimum Supported App Version (Optional)
              </label>
              <input
                id="rc-min-version"
                type="text"
                value={draftMinVersion}
                onChange={(e) => setDraftMinVersion(e.target.value)}
                placeholder="e.g. 2.4.0"
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100"
              />
            </div>

            {!validation.ok && (
              <div className="rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <ul className="list-disc pl-4 space-y-0.5">
                  {validation.errors.map((err) => (
                    <li key={err}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={workflowUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1e3a8a] hover:bg-blue-900 px-4 py-2 text-xs font-semibold text-white"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open Owner-Authenticated Control Workflow</span>
              </a>

              <button
                type="button"
                disabled={draftStatus === 'ACTIVE'}
                onClick={() => setShowLocalPreview(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] hover:bg-slate-50 dark:hover:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 disabled:opacity-50 cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Preview Screen Locally</span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Validated <code>app-control.json</code> Payload
              </span>
              <button
                type="button"
                disabled={!payloadJson}
                onClick={() => void handleCopyPayload()}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                {copiedPayload ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>Copy JSON</span>
                  </>
                )}
              </button>
            </div>
            <pre className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100 p-3.5 text-[11px] font-mono overflow-x-auto leading-relaxed">
              {payloadJson || '// Fix validation errors on the left to generate a valid control payload.'}
            </pre>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Note: Without a Service Worker, unpublishing GitHub Pages returns a direct server HTTP 404 once returning browsers have completed one-time legacy SW cleanup.
            </p>
          </div>
        </div>
      </div>

      {showLocalPreview && validation.payload && (
        <RemoteControlScreen
          controlState={{
            ...rc,
            status: validation.payload.status,
            message: validation.payload.message,
            minimumAppVersion: validation.payload.minimumAppVersion ?? '',
            updatedAt: validation.payload.updatedAt,
          }}
          checking={false}
          isOnline={isOnline}
          onRecheckStatus={() => void handleCheckStatus()}
          isPreviewModal
          onClosePreview={() => setShowLocalPreview(false)}
        />
      )}
    </div>
  );
};
