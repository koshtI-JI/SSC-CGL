import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  addRuntimeAiKeys,
  clearRuntimeAiKeyPool,
  getAiEngineStatus,
  getRuntimeAiKeyPoolSummary,
  refreshServerAiStatus,
  removeRuntimeAiKeyAt,
  subscribeAiEngineStatus,
  testAllConfiguredAiKeys,
  type AiEngineStatus,
} from '../lib/aiClient';
import type { KeyProbeResult, PoolStatusSummary, UniversalAiProvider } from '../lib/universalKeyPool';

interface AdminAiKeyPoolPanelProps {
  onNotify?: (type: 'ok' | 'err', text: string) => void;
}

const PROVIDER_LABELS: Record<UniversalAiProvider, string> = {
  openrouter: 'OpenRouter',
  groq: 'Groq',
  gemini: 'Google Gemini',
  anthropic: 'Anthropic Claude',
  xai: 'xAI Grok',
  cerebras: 'Cerebras',
  openai: 'OpenAI',
  custom: 'Custom Endpoint',
};

function formatStatusLabel(status: 'healthy' | 'cooldown' | 'unhealthy', cooldownSec: number): string {
  if (status === 'healthy') return 'Healthy';
  if (status === 'cooldown') return `Cooldown ${cooldownSec}s`;
  return cooldownSec > 0 ? `Unhealthy (${Math.ceil(cooldownSec / 60)}m)` : 'Unhealthy';
}

