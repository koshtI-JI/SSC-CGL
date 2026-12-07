/**
 * Universal Multi-Provider AI Key Pool Manager (Isomorphic: Node.js, Cloudflare Workers, Browser)
 *
 * - Auto-detects provider from key prefix or `custom|baseUrl|model|apiKey` format.
 * - Round-Robin selection across healthy keys to prevent single-key rate limit exhaustion.
 * - Automatic failover in a single request:
 *   - HTTP 429 -> 90s cooldown, immediate retry with next healthy key.
 *   - HTTP 401/402/403 -> 30m unhealthy skip, immediate retry with next healthy key.
 *   - HTTP 5xx / timeout / network error -> immediate retry with next healthy key.
 * - Strict zero-leak design: never emits raw API keys in status, metadata, or error strings.
 */

export type UniversalAiProvider =
  | 'openrouter'
  | 'groq'
  | 'gemini'
  | 'anthropic'
  | 'xai'
  | 'cerebras'
  | 'openai'
  | 'custom';

export interface ProviderDefaults {
  provider: UniversalAiProvider;
  label: string;
  baseUrl: string;
  defaultModel: string;
  protocol: 'openai' | 'anthropic';
}

export const UNIVERSAL_PROVIDER_DEFAULTS: Record<UniversalAiProvider, ProviderDefaults> = {
  openrouter: {
    provider: 'openrouter',
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1/chat/completions',
    defaultModel: 'openrouter/free',
    protocol: 'openai',
  },
  groq: {
    provider: 'groq',
    label: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1/chat/completions',
    defaultModel: 'llama-3.3-70b-versatile',
    protocol: 'openai',
  },
  gemini: {
    provider: 'gemini',
    label: 'Google Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    defaultModel: 'gemini-2.5-flash',
    protocol: 'openai',
  },
  anthropic: {
    provider: 'anthropic',
    label: 'Anthropic Claude',
    baseUrl: 'https://api.anthropic.com/v1/messages',
    defaultModel: 'claude-3-5-haiku-latest',
    protocol: 'anthropic',
  },
  xai: {
    provider: 'xai',
    label: 'xAI (Grok)',
    baseUrl: 'https://api.x.ai/v1/chat/completions',
    defaultModel: 'grok-3-mini',
    protocol: 'openai',
  },
  cerebras: {
    provider: 'cerebras',
    label: 'Cerebras',
    baseUrl: 'https://api.cerebras.ai/v1/chat/completions',
    defaultModel: 'llama-3.3-70b',
    protocol: 'openai',
  },
  openai: {
    provider: 'openai',
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1/chat/completions',
    defaultModel: 'gpt-4o-mini',
    protocol: 'openai',
  },
  custom: {
    provider: 'custom',
    label: 'Custom API',
    baseUrl: '',
    defaultModel: '',
    protocol: 'openai',
  },
};

export interface KeyPoolModelOverrides {
  openrouter?: string;
  groq?: string;
  gemini?: string;
  openai?: string;
  anthropic?: string;
  xai?: string;
  cerebras?: string;
  defaultModel?: string;
}

export interface KeyPoolEntry {
  id: string;
  provider: UniversalAiProvider;
  providerLabel: string;
  baseUrl: string;
  model: string;
  apiKey: string;
  maskedKey: string;
  protocol: 'openai' | 'anthropic';
}

export interface KeyHealthSnapshot {
  index: number;
  provider: UniversalAiProvider;
  providerLabel: string;
  model: string;
  maskedKey: string;
  status: 'healthy' | 'cooldown' | 'unhealthy';
  cooldownRemainingSec: number;
  lastError: string | null;
  successCount: number;
  failureCount: number;
}

export interface PoolStatusSummary {
  totalKeys: number;
  healthyKeys: number;
  cooldownKeys: number;
  unhealthyKeys: number;
  providers: UniversalAiProvider[];
  defaultModel: string | null;
  keys: KeyHealthSnapshot[];
}

