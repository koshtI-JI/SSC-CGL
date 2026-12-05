import {
  cleanupObsoleteAppCaches,
  type CacheStorageLike,
} from './cacheCleanup';

export interface ServiceWorkerRegistrationLike {
  scope: string;
  unregister(): Promise<boolean>;
}

export interface ServiceWorkerContainerLike {
  getRegistrations(): Promise<readonly ServiceWorkerRegistrationLike[]>;
}

export interface LegacySwCleanupSummary {
  executed: boolean;
  appScopeUrl: string;
  unregisteredScopes: string[];
  skippedScopes: string[];
  deletedCaches: string[];
  keptCaches: string[];
  completedAtMs: number;
  error?: string;
}

export interface RunLegacySwCleanupOptions {
  appScopeUrl?: string;
  serviceWorkerContainer?: ServiceWorkerContainerLike | null;
  cacheStorage?: CacheStorageLike | null;
}

let lastCleanupSummary: LegacySwCleanupSummary | null = null;

export function getLastLegacyCleanupSummary(): LegacySwCleanupSummary | null {
  return lastCleanupSummary;
}

/**
 * Normalizes the application scope URL (e.g. "https://koshti-ji.github.io/SSC-CGL/").
 */
export function resolveAppScopeUrl(origin: string, baseUrl: string): string {
  const cleanOrigin = origin.trim().replace(/\/+$/, '');
  const rawBase = (baseUrl || '/').trim();
  const withLeadingSlash = rawBase.startsWith('/') ? rawBase : `/${rawBase}`;
  const normalizedBase = withLeadingSlash.endsWith('/')
    ? withLeadingSlash
    : `${withLeadingSlash}/`;
  return `${cleanOrigin}${normalizedBase}`;
}

/**
 * Strictly checks whether a Service Worker registration scope belongs to THIS Path to CGL
 * deployment. Unrelated applications on the same origin (e.g. /OTHER-APP/ or /PORTFOLIO/,
 * or root "/" when Path to CGL is deployed under "/SSC-CGL/") are NEVER matched.
 */
export function isOwnedServiceWorkerScope(
  registrationScope: string,
  appScopeUrl: string
): boolean {
  const cleanReg = registrationScope.trim();
  const cleanApp = appScopeUrl.trim();
  if (!cleanReg || !cleanApp) return false;

  try {
    const regUrl = new URL(cleanReg);
    const appUrl = new URL(cleanApp);
    if (regUrl.origin !== appUrl.origin) return false;

    const regPath = regUrl.pathname.endsWith('/')
      ? regUrl.pathname
      : `${regUrl.pathname}/`;
    const appPath = appUrl.pathname.endsWith('/')
      ? appUrl.pathname
      : `${appUrl.pathname}/`;

    // Exact app scope match or nested subpath inside this exact app scope
    // Never matches parent root "/" when appPath is "/SSC-CGL/", and never matches siblings like "/SSC-CGL-2/".
    return regPath === appPath || regPath.startsWith(appPath);
  } catch {
    return false;
  }
}

/**
 * Earliest-startup safe, idempotent, scoped cleanup of legacy Path to CGL Service Workers
 * and Cache Storage entries.
 *
 * Guarantees:
 * - NEVER registers any Service Worker.
 * - NEVER touches unrelated Service Workers on the same origin.
 * - NEVER deletes unrelated Cache Storage entries on the same origin.
 * - NEVER deletes IndexedDB, LocalStorage, or SessionStorage student data.
 */
export async function runLegacyServiceWorkerCleanup(
  options: RunLegacySwCleanupOptions = {}
): Promise<LegacySwCleanupSummary> {
  const defaultScope =
    typeof window !== 'undefined'
      ? resolveAppScopeUrl(
          window.location.origin,
          (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL || '/'
        )
      : '';
  const appScopeUrl = options.appScopeUrl ?? defaultScope;

  const swContainer =
    options.serviceWorkerContainer !== undefined
      ? options.serviceWorkerContainer
      : typeof navigator !== 'undefined' && 'serviceWorker' in navigator
        ? navigator.serviceWorker
        : null;

  const cacheStorage =
    options.cacheStorage !== undefined
      ? options.cacheStorage
      : typeof caches !== 'undefined'
        ? caches
        : null;

  const unregisteredScopes: string[] = [];
  const skippedScopes: string[] = [];
  let deletedCaches: string[] = [];
  let keptCaches: string[] = [];
  let errorMsg: string | undefined;

  try {
    if (swContainer && typeof swContainer.getRegistrations === 'function' && appScopeUrl) {
      const registrations = await swContainer.getRegistrations();
      for (const reg of registrations) {
        if (isOwnedServiceWorkerScope(reg.scope, appScopeUrl)) {
          try {
            const ok = await reg.unregister();
            if (ok) {
              unregisteredScopes.push(reg.scope);
            }
          } catch {
            // Continue cleaning remaining registrations/caches safely
          }
        } else {
          skippedScopes.push(reg.scope);
        }
      }
    }

    if (cacheStorage && typeof cacheStorage.keys === 'function') {
      const cacheRes = await cleanupObsoleteAppCaches(cacheStorage, {
        activeCacheNames: [],
        scopeUrl: appScopeUrl,
        preserveFontCaches: true,
      });
      deletedCaches = cacheRes.deleted;
      keptCaches = cacheRes.kept;
    }
  } catch (err) {
    errorMsg = err instanceof Error ? err.message : String(err);
  }

  const summary: LegacySwCleanupSummary = {
    executed: true,
    appScopeUrl,
    unregisteredScopes,
    skippedScopes,
    deletedCaches,
    keptCaches,
    completedAtMs: Date.now(),
    ...(errorMsg ? { error: errorMsg } : {}),
  };

  lastCleanupSummary = summary;
  return summary;
}
