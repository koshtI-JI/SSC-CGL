import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUTH_OR_CREDITS_COOLDOWN_MS,
  detectProviderFromKey,
  isPlaceholderApiKey,
  maskKeyHint,
  parseCustomEndpointEntry,
  parseKeyPoolFromEnv,
  RATE_LIMIT_COOLDOWN_MS,
  UniversalAiKeyPool,
  type ServerKeyPoolEnv,
} from './universalKeyPool';
import { handleWorkerRequest } from '../../cloudflare-worker/ai-proxy';
import {
  addRuntimeAiKeys,
  clearAiCacheForTests,
  clearRuntimeAiKeyPool,
  getRuntimeAiKeyPoolSummary,
  registerAiUsageReporter,
  removeRuntimeAiKeyAt,
  resolveConfiguredAiProxyUrl,
  testAiConnection,
} from './aiClient';

function mockJsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

test('detectProviderFromKey auto-detects all major AI providers and masks keys safely', () => {
  const cases: Array<{ key: string; provider: string; expectedHost: string }> = [
    { key: 'sk-or-v1-abc123456789xyz', provider: 'openrouter', expectedHost: 'openrouter.ai' },
    { key: 'gsk_demo1234567890abcd', provider: 'groq', expectedHost: 'api.groq.com' },
    { key: 'AIzaSyTest9876543210abcd', provider: 'gemini', expectedHost: 'generativelanguage.googleapis.com' },
    { key: 'sk-ant-api03-1234567890abcd', provider: 'anthropic', expectedHost: 'api.anthropic.com' },
    { key: 'xai-1234567890abcdef1234', provider: 'xai', expectedHost: 'api.x.ai' },
    { key: 'csk-1234567890abcdef1234', provider: 'cerebras', expectedHost: 'api.cerebras.ai' },
    { key: 'sk-proj-1234567890abcdef', provider: 'openai', expectedHost: 'api.openai.com' },
    { key: 'sk-1234567890abcdef1234', provider: 'openai', expectedHost: 'api.openai.com' },
  ];

  for (const c of cases) {
    const entry = detectProviderFromKey(c.key);
    assert.ok(entry, `Expected detection for ${c.provider}`);
    assert.equal(entry.provider, c.provider);
    assert.ok(entry.baseUrl.includes(c.expectedHost), `Expected host ${c.expectedHost} in ${entry.baseUrl}`);
    assert.notEqual(entry.maskedKey, c.key);
    assert.ok(entry.maskedKey.includes('***'));
    assert.ok(!entry.maskedKey.includes(c.key.slice(8, 14)), 'Middle characters must never appear in masked key');
  }

  // Placeholders & malformed strings must be rejected
  assert.equal(isPlaceholderApiKey('MY_GROQ_API_KEY'), true);
  assert.equal(isPlaceholderApiKey('sk-or-v1-key1'), true);
  assert.equal(detectProviderFromKey('sk-or-v1-key1'), null);
  assert.equal(detectProviderFromKey('not-a-valid-key'), null);
  assert.equal(maskKeyHint(''), '***');
});

test('parseCustomEndpointEntry & parseKeyPoolFromEnv parse mixed multi-provider keys and ignore VITE_* keys', () => {
  const custom = parseCustomEndpointEntry(
    'custom|https://api.deepseek.com/v1/chat/completions|deepseek-chat|sk-ds-9876543210'
  );
  assert.ok(custom);
  assert.equal(custom.provider, 'custom');
  assert.equal(custom.model, 'deepseek-chat');
  assert.equal(custom.baseUrl, 'https://api.deepseek.com/v1/chat/completions');
  assert.equal(parseCustomEndpointEntry('custom|not-a-url|model|sk-12345678'), null);
  assert.equal(parseCustomEndpointEntry('custom|https://example.com|only-3-parts'), null);

  const envWithVite = {
    AI_API_KEYS: 'sk-or-v1-aaa111222333, gsk_bbb111222333, AIzaSyCcc111222333',
    AI_CUSTOM_ENDPOINTS: 'custom|https://api.deepseek.com/v1/chat/completions|deepseek-chat|sk-ds-999888777',
    AI_OPENROUTER_MODEL: 'google/gemma-3-27b-it:free',
    AI_GROQ_MODEL: 'llama-3.3-70b-versatile',
    // Simulate accidental VITE_ key in env — must be ignored by server pool parser
    VITE_GROQ_API_KEY: 'gsk_should_never_be_loaded_from_vite',
  } as ServerKeyPoolEnv & { VITE_GROQ_API_KEY: string };

  const entries = parseKeyPoolFromEnv(envWithVite);
  assert.equal(entries.length, 4);
  assert.equal(entries[0].provider, 'openrouter');
  assert.equal(entries[0].model, 'google/gemma-3-27b-it:free');
  assert.equal(entries[1].provider, 'groq');
  assert.equal(entries[2].provider, 'gemini');
  assert.equal(entries[3].provider, 'custom');
  assert.ok(
    entries.every((e) => e.apiKey !== 'gsk_should_never_be_loaded_from_vite'),
    'Server pool must never read VITE_* variables'
  );
});

