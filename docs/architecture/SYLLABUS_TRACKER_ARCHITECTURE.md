# Syllabus Tracker Architecture — Path to CGL v2.5.0

The **Syllabus & Topic Tracker** models the complete SSC CGL Tier-I & Tier-II syllabus as a strict 3-level bilingual taxonomy (`Subject -> Sub-section -> Micro-topic`) with decoupled Read Coverage vs. Practiced Mastery rollups.

---

## 1. Taxonomy Hierarchy

```mermaid
flowchart TD
  Root["SSC CGL Syllabus Catalog (118 Active Micro-Topics)"]
  Root --> Quant["Quantitative Aptitude (Arithmetic + Advanced)"]
  Root --> Reas["General Intelligence & Reasoning (Verbal + Non-Verbal)"]
  Root --> Eng["English Comprehension (Grammar + Vocab + Reading)"]
  Root --> GA["General Awareness & Computer (6 Dedicated Groups)"]
  GA --> Hist["History (Ancient, Medieval, Modern)"]
  GA --> Pol["Indian Polity & Constitution"]
  GA --> Geo["Geography & Environment"]
  GA --> Eco["Indian Economy & Budget"]
  GA --> Sci["General Science (Physics, Chemistry, Biology)"]
  GA --> Static["Static GK, Current Affairs & Computer Knowledge"]
```

---

## 2. Core Modules

- **`src/utils/syllabusTaxonomy.ts`**:
  - Defines all 118 bilingual (`nameEn`, `nameHi`) micro-topics across 9 sub-section groups with search aliases (e.g., searching `सिन्धु घाटी` or `Indus Valley` resolves `ga_hist_indus_valley`).
  - Supports admin catalog overrides merged cleanly at runtime without mutating built-in IDs.
- **`src/utils/microTopicFilter.ts`**:
  - `selectExactMicroTopicQuestions(questions, microTopicId)`: Strict exact-match filter returning `{ matched, verifiedCount, draftCount, rejectedCount, hasBroadFallback: false }`. Never leaks broader subject questions into a micro-topic quiz.
  - `computeTopicBadgeStatus(progress)`: Enforces the rule that `isRead: true` maps to **Read / Covered**, never **Mastered** (`bestScorePct >= 80 && practiceAttemptsCount > 0`).
  - `computeSyllabusRollups(topics, progressById)`: Aggregates overall, per-subject, and per-subsection counts for *Topics Read*, *Topics Practiced*, and *Topics Mastered*.
- **`src/components/SyllabusTrackerPanel.tsx` & `src/components/TopicActionModal.tsx`**:
  - Bilingual instant search, subject/group tabs, progress rollups, 1-click **Mark as Read (Padh Liya)** toggle, Quick Revision viewer, safe Markdown notes & PDF links, and exact micro-topic quiz launcher.
- **`src/components/AdminSyllabusManagerPanel.tsx`**:
  - Allows the Admin (`/om`) to edit curated EN/HI Markdown notes, attach validated PDF links, inspect micro-topic question coverage, and audit legacy ambiguous question mappings.
