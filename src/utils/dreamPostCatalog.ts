import type {
  PhysicalChecklistState,
  QuestionDoc,
  SubjectKey,
  TopicMasteryEntry,
} from '../types/exam';
import type { CalculatedTestOutcome } from './examEngine';

export interface DreamPostSpec {
  id: string;
  label: string;
  ministry: string;
  tier1Cutoff: number; // Out of 200
  isInspector: boolean;
  physicalStandards?: {
    height: string;
    walking: string;
    cycling: string;
  };
}

export const DEFAULT_PHYSICAL_CHECKLIST: PhysicalChecklistState = {
  height: false,
  walking: false,
  cycling: false,
};

export const DREAM_POST_CATALOG: DreamPostSpec[] = [
  {
    id: 'aso_mea',
    label: 'ASO in MEA',
    ministry: 'Ministry of External Affairs',
    tier1Cutoff: 162,
    isInspector: false,
  },
  {
    id: 'aso_css',
    label: 'ASO in CSS',
    ministry: 'Central Secretariat Service',
    tier1Cutoff: 156,
    isInspector: false,
  },
  {
    id: 'inspector_it',
    label: 'Income Tax Inspector',
    ministry: 'CBDT (Department of Revenue)',
    tier1Cutoff: 158,
    isInspector: true,
    physicalStandards: {
      height: 'Height >= 157.5 cm (Male) / 152 cm (Female)',
      walking: 'Walking: 1600m in 15 min (Male) / 1 km in 20 min (Female)',
      cycling: 'Cycling: 8 km in 30 min (Male) / 3 km in 25 min (Female)',
    },
  },
  {
    id: 'inspector_gst',
    label: 'GST & Central Excise Inspector',
    ministry: 'CBIC (Indirect Taxes)',
    tier1Cutoff: 150,
    isInspector: true,
    physicalStandards: {
      height: 'Height >= 157.5 cm (Male) / 152 cm (Female) · Chest 81 cm',
      walking: 'Walking: 1600m in 15 min (Male) / 1 km in 20 min (Female)',
      cycling: 'Cycling: 8 km in 30 min (Male) / 3 km in 25 min (Female)',
    },
  },
  {
    id: 'inspector_po',
    label: 'Preventive Officer (Inspector)',
    ministry: 'CBIC Customs',
    tier1Cutoff: 152,
    isInspector: true,
    physicalStandards: {
      height: 'Height >= 157.5 cm (Male) / 152 cm (Female) · Chest 81 cm',
      walking: 'Walking: 1600m in 15 min (Male) / 1 km in 20 min (Female)',
      cycling: 'Cycling: 8 km in 30 min (Male) / 3 km in 25 min (Female)',
    },
  },
  {
    id: 'inspector_examiner',
    label: 'Examiner (Inspector)',
    ministry: 'CBIC Customs',
    tier1Cutoff: 155,
    isInspector: true,
    physicalStandards: {
      height: 'Height >= 157.5 cm (Male) / 152 cm (Female)',
      walking: 'Walking: 1600m in 15 min (Male) / 1 km in 20 min (Female)',
      cycling: 'Cycling: 8 km in 30 min (Male) / 3 km in 25 min (Female)',
    },
  },
  {
    id: 'aao',
    label: 'Assistant Audit Officer (AAO)',
    ministry: 'CAG of India',
    tier1Cutoff: 166,
    isInspector: false,
  },
  {
    id: 'si_cbi',
    label: 'Sub-Inspector (CBI)',
    ministry: 'Central Bureau of Investigation',
    tier1Cutoff: 154,
    isInspector: true,
    physicalStandards: {
      height: 'Height >= 165 cm (Male) / 150 cm (Female) · Vision 6/6 & 6/9',
      walking: 'Endurance / Walking readiness verified',
      cycling: 'Field mobility & Cycling stamina verified',
    },
  },
  {
    id: 'div_accountant',
    label: 'Divisional Accountant',
    ministry: 'CAG / State Works',
    tier1Cutoff: 151,
    isInspector: false,
  },
  {
    id: 'tax_assistant',
    label: 'Tax Assistant (CBDT / CBIC)',
    ministry: 'Department of Revenue',
    tier1Cutoff: 142,
    isInspector: false,
  },
];

