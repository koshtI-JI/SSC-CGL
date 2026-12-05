# Question Quality & Accuracy Report — Path to CGL

**Audit Scope**: `src/utils/questionSchema.ts`, `src/lib/aiClient.ts`, `src/utils/tier1Engine.ts`, `src/utils/tier2Engine.ts`, `src/utils/microTopicFilter.ts`, `src/data/sscStarterBank.ts`.

---

## 1. Critical Accuracy Defects Found & Eliminated

1. **Silent `correctIndex = 0` (Option A) Fallback Removed**:
   - *Before*: Both `normalizeQuestionDoc()` (`src/utils/questionSchema.ts`) and `aiGenerateQuestions()` (`src/lib/aiClient.ts`) silently coerced missing or invalid `correctIndex` values to `0` (Option A), corrupting grading accuracy.
   - *After*: Missing, non-integer, or out-of-range (`<0` or `>3`) `correctIndex` values are strictly rejected (`return null` / dropped before persistence).
2. **Duplicate / Empty Option Validation Added**:
   - *Before*: Questions with duplicate option text could enter the bank.
   - *After*: `normalizeQuestionDoc()`, `validateQuestionRecord()`, and `aiGenerateQuestions()` require exactly 4 non-empty, case-insensitively distinct options.
3. **Elimination of Fabricated PYQ Years & Shifts**:
   - *Before*: `deriveMetadataFromSeedOrTag()` hashed the question ID to invent fake PYQ years (`2021–2024`) and fake shifts (`Shift-1..3`) when `yearTag` lacked them.
   - *After*: Only explicit year/tier/shift tags genuinely present in `yearTag` or `metadata` are parsed. Practice questions without an official PYQ tag render cleanly without fabricated shift/year claims.
4. **Canonical Metadata & Verification Status Preservation**:
   - *Before*: `normalizeQuestionDoc()` omitted `verificationStatus`, `subjectId`, `subSectionId`, and `microTopicId` on read, breaking verification gates.
   - *After*: All four canonical fields are preserved intact during normalization.
5. **AI-Generated Question Segregation & Admin Review Gate**:
   - *Before*: `aiGenerateQuestions()` did not stamp `verificationStatus`, allowing unreviewed AI questions to mix into scored official mocks.
   - *After*: Every AI-generated question is explicitly stamped `verificationStatus: 'ai_generated_unverified'` and `yearTag: 'AI Practice (Unverified)'`.
   - `isVerifiedForScoredExam()` excludes `ai_generated_unverified`, `pending_review`, and `rejected` questions from `assembleTier1Questions()` and `assembleTier2Questions()`.
   - Admin Portal (`Academic Management → Question Bank & Review Queue`) surfaces all unverified/pending questions for one-click **Approve (`admin_verified`)** or **Reject (`rejected`)**.

---

## 2. Automated Verification Coverage
- `src/utils/questionSchema.test.ts`: Verifies rejection of missing/out-of-range `correctIndex`, rejection of duplicate options, zero fabricated PYQ years/shifts, preservation of canonical IDs, and `isVerifiedForScoredExam` gating.
- `src/utils/tier1Engine.test.ts` & `src/utils/tier2Engine.test.ts`: Verify unverified AI exclusion, optional Paper-II/III isolation, and transparent shortage reporting with zero unrelated topic padding.
- `src/utils/microTopicFilter.test.ts`: Verifies all 8 strict 3-ID micro-topic isolation proofs and sustained mastery (`>=2` attempts at `>=80%`).
