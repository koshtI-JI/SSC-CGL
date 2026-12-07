/**
 * Standalone Zero-Leak Cloudflare Worker AI Proxy for Path to CGL
 *
 * Deploy free on Cloudflare Workers (100,000 requests/day free tier):
 *   1. cd cloudflare-worker
 *   2. npx wrangler login
 *   3. npx wrangler secret put AI_API_KEYS
 *      (paste comma-separated keys across any provider: sk-or-v1-...,gsk_...,AIza...,sk-ant-...,xai-...,csk-...,sk-proj-...)
 *   4. Optional: npx wrangler secret put AI_CUSTOM_ENDPOINTS
 *      (format: custom|https://api.deepseek.com/v1/chat/completions|deepseek-chat|sk-...)
 *   5. npx wrangler deploy
 *   6. Set VITE_AI_PROXY_URL=https://path-to-cgl-ai.<your-subdomain>.workers.dev/api/ai in GitHub Actions / .env
 */

import {
  parseKeyPoolFromEnv,
  UniversalAiKeyPool,
  type ServerKeyPoolEnv,
  type UniversalChatMessage,
} from '../src/lib/universalKeyPool';

export interface WorkerEnv extends ServerKeyPoolEnv {
  ALLOWED_ORIGIN?: string;
}

let cachedPoolSignature = '';
let cachedPool: UniversalAiKeyPool | null = null;

function getOrCreatePool(env: WorkerEnv): UniversalAiKeyPool {
  const sig = [
    env.AI_API_KEYS || '',
    env.AI_CUSTOM_ENDPOINTS || '',
    env.AI_OPENROUTER_MODEL || '',
    env.AI_GROQ_MODEL || '',
    env.AI_GEMINI_MODEL || '',
    env.AI_OPENAI_MODEL || '',
    env.AI_ANTHROPIC_MODEL || '',
    env.AI_XAI_MODEL || '',
    env.AI_CEREBRAS_MODEL || '',
    env.AI_API_KEY || '',
    env.AI_API_URL || '',
    env.AI_MODEL || '',
  ].join('||');

  if (!cachedPool || cachedPoolSignature !== sig) {
    cachedPoolSignature = sig;
    cachedPool = new UniversalAiKeyPool(parseKeyPoolFromEnv(env));
  }
  return cachedPool;
}

function parseAllowedOrigins(raw: string | undefined): string[] {
  const list = (raw || 'https://koshti-ji.github.io')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  return list.length > 0 ? list : ['https://koshti-ji.github.io'];
}

function resolveCorsOrigin(requestOrigin: string | null, allowedOrigins: string[]): string | null {
  if (!requestOrigin) return allowedOrigins[0] || null;
  const clean = requestOrigin.trim().replace(/\/+$/, '');
  if (allowedOrigins.includes(clean)) return clean;
  return null;
}

function jsonResponse(
  payload: unknown,
  status: number,
  corsOrigin: string | null
): Response {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    Vary: 'Origin',
  };
  if (corsOrigin) {
    headers['Access-Control-Allow-Origin'] = corsOrigin;
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
    headers['Access-Control-Max-Age'] = '86400';
  }
  return new Response(JSON.stringify(payload), { status, headers });
}

