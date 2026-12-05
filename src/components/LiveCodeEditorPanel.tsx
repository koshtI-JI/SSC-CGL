import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  FileJson,
  FileText,
  Folder,
  FolderGit2,
  FolderOpen,
  GitBranch,
  GitCompare,
  KeyRound,
  RefreshCw,
  Replace,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  assertEditableGitBranch,
  buildChangeSummaryText,
  buildRepoTreeNodes,
  buildUnifiedDiffRows,
  clearMemoryGithubToken,
  clearScopedEditorDraft,
  commitRepoFile,
  computeLineDiffSummary,
  DEFAULT_GITHUB_TARGET,
  detectEditorLanguage,
  fetchRepoFile,
  findTextOccurrences,
  getMemoryGithubToken,
  hasUnsavedTabs,
  isProtectedBranch,
  listRepoBranches,
  listRepoTree,
  loadScopedEditorDraft,
  parseGithubRepoSlug,
  replaceTextOccurrences,
  saveScopedEditorDraft,
  setMemoryGithubToken,
  tokenizeCodeLine,
  type CodeToken,
  type EditorLanguageMode,
  type EditorTabState,
  type GithubBranchInfo,
  type GithubTreeItem,
  type RepoTreeNode,
} from '../utils/githubCodeEditor';

export interface LiveCodeEditorContextSnapshot {
  repoSlug: string;
  branch: string;
  isConnected: boolean;
  openPaths: string[];
  activePath: string;
  activeContent: string;
  treePaths: string[];
  hasUnsavedChanges?: boolean;
}

interface LiveCodeEditorPanelProps {
  onNotify?: (type: 'ok' | 'err', text: string) => void;
  onContextChange?: (snapshot: LiveCodeEditorContextSnapshot) => void;
}

type EditorViewMode = 'edit' | 'syntax' | 'unified_diff' | 'split_diff';

const LANGUAGE_BADGE_LABELS: Record<EditorLanguageMode, string> = {
  typescript: 'TS/TSX',
  javascript: 'JS/JSX',
  json: 'JSON',
  markdown: 'MD',
  css: 'CSS',
  html: 'HTML',
  rules: 'RULES',
  yaml: 'YAML',
  text: 'TEXT',
};

const TOKEN_CLASSES: Record<CodeToken['kind'], string> = {
  plain: 'text-slate-100',
  comment: 'text-slate-400 italic',
  string: 'text-emerald-300',
  keyword: 'text-sky-300 font-semibold',
  number: 'text-amber-300',
  key: 'text-violet-300',
};

function renderFileTypeIcon(language?: EditorLanguageMode) {
  if (language === 'json') return <FileJson className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />;
  if (language === 'markdown' || language === 'text') {
    return <FileText className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />;
  }
  return <FileCode2 className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />;
}

