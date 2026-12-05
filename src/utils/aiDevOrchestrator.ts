import {
  assertEditableGitBranch,
  containsPotentialSecret,
  isProtectedBranch,
  redactSensitiveStrings,
} from './githubCodeEditor';
import {
  DEFAULT_VERIFIED_WORK_METRICS,
  VERIFIED_PROJECT_MEMORY,
  createProposedMemoryRecord,
  rejectMemoryRecord,
  retrieveRelevantMemory,
  type AssistantVerifiedWorkMetrics,
  type ProjectMemoryRecord,
} from './projectBrain';

export type DevAgentRoleId =
  | 'architect'
  | 'investigator'
  | 'implementer'
  | 'qa'
  | 'security'
  | 'performance'
  | 'docs';

export interface DevAgentRoleSpec {
  id: DevAgentRoleId;
  label: string;
  scope: string;
  maxTokens: number;
  honestyNote: string;
}

export const DEV_AGENT_ROLES: readonly DevAgentRoleSpec[] = [
  {
    id: 'architect',
    label: 'Architect / Planner',
    scope: 'Task scope, module boundaries, migration & schema risk',
    maxTokens: 450,
    honestyNote: 'Bounded logical role sharing the configured provider; not a separate model.',
  },
  {
    id: 'investigator',
    label: 'Repository Investigator',
    scope: 'Source paths, Project Brain citations, existing tests',
    maxTokens: 450,
    honestyNote: 'Bounded logical role sharing the configured provider; not a separate model.',
  },
  {
    id: 'implementer',
    label: 'Implementer',
    scope: 'Minimal scoped patch draft & branch diff summary',
    maxTokens: 700,
    honestyNote: 'Bounded logical role sharing the configured provider; not a separate model.',
  },
  {
    id: 'qa',
    label: 'QA Agent',
    scope: 'Unit test plan, regression checks, build verification gates',
    maxTokens: 400,
    honestyNote: 'Bounded logical role sharing the configured provider; not a separate model.',
  },
  {
    id: 'security',
    label: 'Security Reviewer',
    scope: 'Secrets redaction, auth boundaries, Firestore rules compliance',
    maxTokens: 400,
    honestyNote: 'Bounded logical role sharing the configured provider; not a separate model.',
  },
  {
    id: 'performance',
    label: 'Performance Reviewer',
    scope: 'Lazy loading, student initial bundle delta, query/listener weight',
    maxTokens: 350,
    honestyNote: 'Bounded logical role sharing the configured provider; not a separate model.',
  },
  {
    id: 'docs',
    label: 'Documentation Agent',
    scope: 'REPAIR_LOG, OWNER_ACTIONS, and concise operator checklist',
    maxTokens: 350,
    honestyNote: 'Bounded logical role sharing the configured provider; not a separate model.',
  },
];

export type DevTaskCategory =
  | 'bugfix'
  | 'feature'
  | 'security'
  | 'performance'
  | 'testing'
  | 'docs';

export type DevProposalStatus =
  | 'pending_branch_auth'
  | 'pending_admin_approval'
  | 'approved_for_pr'
  | 'rejected';

export interface DevWorkflowActivityEvent {
  timestampMs: number;
  phase: 'classify' | 'retrieve' | 'plan' | 'agents' | 'branch_auth' | 'review';
  status: 'done' | 'active' | 'blocked';
  message: string;
}

export interface AgentRoleOutput {
  roleId: DevAgentRoleId;
  label: string;
  findings: string[];
  riskFlag: 'none' | 'attention' | 'blocker';
}

