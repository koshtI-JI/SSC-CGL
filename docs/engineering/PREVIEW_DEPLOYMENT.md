# PATH TO CGL — Isolated Preview & Verification Instructions

- **Production Status**: `https://koshti-ji.github.io/SSC-CGL/` remains **UNPUBLISHED** (`None`). Do **NOT** run `npm run deploy` or push to `main`/`gh-pages` until owner sign-off.

---

## 1. Local Development Preview
- Live preview server: `http://localhost:3000/`
- Key routes to test:
  - Student Sign-In & Dashboard: `http://localhost:3000/#/`
  - Admin Control Gateway: `http://localhost:3000/#/om`
  - DEST & Computer Knowledge Simulator: `http://localhost:3000/#/dest-simulator`

## 2. Subpath Production Bundle Verification (Local Only)
```bash
# Build standard production app with GitHub Pages subpath
BASE_PATH=/SSC-CGL/ npm run build

# Build lightweight emergency maintenance release (if needed)
npm run build:maintenance

# Run full unit & regression test suite (37 files, 194 tests)
npm test

# Validate TypeScript & Firestore security rules
npm run lint
npx eslint firestore.rules DRAFT_firestore.rules
```

## 3. Manual QA Checklist in Preview
1. **Admin Fail-Closed Check (`P0-01`)**:
   - Open DevTools -> Network -> set throttling to **Offline** on a fresh/incognito profile -> open `/#/om`.
   - Confirm the "Create Super Admin ID & Password" setup screen does **NOT** appear; instead, the amber fail-closed status notice + `Retry Cloud Status Check` button appears.
2. **DEST & Computer Knowledge Persistence (`P2-02`)**:
   - Sign in as a student -> open `DEST & Computer`.
   - Type a short passage -> click `Submit Typing Test` -> confirm `Saved DEST Typing Attempts (1)` appears.
   - Switch to `Computer Knowledge` tab -> answer at least 1 question -> click `Submit Computer Quiz Now` -> confirm `Saved Computer Knowledge Attempts (1)` appears.
   - Reload the browser -> confirm both saved attempt panels persist cleanly.
3. **PBKDF2 Backward-Compatible Login (`P0-03`)**:
   - Sign in with an existing legacy SHA-256 student or Admin account -> confirm seamless sign-in without lockout.
   - Reset a test VIP student's password in Admin Control Center -> inspect `localStorage['getcgl_local_db_v1']` -> confirm `passwordHash` now begins with `pbkdf2_v1$` and is 98 characters long.
4. **Offline Exam Protection (`P1-02`)**:
   - Start any mock test -> toggle browser Offline for >60 seconds -> confirm the exam continues uninterrupted without triggering offline auto-logout while the test is active.
