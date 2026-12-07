import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SSC_CATEGORIES,
  SSC_POST_CUTOFF_CATALOG,
  estimatePercentileBand,
  evaluatePostWiseCutoffs,
} from './postCutoffPredictor';

test('SSC_POST_CUTOFF_CATALOG maintains monotonic UR >= OBC >= EWS >= SC >= ST ordering', () => {
  assert.equal(SSC_POST_CUTOFF_CATALOG.length, 10);
  for (const post of SSC_POST_CUTOFF_CATALOG) {
    assert.ok(post.tier1Cutoffs.UR > post.tier1Cutoffs.OBC, `${post.id} Tier-I UR > OBC`);
    assert.ok(post.tier1Cutoffs.OBC >= post.tier1Cutoffs.EWS, `${post.id} Tier-I OBC >= EWS`);
    assert.ok(post.tier1Cutoffs.EWS > post.tier1Cutoffs.SC, `${post.id} Tier-I EWS > SC`);
    assert.ok(post.tier1Cutoffs.SC > post.tier1Cutoffs.ST, `${post.id} Tier-I SC > ST`);

    assert.ok(post.tier2Cutoffs.UR > post.tier2Cutoffs.OBC, `${post.id} Tier-II UR > OBC`);
    assert.ok(post.tier2Cutoffs.OBC >= post.tier2Cutoffs.EWS, `${post.id} Tier-II OBC >= EWS`);
    assert.ok(post.tier2Cutoffs.EWS > post.tier2Cutoffs.SC, `${post.id} Tier-II EWS > SC`);
    assert.ok(post.tier2Cutoffs.SC > post.tier2Cutoffs.ST, `${post.id} Tier-II SC > ST`);
  }
  assert.equal(SSC_CATEGORIES.length, 5);
});

test('evaluatePostWiseCutoffs accurately predicts unlocked posts and next milestone across tiers and categories', () => {
  const highUr = evaluatePostWiseCutoffs({ score: 170, tier: 'tier1', category: 'UR' });
  assert.equal(highUr.safeCount, 10);
  assert.equal(highUr.highestUnlockedPost?.spec.id, 'aso_mea');
  assert.equal(highUr.nextMilestonePost, null);
  assert.ok(highUr.estimatedPercentile >= 95);

  const midObc = evaluatePostWiseCutoffs({ score: 148, tier: 'tier1', category: 'OBC' });
  assert.ok(midObc.safeCount >= 4 && midObc.safeCount < 10);
  assert.equal(midObc.highestUnlockedPost?.spec.id, 'gst_inspector');
  assert.equal(midObc.nextMilestonePost?.spec.id, 'si_cbi');

  const tier2Sc = evaluatePostWiseCutoffs({ score: 302, tier: 'tier2', category: 'SC' });
  assert.equal(tier2Sc.maxMarks, 390);
  assert.equal(tier2Sc.highestUnlockedPost?.spec.id, 'aso_css');
  assert.equal(tier2Sc.nextMilestonePost?.spec.id, 'iti_cbdt');
});

test('estimatePercentileBand clamps out-of-range inputs and increases monotonically', () => {
  assert.equal(estimatePercentileBand(-20, 'tier1'), 0);
  assert.ok(estimatePercentileBand(999, 'tier1') <= 99.9);
  const p1 = estimatePercentileBand(80, 'tier1');
  const p2 = estimatePercentileBand(130, 'tier1');
  const p3 = estimatePercentileBand(165, 'tier1');
  assert.ok(p1 < p2 && p2 < p3);
});
