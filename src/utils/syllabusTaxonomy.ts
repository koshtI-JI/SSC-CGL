import type { SubjectKey } from '../types/exam';
import { MICRO_SYLLABUS_CHAPTERS } from './dreamPostCatalog';

export type SyllabusReviewStatus = 'seed_unverified_editorial' | 'admin_reviewed' | 'custom_admin';

export interface SyllabusProvenance {
  source: string;
  version: string;
  reviewStatus: SyllabusReviewStatus;
  disclaimer: string;
  updatedAtMs: number;
}

export interface SyllabusMicroTopic {
  microTopicId: string;
  subSectionId: string;
  subjectId: string;
  /** Maps back to core exam engine SubjectKey ('quant' | 'reasoning' | 'english' | 'ga') */
  examSubjectKey: SubjectKey;
  titleEn: string;
  titleHi: string;
  descriptionEn?: string;
  descriptionHi?: string;
  aliases: string[];
  /** Optional legacy chapter slug from MICRO_SYLLABUS_CHAPTERS for smooth progress continuity */
  legacySlug?: string;
  sortOrder: number;
  archived: boolean;
}

export interface SyllabusSubSection {
  subSectionId: string;
  subjectId: string;
  examSubjectKey: SubjectKey;
  titleEn: string;
  titleHi: string;
  descriptionEn?: string;
  descriptionHi?: string;
  aliases: string[];
  sortOrder: number;
  archived: boolean;
  microTopics: SyllabusMicroTopic[];
}

export interface SyllabusSubject {
  subjectId: string;
  /** True for the 6 General Awareness domain groups (History, Polity, Geography, Economy, Science, Static GK) */
  isGeneralAwarenessGroup: boolean;
  examSubjectKey: SubjectKey;
  /** Official SSC CGL 2026 exam hierarchy metadata */
  tierApplicability?: 'tier1_and_tier2' | 'tier2_only';
  paperApplicability?: 'paper1_compulsory' | 'paper2_statistics_optional' | 'paper3_finance_optional';
  sectionLabel?: string;
  isOfficialHeading?: boolean;
  isOptionalPaper?: boolean;
  titleEn: string;
  titleHi: string;
  descriptionEn?: string;
  descriptionHi?: string;
  aliases: string[];
  sortOrder: number;
  archived: boolean;
  subSections: SyllabusSubSection[];
}

export interface SyllabusCatalog {
  schemaVersion: number;
  provenance: SyllabusProvenance;
  subjects: SyllabusSubject[];
}

export interface SyllabusNoteDoc {
  noteId: string;
  subjectId: string;
  subSectionId: string;
  microTopicId: string;
  title: string;
  language: 'en' | 'hi' | 'bilingual';
  contentType: 'markdown' | 'text' | 'pdf_url' | 'pdf_data';
  content: string;
  pdfUrl?: string;
  summary?: string;
  version: number;
  uploadedAtMs: number;
  uploadedBy: string;
  verificationStatus: 'admin_verified' | 'pending_review';
  archived: boolean;
}

function makeTopic(
  subjectId: string,
  subSectionId: string,
  examSubjectKey: SubjectKey,
  idSuffix: string,
  titleEn: string,
  titleHi: string,
  aliases: string[],
  sortOrder: number,
  descriptionEn?: string,
  descriptionHi?: string,
  legacySlug?: string
): SyllabusMicroTopic {
  return {
    microTopicId: `${subSectionId}__${idSuffix}`,
    subSectionId,
    subjectId,
    examSubjectKey,
    titleEn,
    titleHi,
    descriptionEn,
    descriptionHi,
    aliases,
    legacySlug,
    sortOrder,
    archived: false,
  };
}

function makeSubSection(
  subjectId: string,
  examSubjectKey: SubjectKey,
  subSuffix: string,
  titleEn: string,
  titleHi: string,
  aliases: string[],
  sortOrder: number,
  topics: Array<{
    id: string;
    en: string;
    hi: string;
    aliases?: string[];
    descEn?: string;
    descHi?: string;
    legacySlug?: string;
  }>
): SyllabusSubSection {
  const subSectionId = `${subjectId}__${subSuffix}`;
  return {
    subSectionId,
    subjectId,
    examSubjectKey,
    titleEn,
    titleHi,
    aliases,
    sortOrder,
    archived: false,
    microTopics: topics.map((t, idx) =>
      makeTopic(
        subjectId,
        subSectionId,
        examSubjectKey,
        t.id,
        t.en,
        t.hi,
        t.aliases ?? [t.en.toLowerCase(), t.hi],
        idx + 1,
        t.descEn,
        t.descHi,
        t.legacySlug
      )
    ),
  };
}

const QUANT_HINDI: Record<string, string> = {
  quant_number_system: 'संख्या पद्धति (पूर्ण संख्या, दशमलव, भिन्न, विभाज्यता)',
  quant_simplification: 'सरलीकरण एवं सन्निकटन (Simplification & Approximation)',
  quant_hcf_lcm: 'महत्तम समापवर्तक एवं लघुत्तम समापवर्त्य (HCF & LCM)',
  quant_percentage: 'प्रतिशत',
  quant_ratio: 'अनुपात एवं समानुपात',
  quant_ages: 'आयु संबंधी प्रश्न (Problems on Ages)',
  quant_partnership: 'साझेदारी व्यवसाय (Partnership)',
  quant_average: 'औसत (Average)',
  quant_mixture_alligation: 'मिश्रण एवं एलीगेशन (Mixture & Alligation)',
  quant_profit_loss: 'लाभ एवं हानि',
  quant_discount: 'बट्टा / छूट (Discount)',
  quant_si_ci: 'साधारण एवं चक्रवृद्धि ब्याज (किस्तें सहित)',
  quant_time_work: 'समय एवं कार्य (मजदूरी सहित)',
  quant_pipes_cisterns: 'नल एवं टंकी (Pipes & Cisterns)',
  quant_tsd: 'समय, चाल एवं दूरी (Time, Speed & Distance)',
  quant_boats_trains_races: 'रेलगाड़ी, नाव-धारा एवं दौड़ (Trains, Boats & Races)',
  quant_algebra: 'बीजगणित (सर्वसमिकाएँ एवं मान-प्रतिस्थापन)',
  quant_quadratic_polynomials: 'द्विघात समीकरण एवं बहुपद (Quadratic & Polynomials)',
  quant_surds_indices: 'करणी एवं घातांक (Surds & Indices)',
  quant_linear_graphs: 'रैखिक समीकरणों के ग्राफ (Graphs of Linear Equations)',
  quant_cartesian_coords: 'निर्देशांक ज्यामिति एवं सरल रेखाएँ (Coordinate Geometry)',
  quant_geometry: 'ज्यामिति (रेखाएँ, कोण, त्रिभुज, केंद्रक एवं चतुर्भुज)',
  quant_circles_polygons: 'वृत्त, जीवा, स्पर्शरेखा एवं बहुभुज (Circles & Polygons)',
  quant_mensuration: 'क्षेत्रमिति 2D (त्रिभुज, चतुर्भुज एवं वृत्त क्षेत्रफल)',
  quant_mensuration_3d: 'क्षेत्रमिति 3D (प्रिज्म, पिरामिड, छिन्नक, बेलन, शंकु, गोला)',
  quant_trigonometry: 'त्रिकोणमिति (अनुपात, सर्वसमिकाएँ एवं उच्चतम-न्यूनतम मान)',
  quant_heights_distances: 'ऊँचाई एवं दूरी (Heights & Distances)',
  quant_di: 'आँकड़ा निर्वचन (तालिका, आयतचित्र, बार, पाई चार्ट)',
  quant_stats_prob: 'सांख्यिकी एवं प्रायिकता (माध्य, माध्यिका, बहुलक, मानक विचलन — टियर-II)',
};

const QUANT_DESC_EN: Record<string, string> = {
  quant_number_system: 'Computation of whole numbers, decimals, fractions, relationships between numbers, divisibility rules, remainders, cyclicity & unit digit, trailing zeroes, square roots & cube roots.',
  quant_simplification: 'VBODMAS / BODMAS order of operations, fractions & recurring decimals, ladder/continued fractions, algebraic identity simplification & numerical approximations.',
  quant_hcf_lcm: 'Prime factorization, Euclid division algorithm, HCF & LCM of fractions/decimals, bells & circular track synchronization, and remainder-based HCF/LCM problems.',
  quant_percentage: 'Percentage conversions, successive percentage change, population/depreciation, election, examination & Venn-diagram percentage problems.',
  quant_ratio: 'Ratios, compound ratios, mean/third/fourth proportionals, coins, income-expenditure & proportional division problems.',
  quant_ages: 'Present, past & future age ratio problems, constant age difference method, family average age & two-variable age equations.',
  quant_partnership: 'Simple & compound partnership business, active vs sleeping partners, time-weighted capital investment & profit sharing.',
  quant_average: 'Arithmetic mean, weighted average, consecutive numbers/series average, replacement & inclusion-exclusion average problems.',
  quant_mixture_alligation: 'Rule of alligation, weighted mean mixing ratios, milk-water replacement, repeated dilution formula, multi-vessel mixing & adulteration profit problems.',
  quant_profit_loss: 'Cost price, selling price, profit/loss %, false weight/dishonest shopkeeper, article-based CP=SP equivalence & successive transactions.',
  quant_discount: 'Marked price, single & successive discounts, equivalent discount, MP/CP ratio relation, buy-X-get-Y free offers.',
  quant_si_ci: 'Simple interest, compound interest (annual, half-yearly, quarterly, 8-monthly), CI-SI difference (2 & 3 years) & equal installments.',
  quant_time_work: 'Efficiency method, LCM approach, MDH formula, work & wages, alternate days, men-women-children group work.',
  quant_pipes_cisterns: 'Inlet & outlet pipes, tank filling/emptying with leakage, alternate opening & efficiency-based cistern problems.',
  quant_tsd: 'Average speed, relative speed, early/late arrival time difference, stoppages, proportional time-speed-distance & meeting-point problems.',
  quant_boats_trains_races: 'Trains crossing poles, platforms & moving trains, boats & streams (upstream, downstream, still water speed), linear races, head-starts & circular track races.',
  quant_algebra: 'Basic algebraic identities (a+b)^2, (a+b)^3, a^3+b^3+c^3-3abc, reciprocal forms (x+1/x), symmetric expressions, degree matching & value putting.',
  quant_quadratic_polynomials: 'Quadratic equations, nature of roots & discriminant, sum & product of roots, factor & remainder theorems, polynomials & quadratic maxima/minima.',
  quant_surds_indices: 'Laws of indices/exponents, rationalization of denominators, comparison of surds, nested radicals & square root of surds.',
  quant_linear_graphs: 'Graphs of linear equations in two variables, x/y intercepts, consistent/inconsistent/parallel lines & area of triangle formed with coordinate axes.',
  quant_cartesian_coords: 'Cartesian plane & quadrants, distance formula, section & midpoint formula, centroid & area of triangle, slope of straight line, parallel/perpendicular lines & reflection of points.',
  quant_geometry: 'Lines & angles, parallel lines & transversals, triangle congruence (SSS/SAS/ASA/RHS) & similarity, centroid/incentre/circumcentre/orthocentre, Stewart/Apollonius theorems & quadrilaterals.',
  quant_circles_polygons: 'Circle chords, perpendicular bisectors, tangents & secants, direct & transverse common tangents, alternate segment theorem, cyclic quadrilaterals & regular polygons (interior/exterior angles, diagonals).',
  quant_mensuration: '2D areas & perimeters of triangles (scalene, equilateral, isosceles, Heron formula), quadrilaterals (square, rectangle, parallelogram, rhombus, trapezium), circle, sector, segment & path/ring areas.',
  quant_mensuration_3d: '3D CSA, TSA & Volume of cube, cuboid (rectangular parallelepiped), right circular cylinder, hollow cylinder, cone, frustum of cone, sphere, hemisphere, right prism, regular right pyramid (triangular/square base) & melting/recasting solids.',
  quant_trigonometry: 'Trigonometric ratios, degree & radian measures, standard identities (sin^2+cos^2=1, sec^2-tan^2=1, cosec^2-cot^2=1), complementary angles, compound angles & maxima/minima.',
  quant_heights_distances: 'Angle of elevation & angle of depression, 30°-60°-90° and 45°-45°-90° ratio triangles, two-point observation tower/cliff problems, shadows & moving observer speed problems.',
  quant_di: 'Tables, bar diagrams, pie charts, histograms, frequency polygons, line graphs, percentage/ratio comparisons & average-based DI.',
  quant_stats_prob: 'Tier-II Paper-I Math exclusive: Mean, median, mode, empirical relation, standard deviation, variance, range, and simple probability (coins, dice, cards, balls).',
};

const REASONING_HINDI: Record<string, string> = {
  reasoning_analogy: 'सादृश्यता (शाब्दिक, संख्यात्मक एवं आकृति)',
  reasoning_classification: 'वर्गीकरण (विषम चुनें)',
  reasoning_coding: 'कोडिंग-डिकोडिंग',
  reasoning_series: 'संख्या, अक्षर एवं आकृति श्रृंखला',
  reasoning_missing_number: 'लुप्त संख्या एवं संख्या आव्यूह (Missing Number Matrix)',
  reasoning_syllogism: 'न्याय निगमन (Syllogism)',
  reasoning_inequalities: 'कूटबद्ध एवं प्रत्यक्ष असमानताएँ (Inequalities)',
  reasoning_data_sufficiency: 'आँकड़ा पर्याप्तता (Data Sufficiency — टियर-II)',
  reasoning_blood: 'रक्त संबंध',
  reasoning_direction: 'दिशा ज्ञान परीक्षण',
  reasoning_venn: 'वेन आरेख',
  reasoning_order_ranking: 'क्रम एवं रैंकिंग (Order & Ranking)',
  reasoning_seating: 'बैठक व्यवस्था एवं पहेलियाँ',
  reasoning_math_ops: 'गणितीय संक्रियाएँ (BODMAS एवं चिह्न परिवर्तन)',
  reasoning_critical: 'आलोचनात्मक चिंतन, भावनात्मक एवं सामाजिक बुद्धिमत्ता',
  reasoning_decision_judgment: 'निर्णय लेना, विवेक एवं तार्किक विश्लेषण',
  reasoning_statements_logic: 'कथन, पूर्वधारणाएँ, तर्क एवं कार्यवाही',
  reasoning_calendar_clock: 'कैलेंडर, घड़ी, शब्द निर्माण एवं शब्दकोश क्रम',
  reasoning_dice: 'पासा, घन एवं दर्पण/जल प्रतिबिम्ब',
  reasoning_nonverbal: 'कागज मोड़ना, काटना एवं आकृति श्रृंखला',
  reasoning_figures_counting: 'आकृतियों की गणना, सन्निहित आकृति एवं शब्द आव्यूह',
  reasoning_spatial_indexing: 'स्थानिक अभिविन्यास, अनुक्रमण (Indexing) एवं दृश्य स्मृति',
  reasoning_roll_address_matching: 'पता, तिथि-शहर एवं केंद्र कोड/रोल नंबर वर्गीकरण',
};

const REASONING_DESC_EN: Record<string, string> = {
  reasoning_analogy: 'Semantic analogy, symbolic/number analogy, figural analogy & set-based number similarity.',
  reasoning_classification: 'Semantic classification, symbolic/number classification & figural odd-one-out.',
  reasoning_coding: 'Letter shifting, opposite letter pairs (sum 27), number/symbol coding, substitution & Chinese coding.',
  reasoning_series: 'Semantic series, number series (difference, square/cube, prime, alternating), alphabet/repeated letter series & wrong term detection.',
  reasoning_missing_number: 'Row & column number matrices, circular/triangular/star missing number puzzles, arithmetic & square/cube grid patterns.',
  reasoning_syllogism: 'Categorical statements & conclusions, Venn method, either-or cases, possibility & only-a-few syllogisms.',
  reasoning_inequalities: 'Direct symbol inequalities (>, <, >=, <=, =), coded inequalities (A@B means...), multi-chain combining & either-or complementary pairs.',
  reasoning_data_sufficiency: 'Tier-II high-weightage: Two-statement & three-statement data sufficiency across blood relations, direction, seating, ranking & arithmetic logic.',
  reasoning_blood: 'Family tree generation mapping, pointing-to-a-person puzzles & coded blood relations (A+B means...).',
  reasoning_direction: 'Cardinal & ordinal directions, shortest Pythagoras distance, clockwise/anticlockwise turns & sunrise/sunset shadows.',
  reasoning_venn: 'Logical Venn diagrams representing relationships among 3 classes and diagram-based data counting.',
  reasoning_order_ranking: 'Position from left/right/top/bottom, total persons formula, interchanging positions, overlapping & height/weight comparisons.',
  reasoning_seating: 'Linear (single/double row), circular (inward/outward), square/polygonal seating arrangements, floor/box & scheduling puzzles.',
  reasoning_math_ops: 'BODMAS rule, sign interchange, number interchange, balancing equations & symbolic operations.',
  reasoning_critical: 'Tier-I & Tier-II high-weightage: Critical thinking, drawing inferences, problem solving, emotional intelligence & social intelligence.',
  reasoning_decision_judgment: 'Official SSC CGL topics: Eligibility-criteria decision making, logical judgment, discrimination, observation & situation reaction analysis.',
  reasoning_statements_logic: 'Statement & assumptions, strong vs weak arguments, course of action, cause & effect, assertion & reason.',
  reasoning_calendar_clock: 'Odd days, leap year rules, day of week, clock angles, mirror clock time, word building, dictionary order & logical sequence of words.',
  reasoning_dice: 'Standard vs ordinary dice, opposite faces, open dice folding, painted cube cutting, mirror images & water images.',
  reasoning_nonverbal: 'Paper folding & cutting (punched hole patterns), figure completion, figural series & rotation/reflection rules.',
  reasoning_figures_counting: 'Counting triangles, squares, rectangles & straight lines, embedded/hidden figures & word matrices.',
  reasoning_spatial_indexing: 'Space orientation, space visualization, visual memory, figural indexing & trend recognition.',
  reasoning_roll_address_matching: 'Official Tier-II verbatim topics: Exact address matching, date & city matching, classification of centre codes/roll numbers & small/capital letter-number coding.',
};

const ENGLISH_HINDI: Record<string, string> = {
  english_grammar_basics: 'शब्द भेद, संज्ञा, सर्वनाम, संयोजक एवं मूल व्याकरण नियम',
  english_tenses_sva: 'काल, शर्तवाचक वाक्य एवं कर्ता-क्रिया संगति (Tenses & SVA)',
  english_prepositions_phrasal: 'निश्चित पूर्वसर्ग एवं वाक्यांश क्रियाएँ (Prepositions & Phrasal Verbs)',
  english_articles_modifiers: 'आर्टिकल्स, निर्धारक, विशेषण एवं क्रिया-विशेषण',
  english_verbs_modals_nonfinite: 'क्रियाएँ, मॉडल्स, जीरंड, इनफिनिटिव एवं क्वेश्चन टैग',
  english_error: 'त्रुटि पहचान (Error Spotting)',
  english_improvement: 'वाक्य सुधार (Sentence Improvement)',
  english_sentence_transformation: 'वाक्य रूपांतरण एवं संश्लेषण (Sentence Transformation)',
  english_fib: 'रिक्त स्थान पूर्ति (Fill in the Blanks)',
  english_voice: 'कर्तृवाच्य एवं कर्मवाच्य (Active/Passive Voice)',
  english_narration: 'प्रत्यक्ष एवं अप्रत्यक्ष कथन (Direct/Indirect Speech)',
  english_pqrs: 'वाक्य क्रम व्यवस्था (Para Jumbles / PQRS)',
  english_passage_shuffling: 'गद्यांश में वाक्यों का पुनर्व्यवस्थापन (S1-S6)',
  english_cloze: 'क्लोज टेस्ट (Cloze Passage)',
  english_rc: 'पठन बोधगम्यता (संपादकीय, रिपोर्ट एवं कहानी गद्यांश)',
  english_vocab: 'पर्यायवाची एवं विलोम शब्द',
  english_homonyms: 'समानोच्चारित एवं भ्रामक शब्द (Homonyms)',
  english_root_words_foreign: 'मूल शब्द, उपसर्ग-प्रत्यय एवं विदेशी वाक्यांश',
  english_idioms: 'मुहावरे एवं लोकोक्तियाँ (Idioms & Phrases)',
  english_ows: 'अनेक शब्दों के लिए एक शब्द (OWS)',
  english_spelling: 'वर्तनी शुद्धि (Spelling Correction)',
};

const ENGLISH_DESC_EN: Record<string, string> = {
  english_grammar_basics: 'Nouns (countable/uncountable, possessive cases), pronouns (reflexive, relative, distributive), conjunctions (correlative pairs), clauses, parallelism & redundancy.',
  english_tenses_sva: 'All 12 tense forms, sequence of tenses, zero/first/second/third/mixed conditionals, subjunctive mood & Subject-Verb Agreement rules (collective nouns, either/or, inverted subjects).',
  english_prepositions_phrasal: 'High-frequency SSC CGL fixed prepositions (abide by, abstain from, comply with, adept at/in), prepositional phrases & core phrasal verbs (break, bring, call, come, get, give, look, make, put, run, set, take, turn).',
  english_articles_modifiers: 'Definite, indefinite & zero article rules, determiners (few/a few/the few, little/a little, some/any), degrees of comparison, adverb inversion & dangling/misplaced modifiers.',
  english_verbs_modals_nonfinite: 'Transitive/intransitive & causative verbs, modal auxiliaries (can/could/may/might/must/ought/used to/dare/need), bare infinitive vs to-infinitive vs gerund, participles & question tag rules.',
  english_error: 'Spot grammatical, tense, agreement, modifier, preposition, parallelism & redundancy errors in segmented sentences.',
  english_improvement: 'Replace underlined sentence segments with grammatically accurate, concise standard English or select No Substitution Required.',
  english_sentence_transformation: 'Simple, compound & complex sentence conversion, affirmative-negative interchange, assertive-interrogative-exclamatory transformation & removal of too.',
  english_fib: 'Single & double fillers testing contextual vocabulary, fixed prepositions, phrasal verbs, connectors & tense consistency.',
  english_voice: 'Active to Passive and Passive to Active conversion across all tenses, modals, imperatives, interrogatives & infinitives.',
  english_narration: 'Direct to Indirect and Indirect to Direct speech conversion for assertive, interrogative, imperative, optative & exclamatory sentences.',
  english_pqrs: 'Shuffling of sentence parts (PQRS) using mandatory pairs, pronoun-antecedent links, connectors & chronology.',
  english_passage_shuffling: 'Shuffling of sentences in a passage (including S1-S6 fixed-anchor rearrangements) for logical flow and coherence.',
  english_cloze: '5-blank to 10-blank contextual Cloze Test passages testing vocabulary tone, collocations, prepositions & grammar.',
  english_rc: 'Tier-I & Tier-II Reading Comprehension (Tier-II has 3+ passages: 1 simple story + 2 editorial/current-affairs/report passages) testing main idea, inference, tone & vocab-in-context.',
  english_vocab: 'Synonyms, antonyms, contextual word meanings & high-frequency SSC CGL Tier-I & Tier-II vocabulary.',
  english_homonyms: 'Tier-II & Tier-I high-frequency homonyms, homophones, paronyms & commonly confused word pairs in sentence context.',
  english_root_words_foreign: 'Latin & Greek root words (bene, mal, chron, logy, phil, graph, cred, omni), prefixes/suffixes & commonly tested foreign expressions (ad hoc, bona fide, status quo, viva voce).',
  english_idioms: 'High-frequency SSC CGL idioms, phrases, proverbs & phrasal idioms with literal vs figurative meaning distinctions.',
  english_ows: 'One-word substitutions covering phobias, manias, governance (-cracy), killings (-cide), professions, literary & behavioral terms.',
  english_spelling: 'Detecting correctly spelt and misspelt words (double letters, ie/ei rules, silent letters & suffixes).',
};

