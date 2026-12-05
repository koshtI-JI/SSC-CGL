# SSC CGL 2026 Exam Structure Validation — Path to CGL

**Important Transparency Notice**: `Notice_of_adv_cgl_2026.pdf` was **not present** in the project workspace at the time of renovation (verified via recursive workspace scan). All SSC CGL 2026 structures implemented below match the exact official specification provided in Part 10 of the renovation brief. When the official 2026 PDF notice is available, the owner should double-check any SSC addendum in **Admin → Syllabus & Notes** (also tracked in `docs/renovation/OWNER_ACTIONS.md`).

---

## 1. Tier-I Examination (`src/utils/tier1Engine.ts`)
| Section | Subject | Questions | Max Marks | Suggested Time | Marking |
|---|---|---|---|---|---|
| Part A | General Intelligence & Reasoning | 25 | 50 | 15 min | +2 / -0.50 |
| Part B | General Awareness | 25 | 50 | 15 min | +2 / -0.50 |
| Part C | Quantitative Aptitude | 25 | 50 | 15 min | +2 / -0.50 |
| Part D | English Comprehension | 25 | 50 | 15 min | +2 / -0.50 |
| **Total** | **Tier-I Full Mock** | **100** | **200** | **60 min** | **+2 / -0.50** |

- Strictly excludes `ai_generated_unverified`, `pending_review`, and `rejected` questions.
- Reports exact `shortfallCounts` per subject if fewer than 25 verified questions exist; never pads from unrelated subjects.

---

## 2. Tier-II Examination (`src/utils/tier2Engine.ts` & `src/utils/syllabusTaxonomy.ts`)

### Paper-I (Compulsory for All Posts)
- **Session-I (2 hours 15 minutes = 135 min)**:
  - **Section-I (60 min · 60 Qs · 180 Marks · +3/-1)**:
    - Module-I: Mathematical Abilities — `30 Qs` (`30 min`)
    - Module-II: Reasoning & General Intelligence — `30 Qs` (`30 min`)
  - **Section-II (60 min · 70 Qs · 210 Marks · +3/-1)**:
    - Module-I: English Language & Comprehension — `45 Qs` (`40 min`)
    - Module-II: General Awareness — `25 Qs` (`20 min`)
  - **Section-III (15 min · 20 Qs · 60 Marks · +3/-1 · Qualifying)**:
    - Module-I: Computer Knowledge Module (`subjectId: 'tier2_computer'`)
- **Session-II (15 min · Qualifying)**:
  - **Section-IV**: Data Entry Speed Test (DEST — `~2000 key depressions` in `15 min`, dedicated simulator at `/dest`).

### Optional Papers (Strictly Separated — Never Mixed into Compulsory Paper-I)
- **Paper-II (Statistics — Optional for JSO / Statistical Investigator)**: `100 Qs`, `200 Marks`, `2 hours` (`+2 / -0.50`), canonical syllabus group `tier2_statistics`.
- **Paper-III (General Studies: Finance & Economics — Optional for AAO)**: `100 Qs`, `200 Marks`, `2 hours` (`+2 / -0.50`), canonical syllabus group `tier2_finance_economics`.

---

## 3. Firestore Constraint & Launch Presets
- Current deployed `firestore.rules` (line 174) caps `mockTests.questionIds.size() <= 100`. Because Part 18 prohibits deploying updated `firestore.rules` without explicit owner approval, students can launch:
  1. **Tier-II Paper-I · Section-I (Official 60 Qs · 60 min · 180 marks · +3/-1)** — 100% live today.
  2. **Tier-II Paper-I · Section-II (Official 70 Qs · 60 min · 210 marks · +3/-1)** — 100% live once ≥45 verified English questions are in bank (30 in bundled starter bank; exact shortage reported transparently).
  3. **Tier-II Paper-I Combined Simulation (100 Qs · +3/-1)** — Firestore-compatible combined drill available today.
  4. **Full 130-Q Merit Paper-I (`assembleTier2OfficialPaper1`)** — engine ready; live Firestore persistence unlocks once owner raises `questionIds.size() <= 150` in `firestore.rules` (documented in `OWNER_ACTIONS.md`).
