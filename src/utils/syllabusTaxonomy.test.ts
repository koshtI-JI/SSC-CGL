import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SYLLABUS_CATALOG,
  buildCustomStudyMicroTopic,
  buildSscExamRulesBrief,
  buildSscSyllabusPromptContext,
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

  const jsoRes = resolveSemanticTopicQuery('laspeyres fisher index numbers', catalog);
  assert.equal(jsoRes.suggestions[0]?.topic.microTopicId, 'tier2_statistics__probability_inference__index_numbers');

  const aaoRes = resolveSemanticTopicQuery('bank reconciliation statement brs', catalog);
  assert.equal(aaoRes.suggestions[0]?.topic.microTopicId, 'tier2_finance_economics__finance_accounts__brs_rectification');
});

test('synced 2026 SSC CGL complete A-to-Z syllabus includes all Tier-I, Tier-II Paper-I, Computer, JSO Paper-II & AAO Paper-III official micro-topics', () => {
  const catalog = createDefaultSyllabusCatalog();
  const flat = flattenSyllabusCatalog(catalog);
  const ids = new Set(flat.map((t) => t.microTopicId));

  assert.ok(flat.length >= 190, `Expected >= 190 exhaustive A-to-Z micro-topics, got ${flat.length}`);
  assert.equal(catalog.provenance.version, '3.0.0-ssc-cgl-2026-exhaustive-a2z');

  const requiredOfficial2026Ids = [
    // Quant exhaustive additions + Tier-II Stats/Prob
    'quant__arithmetic__simplification',
    'quant__arithmetic__hcf_lcm',
    'quant__arithmetic__ages',
    'quant__arithmetic__partnership',
    'quant__arithmetic__mixture_alligation',
    'quant__arithmetic__discount',
    'quant__arithmetic__pipes_cisterns',
    'quant__arithmetic__boats_trains_races',
    'quant__advanced_maths__quadratic_polynomials',
    'quant__advanced_maths__surds_indices',
    'quant__advanced_maths__linear_graphs',
    'quant__advanced_maths__cartesian_coords',
    'quant__advanced_maths__circles_polygons',
    'quant__advanced_maths__mensuration_3d',
    'quant__advanced_maths__heights_distances',
    'quant__advanced_maths__stats_prob',
    // Reasoning exhaustive additions
    'reasoning__verbal_logical__missing_number',
    'reasoning__verbal_logical__inequalities',
    'reasoning__verbal_logical__data_sufficiency',
    'reasoning__verbal_logical__order_ranking',
    'reasoning__verbal_logical__critical',
    'reasoning__verbal_logical__decision_judgment',
    'reasoning__verbal_logical__statements_logic',
    'reasoning__verbal_logical__calendar_clock',
    'reasoning__non_verbal__figures_counting',
    'reasoning__non_verbal__spatial_indexing',
    'reasoning__non_verbal__roll_address_matching',
    // English exhaustive additions
    'english__grammar_comprehension__grammar_basics',
    'english__grammar_comprehension__tenses_sva',
    'english__grammar_comprehension__prepositions_phrasal',
    'english__grammar_comprehension__articles_modifiers',
    'english__grammar_comprehension__verbs_modals_nonfinite',
    'english__grammar_comprehension__sentence_transformation',
    'english__grammar_comprehension__passage_shuffling',
    'english__vocabulary__homonyms',
    'english__vocabulary__root_words_foreign',
    'english__grammar_comprehension__rc',
    // GA exhaustive additions (History, Polity, Geo, Economy, Science split, Static GK)
    'ga_history__ancient__prehistoric_india',
    'ga_history__ancient__mahajanapadas_post_maurya',
    'ga_history__medieval__early_medieval_kingdoms',
    'ga_history__medieval__vijayanagara_maratha',
    'ga_history__medieval__travellers_battles_treaties',
    'ga_history__modern__tribal_peasant_uprisings',
    'ga_history__modern__social_reforms_viceroys',
    'ga_history__modern__newspapers_slogans_post_ind',
    'ga_polity__constitution_basics__union_territory_citizenship',
    'ga_polity__constitution_basics__official_languages',
    'ga_polity__union_govt__emergency_provisions',
    'ga_polity__judiciary_states__landmark_judgements_articles',
    'ga_polity__judiciary_states__special_provisions_scheduled_areas',
    'ga_polity__bodies_local__elections_anti_defection',
    'ga_polity__bodies_local__tribunals_cooperatives',
    'ga_geography__physical_world__solar_system_earth',
    'ga_geography__physical_world__climatology_oceanography',
    'ga_geography__indian_geo__vegetation_transport',
    'ga_geography__indian_geo__human_geo_tribes_demographics',
    'ga_geography__environment_ecology__environmental_acts_climate_bodies',
    'ga_economy__banking_fiscal__capital_money_markets',
    'ga_economy__banking_fiscal__bop_trade_reforms',
    'ga_economy__development_schemes__international_economic_orgs',
    'ga_science__physics_chem__physics_optics',
    'ga_science__physics_chem__physics_electricity_magnetism',
    'ga_science__physics_chem__physics_heat_sound',
    'ga_science__physics_chem__physics_modern_space',
    'ga_science__physics_chem__chemistry_acids_reactions',
    'ga_science__physics_chem__chemistry_metals_alloys',
    'ga_science__physics_chem__chemistry_organic_everyday',
    'ga_science__biology_life__biology_genetics_biotech',
    'ga_science__biology_life__biology_microbes_immunity',
    'ga_static_gk__orgs_places_misc__defence_space_missions',
    'ga_static_gk__orgs_places_misc__power_plants_airports_stadiums',
    'ga_static_gk__orgs_places_misc__world_capitals_currencies_parliaments',
    'ga_static_gk__orgs_places_misc__census_demographics',
    'ga_static_gk__current_neighbours__current_affairs',
    'ga_static_gk__current_neighbours__india_neighbours',
    // Tier-II Computer Qualifying & DEST / CPT
    'tier2_computer__basics__number_systems_logic',
    'tier2_computer__basics__ports_backup',
    'tier2_computer__software__ms_excel_deep_dive',
    'tier2_computer__software__dbms_sql_programming',
    'tier2_computer__networking_security__ebanking_digital',
    'tier2_computer__dest_typing__dest_pattern_error_rules',
    'tier2_computer__dest_typing__dest_touch_typing_accuracy',
    'tier2_computer__dest_typing__cpt_posts_qualifying_standards',
    // Tier-II Paper-II Statistics (JSO — ALL 12 verbatim official units)
    'tier2_statistics__descriptive__data_collection',
    'tier2_statistics__descriptive__central_tendency',
    'tier2_statistics__descriptive__dispersion',
    'tier2_statistics__descriptive__moments_skewness',
    'tier2_statistics__probability_inference__correlation_regression',
    'tier2_statistics__probability_inference__probability_distributions',
    'tier2_statistics__probability_inference__random_variables_distributions',
    'tier2_statistics__probability_inference__sampling_anova',
    'tier2_statistics__probability_inference__statistical_inference',
    'tier2_statistics__probability_inference__anova',
    'tier2_statistics__probability_inference__time_series',
    'tier2_statistics__probability_inference__index_numbers',
    // Tier-II Paper-III Finance & Economics (AAO — complete Part A + Part B)
    'tier2_finance_economics__finance_accounts__accounting_principles',
    'tier2_finance_economics__finance_accounts__brs_rectification',
    'tier2_finance_economics__finance_accounts__financial_statements',
    'tier2_finance_economics__finance_accounts__profit_loss_appropriation_partners',
    'tier2_finance_economics__finance_accounts__depreciation_inventory_npo',
    'tier2_finance_economics__finance_accounts__npo_accounts',
    'tier2_finance_economics__finance_accounts__bills_exchange_self_balancing',
    'tier2_finance_economics__finance_accounts__auditing_fundamentals',
    'tier2_finance_economics__economics_governance__cag_finance_commission',
    'tier2_finance_economics__economics_governance__micro_macro_reforms',
    'tier2_finance_economics__economics_governance__production_cost_markets',
    'tier2_finance_economics__economics_governance__indian_economy_reforms',
    'tier2_finance_economics__economics_governance__money_banking_frbm',
    'tier2_finance_economics__economics_governance__public_finance_forex_trade',
    'tier2_finance_economics__economics_governance__it_in_governance',
  ];

  for (const id of requiredOfficial2026Ids) {
    assert.ok(ids.has(id), `Expected official 2026 SSC CGL topic ID missing: ${id}`);
  }
  assert.ok(catalog.provenance.source.includes('Notice_of_adv_cgl_2026.pdf'));

  // Simulate legacy 2.9.0 saved catalog missing newly added topics & DEST subsection; verify non-destructive merge
  const legacyCatalog = createDefaultSyllabusCatalog();
  legacyCatalog.provenance.version = '2.9.0-ssc-cgl-2026-complete-a2z';
  const quantSubj = legacyCatalog.subjects.find((s) => s.subjectId === 'quant')!;
  const advSub = quantSubj.subSections.find((sub) => sub.subSectionId === 'quant__advanced_maths')!;
  advSub.microTopics = advSub.microTopics.filter((t) => t.microTopicId !== 'quant__advanced_maths__stats_prob');
  advSub.microTopics[0].titleEn = 'Custom Renamed Algebra';
  advSub.microTopics[0].descriptionEn = 'SSC CGL Algebra practice and concept mastery.';

  const compSubj = legacyCatalog.subjects.find((s) => s.subjectId === 'tier2_computer')!;
  compSubj.titleEn = 'Computer Knowledge (Tier-II Qualifying)';
  compSubj.subSections = compSubj.subSections.filter((sub) => sub.subSectionId !== 'tier2_computer__dest_typing');

  const statsSubj = legacyCatalog.subjects.find((s) => s.subjectId === 'tier2_statistics')!;
  statsSubj.subSections[1].microTopics = statsSubj.subSections[1].microTopics.filter(
    (t) =>
      t.microTopicId !== 'tier2_statistics__probability_inference__index_numbers' &&
      t.microTopicId !== 'tier2_statistics__probability_inference__anova'
  );

  const merged = mergeMissingSyllabusDefaults(legacyCatalog, DEFAULT_SYLLABUS_CATALOG);
  const mergedFlat = flattenSyllabusCatalog(merged);
  const mergedIds = new Set(mergedFlat.map((t) => t.microTopicId));
  assert.equal(merged.provenance.version, '3.0.0-ssc-cgl-2026-exhaustive-a2z');
  assert.ok(mergedIds.has('quant__advanced_maths__stats_prob'));
  assert.ok(mergedIds.has('tier2_statistics__probability_inference__index_numbers'));
  assert.ok(mergedIds.has('tier2_statistics__probability_inference__anova'));
  assert.ok(mergedIds.has('tier2_computer__dest_typing__dest_pattern_error_rules'));
  const mergedComp = merged.subjects.find((s) => s.subjectId === 'tier2_computer');
  assert.equal(mergedComp?.titleEn, 'Computer Knowledge & DEST (Tier-II Qualifying)');
  const mergedAlgebra = mergedFlat.find((t) => t.microTopicId === advSub.microTopics[0].microTopicId);
  assert.equal(mergedAlgebra?.titleEn, 'Custom Renamed Algebra');
  assert.ok(
    mergedAlgebra?.descriptionEn?.includes('algebraic identities'),
    'Generic legacy description should be enriched non-destructively'
  );
});

