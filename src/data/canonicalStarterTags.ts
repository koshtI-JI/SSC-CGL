import type { QuestionInput, SubjectKey } from '../types/exam';

export interface CanonicalTagTriple {
  subjectId: string;
  subSectionId: string;
  microTopicId: string;
}

const DIRECT_TOPIC_MAP: Record<string, Record<string, CanonicalTagTriple>> = {
  quant: {
    Percentage: {
      subjectId: 'quant',
      subSectionId: 'quant__arithmetic',
      microTopicId: 'quant__arithmetic__percentage',
    },
    'Profit & Loss': {
      subjectId: 'quant',
      subSectionId: 'quant__arithmetic',
      microTopicId: 'quant__arithmetic__profit_loss',
    },
    Discount: {
      subjectId: 'quant',
      subSectionId: 'quant__arithmetic',
      microTopicId: 'quant__arithmetic__profit_loss',
    },
    'Time & Work': {
      subjectId: 'quant',
      subSectionId: 'quant__arithmetic',
      microTopicId: 'quant__arithmetic__time_work',
    },
    'Pipes & Cisterns': {
      subjectId: 'quant',
      subSectionId: 'quant__arithmetic',
      microTopicId: 'quant__arithmetic__time_work',
    },
    'Compound Interest': {
      subjectId: 'quant',
      subSectionId: 'quant__arithmetic',
      microTopicId: 'quant__arithmetic__si_ci',
    },
    'Simple Interest': {
      subjectId: 'quant',
      subSectionId: 'quant__arithmetic',
      microTopicId: 'quant__arithmetic__si_ci',
    },
    'Ratio & Proportion': {
      subjectId: 'quant',
      subSectionId: 'quant__arithmetic',
      microTopicId: 'quant__arithmetic__ratio',
    },
    'Mixture & Alligation': {
      subjectId: 'quant',
      subSectionId: 'quant__arithmetic',
      microTopicId: 'quant__arithmetic__ratio',
    },
    Partnership: {
      subjectId: 'quant',
      subSectionId: 'quant__arithmetic',
      microTopicId: 'quant__arithmetic__ratio',
    },
    Average: {
      subjectId: 'quant',
      subSectionId: 'quant__arithmetic',
      microTopicId: 'quant__arithmetic__average',
    },
    Statistics: {
      subjectId: 'quant',
      subSectionId: 'quant__arithmetic',
      microTopicId: 'quant__arithmetic__average',
    },
    'Time Speed & Distance': {
      subjectId: 'quant',
      subSectionId: 'quant__arithmetic',
      microTopicId: 'quant__arithmetic__tsd',
    },
    'Boats & Streams': {
      subjectId: 'quant',
      subSectionId: 'quant__arithmetic',
      microTopicId: 'quant__arithmetic__tsd',
    },
    'Number System': {
      subjectId: 'quant',
      subSectionId: 'quant__arithmetic',
      microTopicId: 'quant__arithmetic__number_system',
    },
    'HCF & LCM': {
      subjectId: 'quant',
      subSectionId: 'quant__arithmetic',
      microTopicId: 'quant__arithmetic__number_system',
    },
    'Surds & Indices': {
      subjectId: 'quant',
      subSectionId: 'quant__arithmetic',
      microTopicId: 'quant__arithmetic__number_system',
    },
    Algebra: {
      subjectId: 'quant',
      subSectionId: 'quant__advanced_maths',
      microTopicId: 'quant__advanced_maths__algebra',
    },
    Geometry: {
      subjectId: 'quant',
      subSectionId: 'quant__advanced_maths',
      microTopicId: 'quant__advanced_maths__geometry',
    },
    Trigonometry: {
      subjectId: 'quant',
      subSectionId: 'quant__advanced_maths',
      microTopicId: 'quant__advanced_maths__trigonometry',
    },
    'Height & Distance': {
      subjectId: 'quant',
      subSectionId: 'quant__advanced_maths',
      microTopicId: 'quant__advanced_maths__trigonometry',
    },
    'Mensuration 2D': {
      subjectId: 'quant',
      subSectionId: 'quant__advanced_maths',
      microTopicId: 'quant__advanced_maths__mensuration',
    },
    'Mensuration 3D': {
      subjectId: 'quant',
      subSectionId: 'quant__advanced_maths',
      microTopicId: 'quant__advanced_maths__mensuration',
    },
    'Data Interpretation': {
      subjectId: 'quant',
      subSectionId: 'quant__advanced_maths',
      microTopicId: 'quant__advanced_maths__di',
    },
  },
  reasoning: {
    'Number Series': {
      subjectId: 'reasoning',
      subSectionId: 'reasoning__verbal_logical',
      microTopicId: 'reasoning__verbal_logical__series',
    },
    'Letter Series': {
      subjectId: 'reasoning',
      subSectionId: 'reasoning__verbal_logical',
      microTopicId: 'reasoning__verbal_logical__series',
    },
    Analogy: {
      subjectId: 'reasoning',
      subSectionId: 'reasoning__verbal_logical',
      microTopicId: 'reasoning__verbal_logical__analogy',
    },
    'Analogy (Numbers)': {
      subjectId: 'reasoning',
      subSectionId: 'reasoning__verbal_logical',
      microTopicId: 'reasoning__verbal_logical__analogy',
    },
    'Letter Analogy': {
      subjectId: 'reasoning',
      subSectionId: 'reasoning__verbal_logical',
      microTopicId: 'reasoning__verbal_logical__analogy',
    },
    'Coding-Decoding': {
      subjectId: 'reasoning',
      subSectionId: 'reasoning__verbal_logical',
      microTopicId: 'reasoning__verbal_logical__coding',
    },
    'Odd One Out': {
      subjectId: 'reasoning',
      subSectionId: 'reasoning__verbal_logical',
      microTopicId: 'reasoning__verbal_logical__classification',
    },
    'Dictionary Order': {
      subjectId: 'reasoning',
      subSectionId: 'reasoning__verbal_logical',
      microTopicId: 'reasoning__verbal_logical__classification',
    },
    'Logical Sequence': {
      subjectId: 'reasoning',
      subSectionId: 'reasoning__verbal_logical',
      microTopicId: 'reasoning__verbal_logical__classification',
    },
    'Direction Sense': {
      subjectId: 'reasoning',
      subSectionId: 'reasoning__verbal_logical',
      microTopicId: 'reasoning__verbal_logical__direction',
    },
    'Blood Relations': {
      subjectId: 'reasoning',
      subSectionId: 'reasoning__verbal_logical',
      microTopicId: 'reasoning__verbal_logical__blood',
    },
    Syllogism: {
      subjectId: 'reasoning',
      subSectionId: 'reasoning__verbal_logical',
      microTopicId: 'reasoning__verbal_logical__syllogism',
    },
    'Mathematical Operations': {
      subjectId: 'reasoning',
      subSectionId: 'reasoning__verbal_logical',
      microTopicId: 'reasoning__verbal_logical__math_ops',
    },
    'Missing Number': {
      subjectId: 'reasoning',
      subSectionId: 'reasoning__verbal_logical',
      microTopicId: 'reasoning__verbal_logical__math_ops',
    },
    'Clock Angle': {
      subjectId: 'reasoning',
      subSectionId: 'reasoning__verbal_logical',
      microTopicId: 'reasoning__verbal_logical__math_ops',
    },
    Calendar: {
      subjectId: 'reasoning',
      subSectionId: 'reasoning__verbal_logical',
      microTopicId: 'reasoning__verbal_logical__math_ops',
    },
    'Order & Ranking': {
      subjectId: 'reasoning',
      subSectionId: 'reasoning__verbal_logical',
      microTopicId: 'reasoning__verbal_logical__seating',
    },
    'Seating Arrangement': {
      subjectId: 'reasoning',
      subSectionId: 'reasoning__verbal_logical',
      microTopicId: 'reasoning__verbal_logical__seating',
    },
    'Age Puzzle': {
      subjectId: 'reasoning',
      subSectionId: 'reasoning__verbal_logical',
      microTopicId: 'reasoning__verbal_logical__seating',
    },
    'Venn Diagram': {
      subjectId: 'reasoning',
      subSectionId: 'reasoning__verbal_logical',
      microTopicId: 'reasoning__verbal_logical__venn',
    },
    'Dice & Cubes': {
      subjectId: 'reasoning',
      subSectionId: 'reasoning__non_verbal',
      microTopicId: 'reasoning__non_verbal__dice',
    },
    'Counting Figures': {
      subjectId: 'reasoning',
      subSectionId: 'reasoning__non_verbal',
      microTopicId: 'reasoning__non_verbal__nonverbal',
    },
  },
  english: {
    Synonyms: {
      subjectId: 'english',
      subSectionId: 'english__vocabulary',
      microTopicId: 'english__vocabulary__vocab',
    },
    Antonyms: {
      subjectId: 'english',
      subSectionId: 'english__vocabulary',
      microTopicId: 'english__vocabulary__vocab',
    },
    'Idioms & Phrases': {
      subjectId: 'english',
      subSectionId: 'english__vocabulary',
      microTopicId: 'english__vocabulary__idioms',
    },
    'One-Word Substitution': {
      subjectId: 'english',
      subSectionId: 'english__vocabulary',
      microTopicId: 'english__vocabulary__ows',
    },
    'Spelling Correction': {
      subjectId: 'english',
      subSectionId: 'english__vocabulary',
      microTopicId: 'english__vocabulary__spelling',
    },
    'Spotting Errors': {
      subjectId: 'english',
      subSectionId: 'english__grammar_comprehension',
      microTopicId: 'english__grammar_comprehension__error',
    },
    'Sentence Improvement': {
      subjectId: 'english',
      subSectionId: 'english__grammar_comprehension',
      microTopicId: 'english__grammar_comprehension__improvement',
    },
    'Active & Passive Voice': {
      subjectId: 'english',
      subSectionId: 'english__grammar_comprehension',
      microTopicId: 'english__grammar_comprehension__voice',
    },
    'Direct & Indirect Speech': {
      subjectId: 'english',
      subSectionId: 'english__grammar_comprehension',
      microTopicId: 'english__grammar_comprehension__narration',
    },
    'Para-Jumbles (PQRS)': {
      subjectId: 'english',
      subSectionId: 'english__grammar_comprehension',
      microTopicId: 'english__grammar_comprehension__pqrs',
    },
    'Fill in the Blanks': {
      subjectId: 'english',
      subSectionId: 'english__grammar_comprehension',
      microTopicId: 'english__grammar_comprehension__fib',
    },
  },
};

