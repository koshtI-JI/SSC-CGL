import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import { WebSocketServer } from 'ws';
import { GithubGatewayStore, type SignedSessionPayload } from './server/githubGatewayStore';
import { GroupRoomHub } from './server/groupRoomHub';
import type { RepositoryActor } from './src/storage/repositorySchemas';
import { validateGuestDisplayName } from './src/utils/guestSession';

// Load local .env automatically when running standalone via tsx/node
const envFilePath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envFilePath) && typeof process.loadEnvFile === 'function') {
  try {
    process.loadEnvFile(envFilePath);
  } catch {
    // Ignore malformed or unreadable .env in restricted/test environments
  }
}

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

export function createPathToCglServer(options?: {
  store?: GithubGatewayStore;
  adminGatewaySecret?: string;
  enforceProductionAuth?: boolean;
}) {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '6mb' }));
  const allowedCorsOrigins = new Set(
    (process.env.CORS_ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  );
  const isAllowedOrigin = (
    originHeader: string | undefined,
    hostHeader: string | undefined,
    forwardedHostHeader?: string | string[],
    secFetchSiteHeader?: string | string[]
  ): boolean => {
    if (!originHeader) return true;
    try {
      const originUrl = new URL(originHeader);
      const originHost = originUrl.host.toLowerCase();
      const candidateHosts: string[] = [];
      if (hostHeader) {
        candidateHosts.push(hostHeader.trim().toLowerCase());
      }
      const rawForwarded = Array.isArray(forwardedHostHeader)
        ? forwardedHostHeader.join(',')
        : forwardedHostHeader || '';
      for (const part of rawForwarded.split(',')) {
        const clean = part.trim().toLowerCase();
        if (clean) candidateHosts.push(clean);
      }
      if (candidateHosts.includes(originHost)) return true;
      if (
        typeof secFetchSiteHeader === 'string' &&
        secFetchSiteHeader.trim().toLowerCase() === 'same-origin'
      ) {
        return true;
      }
      if (allowedCorsOrigins.has(originUrl.origin)) return true;
      if (!IS_PROD && (originUrl.hostname === 'localhost' || originUrl.hostname === '127.0.0.1')) {
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.path.startsWith('/api/')) {
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader('Content-Security-Policy', "frame-ancestors 'none'; object-src 'none'; base-uri 'self'");
    } else {
      const extraAncestors = (process.env.FRAME_ANCESTORS_ALLOWED || '')
        .split(/\s+/)
        .map((s) => s.trim())
        .filter((s) => /^https:\/\/[a-zA-Z0-9.*:-]+$/.test(s))
        .join(' ');
      const frameAncestors = [
        "'self'",
        'https://aistudio.google.com',
        'https://*.google.com',
        'https://*.usercontent.goog',
        'https://*.gstatic.com',
        extraAncestors,
      ]
        .filter(Boolean)
        .join(' ');
      res.setHeader(
        'Content-Security-Policy',
        `frame-ancestors ${frameAncestors}; object-src 'none'; base-uri 'self'`
      );
    }
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');

    const origin = req.headers.origin;
    if (origin) {
      if (
        !isAllowedOrigin(
          origin,
          req.headers.host,
          req.headers['x-forwarded-host'],
          req.headers['sec-fetch-site']
        )
      ) {
        if (req.path.startsWith('/api/')) {
          res.status(403).json({ error: 'Cross-origin request blocked by gateway CORS policy.' });
          return;
        }
      } else {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Idempotency-Key');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
      }
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  const store = options?.store ?? new GithubGatewayStore();
  const groupHub = new GroupRoomHub(store);
  const configuredAdminSecret = (
    options?.adminGatewaySecret ??
    process.env.ADMIN_GATEWAY_SECRET ??
    ''
  ).trim();
  const enforceStrictProdAuth = options?.enforceProductionAuth ?? IS_PROD;

  function extractBearerToken(req: Request): string | null {
    const auth = req.headers.authorization || '';
    if (auth.startsWith('Bearer ')) {
      return auth.slice(7).trim();
    }
    return null;
  }

  function requireAuth(req: Request, res: Response): SignedSessionPayload | null {
    const token = extractBearerToken(req);
    const verified = store.verifySessionToken(token);
    if (!verified) {
      res.status(401).json({ error: 'Authentication required: missing, expired, or revoked gateway session token.' });
      return null;
    }
    return verified;
  }

  function resolveServerAiConfig(): {
    apiKey: string;
    apiUrl: string;
    modelCandidates: string[];
    defaultModel: string;
  } {
    const rawCandidates = [
      process.env.AI_API_KEY,
      process.env.GROQ_API_KEY,
      process.env.GEMINI_API_KEY,
      process.env.GOOGLE_API_KEY,
      process.env.VITE_AI_API_KEY,
      process.env.VITE_GROQ_API_KEY,
      process.env.VITE_GEMINI_API_KEY,
    ];
    let apiKey = '';
    for (const raw of rawCandidates) {
      const clean = (raw || '').trim();
      if (clean && clean !== 'MY_GROQ_API_KEY') {
        apiKey = clean;
        break;
      }
    }

    const explicitUrl = (process.env.AI_API_URL || '').trim();
    const explicitModel = (process.env.AI_MODEL || '').trim();

    let inferredUrl = 'https://api.groq.com/openai/v1/chat/completions';
    let inferredModel = 'llama-3.3-70b-versatile';
    let fallbackList = [
      'openai/gpt-oss-120b',
      'llama-3.3-70b-versatile',
      'llama-3.1-8b-instant',
    ];

    if (/^(?:AIza[0-9A-Za-z_-]{10,}|AQ\.[0-9A-Za-z._-]{10,})/.test(apiKey)) {
      inferredUrl = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';
      inferredModel = 'gemini-3.5-flash-lite';
      fallbackList = [
        'gemini-3.5-flash-lite',
        'gemini-flash-latest',
        'gemini-flash-lite-latest',
        'gemini-3-flash-preview',
        'gemini-3.1-flash-lite',
        'gemini-2.5-flash-lite',
      ];
    } else if (/^sk-or-(?:v1-)?[0-9A-Za-z_-]{10,}/.test(apiKey)) {
      inferredUrl = 'https://openrouter.ai/api/v1/chat/completions';
      inferredModel = 'openai/gpt-4o-mini';
      fallbackList = ['openai/gpt-4o-mini'];
    } else if (/^sk-(?:proj-)?[0-9A-Za-z_-]{10,}/.test(apiKey) && !apiKey.startsWith('sk-ant-')) {
      inferredUrl = 'https://api.openai.com/v1/chat/completions';
      inferredModel = 'gpt-4o-mini';
      fallbackList = ['gpt-4o-mini'];
    }

    const apiUrl = explicitUrl || inferredUrl;
    const defaultModel = explicitModel || inferredModel;
    const isKnownMultiModel =
      apiUrl.includes('api.groq.com') || apiUrl.includes('generativelanguage.googleapis.com');
    const modelCandidates = isKnownMultiModel
      ? Array.from(new Set([defaultModel, ...fallbackList]))
      : [defaultModel];

    return { apiKey, apiUrl, modelCandidates, defaultModel };
  }

  // ---- Health ----
  app.get('/api/health', (_req, res) => {
    const aiCfg = resolveServerAiConfig();
    res.json({
      ok: true,
      version: '2.6.0',
      storageBackend: store.getStorageBackendKind(),
      realtimeTransport: 'websocket',
      serverAiConfigured: Boolean(aiCfg.apiKey),
      serverNowMs: Date.now(),
    });
  });

  // ---- Server-Side Session Auth ----
  app.post('/api/auth/session', async (req, res) => {
    const body = req.body as Partial<RepositoryActor> & {
      password?: string;
      firebaseIdToken?: string;
    };
    const ipKey = `${req.ip || 'local'}:${String(body.loginId || body.uid || 'anon').toLowerCase()}`;
    const lockout = store.checkAuthLockout(ipKey);
    if (!lockout.allowed) {
      res.status(429).json({
        error: `Account temporarily locked due to repeated failed attempts. Retry in ${lockout.retryAfterSec}s.`,
      });
      return;
    }
    const rate = store.checkLoginRateLimit(ipKey);
    if (!rate.allowed) {
      res.status(429).json({
        error: `Too many authentication attempts. Retry in ${rate.retryAfterSec}s.`,
      });
      return;
    }

    const role = body.role === 'admin' ? 'admin' : body.role === 'student' ? 'student' : null;
    const uid = String(body.uid || '').trim();
    const loginId = String(body.loginId || '').trim();
    const displayName = String(body.displayName || loginId || uid).trim().slice(0, 80);

    if (
      !role ||
      !uid ||
      !loginId ||
      !/^[a-zA-Z0-9_-]{2,64}$/.test(uid) ||
      !/^[a-zA-Z0-9._@+-]{2,80}$/.test(loginId)
    ) {
      res.status(400).json({ error: 'Invalid authentication identity payload.' });
      return;
    }

    const verified = await store.verifyGatewayCredentials({
      role,
      uid,
      loginId,
      password: body.password,
      firebaseIdToken: body.firebaseIdToken,
      configuredAdminSecret,
      enforceStrictProdAuth,
    });
    if (!verified.ok) {
      store.recordAuthFailure(ipKey);
      res.status(verified.statusCode).json({ error: verified.error || 'Authentication failed.' });
      return;
    }

    store.clearAuthFailures(ipKey);
    const token = store.signSessionToken({ role, uid, loginId, displayName });
    res.json({
      ok: true,
      token,
      storageBackend: store.getStorageBackendKind(),
      actor: { role, uid, loginId, displayName },
    });
  });

  app.post('/api/auth/refresh', (req, res) => {
    const refreshed = store.refreshSessionToken(extractBearerToken(req));
    if (!refreshed) {
      res.status(401).json({ error: 'Session refresh rejected: missing, expired, or revoked token.' });
      return;
    }
    res.json({
      ok: true,
      token: refreshed.token,
      storageBackend: store.getStorageBackendKind(),
      actor: refreshed.actor,
    });
  });

  // ---- Server-Side AI Proxy (keeps provider keys strictly server-side) ----
  app.get('/api/ai/status', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    if (actor.role === 'guest') {
      res.status(403).json({ error: 'Temporary guest sessions cannot access AI tutor endpoints.' });
      return;
    }
    const { apiKey, apiUrl, defaultModel } = resolveServerAiConfig();
    res.json({
      ok: true,
      configured: Boolean(apiKey),
      model: defaultModel,
      apiUrl,
    });
  });

  app.post('/api/ai/chat', async (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    if (actor.role === 'guest') {
      res.status(403).json({ error: 'Temporary guest sessions cannot access AI tutor endpoints.' });
      return;
    }
    const aiRate = store.checkEndpointRateLimit(`ai:${actor.uid}`, 30, 5 * 60 * 1000);
    if (!aiRate.allowed) {
      res.status(429).json({ error: `AI request rate limit reached. Retry in ${aiRate.retryAfterSec}s.` });
      return;
    }
    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : null;
    if (!rawMessages || rawMessages.length === 0 || rawMessages.length > 20) {
      res.status(400).json({ error: 'Valid messages array (1–20 entries) is required.' });
      return;
    }
    const hasMisplacedSystem = rawMessages.some(
      (m: unknown, idx: number) =>
        idx > 0 &&
        Boolean(m) &&
        typeof m === 'object' &&
        (m as { role?: string }).role === 'system'
    );
    if (hasMisplacedSystem) {
      res.status(400).json({ error: 'System prompt is restricted to the initial message slot.' });
      return;
    }
    const { apiKey, apiUrl, modelCandidates } = resolveServerAiConfig();
    if (!apiKey) {
      res.status(503).json({
        error: 'Server AI proxy is not configured (set GROQ_API_KEY, GEMINI_API_KEY, or AI_API_KEY in server environment).',
      });
      return;
    }

    const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = rawMessages
      .filter(
        (m: unknown, idx: number): m is { role: 'system' | 'user' | 'assistant'; content: string } =>
          Boolean(m) &&
          typeof m === 'object' &&
          ((idx === 0 && (m as { role?: string }).role === 'system') ||
            (m as { role?: string }).role === 'user' ||
            (m as { role?: string }).role === 'assistant') &&
          typeof (m as { content?: unknown }).content === 'string'
      )
      .map((m: { role: 'system' | 'user' | 'assistant'; content: string }) => ({
        role: m.role,
        content: m.content.slice(0, 48_000),
      }));
    if (messages.length === 0) {
      res.status(400).json({ error: 'Messages must contain valid role and content strings.' });
      return;
    }

    const temperature =
      typeof req.body?.temperature === 'number'
        ? Math.max(0, Math.min(1, req.body.temperature))
        : 0.25;
    const maxTokens =
      typeof req.body?.max_tokens === 'number'
        ? Math.max(64, Math.min(8192, Math.round(req.body.max_tokens)))
        : 1200;
    const jsonMode = req.body?.jsonMode === true;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45_000);
    let lastStatus = 502;
    const isGoogleKey = /^(?:AIza[0-9A-Za-z_-]{10,}|AQ\.[0-9A-Za-z._-]{10,})/.test(apiKey);

    const tryGoogleNativeEndpoint = async (
      endpointTemplate: 'vertex_express' | 'ai_studio',
      candidateModel: string,
      withJsonMime: boolean
    ): Promise<{
      ok: boolean;
      status: number;
      content?: string;
      usage?: { promptTokens: number; completionTokens: number; totalTokens: number };
    }> => {
      const systemMsgs = messages.filter((m) => m.role === 'system').map((m) => m.content);
      const chatContents = messages
        .filter((m) => m.role !== 'system')
        .map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        }));
      if (chatContents.length === 0 && systemMsgs.length > 0) {
        chatContents.push({ role: 'user', parts: [{ text: systemMsgs.join('\n') }] });
      }
      const nativeBody: Record<string, unknown> = {
        contents: chatContents,
        generationConfig: {
          temperature,
          maxOutputTokens: maxTokens,
          ...(withJsonMime ? { responseMimeType: 'application/json' } : {}),
        },
      };
      if (systemMsgs.length > 0) {
        nativeBody.systemInstruction = { parts: [{ text: systemMsgs.join('\n\n') }] };
      }

      const targetUrl =
        endpointTemplate === 'vertex_express'
          ? `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(candidateModel)}:generateContent?key=${encodeURIComponent(apiKey)}`
          : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(candidateModel)}:generateContent`;

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (endpointTemplate === 'ai_studio') {
        headers['x-goog-api-key'] = apiKey;
      }

      const resp = await fetch(targetUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(nativeBody),
        signal: controller.signal,
      });
      if (!resp.ok) {
        return { ok: false, status: resp.status };
      }
      const json = (await resp.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> } }>;
        usageMetadata?: {
          promptTokenCount?: number;
          candidatesTokenCount?: number;
          totalTokenCount?: number;
        };
      };
      const text =
        json?.candidates?.[0]?.content?.parts
          ?.filter((p) => p?.thought !== true && typeof p?.text === 'string')
          .map((p) => p.text as string)
          .join('')
          .trim() || '';
      const promptTokens = Number(json?.usageMetadata?.promptTokenCount) || 0;
      const completionTokens = Number(json?.usageMetadata?.candidatesTokenCount) || 0;
      const totalTokens = Number(json?.usageMetadata?.totalTokenCount) || promptTokens + completionTokens;
      return text
        ? {
            ok: true,
            status: 200,
            content: text,
            usage: { promptTokens, completionTokens, totalTokens },
          }
        : { ok: false, status: 502 };
    };

    try {
      for (const candidateModel of modelCandidates) {
        if (isGoogleKey) {
          // Try AI Studio native REST first (supports both AQ.* and AIza* keys directly),
          // then Vertex AI Express as fallback if AI Studio denies access.
          for (const target of ['ai_studio', 'vertex_express'] as const) {
            let nativeRes = await tryGoogleNativeEndpoint(target, candidateModel, jsonMode);
            if (!nativeRes.ok && nativeRes.status === 400 && jsonMode) {
              nativeRes = await tryGoogleNativeEndpoint(target, candidateModel, false);
            }
            if (nativeRes.ok && nativeRes.content) {
              res.json({
                ok: true,
                content: nativeRes.content,
                model: candidateModel,
                ...(nativeRes.usage ? { usage: nativeRes.usage } : {}),
              });
              return;
            }
            lastStatus = nativeRes.status;
          }
        }

        const sendAttempt = async (withJsonMode: boolean) => {
          const chatPayload: Record<string, unknown> = {
            model: candidateModel,
            messages,
            temperature,
            max_tokens: maxTokens,
          };
          if (withJsonMode) {
            chatPayload.response_format = { type: 'json_object' };
          }
          return fetch(apiUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify(chatPayload),
            signal: controller.signal,
          });
        };

        let upstream = await sendAttempt(jsonMode);
        if (upstream.status === 400 && jsonMode) {
          upstream = await sendAttempt(false);
        }
        if (!upstream.ok) {
          lastStatus = upstream.status;
          if (!isGoogleKey && (upstream.status === 401 || upstream.status === 403)) break;
          continue;
        }
        const data = (await upstream.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
          usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
        };
        const content = data?.choices?.[0]?.message?.content?.trim() || '';
        if (!content) continue;
        const promptTokens = Number(data?.usage?.prompt_tokens) || 0;
        const completionTokens = Number(data?.usage?.completion_tokens) || 0;
        const totalTokens = Number(data?.usage?.total_tokens) || promptTokens + completionTokens;
        res.json({
          ok: true,
          content,
          model: candidateModel,
          usage: { promptTokens, completionTokens, totalTokens },
        });
        return;
      }
      res.status(502).json({ error: `Upstream AI provider error (${lastStatus}).` });
    } catch {
      res.status(504).json({ error: 'Upstream AI provider request timed out or failed.' });
    } finally {
      clearTimeout(timer);
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    store.revokeSessionToken(extractBearerToken(req));
    res.json({ ok: true });
  });

  app.post('/api/auth/revoke-user', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    const targetUid = String(req.body?.uid ?? '').trim();
    if (!targetUid) {
      res.status(400).json({ error: 'Target uid is required.' });
      return;
    }
    if (actor.role !== 'admin' && actor.uid !== targetUid) {
      res.status(403).json({ error: 'Only Super Admin or the account owner may revoke active sessions.' });
      return;
    }
    const revoked = store.revokeAllSessionsForUser(targetUid);
    const closedSockets = groupHub.disconnectUserSockets(targetUid);
    res.json({ ok: true, ...revoked, closedSockets });
  });

  app.post('/api/groups/cleanup', async (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    if (actor.role !== 'admin') {
      res.status(403).json({ error: 'Only Super Admin may trigger temporary group room hard cleanup.' });
      return;
    }
    const roomCleanup = await groupHub.purgeExpiredTemporaryRooms(Date.now(), actor);
    const tokenCleanup = store.pruneExpiredTransientState();
    res.json({
      ok: true,
      purgedRoomIds: roomCleanup.purgedRoomIds,
      purgedRoomCount: roomCleanup.purgedRoomIds.length,
      preservedRooms: roomCleanup.preservedRooms,
      ...tokenCleanup,
    });
  });

  // ---- Canonical Private Repository Storage Gateway ----
  app.get('/api/repo/doc', async (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    if (actor.role === 'guest') {
      res.status(403).json({ error: 'Sandboxed guest sessions cannot access private repository documents.' });
      return;
    }
    const repoPath = String(req.query.path || '');
    const result = await store.readDoc(repoPath, actor);
    if (
      result.statusCode === 404 &&
      result.body &&
      typeof result.body === 'object' &&
      'exists' in result.body &&
      (result.body as { exists?: boolean }).exists === false
    ) {
      res.status(200).json(result.body);
      return;
    }
    res.status(result.statusCode).json(result.body);
  });

  app.put('/api/repo/doc', async (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    if (actor.role === 'guest') {
      res.status(403).json({ error: 'Sandboxed guest sessions cannot modify private repository documents.' });
      return;
    }
    const repoRate = store.checkEndpointRateLimit(`repo:${actor.uid}`, 120, 5 * 60 * 1000);
    if (!repoRate.allowed) {
      res.status(429).json({ error: `Repository write rate limit reached. Retry in ${repoRate.retryAfterSec}s.` });
      return;
    }
    const body = req.body as {
      path?: string;
      data?: unknown;
      expectedSha?: string | null;
      commitMessage?: string;
    };
    const idempotencyKey =
      typeof req.headers['x-idempotency-key'] === 'string'
        ? req.headers['x-idempotency-key']
        : undefined;

    const result = await store.writeDoc({
      repoPath: String(body.path || ''),
      data: body.data,
      actor,
      expectedSha: body.expectedSha ?? null,
      commitMessage: body.commitMessage,
      idempotencyKey,
    });
    res.status(result.statusCode).json(result.body);
  });

  // ---- Staged Migration Preview & Checksummed Import (Admin only) ----
  app.post('/api/repo/migration/preview', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    if (actor.role !== 'admin') {
      res.status(403).json({ error: 'Admin authorization required for migration preview.' });
      return;
    }
    if (!Array.isArray(req.body?.records)) {
      res.status(400).json({ error: 'records array is required for migration preview.' });
      return;
    }
    const records = req.body.records as Array<{ path: string; data: unknown }>;
    const preview = records.map((rec) => {
      const serialized = JSON.stringify(rec.data ?? {});
      const sha256 = crypto.createHash('sha256').update(serialized).digest('hex');
      return {
        path: rec.path,
        bytes: Buffer.byteLength(serialized, 'utf8'),
        sha256,
      };
    });
    res.json({
      ok: true,
      storageBackend: store.getStorageBackendKind(),
      recordCount: preview.length,
      preview,
    });
  });

  app.post('/api/repo/migration/import', async (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    if (actor.role !== 'admin') {
      res.status(403).json({ error: 'Admin authorization required for migration import.' });
      return;
    }
    if (!Array.isArray(req.body?.records)) {
      res.status(400).json({ error: 'records array is required for migration import.' });
      return;
    }
    const records = req.body.records as Array<{ path: string; data: unknown }>;
    const results: Array<{ path: string; ok: boolean; sha?: string | null; error?: string }> = [];
    for (const rec of records) {
      const writeRes = await store.writeDoc({
        repoPath: rec.path,
        data: rec.data,
        actor,
        commitMessage: `chore(migration): staged canonical import ${rec.path}`,
      });
      results.push({
        path: rec.path,
        ok: writeRes.statusCode >= 200 && writeRes.statusCode < 300,
        sha: writeRes.body.sha ?? null,
        error: writeRes.body.error,
      });
    }
    res.json({
      ok: results.every((r) => r.ok),
      storageBackend: store.getStorageBackendKind(),
      importedCount: results.filter((r) => r.ok).length,
      results,
    });
  });

  // ---- Group Mock Tests API ----
  // Public rate-limited one-time guest join (no account/signup required; strictly room-scoped token)
  app.post('/api/groups/guest-join', async (req, res) => {
    const ipKey = `guest:${req.ip || 'local'}`;
    const rate = store.checkLoginRateLimit(ipKey);
    if (!rate.allowed) {
      res.status(429).json({
        error: `Too many join attempts. Retry in ${rate.retryAfterSec}s.`,
      });
      return;
    }

    const rawCode = String(req.body?.roomCode || '').trim();
    const nameCheck = validateGuestDisplayName(String(req.body?.displayName || ''));
    if (!rawCode) {
      res.status(400).json({ error: 'Please enter a valid Group Room Code.' });
      return;
    }
    if (!nameCheck.ok) {
      res.status(400).json({ error: nameCheck.error || 'Invalid Display Name.' });
      return;
    }

    const guestUid = `guest_${crypto.randomBytes(6).toString('hex')}`;
    const guestActor: RepositoryActor = {
      role: 'guest',
      uid: guestUid,
      loginId: guestUid,
      displayName: nameCheck.sanitized,
      isGuest: true,
    };

    const joined = await groupHub.joinByCode(rawCode, guestActor);
    if (!joined.ok || !joined.room) {
      res.status(joined.statusCode).json({ error: joined.error || 'Could not join group room.' });
      return;
    }

    const scopedToken = store.signSessionToken({
      ...guestActor,
      scopedRoomId: joined.room.roomId,
    });

    res.status(200).json({
      ok: true,
      serverNowMs: Date.now(),
      token: scopedToken,
      guestUid,
      displayName: nameCheck.sanitized,
      room: joined.room,
    });
  });

  app.get('/api/groups', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    const rooms = groupHub.listRoomsForUser(actor.uid, actor.role);
    const filtered =
      actor.role === 'guest' && actor.scopedRoomId
        ? rooms.filter((r) => r.roomId === actor.scopedRoomId)
        : rooms;
    res.json({
      ok: true,
      serverNowMs: Date.now(),
      storageBackend: store.getStorageBackendKind(),
      rooms: filtered,
    });
  });

  // ---- Admin Group Exam History (Super Admin Only) ----
  app.get('/api/admin/groups', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    if (actor.role !== 'admin') {
      res.status(403).json({ error: 'Super Admin authorization required to view Group Exam History.' });
      return;
    }
    res.json({
      ok: true,
      serverNowMs: Date.now(),
      storageBackend: store.getStorageBackendKind(),
      rooms: groupHub.listAllRoomsForAdmin(),
    });
  });

  app.post('/api/groups', async (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    if (actor.role === 'guest') {
      res.status(403).json({ error: 'Temporary guest sessions cannot create group rooms.' });
      return;
    }
    const { config, lockedQuestions, expiryMinutes } = req.body ?? {};
    const created = await groupHub.createRoom({
      actor,
      config,
      lockedQuestions,
      expiryMinutes,
    });
    if (!created.ok) {
      res.status(400).json({ error: created.error });
      return;
    }
    res.status(201).json({
      ok: true,
      serverNowMs: Date.now(),
      room: created.room,
    });
  });

  app.post('/api/groups/join', async (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    if (actor.role === 'guest') {
      res.status(403).json({ error: 'One-time guest sessions cannot switch to another group room.' });
      return;
    }
    const joined = await groupHub.joinByCode(String(req.body?.roomCode || ''), actor);
    res.status(joined.statusCode).json(
      joined.ok ? { ok: true, serverNowMs: Date.now(), room: joined.room } : { error: joined.error }
    );
  });

  app.get('/api/groups/:roomId', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    if (actor.role === 'guest' && actor.scopedRoomId !== req.params.roomId) {
      res.status(403).json({ error: 'Guest sessions can only access their assigned group room.' });
      return;
    }
    const found = groupHub.getRoom(req.params.roomId, actor);
    res.status(found.statusCode).json(
      found.ok ? { ok: true, serverNowMs: Date.now(), room: found.room } : { error: found.error }
    );
  });

  app.post('/api/groups/:roomId/ready', async (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    if (actor.role === 'guest' && actor.scopedRoomId !== req.params.roomId) {
      res.status(403).json({ error: 'Guest sessions can only update ready state for their assigned room.' });
      return;
    }
    const updated = await groupHub.setParticipantReady(
      req.params.roomId,
      actor,
      Boolean(req.body?.ready)
    );
    res.status(updated.statusCode).json(
      updated.ok ? { ok: true, serverNowMs: Date.now(), room: updated.room } : { error: updated.error }
    );
  });

  app.post('/api/groups/:roomId/start', async (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    if (actor.role === 'guest') {
      res.status(403).json({ error: 'Only the room host can start the live group test.' });
      return;
    }
    const started = await groupHub.startRoom(req.params.roomId, actor);
    res.status(started.statusCode).json(
      started.ok ? { ok: true, serverNowMs: Date.now(), room: started.room } : { error: started.error }
    );
  });

  app.post('/api/groups/:roomId/submit', async (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    if (actor.role === 'guest' && actor.scopedRoomId !== req.params.roomId) {
      res.status(403).json({ error: 'Guest sessions can only submit to their assigned group room.' });
      return;
    }
    const submitted = await groupHub.submitAttempt({
      roomId: req.params.roomId,
      actor,
      responses: req.body?.responses ?? {},
      totalTimeSec: Number(req.body?.totalTimeSec ?? 0),
      autoSubmitted: Boolean(req.body?.autoSubmitted),
    });
    res.status(submitted.statusCode).json(
      submitted.ok
        ? { ok: true, serverNowMs: Date.now(), room: submitted.room }
        : { error: submitted.error }
    );
  });

  app.post('/api/groups/:roomId/cancel', async (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    if (actor.role === 'guest') {
      res.status(403).json({ error: 'Only the room host may cancel the room.' });
      return;
    }
    const cancelled = await groupHub.cancelRoom(req.params.roomId, actor);
    res.status(cancelled.statusCode).json(
      cancelled.ok
        ? { ok: true, serverNowMs: Date.now(), room: cancelled.room }
        : { error: cancelled.error }
    );
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    try {
      const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
      if (url.pathname !== '/ws/groups') {
        socket.destroy();
        return;
      }
      if (
        !isAllowedOrigin(
          request.headers.origin,
          request.headers.host,
          request.headers['x-forwarded-host'],
          request.headers['sec-fetch-site']
        )
      ) {
        socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
        socket.destroy();
        return;
      }
      // Never accept session tokens in WebSocket URL query strings
      if (url.searchParams.has('token')) {
        socket.write('HTTP/1.1 400 Bad Request\r\n\r\n');
        socket.destroy();
        return;
      }
      const queryRoomId = url.searchParams.get('roomId') || '';
      if (!queryRoomId) {
        socket.write('HTTP/1.1 400 Bad Request\r\n\r\n');
        socket.destroy();
        return;
      }

      wss.handleUpgrade(request, socket, head, (ws) => {
        let authenticated = false;
        const authTimer = setTimeout(() => {
          if (!authenticated) {
            try {
              ws.close(4401, 'WebSocket authentication timeout');
            } catch {
              // ignore
            }
          }
        }, 5000);

        const onAuthMessage = (raw: unknown) => {
          if (authenticated) return;
          try {
            const msg = JSON.parse(String(raw)) as {
              type?: string;
              token?: string;
              roomId?: string;
            };
            if (msg?.type !== 'auth' || typeof msg.token !== 'string') {
              ws.close(4401, 'First WebSocket frame must be auth');
              return;
            }
            const targetRoomId = (msg.roomId || queryRoomId).trim();
            if (!targetRoomId || targetRoomId !== queryRoomId) {
              ws.close(4403, 'Room ID mismatch');
              return;
            }
            const actor = store.verifySessionToken(msg.token);
            if (!actor || (actor.role === 'guest' && actor.scopedRoomId !== targetRoomId)) {
              ws.close(4401, 'Invalid or unauthorized session token');
              return;
            }
            authenticated = true;
            clearTimeout(authTimer);
            ws.off('message', onAuthMessage);
            groupHub.attachWebSocket(ws, targetRoomId, actor);
          } catch {
            ws.close(4401, 'Malformed WebSocket auth frame');
          }
        };

        ws.on('message', onAuthMessage);
        ws.on('close', () => clearTimeout(authTimer));
      });
    } catch {
      socket.destroy();
    }
  });

  return { app, server, store, groupHub, wss };
}

async function startStandaloneServer() {
  const { app, server, store, groupHub } = createPathToCglServer();

  const cleanupTimer = setInterval(() => {
    void groupHub.purgeExpiredTemporaryRooms(Date.now()).catch(() => {});
    store.pruneExpiredTransientState();
  }, 10 * 60 * 1000);
  cleanupTimer.unref?.();

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[path-to-cgl v2.5.0] Server & Gateway listening on http://0.0.0.0:${PORT}`);
  });
}

// Start server only when executed directly (not when imported in unit/integration tests)
const normalizeEntryPath = (p: string) =>
  process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p);

const invokedDirectly =
  Boolean(process.argv[1]) &&
  normalizeEntryPath(process.argv[1]) === normalizeEntryPath(fileURLToPath(import.meta.url));

if (invokedDirectly) {
  void startStandaloneServer();
}
