import type { AiProviderConfig, AiProviderPreset, QuestionInput, SubjectKey } from '../types/exam';
import {
  buildPdfExtractionPrompt,
  parseAiPdfQuestionsJson,
  type IngestedQuestionDraft,
  type PdfPageChunk,
  type StrictIngestSubjectName,
} from '../utils/pdfIngestor';
import {
  buildRawTextMcqExtractionPrompt,
  parseExtractedMcqJson,
  type ExtractedPdfQuestionRow,
} from '../utils/pdfQuestionExtractor';
import {
  fetchStaticGKQuestions,
  isGeneralAwarenessSubjectOrTopic,
} from '../utils/staticGkBank';
import { getExamPatternConfig, validateQuestionBatch } from '../utils/sscExamIntelligence';
import {
  buildSscExamRulesBrief,
  buildSscSyllabusPromptContext,
} from '../utils/syllabusTaxonomy';
import {
  detectProviderFromKey,
  parseRawKeyList,
  UniversalAiKeyPool,
  type KeyProbeResult,
  type PoolStatusSummary,
  type UniversalAiProvider,
} from './universalKeyPool';

export interface AiSessionTelemetry {
  callsCount: number;
  estimatedPromptChars: number;
  estimatedCompletionChars: number;
  reportedTotalTokens: number;
  lastCallAtMs: number | null;
}

export interface AiUsageEvent {
  feature: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

type AiUsageReporter = (event: AiUsageEvent) => void;
let registeredAiUsageReporter: AiUsageReporter | null = null;

export function registerAiUsageReporter(reporter: AiUsageReporter | null): void {
  registeredAiUsageReporter = reporter;
}

const aiSessionTelemetry: AiSessionTelemetry = {
  callsCount: 0,
  estimatedPromptChars: 0,
  estimatedCompletionChars: 0,
  reportedTotalTokens: 0,
  lastCallAtMs: null,
};

export function getAiSessionTelemetry(): AiSessionTelemetry {
  return { ...aiSessionTelemetry };
}

export interface AiClientEnvLike {
  VITE_AI_PROXY_URL?: unknown;
  VITE_GATEWAY_BASE_URL?: unknown;
  VITE_GROQ_API_KEY?: unknown;
  VITE_GEMINI_API_KEY?: unknown;
  VITE_GOOGLE_API_KEY?: unknown;
  VITE_AI_API_KEY?: unknown;
  VITE_AI_API_URL?: unknown;
  VITE_AI_MODEL?: unknown;
}

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

export const AI_PROVIDER_PRESETS: Record<
  AiProviderPreset,
  { label: string; baseUrl: string; defaultModel: string; placeholderKey: string }
> = {
  groq: {
    label: 'Groq Cloud (Fast Inference)',
    baseUrl: 'https://api.groq.com/openai/v1/chat/completions',
    defaultModel: 'llama-3.3-70b-versatile',
    placeholderKey: 'gsk_... (Groq API key)',
  },
  openai: {
    label: 'OpenAI (GPT-4o / o-series)',
    baseUrl: 'https://api.openai.com/v1/chat/completions',
    defaultModel: 'gpt-4o-mini',
    placeholderKey: 'sk-proj-... or sk-... (OpenAI API key)',
  },
  gemini: {
    label: 'Google Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    defaultModel: 'gemini-2.5-flash',
    placeholderKey: 'AIza... (Gemini API key)',
  },
  openrouter: {
    label: 'OpenRouter (Multi-Model Gateway)',
    baseUrl: 'https://openrouter.ai/api/v1/chat/completions',
    defaultModel: 'openrouter/free',
    placeholderKey: 'sk-or-v1-... (OpenRouter key)',
  },
  anthropic: {
    label: 'Anthropic Claude',
    baseUrl: 'https://api.anthropic.com/v1/messages',
    defaultModel: 'claude-3-5-haiku-latest',
    placeholderKey: 'sk-ant-... (Anthropic key)',
  },
  xai: {
    label: 'xAI (Grok)',
    baseUrl: 'https://api.x.ai/v1/chat/completions',
    defaultModel: 'grok-3-mini',
    placeholderKey: 'xai-... (xAI API key)',
  },
  cerebras: {
    label: 'Cerebras',
    baseUrl: 'https://api.cerebras.ai/v1/chat/completions',
    defaultModel: 'llama-3.3-70b',
    placeholderKey: 'csk-... (Cerebras key)',
  },
  together: {
    label: 'Together AI',
    baseUrl: 'https://api.together.xyz/v1/chat/completions',
    defaultModel: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',
    placeholderKey: 'Paste Together API key',
  },
  custom: {
    label: 'Custom OpenAI-Compatible Endpoint',
    baseUrl: 'https://api.groq.com/openai/v1/chat/completions',
    defaultModel: 'llama-3.3-70b-versatile',
    placeholderKey: 'custom|baseUrl|model|apiKey',
  },
};

/**
 * Ordered fallback list of Groq models. The first model is tried first; if the
 * request fails (e.g. HTTP 404/400 because a model was decommissioned), the next
 * model is attempted automatically until one succeeds.
 */
export const GROQ_MODELS = [
  'openai/gpt-oss-120b',
  'openai/gpt-oss-20b',
  'llama-3.3-70b-versatile',
  'meta-llama/llama-4-scout-17b-16e-instruct',
  'llama-3.1-8b-instant',
];

/**
 * Ordered fallback list of Google Gemini models (OpenAI-compatible endpoint).
 */
export const GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-flash-latest',
  'gemini-flash-lite-latest',
  'gemini-3-flash-preview',
  'gemini-3.1-flash-lite',
  'gemini-2.5-flash-lite',
];

const AI_CACHE_STORAGE_KEY = 'getcgl_ai_cache_v1';
export const RUNTIME_GROQ_KEY_STORAGE_KEY = 'getcgl_runtime_groq_key_v1';
export const RUNTIME_AI_CONFIG_STORAGE_KEY = 'getcgl_runtime_ai_config_v1';
export const RUNTIME_AI_KEY_POOL_STORAGE_KEY = 'getcgl_runtime_ai_keys_v1';
const MAX_AI_CACHE_ENTRIES = 100;
const AI_EXPLAIN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const AI_FORMULA_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const AI_TRANSLATION_TTL_MS = 14 * 24 * 60 * 60 * 1000;
const AI_POSTMORTEM_TTL_MS = 24 * 60 * 60 * 1000;
const DEFAULT_RATE_LIMIT_COOLDOWN_MS = 45 * 1000;

export interface AiEngineStatus {
  hasKey: boolean;
  keySource: 'ui' | 'env' | 'server' | 'none';
  maskedKey: string | null;
  provider: AiProviderPreset;
  baseUrl: string;
  configuredModel: string;
  rateLimitedUntilMs: number | null;
  rateLimitRemainingSec: number;
  lastError: string | null;
  lastUsedModel: string | null;
  cacheEntries: number;
  serverProxyConfigured?: boolean;
  serverProxyModel?: string | null;
  proxyUrl?: string | null;
  serverPoolStatus?: PoolStatusSummary | null;
  localPoolCount?: number;
}

type AiStatusListener = (status: AiEngineStatus) => void;
const aiStatusListeners = new Set<AiStatusListener>();
const modelCooldownUntilMs = new Map<string, number>();
let globalRateLimitedUntilMs: number | null = null;
let lastAiErrorMessage: string | null = null;
let lastUsedAiModel: string | null = null;
let memoryRuntimeGroqKey: string | null = null;
let memoryRuntimeAiConfig: Partial<AiProviderConfig> | null = null;
let memoryRuntimeRawKeys: string[] | null = null;
let runtimeLocalKeyPool: UniversalAiKeyPool | null = null;
let serverProxyConfigured = false;
let serverProxyModel: string | null = null;
let serverProxyProvider: AiProviderPreset = 'openrouter';
let serverProxyPoolStatus: PoolStatusSummary | null = null;

interface CachedAiEntry {
  value: unknown;
  savedAtMs: number;
  ttlMs: number;
}

const memoryAiCache = new Map<string, CachedAiEntry>();
const inFlightRequests = new Map<string, Promise<unknown>>();

function hashCacheKey(raw: string): string {
  let h = 2166136261;
  for (let i = 0; i < raw.length; i += 1) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return `k_${h.toString(36)}_${raw.length}`;
}

function readAiCacheMap(): Record<string, CachedAiEntry> {
  const result: Record<string, CachedAiEntry> = {};
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(AI_CACHE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, CachedAiEntry>;
        if (parsed && typeof parsed === 'object') {
          Object.assign(result, parsed);
        }
      }
    } catch {
      // Ignore malformed cache
    }
  }
  for (const [k, v] of memoryAiCache.entries()) {
    result[k] = v;
  }
  return result;
}

function getCachedAiValue<T>(key: string): T | null {
  const now = Date.now();
  const mem = memoryAiCache.get(key);
  if (mem && now - mem.savedAtMs <= mem.ttlMs) {
    return mem.value as T;
  }
  if (typeof localStorage !== 'undefined') {
    const map = readAiCacheMap();
    const hit = map[key];
    if (hit && typeof hit.savedAtMs === 'number' && typeof hit.ttlMs === 'number' && now - hit.savedAtMs <= hit.ttlMs) {
      memoryAiCache.set(key, hit);
      return hit.value as T;
    }
  }
  return null;
}

function setCachedAiValue(key: string, value: unknown, ttlMs: number): void {
  const entry: CachedAiEntry = { value, savedAtMs: Date.now(), ttlMs };
  memoryAiCache.set(key, entry);
  if (memoryAiCache.size > MAX_AI_CACHE_ENTRIES) {
    const oldest = Array.from(memoryAiCache.entries()).sort((a, b) => a[1].savedAtMs - b[1].savedAtMs);
    for (const [oldKey] of oldest.slice(0, memoryAiCache.size - MAX_AI_CACHE_ENTRIES)) {
      memoryAiCache.delete(oldKey);
    }
  }
  if (typeof localStorage !== 'undefined') {
    try {
      const map = readAiCacheMap();
      map[key] = entry;
      const entries = Object.entries(map)
        .filter(([, v]) => v && typeof v.savedAtMs === 'number')
        .sort((a, b) => b[1].savedAtMs - a[1].savedAtMs)
        .slice(0, MAX_AI_CACHE_ENTRIES);
      localStorage.setItem(AI_CACHE_STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)));
    } catch {
      // Ignore storage quota issues
    }
  }
  notifyAiStatusListeners();
}

export function clearAiCacheForTests(): void {
  memoryAiCache.clear();
  inFlightRequests.clear();
  modelCooldownUntilMs.clear();
  globalRateLimitedUntilMs = null;
  lastAiErrorMessage = null;
  lastUsedAiModel = null;
  memoryRuntimeGroqKey = null;
  memoryRuntimeAiConfig = null;
  memoryRuntimeRawKeys = null;
  runtimeLocalKeyPool = null;
  serverProxyConfigured = false;
  serverProxyModel = null;
  serverProxyProvider = 'openrouter';
  serverProxyPoolStatus = null;
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(AI_CACHE_STORAGE_KEY);
      localStorage.removeItem(RUNTIME_GROQ_KEY_STORAGE_KEY);
      localStorage.removeItem(RUNTIME_AI_CONFIG_STORAGE_KEY);
      localStorage.removeItem(RUNTIME_AI_KEY_POOL_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
  notifyAiStatusListeners();
}

async function runDeduplicated<T>(key: string, task: () => Promise<T>): Promise<T> {
  const existing = inFlightRequests.get(key) as Promise<T> | undefined;
  if (existing) return existing;
  const p = task().finally(() => {
    inFlightRequests.delete(key);
  });
  inFlightRequests.set(key, p);
  return p;
}

function sanitizeKeyString(raw: unknown): string | null {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  if (!trimmed || trimmed === 'MY_GROQ_API_KEY') return null;
  return trimmed;
}

function sanitizeBaseUrl(raw: unknown): string | null {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  if (!trimmed) return null;
  if (/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(trimmed)) return trimmed;
  return null;
}

function inferProviderPreset(baseUrl: string): AiProviderPreset {
  const low = baseUrl.toLowerCase();
  if (low.includes('api.groq.com')) return 'groq';
  if (low.includes('api.openai.com')) return 'openai';
  if (low.includes('generativelanguage.googleapis.com')) return 'gemini';
  if (low.includes('openrouter.ai')) return 'openrouter';
  if (low.includes('api.anthropic.com')) return 'anthropic';
  if (low.includes('api.x.ai')) return 'xai';
  if (low.includes('api.cerebras.ai')) return 'cerebras';
  if (low.includes('api.together.xyz')) return 'together';
  return 'custom';
}

/**
 * Infers the most likely AI provider directly from an API key prefix so pasting
 * a single key (`gsk_...`, `AIza...`, `sk-or-v1-...`, `sk-ant-...`, `xai-...`, `csk-...`, `sk-...`)
 * automatically configures the right endpoint and default model without manual trial and error.
 */
export function inferProviderPresetFromKey(rawKey: unknown): AiProviderPreset | null {
  const key = sanitizeKeyString(rawKey);
  if (!key) return null;
  const detected = detectProviderFromKey(key);
  if (detected) return detected.provider;
  return null;
}

function isStandardPresetUrl(url: string | null | undefined): boolean {
  if (!url) return true;
  const normalized = url.trim().replace(/\/+$/, '').toLowerCase();
  return Object.values(AI_PROVIDER_PRESETS).some(
    (p) => p.baseUrl.trim().replace(/\/+$/, '').toLowerCase() === normalized
  );
}

export function getRuntimeAiConfig(): Partial<AiProviderConfig> | null {
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(RUNTIME_AI_CONFIG_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AiProviderConfig>;
        if (parsed && typeof parsed === 'object') {
          memoryRuntimeAiConfig = parsed;
          return parsed;
        }
      }
    } catch {
      // Ignore malformed config
    }
  }
  return memoryRuntimeAiConfig;
}

export function setRuntimeAiConfig(config: {
  provider?: AiProviderPreset;
  baseUrl?: string;
  model?: string;
  apiKey?: string;
}): AiProviderConfig {
  const existing = getRuntimeAiConfig();
  const cleanKey = sanitizeKeyString(config.apiKey) ?? getRuntimeGroqApiKey();
  if (!cleanKey || cleanKey.length < 8) {
    throw new Error('Please enter a valid API key (minimum 8 characters).');
  }

  const keyDetectedPreset = inferProviderPresetFromKey(cleanKey);
  const requestedPreset: AiProviderPreset | null =
    config.provider && config.provider in AI_PROVIDER_PRESETS ? config.provider : null;
  const existingPreset: AiProviderPreset | null =
    existing?.provider && existing.provider in AI_PROVIDER_PRESETS ? existing.provider : null;

  let preset: AiProviderPreset =
    requestedPreset ?? keyDetectedPreset ?? existingPreset ?? 'groq';

  const cleanInputUrl = sanitizeBaseUrl(config.baseUrl);
  const usingCustomEndpoint =
    preset === 'custom' || (Boolean(cleanInputUrl) && !isStandardPresetUrl(cleanInputUrl));

  // If user pasted a clearly recognizable key (e.g. AIza... Gemini or gsk_... Groq) while
  // leaving another standard preset selected by mistake, auto-align preset + URL + model.
  const autoAlignedFromKey =
    !usingCustomEndpoint &&
    Boolean(keyDetectedPreset) &&
    keyDetectedPreset !== preset &&
    (!cleanInputUrl || isStandardPresetUrl(cleanInputUrl));
  if (autoAlignedFromKey && keyDetectedPreset) {
    preset = keyDetectedPreset;
  }

  const baseUrl = autoAlignedFromKey
    ? AI_PROVIDER_PRESETS[preset].baseUrl
    : (cleanInputUrl ??
      (requestedPreset && requestedPreset !== existingPreset
        ? AI_PROVIDER_PRESETS[preset].baseUrl
        : sanitizeBaseUrl(existing?.baseUrl)) ??
      AI_PROVIDER_PRESETS[preset].baseUrl);

  const requestedModel = typeof config.model === 'string' && config.model.trim() ? config.model.trim() : null;
  const existingModel =
    typeof existing?.model === 'string' && existing.model.trim() ? existing.model.trim() : null;
  const model = autoAlignedFromKey
    ? AI_PROVIDER_PRESETS[preset].defaultModel
    : (requestedModel ??
      (requestedPreset && requestedPreset !== existingPreset
        ? AI_PROVIDER_PRESETS[preset].defaultModel
        : existingModel) ??
      AI_PROVIDER_PRESETS[preset].defaultModel);

  const next: AiProviderConfig = {
    provider: preset,
    baseUrl,
    model,
    apiKey: cleanKey,
  };
  memoryRuntimeAiConfig = next;
  memoryRuntimeGroqKey = cleanKey;
  modelCooldownUntilMs.clear();
  globalRateLimitedUntilMs = null;
  lastAiErrorMessage = null;

  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(RUNTIME_AI_CONFIG_STORAGE_KEY, JSON.stringify(next));
      localStorage.setItem(RUNTIME_GROQ_KEY_STORAGE_KEY, cleanKey);
    } catch {
      // Ignore storage quota issues
    }
  }
  notifyAiStatusListeners();
  return next;
}

export function clearRuntimeAiConfig(): void {
  memoryRuntimeAiConfig = null;
  clearRuntimeGroqApiKey();
}

export function getRuntimeGroqApiKey(): string | null {
  if (typeof localStorage !== 'undefined') {
    try {
      const storedCfg = localStorage.getItem(RUNTIME_AI_CONFIG_STORAGE_KEY);
      if (storedCfg) {
        const parsed = JSON.parse(storedCfg) as Partial<AiProviderConfig>;
        const cfgKey = sanitizeKeyString(parsed?.apiKey);
        if (cfgKey) {
          memoryRuntimeGroqKey = cfgKey;
          return cfgKey;
        }
      }
      const stored = sanitizeKeyString(localStorage.getItem(RUNTIME_GROQ_KEY_STORAGE_KEY));
      if (stored) {
        memoryRuntimeGroqKey = stored;
        return stored;
      }
    } catch {
      // Ignore storage access errors
    }
  }
  return memoryRuntimeGroqKey ?? sanitizeKeyString(memoryRuntimeAiConfig?.apiKey);
}

