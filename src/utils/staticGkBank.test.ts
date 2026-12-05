import assert from 'node:assert/strict';
import test from 'node:test';
import {
  fetchStaticGKQuestionDocs,
  fetchStaticGKQuestions,
  fetchStrictStaticGKSelection,
  getAllStaticGkQuestionDocs,
  getStaticGkTopicCounts,
  isGeneralAwarenessSubjectOrTopic,
} from './staticGkBank';
import {
  fetchStaticGKQuestionDocs as examEngineFetchDocs,
  fetchStaticGKQuestions as examEngineFetchQuestions,
  isGeneralAwarenessSubjectOrTopic as examEngineIsGa,
} from './examEngine';
import {
  computeTopicTagQualityReport,
  doesQuestionMatchSyllabusSelection,
} from './syllabusCatalog';
import { aiGenerateQuestions } from '../lib/aiClient';
import type { QuestionDoc } from '../types/exam';

test('isGeneralAwarenessSubjectOrTopic identifies GA subjects and topics while protecting Quant/Reasoning/English', () => {
  assert.equal(isGeneralAwarenessSubjectOrTopic('ga', 'Algebra'), true);
  assert.equal(isGeneralAwarenessSubjectOrTopic('General Awareness', ''), true);
  assert.equal(isGeneralAwarenessSubjectOrTopic('GK', ''), true);
  assert.equal(isGeneralAwarenessSubjectOrTopic('', 'History'), true);
  assert.equal(isGeneralAwarenessSubjectOrTopic('', 'Geography'), true);
  assert.equal(isGeneralAwarenessSubjectOrTopic('', 'Polity & Constitution'), true);

  assert.equal(isGeneralAwarenessSubjectOrTopic('quant', 'History'), false);
  assert.equal(isGeneralAwarenessSubjectOrTopic('reasoning', 'Blood Relations'), false);
  assert.equal(isGeneralAwarenessSubjectOrTopic('english', 'Static GK'), false);
  assert.equal(isGeneralAwarenessSubjectOrTopic('', 'Blood Relations'), false);
  assert.equal(isGeneralAwarenessSubjectOrTopic('', 'Profit & Loss'), false);
});

test('fetchStaticGKQuestions("Geography", 4) returns verified Geography PYQs including Kosi River', () => {
  const qs = fetchStaticGKQuestions('Geography', 4, { shuffle: false });
  assert.equal(qs.length, 4);

  for (const q of qs) {
    assert.equal(q.subject, 'ga');
    assert.equal(q.topic, 'Geography');
    assert.equal(q.optionsEn.length, 4);
    assert.equal(q.optionsHi?.length, 4);
    assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3);
    assert.ok(q.questionEn.length > 10);
    assert.ok(q.explanationEn && q.explanationEn.length > 10);
  }

  const kosi = qs.find((q) => q.questionEn.toLowerCase().includes('sorrow of bihar'));
  assert.ok(kosi, 'Expected verified Kosi River PYQ in Geography pool');
  assert.equal(kosi.optionsEn[kosi.correctIndex], 'Kosi River');
});

test('fetchStaticGKQuestions("Static GK", 4) includes Pandit Birju Maharaj without duplicates', () => {
  const qs = fetchStaticGKQuestions('Static GK', 4, { shuffle: false });
  assert.equal(qs.length, 4);

  const uniquePrompts = new Set(qs.map((q) => q.questionEn));
  assert.equal(uniquePrompts.size, 4);

  const birju = qs.find((q) => q.questionEn.includes('Birju Maharaj'));
  assert.ok(birju, 'Expected verified Pandit Birju Maharaj PYQ in Static GK pool');
  assert.ok(birju.optionsEn[birju.correctIndex].includes('Kathak'));
});

test('strict Smart Topic filter returns ONLY History items and reports shortfall when requesting more than available', () => {
  const counts = getStaticGkTopicCounts();
  assert.equal(counts.History, 4);

  const strictRes = fetchStrictStaticGKSelection('History', 10, { shuffle: false });
  assert.equal(strictRes.items.length, 4);
  assert.equal(strictRes.availableCount, 4);
  assert.equal(strictRes.requestedCount, 10);
  assert.equal(strictRes.matchedTopic, 'History');
  assert.equal(strictRes.isGenericGa, false);
  assert.ok(strictRes.shortfallMessage && strictRes.shortfallMessage.includes('4'));

  for (const q of strictRes.items) {
    assert.equal(q.subject, 'ga');
    assert.equal(q.topic, 'History');
  }

  // fetchStaticGKQuestions default is strict too — zero unrelated GA leakage
  const defaultHistory = fetchStaticGKQuestions('History', 10);
  assert.equal(defaultHistory.length, 4);
  assert.ok(defaultHistory.every((q) => q.topic === 'History'));
});

test('unknown specific GA topic returns empty pool instead of falling back to unrelated topics', () => {
  const unknown = fetchStrictStaticGKSelection('Astrophysics Olympiad', 5);
  assert.equal(unknown.items.length, 0);
  assert.equal(unknown.availableCount, 0);
  assert.ok(unknown.shortfallMessage && unknown.shortfallMessage.includes('No verified questions'));
});

