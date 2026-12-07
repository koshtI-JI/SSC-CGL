import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_SYLLABUS_CATALOG, flattenSyllabusCatalog } from '../utils/syllabusTaxonomy';
import { isCoreExamPoolQuestion } from '../utils/sscExamIntelligence';
import type { QuestionDoc, SubjectKey } from '../types/exam';

const DATA_DIR = path.join(process.cwd(), 'public', 'data');
const SUBJECTS: SubjectKey[] = ['quant', 'reasoning', 'english', 'ga'];

const FORBIDDEN_SYNTHETIC_PATTERNS = [
  /Fact Verification/i,
  /Constitutional provisions & statutory rules/i,
  /SSC CGL Drill Set #/i,
  /^\s*\[[^\]]+\]/,
];

function readJson<T>(relPath: string): T {
  const abs = path.join(DATA_DIR, relPath);
  assert.ok(fs.existsSync(abs), `Expected static bank file to exist: public/data/${relPath}`);
  return JSON.parse(fs.readFileSync(abs, 'utf8')) as T;
}

describe('Authentic SSC CGL PYQ Static Question Bank & Mocks Integrity', () => {
  const validMicroTopicIds = new Set(
    flattenSyllabusCatalog(DEFAULT_SYLLABUS_CATALOG).map((m) => m.microTopicId)
  );

  for (const tier of ['tier1', 'tier2'] as const) {
    it(`contains all 4 clean, authentic, bilingual ${tier} subject banks with >= 100 unique questions each`, () => {
      for (const subject of SUBJECTS) {
        const list = readJson<QuestionDoc[]>(`${tier}/${subject}.json`);
        assert.ok(Array.isArray(list), `${tier}/${subject}.json must be an array`);
        assert.ok(
          list.length >= 100,
          `${tier}/${subject}.json expected >= 100 questions, got ${list.length}`
        );

        const seenIds = new Set<string>();
        const seenStems = new Set<string>();

        for (const q of list) {
          assert.ok(q.id && typeof q.id === 'string', `Missing id in ${tier}/${subject}.json`);
          assert.ok(!seenIds.has(q.id), `Duplicate id ${q.id} in ${tier}/${subject}.json`);
          seenIds.add(q.id);

          assert.equal(q.subject, subject, `Subject mismatch on ${q.id}`);
          assert.equal(q.examTier, tier, `examTier mismatch on ${q.id}`);
          assert.ok(q.questionEn && q.questionEn.trim().length > 10, `Short/empty questionEn on ${q.id}`);
          assert.ok(q.questionHi && q.questionHi.trim().length > 5, `Missing Hindi questionHi on ${q.id}`);
          assert.ok(q.explanationEn && q.explanationEn.trim().length > 5, `Missing explanationEn on ${q.id}`);

          const normStem = q.questionEn.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
          assert.ok(!seenStems.has(normStem), `Duplicate stem in ${tier}/${subject}.json: ${q.id}`);
          seenStems.add(normStem);

          for (const pattern of FORBIDDEN_SYNTHETIC_PATTERNS) {
            assert.ok(
              !pattern.test(q.questionEn),
              `Synthetic boilerplate pattern ${pattern} found on ${q.id}: ${q.questionEn}`
            );
          }

          assert.ok(Array.isArray(q.optionsEn) && q.optionsEn.length === 4, `Expected 4 optionsEn on ${q.id}`);
          const uniqOpts = new Set(q.optionsEn.map((o) => String(o).trim().toLowerCase()));
          assert.equal(uniqOpts.size, 4, `Duplicate optionsEn on ${q.id}`);
          assert.ok([0, 1, 2, 3].includes(q.correctIndex), `Invalid correctIndex on ${q.id}`);

          if (q.microTopicId) {
            assert.ok(
              validMicroTopicIds.has(q.microTopicId),
              `Non-canonical microTopicId ${q.microTopicId} on ${q.id}`
            );
          }

          if (tier === 'tier1') {
            assert.ok(
              isCoreExamPoolQuestion(q, 'tier1'),
              `Tier-I bank question ${q.id} failed isCoreExamPoolQuestion(q, 'tier1')`
            );
          }
        }
      }
    });
  }

  it('provides >= 80 genuinely distinct authentic Tier-II Computer Knowledge PYQs with zero clones', () => {
    const data = readJson<{
      version: number;
      totalQuestions: number;
      lessons: Array<{ id: string; title: string; bullets: string[] }>;
      questions: Array<{
        id: string;
        topic: string;
        question: string;
        options: string[];
        correctIndex: number;
        explanation: string;
      }>;
    }>('computer_lessons.json');

    assert.ok(data.lessons.length >= 5, 'Expected at least 5 Computer study modules');
    assert.ok(data.questions.length >= 80, `Expected >= 80 Computer PYQs, got ${data.questions.length}`);
    assert.equal(data.totalQuestions, data.questions.length);

    const seenStems = new Set<string>();
    for (const q of data.questions) {
      assert.ok(!/Drill Set #/i.test(q.question), `Cloned Drill Set found in Computer bank: ${q.id}`);
      const norm = q.question.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      assert.ok(!seenStems.has(norm), `Duplicate Computer question stem on ${q.id}`);
      seenStems.add(norm);
      assert.equal(q.options.length, 4);
      assert.ok([0, 1, 2, 3].includes(q.correctIndex));
    }
  });

  it('rebuilt all prebuilt mocks with 100% resolvable questionIds and zero in-mock duplicates', () => {
    const manifest = readJson<
      Array<{
        id: string;
        title: string;
        examTier: 'tier1' | 'tier2';
        subjectScope: 'full' | SubjectKey;
        questionCount: number;
      }>
    >('mocks/manifest.json');

    assert.equal(manifest.length, 42, 'Expected 42 clean official-pattern mocks (30 core + 8 year-wise + 4 Sep 2025 shift/pattern papers)');
    const yearWisePapers = manifest.filter((m) => /\b202[2-5]\b/.test(m.title));
    assert.ok(
      yearWisePapers.length >= 12,
      `Expected at least 12 Year-Wise SSC CGL (2022–2025) papers in manifest, got ${yearWisePapers.length}`
    );
    const sep2025Papers = manifest.filter((m) => /12 Sep 2025|2025 New-Pattern/i.test(m.title));
    assert.equal(
      sep2025Papers.length,
      4,
      `Expected 4 dedicated 12 Sep 2025 & New-Pattern mocks, got ${sep2025Papers.length}`
    );

    const tierIdSets: Record<'tier1' | 'tier2', Set<string>> = {
      tier1: new Set(),
      tier2: new Set(),
    };

    for (const tier of ['tier1', 'tier2'] as const) {
      for (const subject of SUBJECTS) {
        for (const q of readJson<QuestionDoc[]>(`${tier}/${subject}.json`)) {
          tierIdSets[tier].add(q.id);
        }
      }
    }

    // Ensure no stale mock_039..mock_100 files linger on disk
    const mockFilesOnDisk = fs
      .readdirSync(path.join(DATA_DIR, 'mocks'))
      .filter((f) => /^mock_\d+\.json$/i.test(f));
    assert.equal(
      mockFilesOnDisk.length,
      manifest.length,
      `Found ${mockFilesOnDisk.length} mock files on disk vs ${manifest.length} in manifest`
    );

    for (const entry of manifest) {
      const detail = readJson<{ id: string; examTier: 'tier1' | 'tier2'; questionIds: string[] }>(
        `mocks/${entry.id}.json`
      );
      assert.equal(detail.id, entry.id);
      assert.equal(detail.questionIds.length, entry.questionCount);

      const uniqueInMock = new Set(detail.questionIds);
      assert.equal(
        uniqueInMock.size,
        detail.questionIds.length,
        `Duplicate questionIds found inside ${entry.id}`
      );

      for (const qid of detail.questionIds) {
        assert.ok(
          tierIdSets[entry.examTier].has(qid),
          `Broken questionId "${qid}" in ${entry.id} (${entry.examTier})`
        );
      }
    }
  });
});
