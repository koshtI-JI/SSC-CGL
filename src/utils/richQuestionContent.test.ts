import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRichStimulusPracticeTest,
  RICH_PASSAGE_DI_QUESTIONS,
  RICH_STIMULUS_GROUPS,
  resolveRichStimulusForQuestion,
} from '../data/sscRichPassageDiBank';
import {
  computePiePercentagesAndAngles,
  parseInlineRichQuestionMarkup,
} from './richQuestionContent';

test('parseInlineRichQuestionMarkup extracts passage and DI JSON cleanly without breaking plain text', () => {
  const plain = parseInlineRichQuestionMarkup('What is 20% of 150?');
  assert.equal(plain.passageTitle, undefined);
  assert.equal(plain.visual, undefined);
  assert.equal(plain.cleanQuestionText, 'What is 20% of 150?');

  const rich = parseInlineRichQuestionMarkup(
    '[PASSAGE title="Economy Note"]Para 1\n\nPara 2[/PASSAGE] [DI_JSON]{"kind":"bar_chart","title":"Sales","seriesNames":["A"],"items":[{"label":"2024","values":[100]}]}[/DI_JSON] Identify the trend.'
  );
  assert.equal(rich.passageTitle, 'Economy Note');
  assert.deepEqual(rich.passageParagraphs, ['Para 1', 'Para 2']);
  assert.equal(rich.visual?.kind, 'bar_chart');
  assert.equal(rich.cleanQuestionText, 'Identify the trend.');
});

test('RICH_PASSAGE_DI_QUESTIONS and RICH_STIMULUS_GROUPS are valid, bilingual, and mathematically exact', () => {
  assert.equal(RICH_STIMULUS_GROUPS.length, 6);
  assert.equal(RICH_PASSAGE_DI_QUESTIONS.length, 26);

  const pieGroup = RICH_STIMULUS_GROUPS.find((g) => g.groupId === 'di_pie_budget');
  assert.ok(pieGroup?.visual?.kind === 'pie_chart');
  const computedPie = computePiePercentagesAndAngles(pieGroup.visual.slices);
  const sumAngles = computedPie.reduce((acc, s) => acc + s.angleDeg, 0);
  assert.equal(Math.round(sumAngles), 360);
  const cleanEnergySlice = computedPie.find((s) => s.label === 'Clean Energy');
  assert.equal(cleanEnergySlice?.angleDeg, 72);

  for (const group of RICH_STIMULUS_GROUPS) {
    const built = buildRichStimulusPracticeTest(group.groupId);
    assert.ok(built, `Missing test build for ${group.groupId}`);
    assert.equal(built.test.questionCount, built.questions.length);
    for (const q of built.questions) {
      assert.equal(q.optionsEn.length, 4);
      assert.equal(q.optionsHi?.length, 4);
      assert.ok([0, 1, 2, 3].includes(q.correctIndex));
      const resolved = resolveRichStimulusForQuestion(q);
      assert.equal(resolved.group?.groupId, group.groupId);
    }
  }
});