export interface UniversalChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface UniversalChatRequest {
  messages: UniversalChatMessage[];
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  timeoutMs?: number;
}

export interface UniversalChatUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface UniversalChatSuccess {
  ok: true;
  content: string;
  provider: UniversalAiProvider;
  providerLabel: string;
  model: string;
  keyIndex: number;
  maskedKey: string;
  usage: UniversalChatUsage;
  attemptsCount: number;
  poolSummary: {
    totalKeys: number;
    healthyKeys: number;
    cooldownKeys: number;
    unhealthyKeys: number;
  };
}

export interface UniversalChatFailure {
  ok: false;
  statusCode: number;
  error: string;
  attemptsCount: number;
  poolSummary: {
    totalKeys: number;
    healthyKeys: number;
    cooldownKeys: number;
    unhealthyKeys: number;
  };
}

export type UniversalChatResult = UniversalChatSuccess | UniversalChatFailure;

export interface KeyProbeResult {
  index: number;
  provider: UniversalAiProvider;
  providerLabel: string;
  model: string;
  maskedKey: string;
  ok: boolean;
  statusCode: number;
  latencyMs: number;
  message: string;
}

export const RATE_LIMIT_COOLDOWN_MS = 90_000; // 90 seconds on HTTP 429
export const AUTH_OR_CREDITS_COOLDOWN_MS = 30 * 60 * 1000; // 30 minutes on HTTP 401/402/403

const PLACEHOLDER_KEY_PATTERNS = [
  /^MY_GROQ_API_KEY$/i,
  /^YOUR_[A-Z0-9_]+$/i,
  /^REPLACE_ME$/i,
  /^sk-or-v1-key\d*$/i,
  /^gsk_key\d*$/i,
  /^AIzaSyKey\d*$/i,
  /^sk-proj-key\d*$/i,
];

export function isPlaceholderApiKey(raw: string): boolean {
  const clean = raw.trim();
  if (!clean || clean.length < 8) return true;
  return PLACEHOLDER_KEY_PATTERNS.some((re) => re.test(clean));
}

/**
 * Produces a safe masked display hint such as `sk-or-***89`, `gsk_***45`, or `AIza***12`.
 * Never returns the full API key.
 */
export function maskKeyHint(rawKey: string): string {
  const clean = rawKey.trim();
  if (!clean) return '***';
  if (clean.length <= 8) {
    return `${clean.slice(0, 2)}***${clean.slice(-2)}`;
  }
  const prefixLen = clean.startsWith('sk-or-v1-')
    ? 6
    : clean.startsWith('sk-ant-')
      ? 6
      : clean.startsWith('sk-proj-')
        ? 7
        : 4;
  return `${clean.slice(0, prefixLen)}***${clean.slice(-4)}`;
}

function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Parses a custom OpenAI-compatible endpoint entry:
 *   `custom|https://api.deepseek.com/v1/chat/completions|deepseek-chat|sk-ds-xxxx`
 */
export function parseCustomEndpointEntry(rawEntry: string): KeyPoolEntry | null {
  const trimmed = rawEntry.trim();
  if (!trimmed.toLowerCase().startsWith('custom|')) return null;

  const parts = trimmed.split('|');
  if (parts.length < 4) return null;

  const baseUrl = parts[1].trim();
  const model = parts[2].trim();
  const apiKey = parts.slice(3).join('|').trim();

  if (!isValidHttpUrl(baseUrl) || !model || isPlaceholderApiKey(apiKey)) {
    return null;
  }

  let hostLabel = 'Custom API';
  try {
    hostLabel = `Custom (${new URL(baseUrl).hostname})`;
  } catch {
    // Keep fallback label
  }

  return {
    id: `custom::${baseUrl}::${model}::${maskKeyHint(apiKey)}`,
    provider: 'custom',
    providerLabel: hostLabel,
    baseUrl,
    model,
    apiKey,
    maskedKey: maskKeyHint(apiKey),
    protocol: 'openai',
  };
}

