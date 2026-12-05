import type { QuestionDoc } from '../types/exam';
import {
  matchesExactMicroTopic,
  type CanonicalTopicKey,
  type ExactMicroTopicPoolResult,
} from './microTopicFilter';
import {
  sanitizeStableSlug,
  type SyllabusMicroTopic,
} from './syllabusTaxonomy';

export interface SyllabusSubTopic {
  subTopicId: string;
  parentMicroTopicId: string;
  titleEn: string;
  titleHi?: string;
  keywords: string[];
}

export interface SubTopicQuestionPoolResult extends ExactMicroTopicPoolResult {
  subTopicId: string;
  subTopicTitle: string;
  parentChapterAvailableCount: number;
}

/**
 * Curated high-granularity subtopics for compound SSC CGL chapters where
 * official sub-units appear grouped inside parentheses in descriptionEn.
 * Every other micro-topic across the entire catalog is parsed deterministically
 * from its official descriptionEn so 100% of topics support subtopic drill-down.
 */
const CURATED_SUBTOPICS_BY_MICRO_ID: Record<
  string,
  Array<{ id: string; titleEn: string; titleHi?: string; keywords?: string[] }>
> = {
  tier2_finance_economics__economics_governance__production_cost_markets: [
    {
      id: 'law_of_variable_proportions',
      titleEn: 'Law of Variable Proportions',
      titleHi: 'परिवर्तनशील अनुपात का नियम',
      keywords: ['law of variable proportions', 'variable proportions', 'diminishing returns', 'marginal product', 'total product', 'production function'],
    },
    {
      id: 'returns_to_scale_isoquants',
      titleEn: 'Returns to Scale & Isoquants',
      titleHi: 'पैमाने के प्रतिफल एवं समोत्पाद वक्र (Isoquants)',
      keywords: ['returns to scale', 'isoquant', 'isoquants', 'mrts', 'isocost', 'long run production'],
    },
    {
      id: 'cost_curves_short_long_run',
      titleEn: 'Short-Run & Long-Run Cost Curves (TFC, TVC, AC, MC)',
      titleHi: 'अल्पकालीन एवं दीर्घकालीन लागत वक्र (TFC, TVC, AC, MC)',
      keywords: ['cost curve', 'tfc', 'tvc', 'afc', 'avc', 'marginal cost', 'average cost', 'lac', 'envelope curve', 'opportunity cost'],
    },
    {
      id: 'perfect_competition',
      titleEn: 'Perfect Competition',
      titleHi: 'पूर्ण प्रतियोगिता बाज़ार',
      keywords: ['perfect competition', 'price taker', 'normal profit', 'shutdown point', 'homogeneous product'],
    },
    {
      id: 'monopoly',
      titleEn: 'Monopoly & Price Discrimination',
      titleHi: 'एकाधिकार एवं मूल्य विभेदीकरण',
      keywords: ['monopoly', 'price discrimination', 'price maker', 'natural monopoly', 'monopolist'],
    },
    {
      id: 'monopolistic_competition',
      titleEn: 'Monopolistic Competition',
      titleHi: 'एकाधिकारी प्रतियोगिता',
      keywords: ['monopolistic competition', 'product differentiation', 'selling cost', 'excess capacity', 'chamberlin'],
    },
    {
      id: 'oligopoly',
      titleEn: 'Oligopoly & Kinked Demand Curve',
      titleHi: 'अल्पाधिकार एवं विंकित माँग वक्र',
      keywords: ['oligopoly', 'kinked demand', 'cartel', 'duopoly', 'price rigidity', 'sweezy'],
    },
    {
      id: 'price_determination_markets',
      titleEn: 'Price Determination & Market Equilibrium',
      titleHi: 'मूल्य निर्धारण एवं बाज़ार संतुलन',
      keywords: ['price determination', 'market equilibrium', 'equilibrium price', 'price ceiling', 'price floor', 'mc mr'],
    },
  ],
  tier2_finance_economics__economics_governance__micro_macro_reforms: [
    {
      id: 'nature_scope_ppc',
      titleEn: 'Nature & Scope of Economics, Central Problems & PPC',
      titleHi: 'अर्थशास्त्र की प्रकृति, केंद्रीय समस्याएँ एवं उत्पादन संभावना वक्र (PPC)',
      keywords: ['central problems', 'ppc', 'production possibility', 'opportunity cost', 'microeconomics', 'macroeconomics'],
    },
    {
      id: 'cardinal_utility_dmu',
      titleEn: 'Cardinal Utility & Law of Diminishing Marginal Utility',
      titleHi: 'गणनावाचक उपयोगिता एवं ह्रासमान सीमांत उपयोगिता नियम',
      keywords: ['cardinal utility', 'marginal utility', 'diminishing marginal utility', 'equi marginal', 'consumer surplus'],
    },
    {
      id: 'indifference_curve_budget_line',
      titleEn: 'Ordinal Utility, Indifference Curve & Budget Line',
      titleHi: 'क्रमवाचक उपयोगिता, तटस्थता वक्र एवं बजट रेखा',
      keywords: ['indifference curve', 'ordinal utility', 'mrs', 'budget line', 'consumer equilibrium'],
    },
    {
      id: 'law_of_demand_supply',
      titleEn: 'Law of Demand, Law of Supply & Market Shifts',
      titleHi: 'माँग का नियम, पूर्ति का नियम एवं बाज़ार परिवर्तन',
      keywords: ['law of demand', 'law of supply', 'giffen', 'veblen', 'substitute goods', 'complementary goods'],
    },
    {
      id: 'elasticity_demand_supply',
      titleEn: 'Price, Income & Cross Elasticity of Demand & Supply',
      titleHi: 'माँग एवं पूर्ति की कीमत, आय और आड़ी लोच',
      keywords: ['elasticity', 'price elasticity', 'income elasticity', 'cross elasticity', 'unitary elastic', 'inelastic'],
    },
  ],
};