test('UniversalAiKeyPool rotates keys via Round-Robin across consecutive healthy calls', async () => {
  const entries = parseKeyPoolFromEnv({
    AI_API_KEYS: 'sk-or-v1-alpha11111111,gsk_beta22222222,AIzaSyGamma33333333',
  });
  const pool = new UniversalAiKeyPool(entries);
  const calledHeaders: string[] = [];

  const mockFetch: typeof fetch = async (_url, init) => {
    const auth = (init?.headers as Record<string, string>)?.Authorization || '';
    calledHeaders.push(auth);
    return mockJsonResponse({
      choices: [{ message: { content: 'OK' } }],
      usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
    });
  };

  for (let i = 0; i < 4; i += 1) {
    const res = await pool.executeChatCompletion(
      { messages: [{ role: 'user', content: `Ping ${i}` }] },
      mockFetch
    );
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.keyIndex, i % 3);
    }
  }

  assert.deepEqual(calledHeaders, [
    'Bearer sk-or-v1-alpha11111111',
    'Bearer gsk_beta22222222',
    'Bearer AIzaSyGamma33333333',
    'Bearer sk-or-v1-alpha11111111',
  ]);
});

test('UniversalAiKeyPool fails over on HTTP 429, applies 90s cooldown, and auto-recovers after cooldown expires', async () => {
  let fakeNow = 1_000_000;
  const entries = parseKeyPoolFromEnv({
    AI_API_KEYS: 'sk-or-v1-rate11111111,gsk_backup22222222',
  });
  const pool = new UniversalAiKeyPool(entries, { nowFn: () => fakeNow });

  let key0Should429 = true;
  const attempts: string[] = [];

  const mockFetch: typeof fetch = async (_url, init) => {
    const auth = (init?.headers as Record<string, string>)?.Authorization || '';
    attempts.push(auth);
    if (auth.includes('rate11111111') && key0Should429) {
      return mockJsonResponse({ error: { message: 'Rate limit exceeded' } }, 429);
    }
    return mockJsonResponse({
      choices: [{ message: { content: 'Recovered via backup' } }],
      usage: { prompt_tokens: 20, completion_tokens: 10, total_tokens: 30 },
    });
  };

  // Call 1: Key #0 hits 429 -> immediately fails over to Key #1 in same request
  const res1 = await pool.executeChatCompletion(
    { messages: [{ role: 'user', content: 'Generate SSC question' }] },
    mockFetch
  );
  assert.equal(res1.ok, true);
  if (res1.ok) {
    assert.equal(res1.keyIndex, 1);
    assert.equal(res1.provider, 'groq');
    assert.equal(res1.attemptsCount, 2);
  }

  const statusAfter429 = pool.getPoolStatus();
  assert.equal(statusAfter429.keys[0].status, 'cooldown');
  assert.equal(statusAfter429.keys[0].cooldownRemainingSec, Math.ceil(RATE_LIMIT_COOLDOWN_MS / 1000));
  assert.equal(statusAfter429.healthyKeys, 1);

  // Call 2 (still within 90s): skips Key #0 completely, calls Key #1 directly
  attempts.length = 0;
  const res2 = await pool.executeChatCompletion(
    { messages: [{ role: 'user', content: 'Second request' }] },
    mockFetch
  );
  assert.equal(res2.ok, true);
  assert.deepEqual(attempts, ['Bearer gsk_backup22222222']);

  // Advance clock past 90s cooldown -> Key #0 automatically recovers to healthy
  fakeNow += RATE_LIMIT_COOLDOWN_MS + 1000;
  key0Should429 = false;
  const statusRecovered = pool.getPoolStatus();
  assert.equal(statusRecovered.keys[0].status, 'healthy');
  assert.equal(statusRecovered.healthyKeys, 2);
});

