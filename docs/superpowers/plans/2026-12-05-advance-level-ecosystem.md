# Advance-to-Advance SSC CGL Ecosystem Implementation Plan

**Goal:** Elevate Path to CGL with a native TCS iON Split-Pane RC/Cloze & SVG Data Interpretation engine, Dream-Post Selection Gap & Auto Weakness Cure diagnostics, Dual-Method AI Topper Solutions via `.env` Gemini, and Hands-Free Voice Revision.

**Architecture:** Pure, deterministic TypeScript engines (`richQuestionContent.ts`, `selectionIntelligence.ts`, `voiceRevision.ts`) paired with curated bilingual RC/Cloze/DI starter sets (`sscRichPassageDiBank.ts`) — keeping all Firestore schemas strictly compatible with legacy `firestore.rules` while giving interactive split-screen stimuli, chart rendering, and targeted 1-click weakness drills.

**Tech Stack:** React 19, TypeScript, Tailwind CSS v4, SVG charts, Web Speech API (`speechSynthesis`), `.env` server-proxied Gemini `gemini-3.5-flash-lite`, Node `tsx --test`.

## Steps
1. **Rich Stimulus & Curated RC/Cloze/DI Engine:** Build `src/utils/richQuestionContent.ts`, `src/data/sscRichPassageDiBank.ts`, and `src/components/RichQuestionStimulus.tsx` + tests; wire split-pane view into `TcsIonTestEngine.tsx` (active CBT + post-test review) and quick-launch into `StudentDashboard.tsx` Practice Studio (`RC / Cloze / DI Sets`) & `STARTER_QUESTIONS` / `STARTER_TESTS`.
2. **Selection Gap & Auto Weakness Cure Engine:** Build `src/utils/selectionIntelligence.ts` + tests and `src/components/SelectionReadinessPanel.tsx`; wire into `AspirantCoachCard.tsx` and `StudentDashboard.tsx` Analytics + 1-click "Cure Weakness" drill launcher.
3. **Dual-Method AI Topper Solutions & Voice Revision:** Upgrade `aiExplainQuestion` in `src/lib/aiClient.ts` with Method 1 (Concept) + Method 2 (15-sec Exam Trick) + Trap Check (all tests green), and add `src/utils/voiceRevision.ts` + Voice Read-Aloud control in `VocabFlashcardsModal.tsx`.
4. **Full Verification & Server Restart:** Run `npm run lint`, `eslint`, `npm run build`, `npm test`, update `CHANGELOG.md` + `docs/engineering/CHANGELOG.md`, and verify live `http://localhost:3000/`.