const GA_STEM_RULES: Array<{ test: RegExp; tag: CanonicalTagTriple }> = [
  // Polity
  {
    test: /untouchability|fundamental right|writs?/i,
    tag: {
      subjectId: 'ga_polity',
      subSectionId: 'ga_polity__rights_duties',
      microTopicId: 'ga_polity__rights_duties__fundamental_rights',
    },
  },
  {
    test: /constitutional amendment|voting age/i,
    tag: {
      subjectId: 'ga_polity',
      subSectionId: 'ga_polity__constitution_basics',
      microTopicId: 'ga_polity__constitution_basics__constitutional_amendments',
    },
  },
  {
    test: /schedule of|disqualification/i,
    tag: {
      subjectId: 'ga_polity',
      subSectionId: 'ga_polity__constitution_basics',
      microTopicId: 'ga_polity__constitution_basics__schedules',
    },
  },
  {
    test: /president of india/i,
    tag: {
      subjectId: 'ga_polity',
      subSectionId: 'ga_polity__union_govt',
      microTopicId: 'ga_polity__union_govt__president_vp',
    },
  },
  {
    test: /rajya sabha|parliament|lok sabha/i,
    tag: {
      subjectId: 'ga_polity',
      subSectionId: 'ga_polity__union_govt',
      microTopicId: 'ga_polity__union_govt__parliament',
    },
  },
  // History & Art/Culture
  {
    test: /indus valley|dancing girl|mohenjo|harappa/i,
    tag: {
      subjectId: 'ga_history',
      subSectionId: 'ga_history__ancient',
      microTopicId: 'ga_history__ancient__indus_valley',
    },
  },
  {
    test: /tarain|ghori|sultanate/i,
    tag: {
      subjectId: 'ga_history',
      subSectionId: 'ga_history__medieval',
      microTopicId: 'ga_history__medieval__delhi_sultanate',
    },
  },
  {
    test: /lahore session|indian national congress|inc\b/i,
    tag: {
      subjectId: 'ga_history',
      subSectionId: 'ga_history__modern',
      microTopicId: 'ga_history__modern__inc_sessions',
    },
  },
  {
    test: /bardoli|satyagraha|gandhi/i,
    tag: {
      subjectId: 'ga_history',
      subSectionId: 'ga_history__modern',
      microTopicId: 'ga_history__modern__gandhian_movements',
    },
  },
  {
    test: /arya samaj|forward bloc|battle of plassey/i,
    tag: {
      subjectId: 'ga_history',
      subSectionId: 'ga_history__modern',
      microTopicId: 'ga_history__modern__national_movement',
    },
  },
  {
    test: /sattriya|birju maharaj|rukmini devi|classical dance/i,
    tag: {
      subjectId: 'ga_history',
      subSectionId: 'ga_history__art_culture',
      microTopicId: 'ga_history__art_culture__classical_dances',
    },
  },
  {
    test: /hornbill festival/i,
    tag: {
      subjectId: 'ga_static_gk',
      subSectionId: 'ga_static_gk__culture_arts',
      microTopicId: 'ga_static_gk__culture_arts__festivals',
    },
  },
  {
    test: /arthashastra|autobiography|race of my life/i,
    tag: {
      subjectId: 'ga_static_gk',
      subSectionId: 'ga_static_gk__culture_arts',
      microTopicId: 'ga_static_gk__culture_arts__books_authors',
    },
  },
  // Geography & Environment
  {
    test: /kaziranga|keibul lamjao|national park/i,
    tag: {
      subjectId: 'ga_geography',
      subSectionId: 'ga_geography__environment_ecology',
      microTopicId: 'ga_geography__environment_ecology__national_parks',
    },
  },
  {
    test: /dakshin ganga|sorrow of bihar|devprayag|river|ganga/i,
    tag: {
      subjectId: 'ga_geography',
      subSectionId: 'ga_geography__indian_geo',
      microTopicId: 'ga_geography__indian_geo__rivers_lakes',
    },
  },
  {
    test: /mountain pass|zoji la|srinagar|leh/i,
    tag: {
      subjectId: 'ga_geography',
      subSectionId: 'ga_geography__indian_geo',
      microTopicId: 'ga_geography__indian_geo__mountains_plateaus',
    },
  },
  {
    test: /regur soil|cotton cultivation|soil/i,
    tag: {
      subjectId: 'ga_geography',
      subSectionId: 'ga_geography__indian_geo',
      microTopicId: 'ga_geography__indian_geo__soils',
    },
  },
  {
    test: /ozone layer|atmosphere|stratosphere/i,
    tag: {
      subjectId: 'ga_geography',
      subSectionId: 'ga_geography__physical_world',
      microTopicId: 'ga_geography__physical_world__physical_geography',
    },
  },
  // Economy
  {
    test: /repo rate|monetary policy|reserve bank|\brbi\b/i,
    tag: {
      subjectId: 'ga_economy',
      subSectionId: 'ga_economy__banking_fiscal',
      microTopicId: 'ga_economy__banking_fiscal__rbi',
    },
  },
  {
    test: /goods and services tax|\bgst\b/i,
    tag: {
      subjectId: 'ga_economy',
      subSectionId: 'ga_economy__banking_fiscal',
      microTopicId: 'ga_economy__banking_fiscal__taxation',
    },
  },
  {
    test: /five-year plan|harrod-domar|mahalanobis/i,
    tag: {
      subjectId: 'ga_economy',
      subSectionId: 'ga_economy__development_schemes',
      microTopicId: 'ga_economy__development_schemes__planning_development',
    },
  },
  {
    test: /lorenz curve|income inequality|poverty/i,
    tag: {
      subjectId: 'ga_economy',
      subSectionId: 'ga_economy__development_schemes',
      microTopicId: 'ga_economy__development_schemes__poverty_employment',
    },
  },
  // General Science
  {
    test: /\bsi unit\b|electrical resistance|electric charge/i,
    tag: {
      subjectId: 'ga_science',
      subSectionId: 'ga_science__physics_chem',
      microTopicId: 'ga_science__physics_chem__units_measurements',
    },
  },
  {
    test: /barometer|ammeter|instrument/i,
    tag: {
      subjectId: 'ga_science',
      subSectionId: 'ga_science__physics_chem',
      microTopicId: 'ga_science__physics_chem__scientific_instruments',
    },
  },
  {
    test: /optical|refraction|swimming pool/i,
    tag: {
      subjectId: 'ga_science',
      subSectionId: 'ga_science__physics_chem',
      microTopicId: 'ga_science__physics_chem__physics',
    },
  },
  {
    test: /baking soda|bicarbonate|\bph value\b|brass|alloy|calcium sulfate|liquid state/i,
    tag: {
      subjectId: 'ga_science',
      subSectionId: 'ga_science__physics_chem',
      microTopicId: 'ga_science__physics_chem__chemistry',
    },
  },
  {
    test: /vitamin|blood clotting|iodine|deficiency|goitre|scurvy/i,
    tag: {
      subjectId: 'ga_science',
      subSectionId: 'ga_science__biology_life',
      microTopicId: 'ga_science__biology_life__diseases_nutrition',
    },
  },
  {
    test: /powerhouse of the cell|mitochondria|organelle/i,
    tag: {
      subjectId: 'ga_science',
      subSectionId: 'ga_science__biology_life',
      microTopicId: 'ga_science__biology_life__biology',
    },
  },
  {
    test: /blood group|universal donor|human/i,
    tag: {
      subjectId: 'ga_science',
      subSectionId: 'ga_science__biology_life',
      microTopicId: 'ga_science__biology_life__human_body',
    },
  },
];

