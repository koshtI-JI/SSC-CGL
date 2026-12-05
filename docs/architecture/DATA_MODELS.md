# Data Models — Path to CGL v2.5.0

All domain entities are strictly typed in TypeScript (`src/types/exam.ts`, `src/utils/syllabusTaxonomy.ts`, `src/utils/groupTestEngine.ts`, and `src/storage/repositorySchemas.ts`) and validated before persistence.

---

## 1. Entity Relationship Overview

```mermaid
erDiagram
  SYLLABUS_SUBJECT ||--o{ SYLLABUS_SUBSECTION : contains
  SYLLABUS_SUBSECTION ||--o{ SYLLABUS_MICROTOPIC : contains
  SYLLABUS_MICROTOPIC ||--o| TOPIC_NOTE : "has curated note"
  SYLLABUS_MICROTOPIC ||--o{ QUESTION : "tagged strictly (3-ID)"
  USER ||--o{ USER_TOPIC_PROGRESS : tracks
  SYLLABUS_MICROTOPIC ||--o{ USER_TOPIC_PROGRESS : references
  USER ||--o{ TEST_ATTEMPT : completes
  GROUP_ROOM ||--o{ GROUP_PARTICIPANT : includes
  GROUP_ROOM ||--o{ QUESTION : "freezes snapshot"
```

---

## 2. Core Type Definitions

### A. Canonical 3-Level Syllabus Identifiers
Every topic and verified question carries exact hierarchical IDs:
- `subjectId`: `'quant' | 'reasoning' | 'english' | 'general_awareness'`
- `subSectionId`: e.g. `'ga_history'`, `'ga_polity'`, `'ga_geography'`, `'ga_economics'`, `'ga_science'`, `'ga_static_ca'`, `'ga_computer'`, `'quant_arithmetic'`, `'quant_advanced'`, `'reasoning_verbal'`, `'english_grammar'`, etc.
- `microTopicId`: e.g. `'ga_hist_indus_valley'`, `'ga_pol_fundamental_rights'`, `'quant_arith_percentage'`.

### B. Question Record (`src/types/exam.ts`)
```ts
type QuestionVerificationStatus = 'verified' | 'ai_generated_draft' | 'needs_review' | 'rejected';

interface Question {
  id: string;
  subjectId: string;
  subSectionId: string;
  microTopicId: string;
  language?: 'en' | 'hi' | 'bilingual';
  sourceReference?: string;
  verificationStatus?: QuestionVerificationStatus;
  schemaVersion?: number;
  questionEn: string;
  questionHi?: string;
  optionsEn: string[];
  optionsHi?: string[];
  correctOptionIndex: number;
  explanationEn?: string;
  explanationHi?: string;
}
```

### C. Student Topic Progress (`UserTopicProgress`)
```ts
interface UserTopicProgress {
  microTopicId: string;
  isRead: boolean;
  readAtMs?: number;
  bookmarked: boolean;
  practiceAttemptsCount: number;
  lastScorePct?: number;
  bestScorePct?: number;
  lastPracticedAtMs?: number;
  updatedAtMs: number;
}
```
*Invariant*: `isRead: true` alone **never** sets mastery; mastery requires `practiceAttemptsCount > 0 && (bestScorePct ?? 0) >= 80`.

### D. Topic Note (`TopicNoteDocument`)
- `microTopicId`: canonical topic key
- `titleEn`, `titleHi`: bilingual headings
- `markdownEn`, `markdownHi`: sanitized Markdown content rendered via `src/utils/safeMarkdown.ts`
- `pdfLinks`: array of `{ label, url }` validated by `isSafeExternalPdfUrl`
- `updatedAtMs`, `updatedBy`: audit metadata

### E. Group Mock Test Room (`GroupRoomState`)
- `roomCode`: 8-char cryptographic code formatted `XXXX-XXXX`
- `status`: `'lobby' | 'countdown' | 'active' | 'finished' | 'cancelled'`
- `hostUid`, `title`, `mode`, `subjectId`, `subSectionId`, `microTopicId`
- `durationSec`, `positiveMarks`, `negativeMarks`
- `startedAtMs`, `endsAtMs` (authoritative server epoch timestamps)
- `questions`: frozen array of questions locked at room launch
- `participants`: map of UID -> `{ displayName, role, isReady, connected, submittedAtMs, outcome }`
- `leaderboard`: deterministically sorted array (`rawScore` DESC -> `accuracyPct` DESC -> `timeTakenSec` ASC -> `submittedAtMs` ASC).
