export interface GithubRepoTarget {
  owner: string;
  repo: string;
  branch: string;
}

export interface GithubTreeItem {
  path: string;
  type: 'blob' | 'tree';
  sha: string;
  size?: number;
}

export interface GithubFileContent {
  path: string;
  sha: string;
  content: string;
  size: number;
  htmlUrl?: string;
}

export interface GithubCommitResult {
  path: string;
  sha: string;
  commitSha: string;
  commitUrl?: string;
  branch: string;
}

export interface GithubBranchInfo {
  name: string;
  protected: boolean;
  isBlockedByStudio: boolean;
}

export type EditorLanguageMode =
  | 'typescript'
  | 'javascript'
  | 'json'
  | 'markdown'
  | 'css'
  | 'html'
  | 'rules'
  | 'yaml'
  | 'text';

export interface RepoTreeNode {
  name: string;
  path: string;
  kind: 'folder' | 'file';
  language?: EditorLanguageMode;
  size?: number;
  sha?: string;
  children: RepoTreeNode[];
}

export interface CodeToken {
  text: string;
  kind: 'plain' | 'comment' | 'string' | 'keyword' | 'number' | 'key';
}

export interface UnifiedDiffRow {
  type: 'context' | 'add' | 'remove';
  oldLine?: number;
  newLine?: number;
  text: string;
}

export interface TextMatchOccurrence {
  index: number;
  line: number;
  col: number;
  preview: string;
}

export interface EditorTabState {
  path: string;
  originalContent: string;
  content: string;
  sha: string;
  language: EditorLanguageMode;
  loadedAtMs: number;
  size: number;
}

export interface ScopedEditorDraft {
  path: string;
  branch: string;
  baseSha: string;
  content: string;
  savedAtMs: number;
}

export const PROTECTED_GIT_BRANCHES = new Set(['main', 'master']);
export const DEFAULT_GITHUB_TARGET: GithubRepoTarget = {
  owner: 'koshtI-JI',
  repo: 'SSC-CGL',
  branch: 'repair/path-to-cgl',
};

const DRAFT_STORAGE_PREFIX = 'getcgl_devstudio_draft::';

// Strictly in-memory token holder: NEVER persisted to localStorage, sessionStorage, IndexedDB, or Firestore.
let memoryGithubPat = '';

export function setMemoryGithubToken(token: string): void {
  memoryGithubPat = token.trim();
}

export function getMemoryGithubToken(): string {
  return memoryGithubPat;
}

export function clearMemoryGithubToken(): void {
  memoryGithubPat = '';
}

export function encodeUtf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function decodeBase64ToUtf8(base64: string): string {
  const clean = base64.replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
}

export function parseGithubRepoSlug(raw: string): { owner: string; repo: string } {
  const cleaned = raw
    .trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/^\/+|\/+$/g, '');
  const parts = cleaned.split('/').filter(Boolean);
  if (parts.length < 2) {
    throw new Error('Repository must be in "owner/repo" format (e.g. koshtI-JI/SSC-CGL).');
  }
  return { owner: parts[0], repo: parts[1] };
}

export function isProtectedBranch(branch: string): boolean {
  return PROTECTED_GIT_BRANCHES.has(branch.trim().toLowerCase());
}

export function assertEditableGitBranch(branch: string): string {
  const trimmed = branch.trim();
  if (!trimmed) {
    throw new Error('Target branch name is required.');
  }
  if (isProtectedBranch(trimmed)) {
    throw new Error(
      `Direct commits to protected branch "${trimmed}" are blocked. Switch to a development branch (e.g. repair/path-to-cgl).`
    );
  }
  if (/[\s~^:?*[\]\\]/.test(trimmed)) {
    throw new Error(`Invalid Git branch name "${trimmed}".`);
  }
  return trimmed;
}