function buildLegacySubjectFromChapters(
  subjectId: string,
  examSubjectKey: SubjectKey,
  titleEn: string,
  titleHi: string,
  aliases: string[],
  sortOrder: number,
  hindiMap: Record<string, string>,
  descEnMap: Record<string, string>,
  groups: Array<{ id: string; en: string; hi: string; slugs: string[] }>
): SyllabusSubject {
  const bySlug = new Map(MICRO_SYLLABUS_CHAPTERS.map((c) => [c.slug, c]));
  return {
    subjectId,
    isGeneralAwarenessGroup: false,
    examSubjectKey,
    tierApplicability: 'tier1_and_tier2',
    paperApplicability: 'paper1_compulsory',
    isOfficialHeading: true,
    isOptionalPaper: false,
    titleEn,
    titleHi,
    descriptionEn: `Complete official SSC CGL 2026 ${titleEn} syllabus aligned with Tier-I & Tier-II Paper-I.`,
    descriptionHi: `आधिकारिक SSC CGL 2026 टियर-I और टियर-II पेपर-I के लिए संपूर्ण ${titleHi} पाठ्यक्रम।`,
    aliases,
    sortOrder,
    archived: false,
    subSections: groups.map((g, gIdx) => {
      const subSectionId = `${subjectId}__${g.id}`;
      return {
        subSectionId,
        subjectId,
        examSubjectKey,
        titleEn: g.en,
        titleHi: g.hi,
        aliases: [g.en.toLowerCase(), g.hi],
        sortOrder: gIdx + 1,
        archived: false,
        microTopics: g.slugs
          .map((slug, tIdx) => {
            const ch = bySlug.get(slug);
            if (!ch) return null;
            return makeTopic(
              subjectId,
              subSectionId,
              examSubjectKey,
              slug.replace(`${examSubjectKey}_`, ''),
              ch.title,
              hindiMap[slug] || ch.title,
              [...ch.aliases, ch.slug, hindiMap[slug] || ''].filter(Boolean),
              tIdx + 1,
              descEnMap[slug] || `SSC CGL ${ch.title} practice and concept mastery.`,
              `SSC CGL 2026 ${hindiMap[slug] || ch.title} — मुख्य अवधारणाएँ, सूत्र एवं अभ्यास।`,
              ch.slug
            );
          })
          .filter((x): x is SyllabusMicroTopic => x !== null),
      };
    }),
  };
}