export async function handleWorkerRequest(
  request: Request,
  env: WorkerEnv,
  fetchImpl: typeof fetch = globalThis.fetch
): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const requestOrigin = request.headers.get('Origin');
  const allowedOrigins = parseAllowedOrigins(env.ALLOWED_ORIGIN);
  const corsOrigin = resolveCorsOrigin(requestOrigin, allowedOrigins);

  if (requestOrigin && !corsOrigin) {
    return jsonResponse(
      { ok: false, error: 'Origin blocked by AI proxy CORS policy.' },
      403,
      null
    );
  }

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        ...(corsOrigin ? { 'Access-Control-Allow-Origin': corsOrigin } : {}),
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Max-Age': '86400',
        Vary: 'Origin',
      },
    });
  }

  const pool = getOrCreatePool(env);

  if (request.method === 'GET' && (path === '/api/health' || path === '/health' || path === '/')) {
    const status = pool.getPoolStatus();
    return jsonResponse(
      {
        ok: true,
        configured: status.totalKeys > 0,
        serverAiConfigured: status.totalKeys > 0,
        poolSize: status.totalKeys,
        healthyKeys: status.healthyKeys,
        providers: status.providers,
      },
      200,
      corsOrigin
    );
  }

  if (request.method === 'GET' && (path === '/api/ai/status' || path === '/status')) {
    const status = pool.getPoolStatus();
    return jsonResponse(
      {
        ok: true,
        configured: status.totalKeys > 0,
        model: status.defaultModel || 'unconfigured',
        providers: status.providers,
        pool: status,
      },
      200,
      corsOrigin
    );
  }

  if (request.method === 'POST' && (path === '/api/ai/test-all' || path === '/test-all')) {
    const results = await pool.testAllKeys(fetchImpl);
    return jsonResponse(
      {
        ok: true,
        results,
        pool: pool.getPoolStatus(),
      },
      200,
      corsOrigin
    );
  }

  if (
    request.method === 'POST' &&
    (path === '/api/ai' || path === '/api/ai/chat' || path === '/chat')
  ) {
    let body: {
      messages?: unknown;
      temperature?: unknown;
      max_tokens?: unknown;
      jsonMode?: unknown;
    };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return jsonResponse({ ok: false, error: 'Invalid JSON request body.' }, 400, corsOrigin);
    }

    const rawMessages = Array.isArray(body?.messages) ? body.messages : null;
    if (!rawMessages || rawMessages.length === 0 || rawMessages.length > 20) {
      return jsonResponse(
        { ok: false, error: 'Valid messages array (1–20 entries) is required.' },
        400,
        corsOrigin
      );
    }

    const hasMisplacedSystem = rawMessages.some(
      (m: unknown, idx: number) =>
        idx > 0 &&
        Boolean(m) &&
        typeof m === 'object' &&
        (m as { role?: string }).role === 'system'
    );
    if (hasMisplacedSystem) {
      return jsonResponse(
        { ok: false, error: 'System prompt is restricted to the initial message slot.' },
        400,
        corsOrigin
      );
    }

    const messages: UniversalChatMessage[] = rawMessages
      .filter(
        (m: unknown, idx: number): m is UniversalChatMessage =>
          Boolean(m) &&
          typeof m === 'object' &&
          ((idx === 0 && (m as { role?: string }).role === 'system') ||
            (m as { role?: string }).role === 'user' ||
            (m as { role?: string }).role === 'assistant') &&
          typeof (m as { content?: unknown }).content === 'string'
      )
      .map((m) => ({
        role: m.role,
        content: m.content.slice(0, 48_000),
      }));

    if (messages.length === 0) {
      return jsonResponse(
        { ok: false, error: 'Messages must contain valid role and content strings.' },
        400,
        corsOrigin
      );
    }

    const temperature =
      typeof body.temperature === 'number'
        ? Math.max(0, Math.min(1, body.temperature))
        : 0.25;
    const maxTokens =
      typeof body.max_tokens === 'number'
        ? Math.max(64, Math.min(8192, Math.round(body.max_tokens)))
        : 1200;
    const jsonMode = body.jsonMode === true;

    const result = await pool.executeChatCompletion(
      {
        messages,
        temperature,
        maxTokens,
        jsonMode,
        timeoutMs: 45_000,
      },
      fetchImpl
    );

    if (result.ok) {
      return jsonResponse(
        {
          ok: true,
          content: result.content,
          model: result.model,
          provider: result.provider,
          providerLabel: result.providerLabel,
          keyIndex: result.keyIndex,
          maskedKey: result.maskedKey,
          usage: result.usage,
          attemptsCount: result.attemptsCount,
          poolSummary: result.poolSummary,
        },
        200,
        corsOrigin
      );
    }

    return jsonResponse(
      {
        ok: false,
        error: result.error,
        attemptsCount: result.attemptsCount,
        poolSummary: result.poolSummary,
      },
      result.statusCode,
      corsOrigin
    );
  }

  return jsonResponse({ ok: false, error: 'Not found.' }, 404, corsOrigin);
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    return handleWorkerRequest(request, env);
  },
};