test('UniversalAiKeyPool skips HTTP 401/402/403 keys for 30m and fails over on 5xx/network errors', async () => {
  let fakeNow = 5_000_000;
  const entries = parseKeyPoolFromEnv({
    AI_API_KEYS: 'sk-or-v1-badauth11111,gsk_nocredits22222,xai-servererr33333,csk-goodkey44444',
  });
  const pool = new UniversalAiKeyPool(entries, { nowFn: () => fakeNow });

  const mockFetch: typeof fetch = async (_url, init) => {
    const auth = (init?.headers as Record<string, string>)?.Authorization || '';
    if (auth.includes('badauth11111')) {
      return mockJsonResponse({ error: { message: 'Invalid API key sk-or-v1-badauth11111' } }, 401);
    }
    if (auth.includes('nocredits22222')) {
      return mockJsonResponse({ error: { message: 'Insufficient credits' } }, 402);
    }
    if (auth.includes('servererr33333')) {
      throw new Error('ECONNRESET upstream timeout');
    }
    return mockJsonResponse({
      choices: [{ message: { content: 'Success on 4th key' } }],
    });
  };

  const res = await pool.executeChatCompletion(
    { messages: [{ role: 'user', content: 'Solve algebra' }] },
    mockFetch
  );
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.keyIndex, 3);
    assert.equal(res.provider, 'cerebras');
    assert.equal(res.attemptsCount, 4);
  }

  const snap = pool.getPoolStatus();
  assert.equal(snap.keys[0].status, 'unhealthy');
  assert.equal(snap.keys[0].cooldownRemainingSec, Math.ceil(AUTH_OR_CREDITS_COOLDOWN_MS / 1000));
  assert.ok(
    !String(snap.keys[0].lastError).includes('sk-or-v1-badauth11111'),
    'Sanitized error must redact raw API key if echoed by provider'
  );
  assert.equal(snap.keys[1].status, 'unhealthy');
  assert.equal(snap.keys[2].status, 'healthy'); // Transient network error does not lock out for 30m
  assert.equal(snap.keys[3].status, 'healthy');
});

test('UniversalAiKeyPool adapts Anthropic Messages API headers, system prompt, and token usage', async () => {
  const entries = parseKeyPoolFromEnv({
    AI_API_KEYS: 'sk-ant-api03-claude9876543210',
  });
  const pool = new UniversalAiKeyPool(entries);

  let capturedHeaders: Record<string, string> = {};
  let capturedBody: Record<string, unknown> = {};

  const mockFetch: typeof fetch = async (url, init) => {
    assert.equal(String(url), 'https://api.anthropic.com/v1/messages');
    capturedHeaders = (init?.headers as Record<string, string>) || {};
    capturedBody = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
    return mockJsonResponse({
      content: [{ type: 'text', text: 'Anthropic SSC solution' }],
      usage: { input_tokens: 42, output_tokens: 18 },
    });
  };

  const res = await pool.executeChatCompletion(
    {
      messages: [
        { role: 'system', content: 'You are an SSC CGL tutor.' },
        { role: 'user', content: 'Explain LCM.' },
      ],
    },
    mockFetch
  );

  assert.equal(res.ok, true);
  assert.equal(capturedHeaders['x-api-key'], 'sk-ant-api03-claude9876543210');
  assert.equal(capturedHeaders['anthropic-version'], '2023-06-01');
  assert.equal(capturedBody.system, 'You are an SSC CGL tutor.');
  assert.deepEqual(capturedBody.messages, [{ role: 'user', content: 'Explain LCM.' }]);
  if (res.ok) {
    assert.equal(res.content, 'Anthropic SSC solution');
    assert.deepEqual(res.usage, { promptTokens: 42, completionTokens: 18, totalTokens: 60 });
  }
});