const LEADING_PREFIX_PATTERNS: RegExp[] = [
  /^Tier-II\s+Paper-I\s+Math\s+exclusive:\s*/i,
  /^Tier-II\s+Session-II\s+Module-II(?:\s*\([^)]+\))?:\s*/i,
  /^Official\s+Tier-II\s+Session-II\s+Module-II:\s*/i,
  /^Official\s+Tier-II\s+verbatim\s+topics:\s*/i,
  /^Official\s+SSC\s+CGL\s+topics:\s*/i,
  /^Official\s+JSO\s+Unit\s+\d+:\s*/i,
  /^Official\s+AAO\s+Part\s+[AB]:\s*/i,
  /^Tier-I\s*&\s*Tier-II\s+high-weightage:\s*/i,
  /^Tier-II\s+high-weightage:\s*/i,
  /^Tier-II\s*&\s*Tier-I\s+high-frequency\s+/i,
  /^High-frequency\s+SSC\s+topic:\s*/i,
  /^Common\s+measures\s+of\s+dispersion:\s*/i,
  /^Flagship\s+Central\s+schemes:\s*/i,
  /^Network\s*&\s*information\s+security\s+threats:\s*/i,
  /^Part\s+[IVXA]+\s*\([^)]+\):\s*/i,
  /^Part\s+[IVXA]+:\s*/i,
  /^Key\s+National\s*&\s*International\s+/i,
  /^Role\s+of\s+IT\s+in\s+transparent\s+public\s+governance,\s*/i,
];

const STOP_WORDS = new Set([
  'and',
  'the',
  'for',
  'with',
  'from',
  'into',
  'over',
  'under',
  'between',
  'based',
  'using',
  'their',
  'about',
  'other',
  'basic',
  'basics',
  'rules',
  'types',
  'major',
  'standard',
  'methods',
  'problems',
  'questions',
  'concepts',
  'system',
  'theory',
  'simple',
  'india',
  'indian',
  'ssc',
  'cgl',
  'price',
  'market',
  'markets',
  'curve',
  'curves',
  'forms',
  'model',
  'structure',
  'value',
  'values',
  'number',
  'numbers',
  'function',
  'level',
  'short',
  'long',
  'data',
  'rate',
  'rates',
  'laws',
  'work',
  'works',
]);

