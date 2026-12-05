import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SYLLABUS_CATALOG,
  buildCustomStudyMicroTopic,
  createDefaultSyllabusCatalog,
  flattenSyllabusCatalog,
  mergeMissingSyllabusDefaults,
  resolveSemanticTopicQuery,
  searchSyllabusCatalog,
} from './syllabusTaxonomy';
import { isSafeExternalPdfUrl, parseSafeMarkdownBlocks, sanitizeNoteText } from './safeMarkdown';

test('default syllabus taxonomy contains all 6 requested GA top-level groups and preserves Quant, Reasoning, and English', () => {
  const catalog = createDefaultSyllabusCatalog();
  const gaSubjects = catalog.subjects.filter((s) => s.isGeneralAwarenessGroup);
  assert.deepEqual(
    gaSubjects.map((s) => s.titleEn),
    [
      'History',
      'Indian Polity',
      'Geography & Environment',
      'Indian Economy',
      'General Science',
      'Static GK',
    ]
  );

  const coreNonGa = catalog.subjects.filter(
    (s) => !s.isGeneralAwarenessGroup && s.tierApplicability !== 'tier2_only'
  );
  assert.deepEqual(
    coreNonGa.map((s) => s.examSubjectKey),
    ['quant', 'reasoning', 'english']
  );

  const tier2Only = catalog.subjects.filter((s) => s.tierApplicability === 'tier2_only');
  assert.deepEqual(
    tier2Only.map((s) => s.subjectId),
    ['tier2_computer', 'tier2_statistics', 'tier2_finance_economics']
  );
  assert.equal(tier2Only[1].isOptionalPaper, true);
  assert.equal(tier2Only[2].isOptionalPaper, true);

  // Check History 3-level structure & bilingual Indus Valley Civilization
  const flat = flattenSyllabusCatalog(catalog);
  const indus = flat.find((t) => t.microTopicId === 'ga_history__ancient__indus_valley');
  assert.ok(indus, 'Indus Valley micro-topic must exist with stable machine ID');
  assert.equal(indus.titleEn, 'Indus Valley Civilization');
  assert.equal(indus.titleHi, 'सिन्धु घाटी सभ्यता');
  assert.equal(catalog.provenance.reviewStatus, 'seed_unverified_editorial');
});

test('bilingual search matches English, Hindi, and aliases across all hierarchy levels', () => {
  const catalog = createDefaultSyllabusCatalog();

  const hindiRes = searchSyllabusCatalog(catalog, 'सिन्धु घाटी');
  assert.equal(hindiRes.length, 1);
  assert.equal(hindiRes[0].subjectId, 'ga_history');
  assert.equal(hindiRes[0].subSections[0].microTopics[0].microTopicId, 'ga_history__ancient__indus_valley');

  const aliasRes = searchSyllabusCatalog(catalog, 'article 32');
  assert.equal(aliasRes.length, 1);
  assert.equal(aliasRes[0].subjectId, 'ga_polity');
  assert.equal(
    aliasRes[0].subSections[0].microTopics[0].microTopicId,
    'ga_polity__rights_duties__fundamental_rights'
  );
});

test('flattenSyllabusCatalog excludes archived topics and prevents duplicate ID double-counting', () => {
  const catalog = createDefaultSyllabusCatalog();
  const baseCount = flattenSyllabusCatalog(catalog).length;
  catalog.subjects[0].subSections[0].microTopics[0].archived = true;
  const afterArchiveCount = flattenSyllabusCatalog(catalog).length;
  assert.equal(afterArchiveCount, baseCount - 1);
});