export const LiveCodeEditorPanel: React.FC<LiveCodeEditorPanelProps> = ({
  onNotify,
  onContextChange,
}) => {
  const [repoSlug, setRepoSlug] = useState(
    `${DEFAULT_GITHUB_TARGET.owner}/${DEFAULT_GITHUB_TARGET.repo}`
  );
  const [branch, setBranch] = useState(DEFAULT_GITHUB_TARGET.branch);
  const [branches, setBranches] = useState<GithubBranchInfo[]>([]);
  const [token, setToken] = useState(() => getMemoryGithubToken());
  const [showToken, setShowToken] = useState(false);

  const [treeItems, setTreeItems] = useState<GithubTreeItem[]>([]);
  const [treeFilter, setTreeFilter] = useState('');
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({
    src: true,
    'src/components': true,
    'src/utils': true,
    docs: true,
  });
  const [loadingTree, setLoadingTree] = useState(false);

  const [openTabs, setOpenTabs] = useState<EditorTabState[]>([]);
  const [activePath, setActivePath] = useState<string>('');
  const [pendingClosePath, setPendingClosePath] = useState<string | null>(null);
  const [loadingFile, setLoadingFile] = useState(false);
  const [commitMessage, setCommitMessage] = useState('');
  const [committing, setCommitting] = useState(false);
  const [editorView, setEditorView] = useState<EditorViewMode>('edit');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);
  const [copiedFlag, setCopiedFlag] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const findInputRef = useRef<HTMLInputElement | null>(null);

  const activeTab = useMemo(
    () => openTabs.find((t) => t.path === activePath) ?? null,
    [openTabs, activePath]
  );

  const anyUnsaved = useMemo(() => hasUnsavedTabs(openTabs), [openTabs]);

  // Warn before closing browser window when unsaved Dev Studio edits exist
  useEffect(() => {
    if (!anyUnsaved || typeof window === 'undefined') return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [anyUnsaved]);

  // Automatically wipe memory-only GitHub PAT when panel closes/unmounts
  useEffect(() => {
    return () => {
      clearMemoryGithubToken();
    };
  }, []);

  // Emit snapshot for integrated Admin AI Developer Assistant
  useEffect(() => {
    if (!onContextChange) return;
    onContextChange({
      repoSlug,
      branch,
      isConnected: treeItems.length > 0,
      openPaths: openTabs.map((t) => t.path),
      activePath,
      activeContent: activeTab?.content ?? '',
      treePaths: treeItems.map((i) => i.path),
      hasUnsavedChanges: openTabs.some((t) => t.content !== t.originalContent),
    });
  }, [repoSlug, branch, treeItems, openTabs, activePath, activeTab?.content, onContextChange]);

  const report = useCallback(
    (type: 'ok' | 'err', text: string) => {
      setFeedback({ type, text });
      onNotify?.(type, text);
    },
    [onNotify]
  );

  const handleTokenChange = (nextVal: string) => {
    setToken(nextVal);
    setMemoryGithubToken(nextVal);
  };

  const handleClearToken = () => {
    clearMemoryGithubToken();
    setToken('');
    setFeedback({
      type: 'ok',
      text: 'Cleared in-memory GitHub token. Zero token data was saved to browser storage.',
    });
  };

  const parsedTarget = useMemo(() => {
    try {
      const { owner, repo } = parseGithubRepoSlug(repoSlug);
      return { owner, repo, branch: branch.trim() || DEFAULT_GITHUB_TARGET.branch };
    } catch {
      return DEFAULT_GITHUB_TARGET;
    }
  }, [repoSlug, branch]);

  const dirtyPathsSet = useMemo(
    () => new Set(openTabs.filter((t) => t.content !== t.originalContent).map((t) => t.path)),
    [openTabs]
  );

  const openPathsSet = useMemo(() => new Set(openTabs.map((t) => t.path)), [openTabs]);

  const treeNodes = useMemo(
    () => buildRepoTreeNodes(treeItems, treeFilter),
    [treeItems, treeFilter]
  );

  const isMainBlocked = useMemo(() => {
    if (isProtectedBranch(branch)) return true;
    const match = branches.find((b) => b.name.toLowerCase() === branch.trim().toLowerCase());
    return Boolean(match?.isBlockedByStudio);
  }, [branch, branches]);

  const activeDiffSummary = useMemo(
    () =>
      activeTab
        ? computeLineDiffSummary(activeTab.originalContent, activeTab.content)
        : { changed: false, addedLines: 0, removedLines: 0, totalLinesBefore: 0, totalLinesAfter: 0 },
    [activeTab]
  );

  const unifiedDiffRows = useMemo(
    () =>
      activeTab && (editorView === 'unified_diff' || editorView === 'split_diff')
        ? buildUnifiedDiffRows(activeTab.originalContent, activeTab.content)
        : [],
    [activeTab, editorView]
  );

  const findMatches = useMemo(
    () =>
      activeTab && findQuery
        ? findTextOccurrences(activeTab.content, findQuery, { caseSensitive })
        : [],
    [activeTab, findQuery, caseSensitive]
  );

  const updateActiveTabContent = useCallback(
    (nextContent: string) => {
      if (!activePath) return;
      setOpenTabs((prev) =>
        prev.map((tab) => (tab.path === activePath ? { ...tab, content: nextContent } : tab))
      );
    },
    [activePath]
  );

  const handleSaveScopedDraft = useCallback(() => {
    if (!activeTab) return;
    const res = saveScopedEditorDraft(
      { ...parsedTarget, path: activeTab.path },
      activeTab.content,
      activeTab.sha
    );
    if (res.saved) {
      report(
        'ok',
        `Saved non-secret local draft for "${activeTab.path}" (${parsedTarget.branch}). Never auto-committed.`
      );
    } else {
      report('err', res.reason || 'Could not save draft.');
    }
  }, [activeTab, parsedTarget, report]);

  // Keyboard shortcuts: Ctrl/Cmd+F for Find, Ctrl/Cmd+S for Local Draft Save
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!activeTab) return;
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const k = e.key.toLowerCase();
      if (k === 'f') {
        e.preventDefault();
        setFindOpen(true);
        setTimeout(() => findInputRef.current?.focus(), 0);
      } else if (k === 's') {
        e.preventDefault();
        handleSaveScopedDraft();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, handleSaveScopedDraft]);

  const handleLoadTree = async () => {
    setLoadingTree(true);
    setFeedback(null);
    try {
      const { owner, repo } = parseGithubRepoSlug(repoSlug);
      const safeBranch = branch.trim() || DEFAULT_GITHUB_TARGET.branch;
      const [items, branchList] = await Promise.all([
        listRepoTree({ owner, repo, branch: safeBranch }, token),
        listRepoBranches({ owner, repo }, token).catch(() => [] as GithubBranchInfo[]),
      ]);
      setTreeItems(items);
      if (branchList.length > 0) setBranches(branchList);
      report('ok', `Loaded ${items.length} files from ${owner}/${repo}@${safeBranch}.`);
    } catch (err) {
      report('err', err instanceof Error ? err.message : 'Unable to fetch repository file tree.');
    } finally {
      setLoadingTree(false);
    }
  };

  const handleOpenFile = async (path: string, forceRefresh = false) => {
    const existing = openTabs.find((t) => t.path === path);
    if (existing && !forceRefresh) {
      setActivePath(path);
      return;
    }
    setLoadingFile(true);
    setFeedback(null);
    try {
      const { owner, repo } = parseGithubRepoSlug(repoSlug);
      const targetBranch = branch.trim() || DEFAULT_GITHUB_TARGET.branch;
      const loaded = await fetchRepoFile({ owner, repo, branch: targetBranch }, path, token);
      const localDraft = loadScopedEditorDraft({ owner, repo, branch: targetBranch, path });
      const hasDraft = Boolean(localDraft && localDraft.content !== loaded.content);
      const nextTab: EditorTabState = {
        path: loaded.path,
        originalContent: loaded.content,
        content: hasDraft && !forceRefresh ? localDraft!.content : loaded.content,
        sha: loaded.sha,
        language: detectEditorLanguage(loaded.path),
        loadedAtMs: Date.now(),
        size: loaded.size,
      };
      setOpenTabs((prev) => {
        const idx = prev.findIndex((t) => t.path === loaded.path);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = nextTab;
          return copy;
        }
        return [...prev, nextTab];
      });
      setActivePath(loaded.path);
      if (!commitMessage || commitMessage.startsWith('chore(cms):')) {
        setCommitMessage(`chore(dev): update ${loaded.path}`);
      }
      if (hasDraft && !forceRefresh) {
        report('ok', `Restored unsaved local draft for "${loaded.path}" (HEAD SHA ${loaded.sha.slice(0, 7)}).`);
      }
    } catch (err) {
      report('err', err instanceof Error ? err.message : `Unable to load "${path}".`);
    } finally {
      setLoadingFile(false);
    }
  };

  const handleRequestCloseTab = (path: string) => {
    if (dirtyPathsSet.has(path)) {
      setPendingClosePath(path);
      return;
    }
    setOpenTabs((prev) => {
      const filtered = prev.filter((t) => t.path !== path);
      if (activePath === path) {
        setActivePath(filtered[filtered.length - 1]?.path ?? '');
      }
      return filtered;
    });
  };

  const handleConfirmDiscardAndClose = (path: string) => {
    setPendingClosePath(null);
    clearScopedEditorDraft({ ...parsedTarget, path });
    setOpenTabs((prev) => {
      const filtered = prev.filter((t) => t.path !== path);
      if (activePath === path) {
        setActivePath(filtered[filtered.length - 1]?.path ?? '');
      }
      return filtered;
    });
  };

  const handleCopyActiveContent = async () => {
    if (!activeTab) return;
    try {
      await navigator.clipboard.writeText(activeTab.content);
      setCopiedFlag(true);
      setTimeout(() => setCopiedFlag(false), 1800);
    } catch {
      report('err', 'Clipboard access denied by browser.');
    }
  };

  const handleDownloadActiveFile = () => {
    if (!activeTab) return;
    const blob = new Blob([activeTab.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = activeTab.path.split('/').pop() || 'file.txt';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleFindNext = () => {
    if (findMatches.length === 0 || !textareaRef.current) return;
    const idx = activeMatchIdx % findMatches.length;
    const match = findMatches[idx];
    setEditorView('edit');
    setTimeout(() => {
      if (!textareaRef.current) return;
      textareaRef.current.focus();
      textareaRef.current.setSelectionRange(match.index, match.index + findQuery.length);
    }, 0);
    setActiveMatchIdx((idx + 1) % findMatches.length);
  };

  const handleReplaceCurrent = () => {
    if (!activeTab || findMatches.length === 0) return;
    const res = replaceTextOccurrences(activeTab.content, findQuery, replaceQuery, {
      caseSensitive,
      replaceAll: false,
      activeIndex: activeMatchIdx % findMatches.length,
    });
    if (res.replacedCount > 0) updateActiveTabContent(res.content);
  };

  const handleReplaceAll = () => {
    if (!activeTab || findMatches.length === 0) return;
    const res = replaceTextOccurrences(activeTab.content, findQuery, replaceQuery, {
      caseSensitive,
      replaceAll: true,
    });
    if (res.replacedCount > 0) {
      updateActiveTabContent(res.content);
      report('ok', `Replaced ${res.replacedCount} occurrence(s) in ${activeTab.path}.`);
    }
  };

  const handleCommitFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTab) return;
    setCommitting(true);
    setFeedback(null);
    try {
      const safeBranch = assertEditableGitBranch(branch);
      const { owner, repo } = parseGithubRepoSlug(repoSlug);
      const result = await commitRepoFile({
        target: { owner, repo, branch: safeBranch },
        filePath: activeTab.path,
        content: activeTab.content,
        commitMessage,
        token,
        expectedSha: activeTab.sha || undefined,
      });
      clearScopedEditorDraft({ owner, repo, branch: safeBranch, path: activeTab.path });
      setOpenTabs((prev) =>
        prev.map((tab) =>
          tab.path === activeTab.path
            ? {
                ...tab,
                originalContent: tab.content,
                sha: result.sha || tab.sha,
              }
            : tab
        )
      );
      report(
        'ok',
        `Committed "${result.path}" to ${safeBranch} (${result.commitSha.slice(0, 7) || 'ok'}).`
      );
    } catch (err) {
      report('err', err instanceof Error ? err.message : 'Commit failed.');
    } finally {
      setCommitting(false);
    }
  };

  const toggleFolder = (folderPath: string) => {
    setExpandedFolders((prev) => ({ ...prev, [folderPath]: !prev[folderPath] }));
  };

  const renderTreeNodes = (nodes: RepoTreeNode[], depth = 0): React.ReactNode => {
    const autoExpand = treeFilter.trim().length > 0;
    return nodes.map((node) => {
      if (node.kind === 'folder') {
        const isOpen = autoExpand || Boolean(expandedFolders[node.path]);
        return (
          <div key={`dir:${node.path}`}>
            <button
              type="button"
              onClick={() => toggleFolder(node.path)}
              style={{ paddingLeft: `${depth * 12 + 8}px` }}
              className="w-full flex items-center gap-1.5 py-1.5 pr-2 text-left text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1a202c] cursor-pointer"
            >
              {isOpen ? (
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              )}
              {isOpen ? (
                <FolderOpen className="h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden="true" />
              ) : (
                <Folder className="h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden="true" />
              )}
              <span className="truncate font-mono">{node.name}</span>
            </button>
            {isOpen && node.children.length > 0 && (
              <div>{renderTreeNodes(node.children, depth + 1)}</div>
            )}
          </div>
        );
      }

      const active = node.path === activePath;
      const isOpenTab = openPathsSet.has(node.path);
      const isDirty = dirtyPathsSet.has(node.path);
      return (
        <button
          key={node.path}
          type="button"
          onClick={() => void handleOpenFile(node.path)}
          style={{ paddingLeft: `${depth * 12 + 24}px` }}
          className={`w-full flex items-center justify-between gap-2 py-1.5 pr-2 text-left text-xs font-mono transition-colors cursor-pointer ${
            active
              ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 font-bold'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1a202c]'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 min-w-0">
            {renderFileTypeIcon(node.language)}
            <span className="truncate">{node.name}</span>
            {isDirty ? (
              <span
                title="Unsaved edits"
                className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0"
              />
            ) : isOpenTab ? (
              <span
                title="Open in tab"
                className="h-1.5 w-1.5 rounded-full bg-blue-500 shrink-0"
              />
            ) : null}
          </span>
          {typeof node.size === 'number' && (
            <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">
              {node.size < 1024 ? `${node.size}B` : `${(node.size / 1024).toFixed(1)}K`}
            </span>
          )}
        </button>
      );
    });
  };

  const editorLines = useMemo(
    () => (activeTab ? activeTab.content.split('\n') : []),
    [activeTab]
  );

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 sm:p-6 space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
            <FolderGit2 className="h-5 w-5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
            <span>Admin Dev Studio · Repository Code Editor</span>
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Multi-tab syntax-aware editor with folder tree, find/replace, diff review, compare-and-swap SHA verification, and protected-branch locks (<code className="font-mono">main</code>/<code className="font-mono">master</code> blocked). Optimized for desktop review; no browser shell execution.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {anyUnsaved && (
            <span className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 text-[11px] font-bold text-amber-900 dark:text-amber-300">
              {dirtyPathsSet.size} Unsaved Tab{dirtyPathsSet.size === 1 ? '' : 's'}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 px-3 py-1.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Memory-Only Token (Owner-Authorized)</span>
          </span>
        </div>
      </div>

      {/* Honest Security Scope Banner */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#0B1020] px-3.5 py-2 text-[11px] text-slate-600 dark:text-slate-400">
        <strong>Security Boundary:</strong> Your GitHub PAT stays strictly in React/process memory (cleared automatically on logout or panel close, never written to storage or logs). Memory-only handling reduces persistence risk but is not a defense against XSS or DevTools inspection — use short-lived, repo-scoped tokens.
      </div>

      {/* Repo / Branch / Memory-Only PAT Bar */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="md:col-span-4">
          <label htmlFor="gh-repo" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Repository (owner/repo)
          </label>
          <input
            id="gh-repo"
            type="text"
            value={repoSlug}
            onChange={(e) => setRepoSlug(e.target.value)}
            placeholder="koshtI-JI/SSC-CGL"
            className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="md:col-span-3">
          <label
            htmlFor="gh-branch"
            className="flex items-center justify-between gap-1 text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            <span className="inline-flex items-center gap-1">
              <GitBranch className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
              <span>Branch</span>
            </span>
            {branches.length > 0 && (
              <select
                aria-label="Select repository branch"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-1.5 py-0.5 font-mono text-[10px]"
              >
                {branches.map((b) => (
                  <option key={b.name} value={b.name}>
                    {b.name}
                    {b.isBlockedByStudio ? ' [LOCKED]' : ''}
                  </option>
                ))}
              </select>
            )}
          </label>
          <input
            id="gh-branch"
            type="text"
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            placeholder="repair/path-to-cgl"
            className={`mt-1 w-full rounded-lg border px-3 py-2 font-mono text-xs ${
              isMainBlocked
                ? 'border-red-400 bg-red-50/60 dark:bg-red-950/20 text-red-900 dark:text-red-200'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] text-slate-900 dark:text-slate-100'
            }`}
          />
        </div>

        <div className="md:col-span-5">
          <label
            htmlFor="gh-pat"
            className="flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            <KeyRound className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
            <span>GitHub Personal Access Token (Memory Only)</span>
          </label>
          <div className="mt-1 flex items-center gap-2">
            <div className="relative flex-1">
              <input
                id="gh-pat"
                type={showToken ? 'text' : 'password'}
                autoComplete="off"
                value={token}
                onChange={(e) => handleTokenChange(e.target.value)}
                placeholder="ghp_... (never saved to storage)"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] pl-3 pr-9 py-2 font-mono text-xs text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                aria-label={showToken ? 'Hide GitHub token' : 'Show GitHub token'}
                onClick={() => setShowToken((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                {showToken ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
            {token && (
              <button
                type="button"
                onClick={handleClearToken}
                title="Wipe PAT from session memory"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
            <button
              type="button"
              disabled={loadingTree}
              onClick={() => void handleLoadTree()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-blue-600 disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingTree ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>{loadingTree ? 'Loading...' : 'Connect & Load'}</span>
            </button>
          </div>
        </div>
      </div>

      {isMainBlocked && (
        <div className="flex items-start gap-2.5 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/35 px-3.5 py-2.5 text-xs text-red-900 dark:text-red-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Branch protection active: writes and commits to <strong>{branch}</strong> are blocked. Switch to{' '}
            <code className="font-mono font-bold">repair/path-to-cgl</code> or an <code className="font-mono font-bold">ai-dev/*</code> branch before committing.
          </span>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
            feedback.type === 'ok'
              ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-900 dark:text-emerald-200'
              : 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/35 text-red-900 dark:text-red-200'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Main Split Folder Tree + Multi-Tab Editor */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Repository Hierarchical File Tree */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1020] p-3 space-y-3 lg:col-span-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Filter repository files"
              value={treeFilter}
              onChange={(e) => setTreeFilter(e.target.value)}
              placeholder="Filter path (e.g. src/, .github/, rules)..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1020] pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="max-h-[480px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/40">
            {treeItems.length === 0 ? (
              <p className="py-12 px-3 text-center text-xs text-slate-500 dark:text-slate-400">
                Click <strong>Connect &amp; Load</strong> above to browse <code className="font-mono">{repoSlug}</code>.
              </p>
            ) : treeNodes.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No files match &ldquo;{treeFilter}&rdquo;.
              </p>
            ) : (
              renderTreeNodes(treeNodes)
            )}
          </div>
        </div>

        {/* Multi-Tab Syntax Editor, Find/Replace, Diff & Compare-and-Swap Commit */}
        <form
          onSubmit={handleCommitFile}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1020] p-4 space-y-3 lg:col-span-8 flex flex-col justify-between"
        >
          <div className="space-y-3">
            {/* Multi-file Tab Strip */}
            {openTabs.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-200 dark:border-slate-800 pb-2">
                {openTabs.map((tab) => {
                  const isActive = tab.path === activePath;
                  const isDirty = tab.content !== tab.originalContent;
                  const label = tab.path.split('/').pop() || tab.path;
                  return (
                    <div
                      key={tab.path}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-mono shrink-0 ${
                        isActive
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 font-bold'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#16213A] text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActivePath(tab.path)}
                        title={tab.path}
                        className="inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {renderFileTypeIcon(tab.language)}
                        <span>{label}</span>
                        {isDirty && (
                          <span
                            title="Unsaved changes"
                            className="h-2 w-2 rounded-full bg-amber-500"
                          />
                        )}
                      </button>
                      <button
                        type="button"
                        aria-label={`Close ${tab.path}`}
                        onClick={() => handleRequestCloseTab(tab.path)}
                        className="rounded p-0.5 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Inline Dirty Close Confirmation */}
            {pendingClosePath && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 px-3 py-2 text-xs text-amber-950 dark:text-amber-200">
                <span>
                  Discard unsaved changes in <code className="font-mono font-bold">{pendingClosePath}</code>?
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleConfirmDiscardAndClose(pendingClosePath)}
                    className="rounded bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-700 cursor-pointer"
                  >
                    Discard &amp; Close
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingClosePath(null)}
                    className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16213A] px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                  >
                    Keep Editing
                  </button>
                </div>
              </div>
            )}

            {/* Active File Header & View Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <Code2 className="h-4 w-4 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
                <span className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                  {activeTab ? activeTab.path : 'Select a file to inspect or edit'}
                </span>
                {activeTab && (
                  <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                    {LANGUAGE_BADGE_LABELS[activeTab.language]} · SHA {activeTab.sha.slice(0, 7)}
                  </span>
                )}
                {activeDiffSummary.changed && (
                  <span className="rounded bg-amber-100 dark:bg-amber-950/60 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-900 dark:text-amber-300">
                    +{activeDiffSummary.addedLines} / -{activeDiffSummary.removedLines} unsaved
                  </span>
                )}
              </div>

              {activeTab && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="inline-flex rounded-md border border-slate-300 dark:border-slate-700 overflow-hidden">
                    {(
                      [
                        { id: 'edit', label: 'Edit' },
                        { id: 'syntax', label: 'Syntax' },
                        { id: 'unified_diff', label: 'Diff' },
                        { id: 'split_diff', label: 'Side-by-Side' },
                      ] as const
                    ).map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setEditorView(mode.id)}
                        className={`px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                          editorView === mode.id
                            ? 'bg-blue-700 text-white'
                            : 'bg-slate-50 dark:bg-[#16213A] text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setFindOpen((v) => !v);
                      setTimeout(() => findInputRef.current?.focus(), 0);
                    }}
                    title="Find & Replace (Ctrl/Cmd+F)"
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-2 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Search className="h-3 w-3" aria-hidden="true" />
                    <span>Find</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleCopyActiveContent()}
                    title="Copy file buffer"
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-2 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {copiedFlag ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedFlag ? 'Copied' : 'Copy'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadActiveFile}
                    title="Download UTF-8 copy"
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-2 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Download className="h-3 w-3" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveScopedDraft}
                    title="Save scoped non-secret local draft (Ctrl/Cmd+S)"
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-2 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <span>Draft</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleOpenFile(activeTab.path, true)}
                    title="Refresh latest from repository"
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-2 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  </button>

                  {activeDiffSummary.changed && (
                    <button
                      type="button"
                      onClick={() => {
                        updateActiveTabContent(activeTab.originalContent);
                        clearScopedEditorDraft({ ...parsedTarget, path: activeTab.path });
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-2 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>Revert</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Find & Replace Toolbar */}
            {activeTab && findOpen && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1020] p-2.5 text-xs">
                <input
                  ref={findInputRef}
                  type="text"
                  aria-label="Find in file"
                  value={findQuery}
                  onChange={(e) => {
                    setFindQuery(e.target.value);
                    setActiveMatchIdx(0);
                  }}
                  placeholder="Find..."
                  className="w-36 sm:w-44 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111A2E] px-2.5 py-1 font-mono text-xs"
                />
                <input
                  type="text"
                  aria-label="Replace with"
                  value={replaceQuery}
                  onChange={(e) => setReplaceQuery(e.target.value)}
                  placeholder="Replace..."
                  className="w-36 sm:w-44 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111A2E] px-2.5 py-1 font-mono text-xs"
                />
                <label className="inline-flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={caseSensitive}
                    onChange={(e) => setCaseSensitive(e.target.checked)}
                  />
                  <span>Match Case</span>
                </label>
                <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                  {findQuery ? `${findMatches.length} match${findMatches.length === 1 ? '' : 'es'}` : ''}
                </span>
                <button
                  type="button"
                  disabled={findMatches.length === 0}
                  onClick={handleFindNext}
                  className="rounded border border-slate-300 dark:border-slate-700 px-2 py-1 text-[11px] font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
                <button
                  type="button"
                  disabled={findMatches.length === 0}
                  onClick={handleReplaceCurrent}
                  className="rounded border border-slate-300 dark:border-slate-700 px-2 py-1 text-[11px] font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Replace
                </button>
                <button
                  type="button"
                  disabled={findMatches.length === 0}
                  onClick={handleReplaceAll}
                  className="inline-flex items-center gap-1 rounded bg-blue-700 px-2 py-1 text-[11px] font-semibold text-white disabled:opacity-40 cursor-pointer"
                >
                  <Replace className="h-3 w-3" aria-hidden="true" />
                  <span>All</span>
                </button>
              </div>
            )}

            {/* Main Code Surface */}
            {loadingFile ? (
              <div className="py-16 text-center text-xs text-slate-500 dark:text-slate-400">
                Loading file from GitHub...
              </div>
            ) : !activeTab ? (
              <div className="py-16 text-center text-xs text-slate-500 dark:text-slate-400">
                Choose a repository file on the left to inspect its contents, review diffs, or commit a patch to{' '}
                <code className="font-mono">{branch}</code>.
              </div>
            ) : editorView === 'edit' ? (
              <div className="flex rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0f131b] overflow-hidden">
                <div
                  aria-hidden="true"
                  className="hidden sm:block w-11 shrink-0 select-none border-r border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-[#0B1020] py-3 pr-2 text-right font-mono text-[11px] leading-[1.625] text-slate-400 tabular-nums max-h-[380px] overflow-hidden"
                >
                  {editorLines.slice(0, 600).map((_, i) => (
                    <div key={i}>{i + 1}</div>
                  ))}
                </div>
                <textarea
                  ref={textareaRef}
                  aria-label={`Code editor for ${activeTab.path}`}
                  rows={16}
                  spellCheck={false}
                  value={activeTab.content}
                  onChange={(e) => updateActiveTabContent(e.target.value)}
                  className="w-full bg-transparent p-3 font-mono text-xs leading-relaxed text-slate-900 dark:text-slate-100 focus:outline-none"
                />
              </div>
            ) : editorView === 'syntax' ? (
              <div className="max-h-[400px] overflow-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-slate-100">
                {editorLines.slice(0, 800).map((line, i) => (
                  <div key={i} className="flex gap-3 whitespace-pre">
                    <span className="w-8 shrink-0 select-none text-right text-slate-500 tabular-nums">
                      {i + 1}
                    </span>
                    <span>
                      {tokenizeCodeLine(line, activeTab.language).map((tok, ti) => (
                        <span key={ti} className={TOKEN_CLASSES[tok.kind]}>
                          {tok.text}
                        </span>
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            ) : editorView === 'unified_diff' ? (
              <div className="max-h-[400px] overflow-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 p-3 font-mono text-[11px] leading-relaxed">
                <div className="mb-2 flex items-center gap-2 text-xs text-slate-300 font-sans">
                  <GitCompare className="h-3.5 w-3.5 text-blue-400" aria-hidden="true" />
                  <span>{buildChangeSummaryText(activeTab)}</span>
                </div>
                {unifiedDiffRows.map((row, i) => (
                  <div
                    key={i}
                    className={`flex gap-2 whitespace-pre px-1.5 ${
                      row.type === 'add'
                        ? 'bg-emerald-950/70 text-emerald-200'
                        : row.type === 'remove'
                          ? 'bg-red-950/70 text-red-200'
                          : 'text-slate-300'
                    }`}
                  >
                    <span className="w-7 shrink-0 select-none text-right text-slate-500 tabular-nums">
                      {row.oldLine ?? ''}
                    </span>
                    <span className="w-7 shrink-0 select-none text-right text-slate-500 tabular-nums">
                      {row.newLine ?? ''}
                    </span>
                    <span className="w-3 shrink-0 select-none font-bold">
                      {row.type === 'add' ? '+' : row.type === 'remove' ? '-' : ' '}
                    </span>
                    <span>{row.text || ' '}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 max-h-[400px] overflow-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 p-3 font-mono text-[11px] leading-relaxed">
                <div className="border-r border-slate-800 pr-2">
                  <div className="mb-1.5 font-sans text-[10px] font-bold uppercase text-slate-400">
                    Repository HEAD ({activeTab.sha.slice(0, 7)})
                  </div>
                  {unifiedDiffRows
                    .filter((r) => r.type !== 'add')
                    .map((row, i) => (
                      <div
                        key={i}
                        className={`flex gap-2 whitespace-pre px-1 ${
                          row.type === 'remove' ? 'bg-red-950/70 text-red-200' : 'text-slate-300'
                        }`}
                      >
                        <span className="w-7 shrink-0 text-right text-slate-500 tabular-nums">
                          {row.oldLine ?? ''}
                        </span>
                        <span>{row.text || ' '}</span>
                      </div>
                    ))}
                </div>
                <div className="pl-1">
                  <div className="mb-1.5 font-sans text-[10px] font-bold uppercase text-slate-400">
                    Working Buffer
                  </div>
                  {unifiedDiffRows
                    .filter((r) => r.type !== 'remove')
                    .map((row, i) => (
                      <div
                        key={i}
                        className={`flex gap-2 whitespace-pre px-1 ${
                          row.type === 'add' ? 'bg-emerald-950/70 text-emerald-200' : 'text-slate-300'
                        }`}
                      >
                        <span className="w-7 shrink-0 text-right text-slate-500 tabular-nums">
                          {row.newLine ?? ''}
                        </span>
                        <span>{row.text || ' '}</span>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>

          {activeTab && (
            <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-3">
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>{buildChangeSummaryText(activeTab)}</span>
                <span className="font-mono">Shortcuts: Ctrl/Cmd+F Find · Ctrl/Cmd+S Draft</span>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  type="text"
                  aria-label="Commit message"
                  value={commitMessage}
                  onChange={(e) => setCommitMessage(e.target.value)}
                  placeholder="Commit message (e.g. fix: update question schema)"
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1020] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                />
                <button
                  type="submit"
                  disabled={
                    committing ||
                    isMainBlocked ||
                    !activeDiffSummary.changed ||
                    commitMessage.trim().length < 3
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{committing ? 'Verifying SHA & Committing...' : `Commit to ${branch}`}</span>
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </section>
  );
};