export function formatGithubApiError(status: number, bodyText: string, path?: string): string {
  let apiMessage = '';
  try {
    const parsed = JSON.parse(bodyText) as { message?: string };
    apiMessage = parsed?.message || '';
  } catch {
    apiMessage = bodyText.slice(0, 180);
  }

  if (status === 401) {
    return 'GitHub authentication failed (401). Check that your Personal Access Token is valid and not expired.';
  }
  if (status === 403) {
    return `GitHub access denied or rate-limited (403)${apiMessage ? `: ${apiMessage}` : ''}. Verify repo write permissions.`;
  }
  if (status === 404) {
    return `GitHub resource not found (404)${path ? ` for "${path}"` : ''}. Verify owner, repo, branch, and token scope.`;
  }
  if (status === 409) {
    return `GitHub file conflict (409)${path ? ` on "${path}"` : ''}: file changed remotely. Reload latest file before committing.`;
  }
  if (status === 422) {
    return `GitHub rejected request (422)${apiMessage ? `: ${apiMessage}` : ''}.`;
  }
  return `GitHub API error (${status})${apiMessage ? `: ${apiMessage}` : ''}`;
}

export function detectEditorLanguage(filePath: string): EditorLanguageMode {
  const lower = filePath.trim().toLowerCase();
  const base = lower.split('/').pop() || lower;
  if (base.endsWith('.ts') || base.endsWith('.tsx') || base.endsWith('.mts')) return 'typescript';
  if (base.endsWith('.js') || base.endsWith('.jsx') || base.endsWith('.mjs') || base.endsWith('.cjs')) {
    return 'javascript';
  }
  if (base.endsWith('.json') || base.endsWith('.jsonc')) return 'json';
  if (base.endsWith('.md') || base.endsWith('.mdx')) return 'markdown';
  if (base.endsWith('.css') || base.endsWith('.scss')) return 'css';
  if (base.endsWith('.html') || base.endsWith('.htm') || base.endsWith('.svg')) return 'html';
  if (base.endsWith('.rules')) return 'rules';
  if (base.endsWith('.yml') || base.endsWith('.yaml')) return 'yaml';
  return 'text';
}

const TS_JS_KEYWORDS = new Set([
  'import',
  'from',
  'export',
  'default',
  'const',
  'let',
  'var',
  'function',
  'return',
  'if',
  'else',
  'for',
  'while',
  'switch',
  'case',
  'break',
  'continue',
  'try',
  'catch',
  'finally',
  'throw',
  'async',
  'await',
  'type',
  'interface',
  'extends',
  'implements',
  'true',
  'false',
  'null',
  'undefined',
  'new',
  'typeof',
  'in',
  'of',
]);

const RULES_KEYWORDS = new Set([
  'rules_version',
  'service',
  'match',
  'allow',
  'if',
  'function',
  'return',
  'let',
  'read',
  'write',
  'get',
  'list',
  'create',
  'update',
  'delete',
  'true',
  'false',
  'null',
]);