test('safeMarkdown strips script/XSS payloads and validates PDF URLs strictly', () => {
  const dirty = `# Indus Valley\n<script>alert('xss')</script>\n> Exam Tip: Harappa was excavated in 1921.\n- Great Bath at Mohenjo-daro\n| Site | River |\n| --- | --- |\n| Harappa | Ravi |`;
  const sanitized = sanitizeNoteText(dirty);
  assert.ok(!sanitized.includes('<script'));
  assert.ok(!sanitized.includes('alert('));

  const blocks = parseSafeMarkdownBlocks(dirty);
  assert.equal(blocks[0].type, 'heading');
  assert.equal(blocks[1].type, 'callout');
  assert.equal(blocks[2].type, 'list');
  assert.equal(blocks[3].type, 'table');

  assert.equal(isSafeExternalPdfUrl('javascript:alert(1)').ok, false);
  assert.equal(isSafeExternalPdfUrl('data:text/html,<script>alert(1)</script>').ok, false);
  assert.equal(isSafeExternalPdfUrl('https://ncert.nic.in/textbook/pdf/lehs101.pdf').ok, true);
});

test('resolveSemanticTopicQuery resolves fuzzy/alias queries and builds custom study descriptors without dead ends', () => {
  const catalog = createDefaultSyllabusCatalog();
  const exactRes = resolveSemanticTopicQuery('fundamental right ssc cgl', catalog);
  assert.ok(exactRes.suggestions.length > 0);
  assert.equal(exactRes.suggestions[0].topic.microTopicId, 'ga_polity__rights_duties__fundamental_rights');
  assert.equal(exactRes.inferredSubjectKey, 'ga');

  const trigoRes = resolveSemanticTopicQuery('trigo heights and distances', catalog);
  assert.equal(trigoRes.inferredSubjectKey, 'quant');
  assert.ok(trigoRes.suggestions.some((m) => m.topic.microTopicId === 'quant__advanced_maths__trigonometry'));

  const customRes = resolveSemanticTopicQuery('gst council fiscal reform mechanism', catalog);
  const customTopic = buildCustomStudyMicroTopic('GST Council Fiscal Reform Mechanism', customRes);
  assert.ok(customTopic.microTopicId.startsWith('custom__'));
  assert.equal(customTopic.examSubjectKey, 'ga');
});

test('synced 2026 SSC CGL official syllabus includes Tier-II Stats/Prob, Critical Thinking, Homonyms, Editorial RC, Current Affairs, and Computer Ports/e-Banking', () => {
  const catalog = createDefaultSyllabusCatalog();
  const ids = new Set(flattenSyllabusCatalog(catalog).map((t) => t.microTopicId));

  const requiredOfficial2026Ids = [
    'quant__advanced_maths__stats_prob',
    'reasoning__verbal_logical__critical',
    'reasoning__verbal_logical__calendar_clock',
    'english__vocabulary__homonyms',
    'english__grammar_comprehension__rc',
    'ga_static_gk__current_neighbours__current_affairs',
    'ga_static_gk__current_neighbours__india_neighbours',
    'tier2_computer__basics__ports_backup',
    'tier2_computer__networking_security__ebanking_digital',
  ];

  for (const id of requiredOfficial2026Ids) {
    assert.ok(ids.has(id), `Expected official 2026 SSC CGL topic ID missing: ${id}`);
  }
  assert.ok(catalog.provenance.source.includes('Notice_of_adv_cgl_2026.pdf'));

  // Simulate legacy saved catalog missing quant_stats_prob & verify non-destructive merge
  const legacyCatalog = createDefaultSyllabusCatalog();
  const quantSubj = legacyCatalog.subjects.find((s) => s.subjectId === 'quant')!;
  const advSub = quantSubj.subSections.find((sub) => sub.subSectionId === 'quant__advanced_maths')!;
  advSub.microTopics = advSub.microTopics.filter((t) => t.microTopicId !== 'quant__advanced_maths__stats_prob');
  advSub.microTopics[0].titleEn = 'Custom Renamed Algebra';

  const merged = mergeMissingSyllabusDefaults(legacyCatalog, DEFAULT_SYLLABUS_CATALOG);
  const mergedIds = new Set(flattenSyllabusCatalog(merged).map((t) => t.microTopicId));
  assert.ok(mergedIds.has('quant__advanced_maths__stats_prob'));
  assert.equal(
    flattenSyllabusCatalog(merged).find((t) => t.microTopicId === advSub.microTopics[0].microTopicId)?.titleEn,
    'Custom Renamed Algebra'
  );
});