export function resolveDreamPost(targetPost?: string | null): DreamPostSpec {
  const clean = (targetPost || '').trim().toLowerCase();
  if (!clean) return DREAM_POST_CATALOG[0];

  const exact = DREAM_POST_CATALOG.find(
    (p) => p.label.toLowerCase() === clean || p.id.toLowerCase() === clean
  );
  if (exact) return exact;

  if (clean.includes('mea')) return DREAM_POST_CATALOG[0];
  if (clean.includes('css')) return DREAM_POST_CATALOG[1];
  if (clean.includes('income tax') || clean.includes('it inspector')) return DREAM_POST_CATALOG[2];
  if (clean.includes('gst') || clean.includes('excise')) return DREAM_POST_CATALOG[3];
  if (clean.includes('preventive')) return DREAM_POST_CATALOG[4];
  if (clean.includes('examiner')) return DREAM_POST_CATALOG[5];
  if (clean.includes('aao') || clean.includes('audit officer')) return DREAM_POST_CATALOG[6];
  if (clean.includes('cbi') || clean.includes('sub-inspector')) return DREAM_POST_CATALOG[7];
  if (clean.includes('divisional')) return DREAM_POST_CATALOG[8];
  if (clean.includes('tax assistant')) return DREAM_POST_CATALOG[9];

  const isInspectorGeneric = clean.includes('inspector');
  return {
    id: 'custom',
    label: targetPost!.trim(),
    ministry: 'SSC CGL Target Allocation',
    tier1Cutoff: isInspectorGeneric ? 154 : 150,
    isInspector: isInspectorGeneric,
    ...(isInspectorGeneric
      ? {
          physicalStandards: {
            height: 'Height >= 157.5 cm (Male) / 152 cm (Female)',
            walking: 'Walking: 1600m in 15 min (Male) / 1 km in 20 min (Female)',
            cycling: 'Cycling: 8 km in 30 min (Male) / 3 km in 25 min (Female)',
          },
        }
      : {}),
  };
}

export interface CutoffBenchmarkResult {
  postLabel: string;
  tier1Cutoff: number;
  scaledCutoff: number;
  maxScore: number;
  score: number;
  isAboveCutoff: boolean;
  deltaMarks: number;
  isInspector: boolean;
}

export function computeTargetCutoffBenchmark(
  targetPost: string | undefined | null,
  score: number,
  maxScore: number
): CutoffBenchmarkResult {
  const spec = resolveDreamPost(targetPost);
  const safeMax = Math.max(1, maxScore);
  const scaledCutoff = Math.round((spec.tier1Cutoff / 200) * safeMax * 10) / 10;
  const deltaMarks = Math.round((score - scaledCutoff) * 10) / 10;
  return {
    postLabel: spec.label,
    tier1Cutoff: spec.tier1Cutoff,
    scaledCutoff,
    maxScore: safeMax,
    score,
    isAboveCutoff: score >= scaledCutoff,
    deltaMarks,
    isInspector: spec.isInspector,
  };
}

export interface MicroSyllabusChapter {
  slug: string;
  title: string;
  subject: SubjectKey;
  aliases: string[];
}