export function setRuntimeGroqApiKey(rawKey: string): string {
  const clean = sanitizeKeyString(rawKey);
  if (!clean || clean.length < 8) {
    throw new Error('Please enter a valid Groq / Gemini / OpenAI-compatible API key (min 8 characters).');
  }
  const detectedPreset = inferProviderPresetFromKey(clean);
  if (detectedPreset && (!memoryRuntimeAiConfig || isStandardPresetUrl(memoryRuntimeAiConfig.baseUrl))) {
    setRuntimeAiConfig({
      provider: detectedPreset,
      baseUrl: AI_PROVIDER_PRESETS[detectedPreset].baseUrl,
      model: AI_PROVIDER_PRESETS[detectedPreset].defaultModel,
      apiKey: clean,
    });
    return clean;
  }
  memoryRuntimeGroqKey = clean;
  if (memoryRuntimeAiConfig) {
    memoryRuntimeAiConfig = { ...memoryRuntimeAiConfig, apiKey: clean };
  }
  modelCooldownUntilMs.clear();
  globalRateLimitedUntilMs = null;
  lastAiErrorMessage = null;
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(RUNTIME_GROQ_KEY_STORAGE_KEY, clean);
      if (memoryRuntimeAiConfig) {
        localStorage.setItem(RUNTIME_AI_CONFIG_STORAGE_KEY, JSON.stringify(memoryRuntimeAiConfig));
      }
    } catch {
      // Ignore quota issues
    }
  }
  notifyAiStatusListeners();
  return clean;
}

export function clearRuntimeGroqApiKey(): void {
  memoryRuntimeGroqKey = null;
  if (memoryRuntimeAiConfig) {
    memoryRuntimeAiConfig = { ...memoryRuntimeAiConfig, apiKey: '' };
  }
  lastAiErrorMessage = null;
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(RUNTIME_GROQ_KEY_STORAGE_KEY);
      localStorage.removeItem(RUNTIME_AI_CONFIG_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
  notifyAiStatusListeners();
}

export function maskApiKey(key: string | null): string | null {
  if (!key) return null;
  if (key.length <= 10) return `${key.slice(0, 3)}••••`;
  return `${key.slice(0, 6)}••••••${key.slice(-4)}`;
}

function readRuntimeRawKeyList(): string[] {
  if (memoryRuntimeRawKeys !== null) {
    return memoryRuntimeRawKeys;
  }
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(RUNTIME_AI_KEY_POOL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          memoryRuntimeRawKeys = parsed.filter(
            (item): item is string => typeof item === 'string' && item.trim().length >= 8
          );
          return memoryRuntimeRawKeys;
        }
      }
    } catch {
      // Ignore malformed local key pool
    }
  }
  memoryRuntimeRawKeys = [];
  return memoryRuntimeRawKeys;
}

function persistRuntimeRawKeyList(rawKeys: string[]): void {
  memoryRuntimeRawKeys = rawKeys;
  const entries = parseRawKeyList(rawKeys);
  runtimeLocalKeyPool = entries.length > 0 ? new UniversalAiKeyPool(entries) : null;
  if (typeof localStorage !== 'undefined') {
    try {
      if (rawKeys.length === 0) {
        localStorage.removeItem(RUNTIME_AI_KEY_POOL_STORAGE_KEY);
      } else {
        localStorage.setItem(RUNTIME_AI_KEY_POOL_STORAGE_KEY, JSON.stringify(rawKeys));
      }
    } catch {
      // Ignore quota errors
    }
  }
  notifyAiStatusListeners();
}

function getOrCreateRuntimeLocalKeyPool(): UniversalAiKeyPool | null {
  if (runtimeLocalKeyPool) return runtimeLocalKeyPool;
  const rawKeys = readRuntimeRawKeyList();
  if (rawKeys.length === 0) return null;
  const entries = parseRawKeyList(rawKeys);
  if (entries.length === 0) return null;
  runtimeLocalKeyPool = new UniversalAiKeyPool(entries);
  return runtimeLocalKeyPool;
}

/**
 * Returns safe masked status of the optional Admin local-browser multi-key override pool.
 * Raw keys are NEVER synced to Firestore or committed to public repos.
 */
export function getRuntimeAiKeyPoolSummary(): PoolStatusSummary {
  const pool = getOrCreateRuntimeLocalKeyPool();
  if (!pool) {
    return {
      totalKeys: 0,
      healthyKeys: 0,
      cooldownKeys: 0,
      unhealthyKeys: 0,
      providers: [],
      defaultModel: null,
      keys: [],
    };
  }
  return pool.getPoolStatus();
}

export function addRuntimeAiKeys(rawInput: string): {
  addedCount: number;
  invalidCount: number;
  pool: PoolStatusSummary;
} {
  const tokens = rawInput
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const existingRaw = readRuntimeRawKeyList();
  const existingSet = new Set(existingRaw);
  const nextRaw = [...existingRaw];
  let addedCount = 0;
  let invalidCount = 0;

  for (const token of tokens) {
    const parsed = detectProviderFromKey(token);
    if (!parsed) {
      invalidCount += 1;
      continue;
    }
    if (!existingSet.has(token)) {
      existingSet.add(token);
      nextRaw.push(token);
      addedCount += 1;
    }
  }

  persistRuntimeRawKeyList(nextRaw);
  return {
    addedCount,
    invalidCount,
    pool: getRuntimeAiKeyPoolSummary(),
  };
}

export function removeRuntimeAiKeyAt(index: number): PoolStatusSummary {
  const existingRaw = readRuntimeRawKeyList();
  const nextRaw = existingRaw.filter((_, i) => i !== index);
  persistRuntimeRawKeyList(nextRaw);
  return getRuntimeAiKeyPoolSummary();
}

export function clearRuntimeAiKeyPool(): void {
  persistRuntimeRawKeyList([]);
}

/**
 * Zero-leak guard: in browser builds, NEVER reads AI provider secrets from `import.meta.env`.
 * Only accepts an explicit `env` argument (deterministic unit tests) or Node test-runner env.
 */
export function resolveViteGroqApiKey(env?: AiClientEnvLike): string | null {
  let source: AiClientEnvLike | undefined = env;
  if (
    !source &&
    typeof process !== 'undefined' &&
    Boolean((process.env as Record<string, string | undefined>)?.NODE_TEST_CONTEXT) &&
    typeof import.meta !== 'undefined' &&
    import.meta.env
  ) {
    source = import.meta.env as AiClientEnvLike;
  }
  if (!source) return null;
  return (
    sanitizeKeyString(source.VITE_AI_API_KEY) ??
    sanitizeKeyString(source.VITE_GROQ_API_KEY) ??
    sanitizeKeyString(source.VITE_GEMINI_API_KEY) ??
    sanitizeKeyString(source.VITE_GOOGLE_API_KEY)
  );
}

/**
 * Resolves the active client-side API key override (explicit test env or Admin local-browser pool).
 * Production AI calls route through `VITE_AI_PROXY_URL` or `/api/ai/chat` with zero keys in the bundle.
 */
export function resolveEffectiveGroqApiKey(env?: AiClientEnvLike): {
  key: string | null;
  source: 'ui' | 'env' | 'none';
} {
  if (env) {
    const k = resolveViteGroqApiKey(env);
    if (k) return { key: k, source: 'env' };
  }
  const testEnvKey = resolveViteGroqApiKey();
  if (testEnvKey) return { key: testEnvKey, source: 'env' };
  const uiKey = getRuntimeGroqApiKey();
  if (uiKey) return { key: uiKey, source: 'ui' };
  return { key: null, source: 'none' };
}

export function resolveEffectiveAiConfig(env?: AiClientEnvLike): {
  provider: AiProviderPreset;
  baseUrl: string;
  model: string;
  key: string | null;
  source: 'ui' | 'env' | 'none';
} {
  const keyInfo = resolveEffectiveGroqApiKey(env);
  const runtimeCfg = env ? null : getRuntimeAiConfig();
  const envUrl = sanitizeBaseUrl(env?.VITE_AI_API_URL);
  const uiUrl = sanitizeBaseUrl(runtimeCfg?.baseUrl);
  const keyPreset = inferProviderPresetFromKey(keyInfo.key);
  const inferredUrlFromKey = keyPreset ? AI_PROVIDER_PRESETS[keyPreset].baseUrl : null;
  const baseUrl = uiUrl ?? envUrl ?? inferredUrlFromKey ?? GROQ_API_URL;
  const provider: AiProviderPreset =
    runtimeCfg?.provider && runtimeCfg.provider in AI_PROVIDER_PRESETS
      ? runtimeCfg.provider
      : !envUrl && keyPreset
        ? keyPreset
        : inferProviderPreset(baseUrl);
  const uiModel = typeof runtimeCfg?.model === 'string' && runtimeCfg.model.trim() ? runtimeCfg.model.trim() : null;
  const envModel = typeof env?.VITE_AI_MODEL === 'string' && env.VITE_AI_MODEL.trim() ? env.VITE_AI_MODEL.trim() : null;
  const model = uiModel ?? envModel ?? AI_PROVIDER_PRESETS[provider].defaultModel ?? GROQ_MODELS[0];

  return {
    provider,
    baseUrl,
    model,
    key: keyInfo.key,
    source: keyInfo.source,
  };
}

export function resolveConfiguredAiProxyUrl(env?: AiClientEnvLike): string | null {
  const explicit = sanitizeBaseUrl(env?.VITE_AI_PROXY_URL);
  if (explicit) return explicit.replace(/\/+$/, '');
  try {
    const viteVal =
      typeof import.meta !== 'undefined' && import.meta.env
        ? sanitizeBaseUrl((import.meta.env as Record<string, unknown>).VITE_AI_PROXY_URL)
        : null;
    if (viteVal) return viteVal.replace(/\/+$/, '');
  } catch {
    // Ignore env read errors
  }
  return null;
}

function deriveProxyEndpoints(proxyUrl: string): {
  chatUrl: string;
  statusUrl: string;
  testAllUrl: string;
  healthUrl: string;
} {
  const clean = proxyUrl.replace(/\/+$/, '');
  if (/\/api\/ai\/chat$/i.test(clean)) {
    const root = clean.replace(/\/api\/ai\/chat$/i, '');
    return {
      chatUrl: clean,
      statusUrl: `${root}/api/ai/status`,
      testAllUrl: `${root}/api/ai/test-all`,
      healthUrl: `${root}/api/health`,
    };
  }
  if (/\/api\/ai$/i.test(clean)) {
    const root = clean.replace(/\/api\/ai$/i, '');
    return {
      chatUrl: clean,
      statusUrl: `${root}/api/ai/status`,
      testAllUrl: `${root}/api/ai/test-all`,
      healthUrl: `${root}/api/health`,
    };
  }
  return {
    chatUrl: `${clean}/api/ai`,
    statusUrl: `${clean}/api/ai/status`,
    testAllUrl: `${clean}/api/ai/test-all`,
    healthUrl: `${clean}/api/health`,
  };
}

function getGatewayBaseUrlForAi(env?: AiClientEnvLike): string {
  const explicit = typeof env?.VITE_GATEWAY_BASE_URL === 'string' ? env.VITE_GATEWAY_BASE_URL : '';
  if (explicit.trim()) return explicit.trim().replace(/\/+$/, '');
  try {
    const envBase =
      (typeof import.meta !== 'undefined' &&
        (import.meta as unknown as { env?: Record<string, string | undefined> }).env
          ?.VITE_GATEWAY_BASE_URL) ||
      '';
    return envBase.replace(/\/+$/, '');
  } catch {
    return '';
  }
}

function getGatewayAuthTokenForAi(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return (
      window.sessionStorage.getItem('getcgl_repo_gateway_session_v1') ||
      window.localStorage.getItem('getcgl_repo_gateway_session_v1') ||
      window.sessionStorage.getItem('path_to_cgl_gateway_token_v1') ||
      window.localStorage.getItem('path_to_cgl_gateway_token_v1')
    );
  } catch {
    return null;
  }
}

function canAttemptAiCall(env?: AiClientEnvLike): boolean {
  if (resolveConfiguredAiProxyUrl(env)) return true;
  if (resolveEffectiveGroqApiKey(env).key) return true;
  if (!env && (getOrCreateRuntimeLocalKeyPool()?.size ?? 0) > 0) return true;
  if (env || typeof window === 'undefined') return false;
  return serverProxyConfigured || Boolean(getGatewayAuthTokenForAi());
}

export async function refreshServerAiStatus(env?: AiClientEnvLike): Promise<boolean> {
  if (typeof window === 'undefined' && !env?.VITE_AI_PROXY_URL) return false;
  const externalProxy = resolveConfiguredAiProxyUrl(env);
  if (externalProxy) {
    const endpoints = deriveProxyEndpoints(externalProxy);
    try {
      const res = await fetch(endpoints.statusUrl, { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as {
          configured?: boolean;
          model?: string;
          providers?: UniversalAiProvider[];
          pool?: PoolStatusSummary;
        };
        serverProxyConfigured = Boolean(data.configured);
        serverProxyModel =
          typeof data.model === 'string' && data.model.trim() && data.model !== 'unconfigured'
            ? data.model.trim()
            : null;
        if (data.providers?.[0]) {
          serverProxyProvider = data.providers[0];
        }
        serverProxyPoolStatus = data.pool ?? null;
        notifyAiStatusListeners();
        return serverProxyConfigured;
      }
    } catch {
      // Ignore unreachable external proxy
    }
    return serverProxyConfigured;
  }

  const baseUrl = getGatewayBaseUrlForAi(env);
  const isStaticGitHubPagesHost =
    !baseUrl &&
    typeof window !== 'undefined' &&
    typeof window.location?.hostname === 'string' &&
    window.location.hostname.toLowerCase().endsWith('.github.io');
  if (isStaticGitHubPagesHost) {
    return serverProxyConfigured;
  }
  const token = getGatewayAuthTokenForAi();
  try {
    if (token) {
      const res = await fetch(`${baseUrl}/api/ai/status`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as {
          configured?: boolean;
          model?: string;
          apiUrl?: string;
          providers?: UniversalAiProvider[];
          pool?: PoolStatusSummary;
        };
        serverProxyConfigured = Boolean(data.configured);
        serverProxyModel =
          typeof data.model === 'string' && data.model.trim() && data.model !== 'unconfigured'
            ? data.model.trim()
            : null;
        if (data.providers?.[0]) {
          serverProxyProvider = data.providers[0];
        } else if (typeof data.apiUrl === 'string' && data.apiUrl.trim()) {
          serverProxyProvider = inferProviderPreset(data.apiUrl);
        }
        serverProxyPoolStatus = data.pool ?? null;
        notifyAiStatusListeners();
        return serverProxyConfigured;
      }
    }
    const healthRes = await fetch(`${baseUrl}/api/health`);
    if (healthRes.ok) {
      const data = (await healthRes.json()) as { serverAiConfigured?: boolean };
      serverProxyConfigured = Boolean(data.serverAiConfigured);
      notifyAiStatusListeners();
      return serverProxyConfigured;
    }
  } catch {
    // Ignore offline/static-host probe errors
  }
  return serverProxyConfigured;
}

export function getAiEngineStatus(env?: AiClientEnvLike): AiEngineStatus {
  const resolved = resolveEffectiveAiConfig(env);
  const proxyUrl = resolveConfiguredAiProxyUrl(env);
  const localPool = env ? null : getOrCreateRuntimeLocalKeyPool();
  const localPoolSummary = localPool ? localPool.getPoolStatus() : null;
  const usingServerProxy =
    Boolean(proxyUrl) || (!env && resolved.source === 'none' && !localPool && serverProxyConfigured);
  const usingLocalPool = !env && !proxyUrl && Boolean(localPool && localPool.size > 0);
  const now = Date.now();
  const rateLimitedUntilMs =
    globalRateLimitedUntilMs && globalRateLimitedUntilMs > now ? globalRateLimitedUntilMs : null;
  const cacheMap = readAiCacheMap();
  return {
    hasKey: Boolean(resolved.key) || usingServerProxy || usingLocalPool,
    keySource: usingServerProxy ? 'server' : usingLocalPool ? 'ui' : resolved.source,
    maskedKey: usingLocalPool
      ? localPoolSummary?.keys[0]?.maskedKey ?? null
      : maskApiKey(resolved.key),
    provider: usingServerProxy
      ? serverProxyProvider
      : usingLocalPool && localPoolSummary?.providers[0]
        ? localPoolSummary.providers[0]
        : resolved.provider,
    baseUrl: proxyUrl || resolved.baseUrl,
    configuredModel:
      usingServerProxy && serverProxyModel
        ? serverProxyModel
        : usingLocalPool && localPoolSummary?.defaultModel
          ? localPoolSummary.defaultModel
          : resolved.model,
    rateLimitedUntilMs,
    rateLimitRemainingSec: rateLimitedUntilMs ? Math.max(1, Math.ceil((rateLimitedUntilMs - now) / 1000)) : 0,
    lastError: lastAiErrorMessage,
    lastUsedModel: lastUsedAiModel,
    cacheEntries: Object.keys(cacheMap).length,
    serverProxyConfigured: Boolean(proxyUrl) || serverProxyConfigured,
    serverProxyModel,
    proxyUrl,
    serverPoolStatus: serverProxyPoolStatus,
    localPoolCount: localPoolSummary?.totalKeys ?? 0,
  };
}

function notifyAiStatusListeners(): void {
  const snap = getAiEngineStatus();
  for (const listener of aiStatusListeners) {
    try {
      listener(snap);
    } catch {
      // Ignore subscriber errors
    }
  }
}

export function subscribeAiEngineStatus(listener: AiStatusListener): () => void {
  aiStatusListeners.add(listener);
  listener(getAiEngineStatus());
  return () => {
    aiStatusListeners.delete(listener);
  };
}

export function getMissingGroqKeyMessage(): string {
  return 'AI service is running in Offline Diagnostic mode because AI_API_KEYS / VITE_AI_PROXY_URL (or legacy VITE_GROQ_API_KEY / GROQ_API_KEY) is not configured in .env.';
}

interface GroqChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

function parseRetryAfterMs(res: Response): number {
  const header = res.headers.get('retry-after');
  if (!header) return DEFAULT_RATE_LIMIT_COOLDOWN_MS;
  const sec = Number(header);
  if (Number.isFinite(sec) && sec > 0) {
    return Math.min(180_000, Math.max(5_000, Math.round(sec * 1000)));
  }
  return DEFAULT_RATE_LIMIT_COOLDOWN_MS;
}

function recordUsageTelemetry(params: {
  feature: string;
  model: string;
  provider?: string;
  promptChars: number;
  completionChars: number;
  usage?: { promptTokens?: number; completionTokens?: number; totalTokens?: number };
}): void {
  const promptTokens =
    typeof params.usage?.promptTokens === 'number' && params.usage.promptTokens > 0
      ? params.usage.promptTokens
      : Math.max(1, Math.ceil(params.promptChars / 4));
  const completionTokens =
    typeof params.usage?.completionTokens === 'number' && params.usage.completionTokens > 0
      ? params.usage.completionTokens
      : Math.max(1, Math.ceil(params.completionChars / 4));
  const totalTokens =
    typeof params.usage?.totalTokens === 'number' && params.usage.totalTokens > 0
      ? params.usage.totalTokens
      : promptTokens + completionTokens;

  aiSessionTelemetry.callsCount += 1;
  aiSessionTelemetry.estimatedPromptChars += params.promptChars;
  aiSessionTelemetry.estimatedCompletionChars += params.completionChars;
  aiSessionTelemetry.reportedTotalTokens += totalTokens;
  aiSessionTelemetry.lastCallAtMs = Date.now();

  const modelLabel =
    params.provider && !params.model.toLowerCase().startsWith(`${params.provider.toLowerCase()}/`)
      ? `${params.provider}/${params.model}`
      : params.model;

  if (registeredAiUsageReporter) {
    try {
      registeredAiUsageReporter({
        feature: params.feature,
        model: modelLabel,
        promptTokens,
        completionTokens,
        totalTokens,
      });
    } catch {
      // Ignore telemetry hook errors
    }
  }
}

/**
 * Routes AI completions through the zero-leak Serverless Proxy (`VITE_AI_PROXY_URL`)
 * or the local `server.ts` `/api/ai/chat` gateway. Raw API keys never reach the browser.
 */
async function tryServerAiProxy(params: {
  messages: GroqChatMessage[];
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  featureTag?: string;
  env?: AiClientEnvLike;
}): Promise<{ content: string | null; error?: string; notConfigured?: boolean }> {
  const externalProxy = resolveConfiguredAiProxyUrl(params.env);
  let targetUrl: string;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };

  if (externalProxy) {
    targetUrl = deriveProxyEndpoints(externalProxy).chatUrl;
  } else {
    const token = getGatewayAuthTokenForAi();
    if (!token) return { content: null, notConfigured: true };
    const baseUrl = getGatewayBaseUrlForAi(params.env);
    targetUrl = `${baseUrl}/api/ai/chat`;
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const res = await fetch(targetUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        messages: params.messages,
        temperature: params.temperature ?? 0.35,
        max_tokens: params.maxTokens ?? 2048,
        jsonMode: params.jsonMode === true,
      }),
    });
    if (res.status === 503) {
      serverProxyConfigured = false;
      notifyAiStatusListeners();
      return { content: null, notConfigured: true };
    }
    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      const msg = errBody?.error || `AI proxy returned HTTP ${res.status}.`;
      lastAiErrorMessage = msg;
      notifyAiStatusListeners();
      return { content: null, error: msg };
    }
    const data = (await res.json()) as {
      ok?: boolean;
      content?: string;
      model?: string;
      provider?: UniversalAiProvider;
      providerLabel?: string;
      usage?: { promptTokens?: number; completionTokens?: number; totalTokens?: number };
    };
    if (data?.ok && typeof data.content === 'string' && data.content.trim()) {
      const trimmedContent = data.content.trim();
      serverProxyConfigured = true;
      const usedModel = data.model || serverProxyModel || 'server-proxy';
      if (data.model) {
        lastUsedAiModel = data.model;
        serverProxyModel = data.model;
      }
      if (data.provider) {
        serverProxyProvider = data.provider;
      }
      const promptChars = params.messages.reduce((s, m) => s + (m.content?.length ?? 0), 0);
      recordUsageTelemetry({
        feature: params.featureTag || 'ai_proxy_call',
        model: usedModel,
        provider: data.provider,
        promptChars,
        completionChars: trimmedContent.length,
        usage: data.usage,
      });
      lastAiErrorMessage = null;
      notifyAiStatusListeners();
      return { content: trimmedContent };
    }
    return { content: null, error: 'AI proxy returned an empty completion.' };
  } catch {
    return { content: null, notConfigured: true };
  }
}

