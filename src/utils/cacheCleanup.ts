export const OWNED_APP_CACHE_PATTERNS: readonly RegExp[] = [
  /^path-to-cgl-precache-(?:app|runtime)-path-to-cgl-(?:maint-)?v\d+(?:[.\-_a-z0-9]*)?$/i,
  /^path-to-cgl-(?:app|runtime)-v\d+(?:[.\-_a-z0-9]*)?$/i,
] as const;

export const PRESERVED_FONT_CACHE_NAMES = [
  'google-fonts-cache',
  'gstatic-fonts-cache',
] as const;

export interface CacheCleanupOptions {
  /** Active cache names currently owned by this Service Worker generation that must be kept. */
  activeCacheNames: readonly string[];
  /** Service Worker registration scope URL (e.g. "https://koshti-ji.github.io/SSC-CGL/"). */
  scopeUrl?: string;
  /** Optional canonical expected app scope URL; when provided, mismatched scopes refuse all deletions. */
  expectedAppScopeUrl?: string;
  /** Whether to preserve Google Fonts runtime caches (default true). */
  preserveFontCaches?: boolean;
}

export interface CacheCleanupPlan {
  toDelete: string[];
  toKeep: string[];
}

export interface CacheStorageLike {
  keys(): Promise<string[]>;
  delete(cacheName: string): Promise<boolean>;
}

function normalizeScope(url: string): string | null {
  try {
    const parsed = new URL(url.trim());
    const pathname = parsed.pathname.endsWith('/') ? parsed.pathname : `${parsed.pathname}/`;
    return `${parsed.origin}${pathname}`;
  } catch {
    return null;
  }
}

/**
 * Validates that a registration scope belongs to the expected Path to CGL deployment
 * (exact match or nested subpath inside it — never root "/" or sibling "/OTHER-APP/").
 */
export function isScopeMatchingExpectedApp(
  scopeUrl: string | undefined,
  expectedAppScopeUrl: string | undefined
): boolean {
  if (!expectedAppScopeUrl || !expectedAppScopeUrl.trim()) return true;
  if (!scopeUrl || !scopeUrl.trim()) return false;
  const normScope = normalizeScope(scopeUrl);
  const normExpected = normalizeScope(expectedAppScopeUrl);
  if (!normScope || !normExpected) return false;
  return normScope === normExpected || normScope.startsWith(normExpected);
}

/**
 * Determines whether a Cache Storage key belongs exclusively to Path to CGL
 * under the validated registration scope. Unrelated apps sharing the same origin
 * (including sibling GitHub Pages repos or conflicting custom prefixes like
 * `path-to-cgl-sibling-app-v1`) are NEVER matched.
 */
export function isOwnedPathToCglCache(
  cacheName: string,
  scopeUrl?: string,
  expectedAppScopeUrl?: string
): boolean {
  const name = cacheName.trim();
  if (!name) return false;

  if (!isScopeMatchingExpectedApp(scopeUrl, expectedAppScopeUrl)) {
    return false;
  }

  // Match ONLY exact known legacy Path to CGL versioned cache naming patterns
  if (OWNED_APP_CACHE_PATTERNS.some((pattern) => pattern.test(name))) {
    return true;
  }

  // Match legacy Workbox precaches ONLY when scoped to this exact normalized Path to CGL scope URL
  if (name.startsWith('workbox-precache-')) {
    if (!scopeUrl || !scopeUrl.trim()) {
      return false;
    }
    const normalizedScope = normalizeScope(scopeUrl);
    if (!normalizedScope) return false;
    // Ensure exact scope terminator (end of cache name or non-path separator) so /SSC-CGL/ never matches /SSC-CGL-2/
    const idx = name.indexOf(normalizedScope);
    if (idx === -1) return false;
    const after = name.slice(idx + normalizedScope.length);
    return after === '' || after.startsWith('#') || after.startsWith('?');
  }

  return false;
}

export function buildCacheCleanupPlan(
  existingCacheNames: readonly string[],
  options: CacheCleanupOptions
): CacheCleanupPlan {
  const activeSet = new Set(options.activeCacheNames.map((n) => n.trim()).filter(Boolean));
  const preserveFonts = options.preserveFontCaches !== false;
  const fontSet = new Set<string>(PRESERVED_FONT_CACHE_NAMES);

  const toDelete: string[] = [];
  const toKeep: string[] = [];

  for (const rawName of existingCacheNames) {
    const name = rawName.trim();
    if (!name) continue;

    if (activeSet.has(name)) {
      toKeep.push(name);
      continue;
    }

    if (preserveFonts && fontSet.has(name)) {
      toKeep.push(name);
      continue;
    }

    if (isOwnedPathToCglCache(name, options.scopeUrl, options.expectedAppScopeUrl)) {
      toDelete.push(name);
    } else {
      toKeep.push(name);
    }
  }

  return { toDelete, toKeep };
}

/**
 * Safely deletes ONLY obsolete Path to CGL application caches from Cache Storage.
 * Explicitly NEVER touches IndexedDB, LocalStorage, SessionStorage, or unrelated caches.
 */
export async function cleanupObsoleteAppCaches(
  cacheStorage: CacheStorageLike,
  options: CacheCleanupOptions
): Promise<{ deleted: string[]; kept: string[] }> {
  const existing = await cacheStorage.keys();
  const plan = buildCacheCleanupPlan(existing, options);
  const deleted: string[] = [];

  for (const name of plan.toDelete) {
    try {
      const ok = await cacheStorage.delete(name);
      if (ok) deleted.push(name);
    } catch {
      // Ignore individual deletion failure so activation never crashes
    }
  }

  return { deleted, kept: plan.toKeep };
}
