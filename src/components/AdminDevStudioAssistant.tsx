import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  Bot,
  Brain,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  GitBranch,
  Inbox,
  Lock,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  aiRunDevAssistantPrompt,
  getAiEngineStatus,
  subscribeAiEngineStatus,
  type AiEngineStatus,
} from '../lib/aiClient';
import type { SyncHealthState } from '../utils/cloudFirstSync';
import {
  DEV_AGENT_ROLES,
  PRODUCTION_DEPLOY_GATE,
  approvePatchForPr,
  authorizeBranchExecution,
  executeBoundedDevWorkflow,
  loadDevStudioWorkspaceState,
  rejectPatchProposal,
  saveDevStudioWorkspaceState,
  type DevPatchProposal,
  type DevStudioWorkspaceState,
} from '../utils/aiDevOrchestrator';
import { isProtectedBranch } from '../utils/githubCodeEditor';
import {
  computeAssistantLearningLevel,
  createProposedMemoryRecord,
  promoteMemoryRecord,
  rejectMemoryRecord,
  type MemoryVerificationStatus,
  type ProjectMemoryKind,
} from '../utils/projectBrain';
import type { LiveCodeEditorContextSnapshot } from './LiveCodeEditorPanel';

interface AdminDevStudioAssistantProps {
  adminEmail: string;
  editorContext: LiveCodeEditorContextSnapshot | null;
  pendingSyncCount: number;
  syncHealth?: SyncHealthState;
  failedOpsCount?: number;
  openReportsCount: number;
  openTicketsCount: number;
  onNotify?: (type: 'ok' | 'err', text: string) => void;
  onProposalsChange?: (proposals: DevPatchProposal[]) => void;
}

type AssistantSubTab = 'assistant' | 'inbox' | 'brain' | 'health';

