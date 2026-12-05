# Owner Actions Required (Pending Explicit Owner Approval)

In strict compliance with the Renovation Safety Boundary, **no production deployments, live Firestore security rules updates, secret rotations, or destructive database migrations were executed automatically**. Please review and approve the following items when ready:

## 1. Firestore Security Rules Review & Deployment (`firestore.rules`)
Two important updates are recommended for your next authorized `firestore.rules` deploy:
1. **Expand `mockTests.questionIds` Cap from `100` to `150`** (currently capped at `<= 100` on line 174 of `firestore.rules`):
   - Today, official Tier-II Paper-I Section-I (`60 Qs`), Section-II (`70 Qs`), and Combined Sim (`100 Qs`) work immediately within the current cap.
   - Raising the cap to `<= 150` unlocks saving full **130-question Combined Tier-II Paper-I** mock tests (already implemented and unit-tested in `assembleTier2OfficialPaper1`).
2. **Firestore Client Rules Auth Hardening**:
   - Review `docs/renovation/SECURITY_AUDIT.md` and `DRAFT_firestore.rules` to tighten client-side read/write rules once your Firebase Auth / backend token alignment is finalized.

## 2. Production Server Environment Variables (`.env`)
Configure the following server-only secrets in your hosting environment (never prefix with `VITE_`):
- `ADMIN_GATEWAY_SECRET`: Required in production (`NODE_ENV=production`) — `/api/auth/session` now fails closed if unset in production.
- `GATEWAY_TOKEN_SECRET`: Strong random HMAC secret for signing session tokens (minimum 32 bytes).
- `GROQ_API_KEY` (or `AI_API_KEY` + `AI_API_URL` + `AI_MODEL`): Enables the authenticated server-side AI proxy (`POST /api/ai/chat`) so browser clients never need to hold raw LLM API keys.

## 3. Official SSC CGL 2026 Notification PDF Verification
- `Notice_of_adv_cgl_2026.pdf` was **not present** in the project workspace during renovation.
- All SSC CGL 2026 exam schemes, timings, marking rules (`+2/-0.50` Tier-I, `+3/-1` Tier-II), section weights, Computer Knowledge qualifying rules, DEST typing spec, and optional Paper-II/III structures were implemented accurately per the master specification and documented in `docs/renovation/SSC_CGL_2026_VALIDATION.md`.
- **Owner check**: Once SSC publishes or you upload `Notice_of_adv_cgl_2026.pdf`, cross-check the dates, vacancy/post cutoff benchmarks, and any rule changes in `DynamicSettingsManagerPanel` and `src/utils/tier2Engine.ts`.

## 4. Expanding Verified Question Bank for Tier-II Section-II
- The bundled starter bank contains `120` verified questions (`30` per subject).
- Official Tier-II Paper-I Section-II requires `45` English + `25` GA questions (`70 Qs`), so English currently has a transparent `15`-question shortfall until you ingest/approve 15+ additional verified English questions via **Admin Control Center → Academic Management → Question Bank & Review / PDF Ingestion**.