function splitTopLevel(input: string, delimiterRegex: RegExp): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (ch === '(' || ch === '[') {
      depth += 1;
    } else if (ch === ')' || ch === ']') {
      depth = Math.max(0, depth - 1);
    } else if (depth === 0) {
      const slice = input.slice(i);
      const m = slice.match(delimiterRegex);
      if (m && m.index === 0) {
        parts.push(input.slice(start, i));
        i += m[0].length - 1;
        start = i + 1;
      }
    }
  }
  parts.push(input.slice(start));
  return parts;
}

function cleanSubTopicTitle(raw: string): string {
  let cleaned = raw
    .trim()
    .replace(/\.+$/, '')
    .replace(/^[-–—·•]\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';

  // Uppercase first character if lowercase while preserving acronyms & proper casing
  if (/^[a-z]/.test(cleaned)) {
    cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }
  return cleaned;
}

function buildKeywordsForSubTopic(titleEn: string, explicit?: string[]): string[] {
  const out = new Set<string>();
  const add = (val: string) => {
    const norm = val.trim().toLowerCase().replace(/\s+/g, ' ');
    if (norm.length >= 2) out.add(norm);
  };

  if (explicit && explicit.length > 0) {
    for (const kw of explicit) add(kw);
    return Array.from(out).slice(0, 14);
  }

  // Strip parentheses to get core phrase, and also harvest parenthetical items
  const withoutParens = titleEn.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  if (withoutParens.length >= 3) add(withoutParens);

  const parenMatches = titleEn.match(/\(([^)]+)\)/g) || [];
  for (const pm of parenMatches) {
    const inner = pm.slice(1, -1);
    for (const piece of inner.split(/[,/;]|&|\bvs\.?\b/i)) {
      const trimmed = piece.trim();
      if (trimmed.length >= 2 && !STOP_WORDS.has(trimmed.toLowerCase())) {
        add(trimmed);
      }
    }
  }

  for (const segment of withoutParens.split(/[/&–—-]|(?:\bvs\.?\b)/i)) {
    const seg = segment.trim();
    if (seg.length >= 3 && !STOP_WORDS.has(seg.toLowerCase())) {
      add(seg);
    }
  }

  for (const word of withoutParens.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/)) {
    if (word.length >= 5 && !STOP_WORDS.has(word)) {
      add(word);
    }
  }

  return Array.from(out).slice(0, 14);
}

/**
 * Extracts crisp, study-worthy Level-4 subtopics for ANY micro-topic in the syllabus.
 * Uses curated breakdowns where explicitly defined, and otherwise parses the official
 * descriptionEn (falling back to aliases/title) deterministically.
 */