export const MICRO_SYLLABUS_CHAPTERS: MicroSyllabusChapter[] = [
  // Quantitative Aptitude (Complete SSC CGL 2026 A-to-Z)
  { slug: 'quant_number_system', title: 'Number System', subject: 'quant', aliases: ['number system', 'whole numbers', 'decimals', 'fractions', 'divisibility', 'remainder', 'unit digit', 'square root', 'cube root'] },
  { slug: 'quant_simplification', title: 'Simplification & Approximation', subject: 'quant', aliases: ['simplification', 'approximation', 'continued fractions', 'recurring decimals', 'bracket simplification', 'algebraic simplification'] },
  { slug: 'quant_hcf_lcm', title: 'HCF & LCM', subject: 'quant', aliases: ['hcf', 'lcm', 'highest common factor', 'least common multiple', 'euclid division', 'bells synchronization'] },
  { slug: 'quant_percentage', title: 'Percentage', subject: 'quant', aliases: ['percentage', 'percent', 'successive percentage', 'election based', 'venn percentage'] },
  { slug: 'quant_ratio', title: 'Ratio & Proportion', subject: 'quant', aliases: ['ratio', 'proportion', 'mean proportional', 'third proportional', 'fourth proportional', 'coins ratio'] },
  { slug: 'quant_ages', title: 'Problems on Ages', subject: 'quant', aliases: ['problems on ages', 'ages', 'age ratio', 'present age', 'future age'] },
  { slug: 'quant_partnership', title: 'Partnership Business', subject: 'quant', aliases: ['partnership', 'partnership business', 'active partner', 'sleeping partner', 'investment ratio'] },
  { slug: 'quant_average', title: 'Average & Mixture', subject: 'quant', aliases: ['average', 'weighted average', 'arithmetic mean', 'replacement average'] },
  { slug: 'quant_mixture_alligation', title: 'Mixture & Alligation', subject: 'quant', aliases: ['mixture', 'alligation', 'rule of alligation', 'repeated dilution', 'milk water mixture', 'replacement mixture'] },
  { slug: 'quant_profit_loss', title: 'Profit & Loss', subject: 'quant', aliases: ['profit & loss', 'profit and loss', 'cost price', 'selling price', 'dishonest shopkeeper'] },
  { slug: 'quant_discount', title: 'Discount', subject: 'quant', aliases: ['discount', 'marked price', 'successive discount', 'equivalent discount', 'mp cp ratio'] },
  { slug: 'quant_si_ci', title: 'SI & CI', subject: 'quant', aliases: ['simple interest', 'compound interest', 'si & ci', 'si and ci', 'installment', 'half yearly', 'quarterly'] },
  { slug: 'quant_time_work', title: 'Time & Work', subject: 'quant', aliases: ['time & work', 'time and work', 'work and wages', 'efficiency', 'mdh formula', 'alternate days'] },
  { slug: 'quant_pipes_cisterns', title: 'Pipes & Cisterns', subject: 'quant', aliases: ['pipe', 'cistern', 'pipes and cisterns', 'inlet pipe', 'outlet pipe', 'leakage'] },
  { slug: 'quant_tsd', title: 'Time, Speed & Distance', subject: 'quant', aliases: ['speed', 'distance', 'relative speed', 'average speed', 'time speed distance'] },
  { slug: 'quant_boats_trains_races', title: 'Trains, Boats & Streams & Races', subject: 'quant', aliases: ['train', 'trains', 'boat', 'stream', 'upstream', 'downstream', 'circular track', 'linear race', 'races'] },
  { slug: 'quant_algebra', title: 'Algebra', subject: 'quant', aliases: ['algebra', 'algebraic identities', 'symmetric expressions', 'reciprocal forms', 'value putting'] },
  { slug: 'quant_quadratic_polynomials', title: 'Quadratic Equations & Polynomials', subject: 'quant', aliases: ['quadratic equation', 'polynomial', 'discriminant', 'roots of quadratic', 'factor theorem', 'remainder theorem'] },
  { slug: 'quant_surds_indices', title: 'Surds & Indices', subject: 'quant', aliases: ['surds', 'indices', 'exponents', 'rationalization', 'laws of indices', 'comparison of surds'] },
  { slug: 'quant_linear_graphs', title: 'Graphs of Linear Equations', subject: 'quant', aliases: ['graphs of linear equations', 'linear equations', 'x intercept', 'y intercept', 'simultaneous linear equations'] },
  { slug: 'quant_cartesian_coords', title: 'Cartesian Coordinates & Straight Lines', subject: 'quant', aliases: ['cartesian plane', 'distance formula', 'section formula', 'midpoint formula', 'slope of line', 'collinear points', 'reflection of point'] },
  { slug: 'quant_geometry', title: 'Geometry', subject: 'quant', aliases: ['geometry', 'lines and angles', 'triangle', 'congruence', 'similarity', 'incentre', 'circumcentre', 'orthocentre', 'centroid', 'quadrilateral'] },
  { slug: 'quant_circles_polygons', title: 'Circles, Chords, Tangents & Polygons', subject: 'quant', aliases: ['circle', 'chord', 'tangent', 'secant', 'common tangents', 'alternate segment theorem', 'cyclic quadrilateral', 'regular polygon'] },
  { slug: 'quant_mensuration', title: 'Mensuration', subject: 'quant', aliases: ['mensuration', '2d area', 'perimeter', 'triangle area', 'circle sector', 'quadrilateral area', 'rhombus', 'trapezium'] },
  { slug: 'quant_mensuration_3d', title: 'Mensuration 3D (Prism, Pyramid & Solids)', subject: 'quant', aliases: ['3d volume', 'prism', 'pyramid', 'frustum', 'cylinder', 'sphere', 'hemisphere', 'cone', 'rectangular parallelepiped', 'cuboid', 'melting solids'] },
  { slug: 'quant_trigonometry', title: 'Trigonometry', subject: 'quant', aliases: ['trigonometry', 'sin', 'cos', 'tan', 'radian', 'degree', 'complementary angles', 'trigonometric identities', 'maxima minima'] },
  { slug: 'quant_heights_distances', title: 'Heights & Distances', subject: 'quant', aliases: ['height and distance', 'heights and distances', 'angle of elevation', 'angle of depression', 'tower shadow'] },
  { slug: 'quant_di', title: 'Data Interpretation', subject: 'quant', aliases: ['data interpretation', 'di', 'bar graph', 'pie chart', 'histogram', 'table', 'frequency polygon', 'line graph'] },
  { slug: 'quant_stats_prob', title: 'Statistics & Probability (Tier-II)', subject: 'quant', aliases: ['statistics & probability', 'mean', 'median', 'mode', 'standard deviation', 'variance', 'simple probability', 'dice probability', 'cards probability'] },

  // General Intelligence & Reasoning (Complete SSC CGL 2026 A-to-Z)
  { slug: 'reasoning_analogy', title: 'Analogy', subject: 'reasoning', aliases: ['analogy', 'semantic analogy', 'symbolic analogy', 'number analogy', 'figural analogy', 'similarity'] },
  { slug: 'reasoning_classification', title: 'Classification (Odd One Out)', subject: 'reasoning', aliases: ['classification', 'odd one out', 'semantic classification', 'number classification', 'figural classification'] },
  { slug: 'reasoning_coding', title: 'Coding-Decoding', subject: 'reasoning', aliases: ['coding', 'decoding', 'letter shifting', 'number coding', 'symbol coding', 'chinese coding'] },
  { slug: 'reasoning_series', title: 'Number & Letter Series', subject: 'reasoning', aliases: ['series', 'alphabet series', 'semantic series', 'figural series', 'wrong term', 'repeated letter series'] },
  { slug: 'reasoning_missing_number', title: 'Missing Number & Number Matrix', subject: 'reasoning', aliases: ['missing number', 'number matrix', 'number puzzle', 'grid logic', 'circular number puzzle'] },
  { slug: 'reasoning_syllogism', title: 'Syllogism', subject: 'reasoning', aliases: ['syllogism', 'statement and conclusion', 'either or', 'possibility', 'only a few'] },
  { slug: 'reasoning_inequalities', title: 'Coded & Direct Inequalities', subject: 'reasoning', aliases: ['inequalities', 'coded inequalities', 'symbol comparison', 'complementary pair inequality'] },
  { slug: 'reasoning_data_sufficiency', title: 'Data Sufficiency', subject: 'reasoning', aliases: ['data sufficiency', 'statement sufficiency', 'tier 2 data sufficiency', 'two statement sufficiency'] },
  { slug: 'reasoning_blood', title: 'Blood Relations', subject: 'reasoning', aliases: ['blood relation', 'family tree', 'coded blood relation', 'pointing to a photograph'] },
  { slug: 'reasoning_direction', title: 'Direction Sense', subject: 'reasoning', aliases: ['direction', 'shadow', 'pythagoras distance', 'clockwise', 'anticlockwise'] },
  { slug: 'reasoning_venn', title: 'Venn Diagram', subject: 'reasoning', aliases: ['venn', 'logical venn', 'venn diagram', 'set representation'] },
  { slug: 'reasoning_order_ranking', title: 'Order & Ranking', subject: 'reasoning', aliases: ['order and ranking', 'ranking', 'height comparison', 'position from left right', 'interchange position'] },
  { slug: 'reasoning_seating', title: 'Seating Arrangement & Puzzles', subject: 'reasoning', aliases: ['seating', 'linear seating', 'circular seating', 'floor puzzle', 'box puzzle', 'scheduling puzzle'] },
  { slug: 'reasoning_math_ops', title: 'Mathematical Operations', subject: 'reasoning', aliases: ['bodmas', 'mathematical operation', 'sign interchange', 'number interchange', 'balancing equations'] },
  { slug: 'reasoning_critical', title: 'Critical Thinking & Inferences', subject: 'reasoning', aliases: ['critical thinking', 'drawing inferences', 'emotional intelligence', 'social intelligence', 'problem solving'] },
  { slug: 'reasoning_decision_judgment', title: 'Decision Making, Judgment & Analysis', subject: 'reasoning', aliases: ['decision making', 'judgment', 'discrimination', 'observation', 'eligibility criteria', 'situation reaction'] },
  { slug: 'reasoning_statements_logic', title: 'Statements, Assumptions & Arguments', subject: 'reasoning', aliases: ['statement and assumption', 'statement and argument', 'course of action', 'cause and effect', 'assertion and reason'] },
  { slug: 'reasoning_calendar_clock', title: 'Calendar, Clock & Word Building', subject: 'reasoning', aliases: ['calendar', 'clock', 'word building', 'dictionary order', 'logical sequence of words', 'odd days'] },
  { slug: 'reasoning_dice', title: 'Dice, Cube & Mirror/Water Images', subject: 'reasoning', aliases: ['dice', 'open dice', 'cube', 'cuboid cutting', 'mirror image', 'water image'] },
  { slug: 'reasoning_nonverbal', title: 'Paper Folding, Cutting & Figural Series', subject: 'reasoning', aliases: ['paper folding', 'paper cutting', 'punched hole', 'figural series', 'figure completion', 'non-verbal'] },
  { slug: 'reasoning_figures_counting', title: 'Counting & Embedded Figures', subject: 'reasoning', aliases: ['counting of figures', 'counting triangles', 'counting squares', 'embedded figures', 'hidden figure', 'word matrix'] },
  { slug: 'reasoning_spatial_indexing', title: 'Spatial Orientation, Indexing & Visual Memory', subject: 'reasoning', aliases: ['space orientation', 'space visualization', 'visual memory', 'indexing', 'trends'] },
  { slug: 'reasoning_roll_address_matching', title: 'Address, Date-City & Roll Number Classification', subject: 'reasoning', aliases: ['address matching', 'date and city matching', 'centre codes', 'roll numbers classification', 'small and capital letters coding'] },

  // English Comprehension (Complete SSC CGL 2026 A-to-Z)
  { slug: 'english_grammar_basics', title: 'Parts of Speech & Core Grammar Rules', subject: 'english', aliases: ['parts of speech', 'noun', 'pronoun', 'conjunctions', 'parallelism', 'clauses'] },
  { slug: 'english_tenses_sva', title: 'Tenses, Conditionals & Subject-Verb Agreement', subject: 'english', aliases: ['tenses', 'subject verb agreement', 'sva', 'conditionals', 'sequence of tenses', 'subjunctive mood'] },
  { slug: 'english_prepositions_phrasal', title: 'Fixed Prepositions & Phrasal Verbs', subject: 'english', aliases: ['prepositions', 'fixed prepositions', 'phrasal verbs', 'prepositional phrases'] },
  { slug: 'english_articles_modifiers', title: 'Articles, Determiners, Adjectives & Adverbs', subject: 'english', aliases: ['articles', 'determiners', 'adjectives', 'adverbs', 'degrees of comparison', 'inversion', 'modifiers'] },
  { slug: 'english_verbs_modals_nonfinite', title: 'Verbs, Modals, Gerunds, Infinitives & Question Tags', subject: 'english', aliases: ['modals', 'gerunds', 'infinitives', 'participles', 'causative verbs', 'question tags'] },
  { slug: 'english_error', title: 'Error Spotting', subject: 'english', aliases: ['error spotting', 'spot the error', 'grammar', 'tense', 'preposition', 'subject verb'] },
  { slug: 'english_improvement', title: 'Sentence Improvement', subject: 'english', aliases: ['sentence improvement', 'phrase replacement', 'no substitution required'] },
  { slug: 'english_sentence_transformation', title: 'Sentence Transformation & Synthesis', subject: 'english', aliases: ['sentence transformation', 'simple compound complex', 'affirmative negative', 'synthesis of sentences'] },
  { slug: 'english_fib', title: 'Fill in the Blanks', subject: 'english', aliases: ['fill in the blanks', 'fib', 'single fillers', 'double fillers', 'contextual fillers'] },
  { slug: 'english_voice', title: 'Active & Passive Voice', subject: 'english', aliases: ['voice', 'active', 'passive', 'imperative voice', 'interrogative voice'] },
  { slug: 'english_narration', title: 'Direct & Indirect Narration', subject: 'english', aliases: ['narration', 'direct', 'indirect', 'reported speech', 'exclamatory narration', 'optative'] },
  { slug: 'english_pqrs', title: 'Para Jumbles (PQRS)', subject: 'english', aliases: ['para jumble', 'pqrs', 'sentence rearrangement', 'shuffling of sentence parts'] },
  { slug: 'english_passage_shuffling', title: 'Shuffling of Sentences in a Passage', subject: 'english', aliases: ['shuffling of sentences', 's1 s6 rearrangement', 'passage rearrangement', 'coherence order'] },
  { slug: 'english_cloze', title: 'Cloze Test & RC', subject: 'english', aliases: ['cloze', 'cloze passage', 'contextual vocabulary'] },
  { slug: 'english_rc', title: 'Reading Comprehension (Editorial & Story)', subject: 'english', aliases: ['reading comprehension', 'comprehension passage', 'editorial rc', 'unseen passage', 'tone of passage', 'inference rc'] },
  { slug: 'english_vocab', title: 'Synonyms & Antonyms', subject: 'english', aliases: ['synonym', 'antonym', 'vocabulary', 'contextual synonym', 'contextual antonym'] },
  { slug: 'english_homonyms', title: 'Homonyms & Confusing Words', subject: 'english', aliases: ['homonyms', 'homophone', 'confusing words', 'paronyms'] },
  { slug: 'english_root_words_foreign', title: 'Root Words, Prefixes, Suffixes & Foreign Expressions', subject: 'english', aliases: ['root words', 'prefixes', 'suffixes', 'foreign words', 'foreign phrases', 'etymology'] },
  { slug: 'english_idioms', title: 'Idioms & Phrases', subject: 'english', aliases: ['idiom', 'phrase', 'proverbs', 'phrasal idioms'] },
  { slug: 'english_ows', title: 'One-Word Substitution', subject: 'english', aliases: ['one-word', 'one word', 'ows', 'phobia', 'mania', 'cide', 'cracy'] },
  { slug: 'english_spelling', title: 'Spelling Correction', subject: 'english', aliases: ['spelling', 'misspelt', 'correctly spelt', 'incorrectly spelt'] },

  // General Awareness (Legacy Summary Slugs for Smart Topic Tracker)
  { slug: 'ga_history', title: 'History', subject: 'ga', aliases: ['history', 'ancient', 'medieval', 'modern history', 'mughal', 'vedic', 'freedom struggle'] },
  { slug: 'ga_polity', title: 'Polity & Constitution', subject: 'ga', aliases: ['polity', 'constitution', 'article', 'parliament', 'fundamental rights', 'amendment'] },
  { slug: 'ga_geography', title: 'Geography', subject: 'ga', aliases: ['geography', 'river', 'monsoon', 'mountain', 'solar', 'national park'] },
  { slug: 'ga_economy', title: 'Economy', subject: 'ga', aliases: ['economy', 'economics', 'rbi', 'fiscal', 'gdp', 'budget', 'five year plan'] },
  { slug: 'ga_physics', title: 'Physics', subject: 'ga', aliases: ['physics', 'optics', 'electricity', 'force', 'si unit'] },
  { slug: 'ga_chemistry', title: 'Chemistry', subject: 'ga', aliases: ['chemistry', 'acid', 'periodic', 'chemical', 'alloy'] },
  { slug: 'ga_biology', title: 'Biology', subject: 'ga', aliases: ['biology', 'vitamin', 'cell', 'disease', 'plant', 'human body'] },
  { slug: 'ga_static_gk', title: 'Static GK & Awards', subject: 'ga', aliases: ['static gk', 'dance', 'festival', 'award', 'sports', 'books'] },
  { slug: 'ga_current_affairs', title: 'Current Affairs & Neighbours', subject: 'ga', aliases: ['current affairs', 'current events', 'appointments', 'summits', 'defence exercises', 'india neighbours'] },
];