export function tokenizeCodeLine(line: string, lang: EditorLanguageMode): CodeToken[] {
  if (!line) return [{ text: '', kind: 'plain' }];
  if (lang === 'text') return [{ text: line, kind: 'plain' }];

  const trimmed = line.trimStart();
  if (
    (lang === 'typescript' || lang === 'javascript' || lang === 'rules' || lang === 'css') &&
    trimmed.startsWith('//')
  ) {
    return [{ text: line, kind: 'comment' }];
  }
  if (lang === 'yaml' && trimmed.startsWith('#')) {
    return [{ text: line, kind: 'comment' }];
  }
  if (lang === 'markdown' && /^(#{1,6}\s|>|\s*[-*]\s)/.test(line)) {
    return [{ text: line, kind: 'keyword' }];
  }

  const tokens: CodeToken[] = [];
  const regex =
    lang === 'json'
      ? /("(?:\\.|[^"\\])*"\s*:)|("(?:\\.|[^"\\])*")|\b(true|false|null)\b|\b(-?\d+(?:\.\d+)?)\b/g
      : /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(\/\/.*$)|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_$][A-Za-z0-9_$]*\b)/g;

  let cursor = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(line)) !== null) {
    if (match.index > cursor) {
      tokens.push({ text: line.slice(cursor, match.index), kind: 'plain' });
    }
    const val = match[0];
    if (lang === 'json') {
      if (match[1]) tokens.push({ text: val, kind: 'key' });
      else if (match[2]) tokens.push({ text: val, kind: 'string' });
      else if (match[3]) tokens.push({ text: val, kind: 'keyword' });
      else if (match[4]) tokens.push({ text: val, kind: 'number' });
      else tokens.push({ text: val, kind: 'plain' });
    } else if (match[1]) {
      tokens.push({ text: val, kind: 'string' });
    } else if (match[2]) {
      tokens.push({ text: val, kind: 'comment' });
    } else if (match[3]) {
      tokens.push({ text: val, kind: 'number' });
    } else if (match[4]) {
      const kwSet = lang === 'rules' ? RULES_KEYWORDS : TS_JS_KEYWORDS;
      if (kwSet.has(val)) {
        tokens.push({ text: val, kind: 'keyword' });
      } else {
        tokens.push({ text: val, kind: 'plain' });
      }
    } else {
      tokens.push({ text: val, kind: 'plain' });
    }
    cursor = regex.lastIndex;
  }

  if (cursor < line.length) {
    tokens.push({ text: line.slice(cursor), kind: 'plain' });
  }
  return tokens;
}

export function buildRepoTreeNodes(items: GithubTreeItem[], filterQuery: string = ''): RepoTreeNode[] {
  const q = filterQuery.trim().toLowerCase();
  const filtered = q ? items.filter((item) => item.path.toLowerCase().includes(q)) : items;

  const root: RepoTreeNode = {
    name: '',
    path: '',
    kind: 'folder',
    children: [],
  };

  const folderMap = new Map<string, RepoTreeNode>([['', root]]);

  for (const item of filtered) {
    const parts = item.path.split('/').filter(Boolean);
    if (parts.length === 0) continue;

    let parentPath = '';
    for (let i = 0; i < parts.length - 1; i += 1) {
      const seg = parts[i];
      const nextPath = parentPath ? `${parentPath}/${seg}` : seg;
      if (!folderMap.has(nextPath)) {
        const folderNode: RepoTreeNode = {
          name: seg,
          path: nextPath,
          kind: 'folder',
          children: [],
        };
        folderMap.get(parentPath)!.children.push(folderNode);
        folderMap.set(nextPath, folderNode);
      }
      parentPath = nextPath;
    }

    const fileName = parts[parts.length - 1];
    folderMap.get(parentPath)!.children.push({
      name: fileName,
      path: item.path,
      kind: 'file',
      language: detectEditorLanguage(item.path),
      size: item.size,
      sha: item.sha,
      children: [],
    });
  }

  const sortRecursive = (nodes: RepoTreeNode[]) => {
    nodes.sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    for (const node of nodes) {
      if (node.children.length > 0) sortRecursive(node.children);
    }
  };
  sortRecursive(root.children);
  return root.children;
}

export function computeLineDiffSummary(originalText: string, modifiedText: string): {
  changed: boolean;
  addedLines: number;
  removedLines: number;
  totalLinesBefore: number;
  totalLinesAfter: number;
} {
  if (originalText === modifiedText) {
    const lineCount = originalText ? originalText.split('\n').length : 0;
    return {
      changed: false,
      addedLines: 0,
      removedLines: 0,
      totalLinesBefore: lineCount,
      totalLinesAfter: lineCount,
    };
  }
  const before = originalText.split('\n');
  const after = modifiedText.split('\n');
  const beforeCounts = new Map<string, number>();
  for (const line of before) {
    beforeCounts.set(line, (beforeCounts.get(line) ?? 0) + 1);
  }
  let matched = 0;
  for (const line of after) {
    const c = beforeCounts.get(line) ?? 0;
    if (c > 0) {
      beforeCounts.set(line, c - 1);
      matched += 1;
    }
  }
  return {
    changed: true,
    addedLines: Math.max(0, after.length - matched),
    removedLines: Math.max(0, before.length - matched),
    totalLinesBefore: before.length,
    totalLinesAfter: after.length,
  };
}