export async function testAllConfiguredAiKeys(env?: AiClientEnvLike): Promise<{
  source: 'proxy' | 'local' | 'both' | 'none';
  proxyResults: KeyProbeResult[];
  localResults: KeyProbeResult[];
  proxyPool: PoolStatusSummary | null;
  localPool: PoolStatusSummary;
}> {
  let proxyResults: KeyProbeResult[] = [];
  let proxyPool: PoolStatusSummary | null = null;

  const externalProxy = resolveConfiguredAiProxyUrl(env);
  if (externalProxy) {
    try {
      const res = await fetch(deriveProxyEndpoints(externalProxy).testAllUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (res.ok) {
        const data = (await res.json()) as {
          results?: KeyProbeResult[];
          pool?: PoolStatusSummary;
        };
        proxyResults = Array.isArray(data.results) ? data.results : [];
        proxyPool = data.pool ?? null;
        if (proxyPool) {
          serverProxyPoolStatus = proxyPool;
          serverProxyConfigured = proxyPool.totalKeys > 0;
          notifyAiStatusListeners();
        }
      }
    } catch {
      // Ignore unreachable external proxy
    }
  } else {
    const token = getGatewayAuthTokenForAi();
    const baseUrl = getGatewayBaseUrlForAi(env);
    const isStaticHost =
      !baseUrl &&
      typeof window !== 'undefined' &&
      window.location?.hostname?.toLowerCase().endsWith('.github.io');
    if (token && !isStaticHost) {
      try {
        const res = await fetch(`${baseUrl}/api/ai/test-all`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        });
        if (res.ok) {
          const data = (await res.json()) as {
            results?: KeyProbeResult[];
            pool?: PoolStatusSummary;
          };
          proxyResults = Array.isArray(data.results) ? data.results : [];
          proxyPool = data.pool ?? null;
          if (proxyPool) {
            serverProxyPoolStatus = proxyPool;
            serverProxyConfigured = proxyPool.totalKeys > 0;
            notifyAiStatusListeners();
          }
        }
      } catch {
        // Ignore unreachable local server
      }
    }
  }

  const localPoolInstance = getOrCreateRuntimeLocalKeyPool();
  const localResults = localPoolInstance ? await localPoolInstance.testAllKeys() : [];
  const localPool = getRuntimeAiKeyPoolSummary();
  notifyAiStatusListeners();

  const hasProxy = proxyResults.length > 0;
  const hasLocal = localResults.length > 0;
  const source = hasProxy && hasLocal ? 'both' : hasProxy ? 'proxy' : hasLocal ? 'local' : 'none';
  return { source, proxyResults, localResults, proxyPool, localPool };
}

async function callGroqChat(params: {
  messages: GroqChatMessage[];
  jsonMode?: boolean;
  temperature?: number;
  maxTokens?: number;
  featureTag?: string;
  env?: AiClientEnvLike;
  overrideApiKey?: string;
  overrideBaseUrl?: string;
  overrideModel?: string;
}): Promise<string> {
  const hasExplicitDirectOverride = Boolean(
    params.overrideApiKey || params.overrideBaseUrl || params.overrideModel
  );
  const externalProxyUrl = resolveConfiguredAiProxyUrl(params.env);

  // 1) Zero-leak priority: when VITE_AI_PROXY_URL is configured (e.g. Cloudflare Worker on GitHub Pages)
  // and no explicit override is forced, always route through the serverless proxy first.
  if (externalProxyUrl && !hasExplicitDirectOverride && !resolveViteGroqApiKey(params.env)) {
    const proxied = await tryServerAiProxy({
      messages: params.messages,
      temperature: params.temperature,
      maxTokens: params.maxTokens,
      jsonMode: params.jsonMode,
      featureTag: params.featureTag,
      env: params.env,
    });
    if (proxied.content) return proxied.content;
    if (proxied.error && !proxied.notConfigured) {
      throw new Error(proxied.error);
    }
  }

  // 2) Optional Admin local-browser multi-key rotation pool (strictly localStorage/memory)
  if (!hasExplicitDirectOverride && !params.env) {
    const localPool = getOrCreateRuntimeLocalKeyPool();
    if (localPool && localPool.size > 0) {
      const poolRes = await localPool.executeChatCompletion({
        messages: params.messages,
        temperature: params.temperature ?? 0.4,
        maxTokens: params.maxTokens ?? 4096,
        jsonMode: Boolean(params.jsonMode),
      });
      if (poolRes.ok) {
        lastUsedAiModel = poolRes.model;
        lastAiErrorMessage = null;
        globalRateLimitedUntilMs = null;
        const promptChars = params.messages.reduce((sum, m) => sum + (m.content?.length ?? 0), 0);
        recordUsageTelemetry({
          feature: params.featureTag || 'ai_local_pool_call',
          model: poolRes.model,
          provider: poolRes.provider,
          promptChars,
          completionChars: poolRes.content.length,
          usage: poolRes.usage,
        });
        notifyAiStatusListeners();
        return poolRes.content;
      }
      lastAiErrorMessage = poolRes.error;
      notifyAiStatusListeners();
      throw new Error(poolRes.error);
    }
  }

  const effectiveCfg = resolveEffectiveAiConfig(params.env);
  const apiKey = sanitizeKeyString(params.overrideApiKey) ?? effectiveCfg.key;

  // 3) Local server.ts proxy fallback when no client override is active
  if (!apiKey) {
    const proxied = await tryServerAiProxy({
      messages: params.messages,
      temperature: params.temperature,
      maxTokens: params.maxTokens,
      jsonMode: params.jsonMode,
      featureTag: params.featureTag,
      env: params.env,
    });
    if (proxied.content) return proxied.content;
    if (proxied.error && !proxied.notConfigured) {
      throw new Error(proxied.error);
    }
    throw new Error(getMissingGroqKeyMessage());
  }

  const overrideKeyPreset = params.overrideApiKey
    ? inferProviderPresetFromKey(params.overrideApiKey)
    : null;
  const endpointUrl =
    sanitizeBaseUrl(params.overrideBaseUrl) ??
    (overrideKeyPreset && !params.overrideBaseUrl
      ? AI_PROVIDER_PRESETS[overrideKeyPreset].baseUrl
      : effectiveCfg.baseUrl) ??
    GROQ_API_URL;
  const isDefaultGroqEndpoint = endpointUrl.toLowerCase().includes('api.groq.com');
  const isDefaultGeminiEndpoint = endpointUrl.toLowerCase().includes('generativelanguage.googleapis.com');
  const inferredPresetForUrl = inferProviderPreset(endpointUrl);
  const defaultModelForEndpoint =
    inferredPresetForUrl !== 'custom' ? AI_PROVIDER_PRESETS[inferredPresetForUrl].defaultModel : effectiveCfg.model;
  const preferredModel =
    (params.overrideModel && params.overrideModel.trim()) ||
    (overrideKeyPreset && overrideKeyPreset !== effectiveCfg.provider
      ? AI_PROVIDER_PRESETS[overrideKeyPreset].defaultModel
      : inferredPresetForUrl !== effectiveCfg.provider
        ? defaultModelForEndpoint
        : effectiveCfg.model);

  const modelCandidates = isDefaultGroqEndpoint
    ? Array.from(new Set([preferredModel, ...GROQ_MODELS]))
    : isDefaultGeminiEndpoint
      ? Array.from(new Set([preferredModel, ...GEMINI_MODELS]))
      : [preferredModel];

  const hasExplicitOverride = Boolean(params.overrideApiKey || params.overrideBaseUrl || params.overrideModel);
  const now = Date.now();
  if (globalRateLimitedUntilMs && globalRateLimitedUntilMs > now && !hasExplicitOverride) {
    const waitSec = Math.ceil((globalRateLimitedUntilMs - now) / 1000);
    throw new Error(`AI rate limit active — cooling down for ${waitSec}s (offline fallback active).`);
  }

  const failures: string[] = [];
  let rateLimitHits = 0;

  for (const model of modelCandidates) {
    const cooldownKey = `${endpointUrl}::${model}`;
    const cooldownUntil = modelCooldownUntilMs.get(cooldownKey) ?? 0;
    if (cooldownUntil > Date.now() && !hasExplicitOverride) {
      failures.push(`${model}: cooling down (429)`);
      continue;
    }

    const runAttempt = async (withJsonResponseFormat: boolean): Promise<Response> => {
      const body: Record<string, unknown> = {
        model,
        messages: params.messages,
        temperature: params.temperature ?? 0.5,
        max_tokens: params.maxTokens ?? 4096,
      };
      if (withJsonResponseFormat) {
        body.response_format = { type: 'json_object' };
      }
      return fetch(endpointUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(body),
      });
    };

    let res: Response;
    try {
      res = await runAttempt(Boolean(params.jsonMode));
      if (res.status === 400 && params.jsonMode) {
        // Some OpenAI-compatible gateways/models (e.g. certain Gemini/OpenRouter routes) reject
        // `response_format: { type: 'json_object' }` with HTTP 400 even though prompts ask for JSON.
        res = await runAttempt(false);
      }
    } catch (err) {
      failures.push(`${model}: ${err instanceof Error ? err.message : 'network error'}`);
      continue;
    }

    if (!res.ok) {
      let detail = '';
      try {
        const errPayload = (await res.json()) as { error?: { message?: string } };
        if (errPayload?.error?.message) detail = `: ${errPayload.error.message}`;
      } catch {
        // Ignore non-JSON error bodies
      }
      if (res.status === 429) {
        rateLimitHits += 1;
        const retryMs = parseRetryAfterMs(res);
        modelCooldownUntilMs.set(cooldownKey, Date.now() + retryMs);
      }
      if (res.status === 401 || res.status === 403) {
        const authErr = `Invalid or unauthorized AI API key (HTTP ${res.status}${detail}).`;
        lastAiErrorMessage = authErr;
        notifyAiStatusListeners();
        throw new Error(authErr);
      }
      failures.push(`${model}: HTTP ${res.status}${detail}`);
      continue;
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { total_tokens?: number; prompt_tokens?: number; completion_tokens?: number };
    };
    const content = data?.choices?.[0]?.message?.content;
    const trimmed = typeof content === 'string' ? content.trim() : '';
    if (!trimmed) {
      failures.push(`${model}: empty completion content`);
      continue;
    }
    const promptChars = params.messages.reduce(
      (sum, m) => sum + (m.content?.length ?? 0),
      0
    );
    const promptTok =
      typeof data?.usage?.prompt_tokens === 'number' && Number.isFinite(data.usage.prompt_tokens)
        ? data.usage.prompt_tokens
        : Math.max(1, Math.ceil(promptChars / 4));
    const compTok =
      typeof data?.usage?.completion_tokens === 'number' && Number.isFinite(data.usage.completion_tokens)
        ? data.usage.completion_tokens
        : Math.max(1, Math.ceil(trimmed.length / 4));
    const totalTok =
      typeof data?.usage?.total_tokens === 'number' && Number.isFinite(data.usage.total_tokens)
        ? data.usage.total_tokens
        : promptTok + compTok;

    aiSessionTelemetry.callsCount += 1;
    aiSessionTelemetry.estimatedPromptChars += promptChars;
    aiSessionTelemetry.estimatedCompletionChars += trimmed.length;
    aiSessionTelemetry.reportedTotalTokens += totalTok;
    aiSessionTelemetry.lastCallAtMs = Date.now();
    if (registeredAiUsageReporter) {
      try {
        registeredAiUsageReporter({
          feature: params.featureTag || 'ai_direct_call',
          model,
          promptTokens: promptTok,
          completionTokens: compTok,
          totalTokens: totalTok,
        });
      } catch {
        // Ignore telemetry hook errors
      }
    }
    lastUsedAiModel = model;
    lastAiErrorMessage = null;
    globalRateLimitedUntilMs = null;
    notifyAiStatusListeners();
    return trimmed;
  }

  if (rateLimitHits > 0) {
    globalRateLimitedUntilMs = Date.now() + 30_000;
  }
  const msg = `AI API request failed for configured model(s) (${modelCandidates.join(', ')}). ${failures.join(' | ')}`;
  lastAiErrorMessage = msg;
  notifyAiStatusListeners();
  throw new Error(msg);
}