test('Cloudflare Worker proxy enforces strict CORS, masks status keys, and rotates keys on POST /api/ai', async () => {
  const workerEnv = {
    AI_API_KEYS: 'sk-or-v1-workerkey1111,gsk_workerkey2222',
    ALLOWED_ORIGIN: 'https://koshti-ji.github.io',
  };

  // 1. Disallowed origin must be rejected with 403
  const blockedRes = await handleWorkerRequest(
    new Request('https://proxy.workers.dev/api/ai/status', {
      method: 'GET',
      headers: { Origin: 'https://evil-site.example' },
    }),
    workerEnv
  );
  assert.equal(blockedRes.status, 403);

  // 2. Allowed origin GET /api/ai/status returns masked keys only — NEVER raw keys
  const statusRes = await handleWorkerRequest(
    new Request('https://proxy.workers.dev/api/ai/status', {
      method: 'GET',
      headers: { Origin: 'https://koshti-ji.github.io' },
    }),
    workerEnv
  );
  assert.equal(statusRes.status, 200);
  assert.equal(statusRes.headers.get('Access-Control-Allow-Origin'), 'https://koshti-ji.github.io');
  const statusText = await statusRes.text();
  assert.ok(!statusText.includes('workerkey1111'), 'Status response must never leak raw key #1');
  assert.ok(!statusText.includes('workerkey2222'), 'Status response must never leak raw key #2');
  const statusJson = JSON.parse(statusText) as { configured: boolean; pool: { totalKeys: number } };
  assert.equal(statusJson.configured, true);
  assert.equal(statusJson.pool.totalKeys, 2);

  // 3. POST /api/ai rotates and returns clean completion + usage
  const mockFetch: typeof fetch = async () =>
    mockJsonResponse({
      choices: [{ message: { content: 'Worker proxy OK' } }],
      usage: { prompt_tokens: 12, completion_tokens: 8, total_tokens: 20 },
    });

  const chatRes = await handleWorkerRequest(
    new Request('https://proxy.workers.dev/api/ai', {
      method: 'POST',
      headers: {
        Origin: 'https://koshti-ji.github.io',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'Hello worker' }],
      }),
    }),
    workerEnv,
    mockFetch
  );
  assert.equal(chatRes.status, 200);
  const chatJson = (await chatRes.json()) as { ok: boolean; content: string; maskedKey: string };
  assert.equal(chatJson.ok, true);
  assert.equal(chatJson.content, 'Worker proxy OK');
  assert.ok(chatJson.maskedKey.includes('***'));
});

test('aiClient routes through VITE_AI_PROXY_URL, logs provider/model telemetry, and manages local Admin pool', async () => {
  clearAiCacheForTests();

  // Local browser multi-key pool helpers
  const added = addRuntimeAiKeys('sk-or-v1-local11111111\ngsk_local22222222\ninvalid-entry');
  assert.equal(added.addedCount, 2);
  assert.equal(added.invalidCount, 1);
  assert.equal(getRuntimeAiKeyPoolSummary().totalKeys, 2);
  removeRuntimeAiKeyAt(0);
  assert.equal(getRuntimeAiKeyPoolSummary().totalKeys, 1);
  clearRuntimeAiKeyPool();
  assert.equal(getRuntimeAiKeyPoolSummary().totalKeys, 0);

  // VITE_AI_PROXY_URL resolution + zero-leak proxy routing + telemetry callback
  const proxyEnv = { VITE_AI_PROXY_URL: 'https://path-to-cgl-ai.example.workers.dev/api/ai' };
  assert.equal(
    resolveConfiguredAiProxyUrl(proxyEnv),
    'https://path-to-cgl-ai.example.workers.dev/api/ai'
  );

  const loggedEvents: Array<{ model: string; totalTokens: number }> = [];
  registerAiUsageReporter((evt) => {
    loggedEvents.push({ model: evt.model, totalTokens: evt.totalTokens });
  });

  const originalFetch = globalThis.fetch;
  let capturedProxyUrl = '';
  let capturedAuthHeader: string | undefined;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    capturedProxyUrl = String(input);
    capturedAuthHeader = (init?.headers as Record<string, string>)?.Authorization;
    return mockJsonResponse({
      ok: true,
      content: 'OK',
      provider: 'groq',
      model: 'llama-3.3-70b-versatile',
      usage: { promptTokens: 15, completionTokens: 5, totalTokens: 20 },
    });
  }) as typeof fetch;

  try {
    const res = await testAiConnection({ env: proxyEnv });
    assert.equal(res.ok, true);
    assert.equal(capturedProxyUrl, 'https://path-to-cgl-ai.example.workers.dev/api/ai');
    assert.equal(capturedAuthHeader, undefined, 'Zero-leak proxy request must never send AI key from browser');
    assert.equal(loggedEvents.length, 1);
    assert.equal(loggedEvents[0].model, 'groq/llama-3.3-70b-versatile');
    assert.equal(loggedEvents[0].totalTokens, 20);
  } finally {
    globalThis.fetch = originalFetch;
    registerAiUsageReporter(null);
    clearAiCacheForTests();
  }
});