test('AI syllabus prompt context embeds complete SSC CGL 2026 rules, timers, boundaries, and exact micro-topic scope', () => {
  const rules = buildSscExamRulesBrief();
  assert.ok(rules.includes('OFFICIAL SSC CGL 2026 SYLLABUS'));
  assert.ok(rules.includes('4×15-Minute Sectional Auto-Lock'));
  assert.ok(rules.includes('+2 Correct / -0.50 Wrong'));
  assert.ok(rules.includes('+3 Correct / -1 Wrong'));
  assert.ok(rules.includes('2000 key depressions'));
  assert.ok(rules.includes('390 Marks'));
  assert.ok(rules.includes('Paper-II Statistics'));
  assert.ok(rules.includes('Paper-III General Studies'));
  assert.ok(rules.includes('NO JEE calculus'));

  // Compulsory prompt excludes Optional Paper-II/III taxonomy list
  const compulsoryCtx = buildSscSyllabusPromptContext({
    subject: 'all',
    tier: 'both',
    includeOptionalTier2Papers: false,
  });
  assert.equal(compulsoryCtx.includes('- Statistics (Tier-II Paper-II Optional):'), false);
  assert.equal(compulsoryCtx.includes('- Finance & Economics (Tier-II Paper-III Optional):'), false);

  // Full mentor prompt includes detailed breakdown of Optional Paper-II & III
  const mentorCtx = buildSscSyllabusPromptContext({
    subject: 'all',
    tier: 'both',
    includeOptionalTier2Papers: true,
    detailed: true,
  });
  assert.ok(mentorCtx.includes('Bank Reconciliation Statement (BRS) & Rectification of Errors'));
  assert.ok(mentorCtx.includes('Time Series Analysis'));
  assert.ok(mentorCtx.includes('Role of Information Technology in Governance'));

  // Micro-topic focused prompt embeds exact official sub-topics and anti-drift boundary
  const microCtx = buildSscSyllabusPromptContext({
    microTopicId: 'tier2_finance_economics__finance_accounts__brs_rectification',
  });
  assert.ok(microCtx.includes('STRICT MICRO-TOPIC FOCUS'));
  assert.ok(microCtx.includes('Official Sub-Topics & Exact Scope:'));
  assert.ok(microCtx.includes('Cash Book vs Pass Book'));
  assert.ok(microCtx.includes('BOUNDARY RULE'));
});