export const AdminDevStudioAssistant: React.FC<AdminDevStudioAssistantProps> = ({
  adminEmail,
  editorContext,
  pendingSyncCount,
  syncHealth,
  failedOpsCount = 0,
  openReportsCount,
  openTicketsCount,
  onNotify,
  onProposalsChange,
}) => {
  const [subTab, setSubTab] = useState<AssistantSubTab>('assistant');
  const [workspace, setWorkspace] = useState<DevStudioWorkspaceState>(() =>
    loadDevStudioWorkspaceState()
  );

  // Task Runner State
  const [aiStatus, setAiStatus] = useState<AiEngineStatus>(() => getAiEngineStatus());
  const [taskInput, setTaskInput] = useState('');
  const [aiScope, setAiScope] = useState<'active_file' | 'matching_files' | 'plan_only'>('active_file');
  const [useAiProvider, setUseAiProvider] = useState<boolean>(() => getAiEngineStatus().hasKey);
  const [runningTask, setRunningTask] = useState(false);
  const [activeProposalId, setActiveProposalId] = useState<string | null>(
    () => workspace.proposals[0]?.id ?? null
  );
  const [rejectDrafts, setRejectDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    return subscribeAiEngineStatus((next) => {
      setAiStatus(next);
      if (next.hasKey) {
        setUseAiProvider(true);
      }
    });
  }, []);

  // Project Brain Filter + Manual Note State
  const [brainFilter, setBrainFilter] = useState<'all' | MemoryVerificationStatus>('all');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteSummary, setNoteSummary] = useState('');
  const [noteSourceRef, setNoteSourceRef] = useState('');
  const [noteKind, setNoteKind] = useState<ProjectMemoryKind>('admin_decision');
  const [memoryRejectReasons, setMemoryRejectReasons] = useState<Record<string, string>>({});

  const currentBranch = editorContext?.branch || 'repair/path-to-cgl';
  const branchBlocked = isProtectedBranch(currentBranch);

  const persistWorkspace = (next: DevStudioWorkspaceState) => {
    const res = saveDevStudioWorkspaceState(next);
    if (!res.saved && res.reason) {
      onNotify?.('err', res.reason);
      return false;
    }
    setWorkspace(next);
    onProposalsChange?.(next.proposals);
    return true;
  };

  const activeProposal = useMemo(
    () => workspace.proposals.find((p) => p.id === activeProposalId) ?? workspace.proposals[0] ?? null,
    [workspace.proposals, activeProposalId]
  );

  const pendingInboxCount = useMemo(
    () =>
      workspace.proposals.filter(
        (p) => p.status === 'pending_branch_auth' || p.status === 'pending_admin_approval'
      ).length,
    [workspace.proposals]
  );

  const learningProgress = useMemo(() => {
    const verifiedMemoryCount = workspace.memoryRecords.filter(
      (m) => m.verificationStatus === 'verified'
    ).length;
    const proposedMemoryCount = workspace.memoryRecords.filter(
      (m) => m.verificationStatus === 'proposed'
    ).length;
    return computeAssistantLearningLevel({
      ...workspace.metrics,
      verifiedMemoryCount,
      proposedMemoryCount,
    });
  }, [workspace.metrics, workspace.memoryRecords]);

  const filteredMemory = useMemo(() => {
    if (brainFilter === 'all') return workspace.memoryRecords;
    return workspace.memoryRecords.filter((m) => m.verificationStatus === brainFilter);
  }, [workspace.memoryRecords, brainFilter]);

  const handleRunTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskInput.trim()) {
      onNotify?.('err', 'Enter a development task or bug report first.');
      return;
    }
    setRunningTask(true);
    try {
      const proposal = await executeBoundedDevWorkflow({
        taskPrompt: taskInput,
        targetBranch: currentBranch,
        activePath: editorContext?.activePath,
        activeContent: editorContext?.activeContent,
        openPaths: editorContext?.openPaths,
        repoTreePaths: editorContext?.treePaths,
        projectMemory: workspace.memoryRecords,
        useAiProvider: useAiProvider && aiStatus.hasKey,
        aiScope,
        runAiPrompt: useAiProvider && aiStatus.hasKey ? aiRunDevAssistantPrompt : undefined,
      });

      const nextState: DevStudioWorkspaceState = {
        ...workspace,
        proposals: [proposal, ...workspace.proposals].slice(0, 25),
      };
      if (persistWorkspace(nextState)) {
        setActiveProposalId(proposal.id);
        onNotify?.(
          'ok',
          `Generated bounded plan "${proposal.title}" (${proposal.telemetry.mode === 'deterministic_plus_ai' ? proposal.telemetry.model : 'deterministic Project Brain'}).`
        );
      }
    } catch (err) {
      onNotify?.('err', err instanceof Error ? err.message : 'Failed to build bounded task plan.');
    } finally {
      setRunningTask(false);
    }
  };

  const handleAuthorizeBranch = (proposal: DevPatchProposal) => {
    try {
      const updated = authorizeBranchExecution(proposal, adminEmail);
      const next: DevStudioWorkspaceState = {
        ...workspace,
        proposals: workspace.proposals.map((p) => (p.id === updated.id ? updated : p)),
      };
      if (persistWorkspace(next)) {
        setSubTab('inbox');
        onNotify?.('ok', `Branch run authorized on "${updated.targetBranch}" and queued in Approval Inbox.`);
      }
    } catch (err) {
      onNotify?.('err', err instanceof Error ? err.message : 'Branch authorization failed.');
    }
  };

  const handleApproveForPr = (proposal: DevPatchProposal) => {
    try {
      const updated = approvePatchForPr(proposal, adminEmail);
      const lesson = createProposedMemoryRecord({
        kind: 'completed_task',
        title: `Approved PR Plan: ${updated.title}`,
        summary: `Approved for ${updated.targetBranch}. Affected files: ${updated.affectedFiles.join(', ')}.`,
        sourceRef: updated.affectedFiles[0] || 'dev-studio',
        tags: ['approved-pr', updated.taskCategory],
      });
      const verifiedLesson = promoteMemoryRecord(lesson, adminEmail);
      const next: DevStudioWorkspaceState = {
        ...workspace,
        proposals: workspace.proposals.map((p) => (p.id === updated.id ? updated : p)),
        memoryRecords: [verifiedLesson, ...workspace.memoryRecords],
        metrics: {
          ...workspace.metrics,
          verifiedTasksCount: workspace.metrics.verifiedTasksCount + 1,
          acceptedProposalsCount: workspace.metrics.acceptedProposalsCount + 1,
          securityChecksPassedCount: workspace.metrics.securityChecksPassedCount + 1,
        },
      };
      if (persistWorkspace(next)) {
        onNotify?.(
          'ok',
          `Approved "${updated.title}" for PR on ${updated.targetBranch}. Production deploy remains locked.`
        );
      }
    } catch (err) {
      onNotify?.('err', err instanceof Error ? err.message : 'PR approval blocked.');
    }
  };

  const handleRejectProposal = (proposal: DevPatchProposal) => {
    const reason = (rejectDrafts[proposal.id] ?? '').trim();
    try {
      const { proposal: rejected, rejectedMemory } = rejectPatchProposal(
        proposal,
        reason,
        adminEmail
      );
      const next: DevStudioWorkspaceState = {
        ...workspace,
        proposals: workspace.proposals.map((p) => (p.id === rejected.id ? rejected : p)),
        memoryRecords: [rejectedMemory, ...workspace.memoryRecords],
        metrics: {
          ...workspace.metrics,
          rejectedProposalsCount: workspace.metrics.rejectedProposalsCount + 1,
        },
      };
      if (persistWorkspace(next)) {
        onNotify?.('ok', `Rejected proposal and logged rejected memory entry for Project Brain.`);
      }
    } catch (err) {
      onNotify?.('err', err instanceof Error ? err.message : 'Enter a rejection reason (min 3 chars).');
    }
  };

  const handleAddMemoryNote = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const proposed = createProposedMemoryRecord({
        kind: noteKind,
        title: noteTitle,
        summary: noteSummary,
        sourceRef: noteSourceRef || editorContext?.activePath || 'admin-manual-note',
        tags: ['admin-note', noteKind],
      });
      const next: DevStudioWorkspaceState = {
        ...workspace,
        memoryRecords: [proposed, ...workspace.memoryRecords],
      };
      if (persistWorkspace(next)) {
        setNoteTitle('');
        setNoteSummary('');
        setNoteSourceRef('');
        onNotify?.('ok', 'Added proposed Project Brain entry (requires explicit Admin Verify to promote).');
      }
    } catch (err) {
      onNotify?.('err', err instanceof Error ? err.message : 'Failed to save memory note.');
    }
  };

  const handleVerifyMemory = (id: string) => {
    const target = workspace.memoryRecords.find((m) => m.id === id);
    if (!target) return;
    try {
      const promoted = promoteMemoryRecord(target, adminEmail);
      const next: DevStudioWorkspaceState = {
        ...workspace,
        memoryRecords: workspace.memoryRecords.map((m) => (m.id === id ? promoted : m)),
      };
      persistWorkspace(next);
      onNotify?.('ok', `Verified memory record "${promoted.title}".`);
    } catch (err) {
      onNotify?.('err', err instanceof Error ? err.message : 'Verification failed.');
    }
  };

  const handleRejectMemory = (id: string) => {
    const target = workspace.memoryRecords.find((m) => m.id === id);
    if (!target) return;
    const reason = (memoryRejectReasons[id] ?? 'Marked inaccurate by Admin review').trim();
    try {
      const rejected = rejectMemoryRecord(target, reason, adminEmail);
      const next: DevStudioWorkspaceState = {
        ...workspace,
        memoryRecords: workspace.memoryRecords.map((m) => (m.id === id ? rejected : m)),
      };
      persistWorkspace(next);
      onNotify?.('ok', `Rejected memory record "${rejected.title}".`);
    } catch (err) {
      onNotify?.('err', err instanceof Error ? err.message : 'Rejection failed.');
    }
  };

  return (
    <section
      aria-label="AI Developer Assistant and Project Brain"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-5"
    >
      {/* Header + Sub-Navigation */}
      <div className="flex flex-col gap-3 border-b border-slate-200 dark:border-slate-800 pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-2.5">
          <Bot className="mt-0.5 h-5 w-5 shrink-0 text-blue-700 dark:text-blue-400" aria-hidden="true" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                AI Developer Assistant, Bounded Agents &amp; Project Brain
              </h2>
              <span className="rounded bg-blue-100 dark:bg-blue-950/60 px-2 py-0.5 font-mono text-[10px] font-bold text-blue-800 dark:text-blue-300">
                Level: {learningProgress.level}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Retrieval-first Project Brain + 7 bounded specialist roles · Target branch:{' '}
              <span className="font-mono font-semibold">{currentBranch}</span>
              {editorContext?.activePath ? ` · Active file: ${editorContext.activePath}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Dev Studio Assistant Views">
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'assistant'}
            onClick={() => setSubTab('assistant')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              subTab === 'assistant'
                ? 'bg-slate-900 text-white dark:bg-blue-700'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1020] text-slate-700 dark:text-slate-300'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>AI Task &amp; Agents</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'inbox'}
            onClick={() => setSubTab('inbox')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              subTab === 'inbox'
                ? 'bg-slate-900 text-white dark:bg-blue-700'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1020] text-slate-700 dark:text-slate-300'
            }`}
          >
            <Inbox className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Approval Inbox ({pendingInboxCount})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'brain'}
            onClick={() => setSubTab('brain')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              subTab === 'brain'
                ? 'bg-slate-900 text-white dark:bg-blue-700'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1020] text-slate-700 dark:text-slate-300'
            }`}
          >
            <Brain className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Project Brain ({workspace.memoryRecords.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'health'}
            onClick={() => setSubTab('health')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              subTab === 'health'
                ? 'bg-slate-900 text-white dark:bg-blue-700'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1020] text-slate-700 dark:text-slate-300'
            }`}
          >
            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Health Monitor</span>
          </button>
        </div>
      </div>

      {/* Honest Boundary Banner */}
      <div className="rounded-lg border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/20 px-3.5 py-2.5 text-[11px] text-amber-950 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong>Governance Boundary:</strong> Owner-token authorized only. AI suggestions remain{' '}
          <code className="font-mono">proposed</code> until Admin verification;{' '}
          <code className="font-mono">main</code> commits, auto-merge, and production deployment remain locked.
        </span>
        <span className="inline-flex items-center gap-1 font-mono font-semibold text-red-700 dark:text-red-300">
          <Lock className="h-3 w-3" aria-hidden="true" />
          <span>{PRODUCTION_DEPLOY_GATE.label}</span>
        </span>
      </div>

      {/* SUB-TAB 1: AI TASK & BOUNDED AGENTS */}
      {subTab === 'assistant' && (
        <div className="space-y-5">
          <form onSubmit={handleRunTask} className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1020] p-4">
            <label htmlFor="dev-assistant-task" className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
              Engineering Task / Bug Report / Feature Specification
            </label>
            <textarea
              id="dev-assistant-task"
              rows={3}
              value={taskInput}
              onChange={(e) => setTaskInput(e.target.value)}
              placeholder="Example: Audit leaderboard avatar photo join for missing photoURL fallback and verify weighted accuracy unit tests..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1020] p-2.5 text-xs text-slate-900 dark:text-slate-100"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                  <span className="font-semibold">Context Scope:</span>
                  <select
                    aria-label="Assistant Context Scope"
                    value={aiScope}
                    onChange={(e) =>
                      setAiScope(e.target.value as 'active_file' | 'matching_files' | 'plan_only')
                    }
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-2.5 py-1 text-xs"
                  >
                    <option value="active_file">Project Brain + Active File (Redacted)</option>
                    <option value="matching_files">Project Brain + Matching Repo Paths</option>
                    <option value="plan_only">Project Brain Only (Minimal Tokens)</option>
                  </select>
                </label>

                <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useAiProvider}
                    disabled={!aiStatus.hasKey}
                    onChange={(e) => setUseAiProvider(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>
                    Use Configured AI ({aiStatus.hasKey ? `${aiStatus.provider} · ${aiStatus.configuredModel}` : 'No AI Key — Deterministic Mode'})
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={runningTask}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{runningTask ? 'Running Bounded Workflow...' : 'Generate Plan & Bounded Review'}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Secrets/tokens are scrubbed via <code className="font-mono">redactSensitiveStrings</code> before external calls. AI inference consumes configured API quota; deterministic Project Brain runs locally first.
            </p>
          </form>

          {activeProposal && (
            <div className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1020] p-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                      {activeProposal.title}
                    </h3>
                    <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-slate-700 dark:text-slate-300">
                      {activeProposal.taskCategory} · risk:{activeProposal.riskLevel}
                    </span>
                    <span className="rounded bg-blue-100 dark:bg-blue-950/60 px-2 py-0.5 font-mono text-[10px] font-bold text-blue-800 dark:text-blue-300">
                      {activeProposal.status}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    Branch: {activeProposal.targetBranch} · Provider: {activeProposal.telemetry.provider} ({activeProposal.telemetry.model}) · Latency: {activeProposal.telemetry.latencyMs}ms · Est. tokens: {activeProposal.telemetry.approxTokens}
                  </p>
                </div>

                {!activeProposal.branchAuthorized && (
                  <button
                    type="button"
                    disabled={branchBlocked}
                    onClick={() => handleAuthorizeBranch(activeProposal)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                  >
                    <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {branchBlocked
                        ? 'Switch Off Protected Main Branch First'
                        : `Authorize Branch Run (${activeProposal.targetBranch})`}
                    </span>
                  </button>
                )}
              </div>

              {activeProposal.clarificationQuestion && (
                <div className="rounded-lg border border-blue-200 dark:border-blue-800/60 bg-blue-50 dark:bg-blue-950/25 p-2.5 text-xs text-blue-900 dark:text-blue-200">
                  <strong>Clarification Note:</strong> {activeProposal.clarificationQuestion}
                </div>
              )}

              {/* Visible Operational Activity Trace (never hidden chain-of-thought) */}
              <div className="space-y-1.5">
                <h4 className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Visible Workflow Activity
                </h4>
                <ol className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                  {activeProposal.activityTrace.map((ev, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-0.5 font-mono text-[10px] uppercase text-blue-700 dark:text-blue-400">
                        [{ev.phase}]
                      </span>
                      <span>{ev.message}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Plan, Affected Files, Tests, Rollback */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-1.5">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    Written Implementation Plan
                  </h4>
                  <ol className="list-decimal pl-4 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                    {activeProposal.planSteps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-1.5 text-xs">
                  <h4 className="font-bold text-slate-900 dark:text-slate-100">
                    Scope, Tests &amp; Rollback Strategy
                  </h4>
                  <p className="text-slate-700 dark:text-slate-300">
                    <strong>Affected files:</strong>{' '}
                    <span className="font-mono">{activeProposal.affectedFiles.join(', ')}</span>
                  </p>
                  <p className="text-slate-700 dark:text-slate-300">
                    <strong>Proposed tests:</strong> {activeProposal.proposedTests.join('; ')}
                  </p>
                  <p className="text-slate-700 dark:text-slate-300">
                    <strong>Rollback:</strong> <span className="font-mono">{activeProposal.rollbackStrategy}</span>
                  </p>
                </div>
              </div>

              {/* 7 Bounded Logical Roles */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Bounded Specialist Roles (Shared Provider Coordinator)
                  </h4>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {DEV_AGENT_ROLES[0].honestyNote}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {activeProposal.agentOutputs.map((agent) => (
                    <div
                      key={agent.roleId}
                      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1020] p-2.5 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {agent.label}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                            agent.riskFlag === 'blocker'
                              ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                              : agent.riskFlag === 'attention'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          }`}
                        >
                          {agent.riskFlag}
                        </span>
                      </div>
                      <ul className="space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                        {agent.findings.map((f, idx) => (
                          <li key={idx}>• {f}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: APPROVAL INBOX */}
      {subTab === 'inbox' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1020] px-4 py-3 text-xs">
            <span className="text-slate-700 dark:text-slate-300">
              Separate permissions: <strong>Branch Auth</strong> {'->'} <strong>Approve Patch for PR</strong> {'->'}{' '}
              <strong>Owner Production Release (Disabled Here)</strong>
            </span>
            <button
              type="button"
              disabled
              title={PRODUCTION_DEPLOY_GATE.reason}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-3 py-1.5 text-xs font-semibold text-red-700 dark:text-red-300 opacity-75 cursor-not-allowed"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{PRODUCTION_DEPLOY_GATE.label}</span>
            </button>
          </div>

          {workspace.proposals.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No Dev Studio proposals queued yet. Submit a task in AI Task &amp; Agents to generate a plan and review package.
            </p>
          ) : (
            <div className="space-y-3">
              {workspace.proposals.map((prop) => (
                <article
                  key={prop.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1020] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                          {prop.title}
                        </h3>
                        <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-mono text-[10px] font-bold uppercase">
                          {prop.status}
                        </span>
                        <span className="rounded bg-amber-100 dark:bg-amber-950/50 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-800 dark:text-amber-300">
                          Risk: {prop.riskLevel}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                        {prop.whyNeeded} · Target branch: <code className="font-mono">{prop.targetBranch}</code>
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2 text-xs text-slate-700 dark:text-slate-300 sm:grid-cols-2">
                    <div>
                      <strong>Affected files:</strong>{' '}
                      <span className="font-mono">{prop.affectedFiles.join(', ')}</span>
                    </div>
                    <div>
                      <strong>Test evidence:</strong> {prop.testEvidence}
                    </div>
                    <div>
                      <strong>Security impact:</strong> {prop.securityImpact}
                    </div>
                    <div>
                      <strong>Performance impact:</strong> {prop.performanceImpact}
                    </div>
                  </div>

                  {prop.status === 'pending_branch_auth' && (
                    <button
                      type="button"
                      onClick={() => handleAuthorizeBranch(prop)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
                    >
                      <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Authorize Branch Run ({prop.targetBranch})</span>
                    </button>
                  )}

                  {prop.status === 'pending_admin_approval' && (
                    <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center">
                      <button
                        type="button"
                        onClick={() => handleApproveForPr(prop)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                      >
                        <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Approve Patch for PR</span>
                      </button>
                      <input
                        type="text"
                        aria-label={`Rejection reason for ${prop.title}`}
                        value={rejectDrafts[prop.id] ?? ''}
                        onChange={(e) =>
                          setRejectDrafts((prev) => ({ ...prev, [prop.id]: e.target.value }))
                        }
                        placeholder="Rejection reason (logged to Project Brain)"
                        className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1020] px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleRejectProposal(prop)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-300 dark:border-red-800 px-3.5 py-2 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Reject with Reason</span>
                      </button>
                    </div>
                  )}

                  {prop.status === 'approved_for_pr' && (
                    <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      Approved for PR by {prop.approvedBy} · Production deploy stays disabled until owner release review.
                    </p>
                  )}

                  {prop.status === 'rejected' && (
                    <p className="text-xs font-medium text-red-700 dark:text-red-300">
                      Rejected: {prop.rejectionReason}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: PROJECT BRAIN & LEARNING LEVELS */}
      {subTab === 'brain' && (
        <div className="space-y-5">
          {/* Learning Level Card */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1020] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    Verified-Work Learning Level: {learningProgress.level}
                    {learningProgress.nextLevel ? ` -> Next: ${learningProgress.nextLevel}` : ' (Top Tier)'}
                  </h3>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    {learningProgress.criteriaSummary}
                  </p>
                </div>
              </div>
              <span className="font-mono text-sm font-bold text-blue-700 dark:text-blue-400">
                {learningProgress.progressPercent}%
              </span>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full bg-blue-700 transition-all"
                style={{ width: `${learningProgress.progressPercent}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
              <div className="rounded-lg bg-slate-50 dark:bg-[#0B1020] p-2">
                <div className="text-[10px] text-slate-500">Verified Tasks</div>
                <div className="font-mono font-bold">{learningProgress.metrics.verifiedTasksCount}</div>
              </div>
              <div className="rounded-lg bg-slate-50 dark:bg-[#0B1020] p-2">
                <div className="text-[10px] text-slate-500">Test Files / Regressions</div>
                <div className="font-mono font-bold">
                  {learningProgress.metrics.testsAddedCount} / {learningProgress.metrics.regressionsCaughtCount}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 dark:bg-[#0B1020] p-2">
                <div className="text-[10px] text-slate-500">Accepted / Rejected</div>
                <div className="font-mono font-bold">
                  {learningProgress.metrics.acceptedProposalsCount} / {learningProgress.metrics.rejectedProposalsCount}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 dark:bg-[#0B1020] p-2">
                <div className="text-[10px] text-slate-500">Verified / Proposed Memory</div>
                <div className="font-mono font-bold">
                  {learningProgress.metrics.verifiedMemoryCount} / {learningProgress.metrics.proposedMemoryCount}
                </div>
              </div>
            </div>

            <p className="text-[11px] text-amber-800 dark:text-amber-300">
              {learningProgress.disclaimer}
            </p>
          </div>

          {/* Add Scoped Proposed Memory Note */}
          <form
            onSubmit={handleAddMemoryNote}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1020] p-4 space-y-3"
          >
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Propose Project Memory Record (No Credentials/PII)
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <select
                aria-label="Memory record kind"
                value={noteKind}
                onChange={(e) => setNoteKind(e.target.value as ProjectMemoryKind)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1020] px-2.5 py-2 text-xs"
              >
                <option value="admin_decision">Admin Decision</option>
                <option value="architecture">Architecture</option>
                <option value="known_bug">Known Bug</option>
                <option value="regression_lesson">Regression Lesson</option>
                <option value="coding_standard">Coding Standard</option>
                <option value="unresolved_question">Unresolved Question</option>
              </select>
              <input
                type="text"
                aria-label="Memory title"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Title (short factual summary)"
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1020] px-3 py-2 text-xs"
              />
              <input
                type="text"
                aria-label="Source file or commit reference"
                value={noteSourceRef}
                onChange={(e) => setNoteSourceRef(e.target.value)}
                placeholder="Source ref (e.g. src/utils/examEngine.ts)"
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1020] px-3 py-2 text-xs font-mono"
              />
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                aria-label="Memory summary"
                value={noteSummary}
                onChange={(e) => setNoteSummary(e.target.value)}
                placeholder="Root cause, rule constraint, or verified behavior..."
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1020] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900 dark:bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add as Proposed</span>
              </button>
            </div>
          </form>

          {/* Memory Explorer */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'verified', 'proposed', 'rejected'] as const).map((statusKey) => (
                <button
                  key={statusKey}
                  type="button"
                  onClick={() => setBrainFilter(statusKey)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize cursor-pointer ${
                    brainFilter === statusKey
                      ? 'bg-slate-900 text-white dark:bg-blue-700'
                      : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1020] text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {statusKey}
                </button>
              ))}
            </div>

            <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
              {filteredMemory.map((rec) => (
                <article
                  key={rec.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1020] p-3.5 space-y-1.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-slate-100">{rec.title}</span>
                      <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[10px]">
                        {rec.kind} · v{rec.version}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          rec.verificationStatus === 'verified'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : rec.verificationStatus === 'rejected'
                              ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        }`}
                      >
                        {rec.verificationStatus}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-slate-500">{rec.sourceRef}</span>
                  </div>

                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{rec.summary}</p>
                  {rec.failureSignature && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      <strong>Regression:</strong> {rec.failureSignature} · <strong>Test:</strong>{' '}
                      <code className="font-mono">{rec.regressionTestRef}</code>
                    </p>
                  )}
                  {rec.rejectionReason && (
                    <p className="text-[11px] text-red-700 dark:text-red-300">
                      <strong>Rejection Reason:</strong> {rec.rejectionReason}
                    </p>
                  )}

                  {rec.verificationStatus === 'proposed' && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleVerifyMemory(rec.id)}
                        className="inline-flex items-center gap-1 rounded bg-emerald-700 hover:bg-emerald-800 px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                      >
                        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        <span>Admin Verify</span>
                      </button>
                      <input
                        type="text"
                        aria-label={`Reject reason for ${rec.title}`}
                        value={memoryRejectReasons[rec.id] ?? ''}
                        onChange={(e) =>
                          setMemoryRejectReasons((prev) => ({ ...prev, [rec.id]: e.target.value }))
                        }
                        placeholder="Reason if rejecting..."
                        className="rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1020] px-2 py-1 text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => handleRejectMemory(rec.id)}
                        className="inline-flex items-center gap-1 rounded border border-red-300 dark:border-red-800 px-2.5 py-1 text-[11px] font-semibold text-red-700 dark:text-red-300 cursor-pointer"
                      >
                        <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                        <span>Reject</span>
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: BACKGROUND HEALTH MONITOR */}
      {subTab === 'health' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1020] p-3.5">
              <div className="text-[11px] text-slate-500">Sync &amp; Queue Health</div>
              <div className="mt-1 font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                {syncHealth?.status ?? (pendingSyncCount > 0 ? 'pending' : 'synced')}
              </div>
              <div className="text-[11px] font-mono text-slate-500">
                {pendingSyncCount} pending · {failedOpsCount} failed
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1020] p-3.5">
              <div className="text-[11px] text-slate-500">Active Dev Branch</div>
              <div className="mt-1 font-mono text-sm font-bold text-blue-700 dark:text-blue-400">
                {currentBranch}
              </div>
              <div className="text-[11px] text-slate-500">Protected main/master locked</div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1020] p-3.5">
              <div className="text-[11px] text-slate-500">Open Cohort Queue</div>
              <div className="mt-1 font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                {openReportsCount} reports · {openTicketsCount} tickets
              </div>
              <div className="text-[11px] text-slate-500">{pendingInboxCount} AI proposals pending</div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1020] p-3.5">
              <div className="text-[11px] text-slate-500">GitHub Actions Runner</div>
              <div className="mt-1 font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                Daily Schedule + Dispatch
              </div>
              <div className="text-[11px] text-slate-500">Runs on schedule only (no 24/7 loop)</div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1020] p-4 space-y-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
              <Clock className="h-4 w-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
              <span>Scheduled &amp; On-Demand Health Workflows (Truthful Scope)</span>
            </div>
            <ul className="space-y-1 text-slate-700 dark:text-slate-300">
              <li>
                <CheckCircle2 className="mr-1.5 inline h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                <code className="font-mono">.github/workflows/health-check.yml</code> — Conservative daily cron (<code className="font-mono">0 3 * * *</code>) &amp; manual dispatch running tests, TypeScript lint, Firestore security rules lint, and dual Vite builds with report artifacts.
              </li>
              <li>
                <CheckCircle2 className="mr-1.5 inline h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                <code className="font-mono">.github/workflows/dev-task-verify.yml</code> — Manual dispatch targeting non-main branches only (explicitly blocks <code className="font-mono">main</code>/<code className="font-mono">master</code>; AI review step stays skipped unless owner adds a GitHub Actions secret).
              </li>
              <li>
                <AlertTriangle className="mr-1.5 inline h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                GitHub Actions runs strictly on schedule/demand under repository workflow quotas — not continuous 24/7 autonomous background thinking. No workflow auto-merges or deploys to <code className="font-mono">gh-pages</code>.
              </li>
            </ul>
          </div>
        </div>
      )}
    </section>
  );
};
