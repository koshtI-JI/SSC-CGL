import test from 'node:test';
import assert from 'node:assert/strict';
import type { QuestionDoc } from '../types/exam';
import {
  buildSscSyllabusPromptContext,
  DEFAULT_SYLLABUS_CATALOG,
  findMicroTopicById,
  flattenSyllabusCatalog,
} from './syllabusTaxonomy';
import {
  extractMicroTopicSubTopics,
  matchesSubTopicQuestion,
  selectSubTopicQuestions,
} from './syllabusSubTopics';
import { buildDeterministicTopicRevision } from '../lib/aiClient';

test('extractMicroTopicSubTopics covers 100% of active SSC CGL 2026 micro-topics cleanly', () => {
  const flat = flattenSyllabusCatalog(DEFAULT_SYLLABUS_CATALOG);
  assert.ok(flat.length >= 135, `Expected 135+ micro-topics, got ${flat.length}`);

  for (const topic of flat) {
    const subs = extractMicroTopicSubTopics(topic);
    assert.ok(
      subs.length >= 2,
      `Expected >=2 subtopics for ${topic.microTopicId} (${topic.titleEn}), got ${subs.length}`
    );
    const ids = new Set<string>();
    for (const st of subs) {
      assert.ok(st.subTopicId.startsWith(`${topic.microTopicId}__st__`));
      assert.ok(!ids.has(st.subTopicId), `Duplicate subTopicId ${st.subTopicId}`);
      ids.add(st.subTopicId);
      assert.ok(st.titleEn.length >= 2, `Empty subtopic title under ${topic.microTopicId}`);
      assert.ok(!st.titleEn.endsWith(','), `Trailing comma in ${st.titleEn}`);
      assert.ok(st.keywords.length >= 1, `Missing keywords for ${st.titleEn}`);
    }
  }
});

test('Theory of Production, Cost & Forms of Market expands into crisp individual subtopics', () => {
  const topic = findMicroTopicById(
    DEFAULT_SYLLABUS_CATALOG,
    'tier2_finance_economics__economics_governance__production_cost_markets'
  );
  assert.ok(topic, 'Expected production_cost_markets micro-topic');
  const subs = extractMicroTopicSubTopics(topic);
  assert.equal(subs.length, 8);
  const titles = subs.map((s) => s.titleEn);
  assert.ok(titles.includes('Law of Variable Proportions'));
  assert.ok(titles.includes('Returns to Scale & Isoquants'));
  assert.ok(titles.some((t) => t.includes('Cost Curves')));
  assert.ok(titles.includes('Perfect Competition'));
  assert.ok(titles.some((t) => t.includes('Monopoly')));
  assert.ok(titles.includes('Monopolistic Competition'));
  assert.ok(titles.some((t) => t.includes('Oligopoly')));
  assert.ok(titles.some((t) => t.includes('Price Determination')));
});

test('selectSubTopicQuestions strictly filters to matching subtopic inside parent chapter without sibling leakage', () => {
  const topic = findMicroTopicById(
    DEFAULT_SYLLABUS_CATALOG,
    'tier2_finance_economics__economics_governance__production_cost_markets'
  )!;
  const subs = extractMicroTopicSubTopics(topic);
  const oligopoly = subs.find((s) => s.titleEn.includes('Oligopoly'))!;
  const monopoly = subs.find((s) => s.titleEn.includes('Monopoly'))!;

  const parentKey = {
    subjectId: topic.subjectId,
    subSectionId: topic.subSectionId,
    microTopicId: topic.microTopicId,
  };

  const sampleQuestions: QuestionDoc[] = [
    {
      id: 'q1',
      subject: 'ga',
      topic: topic.titleEn,
      ...parentKey,
      subTopicId: oligopoly.subTopicId,
      difficulty: 'medium',
      source: 'AI Practice Generator (Unverified)',
      verificationStatus: 'ai_generated_unverified',
      questionEn: 'The kinked demand curve model of price rigidity explains which market structure?',
      optionsEn: ['Perfect Competition', 'Monopoly', 'Oligopoly', 'Monopolistic Competition'],
      correctIndex: 2,
      createdBy: 'test',
    },
    {
      id: 'q2',
      subject: 'ga',
      topic: topic.titleEn,
      ...parentKey,
      difficulty: 'medium',
      source: 'Verified PYQ',
      verificationStatus: 'verified_pyq',
      questionEn: 'Under which market form does a firm practice first-degree price discrimination as a monopolist?',
      optionsEn: ['Monopoly', 'Perfect Competition', 'Oligopoly', 'Duopoly'],
      correctIndex: 0,
      createdBy: 'test',
    },
    {
      id: 'q3_other_chapter',
      subject: 'ga',
      topic: 'Other Chapter',
      subjectId: 'ga_economy',
      subSectionId: 'ga_economy__macro_basics',
      microTopicId: 'ga_economy__macro_basics__basic_economics',
      difficulty: 'easy',
      source: 'Verified PYQ',
      verificationStatus: 'verified_pyq',
      questionEn: 'Oligopoly features few large sellers in an industry.',
      optionsEn: ['True', 'False', 'None', 'All'],
      correctIndex: 0,
      createdBy: 'test',
    },
  ];

  const oligopolyPool = selectSubTopicQuestions(sampleQuestions, parentKey, oligopoly, 10);
  assert.equal(oligopolyPool.parentChapterAvailableCount, 2);
  assert.equal(oligopolyPool.availableCount, 1);
  assert.equal(oligopolyPool.exactQuestions[0].id, 'q1');

  const monopolyPool = selectSubTopicQuestions(sampleQuestions, parentKey, monopoly, 10);
  assert.equal(monopolyPool.availableCount, 1);
  assert.equal(monopolyPool.exactQuestions[0].id, 'q2');

  // Must NEVER match q3 from a different parent micro-topic even though stem contains "Oligopoly"
  assert.equal(matchesSubTopicQuestion(sampleQuestions[2], parentKey, oligopoly), false);
});

test('AI syllabus context and deterministic quick revision respect subtopic focus cleanly', () => {
  const ctx = buildSscSyllabusPromptContext({
    microTopicId: 'tier2_finance_economics__economics_governance__production_cost_markets',
    subTopicTitle: 'Perfect Competition',
  });
  assert.ok(ctx.includes('EXACT SUBTOPIC DRILL-DOWN: "Perfect Competition"'));
  assert.ok(ctx.includes('Focus 100% on the exact subtopic "Perfect Competition"'));

  const rev = buildDeterministicTopicRevision({
    microTopicId: 'tier2_finance_economics__economics_governance__production_cost_markets',
    titleEn: 'Theory of Production, Cost & Forms of Market',
    titleHi: 'उत्पादन एवं लागत सिद्धांत तथा बाज़ार के रूप',
    subjectTitleEn: 'Finance & Economics (Tier-II Paper-III Optional)',
    subSectionTitleEn: 'Part B: Economics & Governance (120 Marks)',
    subTopicId: 'tier2_finance_economics__economics_governance__production_cost_markets__st__perfect_competition',
    subTopicTitle: 'Perfect Competition',
  });
  assert.equal(rev.titleEn, 'Perfect Competition');
  assert.ok(rev.overview.includes('Perfect Competition'));
  assert.ok(rev.overview.includes('Theory of Production, Cost & Forms of Market'));
});