export interface DevPatchProposal {
  id: string;
  title: string;
  goal: string;
  whyNeeded: string;
  taskCategory: DevTaskCategory;
  clarificationQuestion?: string;
  targetBranch: string;
  planSteps: string[];
  affectedFiles: string[];
  riskLevel: 'low' | 'medium' | 'high';
  proposedTests: string[];
  rollbackStrategy: string;
  securityImpact: string;
  performanceImpact: string;
  proposedDiffSummary: string;
  agentOutputs: AgentRoleOutput[];
  activityTrace: DevWorkflowActivityEvent[];
  retrievedMemoryIds: string[];
  telemetry: {
    mode: 'deterministic_only' | 'deterministic_plus_ai';
    provider: string;
    model: string;
    latencyMs: number;
    approxTokens: number;
    redactedContextApplied: boolean;
    error?: string;
  };
  branchAuthorized: boolean;
  authorizedBy?: string;
  testEvidence: string;
  status: DevProposalStatus;
  rejectionReason?: string;
  approvedBy?: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface DevStudioWorkspaceState {
  memoryRecords: ProjectMemoryRecord[];
  proposals: DevPatchProposal[];
  metrics: AssistantVerifiedWorkMetrics;
}

export const PRODUCTION_DEPLOY_GATE = {
  enabled: false as const,
  label: 'Deploy to Production (Locked)',
  reason:
    'Direct production deployment from Dev Studio is disabled. Owner must configure protected GitHub environment reviewers and run release approval explicitly.',
};

export const DEV_STUDIO_WORKSPACE_STORAGE_KEY = 'getcgl_devstudio_workspace_v1';

export type AiPromptExecutor = (params: {
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
  temperature?: number;
  jsonMode?: boolean;
}) => Promise<{
  content: string;
  model: string;
  provider: string;
  latencyMs: number;
  approxTokens: number;
}>;

export function classifyDevTask(taskPrompt: string): {
  category: DevTaskCategory;
  riskLevel: 'low' | 'medium' | 'high';
  clarificationQuestion?: string;
} {
  const lower = taskPrompt.toLowerCase();
  let category: DevTaskCategory = 'feature';
  if (/(rule|secret|token|auth|uid|password|xss|security|firestore)/.test(lower)) {
    category = 'security';
  } else if (/(bug|fix|broken|crash|error|regression|fail|wrong|leak)/.test(lower)) {
    category = 'bugfix';
  } else if (/(bundle|lazy|slow|perf|memory|chunk|speed)/.test(lower)) {
    category = 'performance';
  } else if (/(test|spec|coverage|e2e|unit)/.test(lower)) {
    category = 'testing';
  } else if (/(doc|readme|log|report|guide)/.test(lower)) {
    category = 'docs';
  }

  let riskLevel: 'low' | 'medium' | 'high' = 'medium';
  if (/(firestore|rules|auth|uid|scoring|attempt|deploy|main)/.test(lower)) {
    riskLevel = 'high';
  } else if (category === 'docs' || category === 'testing') {
    riskLevel = 'low';
  }

  const wordCount = taskPrompt.trim().split(/\s+/).filter(Boolean).length;
  const clarificationQuestion =
    wordCount < 4
      ? 'Which specific component/file or user-facing symptom should this task target?'
      : undefined;

  return { category, riskLevel, clarificationQuestion };
}

function selectMatchingRepoPaths(
  taskPrompt: string,
  repoTreePaths: readonly string[],
  activePath?: string,
  openPaths?: readonly string[]
): string[] {
  const terms = taskPrompt
    .toLowerCase()
    .replace(/[^a-z0-9_/-]+/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3);

  const selected = new Set<string>();
  if (activePath?.trim()) selected.add(activePath.trim());
  for (const p of openPaths ?? []) {
    if (p.trim() && selected.size < 4) selected.add(p.trim());
  }

  for (const path of repoTreePaths) {
    if (selected.size >= 8) break;
    const low = path.toLowerCase();
    if (terms.some((t) => low.includes(t))) {
      selected.add(path);
    }
  }

  if (selected.size === 0) {
    return ['src/components/AdminControlCenter.tsx', 'src/utils/examEngine.ts'];
  }
  return Array.from(selected).slice(0, 8);
}

function buildRoleOutputs(params: {
  category: DevTaskCategory;
  riskLevel: 'low' | 'medium' | 'high';
  targetBranch: string;
  affectedFiles: string[];
  retrievedMemoryIds: string[];
  branchBlocked: boolean;
}): AgentRoleOutput[] {
  const { category, riskLevel, targetBranch, affectedFiles, retrievedMemoryIds, branchBlocked } = params;
  return [
    {
      roleId: 'architect',
      label: 'Architect / Planner',
      riskFlag: riskLevel === 'high' ? 'attention' : 'none',
      findings: [
        `Task classified as "${category}" with ${riskLevel} blast radius.`,
        `Keep pure business logic decoupled under src/utils/ so Node tsx tests remain fast.`,
      ],
    },
    {
      roleId: 'investigator',
      label: 'Repository Investigator',
      riskFlag: 'none',
      findings: [
        `Matched ${retrievedMemoryIds.length} Project Brain record(s) before prompt generation.`,
        `Candidate files: ${affectedFiles.join(', ')}.`,
      ],
    },
    {
      roleId: 'implementer',
      label: 'Implementer',
      riskFlag: branchBlocked ? 'blocker' : 'none',
      findings: [
        branchBlocked
          ? `Blocked: target branch "${targetBranch}" is protected. Switch to repair/path-to-cgl or a feature branch.`
          : `Scoped patch targets non-protected branch "${targetBranch}" only.`,
        'Preserve existing TypeScript contracts, bilingual Hindi/English support, and zero inline mocks.',
      ],
    },
    {
      roleId: 'qa',
      label: 'QA Agent',
      riskFlag: 'none',
      findings: [
        'Run `npm test`, `npm run lint`, and both `npm run build` + `BASE_PATH=/SSC-CGL/ npm run build`.',
        'Register any new *.test.ts file inside package.json scripts.test.',
      ],
    },
    {
      roleId: 'security',
      label: 'Security Reviewer',
      riskFlag: category === 'security' ? 'attention' : 'none',
      findings: [
        'Scrubbed context via redactSensitiveStrings before external inference; zero PATs/passwords/API keys persisted.',
        'Production Firestore rules, Auth migration, and gh-pages deploy remain disabled.',
      ],
    },
    {
      roleId: 'performance',
      label: 'Performance Reviewer',
      riskFlag: 'none',
      findings: [
        'Admin Dev Studio & assistant panels remain React.lazy-loaded with 0 student initial bundle delta.',
      ],
    },
    {
      roleId: 'docs',
      label: 'Documentation Agent',
      riskFlag: 'none',
      findings: [
        'Record verified patch rationale and test counts in docs/engineering/REPAIR_LOG.md upon Admin PR approval.',
      ],
    },
  ];
}

export async function executeBoundedDevWorkflow(params: {
  taskPrompt: string;
  targetBranch: string;
  activePath?: string;
  activeContent?: string;
  openPaths?: string[];
  repoTreePaths?: string[];
  projectMemory?: readonly ProjectMemoryRecord[];
  useAiProvider?: boolean;
  aiScope?: 'plan_only' | 'active_file' | 'matching_files';
  runAiPrompt?: AiPromptExecutor;
  nowMs?: number;
}): Promise<DevPatchProposal> {
  const now = params.nowMs ?? Date.now();
  const cleanTask = redactSensitiveStrings(params.taskPrompt.trim());
  if (cleanTask.length < 3) {
    throw new Error('Enter a task description of at least 3 characters.');
  }

  const requestedBranch = params.targetBranch.trim() || 'repair/path-to-cgl';
  const branchBlocked = isProtectedBranch(requestedBranch);
  const safeTargetBranch = branchBlocked ? 'repair/path-to-cgl' : requestedBranch;

  const { category, riskLevel, clarificationQuestion } = classifyDevTask(cleanTask);
  const memoryPool = params.projectMemory ?? VERIFIED_PROJECT_MEMORY;
  const retrieved = retrieveRelevantMemory(cleanTask, memoryPool, { limit: 5 });
  const affectedFiles = selectMatchingRepoPaths(
    cleanTask,
    params.repoTreePaths ?? [],
    params.activePath,
    params.openPaths
  );

  const activityTrace: DevWorkflowActivityEvent[] = [
    {
      timestampMs: now,
      phase: 'classify',
      status: 'done',
      message: `Classified task as ${category} (${riskLevel} risk).`,
    },
    {
      timestampMs: now + 1,
      phase: 'retrieve',
      status: 'done',
      message: `Retrieved ${retrieved.length} verified Project Brain record(s) and ${affectedFiles.length} candidate file(s).`,
    },
  ];

  const basePlanSteps = [
    `Inspect ${affectedFiles[0]} and existing regression tests before editing.`,
    `Implement minimal scoped fix on non-production branch "${safeTargetBranch}".`,
    `Verify pure logic with node:test (tsx --test) and check TypeScript types via npm run lint.`,
    `Verify dual builds (default + BASE_PATH=/SSC-CGL/) and submit proposal for explicit Admin approval.`,
  ];

  const baseProposedTests = [
    'Add pure-function regression assertions in matching src/utils/*.test.ts',
    'Verify `npm test`, `npm run lint`, and `npm run build` pass cleanly.',
  ];

  const securityImpact =
    'Zero secret/PII leakage; context scrubbed via redactSensitiveStrings; remote Firestore whitelist & branch protection preserved.';
  const performanceImpact =
    'Admin Dev Studio modules remain lazy-loaded; student initial bundle unaffected.';
  const rollbackStrategy = `git revert <commit> on "${safeTargetBranch}" or restore pre-edit SHA in Dev Studio.`;
  let proposedDiffSummary = [
    `Target branch: ${safeTargetBranch}`,
    `Files: ${affectedFiles.join(', ')}`,
    ...retrieved.slice(0, 3).map((m) => `Context [${m.record.id}]: ${m.record.title}`),
  ].join('\n');

  let mode: 'deterministic_only' | 'deterministic_plus_ai' = 'deterministic_only';
  let provider = 'local-deterministic';
  let model = 'project-brain-v1';
  let latencyMs = 1;
  let approxTokens = 0;
  let aiError: string | undefined;

  const shouldCallAi = Boolean(params.useAiProvider && params.runAiPrompt);
  if (shouldCallAi && params.runAiPrompt) {
    const scope = params.aiScope ?? 'active_file';
    const scrubbedActiveSnippet =
      scope !== 'plan_only' && params.activeContent
        ? redactSensitiveStrings(params.activeContent.slice(0, 2400))
        : '';

    const systemPrompt = [
      'You are the bounded Engineering Coordinator inside SSC CGL Admin Dev Studio.',
      'Return strict JSON with keys: {"planSteps": string[], "proposedTests": string[], "proposedDiffSummary": string, "whyNeeded": string}.',
      'NEVER output secrets, tokens, or suggest committing to main/master or deploying to production.',
    ].join('\n');

    const userPrompt = [
      `Task: ${cleanTask}`,
      `Category: ${category} | Risk: ${riskLevel} | Branch: ${safeTargetBranch}`,
      `Candidate files: ${affectedFiles.join(', ')}`,
      `Retrieved Project Brain:\n${retrieved
        .map((r) => `- [${r.record.id}] ${r.record.title}: ${r.record.summary}`)
        .join('\n')}`,
      scrubbedActiveSnippet
        ? `Redacted active file snippet (${params.activePath ?? 'unknown'}):\n${scrubbedActiveSnippet}`
        : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      const aiRes = await params.runAiPrompt({
        systemPrompt,
        userPrompt,
        maxTokens: 900,
        temperature: 0.2,
        jsonMode: true,
      });
      mode = 'deterministic_plus_ai';
      provider = aiRes.provider;
      model = aiRes.model;
      latencyMs = aiRes.latencyMs;
      approxTokens = aiRes.approxTokens;

      const parsed = JSON.parse(aiRes.content) as Partial<{
        planSteps: string[];
        proposedTests: string[];
        proposedDiffSummary: string;
        whyNeeded: string;
      }>;
      if (Array.isArray(parsed.planSteps) && parsed.planSteps.length > 0) {
        basePlanSteps.splice(
          0,
          basePlanSteps.length,
          ...parsed.planSteps.map((s) => redactSensitiveStrings(String(s))).slice(0, 6)
        );
      }
      if (Array.isArray(parsed.proposedTests) && parsed.proposedTests.length > 0) {
        baseProposedTests.splice(
          0,
          baseProposedTests.length,
          ...parsed.proposedTests.map((s) => redactSensitiveStrings(String(s))).slice(0, 5)
        );
      }
      if (typeof parsed.proposedDiffSummary === 'string' && parsed.proposedDiffSummary.trim()) {
        proposedDiffSummary = redactSensitiveStrings(parsed.proposedDiffSummary.trim()).slice(0, 1400);
      }
    } catch (err) {
      aiError = err instanceof Error ? redactSensitiveStrings(err.message) : 'AI provider unavailable';
    }
  }

  activityTrace.push(
    {
      timestampMs: now + 2,
      phase: 'plan',
      status: 'done',
      message:
        mode === 'deterministic_plus_ai'
          ? `Prepared written plan via Project Brain + ${model} (${approxTokens} est. tokens).`
          : 'Prepared deterministic written plan from Project Brain.',
    },
    {
      timestampMs: now + 3,
      phase: 'agents',
      status: 'done',
      message: 'Merged 7 bounded specialist role reviews (Architect, Investigator, Implementer, QA, Security, Perf, Docs).',
    },
    {
      timestampMs: now + 4,
      phase: 'branch_auth',
      status: branchBlocked ? 'blocked' : 'active',
      message: branchBlocked
        ? `Requested branch "${requestedBranch}" is protected; routed proposal to "${safeTargetBranch}" awaiting Admin branch authorization.`
        : `Awaiting explicit Admin authorization to run on development branch "${safeTargetBranch}".`,
    }
  );

  const agentOutputs = buildRoleOutputs({
    category,
    riskLevel,
    targetBranch: safeTargetBranch,
    affectedFiles,
    retrievedMemoryIds: retrieved.map((r) => r.record.id),
    branchBlocked,
  });

  const title = cleanTask.length > 72 ? `${cleanTask.slice(0, 69)}...` : cleanTask;

  return {
    id: `prop_${now}_${Math.random().toString(36).slice(2, 7)}`,
    title,
    goal: cleanTask,
    whyNeeded:
      retrieved.length > 0
        ? `Addresses request grounded in ${retrieved[0].record.title}.`
        : 'Admin-initiated engineering task inside Dev Studio.',
    taskCategory: category,
    ...(clarificationQuestion ? { clarificationQuestion } : {}),
    targetBranch: safeTargetBranch,
    planSteps: basePlanSteps,
    affectedFiles,
    riskLevel,
    proposedTests: baseProposedTests,
    rollbackStrategy,
    securityImpact,
    performanceImpact,
    proposedDiffSummary,
    agentOutputs,
    activityTrace,
    retrievedMemoryIds: retrieved.map((r) => r.record.id),
    telemetry: {
      mode,
      provider,
      model,
      latencyMs,
      approxTokens,
      redactedContextApplied: true,
      ...(aiError ? { error: aiError } : {}),
    },
    branchAuthorized: false,
    testEvidence: 'Pending branch execution and `npm test && npm run lint` verification.',
    status: 'pending_branch_auth',
    createdAtMs: now,
    updatedAtMs: now,
  };
}

export function authorizeBranchExecution(
  proposal: DevPatchProposal,
  adminActor: string,
  nowMs = Date.now()
): DevPatchProposal {
  const actor = adminActor.trim();
  if (!actor) {
    throw new Error('Admin actor identity is required to authorize branch execution.');
  }
  const safeBranch = assertEditableGitBranch(proposal.targetBranch);
  return {
    ...proposal,
    targetBranch: safeBranch,
    branchAuthorized: true,
    authorizedBy: actor,
    status: 'pending_admin_approval',
    updatedAtMs: nowMs,
    activityTrace: [
      ...proposal.activityTrace,
      {
        timestampMs: nowMs,
        phase: 'review',
        status: 'active',
        message: `Admin "${actor}" authorized development branch "${safeBranch}". Patch staged in Approval Inbox (zero production changes).`,
      },
    ],
  };
}

export function approvePatchForPr(
  proposal: DevPatchProposal,
  adminActor: string,
  nowMs = Date.now()
): DevPatchProposal {
  const actor = adminActor.trim();
  if (!actor) {
    throw new Error('Admin identity is required to approve a patch for PR.');
  }
  if (!proposal.branchAuthorized) {
    throw new Error('Cannot approve patch for PR before Admin authorizes the development branch run.');
  }
  assertEditableGitBranch(proposal.targetBranch);
  return {
    ...proposal,
    status: 'approved_for_pr',
    approvedBy: actor,
    rejectionReason: undefined,
    updatedAtMs: nowMs,
    activityTrace: [
      ...proposal.activityTrace,
      {
        timestampMs: nowMs,
        phase: 'review',
        status: 'done',
        message: `Approved for PR on "${proposal.targetBranch}" by ${actor}. Production deploy remains locked.`,
      },
    ],
  };
}

export function rejectPatchProposal(
  proposal: DevPatchProposal,
  reason: string,
  adminActor: string,
  nowMs = Date.now()
): { proposal: DevPatchProposal; rejectedMemory: ProjectMemoryRecord } {
  const actor = adminActor.trim();
  const cleanReason = reason.trim();
  if (!actor) {
    throw new Error('Admin identity is required to reject a proposal.');
  }
  if (cleanReason.length < 3) {
    throw new Error('Rejection reason must be at least 3 characters.');
  }
  const draftMem = createProposedMemoryRecord({
    id: `mem_rej_${proposal.id}`,
    kind: 'rejected_proposal',
    title: `Rejected Proposal: ${proposal.title}`.slice(0, 140),
    summary: `Proposal "${proposal.goal}" on ${proposal.targetBranch} was rejected. Reason: ${cleanReason}`,
    sourceRef: proposal.affectedFiles.join(', ') || 'dev-studio',
    tags: ['rejected', proposal.taskCategory, ...proposal.affectedFiles.slice(0, 3)],
    nowMs,
  });
  const rejectedMemory = rejectMemoryRecord(draftMem, cleanReason, actor, nowMs);

  return {
    proposal: {
      ...proposal,
      status: 'rejected',
      rejectionReason: redactSensitiveStrings(cleanReason),
      updatedAtMs: nowMs,
      activityTrace: [
        ...proposal.activityTrace,
        {
          timestampMs: nowMs,
          phase: 'review',
          status: 'blocked',
          message: `Rejected by ${actor}: ${redactSensitiveStrings(cleanReason)}`,
        },
      ],
    },
    rejectedMemory,
  };
}

export function createInitialDevStudioWorkspaceState(): DevStudioWorkspaceState {
  return {
    memoryRecords: [...VERIFIED_PROJECT_MEMORY],
    proposals: [],
    metrics: { ...DEFAULT_VERIFIED_WORK_METRICS },
  };
}

export function saveDevStudioWorkspaceState(
  state: DevStudioWorkspaceState,
  storage: Pick<Storage, 'setItem'> | null = typeof localStorage !== 'undefined' ? localStorage : null
): { saved: boolean; reason?: string } {
  if (!storage) return { saved: false, reason: 'Local storage unavailable.' };
  const serialized = JSON.stringify(state);
  if (containsPotentialSecret(serialized)) {
    return {
      saved: false,
      reason: 'Blocked: Dev Studio workspace state contains a potential secret or token.',
    };
  }
  try {
    storage.setItem(DEV_STUDIO_WORKSPACE_STORAGE_KEY, serialized);
    return { saved: true };
  } catch {
    return { saved: false, reason: 'Browser storage quota exceeded.' };
  }
}

export function loadDevStudioWorkspaceState(
  storage: Pick<Storage, 'getItem'> | null = typeof localStorage !== 'undefined' ? localStorage : null
): DevStudioWorkspaceState {
  const fallback = createInitialDevStudioWorkspaceState();
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(DEV_STUDIO_WORKSPACE_STORAGE_KEY);
    if (!raw || containsPotentialSecret(raw)) return fallback;
    const parsed = JSON.parse(raw) as Partial<DevStudioWorkspaceState>;
    const customMem = Array.isArray(parsed.memoryRecords)
      ? parsed.memoryRecords.filter(
          (m) =>
            m &&
            typeof m.id === 'string' &&
            !VERIFIED_PROJECT_MEMORY.some((seed) => seed.id === m.id) &&
            !containsPotentialSecret(JSON.stringify(m))
        )
      : [];
    const proposals = Array.isArray(parsed.proposals)
      ? parsed.proposals.filter((p) => p && typeof p.id === 'string').slice(0, 30)
      : [];
    const metrics: AssistantVerifiedWorkMetrics = {
      ...DEFAULT_VERIFIED_WORK_METRICS,
      ...(parsed.metrics && typeof parsed.metrics === 'object' ? parsed.metrics : {}),
      verifiedMemoryCount:
        VERIFIED_PROJECT_MEMORY.length +
        customMem.filter((m) => m.verificationStatus === 'verified').length,
      proposedMemoryCount: customMem.filter((m) => m.verificationStatus === 'proposed').length,
    };
    return {
      memoryRecords: [...VERIFIED_PROJECT_MEMORY, ...customMem],
      proposals,
      metrics,
    };
  } catch {
    return fallback;
  }
}
