# Rollback Guide — Path to CGL (v2.6.0 → Pre-Renovation Baseline v2.5.0)

## 1. Pre-Renovation Snapshot Location
Because this workspace is not initialized as a Git repository, a complete non-destructive baseline snapshot of all **183 pre-renovation source and configuration files** was created before Phase 1 at:
- `.backups/pre-renovation-baseline/` (excluded from version control via `.gitignore`).

No live Firestore documents, deployed `firestore.rules`, production student accounts (`damini_01`, `demo_123`), or historical attempt/progress collections were modified or deleted during this renovation.

## 2. Full Rollback Procedure
If you ever wish to restore the exact pre-renovation v2.5.0 codebase:
1. Stop the running dev/production server.
2. Copy files back from `.backups/pre-renovation-baseline/` into the workspace root:
   ```bash
   cp -R .backups/pre-renovation-baseline/* .
   ```
3. Remove newly added v2.6.0 files if desired:
   - `src/components/ui/DesignPrimitives.tsx`
   - `src/components/AdminQuestionBankPanel.tsx`
   - `src/components/AdminGroupExamHistoryPanel.tsx`
   - `src/utils/questionSchema.test.ts`
   - `docs/renovation/`
4. Re-verify:
   ```bash
   npm test && npm run build
   ```
5. Restart the server (`npm run dev` or `npm start`).

## 3. Selective Rollback by Module
Because every renovation phase is cleanly decoupled:
- **UI/Theme only**: Restore `src/index.css`, `src/components/TopNav.tsx`, `src/components/AuthGateway.tsx`, `src/components/StudentDashboard.tsx`, `src/components/AdminControlCenter.tsx`.
- **Academic/SSC CGL 2026 Engine only**: Restore `src/utils/questionSchema.ts`, `src/utils/tier1Engine.ts`, `src/utils/tier2Engine.ts`, `src/utils/syllabusTaxonomy.ts`, `src/utils/microTopicFilter.ts`.
- **Server Gateway / AI Proxy / Group Hub only**: Restore `server.ts`, `server/githubGatewayStore.ts`, `server/groupRoomHub.ts`, `src/lib/aiClient.ts`.