export async function testAiConnection(candidate?: {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  env?: AiClientEnvLike;
}): Promise<{
  ok: boolean;
  model?: string;
  message: string;
}> {
  const effective = resolveEffectiveAiConfig(candidate?.env);
  const keyToTest = sanitizeKeyString(candidate?.apiKey) ?? effective.key;
  if (!keyToTest) {
    const externalProxy = resolveConfiguredAiProxyUrl(candidate?.env);
    if (!sanitizeKeyString(candidate?.apiKey) && externalProxy) {
      const proxied = await tryServerAiProxy({
        messages: [{ role: 'user', content: 'Reply with single word: OK' }],
        maxTokens: 16,
        temperature: 0,
        featureTag: 'test_ai_connection',
        env: candidate?.env,
      });
      if (proxied.content) {
        return {
          ok: true,
          model: lastUsedAiModel ?? serverProxyModel ?? effective.model,
          message: `Connected cleanly via Zero-Leak AI Proxy (${lastUsedAiModel ?? serverProxyModel ?? effective.model}).`,
        };
      }
      return {
        ok: false,
        message: proxied.error || 'External AI proxy connection failed.',
      };
    }

    const localPool = candidate?.env ? null : getOrCreateRuntimeLocalKeyPool();
    if (!sanitizeKeyString(candidate?.apiKey) && localPool && localPool.size > 0) {
      const poolRes = await localPool.executeChatCompletion({
        messages: [{ role: 'user', content: 'Reply with single word: OK' }],
        maxTokens: 16,
        temperature: 0,
        timeoutMs: 15_000,
      });
      if (poolRes.ok) {
        lastUsedAiModel = `${poolRes.provider}/${poolRes.model}`;
        return {
          ok: true,
          model: lastUsedAiModel,
          message: `Connected cleanly via local pool (${poolRes.providerLabel} · ${poolRes.model}).`,
        };
      }
      return {
        ok: false,
        message: poolRes.error,
      };
    }

    if (!sanitizeKeyString(candidate?.apiKey) && (serverProxyConfigured || Boolean(getGatewayAuthTokenForAi()))) {
      const proxied = await tryServerAiProxy({
        messages: [{ role: 'user', content: 'Reply with single word: OK' }],
        maxTokens: 16,
        temperature: 0,
      });
      if (proxied.content) {
        return {
          ok: true,
          model: lastUsedAiModel ?? serverProxyModel ?? effective.model,
          message: `Connected cleanly via Server .env Proxy (${lastUsedAiModel ?? serverProxyModel ?? effective.model}).`,
        };
      }
    }
    return {
      ok: false,
      message: 'No API key or AI proxy configured. Set VITE_AI_PROXY_URL or add AI_API_KEYS in .env.',
    };
  }
  const baseUrl = sanitizeBaseUrl(candidate?.baseUrl) ?? effective.baseUrl;
  const model = (candidate?.model && candidate.model.trim()) || effective.model;
  try {
    await callGroqChat({
      messages: [{ role: 'user', content: 'Reply with single word: OK' }],
      maxTokens: 16,
      temperature: 0,
      overrideApiKey: keyToTest,
      overrideBaseUrl: baseUrl,
      overrideModel: model,
    });
    return {
      ok: true,
      model: lastUsedAiModel ?? model,
      message: `Connected cleanly via ${lastUsedAiModel ?? model}.`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Connection verification failed.',
    };
  }
}

export async function testGroqApiKey(candidateKey?: string): Promise<{
  ok: boolean;
  model?: string;
  message: string;
}> {
  return testAiConnection({ apiKey: candidateKey });
}

function stripJsonCodeFences(raw: string): string {
  const text = (raw || '').trim();
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return fenced ? fenced[1].trim() : text;
}

