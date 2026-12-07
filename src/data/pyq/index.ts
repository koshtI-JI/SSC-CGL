import { SSC_PYQ_QUANT_A } from './sscPyqQuantA';
import { SSC_PYQ_QUANT_B } from './sscPyqQuantB';
import { SSC_PYQ_REASONING_A } from './sscPyqReasoningA';
import { SSC_PYQ_REASONING_B } from './sscPyqReasoningB';
import { SSC_PYQ_ENGLISH_A } from './sscPyqEnglishA';
import { SSC_PYQ_ENGLISH_B } from './sscPyqEnglishB';
import { SSC_PYQ_GA_A } from './sscPyqGaA';
import { SSC_PYQ_GA_B } from './sscPyqGaB';
import {
  SSC_PYQ_EXTRA_ENGLISH,
  SSC_PYQ_EXTRA_GA,
  SSC_PYQ_EXTRA_QUANT,
  SSC_PYQ_EXTRA_REASONING,
} from './sscPyqYearWiseExtra';
import {
  SSC_PYQ_SEP2025_ENGLISH,
  SSC_PYQ_SEP2025_GA,
  SSC_PYQ_SEP2025_QUANT,
  SSC_PYQ_SEP2025_REASONING,
} from './sscSep2025Shifts';
import {
  SSC_PYQ_PRACTICE2025_ENGLISH,
  SSC_PYQ_PRACTICE2025_GA,
  SSC_PYQ_PRACTICE2025_QUANT,
  SSC_PYQ_PRACTICE2025_REASONING,
} from './ssc2025PatternPractice';
import type { PyqQuestionSeed } from './types';

export { SSC_PYQ_COMPUTER, type ComputerPyqItem } from './sscPyqComputer';
export type { PyqQuestionSeed } from './types';

export const SSC_PYQ_QUANT: PyqQuestionSeed[] = [
  ...SSC_PYQ_QUANT_A,
  ...SSC_PYQ_QUANT_B,
  ...SSC_PYQ_EXTRA_QUANT,
  ...SSC_PYQ_SEP2025_QUANT,
  ...SSC_PYQ_PRACTICE2025_QUANT,
];
export const SSC_PYQ_REASONING: PyqQuestionSeed[] = [
  ...SSC_PYQ_REASONING_A,
  ...SSC_PYQ_REASONING_B,
  ...SSC_PYQ_EXTRA_REASONING,
  ...SSC_PYQ_SEP2025_REASONING,
  ...SSC_PYQ_PRACTICE2025_REASONING,
];
export const SSC_PYQ_ENGLISH: PyqQuestionSeed[] = [
  ...SSC_PYQ_ENGLISH_A,
  ...SSC_PYQ_ENGLISH_B,
  ...SSC_PYQ_EXTRA_ENGLISH,
  ...SSC_PYQ_SEP2025_ENGLISH,
  ...SSC_PYQ_PRACTICE2025_ENGLISH,
];
export const SSC_PYQ_GA: PyqQuestionSeed[] = [
  ...SSC_PYQ_GA_A,
  ...SSC_PYQ_GA_B,
  ...SSC_PYQ_EXTRA_GA,
  ...SSC_PYQ_SEP2025_GA,
  ...SSC_PYQ_PRACTICE2025_GA,
];

export const ALL_SSC_PYQ_QUESTIONS: PyqQuestionSeed[] = [
  ...SSC_PYQ_QUANT,
  ...SSC_PYQ_REASONING,
  ...SSC_PYQ_ENGLISH,
  ...SSC_PYQ_GA,
];