export function normalizeTopicSlug(topic: string, subjectHint?: SubjectKey): string {
  const clean = topic.trim().toLowerCase();
  const scoped = subjectHint
    ? MICRO_SYLLABUS_CHAPTERS.filter((ch) => ch.subject === subjectHint)
    : MICRO_SYLLABUS_CHAPTERS;

  const exactScoped = scoped.find(
    (ch) => ch.title.toLowerCase() === clean || ch.slug === clean || ch.aliases.includes(clean)
  );
  if (exactScoped) return exactScoped.slug;

  const partialScoped = scoped.find((ch) =>
    ch.aliases.some((al) => clean.includes(al) || al.includes(clean))
  );
  if (partialScoped) return partialScoped.slug;

  const exactAny = MICRO_SYLLABUS_CHAPTERS.find(
    (ch) => ch.title.toLowerCase() === clean || ch.slug === clean || ch.aliases.includes(clean)
  );
  if (exactAny) return exactAny.slug;

  const anySubjectMatch = MICRO_SYLLABUS_CHAPTERS.find((ch) =>
    ch.aliases.some((al) => clean.includes(al))
  );
  if (anySubjectMatch) return anySubjectMatch.slug;

  const fallback = clean.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 48);
  return fallback ? `topic_${fallback}` : 'topic_general';
}