function parseLooseJson(raw: string): unknown {
  const text = stripJsonCodeFences(raw);
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    const start = text.search(/[[{]/);
    const end = Math.max(text.lastIndexOf('}'), text.lastIndexOf(']'));
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(text.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

/**
 * Groq JSON mode can only return a JSON object, so array responses are wrapped
 * (e.g. `{"questions": [...]}`). This unwraps the first usable array.
 */
function coerceJsonArray(raw: string, preferredKeys: string[] = []): unknown[] {
  const parsed = parseLooseJson(raw);
  if (Array.isArray(parsed)) return parsed;
  if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    const keys = [...preferredKeys, 'items', 'data', 'results', 'questions', 'list'];
    for (const key of keys) {
      if (Array.isArray(obj[key])) return obj[key] as unknown[];
    }
    for (const val of Object.values(obj)) {
      if (Array.isArray(val)) return val;
    }
  }
  return [];
}

function buildOfflineExplanationFallback(params: {
  questionEn: string;
  optionsEn: string[];
  correctIndex: number;
  selectedIndex: number;
  subject?: string;
  topic?: string;
}): string {
  const letters = ['A', 'B', 'C', 'D'];
  const correctLetter = letters[params.correctIndex] ?? 'A';
  const correctText = params.optionsEn[params.correctIndex] ?? '';
  const pickedValid = params.selectedIndex >= 0 && params.selectedIndex <= 3 && params.selectedIndex !== params.correctIndex;
  const pickedPartEn = pickedValid
    ? `Option ${letters[params.selectedIndex]} (${params.optionsEn[params.selectedIndex]}) is a distractor — verify key values/conditions before marking to avoid negative marking.`
    : 'Review the core rule and time-saving elimination check before attempting under timed pressure.';
  const pickedPartHi = pickedValid
    ? `विकल्प ${letters[params.selectedIndex]} (${params.optionsEn[params.selectedIndex]}) भ्रामक विकल्प है — नेगेटिव मार्किंग से बचने के लिए मुख्य शर्तें दोबारा जाँचें।`
    : 'नेगेटिव मार्किंग से बचने के लिए मुख्य नियम और विकल्प-उन्मूलन (Option Elimination) का अभ्यास करें।';

  return [
    `1. Concept & Exam Shortcut (English · ${params.subject || 'SSC CGL'} — ${params.topic || 'Core'})`,
    `Correct Answer: Option ${correctLetter}) ${correctText}.`,
    pickedPartEn,
    'Revision Tip: Mark this pattern and re-verify using unit/approximation checks in <35 seconds.',
    '',
    '2. अवधारणा और शॉर्टकट (Hindi)',
    `सही उत्तर: विकल्प ${correctLetter}) ${correctText}।`,
    pickedPartHi,
  ].join('\n');
}

export async function aiExplainQuestion(params: {
  questionEn: string;
  optionsEn: string[];
  correctIndex: number;
  selectedIndex: number;
  subject?: string;
  topic?: string;
}): Promise<{ explanation: string }> {
  const cacheKey = hashCacheKey(
    `explain|${params.subject || ''}|${params.topic || ''}|${params.questionEn}|${params.correctIndex}|${params.selectedIndex}`
  );
  const cached = getCachedAiValue<string>(cacheKey);
  if (cached) {
    return { explanation: cached };
  }

  return runDeduplicated(cacheKey, async () => {
    const letters = ['A', 'B', 'C', 'D'];
    const validSubj =
      params.subject && ['quant', 'reasoning', 'english', 'ga'].includes(params.subject.toLowerCase())
        ? (params.subject.toLowerCase() as SubjectKey)
        : 'all';
    const syllabusCtx = buildSscSyllabusPromptContext({
      subject: validSubj,
      topic: params.topic,
      tier: 'both',
    });
    const prompt = [
      `You are an elite SSC CGL 2026 mentor. Provide a crisp, high-yield bilingual explanation for this ${params.subject || 'SSC CGL'} (${params.topic || 'General'}) question.`,
      `Question: ${params.questionEn}`,
      `Options: ${params.optionsEn.map((o, i) => `${letters[i]}) ${o}`).join(' | ')}`,
      `Correct Option: ${letters[params.correctIndex] ?? 'A'} (${params.optionsEn[params.correctIndex] ?? ''})`,
      params.selectedIndex >= 0 && params.selectedIndex <= 3
        ? `Student Selected: ${letters[params.selectedIndex]} (${params.optionsEn[params.selectedIndex]}) — explain briefly why that trap option is wrong.`
        : 'Student skipped this question.',
      'Format clearly with:',
      '1. Concept & Exam Shortcut (English) — mention the exact SSC CGL 2026 rule/formula/theorem and fastest TCS iON solving trick',
      '2. अवधारणा और शॉर्टकट (Hindi)',
      'Keep it concise, 100% factually accurate, and directly useful for SSC CGL Tier-I & Tier-II revision.',
    ].join('\n');

    try {
      const explanation = await callGroqChat({
        messages: [
          { role: 'system', content: syllabusCtx },
          { role: 'user', content: prompt },
        ],
      });
      setCachedAiValue(cacheKey, explanation, AI_EXPLAIN_TTL_MS);
      return { explanation };
    } catch {
      const fallback = buildOfflineExplanationFallback(params);
      return { explanation: fallback };
    }
  });
}

export interface FormulaCardOutput {
  subject: SubjectKey;
  topic: string;
  title: string;
  content: string;
  examTip: string;
  example: string;
}

function buildOfflineFormulaFallback(params: {
  query: string;
  subject: string;
  lang: 'en' | 'hi';
}): FormulaCardOutput[] {
  const q = params.query.trim();
  const lower = q.toLowerCase();
  const guessedSubject: SubjectKey =
    params.subject !== 'all'
      ? (params.subject as SubjectKey)
      : /vocab|grammar|tense|idiom|voice|narration|error/.test(lower)
        ? 'english'
        : /syllogism|series|coding|mirror|dice|blood|analogy/.test(lower)
          ? 'reasoning'
          : /article|polity|history|science|vitamin|river|constitution|gk|ga/.test(lower)
            ? 'ga'
            : 'quant';

  if (params.lang === 'hi') {
    return [
      {
        subject: guessedSubject,
        topic: q || 'SSC CGL Quick Sheet',
        title: `${q || 'त्वरित सूत्र'} — मुख्य परीक्षा नियम`,
        content:
          guessedSubject === 'quant'
            ? 'प्रतिशत वृद्धि/कमी: नेट परिवर्तन = a + b + (ab/100)% | लाभ% = (लाभ / क्रय मूल्य) × 100 | समय = दूरी / सापेक्ष चाल'
            : guessedSubject === 'english'
              ? 'Subject-Verb Agreement: Each/Every/Neither + एकवचन क्रिया; No sooner...than; Hardly/Scarcely...when'
              : 'मुख्य तथ्य: मूल अवधारणा, अपवाद और पिछले वर्षों के SSC CGL पैटर्न को पहले दोहराएँ।',
        examTip: 'इकाई अंक (Unit Digit), 100 मानकर हल करने की विधि या विकल्प-उन्मूलन से 20 सेकंड बचाएँ।',
        example: `उदाहरण: यदि किसी मान में +20% और फिर -20% परिवर्तन हो, तो नेट परिवर्तन = 20 - 20 - (400/100) = -4% होगा।`,
      },
    ];
  }

  return [
    {
      subject: guessedSubject,
      topic: q || 'SSC CGL Quick Sheet',
      title: `${q || 'High-Yield Rule'} — Rapid Exam Formula Sheet`,
      content:
        guessedSubject === 'quant'
          ? 'Successive % Change = a + b + (ab/100) | Ratio Link: scale common variable via LCM | Trig Identity: sin²θ + cos²θ = 1, sec²θ − tan²θ = 1'
          : guessedSubject === 'english'
            ? 'Subject-Verb Core: Each/Every/Either/Neither takes Singular Verb; Lest takes Should; Hardly/Scarcely pairs with When.'
            : guessedSubject === 'reasoning'
              ? 'Coding/Series Check: Difference -> Double Difference -> Squares/Cubes (±n) -> Opposite letter sum (27).'
              : 'GS Anchor: Focus on Constitutional Articles (14–32, 352–360), Five-Year Plans, SI Units, Vitamins & Amendments.',
      examTip: 'Use unit-digit verification, symmetry, or 100-base substitution before full calculation.',
      example: 'Quick Check: +20% then −20% yields 20 − 20 − (20×20)/100 = −4% net loss.',
    },
  ];
}

export async function aiFormulaLookup(params: {
  query: string;
  subject: string;
  lang: 'en' | 'hi';
}): Promise<{ cards: FormulaCardOutput[]; cached: boolean }> {
  const cacheKey = hashCacheKey(`formula|${params.lang}|${params.subject}|${params.query.trim().toLowerCase()}`);
  const cachedCards = getCachedAiValue<FormulaCardOutput[]>(cacheKey);
  if (cachedCards && cachedCards.length > 0) {
    return { cards: cachedCards, cached: true };
  }

  return runDeduplicated(cacheKey, async () => {
    const langInstruction =
      params.lang === 'hi'
        ? 'MANDATORY LANGUAGE: Output title, content, examTip, and example STRICTLY in Hindi (Devanagari script / हिंदी), NOT pure English. Keep only mathematical symbols/variables (P, R, T, x, %, ₹) and brief exam terms if needed.'
        : 'Write crisp, concise exam-oriented English with standard math symbols.';

    const validSubj =
      params.subject !== 'all' && ['quant', 'reasoning', 'english', 'ga'].includes(params.subject.toLowerCase())
        ? (params.subject.toLowerCase() as SubjectKey)
        : 'all';
    const syllabusCtx = buildSscSyllabusPromptContext({
      subject: validSubj,
      topic: params.query,
      tier: 'both',
    });

    const prompt = [
      `SSC CGL 2026 Tier-I/II Formula & Rule Pocket Sheet lookup for: "${params.query}".`,
      params.subject !== 'all'
        ? `Subject: ${params.subject}.`
        : 'Pick best subject: quant | reasoning | english | ga.',
      langInstruction,
      'Stay strictly within SSC CGL 2026 syllabus scope (10th-level Quant unless JSO Paper-II is asked; exact Grammar/Reasoning/GS/Computer/AAO rules as relevant).',
      'Return 2 to 3 compact, high-yield cards: exact formula/rule in content, fast exam trick in examTip, and 1 short solved example.',
      'Respond with a JSON object of the exact shape {"cards": [{"subject": "...", "topic": "...", "title": "...", "content": "...", "examTip": "...", "example": "..."}]}.',
    ].join('\n');

    try {
      const rawText = await callGroqChat({
        messages: [
          { role: 'system', content: syllabusCtx },
          { role: 'user', content: prompt },
        ],
        jsonMode: true,
      });

      const parsed = coerceJsonArray(rawText, ['cards']) as Array<Record<string, unknown>>;
      const validSubjects = new Set(['quant', 'reasoning', 'english', 'ga']);
      const cards: FormulaCardOutput[] = parsed
        .filter((c) => c && typeof c.title === 'string' && typeof c.content === 'string')
        .slice(0, 4)
        .map((c) => ({
          subject: (validSubjects.has(String(c.subject).toLowerCase())
            ? String(c.subject).toLowerCase()
            : params.subject !== 'all'
              ? params.subject
              : 'quant') as SubjectKey,
          topic: String(c.topic || params.query).trim().slice(0, 60),
          title: String(c.title).trim().slice(0, 120),
          content: String(c.content).trim().slice(0, 800),
          examTip: String(c.examTip || '').trim().slice(0, 400),
          example: String(c.example || '').trim().slice(0, 320),
        }));

      if (cards.length > 0) {
        setCachedAiValue(cacheKey, cards, AI_FORMULA_TTL_MS);
        return { cards, cached: false };
      }
    } catch {
      // Fall back cleanly below
    }

    const fallbackCards = buildOfflineFormulaFallback(params);
    return { cards: fallbackCards, cached: true };
  });
}

export interface TranslationBatchItem {
  index: number;
  questionHi: string;
  optionsHi: string[];
  explanationHi: string;
}

export async function aiTranslateBatch(params: {
  questions: Array<{
    subject: string;
    questionEn: string;
    optionsEn: string[];
    explanationEn?: string;
  }>;
}): Promise<{ translations: TranslationBatchItem[] }> {
  const slice = params.questions.slice(0, 15).map((q, index) => ({
    index,
    subject: q.subject || 'quant',
    questionEn: q.questionEn,
    optionsEn: q.optionsEn,
    explanationEn: q.explanationEn || '',
  }));

  const cachedHits: TranslationBatchItem[] = [];
  const missingSlice: typeof slice = [];

  for (const item of slice) {
    const itemKey = hashCacheKey(`tr|${item.subject}|${item.questionEn}`);
    const hit = getCachedAiValue<Omit<TranslationBatchItem, 'index'>>(itemKey);
    if (hit) {
      cachedHits.push({ index: item.index, ...hit });
    } else {
      missingSlice.push(item);
    }
  }

  if (missingSlice.length === 0) {
    return { translations: cachedHits };
  }

  if (!canAttemptAiCall()) {
    return { translations: cachedHits };
  }

  const batchKey = hashCacheKey(`tr_batch|${missingSlice.map((s) => s.questionEn).join('||')}`);
  let fetched: TranslationBatchItem[] = [];
  try {
    fetched = await runDeduplicated(batchKey, async () => {
      const response = await callGroqChat({
        messages: [
          {
            role: 'user',
            content:
              'Translate each SSC CGL question into natural exam-grade Hindi (Devanagari). Keep numbers, math formulas, symbols, and proper nouns intact. If subject is "english", translate the instruction and explanation into Hindi while keeping the target English phrase readable. Return exactly 4 items in optionsHi matching optionsEn order. Respond with a JSON object of the exact shape {"translations": [{"index": 0, "questionHi": "...", "optionsHi": ["...", "...", "...", "..."], "explanationHi": "..."}]}.\n\nInput:\n' +
              JSON.stringify(missingSlice),
          },
        ],
        jsonMode: true,
      });

      const parsed = coerceJsonArray(response, ['translations']) as Array<Record<string, unknown>>;
      const sourceByIdx = new Map(missingSlice.map((m) => [m.index, m]));
      const items: TranslationBatchItem[] = [];

      for (const rawItem of parsed) {
        if (!rawItem || typeof rawItem.index !== 'number') continue;
        const idx = Number(rawItem.index);
        const src = sourceByIdx.get(idx);
        if (!src) continue;
        const rawOpts = (Array.isArray(rawItem.optionsHi) ? rawItem.optionsHi : []) as unknown[];
        const normalized: Omit<TranslationBatchItem, 'index'> = {
          questionHi:
            typeof rawItem.questionHi === 'string' && rawItem.questionHi.trim()
              ? rawItem.questionHi.trim()
              : src.questionEn,
          optionsHi: [0, 1, 2, 3].map((i) => {
            const c = typeof rawOpts[i] === 'string' ? (rawOpts[i] as string).trim() : '';
            return c || src.optionsEn[i] || '';
          }),
          explanationHi:
            typeof rawItem.explanationHi === 'string'
              ? rawItem.explanationHi.trim()
              : src.explanationEn || '',
        };
        setCachedAiValue(hashCacheKey(`tr|${src.subject}|${src.questionEn}`), normalized, AI_TRANSLATION_TTL_MS);
        items.push({ index: idx, ...normalized });
      }
      return items;
    });
  } catch {
    // Graceful fallback: return cached translations without crashing live exam UI
    fetched = [];
  }

  const combined = [...cachedHits, ...fetched].sort((a, b) => a.index - b.index);
  return { translations: combined };
}

function buildOfflineMentorFallback(params: {
  message: string;
  studentName: string;
  targetPost: string;
}): string {
  const lower = params.message.toLowerCase();
  const target = params.targetPost || 'SSC CGL Officer';
  if (/xp|rule|80%|pending|leaderboard|rank/.test(lower)) {
    return `Platform Rules (${target}): Score at least 60% correct answers in a test to mark it Completed and unlock XP/Leaderboard credit. Submissions below 60% correct remain viewable with full answer keys and auto-expire from Recent Submissions after 24 hours. Wrong and skipped items auto-sync into Revision Vault.`;
  }
  if (/quant|math|trig|algebra|geom|percent/.test(lower)) {
    return `Quant Strategy (${target}): Aim for <45s per Quant question. Lock core identities (sin²θ+cos²θ=1, a³+b³=(a+b)(a²−ab+b²), Net %=a+b+ab/100) and clear your Quant micro-topic clusters in Revision Vault 2.0 before your next Tier-I/II mock.`;
  }
  if (/vocab|english|grammar|idiom|cloze/.test(lower)) {
    return `English Strategy: Target 88%+ accuracy in <12 mins total. Review one-word substitutions, fixed prepositions, and error-spotting pairs daily in the Formula & Grammar Pocket Sheet.`;
  }
  return `Offline Mentor Active (${params.studentName} · Target: ${target}): Live AI tutoring activates automatically once configured by your Admin. Meanwhile, use Smart Revision Vault 2.0 micro-topic drills and Formula Pocket Sheet for instant zero-latency prep!`;
}

export interface MentorGroundingContext {
  weakSubjects?: string[];
  pendingRevisionCount?: number;
  recentAccuracy?: number;
}

export async function aiChatMentor(params: {
  message: string;
  history: Array<{ role: string; text: string }>;
  studentName: string;
  targetPost: string;
  context?: MentorGroundingContext;
}): Promise<{ reply: string }> {
  const cleanHistory: GroqChatMessage[] = params.history
    .slice(-12)
    .map((m): GroqChatMessage => ({
      role: m.role === 'model' || m.role === 'assistant' ? 'assistant' : 'user',
      content: String(m.text || '').trim().slice(0, 1500),
    }))
    .filter((m) => m.content.length > 0);

  if (cleanHistory.length === 0) {
    cleanHistory.push({ role: 'user', content: params.message });
  }

  const pattern = getExamPatternConfig('2026');
  const ctxLines: string[] = [
    `Official Pattern Reference (${pattern.examYear}): Tier-I ${pattern.tier1.totalQuestions} Qs (${pattern.tier1.maxMarks} marks, +${pattern.tier1.positiveMarks}/-${pattern.tier1.negativeMarks}, qualifying); Tier-II Paper-I ${pattern.tier2.paper1MeritQuestions} merit Qs (+${pattern.tier2.positiveMarksPaper1}/-${pattern.tier2.negativeMarksPaper1}) + ${pattern.tier2.paper1ComputerQuestions} Computer Qualifying Qs + DEST (${pattern.tier2.destKeyDepressions} key depressions / ${pattern.tier2.destDurationMinutes}m).`,
  ];
  if (params.context?.weakSubjects?.length) {
    ctxLines.push(`Student's current weak areas: ${params.context.weakSubjects.join(', ')}.`);
  }
  if (typeof params.context?.recentAccuracy === 'number') {
    ctxLines.push(`Recent average mock accuracy: ${Math.round(params.context.recentAccuracy)}%.`);
  }
  if (typeof params.context?.pendingRevisionCount === 'number') {
    ctxLines.push(`Pending Revision Vault mistakes to clear: ${params.context.pendingRevisionCount}.`);
  }

  const systemInstruction = [
    `You are the Path to CGL Cohort AI Study Mentor & SSC CGL 2026 Specialist helping ${params.studentName.slice(0, 60)} (Target Post: ${params.targetPost.slice(0, 60)}).`,
    ...ctxLines,
    buildSscSyllabusPromptContext({
      subject: 'all',
      tier: 'both',
      includeOptionalTier2Papers: true,
      detailed: true,
    }),
    'TUTORING & COMMUNICATION RULES:',
    '- Match the student’s language naturally (English, Hindi, or Hinglish).',
    '- Know EVERY micro-detail of SSC CGL 2026: Tier-I 4×15m sectional auto-lock (+2/-0.50, qualifying), Tier-II Paper-I 390-mark merit (+3/-1, Section-I 30+30 Qs, Section-II 45+25 Qs, Section-III Computer 20 Qs/15m qualifying with higher CPT cutoff, DEST 2000 KD/15m error limits), Optional Paper-II (JSO Statistics 12 units), Optional Paper-III (AAO Finance & Economics Part A 80m + Part B 120m), and exact micro-topic boundaries.',
    '- Guide students clearly across Path to CGL features (Study & Syllabus, Quick Revision Notes, Formula Pocket Sheet, Revision Vault, DEST Simulator, Tier-I Sectional & Tier-II Mocks).',
    '- STRICT HONESTY GUARDRAIL: If an obscure historical date, exact statutory figure, or latest current-affairs statistic is uncertain, clearly state that you cannot verify it from memory instead of guessing. Never claim guaranteed selection or rank.',
    '- Keep regular replies practical and under 180 words, EXCEPT when the student explicitly asks for a full syllabus breakdown, multi-step math/reasoning solution, or detailed comparison.',
  ].join('\n');

  try {
    const reply = await callGroqChat({
      messages: [{ role: 'system', content: systemInstruction }, ...cleanHistory],
      temperature: 0.45,
      maxTokens: 2048,
    });
    if (reply) return { reply };
  } catch {
    // Graceful fallback below
  }
  const weakHint =
    params.context?.weakSubjects && params.context.weakSubjects.length > 0
      ? ` Focus priority: ${params.context.weakSubjects.join(', ')}.`
      : '';
  const vaultHint =
    params.context?.pendingRevisionCount && params.context.pendingRevisionCount > 0
      ? ` You have ${params.context.pendingRevisionCount} mistake(s) due in Revision Vault.`
      : '';
  return { reply: `${buildOfflineMentorFallback(params)}${weakHint}${vaultHint}` };
}

export async function aiGenerateQuestions(params: {
  subject: SubjectKey;
  topic: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  count: number;
  timeoutMs?: number;
}): Promise<{ questions: QuestionInput[] }> {
  const safeCount = Math.min(25, Math.max(1, Number(params.count) || 5));
  const safeDiff = params.difficulty ?? 'medium';
  const cleanTopic = String(params.topic || 'General').trim().slice(0, 80);

  // Protect factual accuracy: NEVER invoke Groq AI for General Awareness / GK / History / Polity / Geography / Science
  if (isGeneralAwarenessSubjectOrTopic(params.subject, cleanTopic)) {
    return {
      questions: fetchStaticGKQuestions(cleanTopic || 'General Awareness', safeCount, {
        difficulty: safeDiff,
      }),
    };
  }

  const syllabusCtx = buildSscSyllabusPromptContext({
    subject: params.subject,
    topic: cleanTopic,
    tier: 'both',
  });

  const prompt = [
    `Generate ${safeCount} authentic, exam-grade SSC CGL 2026 Tier-I/II multiple-choice questions strictly from:`,
    `- Subject: ${params.subject}`,
    `- Syllabus Chapter / Topic: ${cleanTopic}`,
    `- Difficulty: ${safeDiff}`,
    'Requirements:',
    '1. Stay 100% inside the official SSC CGL 2026 syllabus boundaries for this chapter (no JEE/out-of-syllabus drift, no mixing Optional Paper-II/III into compulsory drills unless explicitly requested).',
    '2. Double-check every calculation, grammar rule, reasoning pattern, or factual detail before setting correctIndex (0 to 3).',
    '3. Provide thorough explanationEn and explanationHi, plus shortTrick where helpful.',
    '4. Exactly 4 distinct options per question.',
    'Respond with a JSON object of the exact shape {"questions": [{"topic": "...", "difficulty": "...", "questionEn": "...", "questionHi": "...", "optionsEn": ["a","b","c","d"], "optionsHi": ["a","b","c","d"], "correctIndex": 0, "explanationEn": "...", "explanationHi": "...", "shortTrick": "..."}]}.',
  ].join('\n');

  const response = await callGroqChat({
    messages: [
      { role: 'system', content: syllabusCtx },
      { role: 'user', content: prompt },
    ],
    jsonMode: true,
    maxTokens: 8192,
  });

  const raw = coerceJsonArray(response, ['questions']) as Array<Record<string, unknown>>;
  const candidates: QuestionInput[] = raw.flatMap((item) => {
    if (!item || !item.questionEn || !Array.isArray(item.optionsEn) || item.optionsEn.length !== 4) {
      return [];
    }
    const cleanOptions = item.optionsEn.map((o: unknown) => String(o ?? '').trim().slice(0, 500));
    if (cleanOptions.some((o) => !o) || new Set(cleanOptions.map((o) => o.toLowerCase())).size !== 4) {
      return [];
    }
    // Strictly reject invalid or missing correctIndex — NEVER silently default to Option A (0)
    const idx = typeof item.correctIndex === 'number' ? item.correctIndex : Number(item.correctIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx > 3) {
      return [];
    }
    const correctIndex = idx as 0 | 1 | 2 | 3;
    const optionsHi =
      Array.isArray(item.optionsHi) && item.optionsHi.length === 4
        ? (item.optionsHi.map((o: unknown) => String(o).slice(0, 500)) as [
            string,
            string,
            string,
            string,
          ])
        : undefined;
    return [
      {
        subject: params.subject,
        topic: cleanTopic || String(item.topic || 'General').slice(0, 80),
        difficulty: safeDiff,
        yearTag: 'AI Practice (Unverified)',
        source: 'AI Practice Generator',
        verificationStatus: 'ai_generated_unverified',
        schemaVersion: 2,
        questionEn: String(item.questionEn).slice(0, 2000),
        ...(item.questionHi ? { questionHi: String(item.questionHi).slice(0, 2000) } : {}),
        optionsEn: cleanOptions as [string, string, string, string],
        ...(optionsHi ? { optionsHi } : {}),
        correctIndex,
        ...(item.explanationEn
          ? { explanationEn: String(item.explanationEn).slice(0, 3000) }
          : {}),
        ...(item.explanationHi
          ? { explanationHi: String(item.explanationHi).slice(0, 3000) }
          : {}),
        ...(item.shortTrick ? { shortTrick: String(item.shortTrick).slice(0, 1500) } : {}),
      },
    ];
  });

  const { accepted: questions } = validateQuestionBatch(candidates);
  return { questions };
}

export async function aiGenerateDailyPack(params: {
  dateKey: string;
  avoidTopics?: string[];
  perSubject?: number;
  timeoutMs?: number;
  env?: AiClientEnvLike;
}): Promise<{ questions: QuestionInput[] }> {
  const safePerSub = Math.min(5, Math.max(1, Number(params.perSubject) || 3));
  // Route GA strictly to the verified static GK bank; Groq generates only Quant, Reasoning, and English
  const totalAiNeeded = safePerSub * 3;
  const avoidStr = Array.isArray(params.avoidTopics)
    ? params.avoidTopics.slice(0, 12).map(String).join(', ')
    : '';

  const staticGaQuestions = fetchStaticGKQuestions('General Awareness', safePerSub);
  const dailySyllabusCtx = [
    buildSscSyllabusPromptContext({
      subject: 'all',
      tier: 'both',
      includeOptionalTier2Papers: false,
    }),
    'DAILY LIVE MOCK STRICT BOUNDARY: Generate ONLY "quant", "reasoning", and "english" questions. Do NOT generate General Awareness ("ga") or Optional Paper-II/III (JSO/AAO) questions.',
  ].join('\n');

  const prompt = [
    `Generate exactly ${totalAiNeeded} brand-new, authentic SSC CGL 2026 Tier-I & Tier-II Paper-I multiple-choice questions for today's Daily Live Mock (${params.dateKey || 'Today'}).`,
    `Distribution: exactly ${safePerSub} questions for EACH of these 3 subjects ONLY: "quant", "reasoning", "english". Do NOT generate General Awareness ("ga") or Optional Paper-II/III (JSO/AAO) questions.`,
    avoidStr ? `Prefer fresh sub-topics and avoid repeating: ${avoidStr}.` : '',
    'Provide natural English AND Hindi (Devanagari) for question, 4 options, and explanation.',
    'Respond with a JSON object of the exact shape {"questions": [{"subject": "quant" | "reasoning" | "english", "topic": "...", "difficulty": "easy" | "medium" | "hard", "questionEn": "...", "questionHi": "...", "optionsEn": ["a","b","c","d"], "optionsHi": ["a","b","c","d"], "correctIndex": 0, "explanationEn": "...", "explanationHi": "..."}]}.',
  ]
    .filter(Boolean)
    .join('\n');

  const response = await callGroqChat({
    messages: [
      { role: 'system', content: dailySyllabusCtx },
      { role: 'user', content: prompt },
    ],
    jsonMode: true,
    maxTokens: 8192,
    env: params.env,
  });

  const raw = coerceJsonArray(response, ['questions']) as Array<Record<string, unknown>>;
  const aiCandidates: QuestionInput[] = raw.flatMap((item) => {
    if (!item || !item.questionEn || !Array.isArray(item.optionsEn) || item.optionsEn.length !== 4) {
      return [];
    }
    const subRaw = String(item.subject || '').toLowerCase();
    // Filter out any accidental AI-hallucinated GA item; GA comes exclusively from staticGkBank
    if (!['quant', 'reasoning', 'english'].includes(subRaw)) {
      return [];
    }
    const cleanOptions = item.optionsEn.map((o: unknown) => String(o ?? '').trim().slice(0, 500));
    if (cleanOptions.some((o) => !o) || new Set(cleanOptions.map((o) => o.toLowerCase())).size !== 4) {
      return [];
    }
    const idx = typeof item.correctIndex === 'number' ? item.correctIndex : Number(item.correctIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx > 3) {
      return [];
    }
    const correctIndex = idx as 0 | 1 | 2 | 3;
    const subject = subRaw as SubjectKey;
    const diffRaw = String(item.difficulty || 'medium').toLowerCase();
    const difficulty = ['easy', 'medium', 'hard'].includes(diffRaw)
      ? (diffRaw as 'easy' | 'medium' | 'hard')
      : 'medium';
    const optionsHi =
      Array.isArray(item.optionsHi) && item.optionsHi.length === 4
        ? (item.optionsHi.map((o: unknown) => String(o).slice(0, 500)) as [
            string,
            string,
            string,
            string,
          ])
        : undefined;
    return [
      {
        subject,
        topic: String(item.topic || 'Mixed Daily').slice(0, 80),
        difficulty,
        yearTag: `Daily ${String(params.dateKey || 'Mock').slice(0, 12)}`.slice(0, 40),
        source: 'Auto Daily Engine',
        verificationStatus: 'ai_generated_unverified',
        schemaVersion: 2,
        questionEn: String(item.questionEn).slice(0, 2000),
        ...(item.questionHi ? { questionHi: String(item.questionHi).slice(0, 2000) } : {}),
        optionsEn: cleanOptions as [string, string, string, string],
        ...(optionsHi ? { optionsHi } : {}),
        correctIndex,
        ...(item.explanationEn
          ? { explanationEn: String(item.explanationEn).slice(0, 3000) }
          : {}),
        ...(item.explanationHi
          ? { explanationHi: String(item.explanationHi).slice(0, 3000) }
          : {}),
      },
    ];
  });

  const { accepted: aiQuestions } = validateQuestionBatch(aiCandidates);
  return { questions: [...aiQuestions, ...staticGaQuestions] };
}

export async function aiIngestPdfChunk(params: {
  shiftExamName: string;
  subjectMode: 'auto' | StrictIngestSubjectName;
  chunk: PdfPageChunk;
  timeoutMs?: number;
}): Promise<{
  items: IngestedQuestionDraft[];
  skippedCount: number;
  errors: Array<{ row: number; message: string }>;
}> {
  const textPages = params.chunk.pages.filter((page) => Boolean(page.text && page.text.trim()));
  if (textPages.length === 0) {
    return {
      items: [],
      skippedCount: 0,
      errors: [
        {
          row: 0,
          message: `${params.chunk.pageRangeLabel}: Scanned image-only pages contain no selectable text for AI extraction. Upload a text-searchable PDF or import via Strict JSON.`,
        },
      ],
    };
  }

  const prompt = buildPdfExtractionPrompt({
    shiftExamName: params.shiftExamName,
    subjectMode: params.subjectMode,
    pageRangeLabel: params.chunk.pageRangeLabel,
  });

  const contentParts = [prompt];
  for (const page of textPages) {
    contentParts.push(
      `--- PAGE ${page.pageNumber} TEXT ---\n${page.text.trim().slice(0, 16000)}`
    );
  }
  contentParts.push(
    'Respond with a single JSON object of the exact shape {"questions": [ ... ]} containing every extracted question.'
  );

  const pdfSyllabusCtx = buildSscSyllabusPromptContext({
    subject: 'all',
    tier: 'both',
    includeOptionalTier2Papers: true,
  });

  const response = await callGroqChat({
    messages: [
      { role: 'system', content: pdfSyllabusCtx },
      { role: 'user', content: contentParts.join('\n\n') },
    ],
    jsonMode: true,
    maxTokens: 8192,
  });

  const extracted = coerceJsonArray(response, ['questions']);
  const payload = extracted.length > 0 ? JSON.stringify(extracted) : response;

  return parseAiPdfQuestionsJson(payload, {
    shiftExamName: params.shiftExamName,
    subjectMode: params.subjectMode,
    pageRangeLabel: params.chunk.pageRangeLabel,
    chunkIndex: params.chunk.chunkIndex,
  });
}

export async function aiExtractQuestionsFromRawPdfText(params: {
  rawTextChunk: string;
  timeoutMs?: number;
}): Promise<{ rows: ExtractedPdfQuestionRow[]; skippedCount: number }> {
  const prompt = buildRawTextMcqExtractionPrompt(params.rawTextChunk);

  const response = await callGroqChat({
    messages: [
      {
        role: 'user',
        content:
          prompt +
          '\nRespond with a single JSON object of the exact shape {"questions": [ ... ]} containing every extracted multiple-choice question.',
      },
    ],
    jsonMode: true,
    maxTokens: 8192,
  });

  const extracted = coerceJsonArray(response, ['questions']);
  return parseExtractedMcqJson(extracted.length > 0 ? JSON.stringify(extracted) : response);
}

export interface SscUpdateFeedItem {
  id: string;
  title: string;
  summary: string;
  category: 'Exam Notice' | 'Calendar' | 'Pattern / Syllabus' | 'Preparation';
  url?: string;
}

const SSC_UPDATES_STORAGE_KEY = 'getcgl_ssc_updates_cache_v1';
const SSC_UPDATES_TTL_MS = 6 * 60 * 60 * 1000;

export async function aiFetchSscUpdates(forceRefresh = false): Promise<{
  updates: SscUpdateFeedItem[];
  source: 'live_grounded' | 'offline';
}> {
  const now = Date.now();
  if (!forceRefresh && typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(SSC_UPDATES_STORAGE_KEY);
      if (raw) {
        const cached = JSON.parse(raw) as {
          fetchedAtMs?: number;
          updates?: SscUpdateFeedItem[];
        };
        if (
          Array.isArray(cached.updates) &&
          cached.updates.length > 0 &&
          typeof cached.fetchedAtMs === 'number' &&
          now - cached.fetchedAtMs < SSC_UPDATES_TTL_MS
        ) {
          return { updates: cached.updates, source: 'live_grounded' };
        }
      }
    } catch {
      // Ignore malformed cache
    }
  }

  if (!canAttemptAiCall()) {
    return { updates: [], source: 'offline' };
  }

  try {
    const prompt = [
      'List the most recent genuine SSC CGL notifications, exam calendar updates, Tier-I / Tier-II schedules, admit card / result notices, or pattern/syllabus announcements from the official Staff Selection Commission (ssc.gov.in).',
      'Return 4 to 6 concise updates.',
      'Keep each summary under 160 characters and include exact dates or year numbers where known.',
      'Respond with a JSON object of the exact shape {"updates": [{"title": "...", "summary": "...", "category": "Exam Notice" | "Calendar" | "Pattern / Syllabus" | "Preparation"}]}.',
    ].join('\n');

    const rawText = await callGroqChat({
      messages: [{ role: 'user', content: prompt }],
      jsonMode: true,
    });

    const parsedItems = coerceJsonArray(rawText, ['updates']) as Array<{
      title?: string;
      summary?: string;
      category?: string;
    }>;

    const validCats = new Set(['Exam Notice', 'Calendar', 'Pattern / Syllabus', 'Preparation']);
    const updates: SscUpdateFeedItem[] = parsedItems
      .filter((it) => it && typeof it.title === 'string' && typeof it.summary === 'string')
      .slice(0, 6)
      .map((it, idx) => ({
        id: `ssc_upd_${idx}_${String(it.title).slice(0, 20).replace(/[^a-zA-Z0-9]/g, '')}`,
        title: String(it.title).trim().slice(0, 110),
        summary: String(it.summary).trim().slice(0, 220),
        category: (validCats.has(String(it.category))
          ? String(it.category)
          : 'Exam Notice') as SscUpdateFeedItem['category'],
      }));

    if (updates.length > 0 && typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(
          SSC_UPDATES_STORAGE_KEY,
          JSON.stringify({ fetchedAtMs: now, updates })
        );
      } catch {
        // Ignore storage quota errors
      }
    }

    return {
      updates,
      source: updates.length > 0 ? 'live_grounded' : 'offline',
    };
  } catch {
    return { updates: [], source: 'offline' };
  }
}