export function createDefaultSyllabusCatalog(): SyllabusCatalog {
  const subjects: SyllabusSubject[] = [
    // 1. HISTORY (GA Group 1)
    {
      subjectId: 'ga_history',
      isGeneralAwarenessGroup: true,
      examSubjectKey: 'ga',
      tierApplicability: 'tier1_and_tier2',
      paperApplicability: 'paper1_compulsory',
      titleEn: 'History',
      titleHi: 'इतिहास',
      descriptionEn: 'Ancient, Medieval, Modern Indian History and Art & Culture.',
      descriptionHi: 'प्राचीन, मध्यकालीन, आधुनिक भारत का इतिहास तथा कला एवं संस्कृति।',
      aliases: ['history', 'itihaas', 'इतिहास', 'ga history'],
      sortOrder: 1,
      archived: false,
      subSections: [
        makeSubSection('ga_history', 'ga', 'ancient', 'Ancient History', 'प्राचीन इतिहास', ['ancient history', 'प्राचीन इतिहास'], 1, [
          { id: 'prehistoric_india', en: 'Prehistoric & Protohistoric India (Stone & Chalcolithic Ages)', hi: 'प्रागैतिहासिक भारत (पाषाण एवं ताम्रपाषाण काल)', aliases: ['prehistoric', 'palaeolithic', 'mesolithic', 'neolithic', 'chalcolithic', 'bhimbetka', 'mehrgarh', 'burzahom', 'पाषाण काल'], descEn: 'Palaeolithic (Bhimbetka, Soan Valley), Mesolithic (Bagor, Adamgarh), Neolithic (Mehrgarh, Burzahom, Chirand, Koldihwa) & Chalcolithic cultures (Ahar, Malwa, Jorwe/Inamgaon).' },
          { id: 'indus_valley', en: 'Indus Valley Civilization', hi: 'सिन्धु घाटी सभ्यता', aliases: ['indus valley', 'harappan', 'harappa', 'mohenjodaro', 'lothal', 'dholavira', 'सिन्धु घाटी', 'हड़प्पा'], descEn: 'Harappan sites (Harappa, Mohenjo-daro, Lothal, Kalibangan, Dholavira, Rakhigarhi), town planning, seals, scripts, economy & decline.' },
          { id: 'vedic_period', en: 'Vedic Period', hi: 'वैदिक काल', aliases: ['vedic', 'rigveda', 'later vedic', 'upanishads', 'वैदिक काल'], descEn: 'Early & Later Vedic society, four Vedas, Brahmanas, Upanishads, Sabha/Samiti, Varna system & Vedic rivers.' },
          { id: 'buddhism', en: 'Buddhism', hi: 'बौद्ध धर्म', aliases: ['buddhism', 'gautam buddha', 'buddhist councils', 'tripitaka', 'बौद्ध धर्म'], descEn: 'Life of Gautam Buddha, Four Noble Truths, Eightfold Path, 4 Buddhist Councils, Tripitakas, Hinayana vs Mahayana & Buddhist universities.' },
          { id: 'jainism', en: 'Jainism', hi: 'जैन धर्म', aliases: ['jainism', 'mahavira', 'tirthankara', 'triratna', 'जैन धर्म'], descEn: '24 Tirthankaras (Rishabhanatha, Parshvanatha, Mahavira), Triratna, Five Vows, Digambara vs Svetambara & Jain Councils.' },
          { id: 'mahajanapadas_post_maurya', en: 'Mahajanapadas, Post-Mauryan & Sangam Age', hi: 'महाजनपद, मौर्योत्तर एवं संगम काल', aliases: ['mahajanapadas', 'magadha', 'haryanka', 'nanda', 'shunga', 'satavahana', 'kushana', 'kanishka', 'sangam', 'chola', 'chera', 'pandya', 'महाजनपद', 'संगम काल'], descEn: '16 Mahajanapadas & capitals, Magadha dynasties (Haryanka, Shishunaga, Nanda), Indo-Greeks, Shakas, Kushanas (Kanishka), Satavahanas & Sangam literature/Chola-Chera-Pandya.' },
          { id: 'mauryan_empire', en: 'Mauryan Empire', hi: 'मौर्य साम्राज्य', aliases: ['maurya', 'mauryan', 'ashoka', 'chandragupta', 'arthashastra', 'edicts', 'मौर्य साम्राज्य'], descEn: 'Chandragupta Maurya, Kautilya Arthashastra, Megasthenes Indica, Bindusara, Ashoka Kalinga war, Dhamma, Rock & Pillar Edicts & Mauryan administration.' },
          { id: 'gupta_empire', en: 'Gupta Empire & Post-Gupta', hi: 'गुप्त साम्राज्य एवं गुप्तोत्तर काल', aliases: ['gupta', 'samudragupta', 'chandragupta ii', 'harshavardhana', 'chalukya', 'pallava', 'गुप्त साम्राज्य'], descEn: 'Chandragupta I, Samudragupta (Prayag Prashasti), Chandragupta II (Navratnas, Fa-Hien), Golden Age science/literature, Harshavardhana (Hiuen Tsang), Chalukyas & Pallavas.' },
        ]),
        makeSubSection('ga_history', 'ga', 'medieval', 'Medieval History', 'मध्यकालीन इतिहास', ['medieval history', 'मध्यकालीन इतिहास'], 2, [
          { id: 'early_medieval_kingdoms', en: 'Early Medieval Kingdoms (Rajputs, Palas, Rashtrakutas & Cholas)', hi: 'पूर्व मध्यकालीन राज्य (राजपूत, पाल, राष्ट्रकूट एवं चोल)', aliases: ['tripartite struggle', 'pala', 'pratihara', 'rashtrakuta', 'imperial cholas', 'rajaraja chola', 'rajendra chola', 'rajputs', 'chandela', 'hoysala', 'kakatiya', 'चोल'], descEn: 'Tripartite Struggle for Kannauj (Palas, Pratiharas, Rashtrakutas), Imperial Cholas (Rajaraja I, Rajendra I, Brihadeeswara Temple, local self-government), Rajputs (Chauhans, Chandelas/Khajuraho, Solankis), Hoysalas & Kakatiyas.' },
          { id: 'delhi_sultanate', en: 'Delhi Sultanate', hi: 'दिल्ली सल्तनत', aliases: ['delhi sultanate', 'slave dynasty', 'khilji', 'tughlaq', 'sayyid', 'lodhi', 'iqta', 'दिल्ली सल्तनत'], descEn: 'Slave (Qutb-ud-din Aibak, Iltutmish, Razia, Balban), Khilji (Alauddin market reforms), Tughlaq (MBT, FST), Sayyid & Lodhi dynasties, administration & architecture.' },
          { id: 'vijayanagara_maratha', en: 'Vijayanagara, Bahmani & Maratha Empire', hi: 'विजयनगर, बहमनी एवं मराठा साम्राज्य', aliases: ['vijayanagara', 'krishnadevaraya', 'bahmani', 'shivaji', 'maratha', 'peshwa', 'ashtapradhan', 'विजयनगर', 'मराठा'], descEn: 'Harihara & Bukka, Sangama/Tuluva dynasties (Krishnadevaraya), Battle of Talikota, Bahmani Kingdom, Chhatrapati Shivaji (Ashtapradhan, Chauth/Sardeshmukhi) & Peshwas.' },
          { id: 'mughal_empire', en: 'Mughal Empire', hi: 'मुगल साम्राज्य', aliases: ['mughal', 'babur', 'humayun', 'sher shah', 'akbar', 'jahangir', 'shah jahan', 'aurangzeb', 'mansabdari', 'मुगल साम्राज्य'], descEn: 'Babur (Panipat 1526), Humayun, Sher Shah Suri, Akbar (Mansabdari, Din-i-Ilahi, Navratnas), Jahangir, Shah Jahan, Aurangzeb, revenue & architecture.' },
          { id: 'bhakti_sufi', en: 'Bhakti and Sufi Movements', hi: 'भक्ति एवं सूफी आंदोलन', aliases: ['bhakti', 'sufi', 'kabir', 'nanak', 'mirabai', 'chaitanya', 'chishti', 'भक्ति', 'सूफी'], descEn: 'Alvars & Nayanars, Shankaracharya, Ramanuja, Kabir, Guru Nanak, Mirabai, Tulsidas, Chaitanya & Chishti/Suhrawardi Sufi orders.' },
          { id: 'travellers_battles_treaties', en: 'Foreign Travellers, Inscriptions & Historic Battles/Treaties', hi: 'विदेशी यात्री, अभिलेख एवं ऐतिहासिक युद्ध/संधियाँ', aliases: ['foreign travellers', 'ibn battuta', 'al biruni', 'marco polo', 'bernier', 'inscriptions', 'hathigumpha', 'aihole', 'tarain', 'panipat', 'khanwa', 'haldighati', 'wandiwash', 'ऐतिहासिक युद्ध'], descEn: 'Foreign travellers (Megasthenes, Fa-Hien, Hiuen Tsang, Al-Biruni, Ibn Battuta, Marco Polo, Abdur Razzaq, Domingo Paes, Bernier), major inscriptions (Hathigumpha, Junagarh, Aihole, Prayag) & landmark battles/treaties (Tarain, Panipat, Khanwa, Talikota, Haldighati, Wandiwash, Anglo-Mysore/Maratha/Sikh wars).' },
        ]),
        makeSubSection('ga_history', 'ga', 'modern', 'Modern History', 'आधुनिक इतिहास', ['modern history', 'आधुनिक इतिहास', 'freedom struggle'], 3, [
          { id: 'revolt_1857', en: 'Revolt of 1857 & Advent of Europeans', hi: '1857 का विद्रोह एवं यूरोपीय आगमन', aliases: ['1857', 'revolt of 1857', 'sepoy mutiny', 'plassey', 'buxar', '1857 का विद्रोह'], descEn: 'Advent of Portuguese/Dutch/British/French, Battles of Plassey (1757) & Buxar (1764), Doctrine of Lapse, Subsidiary Alliance, 1857 Revolt centres, leaders & causes.' },
          { id: 'tribal_peasant_uprisings', en: 'Tribal, Peasant & Civil Uprisings (1760–1947)', hi: 'जनजातीय, किसान एवं नागरिक विद्रोह', aliases: ['tribal uprisings', 'santhal', 'birsa munda', 'munda', 'indigo revolt', 'paika', 'sanyasi', 'moplah', 'bardoli', 'peasant movements', 'जनजातीय विद्रोह'], descEn: 'Sanyasi, Paika, Poligar, Kol, Santhal (Sidhu-Kanhu), Munda/Ulgulan (Birsa Munda), Indigo Revolt, Pabna, Deccan Riots, Moplah, Eka, Bardoli Satyagraha & Tebhaga/Telangana movements.' },
          { id: 'social_reforms_viceroys', en: 'Socio-Religious Reforms, Governor-Generals & Viceroys', hi: 'सामाजिक-धार्मिक सुधार आंदोलन, गवर्नर-जनरल एवं वायसराय', aliases: ['brahmo samaj', 'arya samaj', 'ramakrishna mission', 'satyashodhak', 'governor general', 'viceroy', 'bentinck', 'dalhousie', 'curzon', 'सामाजिक सुधार'], descEn: 'Brahmo Samaj, Arya Samaj, Prarthana Samaj, Satyashodhak Samaj, Aligarh Movement, Raja Ram Mohan Roy, Dayanand Saraswati, Vivekananda & key Governor-Generals/Viceroys.' },
          { id: 'national_movement', en: 'Indian National Movement', hi: 'भारतीय राष्ट्रीय आंदोलन', aliases: ['national movement', 'freedom struggle', 'partition of bengal', 'swadeshi', 'home rule', 'revolutionaries', 'राष्ट्रीय आंदोलन'], descEn: 'Moderate & Extremist phase, Partition of Bengal (1905), Swadeshi, Surat Split (1907), Home Rule League, Revolutionary movements (HSRA, Ghadar, INA/Subhas Chandra Bose) & Independence (1947).' },
          { id: 'inc_sessions', en: 'INC Sessions', hi: 'कांग्रेस अधिवेशन', aliases: ['inc', 'congress sessions', 'indian national congress', 'lahore 1929', 'lucknow pact', 'कांग्रेस अधिवेशन'], descEn: 'Founding of INC (1885, A.O. Hume), key sessions & presidents (1885 Bombay, 1907 Surat, 1916 Lucknow, 1924 Belgaum, 1929 Lahore Purna Swaraj, 1931 Karachi, 1938 Haripura).' },
          { id: 'gandhian_movements', en: 'Gandhian Movements', hi: 'गांधीवादी आंदोलन', aliases: ['gandhi', 'champaran', 'kheda', 'non cooperation', 'civil disobedience', 'dandi march', 'quit india', 'poona pact', 'गांधीवादी'], descEn: 'Champaran (1917), Ahmedabad Mill & Kheda (1918), Rowlatt & Jallianwala Bagh (1919), Non-Cooperation (1920), Dandi March & Civil Disobedience (1930), Round Table Conferences, Poona Pact & Quit India (1942).' },
          { id: 'newspapers_slogans_post_ind', en: 'Newspapers, Freedom Slogans & Post-Independence Integration', hi: 'समाचार पत्र, नारे एवं स्वतंत्रता उपरांत एकीकरण', aliases: ['newspapers', 'bengal gazette', 'kesari', 'young india', 'slogans', 'nicknames', 'princely states', 'sardar patel', 'समाचार पत्र'], descEn: 'Freedom-era newspapers & journals (Bengal Gazette, Samvad Kaumudi, Kesari, Young India, Harijan, Al-Hilal), famous slogans & titles of leaders, integration of princely states & linguistic reorganization.' },
          { id: 'constitutional_developments', en: 'Constitutional Developments', hi: 'संवैधानिक विकास', aliases: ['regulating act', 'charter act', 'morley minto', 'montagu chelmsford', 'government of india act', 'cabinet mission', 'संवैधानिक विकास'], descEn: 'Regulating Act 1773, Pitt India Act 1784, Charter Acts (1813/1833/1853), GoI Acts (1858, 1909, 1919, 1935), Cripps Mission, Cabinet Mission & Indian Independence Act 1947.' },
        ]),
        makeSubSection('ga_history', 'ga', 'art_culture', 'Art & Culture', 'कला एवं संस्कृति', ['art and culture', 'art & culture', 'कला एवं संस्कृति'], 4, [
          { id: 'indian_architecture', en: 'Indian Architecture', hi: 'भारतीय वास्तुकला', aliases: ['architecture', 'temple architecture', 'nagara', 'dravida', 'vesara', 'stupa', 'caves', 'वास्तुकला'], descEn: 'Nagara, Dravida & Vesara temple styles, Buddhist stupas & rock-cut caves (Ajanta, Ellora, Elephanta), Indo-Islamic & Mughal monuments.' },
          { id: 'classical_dances', en: 'Classical Dances', hi: 'शास्त्रीय नृत्य', aliases: ['classical dance', 'bharatanatyam', 'kathak', 'kathakali', 'kuchipudi', 'odissi', 'manipuri', 'mohiniyattam', 'sattriya', 'शास्त्रीय नृत्य'], descEn: '8 Classical Dances of India (Bharatanatyam, Kathak, Kathakali, Kuchipudi, Odissi, Manipuri, Mohiniyattam, Sattriya), origin states & renowned exponents.' },
          { id: 'paintings_literature', en: 'Paintings and Literature', hi: 'चित्रकला एवं साहित्य', aliases: ['paintings', 'literature', 'ajanta', 'mughal painting', 'madhubani', 'warli', 'kalidasa', 'चित्रकला', 'साहित्य'], descEn: 'Mural & miniature paintings (Ajanta, Mughal, Rajput, Pahari, Madhubani, Warli, Pattachitra) & classical Sanskrit/regional literary works.' },
        ]),
      ],
    },

    // 2. INDIAN POLITY (GA Group 2)
    {
      subjectId: 'ga_polity',
      isGeneralAwarenessGroup: true,
      examSubjectKey: 'ga',
      tierApplicability: 'tier1_and_tier2',
      paperApplicability: 'paper1_compulsory',
      titleEn: 'Indian Polity',
      titleHi: 'भारतीय राजव्यवस्था',
      descriptionEn: 'Constitution, Fundamental Rights, Union & State Government, Judiciary, Amendments, Emergency, Languages, Elections & Bodies.',
      descriptionHi: 'संविधान, मौलिक अधिकार, संघ एवं राज्य सरकार, न्यायपालिका, संशोधन, आपातकाल, राजभाषा, निर्वाचन एवं संवैधानिक निकाय।',
      aliases: ['polity', 'indian polity', 'constitution', 'राजव्यवस्था', 'संविधान'],
      sortOrder: 2,
      archived: false,
      subSections: [
        makeSubSection('ga_polity', 'ga', 'constitution_basics', 'Constitution & Preamble', 'संविधान एवं प्रस्तावना', ['constitution', 'preamble', 'संविधान', 'प्रस्तावना'], 1, [
          { id: 'constitution', en: 'Constitution & Borrowed Sources', hi: 'भारतीय संविधान एवं स्रोत', aliases: ['constituent assembly', 'making of constitution', 'borrowed features', 'parts of constitution', 'संविधान'], descEn: 'Constituent Assembly, Drafting Committee (Dr. B.R. Ambedkar), borrowed features from UK/USA/Ireland/Canada/Australia/Germany/USSR & Parts of the Constitution.' },
          { id: 'preamble', en: 'Preamble', hi: 'प्रस्तावना', aliases: ['preamble', 'sovereign', 'secular', 'socialist', 'kesavananda bharati', 'प्रस्तावना'], descEn: 'Keywords of Preamble (Sovereign, Socialist, Secular, Democratic, Republic), 42nd Amendment 1976 & Berubari/Kesavananda Bharati basic structure doctrine.' },
          { id: 'union_territory_citizenship', en: 'Union, Territory & Citizenship (Articles 1–11)', hi: 'संघ, राज्य क्षेत्र एवं नागरिकता (अनुच्छेद 1–11)', aliases: ['citizenship', 'articles 1 to 4', 'articles 5 to 11', 'states reorganization', 'fazl ali', 'नागरिकता'], descEn: 'Part I (Articles 1–4: admission/formation of states, Fazl Ali Commission), Part II (Articles 5–11: acquisition & termination of citizenship, CAA).' },
          { id: 'schedules', en: 'Schedules', hi: 'अनुसूचियाँ', aliases: ['schedules', '12 schedules', 'anti defection', 'tenth schedule', 'eighth schedule', 'अनुसूची'], descEn: 'All 12 Schedules of the Indian Constitution including 7th (Union/State/Concurrent Lists), 8th (22 languages), 10th (Anti-Defection), 11th & 12th.' },
          { id: 'constitutional_amendments', en: 'Constitutional Amendments', hi: 'संविधान संशोधन', aliases: ['amendments', '42nd amendment', '44th amendment', '73rd', '86th', '101st gst', '106th', 'article 368', 'संशोधन'], descEn: 'Article 368 procedure & landmark amendments: 1st, 42nd (Mini-Constitution), 44th, 52nd, 61st, 73rd, 74th, 86th, 101st (GST), 103rd (EWS), 106th (Nari Shakti Vandan).' },
          { id: 'official_languages', en: 'Official Languages & Classical Languages (Part XVII · Articles 343–351)', hi: 'राजभाषा एवं शास्त्रीय भाषाएँ (भाग XVII)', aliases: ['official language', 'article 343', 'article 348', 'article 351', 'eighth schedule languages', 'classical languages', 'राजभाषा'], descEn: 'Part XVII (Articles 343–351), Official Language of Union & States, Language of Supreme/High Courts (Art 348), 8th Schedule 22 languages (21st, 71st, 92nd Amendments) & Classical Languages of India.' },
        ]),
        makeSubSection('ga_polity', 'ga', 'rights_duties', 'Rights, DPSP & Duties', 'मौलिक अधिकार, नीति निर्देशक तत्व एवं कर्तव्य', ['fundamental rights', 'dpsp', 'duties'], 2, [
          { id: 'fundamental_rights', en: 'Fundamental Rights (Articles 12–35)', hi: 'मौलिक अधिकार (अनुच्छेद 12–35)', aliases: ['fundamental rights', 'article 12', 'article 14', 'article 17', 'article 19', 'article 21', 'article 32', 'writs', 'मौलिक अधिकार'], descEn: 'Part III (Articles 12–35): 6 Fundamental Rights, 5 Writs (Habeas Corpus, Mandamus, Prohibition, Certiorari, Quo Warranto) & exceptions.' },
          { id: 'directive_principles', en: 'Directive Principles (DPSP · Articles 36–51)', hi: 'राज्य के नीति निर्देशक तत्व (DPSP)', aliases: ['dpsp', 'directive principles', 'part iv', 'article 40', 'article 44', 'ucc', 'नीति निर्देशक'], descEn: 'Part IV (Articles 36–51): Socialistic, Gandhian (Art 40 Village Panchayats) & Liberal-Intellectual principles (Art 44 UCC, Art 45, Art 50, Art 51).' },
          { id: 'fundamental_duties', en: 'Fundamental Duties (Article 51A)', hi: 'मौलिक कर्तव्य (अनुच्छेद 51A)', aliases: ['fundamental duties', 'article 51a', 'swaran singh', '11 duties', 'मौलिक कर्तव्य'], descEn: 'Part IVA (Article 51A): 10 duties added by 42nd Amendment (Swaran Singh Committee) & 11th duty added by 86th Amendment (2002).' },
        ]),
        makeSubSection('ga_polity', 'ga', 'union_govt', 'Union Government, Parliament & Emergency', 'संघ सरकार, संसद एवं आपातकाल', ['union government', 'parliament', 'emergency', 'संसद'], 3, [
          { id: 'union_government', en: 'Union Government & Attorney General', hi: 'संघ सरकार एवं महान्यायवादी', aliases: ['union executive', 'part v', 'attorney general', 'article 76', 'संघ सरकार'], descEn: 'Structure of Union Executive (Part V), Attorney General of India (Article 76), Solicitor General & allocation of government business.' },
          { id: 'parliament', en: 'Parliament', hi: 'संसद', aliases: ['parliament', 'lok sabha', 'rajya sabha', 'money bill', 'article 110', 'joint sitting', 'speaker', 'संसद'], descEn: 'Lok Sabha & Rajya Sabha composition, Speaker/Chairman, Money Bill (Art 110), Joint Sitting (Art 108), parliamentary committees, motions & sessions.' },
          { id: 'president_vp', en: 'President and Vice-President', hi: 'राष्ट्रपति एवं उपराष्ट्रपति', aliases: ['president', 'vice president', 'impeachment', 'article 61', 'ordinance', 'article 123', 'pardoning power', 'राष्ट्रपति'], descEn: 'Election, qualifications, term, impeachment (Art 61), veto powers, Ordinance (Art 123), pardoning power (Art 72) & Vice-President (Art 63–71).' },
          { id: 'pm_council', en: 'Prime Minister and Council of Ministers', hi: 'प्रधानमंत्री एवं मंत्रिपरिषद', aliases: ['prime minister', 'council of ministers', 'cabinet', 'article 74', 'article 75', 'प्रधानमंत्री'], descEn: 'Articles 74–75, collective responsibility to Lok Sabha, 91st Amendment (15% limit), Cabinet vs Council of Ministers & duties of PM (Art 78).' },
          { id: 'emergency_provisions', en: 'Emergency Provisions (Articles 352–360)', hi: 'आपातकालीन उपबंध (अनुच्छेद 352–360)', aliases: ['emergency', 'national emergency', 'article 352', 'president rule', 'article 356', 'financial emergency', 'article 360', 'आपातकाल'], descEn: 'Part XVIII: National Emergency (Art 352), President Rule / State Emergency (Art 356), Financial Emergency (Art 360), parliamentary approval & impact on Fundamental Rights.' },
        ]),
        makeSubSection('ga_polity', 'ga', 'judiciary_states', 'Judiciary, States & Federal System', 'न्यायपालिका, राज्य एवं संघीय व्यवस्था', ['judiciary', 'state government', 'federal'], 4, [
          { id: 'sc_hc', en: 'Supreme Court and High Courts', hi: 'सर्वोच्च एवं उच्च न्यायालय', aliases: ['supreme court', 'high court', 'article 124', 'article 226', 'judicial review', 'pil', 'न्यायालय'], descEn: 'Supreme Court (Art 124–147) & High Courts (Art 214–231): collegium, original/appellate/advisory jurisdiction (Art 143), writ jurisdiction (Art 226) & Judicial Review.' },
          { id: 'landmark_judgements_articles', en: 'Landmark Supreme Court Judgements & High-Yield Articles', hi: 'ऐतिहासिक सर्वोच्च न्यायालय निर्णय एवं प्रमुख अनुच्छेद', aliases: ['landmark judgements', 'minerva mills', 'maneka gandhi', 'sr bommai', 'indra sawhney', 'vishaka', 'puttaswamy', 'basic structure', 'प्रमुख अनुच्छेद'], descEn: 'Kesavananda Bharati (1973), Maneka Gandhi (1978), Minerva Mills (1980), S.R. Bommai (1994), Indra Sawhney (1992), Vishaka (1997), K.S. Puttaswamy (2017 Privacy), Navtej Singh Johar (2018) & quick Constitution Articles reference.' },
          { id: 'state_government', en: 'State Government', hi: 'राज्य सरकार', aliases: ['governor', 'chief minister', 'state legislature', 'vidhan sabha', 'vidhan parishad', 'राज्य सरकार'], descEn: 'Governor (Art 153–161, Ordinance Art 213), Chief Minister, Council of Ministers, Vidhan Sabha & Vidhan Parishad (6 bicameral states) & Advocate General (Art 165).' },
          { id: 'federal_system', en: 'Federal System & Centre-State Relations', hi: 'संघीय व्यवस्था एवं केंद्र-राज्य संबंध', aliases: ['federal', 'centre state relations', 'inter state council', 'sarkaria', 'punchhi', 'gst council', 'संघीय'], descEn: 'Legislative, administrative & financial Centre-State relations, Inter-State Council (Art 263), GST Council (Art 279A), Sarkaria & Punchhi Commissions.' },
          { id: 'special_provisions_scheduled_areas', en: 'Special Provisions for States (Art 371) & Scheduled/Tribal Areas', hi: 'राज्यों हेतु विशेष प्रावधान (अनुच्छेद 371) एवं अनुसूचित/जनजातीय क्षेत्र', aliases: ['article 370', 'article 371', 'fifth schedule', 'sixth schedule', 'scheduled areas', 'tribal areas', 'amtm', 'विशेष प्रावधान'], descEn: 'Part XXI (Articles 371–371J for Maharashtra, Gujarat, Nagaland, Assam, Manipur, Andhra, Sikkim, Mizoram, Arunachal, Goa, Karnataka), Part X (Art 244), 5th Schedule & 6th Schedule (Assam, Meghalaya, Tripura, Mizoram).' },
        ]),
        makeSubSection('ga_polity', 'ga', 'bodies_local', 'Constitutional Bodies, Elections & Local Government', 'संवैधानिक निकाय, निर्वाचन एवं स्थानीय स्वशासन', ['constitutional bodies', 'panchayati raj', 'elections'], 5, [
          { id: 'constitutional_bodies', en: 'Constitutional Bodies', hi: 'संवैधानिक निकाय', aliases: ['election commission', 'article 324', 'cag', 'article 148', 'upsc', 'article 315', 'finance commission', 'article 280', 'ncsc', 'ncst', 'ncbc', 'संवैधानिक निकाय'], descEn: 'ECI (Art 324), CAG (Art 148), UPSC/SPSC (Art 315), Finance Commission (Art 280), NCSC (Art 338), NCST (Art 338A), NCBC (Art 338B) & Attorney General.' },
          { id: 'non_constitutional_bodies', en: 'Non-Constitutional & Statutory Bodies', hi: 'गैर-संवैधानिक एवं वैधानिक निकाय', aliases: ['niti aayog', 'nhrc', 'cvc', 'cbi', 'lokpal', 'sebi', 'cic', 'गैर-संवैधानिक'], descEn: 'NITI Aayog, NHRC, SHRC, CVC, CBI, Lokpal & Lokayuktas, CIC, National Commission for Women & Law Commission.' },
          { id: 'elections_anti_defection', en: 'Elections, Anti-Defection Law & Electoral Reforms', hi: 'निर्वाचन, दल-बदल विरोधी कानून एवं चुनाव सुधार', aliases: ['anti defection law', '52nd amendment', '61st amendment', 'voting age', 'evm', 'vvpat', 'nota', 'rpa', 'निर्वाचन'], descEn: 'Part XV (Articles 324–329), Universal Adult Suffrage (61st Amendment), EVM/VVPAT, NOTA, Anti-Defection Law (52nd & 91st Amendments, 10th Schedule), RPA 1950/1951 & electoral reform committees.' },
          { id: 'tribunals_cooperatives', en: 'Tribunals (Part XIVA) & Co-operative Societies (Part IXB)', hi: 'अधिकरण (भाग XIVA) एवं सहकारी समितियाँ (भाग IXB)', aliases: ['tribunals', 'article 323a', 'article 323b', 'cat', 'co-operative societies', '97th amendment', 'article 43b', 'अधिकरण'], descEn: '42nd Amendment Tribunals (Art 323A Administrative Tribunals CAT/SAT & Art 323B Other Tribunals), 97th Amendment (2011) Co-operative Societies (Art 19(1)(c), Art 43B, Part IXB).' },
          { id: 'panchayati_raj', en: 'Panchayati Raj (73rd Amendment)', hi: 'पंचायती राज (73वाँ संशोधन)', aliases: ['panchayati raj', '73rd amendment', 'part ix', 'article 243', 'balwant rai mehta', 'ashok mehta', 'pesa', 'पंचायती राज'], descEn: 'Part IX (Art 243–243O), 11th Schedule (29 subjects), 3-tier system, Balwant Rai Mehta / Ashok Mehta / LM Singhvi committees, Gram Sabha & PESA Act.' },
          { id: 'local_government', en: 'Local Government (Municipalities · 74th Amendment)', hi: 'स्थानीय स्वशासन (नगरपालिका · 74वाँ संशोधन)', aliases: ['municipalities', '74th amendment', 'part ixa', '12th schedule', 'local government', 'स्थानीय स्वशासन'], descEn: 'Part IXA (Art 243P–243ZG), 12th Schedule (18 subjects), Nagar Panchayat, Municipal Council & Municipal Corporation.' },
        ]),
      ],
    },

    // 3. GEOGRAPHY & ENVIRONMENT (GA Group 3)
    {
      subjectId: 'ga_geography',
      isGeneralAwarenessGroup: true,
      examSubjectKey: 'ga',
      tierApplicability: 'tier1_and_tier2',
      paperApplicability: 'paper1_compulsory',
      titleEn: 'Geography & Environment',
      titleHi: 'भूगोल एवं पर्यावरण',
      descriptionEn: 'Solar System, Physical, Climatology, Oceanography, Indian & World Geography, Rivers, Monsoon, Soils, Tribes, Transport & Ecology.',
      descriptionHi: 'सौरमंडल, भौतिक, जलवायु, समुद्र विज्ञान, भारतीय एवं विश्व भूगोल, नदियाँ, मानसून, मृदा, जनजातियाँ, परिवहन एवं पारिस्थितिकी।',
      aliases: ['geography', 'environment', 'भूगोल', 'पर्यावरण'],
      sortOrder: 3,
      archived: false,
      subSections: [
        makeSubSection('ga_geography', 'ga', 'physical_world', 'Solar System, Physical & World Geography', 'सौरमंडल, भौतिक एवं विश्व भूगोल', ['solar system', 'physical geography', 'world geography'], 1, [
          { id: 'solar_system_earth', en: 'Solar System, Earth Interior & Atmosphere', hi: 'सौरमंडल, पृथ्वी की संरचना एवं वायुमंडल', aliases: ['solar system', 'planets', 'latitudes', 'longitudes', 'earth interior', 'troposphere', 'stratosphere', 'ozone', 'rocks', 'सौरमंडल', 'वायुमंडल'], descEn: 'Planets, eclipses, solstices/equinoxes, latitudes & longitudes, Earth layers (crust/mantle/core), rock types, atmosphere layers & pressure belts.' },
          { id: 'physical_geography', en: 'Physical Geography (Landforms, Tectonics & Volcanism)', hi: 'भौतिक भूगोल (स्थलाकृति, विवर्तनिकी एवं ज्वालामुखी)', aliases: ['earth', 'lithosphere', 'plate tectonics', 'earthquakes', 'volcanoes', 'fluvial', 'glacial', 'भौतिक भूगोल'], descEn: 'Plate tectonics, earthquakes (P/S/L waves, Richter/Mercalli), volcanoes, weathering & erosional/depositional landforms (fluvial, glacial, aeolian, karst, coastal).' },
          { id: 'climatology_oceanography', en: 'Climatology & Oceanography (Cyclones, Winds, Currents & Tides)', hi: 'जलवायु विज्ञान एवं समुद्र विज्ञान (चक्रवात, पवनें, धाराएँ एवं ज्वार)', aliases: ['cyclones', 'local winds', 'chinook', 'foehn', 'ocean currents', 'tides', 'coral reefs', 'salinity', 'itcz', 'समुद्र विज्ञान'], descEn: 'Planetary & local winds (Chinook, Foehn, Sirocco, Mistral, Harmattan, Loo), ITCZ, jet streams, tropical vs temperate cyclones, ocean floor relief, salinity, coral reefs, warm/cold currents & spring/neap tides.' },
          { id: 'world_geography', en: 'World Geography', hi: 'विश्व भूगोल', aliases: ['continents', 'oceans', 'straits', 'deserts', 'grasslands', 'world rivers', 'विश्व भूगोल'], descEn: 'Continents, major straits, canals, deserts, grasslands (Steppe, Prairie, Pampas, Savanna, Downs), mountain ranges & world rivers/lakes.' },
        ]),
        makeSubSection('ga_geography', 'ga', 'indian_geo', 'Indian Geography & Maps', 'भारत का भूगोल एवं मानचित्र', ['indian geography', 'rivers', 'mountains', 'भारत का भूगोल'], 2, [
          { id: 'indian_geography', en: 'Indian Geography (Physiography & Borders)', hi: 'भारत का भूगोल (भौतिक विभाजन एवं सीमाएँ)', aliases: ['physiography', 'borders', 'states', 'islands', 'coastal plains', 'भारत का भूगोल'], descEn: 'India size/location, international borders (Radcliffe, McMahon, Durand), extreme points, coastal plains & Andaman-Nicobar / Lakshadweep islands.' },
          { id: 'rivers_lakes', en: 'Rivers, Lakes & Dams', hi: 'नदियाँ, झीलें एवं बाँध', aliases: ['rivers', 'ganga', 'indus', 'brahmaputra', 'godavari', 'krishna', 'kaveri', 'lakes', 'dams', 'waterfalls', 'नदियाँ', 'झीलें'], descEn: 'Himalayan (Indus, Ganga, Brahmaputra) & Peninsular (East/West flowing) river systems, tributaries, major lakes, waterfalls & multi-purpose river valley projects.' },
          { id: 'mountains_plateaus', en: 'Mountains, Passes & Plateaus', hi: 'पर्वत, दर्रे एवं पठार', aliases: ['himalayas', 'western ghats', 'eastern ghats', 'deccan plateau', 'passes', 'peaks', 'पर्वत', 'पठार'], descEn: 'Himalayan divisions, highest peaks (K2, Kanchenjunga, Anamudi, Doddabetta), major mountain passes (Zoji La, Nathu La, Shipki La, Lipulekh) & peninsular plateaus.' },
          { id: 'climate_monsoon', en: 'Climate and Monsoon', hi: 'जलवायु एवं मानसून', aliases: ['monsoon', 'climate', 'el nino', 'la nina', 'western disturbance', 'jet stream', 'मानसून'], descEn: 'Indian monsoon mechanism, Southwest & Retreating monsoon, Western Disturbances, El Nino/La Nina, Koppen climate zones & local storms (Loo, Kal Baisakhi).' },
          { id: 'soils', en: 'Soils', hi: 'मृदा (मिट्टियाँ)', aliases: ['alluvial', 'black soil', 'regur', 'red soil', 'laterite', 'मृदा'], descEn: 'ICAR 8 soil types (Alluvial, Black/Regur, Red & Yellow, Laterite, Arid, Forest, Peaty, Saline), crops grown & soil erosion/conservation.' },
          { id: 'agriculture', en: 'Agriculture & Cropping Patterns', hi: 'कृषि एवं फसलें', aliases: ['kharif', 'rabi', 'zaid', 'green revolution', 'blue revolution', 'msp', 'कृषि'], descEn: 'Kharif, Rabi & Zaid crops, major producing states, agricultural revolutions (Green, White, Blue, Yellow, Golden) & irrigation types.' },
          { id: 'vegetation_transport', en: 'Natural Vegetation, Forests & Transport', hi: 'प्राकृतिक वनस्पति, वन एवं परिवहन तंत्र', aliases: ['forests', 'tropical evergreen', 'deciduous', 'mangroves', 'national highways', 'railways', 'ports', 'waterways', 'वनस्पति', 'परिवहन'], descEn: 'Tropical Evergreen, Deciduous, Thorn, Montane & Mangrove forests (ISFR), National Highways (Golden Quadrilateral), Railway zones, Major Seaports & National Waterways.' },
          { id: 'minerals_industries', en: 'Minerals and Industries', hi: 'खनिज एवं उद्योग', aliases: ['minerals', 'coal', 'iron ore', 'bauxite', 'petroleum', 'steel plants', 'industries', 'खनिज'], descEn: 'Metallic & non-metallic mineral belts (Chota Nagpur), coal/petroleum fields, nuclear/thermal power plants & core industries (iron-steel, cotton, IT).' },
          { id: 'human_geo_tribes_demographics', en: 'Human Geography, Indian Tribes & Urbanization', hi: 'मानव भूगोल, भारतीय जनजातियाँ एवं नगरीकरण', aliases: ['human geography', 'indian tribes', 'gond', 'bhil', 'santhal', 'toda', 'jarawa', 'urbanization', 'migration', 'जनजातियाँ'], descEn: 'Major Indian tribal groups & habitats (Gond, Bhil, Santhal, Toda, Jarawa, Sentinelese, Garo/Khasi/Jaintia, Bhotia), population distribution/density, migration & urban corridors.' },
          { id: 'indian_maps', en: 'Indian Maps & Boundaries', hi: 'भारतीय मानचित्र अध्ययन', aliases: ['tropic of cancer', 'ist', '82.5 e', 'coastal states', 'seven sisters', 'मानचित्र'], descEn: 'Tropic of Cancer (8 states), IST 82°30′E (5 states), 9 coastal states, landlocked states, state capitals & border-sharing countries.' },
        ]),
        makeSubSection('ga_geography', 'ga', 'environment_ecology', 'Environment & Biodiversity', 'पर्यावरण एवं जैव विविधता', ['environment', 'ecology', 'biodiversity', 'national parks'], 3, [
          { id: 'environment_ecology', en: 'Environment, Ecology & Climate Conventions', hi: 'पर्यावरण, पारिस्थितिकी एवं जलवायु सम्मेलन', aliases: ['ecosystem', 'food chain', 'pollution', 'greenhouse', 'kyoto', 'paris agreement', 'montreal', 'पर्यावरण'], descEn: 'Ecosystems, trophic levels, biogeochemical cycles, air/water pollution, greenhouse gases, ozone depletion & international conventions (Stockholm, Montreal, Kyoto, Paris, CBD).' },
          { id: 'environmental_acts_climate_bodies', en: 'Environmental Laws, Pollution Control & Climate Bodies', hi: 'पर्यावरण कानून, प्रदूषण नियंत्रण एवं जलवायु संस्थाएँ', aliases: ['epa 1986', 'wildlife protection act', 'ngt', 'cpcb', 'unfccc', 'cites', 'ipcc', 'air act', 'water act', 'पर्यावरण कानून'], descEn: 'Wildlife Protection Act 1972, Water Act 1974, Forest Conservation Act 1980, Air Act 1981, EPA 1986, Biological Diversity Act 2002, NGT Act 2010, CPCB, UNFCCC COP summits, CITES & IPCC.' },
          { id: 'biodiversity', en: 'Biodiversity & Ramsar Wetlands', hi: 'जैव विविधता एवं रामसर आर्द्रभूमि', aliases: ['biodiversity', 'hotspots', 'ramsar', 'wetlands', 'iucn', 'red data book', 'जैव विविधता'], descEn: '4 Biodiversity hotspots of India, IUCN Red List categories, Ramsar Convention wetlands, Project Tiger/Elephant/Cheetah & Wildlife Protection Act 1972.' },
          { id: 'national_parks', en: 'National Parks, Biosphere & Tiger Reserves', hi: 'राष्ट्रीय उद्यान, बायोस्फीयर एवं टाइगर रिजर्व', aliases: ['national park', 'tiger reserve', 'biosphere', 'wildlife sanctuary', 'राष्ट्रीय उद्यान'], descEn: 'State-wise National Parks (Jim Corbett, Kaziranga, Gir, Keibul Lamjao, Hemis, Sundarbans), 18 Biosphere Reserves & Tiger Reserves.' },
        ]),
      ],
    },

    // 4. INDIAN ECONOMY (GA Group 4)
    {
      subjectId: 'ga_economy',
      isGeneralAwarenessGroup: true,
      examSubjectKey: 'ga',
      tierApplicability: 'tier1_and_tier2',
      paperApplicability: 'paper1_compulsory',
      titleEn: 'Indian Economy',
      titleHi: 'भारतीय अर्थव्यवस्था',
      descriptionEn: 'National Income, Inflation, RBI, Banking, Fiscal Policy, Budget, BoP/Trade, Schemes & Planning.',
      descriptionHi: 'राष्ट्रीय आय, मुद्रास्फीति, RBI, बैंकिंग, राजकोषीय नीति, बजट, भुगतान संतुलन, योजनाएँ एवं नियोजन।',
      aliases: ['economy', 'indian economy', 'economics', 'अर्थव्यवस्था'],
      sortOrder: 4,
      archived: false,
      subSections: [
        makeSubSection('ga_economy', 'ga', 'macro_basics', 'Macroeconomics & National Income', 'समष्टि अर्थशास्त्र एवं राष्ट्रीय आय', ['basic economics', 'gdp', 'inflation'], 1, [
          { id: 'basic_economics', en: 'Basic Economics (Micro & Market Forms)', hi: 'अर्थशास्त्र के मूल सिद्धांत (माँग, पूर्ति एवं बाज़ार)', aliases: ['microeconomics', 'demand', 'supply', 'elasticity', 'monopoly', 'oligopoly', 'opportunity cost', 'मूल अर्थशास्त्र'], descEn: 'Law of demand & supply, elasticity, utility, Giffen/Veblen goods, market structures (perfect competition, monopoly, oligopoly) & types of economies.' },
          { id: 'national_income', en: 'National Income', hi: 'राष्ट्रीय आय', aliases: ['national income', 'nnp', 'ndp', 'per capita', 'nso', 'राष्ट्रीय आय'], descEn: 'NNP at factor cost, personal & disposable income, income/expenditure/production methods, Dadabhai Naoroji & NSO/CSO estimation.' },
          { id: 'gdp_gnp', en: 'GDP, GNP & GVA', hi: 'GDP, GNP एवं GVA', aliases: ['gdp', 'gnp', 'gva', 'nominal gdp', 'real gdp', 'gdp deflator', 'base year'], descEn: 'GDP vs GNP vs GVA, nominal vs real GDP, GDP deflator, base year, factor cost vs market price & green GDP.' },
          { id: 'inflation', en: 'Inflation & Price Indices', hi: 'मुद्रास्फीति एवं मूल्य सूचकांक', aliases: ['inflation', 'cpi', 'wpi', 'deflation', 'stagflation', 'phillips curve', 'मुद्रास्फीति'], descEn: 'Demand-pull vs cost-push inflation, CPI vs WPI, core/headline inflation, deflation, disinflation, stagflation & Phillips Curve.' },
        ]),
        makeSubSection('ga_economy', 'ga', 'banking_fiscal', 'Banking, RBI, Fiscal Policy & Trade', 'बैंकिंग, RBI, राजकोषीय नीति एवं व्यापार', ['rbi', 'monetary policy', 'fiscal policy', 'budget'], 2, [
          { id: 'money_banking', en: 'Money, Banking & Financial Markets', hi: 'मुद्रा, बैंकिंग एवं वित्तीय बाज़ार', aliases: ['banking', 'commercial banks', 'npa', 'sebi', 'nabard', 'sidbi', 'money supply', 'm1 m3', 'बैंकिंग'], descEn: 'Money supply measures (M0–M4), bank nationalization, scheduled/RRB/small finance banks, NPA/Basel norms, NABARD, SIDBI, SEBI & capital markets.' },
          { id: 'rbi', en: 'RBI & Its Functions', hi: 'भारतीय रिज़र्व बैंक (RBI)', aliases: ['rbi', 'reserve bank of india', 'repo rate', 'reverse repo', 'crr', 'slr', 'bank rate', 'msf'], descEn: 'RBI Act 1934, Hilton Young Commission, functions of RBI, Repo/Reverse Repo, CRR, SLR, Bank Rate, MSF & SDF.' },
          { id: 'monetary_policy', en: 'Monetary Policy', hi: 'मौद्रिक नीति', aliases: ['monetary policy', 'mpc', 'open market operations', 'inflation targeting', 'मौद्रिक नीति'], descEn: 'Monetary Policy Committee (6 members), 4% ± 2% CPI target, quantitative (OMO, CRR, SLR, Repo) vs qualitative credit control tools.' },
          { id: 'fiscal_policy', en: 'Fiscal Policy & Deficits', hi: 'राजकोषीय नीति एवं घाटे', aliases: ['fiscal deficit', 'revenue deficit', 'primary deficit', 'frbm', 'राजकोषीय नीति'], descEn: 'Fiscal deficit, revenue deficit, effective revenue deficit, primary deficit, FRBM Act 2003 & counter-cyclical fiscal policy.' },
          { id: 'union_budget', en: 'Union Budget', hi: 'केंद्रीय बजट', aliases: ['union budget', 'article 112', 'capital expenditure', 'revenue expenditure', 'consolidated fund', 'बजट'], descEn: 'Annual Financial Statement (Art 112), Revenue vs Capital receipts/expenditure, Consolidated/Contingency/Public Account Funds & latest Union Budget highlights.' },
          { id: 'taxation', en: 'Taxation & GST', hi: 'कराधान एवं GST', aliases: ['gst', 'direct tax', 'indirect tax', 'progressive tax', 'laffer curve', 'taxation', 'कराधान'], descEn: 'Direct vs Indirect taxes, progressive/regressive/proportional taxation, GST structure (CGST/SGST/IGST, slabs, 101st Amendment) & Laffer Curve.' },
          { id: 'capital_money_markets', en: 'Capital Markets, Money Markets & Financial Regulators', hi: 'पूँजी बाज़ार, मुद्रा बाज़ार एवं वित्तीय नियामक', aliases: ['capital market', 'money market', 'nse', 'bse', 'sensex', 'nifty', 'ipo', 't-bills', 'sebi', 'irdai', 'pfrda', 'पूँजी बाज़ार'], descEn: 'Primary vs Secondary market, NSE/BSE/Sensex/Nifty, IPO/Bonds/Debentures/Mutual Funds, Money Market instruments (T-Bills, Call Money, Commercial Paper, CD), SEBI, IRDAI, PFRDA & DICGC.' },
          { id: 'bop_trade_reforms', en: 'Balance of Payments, Foreign Trade & LPG Reforms', hi: 'भुगतान संतुलन, विदेशी व्यापार एवं 1991 आर्थिक सुधार', aliases: ['balance of payments', 'bop', 'current account', 'capital account', 'fdi', 'fpi', 'wto', 'imf', 'lpg 1991', 'devaluation', 'भुगतान संतुलन'], descEn: 'Current vs Capital Account, BoT vs BoP, FDI vs FPI, exchange rates, Forex reserves, 1991 LPG Reforms (Liberalization, Privatization, Globalization) & WTO/IMF/World Bank.' },
        ]),
        makeSubSection('ga_economy', 'ga', 'development_schemes', 'Schemes, Sectors & Planning', 'योजनाएँ, क्षेत्रक एवं विकास', ['government schemes', 'five year plans', 'poverty'], 3, [
          { id: 'govt_schemes', en: 'Government Schemes', hi: 'सरकारी योजनाएँ', aliases: ['schemes', 'yojana', 'pmjay', 'mgnrega', 'pm kisan', 'jan dhan', 'mudra', 'सरकारी योजनाएँ'], descEn: 'Flagship Central schemes: MGNREGA, PM-JAY, PM-KISAN, PMJDY, MUDRA, PM Awas, Ujjwala, Atal Pension, Stand-Up India & Skill India.' },
          { id: 'economic_sectors', en: 'Economic Sectors', hi: 'अर्थव्यवस्था के क्षेत्रक', aliases: ['primary sector', 'secondary', 'tertiary', 'quaternary', 'maharatna', 'navratna', 'क्षेत्रक'], descEn: 'Primary, Secondary, Tertiary, Quaternary sectors, GDP & employment share, organized vs unorganized sector & Maharatna/Navratna PSUs.' },
          { id: 'poverty_employment', en: 'Poverty and Unemployment', hi: 'गरीबी एवं बेरोजगारी', aliases: ['poverty', 'unemployment', 'gini coefficient', 'lorenz curve', 'tendulkar', 'rangarajan', 'multidimensional poverty', 'गरीबी'], descEn: 'Absolute vs relative poverty, Tendulkar/Rangarajan committees, MPI, Lorenz Curve & Gini Coefficient, disguised/structural/frictional/cyclical unemployment.' },
          { id: 'planning_development', en: 'Planning & Five-Year Plans', hi: 'आर्थिक नियोजन एवं पंचवर्षीय योजनाएँ', aliases: ['five year plan', 'harrod domar', 'mahalanobis', 'plan holiday', 'rolling plan', 'niti aayog', 'planning', 'पंचवर्षीय योजना'], descEn: 'All 12 Five-Year Plans (models, targets, achievements: Harrod-Domar, Mahalanobis, Garibi Hatao, Plan Holidays, Rolling Plan) & NITI Aayog.' },
          { id: 'international_economic_orgs', en: 'International Economic Institutions, Reports & Global Indices', hi: 'अंतर्राष्ट्रीय आर्थिक संस्थान, रिपोर्ट एवं वैश्विक सूचकांक', aliases: ['imf', 'sdr', 'world bank', 'ibrd', 'wto', 'trips', 'adb', 'aiib', 'ndb', 'hdi', 'global hunger index', 'आर्थिक संस्थान'], descEn: 'IMF (SDR, Quotas), World Bank Group (IBRD/IDA/IFC), WTO (TRIPS, AoA, Green/Amber/Blue Box), ADB, AIIB, NDB (BRICS) & key global reports/indices (HDI, GHI, Global Innovation Index).' },
        ]),
      ],
    },

    // 5. GENERAL SCIENCE (GA Group 5)
    {
      subjectId: 'ga_science',
      isGeneralAwarenessGroup: true,
      examSubjectKey: 'ga',
      tierApplicability: 'tier1_and_tier2',
      paperApplicability: 'paper1_compulsory',
      titleEn: 'General Science',
      titleHi: 'सामान्य विज्ञान',
      descriptionEn: 'Complete 10th-standard NCERT Physics (Mechanics, Optics, Electricity, Heat/Sound, Modern), Chemistry (Atoms, Acids/Salts, Metals/Alloys, Organic) & Biology.',
      descriptionHi: 'संपूर्ण 10वीं स्तर का भौतिकी, रसायन विज्ञान एवं जीव विज्ञान — यांत्रिकी, प्रकाशिकी, विद्युत, अम्ल-क्षार, धातु, मानव शरीर, रोग एवं आनुवंशिकी।',
      aliases: ['science', 'general science', 'physics', 'chemistry', 'biology', 'सामान्य विज्ञान'],
      sortOrder: 5,
      archived: false,
      subSections: [
        makeSubSection('ga_science', 'ga', 'physics_chem', 'Physics & Chemistry', 'भौतिकी एवं रसायन विज्ञान', ['physics', 'chemistry', 'units'], 1, [
          { id: 'physics', en: 'Physics: Mechanics, Motion, Work-Energy & Gravitation', hi: 'भौतिक विज्ञान: यांत्रिकी, गति, कार्य-ऊर्जा एवं गुरुत्वाकर्षण', aliases: ['mechanics', 'newton laws', 'gravitation', 'work energy power', 'friction', 'buoyancy', 'pressure', 'archimedes', 'surface tension', 'भौतिक विज्ञान'], descEn: 'Newton laws of motion, kinematics, momentum & impulse, work-energy-power, gravitation (escape velocity, Kepler laws), pressure, Pascal & Archimedes buoyancy, surface tension & viscosity.' },
          { id: 'physics_optics', en: 'Light & Optics (Mirrors, Lenses & Human Eye)', hi: 'प्रकाश एवं प्रकाशिकी (दर्पण, लेंस एवं मानव नेत्र)', aliases: ['optics', 'light', 'reflection', 'refraction', 'snell law', 'tir', 'concave mirror', 'convex lens', 'myopia', 'hypermetropia', 'dispersion', 'प्रकाशिकी'], descEn: 'Reflection & spherical mirrors (concave/convex), refraction & Snell law, total internal reflection (optical fibre, mirage), spherical lenses & dioptre power, dispersion, scattering & human eye defects (myopia, hypermetropia, presbyopia, astigmatism).' },
          { id: 'physics_electricity_magnetism', en: 'Electricity, Circuits & Magnetism', hi: 'विद्युत, परिपथ एवं चुंबकत्व', aliases: ['electricity', 'ohm law', 'resistance', 'circuits', 'joule heating', 'magnetism', 'fleming rules', 'transformer', 'ac dc', 'विद्युत'], descEn: 'Electric current, potential difference, Ohm law, series & parallel resistors, electric power & Joule heating, fuse/domestic circuits, magnetic fields, Fleming left/right-hand rules, electromagnetic induction & transformers.' },
          { id: 'physics_heat_sound', en: 'Heat, Thermodynamics, Sound & Waves', hi: 'ऊष्मा, ऊष्मागतिकी, ध्वनि एवं तरंगें', aliases: ['heat', 'thermodynamics', 'temperature scales', 'conduction', 'convection', 'radiation', 'sound', 'waves', 'doppler effect', 'sonar', 'ultrasound', 'ध्वनि'], descEn: 'Temperature scales (Celsius/Fahrenheit/Kelvin), heat transfer (conduction, convection, radiation), latent & specific heat, anomalous expansion of water, longitudinal/transverse waves, pitch/loudness/echo, Doppler effect & SONAR/ultrasound.' },
          { id: 'physics_modern_space', en: 'Modern Physics, Nuclear Energy & Space Technology', hi: 'आधुनिक भौतिकी, परमाणु ऊर्जा एवं अंतरिक्ष प्रौद्योगिकी', aliases: ['radioactivity', 'nuclear fission', 'nuclear fusion', 'semiconductors', 'x rays', 'laser', 'isro', 'pslv', 'gslv', 'परमाणु ऊर्जा'], descEn: 'Radioactivity (alpha/beta/gamma), nuclear fission & fusion, Indian nuclear reactors, semiconductors & diodes, X-rays & lasers, communication satellites & ISRO launch vehicles (PSLV, GSLV, LVM3).' },
          { id: 'chemistry', en: 'Chemistry: Matter, Atomic Structure, Bonding & Periodic Table', hi: 'रसायन विज्ञान: पदार्थ, परमाणु संरचना, बंधन एवं आवर्त सारणी', aliases: ['matter', 'atomic structure', 'isotopes', 'isobars', 'chemical bonding', 'periodic table', 'mendeleev', 'modern periodic table', 'रसायन विज्ञान'], descEn: 'States of matter & phase changes, atomic models (Dalton, Thomson, Rutherford, Bohr), isotopes/isobars/isotones, ionic/covalent/hydrogen bonding & Modern Periodic Table trends (valency, electronegativity, noble gases).' },
          { id: 'chemistry_acids_reactions', en: 'Acids, Bases, Salts, pH Scale & Chemical Reactions', hi: 'अम्ल, क्षार, लवण, pH स्केल एवं रासायनिक अभिक्रियाएँ', aliases: ['acids', 'bases', 'salts', 'ph scale', 'indicators', 'baking soda', 'washing soda', 'bleaching powder', 'plaster of paris', 'redox', 'gas laws', 'अम्ल क्षार'], descEn: 'Natural acids (citric, tartaric, oxalic, formic, lactic), pH scale & indicators, neutralization, common chemical compounds & formulas (baking soda, washing soda, bleaching powder, Plaster of Paris, gypsum), redox reactions & gas laws.' },
          { id: 'chemistry_metals_alloys', en: 'Metals, Non-Metals, Metallurgy, Ores & Alloys', hi: 'धातु, अधातु, धातुकर्म, अयस्क एवं मिश्रधातु', aliases: ['metals', 'non metals', 'reactivity series', 'ores', 'bauxite', 'hematite', 'galena', 'cinnabar', 'alloys', 'brass', 'bronze', 'stainless steel', 'galvanization', 'मिश्रधातु'], descEn: 'Reactivity series, properties of metals & non-metals, key ores (Bauxite, Hematite, Galena, Cinnabar, Pitchblende), important alloys (Brass, Bronze, Solder, Nichrome, Stainless Steel, Duralumin) & corrosion/galvanization.' },
          { id: 'chemistry_organic_everyday', en: 'Organic Chemistry, Polymers, Fuels & Everyday Chemistry', hi: 'कार्बनिक रसायन, बहुलक, ईंधन एवं दैनिक जीवन में रसायन', aliases: ['carbon', 'allotropes', 'hydrocarbons', 'polymers', 'pvc', 'teflon', 'bakelite', 'lpg', 'cng', 'soaps', 'detergents', 'cement', 'glass', 'fertilizers', 'कार्बनिक रसायन'], descEn: 'Allotropes of carbon (diamond, graphite, fullerene), hydrocarbons & functional groups, polymers (PVC, Teflon, Nylon, Bakelite, vulcanized rubber), fuels (LPG/CNG/biogas), soaps/detergents, glass, cement, fertilizers & everyday medicines.' },
          { id: 'scientific_instruments', en: 'Scientific Instruments & Discoveries', hi: 'वैज्ञानिक उपकरण एवं खोजें', aliases: ['barometer', 'anemometer', 'hygrometer', 'seismograph', 'galvanometer', 'lactometer', 'inventions', 'उपकरण'], descEn: 'Barometer, hygrometer, anemometer, seismograph, ammeter, voltmeter, lactometer, fathometer, stethoscope & major scientific discoveries/Nobel winners.' },
          { id: 'units_measurements', en: 'Units and Measurements', hi: 'मात्रक एवं मापन', aliases: ['si units', 'measurements', 'scalar', 'vector', 'dimensions', 'light year', 'parsec', 'मात्रक'], descEn: '7 Fundamental SI units, derived units (Newton, Joule, Watt, Pascal, Tesla, Ohm, Hertz, Decibel, Dioptre), astronomical units (Light Year, Parsec) & scalar vs vector quantities.' },
        ]),
        makeSubSection('ga_science', 'ga', 'biology_life', 'Biology & Life Sciences', 'जीव विज्ञान', ['biology', 'human body', 'diseases', 'vitamins'], 2, [
          { id: 'biology', en: 'Biology: Cell Structure, Tissues & Cell Division', hi: 'जीव विज्ञान: कोशिका संरचना, ऊतक एवं कोशिका विभाजन', aliases: ['cell', 'organelles', 'mitochondria', 'ribosome', 'lysosome', 'chloroplast', 'tissues', 'mitosis', 'meiosis', 'जीव विज्ञान'], descEn: 'Prokaryotic vs Eukaryotic cells, cell organelles (mitochondria, chloroplast, lysosome, ribosome, Golgi, nucleus), plant & animal tissues (meristematic, epithelial, connective, muscular, nervous) & mitosis/meiosis.' },
          { id: 'biology_genetics_biotech', en: 'Genetics, Evolution & Biotechnology', hi: 'आनुवंशिकी, जैव विकास एवं जैव प्रौद्योगिकी', aliases: ['genetics', 'mendel', 'dna', 'rna', 'chromosomes', 'evolution', 'darwin', 'biotechnology', 'crispr', 'gm crops', 'cloning', 'आनुवंशिकी'], descEn: 'Mendel laws of inheritance, chromosomes & DNA/RNA structure, blood group inheritance & sex determination, Darwin/Lamarck theories of evolution, genetic engineering, CRISPR, GM crops & cloning.' },
          { id: 'human_body', en: 'Human Body Systems & Endocrine Glands', hi: 'मानव शरीर तंत्र एवं अंतःस्रावी ग्रंथियाँ', aliases: ['digestive', 'respiratory', 'circulatory', 'excretory', 'nervous system', 'endocrine', 'hormones', 'blood groups', 'bones', 'मानव शरीर'], descEn: 'Digestive, respiratory, circulatory (heart chambers, blood groups, RBC/WBC/platelets), excretory (nephron), nervous (brain parts), skeletal (206 bones) & endocrine glands/hormones.' },
          { id: 'biology_microbes_immunity', en: 'Microorganisms, Immunity, Vaccines & Reproduction', hi: 'सूक्ष्मजीव, प्रतिरक्षा तंत्र, टीके एवं प्रजनन', aliases: ['microorganisms', 'bacteria', 'virus', 'fungi', 'protozoa', 'nitrogen fixation', 'immunity', 'antibodies', 'vaccines', 'reproduction', 'सूक्ष्मजीव'], descEn: 'Bacteria, viruses, fungi, protozoa & algae, nitrogen fixation & fermentation, innate vs adaptive immunity, antibodies & vaccines, and plant/human reproductive systems.' },
          { id: 'diseases_nutrition', en: 'Diseases, Vitamins & Nutrition', hi: 'रोग, विटामिन एवं पोषण', aliases: ['vitamins', 'deficiency diseases', 'viral diseases', 'bacterial diseases', 'genetic disorders', 'minerals', 'रोग', 'पोषण'], descEn: 'Vitamins (A, B-complex, C, D, E, K — chemical names & deficiency diseases), minerals, balanced diet, viral/bacterial/protozoan/fungal/genetic diseases & vaccines.' },
          { id: 'plants_animals', en: 'Plant & Animal Kingdom (Taxonomy)', hi: 'पादप एवं जंतु जगत (वर्गीकरण)', aliases: ['photosynthesis', 'xylem', 'phloem', 'plant hormones', 'five kingdom', 'taxonomy', 'bryophyta', 'pteridophyta', 'arthropoda', 'पादप', 'जंतु'], descEn: 'Five-Kingdom Classification (Whittaker), Plant Kingdom (Thallophyta, Bryophyta, Pteridophyta, Gymnosperms, Angiosperms), Animal Phyla, photosynthesis, xylem/phloem & plant hormones.' },
        ]),
      ],
    },

    // 6. STATIC GK (GA Group 6)
    {
      subjectId: 'ga_static_gk',
      isGeneralAwarenessGroup: true,
      examSubjectKey: 'ga',
      tierApplicability: 'tier1_and_tier2',
      paperApplicability: 'paper1_compulsory',
      titleEn: 'Static GK',
      titleHi: 'स्टैटिक सामान्य ज्ञान',
      descriptionEn: 'Culture, Festivals, Folk Dances & Music, Books, Awards, Sports, Organizations, Defence/Space, Capitals/Currencies, UNESCO, Census 2011 & Current Events.',
      descriptionHi: 'भारतीय संस्कृति, त्योहार, लोक नृत्य एवं संगीत, पुस्तकें, पुरस्कार, खेल, संगठन, रक्षा/अंतरिक्ष, राजधानियाँ/मुद्राएँ, यूनेस्को, जनगणना 2011 एवं समसामयिकी।',
      aliases: ['static gk', 'gk', 'स्टैटिक जीके', 'awards', 'festivals'],
      sortOrder: 6,
      archived: false,
      subSections: [
        makeSubSection('ga_static_gk', 'ga', 'culture_arts', 'Culture, Festivals & Arts', 'संस्कृति, त्योहार एवं कला', ['indian culture', 'festivals', 'dances', 'music'], 1, [
          { id: 'indian_culture', en: 'Indian Culture & Tribes', hi: 'भारतीय संस्कृति एवं जनजातियाँ', aliases: ['culture', 'heritage', 'tribes', 'languages', 'भारतीय संस्कृति'], descEn: 'Indian tribes & states, classical languages of India, traditional textiles/handicrafts, GI tags & cultural heritage.' },
          { id: 'festivals', en: 'Festivals & Fairs', hi: 'प्रमुख त्योहार एवं मेले', aliases: ['festivals', 'hornbill', 'pongal', 'bihu', 'onam', 'losar', 'hemis', 'त्योहार'], descEn: 'State-wise harvest, religious & tribal festivals (Hornbill, Bihu, Pongal, Onam, Losar, Chapchar Kut, Nuakhai, Ambubachi Mela).' },
          { id: 'dances_music', en: 'Folk Dances, Music & Instruments', hi: 'लोक नृत्य, संगीत घराने एवं वाद्ययंत्र', aliases: ['folk dance', 'musical instruments', 'sitar', 'tabla', 'shehnai', 'birju maharaj', 'gharana', 'नृत्य', 'संगीत'], descEn: 'State-wise folk dances, Hindustani & Carnatic music gharanas, musical instruments (Sitar, Sarod, Santoor, Shehnai, Flute, Tabla) & maestros.' },
          { id: 'books_authors', en: 'Books and Authors', hi: 'पुस्तकें एवं लेखक', aliases: ['books', 'authors', 'autobiography', 'historical books', 'पुस्तकें'], descEn: 'Ancient/medieval chronicles, freedom-era books, modern Indian/international authors & famous autobiographies.' },
        ]),
        makeSubSection('ga_static_gk', 'ga', 'awards_sports_days', 'Awards, Sports & Important Days', 'पुरस्कार, खेल एवं महत्वपूर्ण दिवस', ['awards', 'sports', 'important days'], 2, [
          { id: 'awards_honours', en: 'Awards and Honours', hi: 'पुरस्कार एवं सम्मान', aliases: ['bharat ratna', 'padma', 'nobel', 'jnanpith', 'dadasaheb phalke', 'khel ratna', 'booker', 'grammy', 'पुरस्कार'], descEn: 'Bharat Ratna, Padma Awards, Nobel Prize, Jnanpith, Sahitya Akademi, Dadasaheb Phalke, Major Dhyan Chand Khel Ratna, Arjuna, Pulitzer & Booker.' },
          { id: 'sports', en: 'Sports, Terminology & Trophies', hi: 'खेल, शब्दावली एवं ट्रॉफियाँ', aliases: ['sports', 'olympics', 'asian games', 'commonwealth', 'cricket', 'hockey', 'cups', 'trophies', 'dimensions', 'खेल'], descEn: 'Olympics, Asian/Commonwealth Games, sports terminology, court/field dimensions, trophies/cups & player counts.' },
          { id: 'important_days', en: 'Important Days & Themes', hi: 'महत्वपूर्ण राष्ट्रीय एवं अंतर्राष्ट्रीय दिवस', aliases: ['important days', 'dates', 'themes', 'दिवस'], descEn: 'Key National & International observance dates and official themes.' },
        ]),
        makeSubSection('ga_static_gk', 'ga', 'orgs_places_misc', 'Organizations, Defence, Places, Census & Heritage', 'संगठन, रक्षा, प्रमुख स्थल, जनगणना एवं धरोहर', ['organizations', 'unesco', 'census', 'symbols', 'defence'], 3, [
          { id: 'organizations', en: 'National and International Organizations', hi: 'राष्ट्रीय एवं अंतर्राष्ट्रीय संगठन', aliases: ['un', 'who', 'imf', 'world bank', 'brics', 'sco', 'asean', 'isro', 'drdo', 'headquarters', 'संगठन'], descEn: 'UN organs, WHO, UNESCO, IMF, World Bank, WTO, BRICS, SCO, ASEAN, G20, ISRO, DRDO — headquarters, founding years & heads.' },
          { id: 'defence_space_missions', en: 'Indian Defence, Military Exercises & Space Missions', hi: 'भारतीय रक्षा, सैन्य अभ्यास एवं अंतरिक्ष मिशन', aliases: ['military exercises', 'yudh abhyas', 'malabar', 'brahmos', 'igmdp', 'drdo missiles', 'chandrayaan', 'aditya l1', 'gaganyaan', 'सैन्य अभ्यास'], descEn: 'Indian Army/Navy/Air Force commands & ranks, DRDO missiles (IGMDP: Prithvi, Agni, Trishul, Nag, Akash, BrahMos), bilateral/multilateral military exercises (Yudh Abhyas, Malabar, Garuda, Shakti, Dharma Guardian) & ISRO missions (Chandrayaan, Mangalyaan, Aditya-L1, Gaganyaan).' },
          { id: 'important_places', en: 'Important Places, Research Institutes & Monuments', hi: 'प्रमुख स्थान, शोध संस्थान एवं स्मारक', aliases: ['monuments', 'temples', 'dams', 'research institutes', 'places', 'प्रमुख स्थल'], descEn: 'Famous temples, forts, Indian national research institutes & historical landmarks.' },
          { id: 'power_plants_airports_stadiums', en: 'Power Plants, Airports, Stadiums & River-Side Cities', hi: 'विद्युत संयंत्र, हवाई अड्डे, स्टेडियम एवं नदी किनारे शहर', aliases: ['nuclear power plants', 'thermal power plants', 'airports', 'stadiums', 'cities on rivers', 'state symbols', 'विद्युत संयंत्र'], descEn: 'Nuclear & thermal power plants of India, international airports, famous sports stadiums, Indian & world cities on river banks & Indian state symbols.' },
          { id: 'world_capitals_currencies_parliaments', en: 'World Countries, Capitals, Currencies & Parliaments', hi: 'विश्व के देश, राजधानियाँ, मुद्राएँ एवं संसद', aliases: ['capitals', 'currencies', 'world parliaments', 'diet', 'duma', 'knesset', 'majlis', 'news agencies', 'राजधानियाँ'], descEn: 'High-frequency world capitals & currencies across Asia, Europe, Africa & Americas, foreign parliament names (Diet, Duma, Knesset, Majlis, Bundestag, Storting) & global news/intelligence agencies.' },
          { id: 'national_symbols', en: 'National Symbols', hi: 'राष्ट्रीय प्रतीक', aliases: ['national symbols', 'emblem', 'anthem', 'flag', 'राष्ट्रीय प्रतीक'], descEn: 'National Flag, Anthem, Song, Emblem, Calendar (Saka), Animal, Bird, Aquatic Animal & Tree.' },
          { id: 'unesco_sites', en: 'UNESCO World Heritage Sites', hi: 'यूनेस्को विश्व धरोहर स्थल', aliases: ['unesco', 'world heritage', 'intangible heritage', 'यूनेस्को'], descEn: 'Indian Cultural, Natural & Mixed UNESCO World Heritage Sites and Intangible Cultural Heritage list.' },
          { id: 'census_demographics', en: 'Census 2011 & Demographics', hi: 'जनगणना 2011 एवं जनसांख्यिकी', aliases: ['census 2011', 'sex ratio', 'literacy rate', 'population density', 'demographics', 'जनगणना'], descEn: 'High-frequency SSC topic: Census 2011 population growth, density, sex ratio, child sex ratio, literacy rates (state/UT highs & lows), SC/ST shares & urbanization.' },
          { id: 'misc_static_gk', en: 'Miscellaneous Static GK', hi: 'विविध स्टैटिक जीके', aliases: ['first in india', 'superlatives', 'sobriquets', 'abbreviations', 'विविध'], descEn: 'Firsts in India & World, superlatives (largest/tallest/longest), famous sobriquets, important abbreviations & notable inventions.' },
        ]),
        makeSubSection('ga_static_gk', 'ga', 'current_neighbours', 'Current Events & India’s Neighbours', 'समसामयिकी एवं पड़ोसी देश', ['current affairs', 'india neighbours', 'समसामयिकी'], 4, [
          {
            id: 'current_affairs',
            en: 'Current Affairs & Scientific Research',
            hi: 'समसामयिकी एवं वैज्ञानिक अनुसंधान',
            aliases: ['current affairs', 'current events', 'appointments', 'summits', 'isro', 'defence', 'indices', 'समसामयिकी'],
            descEn: 'National & international current events (last 6–12 months), appointments, sports tournaments, awards, summits, indices, defence exercises & ISRO/DRDO scientific missions.',
            legacySlug: 'ga_current_affairs',
          },
          {
            id: 'india_neighbours',
            en: 'India and Its Neighbouring Countries',
            hi: 'भारत और उसके पड़ोसी देश (संस्कृति, भूगोल, नीति)',
            aliases: ['neighbouring countries', 'saarc', 'bimstec', 'borders', 'pakistan', 'china', 'nepal', 'bhutan', 'bangladesh', 'myanmar', 'sri lanka', 'maldives', 'पड़ोसी देश'],
            descEn: 'India’s 7 land & 2 maritime neighbours — borders, capitals, currencies, parliaments, national sports/emblems, rivers, treaties & regional groupings (SAARC, BIMSTEC).',
          },
        ]),
      ],
    },

    // 7. QUANTITATIVE APTITUDE (Complete A-to-Z SSC CGL 2026 Tier-I & Tier-II Paper-I)
    buildLegacySubjectFromChapters(
      'quant',
      'quant',
      'Quantitative Aptitude',
      'गणित (अभिरुचि)',
      ['quant', 'maths', 'mathematics', 'mathematical abilities', 'गणित'],
      7,
      QUANT_HINDI,
      QUANT_DESC_EN,
      [
        {
          id: 'arithmetic',
          en: 'Number System & Arithmetic',
          hi: 'संख्या पद्धति एवं अंकगणित',
          slugs: [
            'quant_number_system',
            'quant_simplification',
            'quant_hcf_lcm',
            'quant_percentage',
            'quant_ratio',
            'quant_ages',
            'quant_partnership',
            'quant_average',
            'quant_mixture_alligation',
            'quant_profit_loss',
            'quant_discount',
            'quant_si_ci',
            'quant_time_work',
            'quant_pipes_cisterns',
            'quant_tsd',
            'quant_boats_trains_races',
          ],
        },
        {
          id: 'advanced_maths',
          en: 'Advanced Maths, Statistics & DI',
          hi: 'उन्नत गणित, सांख्यिकी एवं आँकड़ा निर्वचन',
          slugs: [
            'quant_algebra',
            'quant_quadratic_polynomials',
            'quant_surds_indices',
            'quant_linear_graphs',
            'quant_cartesian_coords',
            'quant_geometry',
            'quant_circles_polygons',
            'quant_mensuration',
            'quant_mensuration_3d',
            'quant_trigonometry',
            'quant_heights_distances',
            'quant_di',
            'quant_stats_prob',
          ],
        },
      ]
    ),

    // 8. GENERAL INTELLIGENCE & REASONING (Complete A-to-Z SSC CGL 2026 Tier-I & Tier-II Paper-I)
    buildLegacySubjectFromChapters(
      'reasoning',
      'reasoning',
      'General Intelligence & Reasoning',
      'तर्कशक्ति परीक्षण',
      ['reasoning', 'gi', 'general intelligence', 'तर्कशक्ति'],
      8,
      REASONING_HINDI,
      REASONING_DESC_EN,
      [
        {
          id: 'verbal_logical',
          en: 'Verbal & Logical Reasoning',
          hi: 'भाषिक एवं तार्किक तर्कशक्ति',
          slugs: [
            'reasoning_analogy',
            'reasoning_classification',
            'reasoning_coding',
            'reasoning_series',
            'reasoning_missing_number',
            'reasoning_syllogism',
            'reasoning_inequalities',
            'reasoning_data_sufficiency',
            'reasoning_blood',
            'reasoning_direction',
            'reasoning_venn',
            'reasoning_order_ranking',
            'reasoning_seating',
            'reasoning_math_ops',
            'reasoning_critical',
            'reasoning_decision_judgment',
            'reasoning_statements_logic',
            'reasoning_calendar_clock',
          ],
        },
        {
          id: 'non_verbal',
          en: 'Non-Verbal & Spatial',
          hi: 'अभाषिक एवं स्थानिक तर्कशक्ति',
          slugs: [
            'reasoning_dice',
            'reasoning_nonverbal',
            'reasoning_figures_counting',
            'reasoning_spatial_indexing',
            'reasoning_roll_address_matching',
          ],
        },
      ]
    ),

    // 9. ENGLISH COMPREHENSION (Complete A-to-Z SSC CGL 2026 Tier-I & Tier-II Paper-I)
    buildLegacySubjectFromChapters(
      'english',
      'english',
      'English Comprehension',
      'अंग्रेजी बोधगम्यता',
      ['english', 'english language', 'अंग्रेजी'],
      9,
      ENGLISH_HINDI,
      ENGLISH_DESC_EN,
      [
        {
          id: 'vocabulary',
          en: 'Vocabulary',
          hi: 'शब्दावली',
          slugs: [
            'english_vocab',
            'english_homonyms',
            'english_root_words_foreign',
            'english_idioms',
            'english_ows',
            'english_spelling',
          ],
        },
        {
          id: 'grammar_comprehension',
          en: 'Grammar & Comprehension',
          hi: 'व्याकरण एवं बोधगम्यता',
          slugs: [
            'english_grammar_basics',
            'english_tenses_sva',
            'english_prepositions_phrasal',
            'english_articles_modifiers',
            'english_verbs_modals_nonfinite',
            'english_error',
            'english_improvement',
            'english_sentence_transformation',
            'english_fib',
            'english_voice',
            'english_narration',
            'english_pqrs',
            'english_passage_shuffling',
            'english_cloze',
            'english_rc',
          ],
        },
      ]
    ),

    // 10. TIER-II PAPER-I SECTION-III: COMPUTER KNOWLEDGE & DEST (QUALIFYING — COMPULSORY)
    {
      subjectId: 'tier2_computer',
      isGeneralAwarenessGroup: false,
      examSubjectKey: 'ga',
      tierApplicability: 'tier2_only',
      paperApplicability: 'paper1_compulsory',
      sectionLabel: 'Tier-II Paper-I · Section-III (Module-I Computer 20 Qs/60M + Module-II DEST 15 Min · Qualifying)',
      isOfficialHeading: true,
      isOptionalPaper: false,
      titleEn: 'Computer Knowledge & DEST (Tier-II Qualifying)',
      titleHi: 'कंप्यूटर ज्ञान एवं DEST (टियर-II अर्हक)',
      descriptionEn: 'Official SSC CGL Tier-II Paper-I Section-III: Module-I Computer Knowledge Test (20 Qs, 60 Marks, +3/-1, 15 min) + Module-II Data Entry Speed Test (DEST, ~2000 key depressions in 15 min, Qualifying — higher cutoffs for CPT posts).',
      descriptionHi: 'आधिकारिक SSC CGL टियर-II पेपर-I खंड-III: मॉड्यूल-I कंप्यूटर ज्ञान (20 प्रश्न, 60 अंक, 15 मिनट) एवं मॉड्यूल-II डेटा एंट्री स्पीड टेस्ट (DEST, 15 मिनट, अर्हक)।',
      aliases: ['computer', 'computer knowledge', 'tier 2 computer', 'cpt', 'dest', 'typing test', 'data entry speed test', 'कंप्यूटर'],
      sortOrder: 10,
      archived: false,
      subSections: [
        makeSubSection('tier2_computer', 'ga', 'basics', 'Computer Basics, Architecture & Number Systems', 'कंप्यूटर मूल बातें, संरचना एवं संख्या प्रणाली', ['cpu', 'memory', 'hardware', 'binary'], 1, [
          { id: 'org_cpu', en: 'Organization of a Computer & CPU', hi: 'कंप्यूटर संरचना एवं सीपीयू', aliases: ['cpu', 'alu', 'control unit', 'registers', 'motherboard', 'generations'], descEn: 'Organization of a computer, CPU (ALU, Control Unit, Registers), instruction cycle, motherboard, system buses & computer generations.' },
          { id: 'input_output_memory', en: 'Input/Output Devices & Memory Hierarchy', hi: 'इनपुट/आउटपुट एवं मेमोरी', aliases: ['ram', 'rom', 'cache', 'sram', 'dram', 'eprom', 'ssd', 'memory', 'io devices'], descEn: 'Input/Output devices, Primary vs Secondary memory, RAM (SRAM/DRAM), ROM (PROM/EPROM/EEPROM), Cache, Virtual Memory & data units (Bit to Yottabyte).' },
          { id: 'number_systems_logic', en: 'Number Systems (Binary/Octal/Hex), ASCII/Unicode & Logic Gates', hi: 'संख्या प्रणाली (बाइनरी/ऑक्टल/हेक्सा), ASCII एवं लॉजिक गेट्स', aliases: ['binary', 'octal', 'hexadecimal', 'ascii', 'unicode', 'utf-8', 'boolean', 'logic gates', '2s complement', 'बाइनरी'], descEn: 'Binary, Octal, Decimal & Hexadecimal conversions, 1s & 2s complement, BCD, ASCII vs Unicode (UTF-8), Boolean algebra & Logic Gates (AND, OR, NOT, NAND, NOR, XOR).' },
          { id: 'ports_backup', en: 'Computer Ports, Backup Devices & Windows Explorer', hi: 'कंप्यूटर पोर्ट्स, बैकअप डिवाइस एवं विंडोज एक्सप्लोरर', aliases: ['ports', 'usb', 'hdmi', 'vga', 'ethernet', 'backup', 'windows explorer'], descEn: 'Computer ports (USB, HDMI, VGA, Serial, Parallel, Ethernet/RJ45), backup devices (HDD, SSD, Optical, Cloud) & Windows Explorer file navigation.' },
          { id: 'keyboard_shortcuts', en: 'Windows & Keyboard Shortcuts', hi: 'विंडोज एवं कीबोर्ड शॉर्टकट', aliases: ['shortcuts', 'ctrl', 'alt', 'function keys', 'windows'], descEn: 'Essential Windows, Browser, MS Word, Excel & PowerPoint keyboard shortcuts and Function keys (F1–F12).' },
        ]),
        makeSubSection('tier2_computer', 'ga', 'software', 'Operating Systems, MS Office & DBMS', 'ऑपरेटिंग सिस्टम, एमएस ऑफिस एवं DBMS', ['ms word', 'excel', 'powerpoint', 'os', 'dbms'], 2, [
          { id: 'windows_os', en: 'Windows Operating System & File Management', hi: 'विंडोज ऑपरेटिंग सिस्टम एवं फ़ाइल प्रबंधन', aliases: ['windows', 'os', 'file system', 'booting', 'bios', 'task manager'], descEn: 'Operating System basics, Windows OS features, booting (cold/warm), BIOS/UEFI, file extensions, Task Manager, Control Panel & system utilities.' },
          { id: 'ms_office', en: 'MS Word & MS PowerPoint', hi: 'एमएस वर्ड एवं एमएस पावरपॉइंट', aliases: ['word', 'powerpoint', 'mail merge', 'header footer', 'slides', 'transitions', 'animations'], descEn: 'MS Word (ribbon tabs, formatting, Mail Merge, headers/footers, macros, track changes, shortcuts) & MS PowerPoint (slide layouts, Slide Master, transitions, animations, slideshow shortcuts).' },
          { id: 'ms_excel_deep_dive', en: 'MS Excel Formulas, Functions, Charts & Shortcuts', hi: 'एमएस एक्सेल सूत्र, फ़ंक्शन, चार्ट एवं शॉर्टकट', aliases: ['excel', 'spreadsheet', 'formulas', 'vlookup', 'hlookup', 'countif', 'pivot table', 'cell referencing', 'excel errors'], descEn: 'Relative/absolute/mixed cell referencing ($A$1), core functions (SUM, AVERAGE, COUNT/COUNTA/COUNTIF, IF, VLOOKUP/HLOOKUP, LEN, LEFT/RIGHT/MID, ROUND, MOD, NOW/TODAY), Pivot Tables, Freeze Panes & error codes (#DIV/0!, #REF!, #VALUE!, #NAME?, #N/A).' },
          { id: 'dbms_sql_programming', en: 'DBMS, MS Access, Programming Languages & Translators', hi: 'DBMS, एमएस एक्सेस, प्रोग्रामिंग भाषाएँ एवं ट्रांसलेटर', aliases: ['dbms', 'rdbms', 'sql', 'ms access', 'primary key', 'foreign key', 'compiler', 'interpreter', 'assembler', 'open source'], descEn: 'RDBMS basics, Primary/Foreign Keys, SQL DDL/DML queries, MS Access objects, System vs Application vs Open-Source Software, Low-level vs High-level languages, Assembler, Compiler, Interpreter & Linker/Loader.' },
        ]),
        makeSubSection('tier2_computer', 'ga', 'networking_security', 'Networking, Internet & Cyber Security', 'नेटवर्किंग, इंटरनेट एवं साइबर सुरक्षा', ['network', 'cyber security', 'email', 'e-banking'], 3, [
          { id: 'internet_email', en: 'Internet, Web Browsing, Searching & E-Mail', hi: 'इंटरनेट, ब्राउज़र, सर्चिंग एवं ई-मेल', aliases: ['http', 'https', 'email', 'smtp', 'pop3', 'imap', 'browser', 'url', 'dns', 'uploading', 'downloading'], descEn: 'Working with Internet & e-mails, web browsing & searching, downloading & uploading, managing an e-mail account (CC, BCC, SMTP, POP3, IMAP), URL, DNS & search engines.' },
          { id: 'ebanking_digital', en: 'e-Banking & Digital Payments', hi: 'ई-बैंकिंग एवं डिजिटल भुगतान', aliases: ['e-banking', 'upi', 'neft', 'rtgs', 'imps', 'aeps', 'otp', 'cvv', 'ifsc'], descEn: 'e-Banking fundamentals, NEFT, RTGS, IMPS, UPI, AEPS, IFSC/MICR, OTP/2FA authentication & safe online banking practices.' },
          { id: 'networking_protocols', en: 'Networking Devices, Topologies & Protocols', hi: 'नेटवर्किंग उपकरण, टोपोलॉजी एवं प्रोटोकॉल', aliases: ['tcp', 'ip', 'ipv4', 'ipv6', 'osi', 'router', 'switch', 'hub', 'modem', 'gateway', 'lan', 'wan', 'topology'], descEn: 'LAN/MAN/WAN/PAN, Network Topologies (Bus, Star, Ring, Mesh), OSI 7-layer model, TCP/IP, IPv4/IPv6, MAC address & devices (Router, Switch, Hub, Bridge, Repeater, Modem, Gateway).' },
          { id: 'cyber_security', en: 'Cyber Security, Malware & Firewalls', hi: 'साइबर सुरक्षा, मैलवेयर एवं फ़ायरवॉल', aliases: ['virus', 'worm', 'trojan', 'ransomware', 'spyware', 'hacking', 'phishing', 'spoofing', 'dos', 'firewall', 'encryption'], descEn: 'Network & information security threats: hacking, virus, worms, Trojan horse, ransomware, spyware, adware, phishing, spoofing, DoS/DDoS, firewalls, VPN, encryption & preventive measures.' },
        ]),
        makeSubSection('tier2_computer', 'ga', 'dest_typing', 'Section-III Module-II: Data Entry Speed Test (DEST & CPT)', 'खंड-III मॉड्यूल-II: डेटा एंट्री स्पीड टेस्ट (DEST एवं CPT)', ['dest', 'data entry speed test', 'typing test', 'cpt'], 4, [
          { id: 'dest_pattern_error_rules', en: 'DEST Official Format, Key Depressions & Error Evaluation Rules', hi: 'DEST आधिकारिक प्रारूप, की-डिप्रेशन एवं त्रुटि मूल्यांकन नियम', aliases: ['dest', '2000 key depressions', 'full mistakes', 'half mistakes', 'error tolerance', '15 minutes typing'], descEn: 'Official Tier-II Session-II Module-II: ~2000 key depressions in 15 minutes (~27 WPM), Full Mistakes vs Half Mistakes evaluation formula, category-wise error limits (UR 20%, OBC/EWS 25%, Others 30%) & stricter Tax Assistant/CPT cutoffs.' },
          { id: 'dest_touch_typing_accuracy', en: 'Touch Typing Mechanics, Home-Row Speed & Punctuation Precision', hi: 'टच टाइपिंग तकनीक, होम-रो गति एवं शुद्धता अभ्यास', aliases: ['touch typing', 'home row', 'typing speed', 'wpm', 'accuracy', 'backspace rules'], descEn: 'Home-row finger positioning (ASDF-JKL;), numeric row & punctuation precision, avoiding line-skipping & substitution penalties, 15-minute endurance pacing & exam-screen formatting.' },
          { id: 'cpt_posts_qualifying_standards', en: 'CPT Qualifying Posts & Higher Computer Cutoff Standards', hi: 'CPT अर्हक पद एवं उच्च कंप्यूटर कटऑफ मानक', aliases: ['cpt', 'cpt posts', 'aso css', 'aso mea', 'gst inspector', 'tax assistant', 'higher qualifying standard'], descEn: 'Complete breakdown of CPT posts requiring higher Computer Knowledge & DEST qualifying thresholds (ASO in CSS/MEA/AFHQ, GST/Central Excise/Preventive/Examiner Inspector, Assistant in Mines/GSI, Postal/Sorting Assistant) vs standard qualifying posts.' },
        ]),
      ],
    },

    // 11. TIER-II PAPER-II (OPTIONAL — JSO / STATISTICAL INVESTIGATOR): STATISTICS (ALL 12 VERBATIM OFFICIAL UNITS)
    {
      subjectId: 'tier2_statistics',
      isGeneralAwarenessGroup: false,
      examSubjectKey: 'quant',
      tierApplicability: 'tier2_only',
      paperApplicability: 'paper2_statistics_optional',
      sectionLabel: 'Tier-II Paper-II (Optional — JSO, 100 Qs, 200 Marks, +2/-0.50, 2 Hours)',
      isOfficialHeading: true,
      isOptionalPaper: true,
      titleEn: 'Statistics (Tier-II Paper-II Optional)',
      titleHi: 'सांख्यिकी (टियर-II पेपर-II वैकल्पिक)',
      descriptionEn: 'Complete official SSC CGL Tier-II Paper-II (Optional exclusively for Junior Statistical Officer — JSO). All 12 verbatim official units. 100 Qs, 200 Marks, 2 Hours. Never mixed into compulsory Paper-I.',
      descriptionHi: 'कनिष्ठ सांख्यिकी अधिकारी (JSO) हेतु संपूर्ण वैकल्पिक पेपर-II पाठ्यक्रम — सभी 12 आधिकारिक इकाइयाँ (100 प्रश्न, 200 अंक, 2 घंटे)।',
      aliases: ['statistics', 'jso', 'paper 2', 'सांख्यिकी'],
      sortOrder: 11,
      archived: false,
      subSections: [
        makeSubSection('tier2_statistics', 'quant', 'descriptive', 'Units 1–4: Descriptive Statistics, Moments & Skewness', 'इकाई 1–4: वर्णनात्मक सांख्यिकी, आघूर्ण एवं विषमता', ['data collection', 'mean', 'median', 'mode', 'dispersion', 'skewness'], 1, [
          { id: 'data_collection', en: 'Unit 1: Collection, Classification & Presentation of Statistical Data', hi: 'इकाई 1: सांख्यिकीय डेटा का संग्रह, वर्गीकरण एवं प्रस्तुतिकरण', aliases: ['primary data', 'secondary data', 'tabulation', 'frequency distribution', 'ogive', 'histogram', 'data collection'], descEn: 'Primary and Secondary data, methods of data collection, tabulation, graphs & charts, frequency distributions (inclusive/exclusive), diagrammatic presentation, cumulative frequency & ogives.' },
          { id: 'central_tendency', en: 'Unit 2: Measures of Central Tendency', hi: 'इकाई 2: केंद्रीय प्रवृत्ति के माप', aliases: ['mean', 'arithmetic mean', 'geometric mean', 'harmonic mean', 'median', 'mode', 'quartiles', 'deciles', 'percentiles'], descEn: 'Arithmetic Mean, Geometric Mean, Harmonic Mean, Median, Mode, Partition Values (Quartiles, Deciles, Percentiles) & empirical relationship.' },
          { id: 'dispersion', en: 'Unit 3: Measures of Dispersion', hi: 'इकाई 3: परिक्षेपण के माप (Dispersion)', aliases: ['range', 'quartile deviation', 'mean deviation', 'standard deviation', 'variance', 'coefficient of variation', 'dispersion'], descEn: 'Common measures of dispersion: Range, Quartile Deviation, Mean Deviation, Standard Deviation, Variance & measures of relative dispersion (Coefficient of Variation).' },
          { id: 'moments_skewness', en: 'Unit 4: Moments, Skewness & Kurtosis', hi: 'इकाई 4: आघूर्ण, विषमता एवं कुर्टोसिस', aliases: ['skewness', 'kurtosis', 'moments', 'central moments', 'raw moments', 'pearson', 'bowley', 'leptokurtic'], descEn: 'Different types of moments (raw, central, about arbitrary origin) & their relationships, Skewness (Karl Pearson, Bowley, Kelly) & Kurtosis (Mesokurtic, Leptokurtic, Platykurtic).' },
        ]),
        makeSubSection('tier2_statistics', 'quant', 'probability_inference', 'Units 5–12: Correlation, Probability, Sampling, Inference, ANOVA, Time Series & Index Numbers', 'इकाई 5–12: सहसंबंध, प्रायिकता, प्रतिचयन, अनुमान, ANOVA, काल श्रेणी एवं सूचकांक', ['probability', 'regression', 'sampling', 'inference', 'anova', 'time series', 'index numbers'], 2, [
          { id: 'correlation_regression', en: 'Unit 5: Correlation & Regression Analysis', hi: 'इकाई 5: सहसंबंध एवं प्रतिगमन विश्लेषण', aliases: ['correlation', 'regression', 'karl pearson', 'spearman rank', 'scatter diagram', 'association of attributes', 'multiple regression', 'partial correlation'], descEn: 'Scatter diagram, Karl Pearson simple correlation coefficient, simple regression lines & equations, Spearman rank correlation, Measures of association of attributes (Yule Q), Multiple regression & Multiple/Partial correlation (3 variables).' },
          { id: 'probability_distributions', en: 'Unit 6: Probability Theory', hi: 'इकाई 6: प्रायिकता सिद्धांत', aliases: ['probability', 'bayes', 'conditional probability', 'compound probability', 'independent events', 'axiomatic probability'], descEn: 'Meaning & different definitions of probability (classical, empirical, axiomatic), addition & multiplication theorems, conditional probability, compound probability, independent events & Bayes theorem.' },
          { id: 'random_variables_distributions', en: 'Unit 7: Random Variables & Probability Distributions', hi: 'इकाई 7: यादृच्छिक चर एवं प्रायिकता बंटन', aliases: ['random variable', 'pmf', 'pdf', 'cdf', 'expectation', 'higher moments', 'binomial', 'poisson', 'normal', 'exponential', 'joint distribution'], descEn: 'Discrete & continuous random variables, probability functions (PMF/PDF/CDF), expectation, variance & higher moments of a random variable, Binomial, Poisson, Normal & Exponential distributions, and Joint distribution of two discrete random variables.' },
          { id: 'sampling_anova', en: 'Unit 8: Sampling Theory', hi: 'इकाई 8: प्रतिचयन सिद्धांत (Sampling Theory)', aliases: ['sampling', 'srs', 'stratified', 'cluster', 'systematic sampling', 'multistage', 'multiphase', 'purposive', 'quota sampling', 'standard error', 'sample size'], descEn: 'Population vs Sample, parameter vs statistic, sampling & non-sampling errors, probability sampling (SRS, Stratified, Multistage, Multiphase, Cluster, Systematic) & non-probability sampling (Purposive, Convenience, Quota), sampling distributions (statement only), Standard Error & sample size decisions.' },
          { id: 'statistical_inference', en: 'Unit 9: Statistical Inference (Estimation & Hypothesis Testing)', hi: 'इकाई 9: सांख्यिकीय अनुमान (आकलन एवं परिकल्पना परीक्षण)', aliases: ['point estimation', 'interval estimation', 'unbiasedness', 'consistency', 'mle', 'least squares', 'hypothesis testing', 'z test', 't test', 'chi square', 'f test', 'confidence intervals'], descEn: 'Point & interval estimation, properties of good estimators (unbiasedness, consistency, efficiency, sufficiency), Methods of estimation (Moments, MLE, Least Squares), hypothesis testing (Null/Alternative, Type I/II errors), small & large sample tests (Z, t, Chi-Square, F) & Confidence Intervals.' },
          { id: 'anova', en: 'Unit 10: Analysis of Variance (ANOVA)', hi: 'इकाई 10: प्रसरण विश्लेषण (ANOVA)', aliases: ['anova', 'analysis of variance', 'one way anova', 'two way anova', 'f ratio', 'sum of squares'], descEn: 'Assumptions & F-ratio table of ANOVA, Analysis of One-Way classified data (between-groups vs within-groups sum of squares) & Analysis of Two-Way classified data (row, column & residual variance).' },
          { id: 'time_series', en: 'Unit 11: Time Series Analysis', hi: 'इकाई 11: काल श्रेणी विश्लेषण (Time Series)', aliases: ['time series', 'secular trend', 'seasonal variation', 'cyclical', 'moving average', 'least squares trend'], descEn: 'Components of time series (Secular Trend, Seasonal, Cyclical & Irregular variations), additive vs multiplicative models, determination of trend component (freehand, semi-average, moving average, least squares) & measurement of seasonal variation by different methods.' },
          { id: 'index_numbers', en: 'Unit 12: Index Numbers', hi: 'इकाई 12: सूचकांक (Index Numbers)', aliases: ['index numbers', 'laspeyres', 'paasche', 'fisher ideal', 'time reversal test', 'factor reversal test', 'base shifting', 'splicing', 'deflating', 'cost of living'], descEn: 'Meaning, problems in construction & uses of index numbers, price/quantity/value indices (Laspeyres, Paasche, Bowley, Marshall-Edgeworth, Fisher Ideal Index), Time & Factor Reversal tests, Base Shifting, Splicing, Deflating & Cost of Living Index.' },
        ]),
      ],
    },

    // 12. TIER-II PAPER-III (OPTIONAL — AAO): GENERAL STUDIES (FINANCE & ECONOMICS — PART A 80M + PART B 120M)
    {
      subjectId: 'tier2_finance_economics',
      isGeneralAwarenessGroup: false,
      examSubjectKey: 'ga',
      tierApplicability: 'tier2_only',
      paperApplicability: 'paper3_finance_optional',
      sectionLabel: 'Tier-II Paper-III (Optional — AAO, 100 Qs, 200 Marks, +2/-0.50, 2 Hours)',
      isOfficialHeading: true,
      isOptionalPaper: true,
      titleEn: 'Finance & Economics (Tier-II Paper-III Optional)',
      titleHi: 'वित्त एवं अर्थशास्त्र (टियर-II पेपर-III वैकल्पिक)',
      descriptionEn: 'Complete official SSC CGL Tier-II Paper-III (Optional exclusively for Assistant Audit Officer — AAO): Part A Finance & Accounts (80 Marks) + Part B Economics & Governance (120 Marks). Never mixed into compulsory Paper-I.',
      descriptionHi: 'सहायक लेखा परीक्षा अधिकारी (AAO) हेतु संपूर्ण वैकल्पिक पेपर-III: भाग A वित्त एवं लेखा (80 अंक) + भाग B अर्थशास्त्र एवं शासन (120 अंक)।',
      aliases: ['finance', 'accounting', 'aao', 'paper 3', 'finance and economics', 'वित्त एवं अर्थशास्त्र'],
      sortOrder: 12,
      archived: false,
      subSections: [
        makeSubSection('tier2_finance_economics', 'ga', 'finance_accounts', 'Part A: Finance & Accounts (80 Marks)', 'भाग A: वित्त एवं लेखा (80 अंक)', ['accounting', 'ledger', 'brs', 'balance sheet', 'npo', 'auditing'], 1, [
          { id: 'accounting_principles', en: 'Fundamental Principles, Basic Concepts & GAAP', hi: 'लेखांकन के मूलभूत सिद्धांत, अवधारणाएँ एवं GAAP', aliases: ['gaap', 'double entry', 'single entry', 'journal', 'ledger', 'golden rules', 'accounting conventions'], descEn: 'Nature & scope of Financial Accounting, limitations, basic concepts & conventions, GAAP, Single & Double Entry system, Books of Original Entry (Journal, Cash Book, Subsidiary Books) & Ledger posting.' },
          { id: 'brs_rectification', en: 'Bank Reconciliation Statement (BRS) & Rectification of Errors', hi: 'बैंक समाधान विवरण (BRS) एवं अशुद्धियों का सुधार', aliases: ['brs', 'bank reconciliation', 'rectification of errors', 'suspense account', 'errors of principle', 'compensating errors'], descEn: 'Causes of Cash Book vs Pass Book differences, preparing BRS (including overdraft), types of accounting errors (omission, commission, principle, compensating) & Suspense Account rectification.' },
          { id: 'financial_statements', en: 'Trial Balance, Manufacturing/Trading/P&L & Balance Sheet', hi: 'तलपट, विनिर्माण/व्यापार/लाभ-हानि खाता एवं तुलन-पत्र', aliases: ['trial balance', 'manufacturing account', 'trading account', 'profit and loss', 'balance sheet', 'adjustments'], descEn: 'Trial Balance preparation, Final Accounts (Manufacturing, Trading, Profit & Loss Account and Balance Sheet) with closing adjustments (outstanding, prepaid, accrued, bad debts).' },
          { id: 'profit_loss_appropriation_partners', en: 'Profit & Loss Appropriation Account, Provisions & Reserves', hi: 'लाभ-हानि विनियोजन खाता, प्रावधान एवं संचय', aliases: ['profit and loss appropriation', 'provisions', 'reserves', 'bad debts provision', 'capital drawings', 'विनियोजन खाता'], descEn: 'Profit & Loss Appropriation Account, distinction between Provisions & Reserves (general, specific, capital, secret), provision for doubtful debts & basic partner capital/interest adjustments.' },
          { id: 'depreciation_inventory_npo', en: 'Capital vs Revenue, Depreciation Accounting & Valuation of Inventories', hi: 'पूँजीगत/राजस्व व्यय, मूल्यह्रास एवं स्टॉक मूल्यांकन', aliases: ['capital expenditure', 'revenue expenditure', 'depreciation', 'slm', 'wdv', 'inventory valuation', 'fifo', 'lifo', 'weighted average inventory'], descEn: 'Distinction between Capital & Revenue receipts/expenditure, deferred revenue expenditure, Depreciation accounting (SLM, WDV, change of method) & Valuation of Inventories (FIFO, LIFO, Weighted Average, lower of cost or NRV).' },
          { id: 'npo_accounts', en: 'Accounting for Non-Profit Organizations (NPO)', hi: 'गैर-लाभकारी संगठनों का लेखांकन (NPO)', aliases: ['npo', 'non profit organization', 'receipts and payments', 'income and expenditure', 'subscription account', 'legacy', 'गैर-लाभकारी संगठन'], descEn: 'Receipts & Payments Account, Income & Expenditure Account, Subscription & consumable adjustments, Legacy/Entrance Fees/Endowment Fund & Opening/Closing Balance Sheet of NPOs.' },
          { id: 'bills_exchange_self_balancing', en: 'Bills of Exchange & Self-Balancing Ledgers', hi: 'विनिमय विपत्र एवं स्व-संतुलन खाता-बही', aliases: ['bills of exchange', 'promissory note', 'days of grace', 'dishonour', 'noting charges', 'self balancing ledger', 'sectional balancing', 'विनिमय विपत्र'], descEn: 'Drawer/Drawee/Payee, maturity date & days of grace, discounting, endorsement, dishonour & noting charges, renewal/retirement & accommodation bills; Self-Balancing & Sectional Balancing Ledgers.' },
          { id: 'auditing_fundamentals', en: 'Auditing Fundamentals & Government Audit Overview', hi: 'लेखा परीक्षा के मूल सिद्धांत एवं सरकारी ऑडिट', aliases: ['auditing', 'internal audit', 'statutory audit', 'vouching', 'verification', 'auditor report', 'government audit', 'लेखा परीक्षा'], descEn: 'Meaning & objectives of auditing, Internal vs Statutory vs Government/CAG audit, audit planning, vouching, verification & valuation of assets/liabilities & types of Auditor Report.' },
        ]),
        makeSubSection('tier2_finance_economics', 'ga', 'economics_governance', 'Part B: Economics & Governance (120 Marks)', 'भाग B: अर्थशास्त्र एवं शासन (120 अंक)', ['cag', 'finance commission', 'microeconomics', 'markets', 'lpg', 'frbm', 'it governance'], 2, [
          { id: 'cag_finance_commission', en: 'Comptroller & Auditor General (CAG) and Finance Commission', hi: 'नियंत्रक एवं महालेखा परीक्षक (CAG) तथा वित्त आयोग', aliases: ['cag', 'finance commission', 'article 148', 'article 149', 'article 280', 'constitutional role'], descEn: 'CAG constitutional provisions (Articles 148–151), duties, powers & audit role; Finance Commission (Article 280) composition, role & tax devolution recommendations.' },
          { id: 'micro_macro_reforms', en: 'Basic Economics, Consumer Equilibrium & Demand/Supply Elasticity', hi: 'मूल अर्थशास्त्र, उपभोक्ता संतुलन एवं माँग-पूर्ति की लोच', aliases: ['demand', 'supply', 'elasticity', 'consumer equilibrium', 'utility', 'indifference curve', 'ppc', 'central problems'], descEn: 'Nature & scope of economics, central problems & PPC, Theory of Consumer Behaviour (Cardinal Utility, Law of Diminishing Marginal Utility, Ordinal Indifference Curve & Budget Line), Law of Demand/Supply & Price/Income/Cross Elasticity.' },
          { id: 'production_cost_markets', en: 'Theory of Production, Cost & Forms of Market', hi: 'उत्पादन एवं लागत सिद्धांत तथा बाज़ार के रूप', aliases: ['production function', 'law of variable proportions', 'returns to scale', 'isoquant', 'cost curves', 'perfect competition', 'monopoly', 'monopolistic', 'oligopoly'], descEn: 'Laws of Production (Law of Variable Proportions, Returns to Scale, Isoquants), short-run & long-run Cost Curves (TFC, TVC, AC, MC), Forms of Market (Perfect Competition, Monopoly, Monopolistic Competition, Oligopoly) & price determination.' },
          { id: 'indian_economy_reforms', en: 'Indian Economy, Five-Year Plans, Poverty, Infrastructure & LPG Reforms', hi: 'भारतीय अर्थव्यवस्था, पंचवर्षीय योजनाएँ, गरीबी, बुनियादी ढाँचा एवं 1991 सुधार', aliases: ['indian economy', 'five year plans', 'public sector', 'private sector', 'population', 'poverty', 'unemployment', 'infrastructure', 'lpg reforms', 'liberalization', 'privatization', 'globalization', 'disinvestment'], descEn: 'Nature of Indian Economy, Five-Year Plans, role of Public vs Private sectors, National Income, Population/Poverty/Unemployment, Infrastructure (Energy, Transport, Communication) & Economic Reforms since 1991 (Liberalization, Privatization, Globalization, Disinvestment).' },
          { id: 'money_banking_frbm', en: 'Money & Banking, RBI, Fiscal Policy, Union Budget & FRBM', hi: 'मुद्रा एवं बैंकिंग, RBI, राजकोषीय नीति, बजट एवं FRBM अधिनियम', aliases: ['rbi', 'commercial banks', 'monetary policy', 'fiscal policy', 'frbm', 'fiscal responsibility', 'union budget', 'fiscal deficit'], descEn: 'Monetary/Fiscal policy, role & functions of RBI and Commercial Banks, Union Budget & fiscal/revenue/primary deficits & Fiscal Responsibility and Budget Management (FRBM) Act.' },
          { id: 'public_finance_forex_trade', en: 'Public Finance (Revenue, Expenditure, Debt) & Foreign Exchange Markets', hi: 'लोक वित्त (राजस्व, व्यय, ऋण) एवं विदेशी मुद्रा बाज़ार', aliases: ['public finance', 'public revenue', 'public expenditure', 'public debt', 'foreign exchange', 'exchange rate', 'balance of payments', 'bop', 'लोक वित्त'], descEn: 'Public Revenue (tax & non-tax), Public Expenditure (capital vs revenue, Wagner law), Public Debt & deficit financing, Balance of Payments equilibrium & Foreign Exchange rate systems (fixed, floating, managed float, appreciation/devaluation).' },
          { id: 'it_in_governance', en: 'Role of Information Technology in Governance', hi: 'शासन में सूचना प्रौद्योगिकी (IT) की भूमिका', aliases: ['it in governance', 'e-governance', 'digital india', 'g2c', 'g2b', 'g2g', 'pfms', 'dbt', 'gem', 'aadhaar'], descEn: 'Role of IT in transparent public governance, e-Governance models (G2C, G2B, G2G, G2E), Digital India, DBT, PFMS, GeM, DigiLocker, UMANG & IT-enabled auditing.' },
        ]),
      ],
    },
  ];

  return {
    schemaVersion: 2,
    provenance: {
      source: 'Official SSC CGL 2026 Notification Syllabus (ssc.gov.in · Notice_of_adv_cgl_2026.pdf)',
      version: '3.0.0-ssc-cgl-2026-exhaustive-a2z',
      reviewStatus: 'seed_unverified_editorial',
      disclaimer:
        'Exhaustively synced A-to-Z with official SSC CGL 2026 Notification (21-05-2026, ssc.gov.in) covering Tier-I (4x15m sectional), Tier-II Paper-I (Math + GI + Eng + GA + Computer + DEST/CPT), Optional Paper-II (Statistics — all 12 verbatim units) & Optional Paper-III (Finance & Economics — complete Part A & Part B). Editable in Admin Manage Syllabus.',
      updatedAtMs: Date.now(),
    },
    subjects,
  };
}