export const AdminAiKeyPoolPanel: React.FC<AdminAiKeyPoolPanelProps> = ({ onNotify }) => {
  const [aiStatus, setAiStatus] = useState<AiEngineStatus>(() => getAiEngineStatus());
  const [localPool, setLocalPool] = useState<PoolStatusSummary>(() => getRuntimeAiKeyPoolSummary());
  const [rawKeyInput, setRawKeyInput] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [testing, setTesting] = useState(false);
  const [proxyProbes, setProxyProbes] = useState<Map<number, KeyProbeResult>>(new Map());
  const [localProbes, setLocalProbes] = useState<Map<number, KeyProbeResult>>(new Map());
  const [lastTestSummary, setLastTestSummary] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeAiEngineStatus((next) => {
      setAiStatus(next);
      setLocalPool(getRuntimeAiKeyPoolSummary());
    });
    void refreshServerAiStatus();
    return unsub;
  }, []);

  const handleRefreshProxy = async () => {
    setRefreshing(true);
    try {
      const ok = await refreshServerAiStatus();
      setLocalPool(getRuntimeAiKeyPoolSummary());
      onNotify?.(
        'ok',
        ok
          ? 'Zero-leak AI proxy status refreshed.'
          : 'No live server/worker proxy detected; using local browser pool or offline bank.'
      );
    } finally {
      setRefreshing(false);
    }
  };

  const handleAddKeys = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = rawKeyInput.trim();
    if (!trimmed) {
      onNotify?.('err', 'Paste one or more API keys (or custom|url|model|key lines) first.');
      return;
    }
    const result = addRuntimeAiKeys(trimmed);
    setLocalPool(result.pool);
    setRawKeyInput('');
    if (result.addedCount === 0 && result.invalidCount > 0) {
      onNotify?.(
        'err',
        `Could not recognize ${result.invalidCount} entry(ies). Supported prefixes: sk-or-v1-, gsk_, AIza, sk-ant-, xai-, csk-, sk-, or custom|url|model|key.`
      );
      return;
    }
    const invalidSuffix =
      result.invalidCount > 0 ? ` (${result.invalidCount} unrecognized entry skipped)` : '';
    onNotify?.(
      'ok',
      `Added ${result.addedCount} key${result.addedCount === 1 ? '' : 's'} to local browser test pool${invalidSuffix}.`
    );
  };

  const handleRemoveLocalKey = (index: number) => {
    const updated = removeRuntimeAiKeyAt(index);
    setLocalPool(updated);
    setLocalProbes(new Map());
    onNotify?.('ok', 'Removed key from local browser pool.');
  };

  const handleClearLocalPool = () => {
    clearRuntimeAiKeyPool();
    setLocalPool(getRuntimeAiKeyPoolSummary());
    setLocalProbes(new Map());
    setLastTestSummary(null);
    onNotify?.('ok', 'Cleared all keys from local browser pool.');
  };

  const handleTestAllKeys = async () => {
    setTesting(true);
    setLastTestSummary(null);
    try {
      const res = await testAllConfiguredAiKeys();
      const nextProxyMap = new Map<number, KeyProbeResult>();
      for (const r of res.proxyResults) nextProxyMap.set(r.index, r);
      const nextLocalMap = new Map<number, KeyProbeResult>();
      for (const r of res.localResults) nextLocalMap.set(r.index, r);
      setProxyProbes(nextProxyMap);
      setLocalProbes(nextLocalMap);
      setLocalPool(res.localPool);

      const all = [...res.proxyResults, ...res.localResults];
      if (all.length === 0) {
        const msg =
          'No configured keys found in proxy or local browser pool. Add keys below or deploy Cloudflare Worker with AI_API_KEYS.';
        setLastTestSummary(msg);
        onNotify?.('err', msg);
        return;
      }
      const passed = all.filter((r) => r.ok).length;
      const msg = `Tested ${all.length} key${all.length === 1 ? '' : 's'}: ${passed} healthy, ${all.length - passed} failed or rate-limited.`;
      setLastTestSummary(msg);
      onNotify?.(passed > 0 ? 'ok' : 'err', msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to test configured AI keys.';
      setLastTestSummary(msg);
      onNotify?.('err', msg);
    } finally {
      setTesting(false);
    }
  };

  const activeRouteLabel = aiStatus.proxyUrl
    ? `External Serverless Proxy (${aiStatus.proxyUrl})`
    : aiStatus.serverProxyConfigured
      ? 'Local server.ts Zero-Leak Proxy (/api/ai/chat)'
      : localPool.totalKeys > 0
        ? `Admin Local-Browser Pool (${localPool.totalKeys} key${localPool.totalKeys === 1 ? '' : 's'})`
        : 'Offline Question Bank (No AI proxy or key active)';

  const serverPool = aiStatus.serverPoolStatus;

  return (
    <section
      aria-label="Universal AI Key Pool and Proxy Security"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex items-start gap-2.5">
          <KeyRound className="mt-0.5 h-5 w-5 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Universal AI Proxy &amp; Multi-Key Rotation Pool
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Auto-detects OpenRouter, Groq, Google Gemini, Anthropic, xAI, Cerebras, OpenAI, and custom endpoints with round-robin rotation and automatic 429/401 failover.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={refreshing}
            onClick={() => void handleRefreshProxy()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh Status</span>
          </button>
          <button
            type="button"
            disabled={testing}
            onClick={() => void handleTestAllKeys()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
          >
            <Activity className={`h-3.5 w-3.5 ${testing ? 'animate-pulse' : ''}`} aria-hidden="true" />
            <span>{testing ? 'Testing All Keys...' : 'Test All Keys'}</span>
          </button>
        </div>
      </div>

      {/* Zero-Leak Security Architecture Banner */}
      <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/25 px-3.5 py-3 text-xs text-emerald-950 dark:text-emerald-200">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
        <div className="space-y-1 leading-relaxed">
          <div className="font-semibold">
            Zero-Leak Architecture Active — AI keys are never bundled into dist/ or synced to Firestore
          </div>
          <p className="text-[11px] text-emerald-900/90 dark:text-emerald-200/80">
            For live students on GitHub Pages, deploy <code className="font-mono">cloudflare-worker/ai-proxy.ts</code> with encrypted <code className="font-mono">AI_API_KEYS</code> secrets and set <code className="font-mono">VITE_AI_PROXY_URL</code>. Keys pasted below stay strictly inside this Admin browser&apos;s localStorage for testing.
          </p>
        </div>
      </div>

      {/* Active Route & Server/Worker Proxy Pool Summary */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1020] p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <Cloud className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
            <span>Active AI Route</span>
          </div>
          <div className="mt-1 text-xs font-bold text-slate-900 dark:text-slate-100 break-all">
            {activeRouteLabel}
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1020] p-3.5">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Proxy Pool Keys (Server / Worker)
          </div>
          <div className="mt-1 font-mono text-sm font-bold text-slate-900 dark:text-slate-100">
            {serverPool
              ? `${serverPool.healthyKeys} healthy / ${serverPool.totalKeys} total`
              : aiStatus.serverProxyConfigured
                ? 'Configured (masked)'
                : '0 (not connected)'}
          </div>
          {serverPool && (serverPool.cooldownKeys > 0 || serverPool.unhealthyKeys > 0) && (
            <div className="mt-0.5 text-[11px] text-amber-700 dark:text-amber-300 font-mono">
              {serverPool.cooldownKeys} cooldown · {serverPool.unhealthyKeys} unhealthy
            </div>
          )}
        </div>
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1020] p-3.5">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Admin Local-Browser Pool
          </div>
          <div className="mt-1 font-mono text-sm font-bold text-slate-900 dark:text-slate-100">
            {localPool.healthyKeys} healthy / {localPool.totalKeys} total
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
            Model: {aiStatus.configuredModel}
          </div>
        </div>
      </div>

      {lastTestSummary && (
        <div
          role="status"
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1020] px-3.5 py-2.5 text-xs font-medium text-slate-800 dark:text-slate-200"
        >
          {lastTestSummary}
        </div>
      )}

      {/* Masked Server/Worker Proxy Pool Table (when reachable) */}
      {serverPool && serverPool.keys.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
            Server / Worker Proxy Keys (Encrypted Server-Side — Read-Only View)
          </div>
          <div className="space-y-1.5">
            {serverPool.keys.map((k) => {
              const probe = proxyProbes.get(k.index);
              return (
                <div
                  key={`proxy-${k.index}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1020] px-3 py-2 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-slate-500">#{k.index + 1}</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {PROVIDER_LABELS[k.provider]}
                    </span>
                    <code className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                      {k.maskedKey}
                    </code>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {k.model}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-[11px]">
                    {probe ? (
                      probe.ok ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          OK ({probe.latencyMs}ms)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-red-700 dark:text-red-400">
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          {probe.statusCode ? `HTTP ${probe.statusCode}` : 'Failed'} · {probe.message}
                        </span>
                      )
                    ) : (
                      <span
                        className={
                          k.status === 'healthy'
                            ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                            : k.status === 'cooldown'
                              ? 'font-semibold text-amber-700 dark:text-amber-300'
                              : 'font-semibold text-red-700 dark:text-red-400'
                        }
                      >
                        {formatStatusLabel(k.status, k.cooldownRemainingSec)}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Admin Local-Browser Multi-Key Input */}
      <form onSubmit={handleAddKeys} className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4">
        <div>
          <label
            htmlFor="admin-multi-key-input"
            className="block text-xs font-bold text-slate-800 dark:text-slate-200"
          >
            Add Keys to Local Admin Test Pool (Paste 1 or Many Keys — Comma or Newline Separated)
          </label>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Supports <code className="font-mono">sk-or-v1-...</code> (OpenRouter), <code className="font-mono">gsk_...</code> (Groq), <code className="font-mono">AIza...</code> (Gemini), <code className="font-mono">sk-ant-...</code> (Claude), <code className="font-mono">xai-...</code> (xAI), <code className="font-mono">csk-...</code> (Cerebras), <code className="font-mono">sk-...</code> (OpenAI), or <code className="font-mono">custom|https://api.example.com/v1/chat/completions|model|key</code>.
          </p>
          <textarea
            id="admin-multi-key-input"
            rows={3}
            value={rawKeyInput}
            onChange={(e) => setRawKeyInput(e.target.value)}
            placeholder={'sk-or-v1-...\ngsk_...\nAIza...\ncustom|https://api.deepseek.com/v1/chat/completions|deepseek-chat|sk-...'}
            spellCheck={false}
            autoComplete="off"
            className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-blue-600 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Keys to Local Pool</span>
          </button>
          {localPool.totalKeys > 0 && (
            <button
              type="button"
              onClick={handleClearLocalPool}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-800/60 bg-red-50 dark:bg-red-950/30 px-3 py-1.5 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear Local Pool</span>
            </button>
          )}
        </div>
      </form>

      {/* Masked Local-Browser Pool List */}
      {localPool.keys.length > 0 ? (
        <div className="space-y-1.5">
          <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
            Active Local-Browser Keys (Masked — Stored Locally Only)
          </div>
          {localPool.keys.map((k) => {
            const probe = localProbes.get(k.index);
            return (
              <div
                key={`local-${k.index}-${k.maskedKey}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1020] px-3 py-2 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] font-bold text-slate-500">#{k.index + 1}</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {PROVIDER_LABELS[k.provider]}
                  </span>
                  <code className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                    {k.maskedKey}
                  </code>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {k.model}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="font-mono text-[11px]">
                    {probe ? (
                      probe.ok ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          OK ({probe.latencyMs}ms)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-red-700 dark:text-red-400">
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          {probe.statusCode ? `HTTP ${probe.statusCode}` : 'Failed'} · {probe.message}
                        </span>
                      )
                    ) : (
                      <span
                        className={
                          k.status === 'healthy'
                            ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                            : k.status === 'cooldown'
                              ? 'font-semibold text-amber-700 dark:text-amber-300'
                              : 'font-semibold text-red-700 dark:text-red-400'
                        }
                      >
                        {formatStatusLabel(k.status, k.cooldownRemainingSec)}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove local key #${k.index + 1} (${k.maskedKey})`}
                    onClick={() => handleRemoveLocalKey(k.index)}
                    className="inline-flex items-center gap-1 rounded border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:border-red-300 hover:text-red-700 dark:hover:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          No local-browser override keys added. When <code className="font-mono">VITE_AI_PROXY_URL</code> or <code className="font-mono">server.ts</code> is configured, all AI calls automatically rotate across your server-side <code className="font-mono">AI_API_KEYS</code> pool.
        </p>
      )}

      {/* Zero-Downtime Multi-Key Failover & Firebase Domain Lock Readiness */}
      <AdminDeploymentHardeningChecklist
        serverPool={serverPool}
        localPool={localPool}
        proxyUrl={aiStatus.proxyUrl}
        onNotify={onNotify}
      />
    </section>
  );
};

interface AdminDeploymentHardeningChecklistProps {
  serverPool?: PoolStatusSummary | null;
  localPool: PoolStatusSummary;
  proxyUrl?: string | null;
  onNotify?: (type: 'ok' | 'err', text: string) => void;
}

const AdminDeploymentHardeningChecklist: React.FC<AdminDeploymentHardeningChecklistProps> = ({
  serverPool,
  localPool,
  proxyUrl,
  onNotify,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const configuredProviders = new Set<UniversalAiProvider>();
  for (const k of serverPool?.keys ?? []) configuredProviders.add(k.provider);
  for (const k of localPool.keys) configuredProviders.add(k.provider);

  const totalActiveKeys = (serverPool?.totalKeys ?? 0) + localPool.totalKeys;
  const distinctProviderCount = configuredProviders.size;
  const hasFailoverRedundancy = totalActiveKeys >= 2 && distinctProviderCount >= 2;

  const currentOriginRule =
    typeof window !== 'undefined' && window.location?.origin
      ? `${window.location.origin}/*`
      : null;

  const referrerRules = Array.from(
    new Set(
      [
        'https://koshti-ji.github.io/*',
        'http://localhost:*',
        ...(currentOriginRule ? [currentOriginRule] : []),
      ].filter(Boolean)
    )
  );

  const handleCopy = async (id: string, value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      onNotify?.('ok', `Copied ${label} to clipboard.`);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      onNotify?.('err', `Could not copy ${label}. Copy manually from the box.`);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0B1020] p-4 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" aria-hidden="true" />
          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Zero-Downtime AI Failover &amp; Firebase Domain Lock Readiness
            </h3>
            <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
              Keep live students unaffected by free-tier rate limits and restrict your Firebase Web API key strictly to authorized origins.
            </p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold tabular-nums whitespace-nowrap ${
            hasFailoverRedundancy
              ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
              : 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
          }`}
        >
          {hasFailoverRedundancy ? (
            <>
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              <span>Multi-Provider Ready ({distinctProviderCount} providers)</span>
            </>
          ) : (
            <>
              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
              <span>Single-Provider Risk ({totalActiveKeys} key{totalActiveKeys === 1 ? '' : 's'})</span>
            </>
          )}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {/* 1. Multi-Key Failover Guide */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-3.5 space-y-2.5">
          <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
            1. Zero-Downtime Multi-Key Pool (Cloudflare Worker)
          </div>
          <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
            Store 2–3 free keys from different providers (e.g. <span className="font-semibold text-slate-800 dark:text-slate-200">Groq + Gemini + OpenRouter</span>) comma-separated in Cloudflare secret <code className="font-mono">AI_API_KEYS</code>. On any HTTP 429 rate-limit, the worker fails over automatically in under 200ms.
          </p>
          <div className="flex items-center justify-between gap-2 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1020] px-2.5 py-1.5">
            <code className="truncate font-mono text-[11px] text-slate-800 dark:text-slate-200">
              npm run proxy:deploy
            </code>
            <button
              type="button"
              onClick={() => void handleCopy('proxy-cmd', 'npm run proxy:deploy', 'proxy deploy command')}
              className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111A2E] px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              {copiedId === 'proxy-cmd' ? (
                <>
                  <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Active Worker URL:{' '}
            <code className="font-mono text-slate-700 dark:text-slate-300 break-all">
              {proxyUrl || 'Not set in VITE_AI_PROXY_URL'}
            </code>
          </div>
        </div>

        {/* 2. Firebase HTTP Referrer Lock Guide */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-3.5 space-y-2.5">
          <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
            2. Firebase Web API Key Domain Lock (Google Cloud Console)
          </div>
          <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
            Open <span className="font-semibold text-slate-800 dark:text-slate-200">APIs &amp; Services → Credentials → Browser key → Website restrictions</span> and allow only these HTTP referrers so no external domain can abuse your Firebase quota:
          </p>
          <div className="space-y-1.5">
            {referrerRules.map((rule) => (
              <div
                key={rule}
                className="flex items-center justify-between gap-2 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1020] px-2.5 py-1.5"
              >
                <code className="truncate font-mono text-[11px] text-slate-800 dark:text-slate-200">
                  {rule}
                </code>
                <button
                  type="button"
                  onClick={() => void handleCopy(`ref-${rule}`, rule, rule)}
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111A2E] px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  {copiedId === `ref-${rule}` ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