export function decodeHtmlEntitiesClient(text: string): string {
  if (!text) return '';
  if (typeof DOMParser !== 'undefined') {
    try {
      const parsed = new DOMParser().parseFromString(text, 'text/html');
      const decoded = parsed.documentElement.textContent;
      if (typeof decoded === 'string') return decoded;
    } catch {
      // Fall back to deterministic entity map below
    }
  }
  return text
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#039;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

function shuffleOptionsWithCorrect(
  correct: string,
  wrong: string[]
): { options: [string, string, string, string]; correctIndex: 0 | 1 | 2 | 3 } {
  const tagged = [
    { text: correct, isCorrect: true },
    ...wrong.slice(0, 3).map((w) => ({ text: w, isCorrect: false })),
  ];
  while (tagged.length < 4) {
    tagged.push({ text: 'None of the above', isCorrect: false });
  }
  for (let i = tagged.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
  }
  const idx = tagged.findIndex((t) => t.isCorrect);
  return {
    options: tagged.map((t) => t.text) as [string, string, string, string],
    correctIndex: (idx >= 0 && idx <= 3 ? idx : 0) as 0 | 1 | 2 | 3,
  };
}

export async function fetchExternalQuestionsClient(params: {
  provider: 'opentdb' | 'custom_url';
  amount: number;
  subject: SubjectKey;
  category?: string;
  customUrl?: string;
  customApiKey?: string;
  customHeaderName?: string;
}): Promise<{ questions: QuestionInput[]; fetchedFrom: string }> {
  if (params.provider === 'custom_url') {
    const rawUrl = (params.customUrl || '').trim();
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(rawUrl);
    } catch {
      throw new Error('Please enter a valid public https:// External Question API URL.');
    }
    if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
      throw new Error('External Question API URL must use http:// or https://.');
    }
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (params.customApiKey && params.customApiKey.trim()) {
      const hName = (params.customHeaderName || 'Authorization').trim() || 'Authorization';
      const val = params.customApiKey.trim();
      headers[hName] =
        hName.toLowerCase() === 'authorization' && !val.startsWith('Bearer ')
          ? `Bearer ${val}`
          : val;
    }
    const resp = await fetch(parsedUrl.toString(), { headers });
    if (!resp.ok) {
      throw new Error(`External API returned HTTP ${resp.status}`);
    }
    const payload = await resp.json();
    const rawArray: unknown[] = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.results)
        ? payload.results
        : Array.isArray(payload?.questions)
          ? payload.questions
          : Array.isArray(payload?.data)
            ? payload.data
            : [];

    const normalized: QuestionInput[] = rawArray.slice(0, 50).flatMap((row) => {
      if (!row || typeof row !== 'object') return [];
      const r = row as Record<string, unknown>;
      const qText = decodeHtmlEntitiesClient(
        String(r.questionEn ?? r.question ?? r.prompt ?? '')
      ).trim();
      if (!qText) return [];

      let opts: string[] = [];
      let correctIdx = 0;

      if (Array.isArray(r.optionsEn) && r.optionsEn.length === 4) {
        opts = r.optionsEn.map((o) => decodeHtmlEntitiesClient(String(o)));
        correctIdx = Number(r.correctIndex ?? 0);
      } else if (Array.isArray(r.options) && r.options.length === 4) {
        opts = r.options.map((o) => decodeHtmlEntitiesClient(String(o)));
        correctIdx = Number(r.correctIndex ?? r.answerIndex ?? 0);
      } else if (
        r.correct_answer &&
        Array.isArray(r.incorrect_answers) &&
        r.incorrect_answers.length >= 3
      ) {
        const correct = decodeHtmlEntitiesClient(String(r.correct_answer));
        const wrong = (r.incorrect_answers as unknown[])
          .slice(0, 3)
          .map((w) => decodeHtmlEntitiesClient(String(w)));
        const shuffled = shuffleOptionsWithCorrect(correct, wrong);
        opts = shuffled.options;
        correctIdx = shuffled.correctIndex;
      } else {
        return [];
      }

      if (!Number.isInteger(correctIdx) || correctIdx < 0 || correctIdx > 3) {
        return [];
      }
      const subj = ['quant', 'reasoning', 'english', 'ga'].includes(String(r.subject ?? params.subject))
        ? (String(r.subject ?? params.subject) as SubjectKey)
        : params.subject;

      return [
        {
          subject: subj,
          topic: String(r.topic ?? r.category ?? 'External Feed').slice(0, 80),
          difficulty: ['easy', 'medium', 'hard'].includes(String(r.difficulty))
            ? (String(r.difficulty) as 'easy' | 'medium' | 'hard')
            : 'medium',
          source: parsedUrl.hostname.slice(0, 64),
          verificationStatus: 'pending_review',
          schemaVersion: 2,
          questionEn: qText.slice(0, 2000),
          optionsEn: opts.map((o) => o.slice(0, 500)) as [string, string, string, string],
          correctIndex: correctIdx as 0 | 1 | 2 | 3,
          ...(r.questionHi ? { questionHi: String(r.questionHi).slice(0, 2000) } : {}),
          ...(r.explanationEn
            ? { explanationEn: String(r.explanationEn).slice(0, 3000) }
            : {}),
        },
      ];
    });

    const { accepted } = validateQuestionBatch(normalized);
    return { questions: accepted, fetchedFrom: parsedUrl.hostname };
  }

  // Open Trivia DB direct CORS fetch
  const count = Math.min(25, Math.max(1, Number(params.amount) || 10));
  const catParam =
    params.category && params.category !== 'any'
      ? `&category=${encodeURIComponent(String(params.category))}`
      : '';
  const apiRes = await fetch(`https://opentdb.com/api.php?amount=${count}&type=multiple${catParam}`);
  if (!apiRes.ok) {
    throw new Error(`OpenTDB API returned HTTP ${apiRes.status}`);
  }
  const data = (await apiRes.json()) as {
    response_code: number;
    results?: Array<{
      category: string;
      difficulty: string;
      question: string;
      correct_answer: string;
      incorrect_answers: string[];
    }>;
  };

  if (!data.results || data.results.length === 0) {
    throw new Error('External API returned 0 questions for the selected category.');
  }

  const questions: QuestionInput[] = data.results.map((item) => {
    const correct = decodeHtmlEntitiesClient(item.correct_answer);
    const incorrect = item.incorrect_answers.slice(0, 3).map(decodeHtmlEntitiesClient);
    const { options, correctIndex } = shuffleOptionsWithCorrect(correct, incorrect);
    const diff = ['easy', 'medium', 'hard'].includes(item.difficulty)
      ? (item.difficulty as 'easy' | 'medium' | 'hard')
      : 'medium';

    return {
      subject: params.subject,
      topic: String(item.category || 'General Awareness').slice(0, 80),
      difficulty: diff,
      source: 'OpenTDB Live API',
      questionEn: decodeHtmlEntitiesClient(item.question).slice(0, 2000),
      optionsEn: options.map((o) => o.slice(0, 500)) as [string, string, string, string],
      correctIndex,
      explanationEn: `Verified answer from OpenTDB (${item.category}): ${correct}.`,
    };
  });

  return { questions, fetchedFrom: 'opentdb.com' };
}

export interface ExamPostMortemReport {
  headline: string;
  marksLostToNegative: number;
  scenarioWrongCount: number;
  marksSavedBySkippingScenario: number;
  potentialScoreSwingIfCorrected: number;
  /** @deprecated Alias for potentialScoreSwingIfCorrected; retained for backward compatibility */
  potentialBoostMarks: number;
  attemptedAccuracyPct: number;
  overallCorrectnessPct: number;
  solvedRatePct: number;
  actionChecklist: string[];
  hindiTakeaway: string;
  source: 'groq_ai' | 'local_diagnostic';
}

export interface PostMortemParams {
  testTitle: string;
  targetPost: string;
  score: number;
  maxScore: number;
  accuracy: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  negativeMarks: number;
  positiveMarks: number;
  weakTopics: string[];
  slowestSection?: string;
}

const MISLEADING_SKIP_SWING_RE =
  /(?:swing|boost|gain|improve(?:ment)?|recover(?:able)?)\s+by\s+skipping|\+?\d+(?:\.\d+)?\s*(?:marks?\s*)?(?:swing|boost)\s*(?:just\s*)?(?:by|from)\s+skipping/i;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function sanitizeWholeNonNegative(n: number): number {
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.floor(n);
}

function sanitizeRateNonNegative(n: number): number {
  if (!Number.isFinite(n) || n <= 0) return 0;
  return n;
}

export function computePostMortemMetrics(params: {
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  positiveMarks: number;
  negativeMarks: number;
}): {
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  totalQuestions: number;
  attemptedCount: number;
  positiveMarks: number;
  negativeMarks: number;
  correctMarks: number;
  marksLostToNegative: number;
  netScore: number;
  maxScore: number;
  scenarioWrongCount: number;
  marksSavedBySkippingScenario: number;
  potentialScoreSwingIfCorrected: number;
  attemptedAccuracyPct: number;
  overallCorrectnessPct: number;
  solvedRatePct: number;
} {
  const correctCount = sanitizeWholeNonNegative(params.correctCount);
  const wrongCount = sanitizeWholeNonNegative(params.wrongCount);
  const skippedCount = sanitizeWholeNonNegative(params.skippedCount);
  const positiveMarks = sanitizeRateNonNegative(params.positiveMarks);
  const negativeMarks = sanitizeRateNonNegative(params.negativeMarks);

  const totalQuestions = correctCount + wrongCount + skippedCount;
  const attemptedCount = correctCount + wrongCount;
  const correctMarks = round2(correctCount * positiveMarks);
  const marksLostToNegative = round2(wrongCount * negativeMarks);
  const netScore = round2(correctMarks - marksLostToNegative);
  const maxScore = round2(totalQuestions * positiveMarks);

  // Explicit whole-question scenario: for >= 2 wrong use floor(wrong/2) (e.g. 8 wrong -> 4 questions); for 1 wrong use 1; for 0 use 0.
  const scenarioWrongCount =
    wrongCount <= 0 ? 0 : wrongCount === 1 ? 1 : Math.floor(wrongCount / 2);
  const marksSavedBySkippingScenario = round2(scenarioWrongCount * negativeMarks);
  const potentialScoreSwingIfCorrected = round2(
    scenarioWrongCount * (positiveMarks + negativeMarks)
  );

  const attemptedAccuracyPct =
    attemptedCount > 0 ? round1((correctCount / attemptedCount) * 100) : 0;
  const overallCorrectnessPct =
    totalQuestions > 0 ? round1((correctCount / totalQuestions) * 100) : 0;
  const solvedRatePct =
    totalQuestions > 0 ? round1((attemptedCount / totalQuestions) * 100) : 0;

  return {
    correctCount,
    wrongCount,
    skippedCount,
    totalQuestions,
    attemptedCount,
    positiveMarks,
    negativeMarks,
    correctMarks,
    marksLostToNegative,
    netScore,
    maxScore,
    scenarioWrongCount,
    marksSavedBySkippingScenario,
    potentialScoreSwingIfCorrected,
    attemptedAccuracyPct,
    overallCorrectnessPct,
    solvedRatePct,
  };
}

function isValidCachedPostMortem(report: ExamPostMortemReport | null): report is ExamPostMortemReport {
  if (!report || typeof report !== 'object') return false;
  if (
    typeof report.marksLostToNegative !== 'number' ||
    typeof report.scenarioWrongCount !== 'number' ||
    typeof report.marksSavedBySkippingScenario !== 'number' ||
    typeof report.potentialScoreSwingIfCorrected !== 'number' ||
    typeof report.attemptedAccuracyPct !== 'number' ||
    typeof report.overallCorrectnessPct !== 'number' ||
    typeof report.solvedRatePct !== 'number'
  ) {
    return false;
  }
  const texts = [
    report.headline || '',
    report.hindiTakeaway || '',
    ...(Array.isArray(report.actionChecklist) ? report.actionChecklist : []),
  ];
  return !texts.some((t) => MISLEADING_SKIP_SWING_RE.test(String(t)));
}

