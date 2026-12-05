import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assertEditableGitBranch,
  buildRepoTreeNodes,
  buildUnifiedDiffRows,
  clearMemoryGithubToken,
  clearScopedEditorDraft,
  commitRepoFile,
  computeLineDiffSummary,
  containsPotentialSecret,
  decodeBase64ToUtf8,
  detectEditorLanguage,
  encodeUtf8ToBase64,
  findTextOccurrences,
  formatGithubApiError,
  getMemoryGithubToken,
  isProtectedBranch,
  loadScopedEditorDraft,
  parseGithubRepoSlug,
  redactSensitiveStrings,
  replaceTextOccurrences,
  saveScopedEditorDraft,
  setMemoryGithubToken,
  tokenizeCodeLine,
} from './githubCodeEditor';

test('encodeUtf8ToBase64 & decodeBase64ToUtf8 preserve Hindi Devanagari, symbols, and TypeScript cleanly', () => {
  const sample = [
    '// Path to CGL — Bilingual Sample',
    'export const prompt = "यदि sin θ = 3/5 है, तो tan θ क्या होगा? ✓";',
  ].join('\n');

  const encoded = encodeUtf8ToBase64(sample);
  const decoded = decodeBase64ToUtf8(encoded);
  assert.equal(decoded, sample);
});

test('assertEditableGitBranch blocks protected branches main/master and allows dev branches', () => {
  assert.equal(isProtectedBranch('main'), true);
  assert.equal(isProtectedBranch('MAIN'), true);
  assert.equal(isProtectedBranch('master'), true);
  assert.equal(isProtectedBranch('repair/path-to-cgl'), false);

  assert.throws(() => assertEditableGitBranch('main'), /blocked/i);
  assert.throws(() => assertEditableGitBranch('master'), /blocked/i);
  assert.equal(assertEditableGitBranch('repair/path-to-cgl'), 'repair/path-to-cgl');
});

test('parseGithubRepoSlug parses full URLs and owner/repo slugs accurately', () => {
  assert.deepEqual(parseGithubRepoSlug('koshtI-JI/SSC-CGL'), {
    owner: 'koshtI-JI',
    repo: 'SSC-CGL',
  });
  assert.deepEqual(parseGithubRepoSlug('https://github.com/koshtI-JI/SSC-CGL.git'), {
    owner: 'koshtI-JI',
    repo: 'SSC-CGL',
  });
  assert.throws(() => parseGithubRepoSlug('invalid-slug'), /owner\/repo/i);
});

test('memory-only GitHub PAT store clears cleanly without writing to browser storage', () => {
  clearMemoryGithubToken();
  assert.equal(getMemoryGithubToken(), '');
  setMemoryGithubToken('ghp_test_session_only_123');
  assert.equal(getMemoryGithubToken(), 'ghp_test_session_only_123');
  clearMemoryGithubToken();
  assert.equal(getMemoryGithubToken(), '');
});

test('commitRepoFile verifies latest SHA, blocks main branch, and sends UTF-8 Base64 PUT', async () => {
  const calls: Array<{ url: string; method: string; body?: string }> = [];
  const fakeFetch: typeof fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method || 'GET';
    calls.push({ url, method, body: typeof init?.body === 'string' ? init.body : undefined });
    if (method === 'GET') {
      return new Response(
        JSON.stringify({
          path: 'README.md',
          sha: 'sha_latest_123',
          content: encodeUtf8ToBase64('old content'),
          size: 11,
        }),
        { status: 200 }
      );
    }
    return new Response(
      JSON.stringify({
        content: { path: 'README.md', sha: 'sha_new_456' },
        commit: { sha: 'commit_abc', html_url: 'https://github.com/koshtI-JI/SSC-CGL/commit/commit_abc' },
      }),
      { status: 200 }
    );
  }) as typeof fetch;

  await assert.rejects(
    commitRepoFile({
      target: { owner: 'koshtI-JI', repo: 'SSC-CGL', branch: 'main' },
      filePath: 'README.md',
      content: 'hi',
      commitMessage: 'Should fail on main',
      token: 'ghp_123456',
      fetchFn: fakeFetch,
    }),
    /protected branch/i
  );

  // Stale SHA rejection before PUT
  await assert.rejects(
    commitRepoFile({
      target: { owner: 'koshtI-JI', repo: 'SSC-CGL', branch: 'repair/path-to-cgl' },
      filePath: 'README.md',
      content: 'updated',
      commitMessage: 'Test stale check',
      token: 'ghp_123456',
      expectedSha: 'sha_old_000',
      fetchFn: fakeFetch,
    }),
    /changed since you opened it/i
  );

  const result = await commitRepoFile({
    target: { owner: 'koshtI-JI', repo: 'SSC-CGL', branch: 'repair/path-to-cgl' },
    filePath: 'README.md',
    content: 'हिन्दी + English Updated',
    commitMessage: 'chore: update bilingual README',
    token: 'ghp_123456',
    expectedSha: 'sha_latest_123',
    fetchFn: fakeFetch,
  });

  assert.equal(result.sha, 'sha_new_456');
  assert.equal(result.commitSha, 'commit_abc');
  const putCall = calls.find((c) => c.method === 'PUT');
  assert.ok(putCall?.body);
  const putPayload = JSON.parse(putCall.body) as { branch: string; sha: string; content: string };
  assert.equal(putPayload.branch, 'repair/path-to-cgl');
  assert.equal(putPayload.sha, 'sha_latest_123');
  assert.equal(decodeBase64ToUtf8(putPayload.content), 'हिन्दी + English Updated');
});