export const DEFAULT_SYLLABUS_CATALOG: SyllabusCatalog = createDefaultSyllabusCatalog();

export interface FlattenedMicroTopic extends SyllabusMicroTopic {
  subjectTitleEn: string;
  subjectTitleHi: string;
  subSectionTitleEn: string;
  subSectionTitleHi: string;
  isGeneralAwarenessGroup: boolean;
}

export function flattenSyllabusCatalog(
  catalog: SyllabusCatalog,
  options?: { includeArchived?: boolean }
): FlattenedMicroTopic[] {
  const includeArchived = Boolean(options?.includeArchived);
  const seen = new Set<string>();
  const rows: FlattenedMicroTopic[] = [];

  for (const subj of [...catalog.subjects].sort((a, b) => a.sortOrder - b.sortOrder)) {
    if (!includeArchived && subj.archived) continue;
    for (const sub of [...subj.subSections].sort((a, b) => a.sortOrder - b.sortOrder)) {
      if (!includeArchived && sub.archived) continue;
      for (const topic of [...sub.microTopics].sort((a, b) => a.sortOrder - b.sortOrder)) {
        if (!includeArchived && topic.archived) continue;
        if (seen.has(topic.microTopicId)) continue;
        seen.add(topic.microTopicId);
        rows.push({
          ...topic,
          subjectTitleEn: subj.titleEn,
          subjectTitleHi: subj.titleHi,
          subSectionTitleEn: sub.titleEn,
          subSectionTitleHi: sub.titleHi,
          isGeneralAwarenessGroup: subj.isGeneralAwarenessGroup,
        });
      }
    }
  }
  return rows;
}