export function buildDeterministicPostMortem(params: PostMortemParams): ExamPostMortemReport {
  const m = computePostMortemMetrics({
    correctCount: params.correctCount,
    wrongCount: params.wrongCount,
    skippedCount: params.skippedCount,
    positiveMarks: params.positiveMarks,
    negativeMarks: params.negativeMarks,
  });
  const weakList = params.weakTopics.slice(0, 3).join(', ') || 'mixed accuracy traps';
  const safeTarget = (params.targetPost || 'your target post').trim() || 'your target post';
  const safeTitle = (params.testTitle || 'this test').trim() || 'this test';

  const headline =
    m.totalQuestions === 0
      ? `No graded questions found for ${safeTitle} — check question selection before submitting.`
      : m.marksLostToNegative >= Math.max(2, m.positiveMarks * 4)
        ? `Negative-mark leak cost ${m.marksLostToNegative} marks across ${m.wrongCount} wrong answers — tighten elimination before marking uncertain guesses.`
        : m.attemptedAccuracyPct >= 85 && m.solvedRatePct >= 80
          ? `Strong ${m.attemptedAccuracyPct}% attempted accuracy (${m.overallCorrectnessPct}% overall) on ${safeTitle} — defend precision while lifting solve pace.`
          : `Prioritize clearing ${weakList} in your Revision Vault to convert wrong attempts into clean marks.`;

  const negChecklistItem = (() => {
    if (m.wrongCount === 0) {
      return `Zero negative penalty (0 wrong, 0 marks deducted) — maintain this clean elimination standard.`;
    }
    const qLabel = `${m.scenarioWrongCount} wrong ${m.scenarioWrongCount === 1 ? 'answer' : 'answers'}`;
    if (m.negativeMarks <= 0) {
      return `0 negative marks deducted across ${m.wrongCount} incorrect answers (no negative marking). Converting ${qLabel} to correct adds +${m.potentialScoreSwingIfCorrected} marks.`;
    }
    return `${m.wrongCount} wrong ${m.wrongCount === 1 ? 'answer' : 'answers'} deducted ${m.marksLostToNegative} marks. Skipping ${qLabel} would have saved +${m.marksSavedBySkippingScenario} marks; turning ${qLabel} into correct adds +${m.potentialScoreSwingIfCorrected} marks.`;
  })();

  const actionChecklist: string[] = [
    negChecklistItem,
    params.slowestSection
      ? `Trim ${params.slowestSection} solve time: use 2-pass scanning (attempt <35s sitters first, flag lengthy items for Pass-2).`
      : `Adopt a strict 2-pass timer rule: finish easy GA/English/Reasoning first so Quant gets full clean minutes.`,
    params.weakTopics.length > 0
      ? `Targeted recovery: run a focused Revision Drill on ${weakList} before your next mock.`
      : `Consolidate gains: re-attempt your skipped items in Revision Vault to sharpen ${safeTarget} readiness.`,
  ];

  const hindiTakeaway =
    m.marksLostToNegative > 0
      ? `नेगेटिव मार्किंग से ${m.marksLostToNegative} अंक कटे (${m.wrongCount} गलत प्रश्न)। यदि इनमें से ${m.scenarioWrongCount} गलत प्रश्न छोड़े जाते तो +${m.marksSavedBySkippingScenario} अंक बचते, और यही ${m.scenarioWrongCount} प्रश्न सही होने पर +${m.potentialScoreSwingIfCorrected} अंकों का अंतर आता। ${weakList} का अभ्यास दोहराएँ।`
      : m.wrongCount > 0
        ? `इस टेस्ट में नेगेटिव मार्किंग नहीं थी (0 अंक कटे), लेकिन ${m.wrongCount} गलत प्रश्नों में से ${m.scenarioWrongCount} सही होने पर +${m.potentialScoreSwingIfCorrected} अंक बढ़ सकते थे। ${weakList} दोहराएँ।`
        : `शानदार सटीकता (${m.attemptedAccuracyPct}% प्रयास सटीकता, ${m.overallCorrectnessPct}% कुल सही)! ${safeTitle} में 0 नेगेटिव नुकसान रहा — अब गति और सही प्रयास संख्या बढ़ाएँ।`;

  return {
    headline,
    marksLostToNegative: m.marksLostToNegative,
    scenarioWrongCount: m.scenarioWrongCount,
    marksSavedBySkippingScenario: m.marksSavedBySkippingScenario,
    potentialScoreSwingIfCorrected: m.potentialScoreSwingIfCorrected,
    potentialBoostMarks: m.potentialScoreSwingIfCorrected,
    attemptedAccuracyPct: m.attemptedAccuracyPct,
    overallCorrectnessPct: m.overallCorrectnessPct,
    solvedRatePct: m.solvedRatePct,
    actionChecklist,
    hindiTakeaway,
    source: 'local_diagnostic',
  };
}

export async function aiPostMortemAnalysis(params: PostMortemParams): Promise<ExamPostMortemReport> {
  const baseline = buildDeterministicPostMortem(params);
  const cacheKey = hashCacheKey(
    `pm_v2|${params.testTitle}|${params.score}|${params.maxScore}|${params.correctCount}|${params.wrongCount}|${params.skippedCount}|${params.positiveMarks}|${params.negativeMarks}|${baseline.attemptedAccuracyPct}|${params.weakTopics.join(',')}`
  );
  const cached = getCachedAiValue<ExamPostMortemReport>(cacheKey);
  if (isValidCachedPostMortem(cached)) {
    // Re-anchor numeric fields to deterministic calculation even if reading cached narrative
    return {
      ...baseline,
      headline: cached.headline,
      actionChecklist: cached.actionChecklist,
      hindiTakeaway: cached.hindiTakeaway,
      source: cached.source,
    };
  }

  return runDeduplicated(cacheKey, async () => {
    if (!canAttemptAiCall()) {
      return baseline;
    }
    try {
      const prompt = [
        `Analyze this SSC CGL practice performance for an aspirant targeting "${params.targetPost}":`,
        `Test: ${params.testTitle} | Deterministic Score: ${params.score}/${params.maxScore}`,
        `Rates: Attempted accuracy ${baseline.attemptedAccuracyPct}%, Overall correctness ${baseline.overallCorrectnessPct}%, Solved rate ${baseline.solvedRatePct}%.`,
        `Breakdown: ${params.correctCount} correct (+${params.positiveMarks}), ${params.wrongCount} wrong (-${params.negativeMarks}, lost ${baseline.marksLostToNegative}), ${params.skippedCount} skipped (0 penalty).`,
        baseline.scenarioWrongCount > 0
          ? `Hypothetical reference (do not confuse these two): skipping ${baseline.scenarioWrongCount} wrong guesses saves +${baseline.marksSavedBySkippingScenario} marks; converting ${baseline.scenarioWrongCount} wrong answers to correct yields a +${baseline.potentialScoreSwingIfCorrected} mark swing.`
          : '',
        params.slowestSection ? `Slowest section: ${params.slowestSection}.` : '',
        params.weakTopics.length > 0 ? `Weak/error topics: ${params.weakTopics.slice(0, 5).join(', ')}.` : '',
        'Return a JSON object of shape {"headline": "...", "actionChecklist": ["...", "...", "..."], "hindiTakeaway": "..."} with concise narrative advice only. NEVER claim the correction swing figure is achieved by skipping, and NEVER alter the score or claim official SSC selection.',
      ]
        .filter(Boolean)
        .join('\n');

      const rawText = await callGroqChat({
        messages: [
          { role: 'system', content: buildSscExamRulesBrief() },
          { role: 'user', content: prompt },
        ],
        jsonMode: true,
        maxTokens: 1200,
      });
      const parsed = parseLooseJson(rawText) as Record<string, unknown> | null;
      if (parsed && typeof parsed.headline === 'string' && Array.isArray(parsed.actionChecklist)) {
        const cleanHeadlineRaw = parsed.headline.trim().slice(0, 240);
        const cleanHeadline =
          cleanHeadlineRaw && !MISLEADING_SKIP_SWING_RE.test(cleanHeadlineRaw)
            ? cleanHeadlineRaw
            : baseline.headline;

        const cleanChecklist = parsed.actionChecklist
          .map((item) => String(item).trim().slice(0, 280))
          .filter((item) => Boolean(item) && !MISLEADING_SKIP_SWING_RE.test(item))
          .slice(0, 4);

        const rawHindi =
          typeof parsed.hindiTakeaway === 'string' ? parsed.hindiTakeaway.trim().slice(0, 340) : '';
        const cleanHindi =
          rawHindi && !MISLEADING_SKIP_SWING_RE.test(rawHindi)
            ? rawHindi
            : baseline.hindiTakeaway;

        // Authoritative numbers always copied from deterministic baseline
        const report: ExamPostMortemReport = {
          ...baseline,
          headline: cleanHeadline,
          actionChecklist: cleanChecklist.length > 0 ? cleanChecklist : baseline.actionChecklist,
          hindiTakeaway: cleanHindi,
          source: 'groq_ai',
        };
        setCachedAiValue(cacheKey, report, AI_POSTMORTEM_TTL_MS);
        return report;
      }
    } catch {
      // Fall back cleanly to deterministic diagnostic
    }
    return baseline;
  });
}

export interface AiDevAssistantPromptResult {
  content: string;
  model: string;
  provider: AiProviderPreset;
  latencyMs: number;
  approxTokens: number;
}

/**
 * Shared provider wrapper for Admin Dev Studio bounded assistant workflows.
 * Uses configured OpenAI-compatible provider (Groq/OpenAI/OpenRouter/Together/Custom)
 * without duplicating fetch/cooldown logic or logging any credentials.
 */
export async function aiRunDevAssistantPrompt(params: {
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
  temperature?: number;
  jsonMode?: boolean;
  env?: AiClientEnvLike;
}): Promise<AiDevAssistantPromptResult> {
  const effective = resolveEffectiveAiConfig(params.env);
  if (!canAttemptAiCall(params.env)) {
    throw new Error(getMissingGroqKeyMessage());
  }
  const startedAt = Date.now();
  const content = await callGroqChat({
    messages: [
      { role: 'system', content: params.systemPrompt },
      { role: 'user', content: params.userPrompt },
    ],
    maxTokens: params.maxTokens ?? 1600,
    temperature: params.temperature ?? 0.25,
    jsonMode: params.jsonMode ?? false,
    env: params.env,
  });
  const latencyMs = Math.max(1, Date.now() - startedAt);
  const approxTokens = Math.max(
    1,
    Math.ceil((params.systemPrompt.length + params.userPrompt.length + content.length) / 4)
  );
  return {
    content,
    model: lastUsedAiModel || effective.model,
    provider: effective.provider,
    latencyMs,
    approxTokens,
  };
}

export interface TopicSolvedExample {
  problem: string;
  solution: string;
}

export interface TopicQuickPracticeItem {
  question: string;
  answer: string;
}

export interface TopicQuickRevisionSummary {
  microTopicId: string;
  titleEn: string;
  titleHi: string;
  overview: string;
  importantFormulas: string[];
  shortTricks: string[];
  solvedExamples: TopicSolvedExample[];
  importantDatesAndEvents: string[];
  importantFacts: string[];
  frequentlyTestedConcepts: string[];
  oneLineRevisionPoints: string[];
  importantTerminology: string[];
  commonMistakes: string[];
  possibleSscQuestionAreas: string[];
  practiceQuestions: TopicQuickPracticeItem[];
  shortHindiRevision: string;
  shortEnglishRevision: string;
  source: 'ai_generated_unverified' | 'deterministic_study_framework';
  disclaimer: string;
  generatedAtMs: number;
}

export function buildDeterministicTopicRevision(params: {
  microTopicId: string;
  titleEn: string;
  titleHi: string;
  subjectTitleEn: string;
  subSectionTitleEn: string;
  descriptionEn?: string;
  descriptionHi?: string;
  subTopicId?: string;
  subTopicTitle?: string;
}): TopicQuickRevisionSummary {
  const focusTitleEn = params.subTopicTitle?.trim() || params.titleEn;
  const focusTitleHi = params.subTopicTitle?.trim()
    ? `${params.subTopicTitle.trim()} (${params.titleHi})`
    : params.titleHi;
  const isSubTopicFocus = Boolean(params.subTopicTitle?.trim());

  const subjLower = `${params.subjectTitleEn} ${params.subSectionTitleEn}`.toLowerCase();
  const isQuant = subjLower.includes('quant') || subjLower.includes('math') || subjLower.includes('stat');
  const isEnglish = subjLower.includes('english') || subjLower.includes('vocab') || subjLower.includes('grammar');
  const isReasoning = subjLower.includes('reason');

  const importantFormulas = isQuant
    ? [
        `List the core identities, standard fraction-to-percentage / ratio equivalents, and boundary constraints for ${focusTitleEn}.`,
        'Write down special-case shortcut relations (e.g. successive change, symmetry, or unit-digit invariance) beside each standard formula.',
      ]
    : isEnglish
      ? [
          `Master the primary grammar / usage / root-word rule governing ${focusTitleEn}.`,
          'Track the top 3 SSC-tested exceptions (fixed prepositions, irregular forms, or inversion triggers).',
        ]
      : isReasoning
        ? [
            `Check the primary pattern ladder for ${focusTitleEn}: difference/product order, opposite-pair ASCII sum (27 rule), or Venn/syllogism conversion.`,
            'Apply reverse-verification on the final step before clicking Save & Next.',
          ]
        : [
            `Map key constitutional Articles, Schedules, Amendments, Economic Laws/Curves, Scientific Units, or Historical Chronology linked directly to ${focusTitleEn}.`,
            'Pair each static fact or definition with its diagram, formula, year, or institutional authority.',
          ];

  const shortTricks = isQuant
    ? [
        'Use option elimination via unit digit, digital sum, or divisibility (3, 9, 11) before full long calculation.',
        'Test extreme/symmetrical variable substitutions where expressions hold identically.',
      ]
    : isEnglish
      ? [
          'Check subject-verb agreement and tense timeline anchor words first to eliminate 2 wrong options quickly.',
          'For idioms/one-word terms, identify positive vs negative root connotation.',
        ]
      : [
          'Eliminate chronologically or factually impossible options first to raise 2-choice accuracy.',
          'Group overlapping terms inside 1 comparison table to avoid swap confusion in Tier-II statements.',
        ];

  return {
    microTopicId: params.subTopicId || params.microTopicId,
    titleEn: focusTitleEn,
    titleHi: focusTitleHi,
    overview: isSubTopicFocus
      ? `Focused subtopic "${focusTitleEn}" inside chapter "${params.titleEn}" (${params.subjectTitleEn} > ${params.subSectionTitleEn}). Master its exact definitions, exam distinctions, and high-yield SSC CGL question angles before taking a subtopic or full-chapter test.`
      : params.descriptionEn ||
        `${params.titleEn} (${params.titleHi}) sits under ${params.subjectTitleEn} > ${params.subSectionTitleEn}. Use this structured revision sheet to review concept rules, SSC CGL traps, and bilingual key points before taking an exact micro-topic test.`,
    importantFormulas,
    shortTricks,
    solvedExamples: [
      {
        problem: `Representative SSC CGL Check (${focusTitleEn}): Identify the core rule or relationship tested inside ${params.titleEn} and verify units/sign/concept constraints.`,
        solution: `Step 1: State the exact definition/rule of ${focusTitleEn}. Step 2: Check boundary conditions or common distractors. Step 3: Cross-check the result against admin-verified notes or exact-topic MCQs.`,
      },
    ],
    importantDatesAndEvents: [
      `Review chronological milestones and official notification-relevant benchmarks for ${focusTitleEn} from standard NCERT/admin notes.`,
      'Highlight cause-and-effect timelines rather than memorizing isolated dates.',
    ],
    importantFacts: [
      `Focus on foundational definitions, classifications, and exam facts directly tied to ${focusTitleEn}.`,
      'Cross-verify constitutional articles, historical figures, formulas, or scientific units against admin-verified chapter notes.',
    ],
    frequentlyTestedConcepts: [
      `Direct factual recall and statement-elimination MCQs from ${focusTitleEn}.`,
      `Pair-matching questions distinguishing ${focusTitleEn} from adjacent subtopics inside ${params.titleEn}.`,
    ],
    oneLineRevisionPoints: [
      isSubTopicFocus
        ? `Subtopic Scope: ${params.subjectTitleEn} > ${params.subSectionTitleEn} > ${params.titleEn} > ${focusTitleEn}.`
        : `Topic Scope: ${params.subjectTitleEn} > ${params.subSectionTitleEn} > ${params.titleEn}.`,
      'After revising your notes, check "Mark as Read / Padh Liya" and attempt a Subtopic or Full Chapter Test to earn Mastery (>=80% accuracy).',
    ],
    importantTerminology: [
      `${focusTitleEn} (${params.titleHi})`,
      `${params.titleEn} core terms & standard SSC nomenclature`,
    ],
    commonMistakes: [
      'Confusing closely related terms or formulas from neighboring subtopics under exam time pressure.',
      'Skipping negative-marking sanity checks (+2/-0.5 in Tier-I, +3/-1 in Tier-II) on borderline guesses.',
    ],
    possibleSscQuestionAreas: [
      'Tier-I 1-liner conceptual & factual MCQs (+2 / -0.5)',
      'Tier-II analytical statement-based & match-the-following MCQs (+3 / -1)',
    ],
    practiceQuestions: [
      {
        question: `Self-Check 1: Can you recall the 2 highest-yield rules/facts of ${focusTitleEn} without looking at notes?`,
        answer: 'Write them down from memory first, then verify using the Key Facts & Formulas section and launch an Exact Topic Test.',
      },
    ],
    shortHindiRevision: isSubTopicFocus
      ? `${params.titleHi} के अंतर्गत उप-विषय "${focusTitleEn}" के मुख्य सिद्धांतों, महत्वपूर्ण तथ्यों और संभावित SSC CGL प्रश्नों का संक्षिप्त अभ्यास करें।`
      : params.descriptionHi ||
        `${params.titleHi} (${params.titleEn}) के मुख्य सिद्धांतों, महत्वपूर्ण तथ्यों और संभावित SSC CGL प्रश्नों का संक्षिप्त अभ्यास करें। प्रमाणित नोट्स अपलोड न होने पर यह संरचित पुनरीक्षण ढाँचा उपयोग करें।`,
    shortEnglishRevision: `Revise core definitions, high-yield distinctions, and verified facts for ${focusTitleEn} (${params.titleEn}), then validate recall via an exact topic test.`,
    source: 'deterministic_study_framework',
    disclaimer:
      'Structured study framework (.env AI service currently offline). It does not invent unverified historical or constitutional facts; upload Admin-Verified Notes for chapter-specific content.',
    generatedAtMs: Date.now(),
  };
}

