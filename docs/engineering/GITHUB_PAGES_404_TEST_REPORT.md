# PATH TO CGL v2.4.0 — Isolated Staging & Genuine HTTP 404 Verification Report

- **Date**: 2026-11-19
- **Staging Environment**: Real local Node.js HTTP server (`http://127.0.0.1:4173/SSC-CGL/`) serving the exact subpath production build (`dist/`) and opt-in temporary migration worker (`dist-sw-cleanup/sw.js`) tested in real headless Chromium (`playwright-core`) with a persistent browser profile (`/tmp/path-to-cgl-staging-profile-*`) and a separate fresh Chromium browser context.
- **Production Boundary Disclosure**: Live GitHub Pages (`https://koshti-ji.github.io/SSC-CGL/`) was **NOT** modified, published, or tested against live deployment changes; it remains **UNPUBLISHED (`None`)**. These results verify the exact subpath HTTP/Service Worker/404 behavior in an isolated local staging harness.

---

## Summary of Staging Tests A–F

| Test | Scenario | Observed Result | Verdict |
|---|---|---|---|
| **Pre-Migration Baseline** | Persistent Chromium profile visits legacy `/SSC-CGL/` with active legacy SW, populated owned caches (`path-to-cgl-precache-app-path-to-cgl-v2`, `workbox-precache-v2-http://127.0.0.1:4173/SSC-CGL/`), unrelated origin caches (`workbox-precache-v2-http://127.0.0.1:4173/OTHER-APP/`, `other-app-v3-cache`), student `localStorage` (`damini_01`), and `IndexedDB` (`getcgl_offline_db_v1`) | `regCount = 1`, `controller = true`, served `LEGACY_CACHED_SHELL_V1`, all 4 caches present | **SEEDED** |
| **Test A — Legacy Browser Cleanup** | Staging server switches to cleanup migration release (`dist/` + `dist-sw-cleanup/sw.js` at `/SSC-CGL/sw.js`), browser navigates & updates SW, then reloads clean app | `regCount = 0`, `controller = false`; owned Path to CGL caches **deleted**; unrelated `/OTHER-APP/` & `other-app-v3-cache` **preserved**; `localDbPreserved = true`, `destHistPreserved = true`, `idbPreserved = true`; clean UI rendered | **PASS** |
| **Test B — Normal Network Delivery & Update** | Staging server serves clean `dist/` (`sw.js` returns 404) with release tag `v2.4.0-build-1`, then updates to `v2.4.0-build-2` | First load: HTTP `200`, `v2.4.0-build-1`; reload after server update: HTTP `200`, `v2.4.0-build-2`; `swCount = 0` | **PASS** |
| **Test C — Offline Behavior (No Cached Shell)** | Persistent Chromium profile switches to `offline = true` and navigates to `http://127.0.0.1:4173/SSC-CGL/` | Browser failed navigation with genuine `net::ERR_INTERNET_DISCONNECTED` — no Service Worker served any cached HTML shell | **PASS** |
| **Test D — Unpublished Staging (Previously Migrated Profile)** | Staging server switches to `unpublished-404` mode returning genuine HTTP `404 Not Found` for `/SSC-CGL/`; previously migrated persistent Chromium profile visits `/SSC-CGL/` | Genuine server HTTP **`404`**, `regCount = 0`, `controller = false`, server 404 HTML rendered (not React app). Screenshot: `.playwright-cli/sw-removal-test-d-404-migrated.png` | **PASS** |
| **Test E — Unpublished Staging (Fresh Browser Profile)** | Brand-new isolated Chromium browser context visits unpublished `/SSC-CGL/` | Genuine server HTTP **`404`**, `regCount = 0`, no cached shell. Screenshot: `.playwright-cli/sw-removal-test-e-404-fresh.png` | **PASS** |
| **Test F — Republished Updated Build** | Staging server restores clean `dist/` with updated release tag `v2.4.0-build-3`; migrated profile reloads `/SSC-CGL/` | HTTP **`200`**, `v2.4.0-build-3` rendered (`Precision TCS iON Mock Arena for Serious Aspirants`), `regCount = 0`, `controller = false`. Screenshot: `.playwright-cli/sw-removal-test-f-republished.png` | **PASS** |

---

## Visual Evidence Artifacts

- `.playwright-cli/sw-removal-test-d-404-migrated.png` — Genuine server HTTP 404 in previously migrated browser profile
- `.playwright-cli/sw-removal-test-e-404-fresh.png` — Genuine server HTTP 404 in fresh browser profile
- `.playwright-cli/sw-removal-test-f-republished.png` — Clean network-direct application render after staging republish