export function findMicroTopicById(
  catalog: SyllabusCatalog,
  microTopicId: string
): FlattenedMicroTopic | null {
  return (
    flattenSyllabusCatalog(catalog, { includeArchived: true }).find(
      (t) => t.microTopicId === microTopicId
    ) ?? null
  );
}

/**
 * Non-destructively merges newly introduced official syllabus defaults into an
 * already-saved catalog while preserving existing admin titles, custom topics,
 * and archived flags. Also enriches missing descriptions and aliases on default
 * micro-topics when upgrading from older catalog versions.
 */
export function mergeMissingSyllabusDefaults(
  saved: SyllabusCatalog,
  defaults: SyllabusCatalog = DEFAULT_SYLLABUS_CATALOG
): SyllabusCatalog {
  const existingTopicIds = new Set(
    flattenSyllabusCatalog(saved, { includeArchived: true }).map((t) => t.microTopicId)
  );
  const subjects = saved.subjects.map((subj) => ({
    ...subj,
    subSections: subj.subSections.map((sub) => ({
      ...sub,
      microTopics: sub.microTopics.map((t) => ({ ...t, aliases: [...t.aliases] })),
    })),
  }));

  let changed = false;
  for (const defSubj of defaults.subjects) {
    let targetSubj = subjects.find((s) => s.subjectId === defSubj.subjectId);
    if (!targetSubj) {
      targetSubj = {
        ...defSubj,
        subSections: defSubj.subSections.map((sub) => ({
          ...sub,
          microTopics: sub.microTopics.map((t) => ({ ...t, aliases: [...t.aliases] })),
        })),
      };
      subjects.push(targetSubj);
      changed = true;
      continue;
    } else if (
      defSubj.subjectId === 'tier2_computer' &&
      targetSubj.titleEn === 'Computer Knowledge (Tier-II Qualifying)'
    ) {
      targetSubj.titleEn = defSubj.titleEn;
      targetSubj.titleHi = defSubj.titleHi;
      targetSubj.sectionLabel = defSubj.sectionLabel;
      changed = true;
    }

    for (const defSub of defSubj.subSections) {
      let targetSub = targetSubj.subSections.find((s) => s.subSectionId === defSub.subSectionId);
      if (!targetSub) {
        const missingTopics = defSub.microTopics.filter(
          (t) => !existingTopicIds.has(t.microTopicId)
        );
        if (missingTopics.length > 0) {
          targetSubj.subSections.push({
            ...defSub,
            microTopics: missingTopics.map((t) => ({ ...t, aliases: [...t.aliases] })),
          });
          for (const t of missingTopics) existingTopicIds.add(t.microTopicId);
          changed = true;
        }
        continue;
      }

      for (const defTopic of defSub.microTopics) {
        if (!existingTopicIds.has(defTopic.microTopicId)) {
          targetSub.microTopics.push({ ...defTopic, aliases: [...defTopic.aliases] });
          existingTopicIds.add(defTopic.microTopicId);
          changed = true;
        } else {
          // Non-destructively enrich missing descriptions/aliases without touching custom titles or archived flags
          const existing = targetSub.microTopics.find((t) => t.microTopicId === defTopic.microTopicId);
          if (existing) {
            if (
              defTopic.descriptionEn &&
              (!existing.descriptionEn ||
                existing.descriptionEn.endsWith('practice and concept mastery.'))
            ) {
              existing.descriptionEn = defTopic.descriptionEn;
              changed = true;
            }
            if (defTopic.descriptionHi && !existing.descriptionHi) {
              existing.descriptionHi = defTopic.descriptionHi;
              changed = true;
            }
            const aliasSet = new Set(existing.aliases.map((a) => a.toLowerCase()));
            for (const al of defTopic.aliases) {
              if (!aliasSet.has(al.toLowerCase())) {
                existing.aliases.push(al);
                aliasSet.add(al.toLowerCase());
                changed = true;
              }
            }
          }
        }
      }
    }
  }

  if (!changed && saved.provenance.version === defaults.provenance.version) return saved;
  return {
    ...saved,
    provenance: {
      ...saved.provenance,
      version: defaults.provenance.version,
      disclaimer: defaults.provenance.disclaimer,
    },
    subjects,
  };
}