const GA_TOPIC_FALLBACK: Record<string, CanonicalTagTriple> = {
  'Ancient History': {
    subjectId: 'ga_history',
    subSectionId: 'ga_history__ancient',
    microTopicId: 'ga_history__ancient__indus_valley',
  },
  'Medieval History': {
    subjectId: 'ga_history',
    subSectionId: 'ga_history__medieval',
    microTopicId: 'ga_history__medieval__delhi_sultanate',
  },
  'Modern History': {
    subjectId: 'ga_history',
    subSectionId: 'ga_history__modern',
    microTopicId: 'ga_history__modern__national_movement',
  },
  History: {
    subjectId: 'ga_history',
    subSectionId: 'ga_history__modern',
    microTopicId: 'ga_history__modern__national_movement',
  },
  'Art & Culture': {
    subjectId: 'ga_history',
    subSectionId: 'ga_history__art_culture',
    microTopicId: 'ga_history__art_culture__classical_dances',
  },
  'Indian Polity': {
    subjectId: 'ga_polity',
    subSectionId: 'ga_polity__constitution_basics',
    microTopicId: 'ga_polity__constitution_basics__constitution',
  },
  'Polity & Constitution': {
    subjectId: 'ga_polity',
    subSectionId: 'ga_polity__constitution_basics',
    microTopicId: 'ga_polity__constitution_basics__constitution',
  },
  'Indian Geography': {
    subjectId: 'ga_geography',
    subSectionId: 'ga_geography__indian_geo',
    microTopicId: 'ga_geography__indian_geo__indian_geography',
  },
  Geography: {
    subjectId: 'ga_geography',
    subSectionId: 'ga_geography__indian_geo',
    microTopicId: 'ga_geography__indian_geo__indian_geography',
  },
  'World Geography': {
    subjectId: 'ga_geography',
    subSectionId: 'ga_geography__physical_world',
    microTopicId: 'ga_geography__physical_world__world_geography',
  },
  'Indian Economy': {
    subjectId: 'ga_economy',
    subSectionId: 'ga_economy__macro_basics',
    microTopicId: 'ga_economy__macro_basics__basic_economics',
  },
  Economy: {
    subjectId: 'ga_economy',
    subSectionId: 'ga_economy__macro_basics',
    microTopicId: 'ga_economy__macro_basics__basic_economics',
  },
  Physics: {
    subjectId: 'ga_science',
    subSectionId: 'ga_science__physics_chem',
    microTopicId: 'ga_science__physics_chem__physics',
  },
  Chemistry: {
    subjectId: 'ga_science',
    subSectionId: 'ga_science__physics_chem',
    microTopicId: 'ga_science__physics_chem__chemistry',
  },
  Biology: {
    subjectId: 'ga_science',
    subSectionId: 'ga_science__biology_life',
    microTopicId: 'ga_science__biology_life__biology',
  },
  'General Science': {
    subjectId: 'ga_science',
    subSectionId: 'ga_science__biology_life',
    microTopicId: 'ga_science__biology_life__diseases_nutrition',
  },
  'Books & Authors': {
    subjectId: 'ga_static_gk',
    subSectionId: 'ga_static_gk__culture_arts',
    microTopicId: 'ga_static_gk__culture_arts__books_authors',
  },
  'Static GK': {
    subjectId: 'ga_static_gk',
    subSectionId: 'ga_static_gk__orgs_places_misc',
    microTopicId: 'ga_static_gk__orgs_places_misc__misc_static_gk',
  },
  'Static GK & Awards': {
    subjectId: 'ga_static_gk',
    subSectionId: 'ga_static_gk__awards_sports_days',
    microTopicId: 'ga_static_gk__awards_sports_days__awards_honours',
  },
};

