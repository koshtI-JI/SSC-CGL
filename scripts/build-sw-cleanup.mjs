import fs from 'node:fs';
import path from 'node:path';

/**
 * TEMPORARY ONE-TIME LEGACY SERVICE WORKER CLEANUP BUILDER
 *
 * IMPORTANT:
 * - This script is NEVER invoked by `npm run build` or `npm run build:maintenance`.
 * - It outputs ONLY to `dist-sw-cleanup/sw.js` for the optional, time-bounded owner-approved
 *   staging/production migration window designed to replace an already-installed legacy
 *   Workbox Service Worker on returning user browsers before GitHub Pages is permanently
 *   switched to Service-Worker-free delivery or unpublished.
 * - Zero Workbox dependencies. Zero precaching. Zero `caches.put`. Zero IndexedDB/LocalStorage writes.
 */

const outDir = path.resolve(process.cwd(), 'dist-sw-cleanup');
fs.mkdirSync(outDir, { recursive: true });

const cleanupWorkerSource = `/* Path to CGL — Temporary One-Time Legacy Service Worker Cleanup Migration Worker */
/* Zero Workbox, zero precaching, zero caches.put, zero IndexedDB/LocalStorage deletion. */

const OWNED_CACHE_PATTERNS = [
  /^path-to-cgl-precache-(?:app|runtime)-path-to-cgl-(?:maint-)?v\\d+(?:[.\\-_a-z0-9]*)?$/i,
  /^path-to-cgl-(?:app|runtime)-v\\d+(?:[.\\-_a-z0-9]*)?$/i,
];

function normalizeScope(url) {
  try {
    const parsed = new URL(String(url || '').trim());
    const pathname = parsed.pathname.endsWith('/') ? parsed.pathname : parsed.pathname + '/';
    return parsed.origin + pathname;
  } catch {
    return null;
  }
}

function isOwnedCache(cacheName, scopeUrl) {
  const name = String(cacheName || '').trim();
  if (!name) return false;
  if (OWNED_CACHE_PATTERNS.some((pattern) => pattern.test(name))) {
    return true;
  }
  if (name.startsWith('workbox-precache-') && scopeUrl) {
    const normalizedScope = normalizeScope(scopeUrl);
    if (!normalizedScope) return false;
    const idx = name.indexOf(normalizedScope);
    if (idx === -1) return false;
    const after = name.slice(idx + normalizedScope.length);
    return after === '' || after.startsWith('#') || after.startsWith('?');
  }
  return false;
}

self.addEventListener('install', () => {
  self.skipWaiting();
});

// Pure network passthrough — NEVER serve cached app shell or write to Cache Storage
self.addEventListener('fetch', () => {
  // Intentionally do not call event.respondWith() so the browser uses normal HTTP network fetch.
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const scopeUrl = self.registration ? self.registration.scope : '';
      try {
        const names = await caches.keys();
        await Promise.all(
          names
            .filter((name) => isOwnedCache(name, scopeUrl))
            .map((name) => caches.delete(name))
        );
      } catch {
        // Ignore cache inspection failures safely
      }

      try {
        await self.registration.unregister();
      } catch {
        // Ignore unregister failures safely
      }

      try {
        const windowClients = await self.clients.matchAll({
          type: 'window',
          includeUncontrolled: true,
        });
        for (const client of windowClients) {
          if (client && typeof client.navigate === 'function') {
            try {
              await client.navigate(client.url);
            } catch {
              // Some browser states disallow programmatic navigation; safe to ignore
            }
          }
        }
      } catch {
        // Ignore client enumeration errors safely
      }
    })()
  );
});
`;

const targetPath = path.join(outDir, 'sw.js');
fs.writeFileSync(targetPath, cleanupWorkerSource, 'utf8');
console.log(`[sw-cleanup] Wrote temporary one-time migration cleanup worker to ${targetPath}`);
