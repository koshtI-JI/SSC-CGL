# Revision & Progress Guide — Path to CGL v2.5.0

Path to CGL separates **reading coverage** from **test mastery** so your progress bars reflect true exam readiness rather than passive scrolling.

---

## 1. Mistake Notebook & Spaced Revision

Every incorrect or bookmarked question from a completed test can be reviewed in the **Mistake Notebook**:
- Filter mistakes by Subject, Sub-section, or Micro-topic.
- Re-attempt previously missed questions without seeing the answer first.
- View the step-by-step deterministic explanation and source reference.
- Track repeated misses to spot conceptual blind spots before Tier-I or Tier-II.

---

## 2. Syllabus Progress Rules (No Fake Mastery)

Each micro-topic in the 118-topic SSC CGL catalog tracks independent milestones:

1. **Not Started**: Neither read nor practiced.
2. **Read / Covered (`isRead: true`)**: You clicked **Mark as Read (Padh Liya)** after studying your notes or Quick Revision.
   - Marking a topic as read increments **Topics Read / Covered**, but **never** marks the topic as **Mastered**.
3. **Practiced (`practiceAttemptsCount > 0`)**: You completed at least one exact micro-topic quiz (`>= 1` attempt).
4. **Mastered (`bestScorePct >= 80%` on exact topic practice)**: Earned exclusively through verified exact micro-topic quiz performance.

---

## 3. Quick Revision Notes & PDF Links

Inside any **Topic Action Modal**:
- **Quick Revision (EN/HI)**:
  - Generates concise high-yield revision bullet points, timelines/formulas, common SSC traps, and PYQ pointers.
  - Works seamlessly even when the AI provider is unavailable via deterministic built-in revision notes (`buildDeterministicTopicRevision`).
- **Curated Notes & PDF Links**:
  - Admin-published Markdown notes render through the XSS-safe Markdown renderer (`src/utils/safeMarkdown.ts`).
  - External PDF/note URLs are validated to allow only `https://` or `http://` links (`isSafeExternalPdfUrl`).

---

## 4. Progress Sync & Conflict Resolution

- Every read toggle, bookmark, and quiz score saves immediately to local storage first so the UI stays instant.
- Changes then sync through the authenticated backend gateway (`/api/repo/doc`) to private repository storage (`private-data/v1/users/<uid>/syllabus-progress.json`).
- If you study on two devices (e.g., laptop and phone), the monotonic merge engine preserves:
  - Maximum `practiceAttemptsCount`
  - Highest `bestScorePct`
  - Latest timestamps and sticky `isRead` / `bookmarked` states so completed progress is never silently rolled back.