export function resolveBuiltInQuestionTags(
  subject: SubjectKey,
  topic: string,
  questionEn: string
): CanonicalTagTriple | null {
  if (subject !== 'ga') {
    return DIRECT_TOPIC_MAP[subject]?.[topic] ?? null;
  }

  for (const rule of GA_STEM_RULES) {
    if (rule.test.test(questionEn)) {
      return rule.tag;
    }
  }

  return GA_TOPIC_FALLBACK[topic] ?? null;
}

export function enrichBuiltInQuestionSeed<T extends QuestionInput>(seed: T): T {
  const tags = resolveBuiltInQuestionTags(seed.subject, seed.topic, seed.questionEn);
  const hasBilingual = Boolean(seed.questionHi && seed.optionsHi?.length === 4);
  const yearMatch = seed.yearTag?.match(/\b(20\d{2})\b/);
  return {
    ...seed,
    ...(tags
      ? {
          subjectId: seed.subjectId || tags.subjectId,
          subSectionId: seed.subSectionId || tags.subSectionId,
          microTopicId: seed.microTopicId || tags.microTopicId,
        }
      : {}),
    language: seed.language || (hasBilingual ? 'bilingual' : 'en'),
    verificationStatus:
      seed.verificationStatus ||
      (seed.yearTag && /PYQ/i.test(seed.yearTag) ? 'verified_pyq' : 'admin_verified'),
    schemaVersion: seed.schemaVersion ?? 2,
    ...(yearMatch && !seed.metadata
      ? {
          metadata: {
            exam: 'SSC CGL',
            year: yearMatch[1],
            tier: /tier-?ii|tier\s*2/i.test(seed.yearTag || '') ? 'Tier-II' : 'Tier-I',
            shift: 'Verified Bank',
          },
        }
      : {}),
  };
}