/**
 * Authoritative SSC CGL 2026 Exam Pattern, Sectional Timers, Marking, Qualifying
 * Rules & Strict AI Discipline Boundaries shared across all AI features.
 */
export function buildSscExamRulesBrief(): string {
  return [
    'OFFICIAL SSC CGL 2026 SYLLABUS & MASTER EXAM ARCHITECTURE (ssc.gov.in · Notice 21-05-2026):',
    '1. TIER-I (CBT — Qualifying in nature, marks NOT added to final merit):',
    '   - 100 Questions | 200 Marks | +2 Correct / -0.50 Wrong | 60 Minutes TOTAL with STRICT 4×15-Minute Sectional Auto-Lock.',
    '   - 4 Sections (25 Qs / 50 Marks / 15 Min each): General Intelligence & Reasoning, General Awareness, Quantitative Aptitude (10th standard), English Comprehension.',
    '   - No section switching once a 15-minute sectional timer locks.',
    '2. TIER-II PAPER-I (Compulsory for ALL posts — Final Merit decides post allocation):',
    '   - Session-I (2 Hours 15 Minutes):',
    '     * Section-I (1 Hour | 60 Qs | 180 Marks | +3 Correct / -1 Wrong):',
    '       - Module-I Mathematical Abilities: 30 Qs / 30 Min (10th-level Arithmetic + Algebra + Surds/Linear Graphs + Geometry + Mensuration + Trigonometry + DI + Statistics & Probability: Mean, Median, Mode, Standard Deviation, Variance, Simple Probability).',
    '       - Module-II Reasoning & General Intelligence: 30 Qs / 30 Min (Verbal, Non-Verbal, Critical Thinking, Drawing Inferences, Emotional & Social Intelligence, Indexing, Spatial Orientation).',
    '     * Section-II (1 Hour | 70 Qs | 210 Marks | +3 Correct / -1 Wrong):',
    '       - Module-I English Language & Comprehension: 45 Qs / 40 Min (Grammar, Error Spotting, Improvement, Voice, Narration, PQRS & Passage Shuffling, Cloze Test, Synonyms/Antonyms, Homonyms, Idioms, OWS, Spellings + 3 or more RC passages: 1 simple story + 2 editorial/current-affairs/report passages).',
    '       - Module-II General Awareness: 25 Qs / 20 Min (History, Polity, Geography & Environment, Indian Economy, 10th-level Science, Static GK, Census 2011, Current Affairs & India’s Neighbours).',
    '     * Section-III (15 Minutes | 20 Qs | 60 Marks | +3 Correct / -1 Wrong — QUALIFYING ONLY, marks NOT in 390 merit total):',
    '       - Module-I Computer Knowledge Test (CPU/Memory/Ports/Backup/Windows Explorer, Keyboard Shortcuts, Windows OS, MS Word/Excel/PowerPoint, Internet/Email, e-Banking, Networking/OSI/TCP-IP, Cyber Security/Malware/Firewalls). Mandatory to qualify; HIGHER cutoff for CPT posts (ASO CSS/MEA/AFHQ, GST/Preventive/Examiner Inspector, etc.).',
    '   - Session-II (15 Minutes — QUALIFYING ONLY):',
    '     * Module-II Data Entry Speed Test (DEST): ~2000 key depressions in 15 minutes (~27 WPM). Max error tolerance: UR 20%, OBC/EWS 25%, Others 30% (stricter cutoffs for CPT & Tax Assistant posts).',
    '   - Total Final Merit Base (Paper-I): 390 Marks (Section-I 180 + Section-II 210). Qualifying minimum per section: UR 30%, OBC/EWS 25%, Others 20%.',
    '3. TIER-II OPTIONAL PAPERS (NEVER mix into Tier-I or Tier-II Paper-I compulsory mocks/drills):',
    '   - Paper-II Statistics (ONLY for JSO / Statistical Investigator): 100 Qs | 200 Marks | +2 / -0.50 | 2 Hours — ALL 12 official verbatim units: (1) Collection, Classification & Presentation of Statistical Data, (2) Measures of Central Tendency, (3) Measures of Dispersion, (4) Moments, Skewness & Kurtosis, (5) Correlation & Regression, (6) Probability Theory, (7) Random Variables & Probability Distributions (Binomial, Poisson, Normal, Exponential), (8) Sampling Theory, (9) Statistical Inference (Point & Interval Estimation, Hypothesis Testing: Z, t, Chi-Square, F), (10) Analysis of Variance (ANOVA — One-Way & Two-Way), (11) Time Series Analysis, (12) Index Numbers.',
    '   - Paper-III General Studies — Finance & Economics (ONLY for AAO): 100 Qs | 200 Marks | +2 / -0.50 | 2 Hours — Part A Finance & Accounts (80 Marks: GAAP, Journal/Ledger, BRS, Rectification, Trial Balance, Final Accounts, P&L Appropriation & Partnership, Capital/Revenue, Depreciation, Inventory, NPO Accounts, Bills of Exchange & Self-Balancing Ledgers, Auditing Fundamentals) + Part B Economics & Governance (120 Marks: CAG, Finance Commission, Micro/Consumer Equilibrium/Indifference Curve, Demand/Supply Elasticity, Production/Cost/Markets, Indian Economy & 1991 LPG Reforms, Money/Banking/RBI/Budget/FRBM, Public Finance/Forex/BoP, Role of IT in Governance).',
    '4. STRICT AI GROUNDING & ANTI-DRIFT RULES:',
    '   - Stay 100% inside SSC CGL 2026 boundaries: Quant is strictly 10th-level (NO JEE calculus, matrices, determinants, vectors, or complex numbers). Statistics (SD/Variance) & Simple Probability belong to Tier-II Paper-I Math (and advanced inference belongs ONLY to Paper-II JSO).',
    '   - NEVER put Tier-II Computer Knowledge questions into Tier-I General Awareness.',
    '   - NEVER mix Optional Paper-II (JSO) or Paper-III (AAO) into compulsory Tier-I or Tier-II Paper-I drills unless the user explicitly asks for JSO/AAO.',
    '   - For factual GA/History/Polity/Current Affairs: NEVER hallucinate obscure dates, article numbers, or recent statistics — state uncertainty honestly if unsure.',
  ].join('\n');
}