export function extractMicroTopicSubTopics(
  topic: Pick<SyllabusMicroTopic, 'microTopicId' | 'titleEn' | 'descriptionEn' | 'aliases'> & {
    subTopics?: Array<{ id?: string; titleEn: string; titleHi?: string; keywords?: string[] }>;
  }
): SyllabusSubTopic[] {
  const explicitList =
    topic.subTopics && topic.subTopics.length > 0
      ? topic.subTopics
      : CURATED_SUBTOPICS_BY_MICRO_ID[topic.microTopicId];

  if (explicitList && explicitList.length > 0) {
    return explicitList.map((st, idx) => {
      const slug = sanitizeStableSlug(st.id || st.titleEn || `part_${idx + 1}`);
      return {
        subTopicId: `${topic.microTopicId}__st__${slug}`,
        parentMicroTopicId: topic.microTopicId,
        titleEn: st.titleEn.trim(),
        titleHi: st.titleHi?.trim(),
        keywords: buildKeywordsForSubTopic(st.titleEn, st.keywords),
      };
    });
  }

  let sourceText = (topic.descriptionEn || '').trim();
  if (!sourceText || /practice and concept mastery\.?$/i.test(sourceText)) {
    // Fallback to meaningful English aliases if a custom/legacy topic has no rich description
    const usableAliases = (topic.aliases || [])
      .map((a) => a.trim())
      .filter(
        (a) =>
          a.length >= 3 &&
          /[a-z]/i.test(a) &&
          !a.includes('_') &&
          a.toLowerCase() !== topic.titleEn.trim().toLowerCase()
      )
      .slice(0, 6);

    if (usableAliases.length >= 2) {
      return usableAliases.map((al, idx) => {
        const title = cleanSubTopicTitle(al);
        return {
          subTopicId: `${topic.microTopicId}__st__${sanitizeStableSlug(title || `part_${idx + 1}`)}`,
          parentMicroTopicId: topic.microTopicId,
          titleEn: title,
          keywords: buildKeywordsForSubTopic(title),
        };
      });
    }

    return [
      {
        subTopicId: `${topic.microTopicId}__st__core_concepts`,
        parentMicroTopicId: topic.microTopicId,
        titleEn: `${topic.titleEn} — Core Concepts & Rules`,
        keywords: buildKeywordsForSubTopic(topic.titleEn, topic.aliases),
      },
      {
        subTopicId: `${topic.microTopicId}__st__exam_applications`,
        parentMicroTopicId: topic.microTopicId,
        titleEn: `${topic.titleEn} — Exam Patterns & Practice`,
        keywords: buildKeywordsForSubTopic(topic.titleEn, topic.aliases),
      },
    ];
  }

  for (const pattern of LEADING_PREFIX_PATTERNS) {
    sourceText = sourceText.replace(pattern, '');
  }

  // Step 1: Split top-level semicolons and commas outside parentheses
  const rawSegments = splitTopLevel(sourceText, /^[,;]\s*/);

  // Step 2: Split trailing ") & <concept>" or single-segment "A and B" / "A & B"
  const refinedSegments: string[] = [];
  for (let i = 0; i < rawSegments.length; i += 1) {
    const seg = rawSegments[i].trim();
    if (!seg) continue;

    if (i === rawSegments.length - 1 && seg.includes(' & ')) {
      const parenAmpIdx = seg.lastIndexOf(') & ');
      if (parenAmpIdx !== -1) {
        const left = seg.slice(0, parenAmpIdx + 1).trim();
        const right = seg.slice(parenAmpIdx + 4).trim();
        if (left && right) {
          refinedSegments.push(left, right);
          continue;
        }
      }
      const ampParts = splitTopLevel(seg, /^\s+&\s+/);
      if (
        ampParts.length === 2 &&
        (rawSegments.length === 1 ||
          ampParts[0].includes('(') ||
          ampParts[0].split(/\s+/).length >= 3) &&
        ampParts[1].split(/\s+/).length >= 2
      ) {
        refinedSegments.push(ampParts[0], ampParts[1]);
        continue;
      }
    }

    if (rawSegments.length === 1 && /\s+and\s+/i.test(seg)) {
      const andParts = splitTopLevel(seg, /^\s+and\s+/i);
      if (andParts.length >= 2 && andParts.every((p) => p.trim().length >= 3)) {
        refinedSegments.push(...andParts);
        continue;
      }
    }
    refinedSegments.push(seg);
  }

  const seenIds = new Set<string>();
  const subTopics: SyllabusSubTopic[] = [];

  for (let i = 0; i < refinedSegments.length; i += 1) {
    const titleEn = cleanSubTopicTitle(refinedSegments[i]);
    if (!titleEn || titleEn.length < 2) continue;

    const slug = sanitizeStableSlug(titleEn);
    const subTopicId = `${topic.microTopicId}__st__${slug}`;
    if (seenIds.has(subTopicId)) continue;
    seenIds.add(subTopicId);

    subTopics.push({
      subTopicId,
      parentMicroTopicId: topic.microTopicId,
      titleEn,
      keywords: buildKeywordsForSubTopic(titleEn),
    });
  }

  if (subTopics.length < 2) {
    const primary = subTopics[0];
    return [
      primary ?? {
        subTopicId: `${topic.microTopicId}__st__core`,
        parentMicroTopicId: topic.microTopicId,
        titleEn: `${topic.titleEn} — Core Concepts`,
        keywords: buildKeywordsForSubTopic(topic.titleEn, topic.aliases),
      },
      {
        subTopicId: `${topic.microTopicId}__st__applied_practice`,
        parentMicroTopicId: topic.microTopicId,
        titleEn: `${topic.titleEn} — Exam Applications & Practice`,
        keywords: buildKeywordsForSubTopic(topic.titleEn, topic.aliases),
      },
    ];
  }

  return subTopics;
}