test('formatGithubApiError and computeLineDiffSummary produce accurate diagnostics', () => {
  assert.match(formatGithubApiError(401, '{}'), /authentication failed/i);
  assert.match(formatGithubApiError(409, '{}', 'src/App.tsx'), /conflict/i);

  const diff = computeLineDiffSummary('a\nb\nc', 'a\nb2\nc\nd');
  assert.equal(diff.changed, true);
  assert.equal(diff.addedLines, 2);
  assert.equal(diff.removedLines, 1);
});

test('buildRepoTreeNodes groups folders before files and filters paths accurately', () => {
  const tree = buildRepoTreeNodes([
    { path: 'README.md', type: 'blob', sha: '1', size: 120 },
    { path: 'src/utils/examEngine.ts', type: 'blob', sha: '2', size: 1024 },
    { path: 'src/App.tsx', type: 'blob', sha: '3', size: 800 },
  ]);
  assert.equal(tree[0].kind, 'folder');
  assert.equal(tree[0].name, 'src');
  assert.equal(tree[1].kind, 'file');
  assert.equal(tree[1].name, 'README.md');

  const filtered = buildRepoTreeNodes(
    [
      { path: 'README.md', type: 'blob', sha: '1' },
      { path: 'src/utils/examEngine.ts', type: 'blob', sha: '2' },
    ],
    'examEngine'
  );
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].children[0].children[0].path, 'src/utils/examEngine.ts');
});

test('detectEditorLanguage, tokenizeCodeLine, buildUnifiedDiffRows, and find/replace work across supported modes', () => {
  assert.equal(detectEditorLanguage('src/App.tsx'), 'typescript');
  assert.equal(detectEditorLanguage('firestore.rules'), 'rules');
  assert.equal(detectEditorLanguage('.github/workflows/health.yml'), 'yaml');
  assert.equal(detectEditorLanguage('package.json'), 'json');

  const tokens = tokenizeCodeLine('const x = "hi"; // note', 'typescript');
  assert.equal(tokens.some((t) => t.kind === 'keyword' && t.text === 'const'), true);
  assert.equal(tokens.some((t) => t.kind === 'string' && t.text === '"hi"'), true);
  assert.equal(tokens.some((t) => t.kind === 'comment'), true);

  const diffRows = buildUnifiedDiffRows('a\nb\nc', 'a\nb2\nc\nd');
  assert.equal(diffRows.some((r) => r.type === 'remove' && r.text === 'b'), true);
  assert.equal(diffRows.some((r) => r.type === 'add' && r.text === 'b2'), true);
  assert.equal(diffRows.some((r) => r.type === 'add' && r.text === 'd'), true);

  const sample = 'alpha beta\nAlpha gamma\nalpha';
  const matches = findTextOccurrences(sample, 'alpha', { caseSensitive: false });
  assert.equal(matches.length, 3);
  assert.equal(matches[1].line, 2);

  const replaced = replaceTextOccurrences(sample, 'alpha', 'omega', {
    caseSensitive: true,
    replaceAll: true,
  });
  assert.equal(replaced.replacedCount, 2);
  assert.equal(replaced.content, 'omega beta\nAlpha gamma\nomega');
});

test('scoped local draft persistence blocks tokens, secrets, and .env files while allowing clean code drafts', () => {
  const map = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };

  assert.equal(containsPotentialSecret('const pat = "ghp_1234567890abcdef123456";'), true);
  assert.match(redactSensitiveStrings('Bearer eyJhbGciOiJIUzI1NiJ9'), /\[REDACTED_SECRET\]/);

  const blockedSecret = saveScopedEditorDraft(
    { owner: 'koshtI-JI', repo: 'SSC-CGL', branch: 'repair/path-to-cgl', path: 'src/test.ts' },
    'const token = "ghp_1234567890abcdef123456";',
    'sha1',
    mockStorage
  );
  assert.equal(blockedSecret.saved, false);
  assert.equal(map.size, 0);

  const blockedDotEnv = saveScopedEditorDraft(
    { owner: 'koshtI-JI', repo: 'SSC-CGL', branch: 'repair/path-to-cgl', path: '.env.local' },
    'KEY=123',
    'sha1',
    mockStorage
  );
  assert.equal(blockedDotEnv.saved, false);

  const okDraft = saveScopedEditorDraft(
    { owner: 'koshtI-JI', repo: 'SSC-CGL', branch: 'repair/path-to-cgl', path: 'src/App.tsx' },
    '// clean हिन्दी + TS draft',
    'sha1',
    mockStorage
  );
  assert.equal(okDraft.saved, true);
  const loaded = loadScopedEditorDraft(
    { owner: 'koshtI-JI', repo: 'SSC-CGL', branch: 'repair/path-to-cgl', path: 'src/App.tsx' },
    mockStorage
  );
  assert.equal(loaded?.content, '// clean हिन्दी + TS draft');
  clearScopedEditorDraft(
    { owner: 'koshtI-JI', repo: 'SSC-CGL', branch: 'repair/path-to-cgl', path: 'src/App.tsx' },
    mockStorage
  );
  assert.equal(
    loadScopedEditorDraft(
      { owner: 'koshtI-JI', repo: 'SSC-CGL', branch: 'repair/path-to-cgl', path: 'src/App.tsx' },
      mockStorage
    ),
    null
  );
});