export async function aiGenerateTopicQuickRevision(params: {
  microTopicId: string;
  titleEn: string;
  titleHi: string;
  subjectTitleEn: string;
  subSectionTitleEn: string;
  descriptionEn?: string;
  descriptionHi?: string;
  subTopicId?: string;
  subTopicTitle?: string;
  env?: AiClientEnvLike;
}): Promise<TopicQuickRevisionSummary> {
  const focusKey = params.subTopicId || params.subTopicTitle?.trim() || 'full_chapter';
  const cacheKey = hashCacheKey(`topic_rev_v3|${params.microTopicId}|${focusKey}|${params.titleEn}`);
  const cached = getCachedAiValue<TopicQuickRevisionSummary>(cacheKey);
  if (cached) return cached;

  const fallback = buildDeterministicTopicRevision(params);
  if (!canAttemptAiCall(params.env)) {
    return fallback;
  }

  return runDeduplicated(cacheKey, async () => {
    try {
      const cleanSubTopic = params.subTopicTitle?.trim();
      const microCtx = buildSscSyllabusPromptContext({
        microTopicId: params.microTopicId,
        topic: cleanSubTopic || params.titleEn,
        subTopicTitle: cleanSubTopic,
      });
      const scopeLine = cleanSubTopic
        ? `Return STRICT JSON ONLY for the EXACT SUBTOPIC "${cleanSubTopic}" inside chapter "${params.titleEn}" (Hindi: "${params.titleHi}") under "${params.subjectTitleEn} > ${params.subSectionTitleEn}". Focus deeply and exclusively on "${cleanSubTopic}" (definitions, formulas/curves/laws, distinctions, solved example, and SSC traps).`
        : `Return STRICT JSON ONLY for the complete chapter "${params.titleEn}" (Hindi: "${params.titleHi}") under "${params.subjectTitleEn} > ${params.subSectionTitleEn}". Cover ALL sub-topics listed in Official Sub-Topics & Exact Scope.`;
      const prompt = `You are an SSC CGL 2026 specialist tutor. ${scopeLine}
Clearly note in overview whether this topic appears in Tier-I, Tier-II Paper-I, Tier-II Computer Qualifying, Optional Paper-II (JSO), or Optional Paper-III (AAO).
Do NOT invent obscure dates or fabricated constitutional articles; stick strictly to well-established standard textbook facts.
JSON keys required:
{
  "overview": "2-3 sentence focused overview & exact SSC CGL 2026 Tier-I/II relevance",
  "importantFormulas": ["3-5 core formulas, grammar rules, economic laws, or constitutional/science rules"],
  "shortTricks": ["2-4 fast SSC exam tricks or option-elimination tips"],
  "solvedExamples": [{"problem": "1 realistic solved SSC problem", "solution": "clear step-by-step solution"}],
  "importantDatesAndEvents": ["3-5 concise bullets"],
  "importantFacts": ["4-6 high-yield SSC CGL facts"],
  "frequentlyTestedConcepts": ["3-4 tested concepts"],
  "oneLineRevisionPoints": ["4-6 crisp one-liners"],
  "importantTerminology": ["3-5 key terms with short meanings"],
  "commonMistakes": ["2-3 traps aspirants frequently fall into"],
  "possibleSscQuestionAreas": ["3-4 exam question patterns"],
  "practiceQuestions": [{"question": "short recall check question", "answer": "concise verified answer"}],
  "shortHindiRevision": "3-4 sentence concise Hindi revision summary",
  "shortEnglishRevision": "3-4 sentence concise English revision summary"
}`;
      const raw = await callGroqChat({
        messages: [
          { role: 'system', content: microCtx },
          { role: 'user', content: prompt },
        ],
        jsonMode: true,
        maxTokens: 1700,
        temperature: 0.25,
        env: params.env,
      });
      const parsed = parseLooseJson(raw) as Record<string, unknown> | null;
      if (parsed && typeof parsed.overview === 'string' && parsed.overview.trim().length > 12) {
        const toList = (v: unknown, def: string[]) =>
          Array.isArray(v)
            ? v
                .map((x) => String(x || '').trim())
                .filter(Boolean)
                .slice(0, 8)
            : def;

        const solvedExamples = Array.isArray(parsed.solvedExamples)
          ? parsed.solvedExamples
              .map((ex) => {
                const rec = ex as Record<string, unknown>;
                const problem = typeof rec?.problem === 'string' ? rec.problem.trim() : '';
                const solution = typeof rec?.solution === 'string' ? rec.solution.trim() : '';
                return problem && solution ? { problem, solution } : null;
              })
              .filter((x): x is TopicSolvedExample => Boolean(x))
              .slice(0, 4)
          : fallback.solvedExamples;

        const practiceQuestions = Array.isArray(parsed.practiceQuestions)
          ? parsed.practiceQuestions
              .map((pq) => {
                const rec = pq as Record<string, unknown>;
                const question = typeof rec?.question === 'string' ? rec.question.trim() : '';
                const answer = typeof rec?.answer === 'string' ? rec.answer.trim() : '';
                return question && answer ? { question, answer } : null;
              })
              .filter((x): x is TopicQuickPracticeItem => Boolean(x))
              .slice(0, 4)
          : fallback.practiceQuestions;

        const summary: TopicQuickRevisionSummary = {
          microTopicId: params.subTopicId || params.microTopicId,
          titleEn: cleanSubTopic || params.titleEn,
          titleHi: cleanSubTopic ? `${cleanSubTopic} (${params.titleHi})` : params.titleHi,
          overview: parsed.overview.trim(),
          importantFormulas: toList(parsed.importantFormulas, fallback.importantFormulas),
          shortTricks: toList(parsed.shortTricks, fallback.shortTricks),
          solvedExamples: solvedExamples.length > 0 ? solvedExamples : fallback.solvedExamples,
          importantDatesAndEvents: toList(parsed.importantDatesAndEvents, fallback.importantDatesAndEvents),
          importantFacts: toList(parsed.importantFacts, fallback.importantFacts),
          frequentlyTestedConcepts: toList(parsed.frequentlyTestedConcepts, fallback.frequentlyTestedConcepts),
          oneLineRevisionPoints: toList(parsed.oneLineRevisionPoints, fallback.oneLineRevisionPoints),
          importantTerminology: toList(parsed.importantTerminology, fallback.importantTerminology),
          commonMistakes: toList(parsed.commonMistakes, fallback.commonMistakes),
          possibleSscQuestionAreas: toList(parsed.possibleSscQuestionAreas, fallback.possibleSscQuestionAreas),
          practiceQuestions: practiceQuestions.length > 0 ? practiceQuestions : fallback.practiceQuestions,
          shortHindiRevision:
            typeof parsed.shortHindiRevision === 'string' && parsed.shortHindiRevision.trim()
              ? parsed.shortHindiRevision.trim()
              : fallback.shortHindiRevision,
          shortEnglishRevision:
            typeof parsed.shortEnglishRevision === 'string' && parsed.shortEnglishRevision.trim()
              ? parsed.shortEnglishRevision.trim()
              : fallback.shortEnglishRevision,
          source: 'ai_generated_unverified',
          disclaimer:
            'AI-Generated Quick Revision Summary (Unverified). Verify key dates, articles, and figures against official NCERT or Admin-Verified notes.',
          generatedAtMs: Date.now(),
        };
        setCachedAiValue(cacheKey, summary, AI_EXPLAIN_TTL_MS);
        return summary;
      }
    } catch {
      // Fall back cleanly to deterministic revision guide
    }
    return fallback;
  });
}

export async function aiGenerateExactMicroTopicQuestions(params: {
  examSubjectKey: SubjectKey;
  subjectId: string;
  subSectionId: string;
  microTopicId: string;
  titleEn: string;
  titleHi: string;
  subTopicId?: string;
  subTopicTitle?: string;
  count: number;
  existingStems?: string[];
  env?: AiClientEnvLike;
}): Promise<{ ok: boolean; questions: QuestionInput[]; error?: string }> {
  if (!canAttemptAiCall(params.env)) {
    return {
      ok: false,
      questions: [],
      error: 'No AI API key configured. You can still launch a shorter exact-topic test with available bank questions or add questions in Admin.',
    };
  }
  const safeCount = Math.max(1, Math.min(10, Math.floor(params.count)));
  const cleanSubTopic = params.subTopicTitle?.trim();
  try {
    const microCtx = buildSscSyllabusPromptContext({
      subject: params.examSubjectKey,
      topic: cleanSubTopic || params.titleEn,
      microTopicId: params.microTopicId,
      subTopicTitle: cleanSubTopic,
    });
    const focusInstruction = cleanSubTopic
      ? `Generate ${safeCount} SSC CGL 2026 level bilingual (English + Hindi) 4-option MCQs strictly about ONLY the subtopic "${cleanSubTopic}" inside chapter "${params.titleEn}" (${params.titleHi}). Every single question must test ONLY "${cleanSubTopic}". Do NOT drift into other subtopics, sibling chapters, or out-of-syllabus topics.`
      : `Generate ${safeCount} SSC CGL 2026 level bilingual (English + Hindi) 4-option MCQs strictly about ONLY the micro-topic "${params.titleEn}" (${params.titleHi}). Stay strictly inside its Official Sub-Topics & Exact Scope. Do NOT include questions from sibling topics, out-of-syllabus JEE topics, or broader parent subjects.`;
    const prompt = `${focusInstruction}
Return STRICT JSON ONLY:
{
  "questions": [
    {
      "questionEn": "Clear unambiguous English question",
      "questionHi": "Clear Hindi translation",
      "optionsEn": ["Opt A", "Opt B", "Opt C", "Opt D"],
      "optionsHi": ["विकल्प A", "विकल्प B", "विकल्प C", "विकल्प D"],
      "correctIndex": 0,
      "difficulty": "medium",
      "explanationEn": "Concise explanation",
      "explanationHi": "संक्षिप्त व्याख्या"
    }
  ]
}`;
    const raw = await callGroqChat({
      messages: [
        { role: 'system', content: microCtx },
        { role: 'user', content: prompt },
      ],
      jsonMode: true,
      maxTokens: 2200,
      temperature: 0.3,
      env: params.env,
    });
    const parsed = parseLooseJson(raw) as { questions?: unknown[] } | null;
    const rawList = Array.isArray(parsed?.questions) ? parsed.questions : [];
    const seen = new Set(
      (params.existingStems || []).map((s) => s.trim().toLowerCase().replace(/\s+/g, ' '))
    );
    const validated: QuestionInput[] = [];

    for (const item of rawList) {
      if (!item || typeof item !== 'object') continue;
      const r = item as Record<string, unknown>;
      const qEn = String(r.questionEn || '').trim();
      const optsEn = Array.isArray(r.optionsEn)
        ? r.optionsEn.map((o) => String(o || '').trim()).filter(Boolean)
        : [];
      const corr = Number(r.correctIndex);
      if (qEn.length < 10 || optsEn.length !== 4 || ![0, 1, 2, 3].includes(corr)) continue;
      const normStem = qEn.toLowerCase().replace(/\s+/g, ' ');
      if (seen.has(normStem)) continue;
      seen.add(normStem);

      const optsHiRaw = Array.isArray(r.optionsHi)
        ? r.optionsHi.map((o) => String(o || '').trim())
        : [];
      const optsHi: [string, string, string, string] | undefined =
        optsHiRaw.length === 4 && optsHiRaw.every(Boolean)
          ? [optsHiRaw[0], optsHiRaw[1], optsHiRaw[2], optsHiRaw[3]]
          : undefined;

      validated.push({
        subject: params.examSubjectKey,
        topic: cleanSubTopic ? `${params.titleEn} — ${cleanSubTopic}` : params.titleEn,
        subjectId: params.subjectId,
        subSectionId: params.subSectionId,
        microTopicId: params.microTopicId,
        ...(params.subTopicId ? { subTopicId: params.subTopicId } : {}),
        ...(cleanSubTopic ? { subTopicTitle: cleanSubTopic } : {}),
        difficulty: r.difficulty === 'easy' || r.difficulty === 'hard' ? r.difficulty : 'medium',
        language: optsHi ? 'bilingual' : 'en',
        source: 'AI Practice Generator (Unverified)',
        sourceReference: `ai_practice:${params.subTopicId || params.microTopicId}`,
        verificationStatus: 'ai_generated_unverified',
        schemaVersion: 2,
        questionEn: qEn,
        questionHi: typeof r.questionHi === 'string' && r.questionHi.trim() ? r.questionHi.trim() : undefined,
        optionsEn: [optsEn[0], optsEn[1], optsEn[2], optsEn[3]],
        optionsHi: optsHi,
        correctIndex: corr as 0 | 1 | 2 | 3,
        explanationEn: typeof r.explanationEn === 'string' ? r.explanationEn.trim() : undefined,
        explanationHi: typeof r.explanationHi === 'string' ? r.explanationHi.trim() : undefined,
      });
    }

    const { accepted: strictValidated } = validateQuestionBatch(
      validated,
      params.existingStems || []
    );

    return {
      ok: strictValidated.length > 0,
      questions: strictValidated,
      error: strictValidated.length === 0 ? 'AI returned no valid unambiguous 4-option MCQs.' : undefined,
    };
  } catch (err) {
    return {
      ok: false,
      questions: [],
      error: err instanceof Error ? err.message : 'AI micro-topic generation failed.',
    };
  }
}

export async function aiGenerateCustomTopicQuestions(params: {
  tier: 'tier1' | 'tier2';
  subject: SubjectKey;
  topic: string;
  subTopicTitle?: string;
  count: number;
  existingStems?: string[];
  env?: AiClientEnvLike;
}): Promise<{ ok: boolean; questions: QuestionInput[]; error?: string }> {
  if (!canAttemptAiCall(params.env)) {
    return { ok: false, questions: [], error: 'AI service unavailable.' };
  }
  const safeCount = Math.max(1, Math.min(20, Math.floor(params.count)));
  const cleanTopic = (params.subTopicTitle || params.topic || 'General').trim();
  const tierLabel = params.tier === 'tier2' ? 'SSC CGL Tier-II' : 'SSC CGL Tier-I';
  try {
    const syllabusCtx = buildSscSyllabusPromptContext({
      subject: params.subject,
      topic: cleanTopic,
      tier: params.tier,
      subTopicTitle: params.subTopicTitle,
    });
    const prompt = [
      `Generate ${safeCount} authentic, exam-accurate bilingual (English + Hindi) 4-option MCQs strictly calibrated for ${tierLabel}.`,
      `Subject: ${params.subject} | Topic: ${params.topic}${params.subTopicTitle ? ` | Subtopic: ${params.subTopicTitle}` : ''}`,
      params.tier === 'tier1'
        ? 'Strictly keep within Tier-I pattern (10th-level Quant & Reasoning, crisp Prelims English/GA). Do NOT include Tier-II JSO Statistics or AAO Finance/Computer Module questions.'
        : 'Calibrate to Tier-II Paper-I analytical depth (+3/-1 standard) or specified Tier-II module scope.',
      'Provide thorough, clear step-by-step explanationEn and explanationHi so beginners can understand easily.',
      'Respond STRICT JSON ONLY: {"questions":[{"questionEn":"...","questionHi":"...","optionsEn":["A","B","C","D"],"optionsHi":["क","ख","ग","घ"],"correctIndex":0,"difficulty":"medium","explanationEn":"...","explanationHi":"...","shortTrick":"..."}]}',
    ].join('\n');

    const raw = await callGroqChat({
      messages: [
        { role: 'system', content: syllabusCtx },
        { role: 'user', content: prompt },
      ],
      jsonMode: true,
      maxTokens: 6000,
      temperature: 0.3,
      featureTag: 'hybrid_question_shortfall',
      env: params.env,
    });
    const parsed = coerceJsonArray(raw, ['questions']) as Array<Record<string, unknown>>;
    const seen = new Set(
      (params.existingStems || []).map((s) => s.trim().toLowerCase().replace(/\s+/g, ' '))
    );
    const candidates: QuestionInput[] = [];
    for (const item of parsed) {
      if (!item || typeof item.questionEn !== 'string' || !Array.isArray(item.optionsEn) || item.optionsEn.length !== 4) {
        continue;
      }
      const qEn = item.questionEn.trim().slice(0, 2000);
      const norm = qEn.toLowerCase().replace(/\s+/g, ' ');
      if (qEn.length < 10 || seen.has(norm)) continue;
      seen.add(norm);
      const optsEn = item.optionsEn.map((o) => String(o ?? '').trim().slice(0, 500));
      if (optsEn.some((o) => !o) || new Set(optsEn.map((o) => o.toLowerCase())).size !== 4) continue;
      const idx = Number(item.correctIndex);
      if (!Number.isInteger(idx) || idx < 0 || idx > 3) continue;
      const optsHiRaw = Array.isArray(item.optionsHi) ? item.optionsHi.map((o) => String(o ?? '').trim().slice(0, 500)) : [];
      const optsHi = optsHiRaw.length === 4 && optsHiRaw.every(Boolean) ? (optsHiRaw as [string, string, string, string]) : undefined;
      candidates.push({
        subject: params.subject,
        topic: cleanTopic.slice(0, 80),
        ...(params.subTopicTitle ? { subTopicTitle: params.subTopicTitle.slice(0, 120) } : {}),
        examTier: params.tier,
        difficulty: item.difficulty === 'easy' || item.difficulty === 'hard' ? item.difficulty : 'medium',
        language: optsHi ? 'bilingual' : 'en',
        source: 'AI Practice Generator',
        verificationStatus: 'ai_generated_unverified',
        schemaVersion: 2,
        questionEn: qEn,
        ...(typeof item.questionHi === 'string' && item.questionHi.trim() ? { questionHi: item.questionHi.trim().slice(0, 2000) } : {}),
        optionsEn: optsEn as [string, string, string, string],
        ...(optsHi ? { optionsHi: optsHi } : {}),
        correctIndex: idx as 0 | 1 | 2 | 3,
        ...(typeof item.explanationEn === 'string' && item.explanationEn.trim() ? { explanationEn: item.explanationEn.trim().slice(0, 3000) } : {}),
        ...(typeof item.explanationHi === 'string' && item.explanationHi.trim() ? { explanationHi: item.explanationHi.trim().slice(0, 3000) } : {}),
        ...(typeof item.shortTrick === 'string' && item.shortTrick.trim() ? { shortTrick: item.shortTrick.trim().slice(0, 1500) } : {}),
      });
    }
    const { accepted } = validateQuestionBatch(candidates, params.existingStems || []);
    return { ok: accepted.length > 0, questions: accepted };
  } catch (err) {
    return {
      ok: false,
      questions: [],
      error: err instanceof Error ? err.message : 'AI generation failed.',
    };
  }
}