/**
 * Builds an authoritative, token-efficient official SSC CGL 2026 syllabus context
 * string from the active catalog so every AI workflow (Tutor, Question Generator,
 * Daily Pack, Formula Pocket Sheet, Quick Revision, Explanations, Post-Mortem,
 * PDF Ingestor) understands every tiny SSC CGL 2026 detail and micro-topic boundary.
 */
export function buildSscSyllabusPromptContext(
  params: {
    subject?: SubjectKey | 'all';
    topic?: string;
    microTopicId?: string;
    subTopicTitle?: string;
    tier?: 'tier1' | 'tier2' | 'both';
    includeOptionalTier2Papers?: boolean;
    detailed?: boolean;
  } = {},
  catalog: SyllabusCatalog = DEFAULT_SYLLABUS_CATALOG
): string {
  const flat = flattenSyllabusCatalog(catalog);
  const targetMicro = params.microTopicId
    ? flat.find((t) => t.microTopicId === params.microTopicId)
    : undefined;

  const lines: string[] = [buildSscExamRulesBrief()];

  if (targetMicro) {
    const parentSubj = catalog.subjects.find((s) => s.subjectId === targetMicro.subjectId);
    const tierNote =
      parentSubj?.sectionLabel ||
      (parentSubj?.tierApplicability === 'tier2_only'
        ? 'Tier-II Specific Module'
        : 'Tier-I & Tier-II Paper-I Compulsory');
    const cleanSubTopic = (params.subTopicTitle || '').trim();
    lines.push(
      '',
      `STRICT MICRO-TOPIC FOCUS: "${targetMicro.titleEn}" (${targetMicro.titleHi})`,
      `Hierarchy: ${targetMicro.subjectTitleEn} -> ${targetMicro.subSectionTitleEn} [${tierNote}]`,
      ...(cleanSubTopic
        ? [
            `EXACT SUBTOPIC DRILL-DOWN: "${cleanSubTopic}" (strictly inside parent chapter "${targetMicro.titleEn}")`,
          ]
        : []),
      ...(targetMicro.descriptionEn ? [`Official Sub-Topics & Exact Scope: ${targetMicro.descriptionEn}`] : []),
      ...(targetMicro.descriptionHi ? [`Hindi Scope: ${targetMicro.descriptionHi}`] : []),
      `Recognized Keywords/Aliases: ${targetMicro.aliases.slice(0, 12).join(', ')}.`,
      cleanSubTopic
        ? `BOUNDARY RULE: Focus 100% on the exact subtopic "${cleanSubTopic}" within "${targetMicro.titleEn}". Do NOT mix in other subtopics, sibling chapters, or out-of-syllabus topics.`
        : 'BOUNDARY RULE: Stay strictly inside this exact micro-topic and its official sub-topics above. Do NOT drift into sibling chapters or out-of-syllabus topics.'
    );
    return lines.join('\n');
  }

  const cleanTopicLower = (params.topic || '').trim().toLowerCase();
  const asksOptionalPaper =
    params.includeOptionalTier2Papers ||
    /\b(jso|aao|paper\s*2|paper\s*3|paper-ii|paper-iii|accounting|ledger|brs|frbm|anova|kurtosis|skewness|index number|time series|cag|npo|bills of exchange|self balancing|auditing|random variable|poisson|binomial|sampling theory)\b/i.test(
      cleanTopicLower
    );

  const relevantSubjects = catalog.subjects.filter((s) => {
    if (s.archived) return false;
    if (!asksOptionalPaper && s.isOptionalPaper) return false;
    if (s.subjectId === 'tier2_computer' && params.subject !== undefined && params.subject !== 'all') {
      if (!/computer|cpu|ram|rom|ms |excel|word|network|cyber|port|shortcut|ebanking|e-banking|windows|dest|typing|cpt|key depression|binary|hexadecimal|ascii|logic gate|dbms|sql|vlookup|compiler|interpreter/.test(cleanTopicLower)) {
        return false;
      }
    }
    if (!params.subject || params.subject === 'all') return true;
    return s.examSubjectKey === params.subject;
  });

  lines.push('', 'ACTIVE OFFICIAL SSC CGL 2026 SYLLABUS TAXONOMY:');
  for (const subj of relevantSubjects) {
    const activeSubs = subj.subSections.filter((sub) => !sub.archived);
    if (params.detailed) {
      lines.push(`* ${subj.titleEn}${subj.sectionLabel ? ` [${subj.sectionLabel}]` : ''}:`);
      for (const sub of activeSubs) {
        const topics = sub.microTopics.filter((t) => !t.archived);
        if (topics.length > 0) {
          lines.push(`  - ${sub.titleEn}: ${topics.map((t) => t.titleEn).join(', ')}`);
        }
      }
    } else {
      const topicNames = activeSubs.flatMap((sub) =>
        sub.microTopics.filter((t) => !t.archived).map((t) => t.titleEn)
      );
      if (topicNames.length > 0) {
        lines.push(`- ${subj.titleEn}: ${topicNames.join(', ')}`);
      }
    }
  }

  if (params.topic && params.topic.trim()) {
    const matchedTopic = flat.find(
      (t) =>
        t.titleEn.toLowerCase() === cleanTopicLower ||
        t.aliases.some((a) => a.toLowerCase() === cleanTopicLower)
    );
    if (matchedTopic?.descriptionEn) {
      lines.push(
        `TARGET TOPIC EXACT SCOPE ("${matchedTopic.titleEn}"): ${matchedTopic.descriptionEn}`
      );
    }
    lines.push(
      `TARGET TOPIC: "${params.topic.trim()}". Frame authentic SSC CGL TCS iON style content strictly aligned to the official 2026 syllabus with zero syllabus drift.`
    );
  }
  return lines.join('\n');
}

export function searchSyllabusCatalog(
  catalog: SyllabusCatalog,
  query: string,
  options?: { includeArchived?: boolean }
): SyllabusSubject[] {
  const q = query.trim().toLowerCase();
  const includeArchived = Boolean(options?.includeArchived);

  const result: SyllabusSubject[] = [];
  for (const subj of [...catalog.subjects].sort((a, b) => a.sortOrder - b.sortOrder)) {
    if (!includeArchived && subj.archived) continue;
    const subjMatch =
      !q ||
      subj.titleEn.toLowerCase().includes(q) ||
      subj.titleHi.toLowerCase().includes(q) ||
      subj.aliases.some((a) => a.toLowerCase().includes(q));

    const matchedSubSections: SyllabusSubSection[] = [];
    for (const sub of [...subj.subSections].sort((a, b) => a.sortOrder - b.sortOrder)) {
      if (!includeArchived && sub.archived) continue;
      const subMatch =
        subjMatch ||
        sub.titleEn.toLowerCase().includes(q) ||
        sub.titleHi.toLowerCase().includes(q) ||
        sub.aliases.some((a) => a.toLowerCase().includes(q));

      const matchedTopics = [...sub.microTopics]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .filter((t) => {
          if (!includeArchived && t.archived) return false;
          if (subMatch) return true;
          return (
            t.titleEn.toLowerCase().includes(q) ||
            t.titleHi.toLowerCase().includes(q) ||
            (t.descriptionEn || '').toLowerCase().includes(q) ||
            (t.descriptionHi || '').toLowerCase().includes(q) ||
            t.aliases.some((a) => a.toLowerCase().includes(q))
          );
        });

      if (matchedTopics.length > 0) {
        matchedSubSections.push({
          ...sub,
          microTopics: matchedTopics,
        });
      }
    }

    if (matchedSubSections.length > 0) {
      result.push({
        ...subj,
        subSections: matchedSubSections,
      });
    }
  }
  return result;
}

export function sanitizeStableSlug(raw: string): string {
  return (
    raw
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 48) || `item_${Date.now().toString(36)}`
  );
}

export interface SemanticTopicMatch {
  topic: FlattenedMicroTopic;
  score: number;
  matchReason: string;
}

export interface SemanticTopicResolution {
  rawQuery: string;
  normalizedQuery: string;
  exactMatch: SemanticTopicMatch | null;
  suggestions: SemanticTopicMatch[];
  inferredSubjectKey: SubjectKey;
  inferredSubjectTitle: string;
  sscRelevanceSummary: string;
}