/**
 * Auto-detects the AI provider, endpoint URL, and default model from any API key prefix.
 */
export function detectProviderFromKey(
  rawKey: string,
  overrides?: KeyPoolModelOverrides
): KeyPoolEntry | null {
  const trimmed = rawKey.trim();
  if (!trimmed) return null;

  if (trimmed.toLowerCase().startsWith('custom|')) {
    return parseCustomEndpointEntry(trimmed);
  }

  if (isPlaceholderApiKey(trimmed)) return null;

  let provider: UniversalAiProvider | null = null;
  if (/^sk-or-(?:v1-)?[0-9A-Za-z_-]{6,}/.test(trimmed)) {
    provider = 'openrouter';
  } else if (/^gsk_[0-9A-Za-z_-]{6,}/.test(trimmed)) {
    provider = 'groq';
  } else if (/^(?:AIza[0-9A-Za-z_-]{8,}|AQ\.[0-9A-Za-z._-]{8,})/.test(trimmed)) {
    provider = 'gemini';
  } else if (/^sk-ant-[0-9A-Za-z_-]{6,}/.test(trimmed)) {
    provider = 'anthropic';
  } else if (/^xai-[0-9A-Za-z_-]{6,}/.test(trimmed)) {
    provider = 'xai';
  } else if (/^csk-[0-9A-Za-z_-]{6,}/.test(trimmed)) {
    provider = 'cerebras';
  } else if (/^sk-(?:proj-)?[0-9A-Za-z_-]{6,}/.test(trimmed)) {
    provider = 'openai';
  }

  if (!provider) return null;

  const defaults = UNIVERSAL_PROVIDER_DEFAULTS[provider];
  const providerOverride =
    provider === 'openrouter'
      ? overrides?.openrouter
      : provider === 'groq'
        ? overrides?.groq
        : provider === 'gemini'
          ? overrides?.gemini
          : provider === 'anthropic'
            ? overrides?.anthropic
            : provider === 'xai'
              ? overrides?.xai
              : provider === 'cerebras'
                ? overrides?.cerebras
                : overrides?.openai;

  const model =
    (providerOverride && providerOverride.trim()) ||
    defaults.defaultModel;

  return {
    id: `${provider}::${model}::${maskKeyHint(trimmed)}`,
    provider,
    providerLabel: defaults.label,
    baseUrl: defaults.baseUrl,
    model,
    apiKey: trimmed,
    maskedKey: maskKeyHint(trimmed),
    protocol: defaults.protocol,
  };
}

