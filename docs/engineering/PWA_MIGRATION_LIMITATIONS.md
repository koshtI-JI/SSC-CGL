# Path to CGL — Honest Browser & Legacy PWA Migration Limitations

**Purpose**: Provide an accurate, engineering-honest account of what browsers and Service Workers can and cannot guarantee for previously cached offline devices on `https://koshti-ji.github.io/SSC-CGL/`.

---

## 1. Fundamental Browser Constraint: Permanently Offline Devices

**No web application, Service Worker, or GitHub Pages setting can remotely disable, wipe, or update a browser that never reconnects to the internet.**

- If a student previously installed or cached an older Path to CGL PWA and keeps that device permanently in airplane mode / offline, the browser will continue serving the locally cached assets until either:
  1. The device reconnects to the internet and fetches an update from the same origin/scope (`https://koshti-ji.github.io/SSC-CGL/`), or
  2. The user manually clears site data / uninstalls the PWA in browser settings.

This is a universal browser security boundary enforced by Chromium, Safari/WebKit, and Firefox.

---

## 2. Why Keeping GitHub Pages Set to `None` Cannot Update Existing Cached PWAs

Currently, GitHub Pages publishing for `https://koshti-ji.github.io/SSC-CGL/` is intentionally set to `None`:
- When an already-cached device reconnects and requests `/SSC-CGL/sw.js`, GitHub Pages returns **HTTP 404**.
- Under the W3C Service Worker specification, an HTTP 404 on the `sw.js` update check may cause the browser to eventually unregister a Service Worker on subsequent navigations, **but**:
  - While offline or while the existing SW serves cached `index.html` from precache (`NavigationRoute`), the older PWA can still open and run locally.
  - Even after a 404 unregister, previously cached assets or stale state do not present a clean branded maintenance screen — users instead hit GitHub's generic 404 page when online, or continue seeing the old app when offline.
  - The older cached PWA uses `registerType: 'prompt'` with no `app-control.json` polling and no automatic reload, meaning returning users on the legacy SW would previously see only a manual Reload banner until they clicked it or closed all tabs.

---

## 3. Recommended Controlled Migration Path (Owner-Approved Only)

When (and only when) the owner decides to cleanly migrate previously cached devices onto the new Remote Control + Maintenance system:

1. **Optional One-Time Maintenance-Only Release** (pre-built artifact ready in `/tmp/path-to-cgl-backups/path-to-cgl-maintenance-release.zip`, built via `npm run build:maintenance`):
   - Temporarily publish **only** the minimal maintenance-only build to `https://koshti-ji.github.io/SSC-CGL/` with `app-control.json` set to `MAINTENANCE` (or `DISABLED`).
   - Every returning device that reconnects to `https://koshti-ji.github.io/SSC-CGL/` fetches the updated `sw.js` at the exact same `/SSC-CGL/` scope.
   - Note on **Legacy `registerType: 'prompt'` First-Hop Behavior**:
     - Because the *old* already-installed PWA had `registerType: 'prompt'` without auto-`SKIP_WAITING`, on a returning user's very first online visit after publishing the maintenance release, the new `sw.js` will download and enter `waiting` until either the user clicks the legacy Reload banner **or** closes and reopens all Path to CGL tabs/PWA windows.
     - Once activated on that tab close/reopen or reload, the new Service Worker **permanently** takes over `/SSC-CGL/`, deletes the old `workbox-precache-*` / `path-to-cgl-precache-*` caches (while preserving student `localStorage`/`IndexedDB`), and caches only the lightweight maintenance screen (`605.98 KiB`).
     - From that point onward, **all future transitions** (`MAINTENANCE` -> `DISABLED` -> `ACTIVE` and future full-app releases) use the new intelligent automatic update controller and `NetworkOnly` `app-control.json` polling with zero manual intervention.
2. **If Zero Public Exposure Is Preferred Immediately**:
   - Keep GitHub Pages set to `None` indefinitely. No new users can load the site, and the new remote-control + intelligent PWA update architecture will activate automatically the next time you choose to publish Path to CGL.

---

## 4. Additional Browser Platform Nuances

- **iOS Safari / Standalone Home-Screen PWAs**: iOS Safari checks for Service Worker updates on app launch and navigation, and suspends background timers when the app is backgrounded. Status rechecks trigger reliably when the user brings the PWA back to the foreground (`visibilitychange`).
- **Multiple Open Tabs**: If a user has multiple Path to CGL tabs open simultaneously, the new Service Worker waits to activate until either safe `SKIP_WAITING` is signaled or all tabs are refreshed, avoiding split-bundle asset mismatches.
- **Unrelated Same-Origin Sites on `koshti-ji.github.io`**: GitHub Pages hosts all repositories under one origin (`https://koshti-ji.github.io`). Path to CGL's cache cleanup (`src/utils/cacheCleanup.ts`) is strictly scoped to Path to CGL cache prefixes and the `/SSC-CGL/` registration scope so sibling GitHub Pages apps are never affected.