export function resolveSyllabusChapter(
  topic: string,
  subjectHint?: SubjectKey
): MicroSyllabusChapter | null {
  const slug = normalizeTopicSlug(topic, subjectHint);
  return MICRO_SYLLABUS_CHAPTERS.find((c) => c.slug === slug) ?? null;
}

export function evaluateTopicMastery(params: {
  topicTag?: string;
  subjectScope: 'full' | SubjectKey;
  questions: QuestionDoc[];
  outcome: CalculatedTestOutcome;
  existingMastery?: Record<string, TopicMasteryEntry>;
  nowMs?: number;
}): {
  updatedMastery: Record<string, TopicMasteryEntry>;
  newlyMasteredTopics: string[];
  changed: boolean;
} {
  const nowMs = params.nowMs ?? Date.now();
  const next: Record<string, TopicMasteryEntry> = { ...(params.existingMastery ?? {}) };
  const newlyMasteredTopics: string[] = [];
  let changed = false;

  const applyChapterUpdate = (
    slug: string,
    title: string,
    subject: SubjectKey,
    accuracy: number
  ) => {
    const prev = next[slug];
    const isNowMastered = accuracy > 80;
    const wasMastered = Boolean(prev?.mastered);
    const updated: TopicMasteryEntry = {
      topic: prev?.topic || title,
      subject,
      bestAccuracy: Math.max(prev?.bestAccuracy ?? 0, Math.round(accuracy * 10) / 10),
      attempts: (prev?.attempts ?? 0) + 1,
      mastered: wasMastered || isNowMastered,
      updatedAtMs: nowMs,
    };
    next[slug] = updated;
    changed = true;
    if (isNowMastered && !wasMastered) {
      newlyMasteredTopics.push(updated.topic);
    }
  };

  // 1. Primary Smart Topic test update (explicit topicTag)
  const cleanTag = (params.topicTag || '').trim();
  if (cleanTag && params.outcome.attemptedCount > 0) {
    const subjectHint =
      params.subjectScope !== 'full'
        ? params.subjectScope
        : params.questions[0]?.subject;
    const matched = resolveSyllabusChapter(cleanTag, subjectHint);
    const slug = matched?.slug ?? normalizeTopicSlug(cleanTag, subjectHint);
    const title = matched?.title ?? cleanTag.slice(0, 60);
    const subject = matched?.subject ?? subjectHint ?? 'quant';
    applyChapterUpdate(slug, title, subject, params.outcome.accuracy);
  }

  // 2. Also track any specific syllabus chapter that appeared with >= 3 attempted questions in this test
  const bySlug = new Map<
    string,
    { title: string; subject: SubjectKey; correct: number; attempted: number }
  >();
  params.questions.forEach((q, idx) => {
    const res = params.outcome.perQuestionResults[idx];
    if (!res || res.selectedIndex < 0 || res.selectedIndex > 3) return;
    const ch = resolveSyllabusChapter(q.topic, q.subject);
    if (!ch) return;
    if (cleanTag && normalizeTopicSlug(cleanTag, ch.subject) === ch.slug) return;
    const bucket = bySlug.get(ch.slug) ?? {
      title: ch.title,
      subject: ch.subject,
      correct: 0,
      attempted: 0,
    };
    bucket.attempted += 1;
    if (res.isCorrect) bucket.correct += 1;
    bySlug.set(ch.slug, bucket);
  });

  for (const [slug, b] of bySlug.entries()) {
    if (b.attempted >= 3) {
      const acc = Math.round((b.correct / b.attempted) * 1000) / 10;
      applyChapterUpdate(slug, b.title, b.subject, acc);
    }
  }

  return { updatedMastery: next, newlyMasteredTopics, changed };
}