const SEMANTIC_SYNONYM_GROUPS: Array<{
  keywords: string[];
  topicIds: string[];
  subjectKey: SubjectKey;
  subjectTitle: string;
}> = [
  {
    keywords: ['percentage', 'percent', 'pratishat', 'ratio', 'proportion', 'ages', 'partnership', 'profit', 'loss', 'discount', 'marked price', 'si', 'ci', 'interest', 'time work', 'pipe', 'cistern', 'tsd', 'train', 'boat', 'stream', 'race', 'average', 'mixture', 'alligation', 'simplification', 'approximation', 'algebra', 'quadratic', 'polynomial', 'surds', 'indices', 'linear graph', 'coordinate', 'cartesian', 'trigo', 'trigonometry', 'height distance', 'geometry', 'circle', 'chord', 'tangent', 'polygon', 'triangle', 'mensuration', 'prism', 'pyramid', 'frustum', 'area', 'volume', 'number system', 'hcf', 'lcm', 'remainder', 'divisibility', 'di', 'data interpretation', 'pie chart', 'bar graph', 'histogram', 'mean', 'median', 'mode', 'standard deviation', 'probability'],
    topicIds: ['quant__arithmetic__number_system', 'quant__arithmetic__simplification', 'quant__arithmetic__hcf_lcm', 'quant__arithmetic__percentage', 'quant__arithmetic__ratio', 'quant__arithmetic__ages', 'quant__arithmetic__partnership', 'quant__arithmetic__average', 'quant__arithmetic__mixture_alligation', 'quant__arithmetic__profit_loss', 'quant__arithmetic__discount', 'quant__arithmetic__si_ci', 'quant__arithmetic__time_work', 'quant__arithmetic__pipes_cisterns', 'quant__arithmetic__tsd', 'quant__arithmetic__boats_trains_races', 'quant__advanced_maths__algebra', 'quant__advanced_maths__quadratic_polynomials', 'quant__advanced_maths__surds_indices', 'quant__advanced_maths__linear_graphs', 'quant__advanced_maths__cartesian_coords', 'quant__advanced_maths__geometry', 'quant__advanced_maths__circles_polygons', 'quant__advanced_maths__mensuration', 'quant__advanced_maths__mensuration_3d', 'quant__advanced_maths__trigonometry', 'quant__advanced_maths__heights_distances', 'quant__advanced_maths__di', 'quant__advanced_maths__stats_prob'],
    subjectKey: 'quant',
    subjectTitle: 'Quantitative Aptitude',
  },
  {
    keywords: ['analogy', 'coding', 'decoding', 'series', 'missing number', 'matrix', 'syllogism', 'inequality', 'inequalities', 'data sufficiency', 'blood relation', 'direction', 'venn', 'seating', 'puzzle', 'dice', 'cube', 'mirror', 'water image', 'paper folding', 'counting figure', 'embedded figure', 'clock', 'calendar', 'ranking', 'order', 'odd one out', 'critical thinking', 'decision making', 'judgment', 'inference', 'assumption', 'argument', 'course of action', 'emotional intelligence', 'social intelligence', 'word building', 'indexing', 'address matching', 'roll number', 'spatial'],
    topicIds: ['reasoning__verbal_logical__analogy', 'reasoning__verbal_logical__coding', 'reasoning__verbal_logical__series', 'reasoning__verbal_logical__missing_number', 'reasoning__verbal_logical__syllogism', 'reasoning__verbal_logical__inequalities', 'reasoning__verbal_logical__data_sufficiency', 'reasoning__verbal_logical__blood', 'reasoning__verbal_logical__direction', 'reasoning__verbal_logical__venn', 'reasoning__verbal_logical__order_ranking', 'reasoning__verbal_logical__seating', 'reasoning__verbal_logical__critical', 'reasoning__verbal_logical__decision_judgment', 'reasoning__verbal_logical__statements_logic', 'reasoning__verbal_logical__calendar_clock', 'reasoning__non_verbal__dice', 'reasoning__non_verbal__nonverbal', 'reasoning__non_verbal__figures_counting', 'reasoning__non_verbal__spatial_indexing', 'reasoning__non_verbal__roll_address_matching'],
    subjectKey: 'reasoning',
    subjectTitle: 'General Intelligence & Reasoning',
  },
  {
    keywords: ['grammar', 'parts of speech', 'tense', 'tenses', 'sva', 'subject verb', 'preposition', 'phrasal verb', 'conjunction', 'article', 'determiner', 'adjective', 'adverb', 'modal', 'gerund', 'infinitive', 'pronoun', 'conditional', 'question tag', 'transformation', 'error', 'spotting', 'improvement', 'voice', 'passive', 'active', 'narration', 'speech', 'direct', 'indirect', 'pqrs', 'parajumble', 'passage shuffling', 'cloze', 'comprehension', 'rc', 'editorial', 'idiom', 'phrase', 'synonym', 'antonym', 'homonym', 'root word', 'foreign word', 'vocabulary', 'vocab', 'one word', 'ows', 'spelling', 'fill in the blank'],
    topicIds: ['english__grammar_comprehension__grammar_basics', 'english__grammar_comprehension__tenses_sva', 'english__grammar_comprehension__prepositions_phrasal', 'english__grammar_comprehension__articles_modifiers', 'english__grammar_comprehension__verbs_modals_nonfinite', 'english__grammar_comprehension__error', 'english__grammar_comprehension__improvement', 'english__grammar_comprehension__sentence_transformation', 'english__grammar_comprehension__fib', 'english__grammar_comprehension__voice', 'english__grammar_comprehension__narration', 'english__grammar_comprehension__pqrs', 'english__grammar_comprehension__passage_shuffling', 'english__grammar_comprehension__cloze', 'english__grammar_comprehension__rc', 'english__vocabulary__idioms', 'english__vocabulary__ows', 'english__vocabulary__vocab', 'english__vocabulary__homonyms', 'english__vocabulary__root_words_foreign', 'english__vocabulary__spelling'],
    subjectKey: 'english',
    subjectTitle: 'English Comprehension',
  },
  {
    keywords: ['prehistoric', 'stone age', 'bhimbetka', 'indus', 'harappa', 'mohenjo', 'vedic', 'buddha', 'buddhism', 'jain', 'mahajanapada', 'sangam', 'maurya', 'ashoka', 'gupta', 'chola', 'rajput', 'rashtrakuta', 'sultanate', 'vijayanagara', 'maratha', 'shivaji', 'mughal', 'akbar', 'traveller', 'ibn battuta', 'battle', '1857', 'revolt', 'santhal', 'munda', 'tribal', 'brahmo', 'arya samaj', 'viceroy', 'gandhi', 'congress', 'inc', 'plassey', 'newspaper', 'slogan', 'freedom', 'history', 'architecture', 'temple', 'dance', 'kathak', 'bharatanatyam'],
    topicIds: ['ga_history__ancient__prehistoric_india', 'ga_history__ancient__indus_valley', 'ga_history__ancient__vedic_period', 'ga_history__ancient__buddhism', 'ga_history__ancient__mahajanapadas_post_maurya', 'ga_history__ancient__mauryan_empire', 'ga_history__medieval__early_medieval_kingdoms', 'ga_history__medieval__delhi_sultanate', 'ga_history__medieval__vijayanagara_maratha', 'ga_history__medieval__mughal_empire', 'ga_history__medieval__travellers_battles_treaties', 'ga_history__modern__revolt_1857', 'ga_history__modern__tribal_peasant_uprisings', 'ga_history__modern__social_reforms_viceroys', 'ga_history__modern__inc_sessions', 'ga_history__modern__gandhian_movements', 'ga_history__modern__newspapers_slogans_post_ind', 'ga_history__art_culture__classical_dances'],
    subjectKey: 'ga',
    subjectTitle: 'General Awareness (History & Culture)',
  },
  {
    keywords: ['constitution', 'preamble', 'citizenship', 'article', 'amendment', 'schedule', 'official language', 'fundamental right', 'dpsp', 'duty', 'president', 'emergency', '352', '356', '360', 'parliament', 'rajya sabha', 'lok sabha', 'supreme court', 'high court', 'landmark judgement', 'writ', 'tribunal', 'cooperative', 'anti defection', 'election', 'article 371', 'panchayat', 'cag', 'election commission', 'polity', 'governor'],
    topicIds: ['ga_polity__constitution_basics__constitution', 'ga_polity__constitution_basics__preamble', 'ga_polity__constitution_basics__union_territory_citizenship', 'ga_polity__constitution_basics__schedules', 'ga_polity__constitution_basics__constitutional_amendments', 'ga_polity__constitution_basics__official_languages', 'ga_polity__rights_duties__fundamental_rights', 'ga_polity__rights_duties__directive_principles', 'ga_polity__union_govt__parliament', 'ga_polity__union_govt__president_vp', 'ga_polity__union_govt__emergency_provisions', 'ga_polity__judiciary_states__sc_hc', 'ga_polity__judiciary_states__landmark_judgements_articles', 'ga_polity__judiciary_states__special_provisions_scheduled_areas', 'ga_polity__bodies_local__elections_anti_defection', 'ga_polity__bodies_local__tribunals_cooperatives', 'ga_polity__bodies_local__panchayati_raj'],
    subjectKey: 'ga',
    subjectTitle: 'General Awareness (Polity)',
  },
  {
    keywords: ['solar system', 'planet', 'cyclone', 'ocean current', 'tide', 'river', 'ganga', 'mountain', 'pass', 'himalaya', 'monsoon', 'climate', 'soil', 'regur', 'crop', 'agriculture', 'forest', 'vegetation', 'highway', 'port', 'tribe', 'national park', 'biosphere', 'biodiversity', 'epa', 'ngt', 'atmosphere', 'ozone', 'earthquake', 'geography'],
    topicIds: ['ga_geography__physical_world__solar_system_earth', 'ga_geography__physical_world__physical_geography', 'ga_geography__physical_world__climatology_oceanography', 'ga_geography__indian_geo__rivers_lakes', 'ga_geography__indian_geo__mountains_plateaus', 'ga_geography__indian_geo__climate_monsoon', 'ga_geography__indian_geo__soils', 'ga_geography__indian_geo__vegetation_transport', 'ga_geography__indian_geo__human_geo_tribes_demographics', 'ga_geography__environment_ecology__environmental_acts_climate_bodies', 'ga_geography__environment_ecology__national_parks'],
    subjectKey: 'ga',
    subjectTitle: 'General Awareness (Geography & Environment)',
  },
  {
    keywords: ['rbi', 'repo', 'monetary', 'fiscal', 'budget', 'gst', 'tax', 'inflation', 'gdp', 'gnp', 'sebi', 'sensex', 'nifty', 'capital market', 'money market', 'balance of payment', 'bop', 'lpg 1991', 'wto', 'imf', 'world bank', 'five year plan', 'poverty', 'lorenz', 'scheme', 'yojana', 'economy', 'banking'],
    topicIds: ['ga_economy__macro_basics__gdp_gnp', 'ga_economy__macro_basics__inflation', 'ga_economy__banking_fiscal__rbi', 'ga_economy__banking_fiscal__monetary_policy', 'ga_economy__banking_fiscal__union_budget', 'ga_economy__banking_fiscal__taxation', 'ga_economy__banking_fiscal__capital_money_markets', 'ga_economy__banking_fiscal__bop_trade_reforms', 'ga_economy__development_schemes__planning_development', 'ga_economy__development_schemes__govt_schemes', 'ga_economy__development_schemes__international_economic_orgs'],
    subjectKey: 'ga',
    subjectTitle: 'General Awareness (Economy)',
  },
  {
    keywords: ['physics', 'optics', 'lens', 'mirror', 'light', 'electricity', 'ohm', 'magnet', 'heat', 'sound', 'doppler', 'nuclear', 'radioactivity', 'unit', 'si', 'instrument', 'chemistry', 'acid', 'base', 'ph', 'alloy', 'ore', 'metal', 'polymer', 'carbon', 'periodic', 'biology', 'cell', 'mitochondria', 'genetics', 'dna', 'microbe', 'immunity', 'vaccine', 'vitamin', 'disease', 'blood', 'human body', 'science'],
    topicIds: ['ga_science__physics_chem__physics', 'ga_science__physics_chem__physics_optics', 'ga_science__physics_chem__physics_electricity_magnetism', 'ga_science__physics_chem__physics_heat_sound', 'ga_science__physics_chem__physics_modern_space', 'ga_science__physics_chem__chemistry', 'ga_science__physics_chem__chemistry_acids_reactions', 'ga_science__physics_chem__chemistry_metals_alloys', 'ga_science__physics_chem__chemistry_organic_everyday', 'ga_science__physics_chem__units_measurements', 'ga_science__physics_chem__scientific_instruments', 'ga_science__biology_life__biology', 'ga_science__biology_life__biology_genetics_biotech', 'ga_science__biology_life__human_body', 'ga_science__biology_life__biology_microbes_immunity', 'ga_science__biology_life__diseases_nutrition'],
    subjectKey: 'ga',
    subjectTitle: 'General Awareness (Science)',
  },
  {
    keywords: ['current affairs', 'current events', 'neighbour', 'summit', 'appointment', 'defence exercise', 'missile', 'brahmos', 'chandrayaan', 'isro', 'capital', 'currency', 'parliament name', 'power plant', 'airport', 'stadium', 'nobel', 'census 2011', 'sex ratio', 'literacy'],
    topicIds: ['ga_static_gk__current_neighbours__current_affairs', 'ga_static_gk__current_neighbours__india_neighbours', 'ga_static_gk__orgs_places_misc__defence_space_missions', 'ga_static_gk__orgs_places_misc__world_capitals_currencies_parliaments', 'ga_static_gk__orgs_places_misc__power_plants_airports_stadiums', 'ga_static_gk__orgs_places_misc__census_demographics', 'ga_static_gk__awards_sports_days__awards_honours'],
    subjectKey: 'ga',
    subjectTitle: 'Current Affairs & General Awareness',
  },
  {
    keywords: ['computer', 'cpu', 'ram', 'rom', 'cache', 'binary', 'hexadecimal', 'ascii', 'logic gate', 'shortcut', 'ms word', 'excel', 'vlookup', 'dbms', 'sql', 'compiler', 'windows', 'os', 'network', 'tcp', 'http', 'osi', 'cyber', 'malware', 'phishing', 'firewall', 'port', 'backup', 'ebanking', 'e-banking', 'upi', 'dest', 'typing', 'cpt', 'key depressions'],
    topicIds: ['tier2_computer__basics__org_cpu', 'tier2_computer__basics__input_output_memory', 'tier2_computer__basics__number_systems_logic', 'tier2_computer__basics__ports_backup', 'tier2_computer__basics__keyboard_shortcuts', 'tier2_computer__software__windows_os', 'tier2_computer__software__ms_office', 'tier2_computer__software__ms_excel_deep_dive', 'tier2_computer__software__dbms_sql_programming', 'tier2_computer__networking_security__internet_email', 'tier2_computer__networking_security__ebanking_digital', 'tier2_computer__networking_security__networking_protocols', 'tier2_computer__networking_security__cyber_security', 'tier2_computer__dest_typing__dest_pattern_error_rules', 'tier2_computer__dest_typing__dest_touch_typing_accuracy', 'tier2_computer__dest_typing__cpt_posts_qualifying_standards'],
    subjectKey: 'ga',
    subjectTitle: 'Tier-II Computer Knowledge & DEST',
  },
  {
    keywords: ['jso', 'paper 2', 'skewness', 'kurtosis', 'regression', 'correlation', 'random variable', 'binomial', 'poisson', 'chi square', 'anova', 'hypothesis testing', 'point estimation', 'interval estimation', 'time series', 'index number', 'laspeyres', 'paasche', 'fisher ideal', 'sampling theory'],
    topicIds: ['tier2_statistics__descriptive__data_collection', 'tier2_statistics__descriptive__central_tendency', 'tier2_statistics__descriptive__dispersion', 'tier2_statistics__descriptive__moments_skewness', 'tier2_statistics__probability_inference__correlation_regression', 'tier2_statistics__probability_inference__probability_distributions', 'tier2_statistics__probability_inference__random_variables_distributions', 'tier2_statistics__probability_inference__sampling_anova', 'tier2_statistics__probability_inference__statistical_inference', 'tier2_statistics__probability_inference__anova', 'tier2_statistics__probability_inference__time_series', 'tier2_statistics__probability_inference__index_numbers'],
    subjectKey: 'quant',
    subjectTitle: 'Tier-II Paper-II Statistics (JSO)',
  },
  {
    keywords: ['aao', 'paper 3', 'gaap', 'double entry', 'journal', 'ledger', 'brs', 'bank reconciliation', 'rectification', 'trial balance', 'balance sheet', 'appropriation', 'depreciation', 'npo', 'bills of exchange', 'self balancing', 'auditing', 'vouching', 'indifference curve', 'consumer equilibrium', 'isoquant', 'public finance', 'public debt', 'frbm', 'it in governance', 'e-governance'],
    topicIds: ['tier2_finance_economics__finance_accounts__accounting_principles', 'tier2_finance_economics__finance_accounts__brs_rectification', 'tier2_finance_economics__finance_accounts__financial_statements', 'tier2_finance_economics__finance_accounts__profit_loss_appropriation_partners', 'tier2_finance_economics__finance_accounts__depreciation_inventory_npo', 'tier2_finance_economics__finance_accounts__npo_accounts', 'tier2_finance_economics__finance_accounts__bills_exchange_self_balancing', 'tier2_finance_economics__finance_accounts__auditing_fundamentals', 'tier2_finance_economics__economics_governance__cag_finance_commission', 'tier2_finance_economics__economics_governance__micro_macro_reforms', 'tier2_finance_economics__economics_governance__production_cost_markets', 'tier2_finance_economics__economics_governance__indian_economy_reforms', 'tier2_finance_economics__economics_governance__money_banking_frbm', 'tier2_finance_economics__economics_governance__public_finance_forex_trade', 'tier2_finance_economics__economics_governance__it_in_governance'],
    subjectKey: 'ga',
    subjectTitle: 'Tier-II Paper-III Finance & Economics (AAO)',
  },
];

function computeDiceSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;
  const bigramsA = new Map<string, number>();
  for (let i = 0; i < a.length - 1; i++) {
    const bg = a.slice(i, i + 2);
    bigramsA.set(bg, (bigramsA.get(bg) ?? 0) + 1);
  }
  let overlap = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const bg = b.slice(i, i + 2);
    const count = bigramsA.get(bg) ?? 0;
    if (count > 0) {
      overlap++;
      bigramsA.set(bg, count - 1);
    }
  }
  return (2 * overlap) / (a.length - 1 + (b.length - 1));
}

export function resolveSemanticTopicQuery(
  rawQuery: string,
  catalog: SyllabusCatalog = DEFAULT_SYLLABUS_CATALOG
): SemanticTopicResolution {
  const cleaned = rawQuery
    .trim()
    .toLowerCase()
    .replace(/\b(ssc|cgl|tier\s*1|tier\s*2|chapter|topic|notes|questions|practice)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const normalizedQuery = cleaned || rawQuery.trim().toLowerCase();
  const tokens = normalizedQuery.split(/[^a-z0-9\u0900-\u097f]+/).filter((t) => t.length >= 2);
  const flatTopics = flattenSyllabusCatalog(catalog);

  let inferredSubjectKey: SubjectKey = 'ga';
  let inferredSubjectTitle = 'General Awareness & Core SSC';
  const boostedTopicIds = new Set<string>();

  for (const grp of SEMANTIC_SYNONYM_GROUPS) {
    const matchedKw = grp.keywords.find((kw) => {
      if (kw.includes(' ')) return normalizedQuery.includes(kw);
      return tokens.some((t) => t === kw || t.startsWith(kw));
    });
    if (matchedKw) {
      inferredSubjectKey = grp.subjectKey;
      inferredSubjectTitle = grp.subjectTitle;
      for (const tid of grp.topicIds) boostedTopicIds.add(tid);
      break;
    }
  }

  const scored: SemanticTopicMatch[] = [];
  if (normalizedQuery.length > 0) {
    const tokenSet = new Set(tokens);
    for (const topic of flatTopics) {
      const titleEnLower = topic.titleEn.toLowerCase();
      const titleHiLower = topic.titleHi.toLowerCase();
      const aliasesLower = topic.aliases.map((a) => a.toLowerCase().trim()).filter(Boolean);
      const descLower = (topic.descriptionEn || '').toLowerCase();
      const subLower = `${topic.subjectTitleEn} ${topic.subSectionTitleEn}`.toLowerCase();

      let score = 0;
      let matchReason = 'Related concept';

      if (
        titleEnLower === normalizedQuery ||
        titleHiLower === normalizedQuery ||
        aliasesLower.includes(normalizedQuery) ||
        topic.legacySlug === normalizedQuery
      ) {
        score = 100;
        matchReason = 'Exact canonical match';
      } else if (
        titleEnLower.includes(normalizedQuery) ||
        titleHiLower.includes(normalizedQuery)
      ) {
        score = 93;
        matchReason = 'Title match';
      } else if (
        aliasesLower.some((a) => {
          if (a.includes(normalizedQuery)) return true;
          if (a.length < 4) return false;
          if (a.includes(' ')) return normalizedQuery.includes(a);
          return tokenSet.has(a);
        })
      ) {
        score = 88;
        matchReason = 'Alias match';
      } else {
        const haystack = `${titleEnLower} ${titleHiLower} ${aliasesLower.join(' ')} ${descLower} ${subLower}`;
        let tokenHits = 0;
        let titleTokenHits = 0;
        for (const tok of tokens) {
          if (haystack.includes(tok)) tokenHits++;
          if (titleEnLower.includes(tok)) titleTokenHits++;
        }
        const tokenRatio = tokens.length > 0 ? tokenHits / tokens.length : 0;
        const titleTokenRatio = tokens.length > 0 ? titleTokenHits / tokens.length : 0;
        const diceTitle = computeDiceSimilarity(normalizedQuery, titleEnLower);
        const diceAlias = Math.max(0, ...aliasesLower.map((a) => computeDiceSimilarity(normalizedQuery, a)));
        const fuzzyScore = Math.max(diceTitle, diceAlias) * 35;
        const boost = boostedTopicIds.has(topic.microTopicId) ? 16 : 0;
        score = Math.min(84, Math.round(tokenRatio * 34 + titleTokenRatio * 24 + fuzzyScore + boost));
        if (tokenHits > 0) matchReason = 'Keyword match';
        else if (boost > 0) matchReason = 'Subject family match';
        else matchReason = 'Fuzzy similarity';
      }

      if (score >= 34) {
        scored.push({
          topic,
          score: Math.min(100, score),
          matchReason,
        });
      }
    }
  }

  scored.sort((a, b) => b.score - a.score || a.topic.titleEn.localeCompare(b.topic.titleEn));
  const suggestions = scored.slice(0, 6);
  const top = suggestions[0] ?? null;
  if (top && top.score >= 50) {
    inferredSubjectKey = top.topic.examSubjectKey;
    inferredSubjectTitle = top.topic.subjectTitleEn;
  }

  const exactMatch = top && top.score >= 85 ? top : null;
  const sscRelevanceSummary = exactMatch
    ? `Maps cleanly to ${exactMatch.topic.subjectTitleEn} > ${exactMatch.topic.subSectionTitleEn} > ${exactMatch.topic.titleEn} (SSC CGL syllabus topic).`
    : suggestions.length > 0
      ? `Closest SSC CGL area: ${inferredSubjectTitle}. Study any suggested chapter or open a custom revision sheet for "${rawQuery.trim()}".`
      : `Custom SSC study topic (${inferredSubjectTitle} track). Open interactive Study Workspace to generate structured formulas, facts, and practice pointers.`;

  return {
    rawQuery: rawQuery.trim(),
    normalizedQuery,
    exactMatch,
    suggestions,
    inferredSubjectKey,
    inferredSubjectTitle,
    sscRelevanceSummary,
  };
}

export function buildCustomStudyMicroTopic(
  query: string,
  resolution?: SemanticTopicResolution
): FlattenedMicroTopic {
  const cleanTitle = query.trim() || 'Custom SSC CGL Topic';
  const slug = sanitizeStableSlug(cleanTitle);
  const subjectKey: SubjectKey = resolution?.inferredSubjectKey ?? 'ga';
  const subjectTitle = resolution?.inferredSubjectTitle ?? 'Custom Study Track';
  return {
    microTopicId: `custom__${slug}`,
    subSectionId: `custom__${subjectKey}`,
    subjectId: `custom_${subjectKey}`,
    examSubjectKey: subjectKey,
    titleEn: cleanTitle,
    titleHi: cleanTitle,
    descriptionEn:
      resolution?.sscRelevanceSummary ||
      `Custom student study workspace for "${cleanTitle}" mapped to SSC CGL preparation.`,
    aliases: [cleanTitle.toLowerCase()],
    sortOrder: 999,
    archived: false,
    subjectTitleEn: subjectTitle,
    subjectTitleHi: subjectTitle,
    subSectionTitleEn: 'Custom Topic Study',
    subSectionTitleHi: 'कस्टम विषय अध्ययन',
    isGeneralAwarenessGroup: subjectKey === 'ga',
  };
}
