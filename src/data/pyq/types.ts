import type { DifficultyLevel, QuestionInput, SubjectKey } from '../../types/exam';

export interface PyqQuestionSeed extends QuestionInput {
  id: string;
}

export type CompactPyqTuple = [
  id: string,
  topic: string,
  microTopicId: string,
  examTier: 'tier1' | 'tier2',
  difficulty: DifficultyLevel,
  yearTag: string,
  questionEn: string,
  questionHi: string,
  optionsEn: [string, string, string, string],
  optionsHi: [string, string, string, string],
  correctIndex: 0 | 1 | 2 | 3,
  explanationEn: string,
  explanationHi: string,
  shortTrick: string,
];

export function hydratePyqTuples(
  subject: SubjectKey,
  tuples: CompactPyqTuple[]
): PyqQuestionSeed[] {
  return tuples.map(
    ([
      id,
      topic,
      microTopicId,
      examTier,
      difficulty,
      yearTag,
      questionEn,
      questionHi,
      optionsEn,
      optionsHi,
      correctIndex,
      explanationEn,
      explanationHi,
      shortTrick,
    ]) => {
      const parts = microTopicId.split('__');
      const subjectId = parts[0] || subject;
      const subSectionId = parts.length >= 2 ? `${parts[0]}__${parts[1]}` : undefined;
      const yearMatch = yearTag.match(/\b(20\d{2})\b/);
      return {
        id,
        subject,
        topic,
        subjectId,
        subSectionId,
        microTopicId,
        examTier,
        difficulty,
        language: 'bilingual',
        yearTag,
        source: 'SSC CGL PYQ Curated Bank',
        verificationStatus: 'verified_pyq',
        schemaVersion: 2,
        metadata: {
          exam: 'SSC CGL',
          year: yearMatch ? yearMatch[1] : '2024',
          tier: examTier === 'tier2' ? 'Tier-II' : 'Tier-I',
          shift: 'Previous Year Verified',
        },
        questionEn,
        questionHi,
        optionsEn,
        optionsHi,
        correctIndex,
        explanationEn,
        explanationHi,
        shortTrick,
      };
    }
  );
}