function splitKeyEntries(raw: string | undefined | null): string[] {
  if (!raw || typeof raw !== 'string') return [];
  return raw
    .split(/[\n,;]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * Parses a raw comma/newline-separated list of mixed keys and `custom|url|model|key` entries
 * into deduplicated `KeyPoolEntry` items.
 */
export function parseRawKeyList(
  rawList: string | string[],
  overrides?: KeyPoolModelOverrides
): KeyPoolEntry[] {
  const tokens = Array.isArray(rawList)
    ? rawList.flatMap((item) => splitKeyEntries(item))
    : splitKeyEntries(rawList);

  const seen = new Set<string>();
  const entries: KeyPoolEntry[] = [];

  for (const token of tokens) {
    const resolved = detectProviderFromKey(token, overrides);
    if (!resolved) continue;
    const dedupeKey = `${resolved.provider}|${resolved.baseUrl}|${resolved.model}|${resolved.apiKey}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    entries.push(resolved);
  }

  return entries;
}

export interface ServerKeyPoolEnv {
  AI_API_KEYS?: string;
  AI_CUSTOM_ENDPOINTS?: string;
  AI_OPENROUTER_MODEL?: string;
  AI_GROQ_MODEL?: string;
  AI_GEMINI_MODEL?: string;
  AI_OPENAI_MODEL?: string;
  AI_ANTHROPIC_MODEL?: string;
  AI_XAI_MODEL?: string;
  AI_CEREBRAS_MODEL?: string;
  // Legacy server-only single-key env vars (NEVER VITE_*)
  AI_API_KEY?: string;
  AI_API_URL?: string;
  AI_MODEL?: string;
  OPENROUTER_API_KEY?: string;
  GROQ_API_KEY?: string;
  GEMINI_API_KEY?: string;
  GOOGLE_API_KEY?: string;
  OPENAI_API_KEY?: string;
  ANTHROPIC_API_KEY?: string;
  XAI_API_KEY?: string;
  CEREBRAS_API_KEY?: string;
}

/**
 * Parses server-only environment variables (`AI_API_KEYS`, `AI_CUSTOM_ENDPOINTS`,
 * and legacy non-`VITE_` provider keys) into an ordered `KeyPoolEntry[]`.
 * Intentionally ignores any `VITE_*` variables to uphold zero-leak security.
 */
export function parseKeyPoolFromEnv(env: ServerKeyPoolEnv): KeyPoolEntry[] {
  const overrides: KeyPoolModelOverrides = {
    openrouter: env.AI_OPENROUTER_MODEL?.trim() || undefined,
    groq: env.AI_GROQ_MODEL?.trim() || undefined,
    gemini: env.AI_GEMINI_MODEL?.trim() || undefined,
    openai: env.AI_OPENAI_MODEL?.trim() || undefined,
    anthropic: env.AI_ANTHROPIC_MODEL?.trim() || undefined,
    xai: env.AI_XAI_MODEL?.trim() || undefined,
    cerebras: env.AI_CEREBRAS_MODEL?.trim() || undefined,
    defaultModel: env.AI_MODEL?.trim() || undefined,
  };

  const combinedRaw: string[] = [
    ...splitKeyEntries(env.AI_API_KEYS),
    ...splitKeyEntries(env.AI_CUSTOM_ENDPOINTS),
  ];

  // Legacy single-provider server keys (never VITE_*)
  const legacySingleKeys = [
    env.OPENROUTER_API_KEY,
    env.GROQ_API_KEY,
    env.GEMINI_API_KEY,
    env.GOOGLE_API_KEY,
    env.OPENAI_API_KEY,
    env.ANTHROPIC_API_KEY,
    env.XAI_API_KEY,
    env.CEREBRAS_API_KEY,
  ];
  for (const k of legacySingleKeys) {
    if (k && k.trim()) combinedRaw.push(k.trim());
  }

  // Legacy AI_API_KEY + optional AI_API_URL + AI_MODEL
  const legacyKey = env.AI_API_KEY?.trim() || '';
  const legacyUrl = env.AI_API_URL?.trim() || '';
  const legacyModel = env.AI_MODEL?.trim() || '';
  if (legacyKey && !isPlaceholderApiKey(legacyKey)) {
    if (legacyUrl && isValidHttpUrl(legacyUrl) && legacyModel) {
      combinedRaw.push(`custom|${legacyUrl}|${legacyModel}|${legacyKey}`);
    } else {
      combinedRaw.push(legacyKey);
    }
  }

  return parseRawKeyList(combinedRaw, overrides);
}

interface InternalKeyState {
  entry: KeyPoolEntry;
  status: 'healthy' | 'cooldown' | 'unhealthy';
  blockedUntilMs: number;
  lastError: string | null;
  successCount: number;
  failureCount: number;
}

function parseRetryAfterHeaderMs(res: Response, fallbackMs: number): number {
  const header = res.headers?.get?.('retry-after');
  if (!header) return fallbackMs;
  const asNum = Number(header);
  if (Number.isFinite(asNum) && asNum > 0) {
    return Math.min(300_000, Math.max(15_000, Math.round(asNum * 1000)));
  }
  return fallbackMs;
}

function sanitizeErrorSnippet(raw: string, apiKey: string): string {
  const clean = raw.replace(/\s+/g, ' ').trim().slice(0, 180);
  if (!apiKey) return clean;
  return clean.split(apiKey).join(maskKeyHint(apiKey));
}

export class UniversalAiKeyPool {
  private readonly states: InternalKeyState[];
  private nextStartIndex = 0;
  private readonly nowFn: () => number;
  private readonly rateLimitCooldownMs: number;
  private readonly authFailureCooldownMs: number;

  constructor(
    entries: KeyPoolEntry[],
    options?: {
      nowFn?: () => number;
      rateLimitCooldownMs?: number;
      authFailureCooldownMs?: number;
    }
  ) {
    this.states = entries.map((entry) => ({
      entry,
      status: 'healthy',
      blockedUntilMs: 0,
      lastError: null,
      successCount: 0,
      failureCount: 0,
    }));
    this.nowFn = options?.nowFn ?? (() => Date.now());
    this.rateLimitCooldownMs = options?.rateLimitCooldownMs ?? RATE_LIMIT_COOLDOWN_MS;
    this.authFailureCooldownMs = options?.authFailureCooldownMs ?? AUTH_OR_CREDITS_COOLDOWN_MS;
  }

  get size(): number {
    return this.states.length;
  }

  private refreshExpiredBlocks(nowMs: number): void {
    for (const s of this.states) {
      if (s.status !== 'healthy' && s.blockedUntilMs > 0 && nowMs >= s.blockedUntilMs) {
        s.status = 'healthy';
        s.blockedUntilMs = 0;
      }
    }
  }

  getPoolStatus(): PoolStatusSummary {
    const nowMs = this.nowFn();
    this.refreshExpiredBlocks(nowMs);

    let healthyKeys = 0;
    let cooldownKeys = 0;
    let unhealthyKeys = 0;
    const providerSet = new Set<UniversalAiProvider>();

    const keys: KeyHealthSnapshot[] = this.states.map((s, index) => {
      providerSet.add(s.entry.provider);
      if (s.status === 'healthy') healthyKeys += 1;
      else if (s.status === 'cooldown') cooldownKeys += 1;
      else unhealthyKeys += 1;

      const remainingMs = s.blockedUntilMs > nowMs ? s.blockedUntilMs - nowMs : 0;
      return {
        index,
        provider: s.entry.provider,
        providerLabel: s.entry.providerLabel,
        model: s.entry.model,
        maskedKey: s.entry.maskedKey,
        status: s.status,
        cooldownRemainingSec: remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0,
        lastError: s.lastError,
        successCount: s.successCount,
        failureCount: s.failureCount,
      };
    });

    return {
      totalKeys: this.states.length,
      healthyKeys,
      cooldownKeys,
      unhealthyKeys,
      providers: Array.from(providerSet),
      defaultModel: this.states[0]?.entry.model ?? null,
      keys,
    };
  }

  private getCompactSummary() {
    const full = this.getPoolStatus();
    return {
      totalKeys: full.totalKeys,
      healthyKeys: full.healthyKeys,
      cooldownKeys: full.cooldownKeys,
      unhealthyKeys: full.unhealthyKeys,
    };
  }

  private async invokeSingleEntry(
    entry: KeyPoolEntry,
    req: UniversalChatRequest,
    fetchImpl: typeof fetch
  ): Promise<{
    ok: boolean;
    status: number;
    retryAfterMs?: number;
    content?: string;
    usage?: UniversalChatUsage;
    errorDetail?: string;
  }> {
    const temperature =
      typeof req.temperature === 'number'
        ? Math.max(0, Math.min(1, req.temperature))
        : 0.3;
    const maxTokens =
      typeof req.maxTokens === 'number'
        ? Math.max(8, Math.min(8192, Math.round(req.maxTokens)))
        : 1200;
    const timeoutMs = req.timeoutMs ?? 45_000;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      if (entry.protocol === 'anthropic') {
        const systemParts = req.messages
          .filter((m) => m.role === 'system')
          .map((m) => m.content.trim())
          .filter(Boolean);
        const anthropicMessages = req.messages
          .filter((m) => m.role !== 'system')
          .map((m) => ({
            role: m.role === 'assistant' ? 'assistant' : 'user',
            content: m.content,
          }));
        if (anthropicMessages.length === 0 && systemParts.length > 0) {
          anthropicMessages.push({ role: 'user', content: systemParts.join('\n\n') });
        }

        const payload: Record<string, unknown> = {
          model: entry.model,
          max_tokens: maxTokens,
          temperature,
          messages: anthropicMessages,
        };
        if (systemParts.length > 0) {
          payload.system = systemParts.join('\n\n');
        }

        const res = await fetchImpl(entry.baseUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': entry.apiKey,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        if (!res.ok) {
          let detail = `HTTP ${res.status}`;
          try {
            const errJson = (await res.json()) as { error?: { message?: string } };
            if (errJson?.error?.message) {
              detail = `HTTP ${res.status}: ${sanitizeErrorSnippet(errJson.error.message, entry.apiKey)}`;
            }
          } catch {
            // Ignore non-JSON error body
          }
          return {
            ok: false,
            status: res.status,
            retryAfterMs:
              res.status === 429
                ? parseRetryAfterHeaderMs(res, this.rateLimitCooldownMs)
                : undefined,
            errorDetail: detail,
          };
        }

        const data = (await res.json()) as {
          content?: Array<{ type?: string; text?: string }>;
          usage?: { input_tokens?: number; output_tokens?: number };
        };
        const text = (data.content || [])
          .filter((block) => block && typeof block.text === 'string')
          .map((block) => block.text as string)
          .join('')
          .trim();

        if (!text) {
          return { ok: false, status: 502, errorDetail: 'Empty completion from Anthropic.' };
        }

        const promptTokens = Number(data.usage?.input_tokens) || 0;
        const completionTokens = Number(data.usage?.output_tokens) || 0;
        return {
          ok: true,
          status: 200,
          content: text,
          usage: {
            promptTokens,
            completionTokens,
            totalTokens: promptTokens + completionTokens,
          },
        };
      }

      // OpenAI-compatible protocol (OpenRouter, Groq, Gemini, OpenAI, xAI, Cerebras, Custom)
      const sendOpenAiRequest = async (withJsonMode: boolean): Promise<Response> => {
        const body: Record<string, unknown> = {
          model: entry.model,
          messages: req.messages,
          temperature,
          max_tokens: maxTokens,
        };
        if (withJsonMode) {
          body.response_format = { type: 'json_object' };
        }

        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${entry.apiKey}`,
        };
        if (entry.provider === 'openrouter') {
          headers['HTTP-Referer'] = 'https://koshti-ji.github.io/SSC-CGL/';
          headers['X-Title'] = 'Path to CGL';
        }

        return fetchImpl(entry.baseUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify(body),
          signal: controller.signal,
        });
      };

      let res = await sendOpenAiRequest(Boolean(req.jsonMode));
      if (res.status === 400 && req.jsonMode) {
        res = await sendOpenAiRequest(false);
      }

      if (!res.ok) {
        let detail = `HTTP ${res.status}`;
        try {
          const errJson = (await res.json()) as { error?: { message?: string } };
          if (errJson?.error?.message) {
            detail = `HTTP ${res.status}: ${sanitizeErrorSnippet(errJson.error.message, entry.apiKey)}`;
          }
        } catch {
          // Ignore non-JSON error body
        }
        return {
          ok: false,
          status: res.status,
          retryAfterMs:
            res.status === 429
              ? parseRetryAfterHeaderMs(res, this.rateLimitCooldownMs)
              : undefined,
          errorDetail: detail,
        };
      }

      const data = (await res.json()) as {
        choices?: Array<{
          message?: {
            content?: string | null;
            reasoning?: string | null;
            reasoning_content?: string | null;
          };
        }>;
        usage?: {
          prompt_tokens?: number;
          completion_tokens?: number;
          total_tokens?: number;
        };
      };
      const firstMsg = data?.choices?.[0]?.message;
      const content =
        (typeof firstMsg?.content === 'string' && firstMsg.content.trim()) ||
        (typeof firstMsg?.reasoning === 'string' && firstMsg.reasoning.trim()) ||
        (typeof firstMsg?.reasoning_content === 'string' && firstMsg.reasoning_content.trim()) ||
        '';
      if (!content) {
        return { ok: false, status: 502, errorDetail: 'Empty completion content.' };
      }

      const promptTokens = Number(data?.usage?.prompt_tokens) || 0;
      const completionTokens = Number(data?.usage?.completion_tokens) || 0;
      const totalTokens = Number(data?.usage?.total_tokens) || promptTokens + completionTokens;
      return {
        ok: true,
        status: 200,
        content,
        usage: { promptTokens, completionTokens, totalTokens },
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error or timeout';
      return {
        ok: false,
        status: 504,
        errorDetail: sanitizeErrorSnippet(msg, entry.apiKey),
      };
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Executes a chat completion using Round-Robin key selection and automatic failover
   * across every healthy key in the pool.
   */
  async executeChatCompletion(
    req: UniversalChatRequest,
    fetchImpl: typeof fetch = globalThis.fetch
  ): Promise<UniversalChatResult> {
    if (this.states.length === 0) {
      return {
        ok: false,
        statusCode: 503,
        error: 'No AI API keys configured in proxy pool.',
        attemptsCount: 0,
        poolSummary: this.getCompactSummary(),
      };
    }

    const nowMs = this.nowFn();
    this.refreshExpiredBlocks(nowMs);

    const n = this.states.length;
    const startIdx = this.nextStartIndex % n;
    // Advance round-robin pointer for the next incoming request
    this.nextStartIndex = (startIdx + 1) % n;

    const orderedIndices: number[] = [];
    for (let offset = 0; offset < n; offset += 1) {
      const idx = (startIdx + offset) % n;
      if (this.states[idx].status === 'healthy') {
        orderedIndices.push(idx);
      }
    }

    if (orderedIndices.length === 0) {
      const status = this.getPoolStatus();
      const soonestSec = status.keys
        .filter((k) => k.cooldownRemainingSec > 0)
        .reduce((min, k) => Math.min(min, k.cooldownRemainingSec), Number.POSITIVE_INFINITY);
      const waitHint = Number.isFinite(soonestSec)
        ? ` Next key recovers in ~${soonestSec}s.`
        : '';
      return {
        ok: false,
        statusCode: 429,
        error: `All ${n} AI keys are currently rate-limited or paused.${waitHint}`,
        attemptsCount: 0,
        poolSummary: this.getCompactSummary(),
      };
    }

    const failureNotes: string[] = [];
    let attemptsCount = 0;
    let lastStatusCode = 502;

    for (const idx of orderedIndices) {
      const slot = this.states[idx];
      attemptsCount += 1;
      const attempt = await this.invokeSingleEntry(slot.entry, req, fetchImpl);

      if (attempt.ok && attempt.content) {
        slot.status = 'healthy';
        slot.blockedUntilMs = 0;
        slot.lastError = null;
        slot.successCount += 1;

        const promptChars = req.messages.reduce((sum, m) => sum + (m.content?.length ?? 0), 0);
        const fallbackPromptTok = Math.max(1, Math.ceil(promptChars / 4));
        const fallbackCompletionTok = Math.max(1, Math.ceil(attempt.content.length / 4));
        const usage: UniversalChatUsage = {
          promptTokens: attempt.usage?.promptTokens || fallbackPromptTok,
          completionTokens: attempt.usage?.completionTokens || fallbackCompletionTok,
          totalTokens:
            attempt.usage?.totalTokens ||
            (attempt.usage?.promptTokens || fallbackPromptTok) +
              (attempt.usage?.completionTokens || fallbackCompletionTok),
        };

        return {
          ok: true,
          content: attempt.content,
          provider: slot.entry.provider,
          providerLabel: slot.entry.providerLabel,
          model: slot.entry.model,
          keyIndex: idx,
          maskedKey: slot.entry.maskedKey,
          usage,
          attemptsCount,
          poolSummary: this.getCompactSummary(),
        };
      }

      lastStatusCode = attempt.status;
      slot.failureCount += 1;
      slot.lastError = attempt.errorDetail || `HTTP ${attempt.status}`;

      if (attempt.status === 429) {
        slot.status = 'cooldown';
        slot.blockedUntilMs = this.nowFn() + (attempt.retryAfterMs ?? this.rateLimitCooldownMs);
      } else if (attempt.status === 401 || attempt.status === 402 || attempt.status === 403) {
        slot.status = 'unhealthy';
        slot.blockedUntilMs = this.nowFn() + this.authFailureCooldownMs;
      }

      failureNotes.push(
        `#${idx + 1} ${slot.entry.providerLabel} (${slot.entry.maskedKey}): ${slot.lastError}`
      );
    }

    return {
      ok: false,
      statusCode: lastStatusCode === 429 ? 429 : 502,
      error: `All attempted AI keys failed (${failureNotes.join(' | ')})`,
      attemptsCount,
      poolSummary: this.getCompactSummary(),
    };
  }

  /**
   * Probes every key in the pool individually with a lightweight 1-word check and updates health state.
   */
  async testAllKeys(fetchImpl: typeof fetch = globalThis.fetch): Promise<KeyProbeResult[]> {
    const results = await Promise.all(
      this.states.map(async (slot, index): Promise<KeyProbeResult> => {
        const startedAt = Date.now();
        const res = await this.invokeSingleEntry(
          slot.entry,
          {
            messages: [{ role: 'user', content: 'Reply with single word: OK' }],
            temperature: 0,
            maxTokens: 128,
            timeoutMs: 25_000,
          },
          fetchImpl
        );
        const latencyMs = Math.max(1, Date.now() - startedAt);
        if (res.ok) {
          slot.status = 'healthy';
          slot.blockedUntilMs = 0;
          slot.lastError = null;
          slot.successCount += 1;
          return {
            index,
            provider: slot.entry.provider,
            providerLabel: slot.entry.providerLabel,
            model: slot.entry.model,
            maskedKey: slot.entry.maskedKey,
            ok: true,
            statusCode: 200,
            latencyMs,
            message: `Healthy (${slot.entry.model})`,
          };
        }

        slot.failureCount += 1;
        slot.lastError = res.errorDetail || `HTTP ${res.status}`;
        if (res.status === 429) {
          slot.status = 'cooldown';
          slot.blockedUntilMs = this.nowFn() + (res.retryAfterMs ?? this.rateLimitCooldownMs);
        } else if (res.status === 401 || res.status === 402 || res.status === 403) {
          slot.status = 'unhealthy';
          slot.blockedUntilMs = this.nowFn() + this.authFailureCooldownMs;
        }
        return {
          index,
          provider: slot.entry.provider,
          providerLabel: slot.entry.providerLabel,
          model: slot.entry.model,
          maskedKey: slot.entry.maskedKey,
          ok: false,
          statusCode: res.status,
          latencyMs,
          message: slot.lastError,
        };
      })
    );
    return results;
  }
}