test('generic General Awareness request returns full mixed GA pool and explicit allowBroadFallback can supplement', () => {
  const genericGa = fetchStrictStaticGKSelection('General Awareness', 10, { shuffle: false });
  assert.equal(genericGa.isGenericGa, true);
  assert.equal(genericGa.items.length, 10);
  assert.equal(genericGa.shortfallMessage, null);

  const explicitBroad = fetchStrictStaticGKSelection('History', 10, {
    allowBroadFallback: true,
    shuffle: false,
  });
  assert.equal(explicitBroad.items.length, 10);
  assert.equal(explicitBroad.availableCount, 4);
});

test('aiGenerateQuestions routes GA History strictly without mixing unrelated GA topics', async () => {
  const generated = await aiGenerateQuestions({
    subject: 'ga',
    topic: 'History',
    count: 10,
  });
  assert.equal(generated.questions.length, 4);
  assert.ok(generated.questions.every((q) => q.subject === 'ga' && q.topic === 'History'));
});

test('doesQuestionMatchSyllabusSelection and computeTopicTagQualityReport enforce canonical topic hygiene', () => {
  const baseQ = {
    difficulty: 'medium' as const,
    source: 'SSC CGL',
    questionEn: 'Sample question stem?',
    optionsEn: ['A', 'B', 'C', 'D'] as [string, string, string, string],
    correctIndex: 0 as const,
    createdBy: 'admin',
  };

  assert.equal(
    doesQuestionMatchSyllabusSelection({
      question: { subject: 'ga', topic: 'History' },
      targetSubject: 'ga',
      targetTopic: 'History',
    }),
    true
  );
  assert.equal(
    doesQuestionMatchSyllabusSelection({
      question: { subject: 'ga', topic: 'Physics' },
      targetSubject: 'ga',
      targetTopic: 'History',
    }),
    false
  );

  const sampleBank: QuestionDoc[] = [
    { id: 'q1', subject: 'ga', topic: 'History', ...baseQ },
    { id: 'q2', subject: 'ga', topic: 'General', ...baseQ },
    { id: 'q3', subject: 'quant', topic: 'History', ...baseQ },
    { id: 'q4', subject: 'english', topic: '', ...baseQ },
    { id: 'q5', subject: 'reasoning', topic: 'Special Matrix Custom', ...baseQ },
  ];

  const report = computeTopicTagQualityReport(sampleBank);
  assert.equal(report.totalQuestions, 5);
  assert.equal(report.canonicalTaggedCount, 1);
  assert.equal(report.genericTopicCount, 1);
  assert.equal(report.subjectMismatchCount, 1);
  assert.equal(report.missingTopicCount, 1);
  assert.equal(report.nonCanonicalTopicCount, 1);
});

test('fetchStaticGKQuestionDocs returns TcsIonTestEngine-compatible QuestionDoc[] with deterministic static_gk IDs', () => {
  const allDocs = getAllStaticGkQuestionDocs();
  assert.ok(allDocs.length >= 26);

  const docs = fetchStaticGKQuestionDocs('Polity & Constitution', 3);
  assert.equal(docs.length, 3);
  for (const doc of docs) {
    assert.ok(doc.id.startsWith('static_gk_'));
    assert.equal(doc.subject, 'ga');
    assert.equal(doc.topic, 'Polity & Constitution');
    assert.equal(doc.createdBy, 'verified_static_gk_bank');
    assert.equal(doc.optionsEn.length, 4);
    assert.equal(doc.optionsHi?.length, 4);
    assert.equal(typeof doc.createdAt, 'number');
    assert.equal(typeof doc.updatedAt, 'number');
  }
});

test('examEngine re-exports hybrid static GK helpers cleanly', () => {
  assert.equal(examEngineIsGa('ga', 'History'), true);
  assert.equal(examEngineFetchQuestions('History', 3).length, 3);
  assert.equal(examEngineFetchDocs('Geography', 2).length, 2);
});

test('all static GK entries carry canonical DEFAULT_SYLLABUS_CATALOG taxonomy IDs and v2 metadata', async () => {
  const { DEFAULT_SYLLABUS_CATALOG, findMicroTopicById } = await import('./syllabusTaxonomy');
  const allDocs = getAllStaticGkQuestionDocs();
  for (const doc of allDocs) {
    assert.ok(doc.subjectId, `Missing subjectId on ${doc.id}`);
    assert.ok(doc.subSectionId, `Missing subSectionId on ${doc.id}`);
    assert.ok(doc.microTopicId, `Missing microTopicId on ${doc.id}`);
    assert.equal(doc.schemaVersion, 2);
    assert.ok(doc.verificationStatus === 'verified_pyq' || doc.verificationStatus === 'admin_verified');
    const resolved = findMicroTopicById(DEFAULT_SYLLABUS_CATALOG, doc.microTopicId);
    assert.ok(resolved, `Unknown canonical microTopicId ${doc.microTopicId} on ${doc.id}`);
    assert.equal(resolved.subjectId, doc.subjectId);
    assert.equal(resolved.subSectionId, doc.subSectionId);
    assert.equal(resolved.examSubjectKey, 'ga');
  }
});