export function buildUnifiedDiffRows(
  originalText: string,
  modifiedText: string,
  maxLcsLines: number = 350
): UnifiedDiffRow[] {
  if (originalText === modifiedText) {
    return originalText.split('\n').slice(0, 200).map((text, idx) => ({
      type: 'context',
      oldLine: idx + 1,
      newLine: idx + 1,
      text,
    }));
  }

  const a = originalText.split('\n');
  const b = modifiedText.split('\n');

  // Guard quadratic LCS on huge files by prefix/suffix trimming first
  let prefix = 0;
  while (prefix < a.length && prefix < b.length && a[prefix] === b[prefix]) {
    prefix += 1;
  }
  let suffix = 0;
  while (
    suffix < a.length - prefix &&
    suffix < b.length - prefix &&
    a[a.length - 1 - suffix] === b[b.length - 1 - suffix]
  ) {
    suffix += 1;
  }

  const rows: UnifiedDiffRow[] = [];
  for (let i = 0; i < prefix; i += 1) {
    rows.push({ type: 'context', oldLine: i + 1, newLine: i + 1, text: a[i] });
  }

  const midA = a.slice(prefix, a.length - suffix);
  const midB = b.slice(prefix, b.length - suffix);

  if (midA.length <= maxLcsLines && midB.length <= maxLcsLines) {
    const m = midA.length;
    const n = midB.length;
    const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
    for (let i = m - 1; i >= 0; i -= 1) {
      for (let j = n - 1; j >= 0; j -= 1) {
        dp[i][j] =
          midA[i] === midB[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (midA[i] === midB[j]) {
        rows.push({
          type: 'context',
          oldLine: prefix + i + 1,
          newLine: prefix + j + 1,
          text: midA[i],
        });
        i += 1;
        j += 1;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        rows.push({ type: 'remove', oldLine: prefix + i + 1, text: midA[i] });
        i += 1;
      } else {
        rows.push({ type: 'add', newLine: prefix + j + 1, text: midB[j] });
        j += 1;
      }
    }
    while (i < m) {
      rows.push({ type: 'remove', oldLine: prefix + i + 1, text: midA[i] });
      i += 1;
    }
    while (j < n) {
      rows.push({ type: 'add', newLine: prefix + j + 1, text: midB[j] });
      j += 1;
    }
  } else {
    for (let i = 0; i < midA.length; i += 1) {
      rows.push({ type: 'remove', oldLine: prefix + i + 1, text: midA[i] });
    }
    for (let j = 0; j < midB.length; j += 1) {
      rows.push({ type: 'add', newLine: prefix + j + 1, text: midB[j] });
    }
  }

  for (let k = 0; k < suffix; k += 1) {
    const oldLine = a.length - suffix + k + 1;
    const newLine = b.length - suffix + k + 1;
    rows.push({ type: 'context', oldLine, newLine, text: a[a.length - suffix + k] });
  }

  return rows;
}

export function findTextOccurrences(
  content: string,
  query: string,
  options?: { caseSensitive?: boolean; limit?: number }
): TextMatchOccurrence[] {
  if (!query) return [];
  const caseSensitive = Boolean(options?.caseSensitive);
  const limit = options?.limit ?? 500;
  const hay = caseSensitive ? content : content.toLowerCase();
  const needle = caseSensitive ? query : query.toLowerCase();
  const lines = content.split('\n');

  const lineStarts: number[] = [];
  let offset = 0;
  for (const l of lines) {
    lineStarts.push(offset);
    offset += l.length + 1;
  }

  const out: TextMatchOccurrence[] = [];
  let idx = 0;
  let lineIdx = 0;
  while (out.length < limit) {
    const found = hay.indexOf(needle, idx);
    if (found === -1) break;
    while (lineIdx + 1 < lineStarts.length && lineStarts[lineIdx + 1] <= found) {
      lineIdx += 1;
    }
    out.push({
      index: found,
      line: lineIdx + 1,
      col: found - lineStarts[lineIdx] + 1,
      preview: lines[lineIdx]?.trim().slice(0, 80) ?? '',
    });
    idx = found + Math.max(1, needle.length);
  }
  return out;
}

export function replaceTextOccurrences(
  content: string,
  query: string,
  replacement: string,
  options?: { caseSensitive?: boolean; replaceAll?: boolean; activeIndex?: number }
): { content: string; replacedCount: number } {
  if (!query) return { content, replacedCount: 0 };
  const matches = findTextOccurrences(content, query, {
    caseSensitive: options?.caseSensitive,
    limit: 5000,
  });
  if (matches.length === 0) return { content, replacedCount: 0 };

  if (!options?.replaceAll) {
    const targetIdx = Math.max(0, Math.min(matches.length - 1, options?.activeIndex ?? 0));
    const m = matches[targetIdx];
    return {
      content: content.slice(0, m.index) + replacement + content.slice(m.index + query.length),
      replacedCount: 1,
    };
  }

  let out = '';
  let last = 0;
  for (const m of matches) {
    out += content.slice(last, m.index) + replacement;
    last = m.index + query.length;
  }
  out += content.slice(last);
  return { content: out, replacedCount: matches.length };
}

const SECRET_PATTERNS: RegExp[] = [
  /\bgh[pousr]_[A-Za-z0-9_]{16,}\b/g,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g,
  /\bsk-[A-Za-z0-9\-_]{16,}\b/g,
  /\bgsk_[A-Za-z0-9\-_]{16,}\b/g,
  /\bAIza[0-9A-Za-z\-_]{24,}\b/g,
  /-----BEGIN [A-Z0-9 ]+ PRIVATE KEY-----/g,
  /\b(?:Authorization:\s*)?Bearer\s+[A-Za-z0-9\-._~+/]{12,}=*/gi,
];

export function containsPotentialSecret(text: string): boolean {
  if (!text) return false;
  return SECRET_PATTERNS.some((re) => {
    re.lastIndex = 0;
    return re.test(text);
  });
}

export function redactSensitiveStrings(text: string): string {
  if (!text) return text;
  let scrubbed = text;
  for (const re of SECRET_PATTERNS) {
    re.lastIndex = 0;
    scrubbed = scrubbed.replace(re, '[REDACTED_SECRET]');
  }
  return scrubbed;
}

export function isRestrictedDraftPath(filePath: string): boolean {
  const lower = filePath.trim().toLowerCase();
  const base = lower.split('/').pop() || lower;
  return (
    base === '.env' ||
    (base.startsWith('.env.') && !base.endsWith('.example')) ||
    base.endsWith('.pem') ||
    base.endsWith('.key')
  );
}

function buildDraftKey(scope: { owner: string; repo: string; branch: string; path: string }): string {
  return `${DRAFT_STORAGE_PREFIX}${scope.owner}/${scope.repo}::${scope.branch}::${scope.path}`;
}

export function saveScopedEditorDraft(
  scope: { owner: string; repo: string; branch: string; path: string },
  content: string,
  baseSha: string,
  storage: Pick<Storage, 'setItem'> | null = typeof localStorage !== 'undefined' ? localStorage : null
): { saved: boolean; reason?: string } {
  if (!storage) return { saved: false, reason: 'Local storage unavailable.' };
  if (isRestrictedDraftPath(scope.path)) {
    return { saved: false, reason: 'Sensitive env/key files cannot be cached in browser drafts.' };
  }
  if (containsPotentialSecret(content)) {
    return {
      saved: false,
      reason: 'Draft blocked: potential API key or token detected in editor buffer.',
    };
  }
  const payload: ScopedEditorDraft = {
    path: scope.path,
    branch: scope.branch,
    baseSha,
    content,
    savedAtMs: Date.now(),
  };
  try {
    storage.setItem(buildDraftKey(scope), JSON.stringify(payload));
    return { saved: true };
  } catch {
    return { saved: false, reason: 'Browser storage quota exceeded.' };
  }
}

export function loadScopedEditorDraft(
  scope: { owner: string; repo: string; branch: string; path: string },
  storage: Pick<Storage, 'getItem'> | null = typeof localStorage !== 'undefined' ? localStorage : null
): ScopedEditorDraft | null {
  if (!storage || isRestrictedDraftPath(scope.path)) return null;
  try {
    const raw = storage.getItem(buildDraftKey(scope));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ScopedEditorDraft>;
    if (typeof parsed.content !== 'string' || containsPotentialSecret(parsed.content)) {
      return null;
    }
    return {
      path: typeof parsed.path === 'string' ? parsed.path : scope.path,
      branch: typeof parsed.branch === 'string' ? parsed.branch : scope.branch,
      baseSha: typeof parsed.baseSha === 'string' ? parsed.baseSha : '',
      content: parsed.content,
      savedAtMs: typeof parsed.savedAtMs === 'number' ? parsed.savedAtMs : 0,
    };
  } catch {
    return null;
  }
}

export function clearScopedEditorDraft(
  scope: { owner: string; repo: string; branch: string; path: string },
  storage: Pick<Storage, 'removeItem'> | null = typeof localStorage !== 'undefined' ? localStorage : null
): void {
  if (!storage) return;
  try {
    storage.removeItem(buildDraftKey(scope));
  } catch {
    // Ignore
  }
}

export function hasUnsavedTabs(tabs: EditorTabState[]): boolean {
  return tabs.some((t) => t.content !== t.originalContent);
}

export function buildChangeSummaryText(tab: Pick<EditorTabState, 'path' | 'originalContent' | 'content'>): string {
  const diff = computeLineDiffSummary(tab.originalContent, tab.content);
  if (!diff.changed) return `${tab.path}: no unsaved changes`;
  return `${tab.path}: +${diff.addedLines} / -${diff.removedLines} lines`;
}

function buildGithubHeaders(token: string, extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    ...(extra ?? {}),
  };
  const trimmed = token.trim();
  if (trimmed) {
    headers.Authorization = `Bearer ${trimmed}`;
  }
  return headers;
}

function encodeRepoPathSegments(path: string): string {
  return path
    .split('/')
    .filter(Boolean)
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

export async function listRepoBranches(
  target: Pick<GithubRepoTarget, 'owner' | 'repo'>,
  token: string,
  fetchFn: typeof fetch = fetch
): Promise<GithubBranchInfo[]> {
  const url = `https://api.github.com/repos/${encodeURIComponent(target.owner)}/${encodeURIComponent(
    target.repo
  )}/branches?per_page=50`;
  const res = await fetchFn(url, {
    method: 'GET',
    headers: buildGithubHeaders(token),
  });
  if (!res.ok) {
    throw new Error(formatGithubApiError(res.status, await res.text()));
  }
  const data = (await res.json()) as Array<{ name?: string; protected?: boolean }>;
  return (data ?? [])
    .filter((b) => typeof b.name === 'string' && b.name.length > 0)
    .map((b) => {
      const name = b.name!;
      return {
        name,
        protected: Boolean(b.protected),
        isBlockedByStudio: isProtectedBranch(name) || Boolean(b.protected),
      };
    });
}

export async function listRepoTree(
  target: GithubRepoTarget,
  token: string,
  fetchFn: typeof fetch = fetch
): Promise<GithubTreeItem[]> {
  const branchRef = encodeURIComponent(target.branch.trim() || 'repair/path-to-cgl');
  const url = `https://api.github.com/repos/${encodeURIComponent(target.owner)}/${encodeURIComponent(
    target.repo
  )}/git/trees/${branchRef}?recursive=1`;
  const res = await fetchFn(url, {
    method: 'GET',
    headers: buildGithubHeaders(token),
  });
  if (!res.ok) {
    throw new Error(formatGithubApiError(res.status, await res.text()));
  }
  const data = (await res.json()) as {
    tree?: Array<{ path?: string; type?: string; sha?: string; size?: number }>;
  };
  return (data.tree ?? [])
    .filter((item) => item.path && item.type === 'blob' && item.sha)
    .map((item) => ({
      path: item.path!,
      type: 'blob' as const,
      sha: item.sha!,
      ...(typeof item.size === 'number' ? { size: item.size } : {}),
    }))
    .sort((a, b) => a.path.localeCompare(b.path));
}

export async function fetchRepoFile(
  target: GithubRepoTarget,
  filePath: string,
  token: string,
  fetchFn: typeof fetch = fetch
): Promise<GithubFileContent> {
  const safePath = encodeRepoPathSegments(filePath);
  const url = `https://api.github.com/repos/${encodeURIComponent(target.owner)}/${encodeURIComponent(
    target.repo
  )}/contents/${safePath}?ref=${encodeURIComponent(target.branch.trim())}`;
  const res = await fetchFn(url, {
    method: 'GET',
    headers: buildGithubHeaders(token),
  });
  if (!res.ok) {
    throw new Error(formatGithubApiError(res.status, await res.text(), filePath));
  }
  const data = (await res.json()) as {
    path: string;
    sha: string;
    content?: string;
    size?: number;
    html_url?: string;
    encoding?: string;
  };
  const decoded = data.content ? decodeBase64ToUtf8(data.content) : '';
  return {
    path: data.path || filePath,
    sha: data.sha,
    content: decoded,
    size: typeof data.size === 'number' ? data.size : decoded.length,
    ...(data.html_url ? { htmlUrl: data.html_url } : {}),
  };
}

export async function commitRepoFile(params: {
  target: GithubRepoTarget;
  filePath: string;
  content: string;
  commitMessage: string;
  token: string;
  expectedSha?: string;
  fetchFn?: typeof fetch;
}): Promise<GithubCommitResult> {
  const { target, filePath, content, commitMessage, token } = params;
  const fetchFn = params.fetchFn ?? fetch;
  const safeBranch = assertEditableGitBranch(target.branch);
  const cleanToken = token.trim();
  if (!cleanToken) {
    throw new Error('A GitHub Personal Access Token (session-only) is required to commit changes.');
  }
  const cleanMessage = commitMessage.trim();
  if (cleanMessage.length < 3) {
    throw new Error('Please enter a commit message (at least 3 characters).');
  }

  // Always fetch latest SHA right before committing to prevent stale-SHA 409 overwrites.
  let latestSha = params.expectedSha;
  try {
    const latest = await fetchRepoFile(
      { ...target, branch: safeBranch },
      filePath,
      cleanToken,
      fetchFn
    );
    if (params.expectedSha && latest.sha !== params.expectedSha) {
      throw new Error(
        `Remote file "${filePath}" changed since you opened it. Reload the file to merge latest changes before committing.`
      );
    }
    latestSha = latest.sha;
  } catch (err) {
    // Allow creating a brand-new file if remote returned 404 and caller had no prior SHA
    const msg = err instanceof Error ? err.message : '';
    if (!msg.includes('(404)') || params.expectedSha) {
      throw err;
    }
    latestSha = undefined;
  }

  const safePath = encodeRepoPathSegments(filePath);
  const url = `https://api.github.com/repos/${encodeURIComponent(target.owner)}/${encodeURIComponent(
    target.repo
  )}/contents/${safePath}`;

  const res = await fetchFn(url, {
    method: 'PUT',
    headers: buildGithubHeaders(cleanToken, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      message: cleanMessage,
      content: encodeUtf8ToBase64(content),
      branch: safeBranch,
      ...(latestSha ? { sha: latestSha } : {}),
    }),
  });

  if (!res.ok) {
    throw new Error(formatGithubApiError(res.status, await res.text(), filePath));
  }

  const payload = (await res.json()) as {
    content?: { path?: string; sha?: string };
    commit?: { sha?: string; html_url?: string };
  };

  return {
    path: payload.content?.path || filePath,
    sha: payload.content?.sha || '',
    commitSha: payload.commit?.sha || '',
    commitUrl: payload.commit?.html_url,
    branch: safeBranch,
  };
}