/**
 * Checks whether a bank question belonging to the parent micro-topic matches
 * a specific Level-4 subtopic via canonical subTopicId, AI practice tag, or
 * keyword match against the question stem/explanation.
 */
export function matchesSubTopicQuestion(
  question: QuestionDoc,
  parentKey: CanonicalTopicKey,
  subTopic: SyllabusSubTopic,
  options?: { allowAiUnverified?: boolean; excludeRejected?: boolean }
): boolean {
  if (!matchesExactMicroTopic(question, parentKey, options)) {
    return false;
  }

  // If the question is explicitly tagged to a subTopicId, enforce strict subtopic exclusivity
  if (question.subTopicId) {
    return question.subTopicId === subTopic.subTopicId;
  }
  if (question.sourceReference?.startsWith(`ai_practice:${parentKey.microTopicId}__st__`)) {
    return question.sourceReference === `ai_practice:${subTopic.subTopicId}`;
  }

  const haystack = [
    question.questionEn,
    question.questionHi || '',
    question.topic || '',
    question.explanationEn || '',
    question.subTopicTitle || '',
  ]
    .join(' ')
    .toLowerCase();

  for (const kw of subTopic.keywords) {
    if (kw.length < 3) continue;
    if (kw.includes(' ')) {
      if (haystack.includes(kw)) return true;
    } else {
      // Whole-word match for short tokens to avoid false positives (e.g. "ac" inside "each")
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`\\b${escaped}\\b`, 'i');
      if (re.test(haystack)) return true;
    }
  }

  return false;
}

/**
 * Selects questions strictly scoped to a specific subtopic inside its parent micro-topic.
 * Never pulls questions from outside the parent micro-topic.
 */
export function selectSubTopicQuestions(
  allQuestions: QuestionDoc[],
  parentKey: CanonicalTopicKey,
  subTopic: SyllabusSubTopic,
  requestedCount: number,
  options?: { includeAiUnverified?: boolean }
): SubTopicQuestionPoolResult {
  const includeAi = options?.includeAiUnverified ?? true;
  const parentPool = allQuestions.filter((q) =>
    matchesExactMicroTopic(q, parentKey, {
      allowAiUnverified: includeAi,
      excludeRejected: true,
    })
  );

  const exactSub = parentPool.filter((q) =>
    matchesSubTopicQuestion(q, parentKey, subTopic, {
      allowAiUnverified: includeAi,
      excludeRejected: true,
    })
  );

  const aiUnverifiedQuestions = exactSub.filter(
    (q) =>
      q.verificationStatus === 'ai_generated_unverified' ||
      q.verificationStatus === 'pending_review'
  );
  const aiSet = new Set(aiUnverifiedQuestions.map((q) => q.id));
  const verifiedQuestions = exactSub.filter((q) => !aiSet.has(q.id));

  const ordered = [...verifiedQuestions, ...aiUnverifiedQuestions];
  const safeRequested = Math.max(1, Math.floor(requestedCount));
  const selectedSlice = ordered.slice(0, safeRequested);

  return {
    subTopicId: subTopic.subTopicId,
    subTopicTitle: subTopic.titleEn,
    parentChapterAvailableCount: parentPool.length,
    exactQuestions: selectedSlice,
    verifiedQuestions: selectedSlice.filter((q) => verifiedQuestions.includes(q)),
    aiUnverifiedQuestions: selectedSlice.filter((q) => aiUnverifiedQuestions.includes(q)),
    requestedCount: safeRequested,
    availableCount: ordered.length,
    shortfallCount: Math.max(0, safeRequested - ordered.length),
    hasBroadFallback: false,
  };
}
