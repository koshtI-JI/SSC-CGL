import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEV_AGENT_ROLES,
  PRODUCTION_DEPLOY_GATE,
  approvePatchForPr,
  authorizeBranchExecution,
  executeBoundedDevWorkflow,
  loadDevStudioWorkspaceState,
  rejectPatchProposal,
  saveDevStudioWorkspaceState,
} from './aiDevOrchestrator';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(k: string) {
      return map.get(k) ?? null;
    },
    key(i: number) {
      return Array.from(map.keys())[i] ?? null;
    },
    removeItem(k: string) {
      map.delete(k);
    },
    setItem(k: string, v: string) {
      map.set(k, v);
    },
  };
}

test('bounded workflow blocks protected main branch edits, scrubs secrets, and requires branch auth before PR approval', async () => {
  let capturedPrompt = '';
  const proposal = await executeBoundedDevWorkflow({
    taskPrompt: 'Fix History Smart Topic fallback regression',
    targetBranch: 'main',
    activePath: 'src/utils/syllabusCatalog.ts',
    activeContent: 'const secret = "ghp_1234567890abcdefghij";\nexport function filter() {}',
    repoTreePaths: ['src/utils/syllabusCatalog.ts', 'src/utils/syllabusCatalog.test.ts'],
    useAiProvider: true,
    runAiPrompt: async (p) => {
      capturedPrompt = `${p.systemPrompt}\n${p.userPrompt}`;
      return {
        content: JSON.stringify({
          planSteps: ['Keep strict topic match', 'Run unit tests'],
          proposedTests: ['Assert History never returns Polity'],
          proposedDiffSummary: 'Strict match verified',
        }),
        model: 'openai/gpt-oss-120b',
        provider: 'groq',
        latencyMs: 42,
        approxTokens: 120,
      };
    },
  });

  // Never sends raw PAT to AI prompt
  assert.equal(capturedPrompt.includes('ghp_1234567890abcdefghij'), false);
  assert.equal(capturedPrompt.includes('[REDACTED_SECRET]'), true);

  // Protected branch redirected away from main & requires explicit authorization
  assert.equal(proposal.targetBranch, 'repair/path-to-cgl');
  assert.equal(proposal.branchAuthorized, false);
  assert.equal(proposal.status, 'pending_branch_auth');
  assert.equal(proposal.agentOutputs.length, DEV_AGENT_ROLES.length);
  assert.equal(proposal.telemetry.model, 'openai/gpt-oss-120b');

  // Cannot approve for PR before authorizing branch run
  assert.throws(() => approvePatchForPr(proposal, 'koshtiji'));

  const authorized = authorizeBranchExecution(proposal, 'koshtiji');
  assert.equal(authorized.branchAuthorized, true);
  assert.equal(authorized.status, 'pending_admin_approval');

  const approved = approvePatchForPr(authorized, 'koshtiji');
  assert.equal(approved.status, 'approved_for_pr');

  // Production deploy gate stays permanently disabled
  assert.equal(PRODUCTION_DEPLOY_GATE.enabled, false);
});

test('authorizeBranchExecution explicitly rejects protected main/master target branch', async () => {
  const proposal = await executeBoundedDevWorkflow({
    taskPrompt: 'Update leaderboard avatar fallback',
    targetBranch: 'repair/path-to-cgl',
  });
  assert.throws(() => authorizeBranchExecution({ ...proposal, targetBranch: 'main' }, 'admin'));
  assert.throws(() => authorizeBranchExecution({ ...proposal, targetBranch: 'master' }, 'admin'));
});

test('rejectPatchProposal requires non-empty reason and creates rejected Project Brain memory', async () => {
  const proposal = await executeBoundedDevWorkflow({
    taskPrompt: 'Add custom scoring bonus multiplier',
    targetBranch: 'repair/path-to-cgl',
  });
  assert.throws(() => rejectPatchProposal(proposal, '  ', 'admin'));
  const { proposal: rejected, rejectedMemory } = rejectPatchProposal(
    proposal,
    'Conflicts with SSC CGL official marking rules',
    'koshtiji'
  );
  assert.equal(rejected.status, 'rejected');
  assert.equal(rejectedMemory.verificationStatus, 'rejected');
  assert.match(rejectedMemory.rejectionReason ?? '', /official marking rules/);
});

test('workspace state persistence blocks secret injection and roundtrips safely', async () => {
  const storage = createMemoryStorage();
  const base = loadDevStudioWorkspaceState(storage);
  const proposal = await executeBoundedDevWorkflow({
    taskPrompt: 'Audit Dev Studio security boundaries',
    targetBranch: 'repair/path-to-cgl',
  });
  const savedOk = saveDevStudioWorkspaceState({ ...base, proposals: [proposal] }, storage);
  assert.equal(savedOk.saved, true);

  const loaded = loadDevStudioWorkspaceState(storage);
  assert.equal(loaded.proposals.length, 1);
  assert.equal(loaded.proposals[0].id, proposal.id);

  const blockedSecret = saveDevStudioWorkspaceState(
    {
      ...base,
      proposals: [{ ...proposal, goal: 'Leak gsk_1234567890abcdefghijklmnop' }],
    },
    storage
  );
  assert.equal(blockedSecret.saved, false);
});
