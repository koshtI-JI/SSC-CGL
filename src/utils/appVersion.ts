declare const __APP_VERSION__: string | undefined;
declare const __APP_BUILD_TIME__: string | undefined;
declare const __APP_CACHE_VERSION__: string | undefined;
declare const __APP_RELEASE_MODE__: 'standard' | 'maintenance' | undefined;

export type AppReleaseMode = 'standard' | 'maintenance';

export const APP_VERSION: string =
  typeof __APP_VERSION__ === 'string' && __APP_VERSION__.trim().length > 0
    ? __APP_VERSION__.trim()
    : '2.5.0-dev';

export const APP_BUILD_TIME: string =
  typeof __APP_BUILD_TIME__ === 'string' && __APP_BUILD_TIME__.trim().length > 0
    ? __APP_BUILD_TIME__.trim()
    : '1970-01-01T00:00:00.000Z';

export const APP_CACHE_VERSION: string =
  typeof __APP_CACHE_VERSION__ === 'string' && __APP_CACHE_VERSION__.trim().length > 0
    ? __APP_CACHE_VERSION__.trim()
    : 'path-to-cgl-v2';

export const APP_RELEASE_MODE: AppReleaseMode =
  typeof __APP_RELEASE_MODE__ === 'string' && __APP_RELEASE_MODE__ === 'maintenance'
    ? 'maintenance'
    : 'standard';

export function parseSemverCore(version: string): [number, number, number] | null {
  const clean = version.trim().replace(/^v/i, '');
  const match = clean.match(/^(\d+)\.(\d+)(?:\.(\d+))?/);
  if (!match) return null;
  const major = Number(match[1]);
  const minor = Number(match[2]);
  const patch = match[3] !== undefined ? Number(match[3]) : 0;
  if (!Number.isFinite(major) || !Number.isFinite(minor) || !Number.isFinite(patch)) {
    return null;
  }
  return [major, minor, patch];
}

/**
 * Compares two semver-like strings by numeric core (major.minor.patch).
 * Returns -1 if a < b, 0 if equal or incomparable, 1 if a > b.
 */
export function compareAppVersions(a: string, b: string): -1 | 0 | 1 {
  const pa = parseSemverCore(a);
  const pb = parseSemverCore(b);
  if (!pa || !pb) return 0;
  for (let i = 0; i < 3; i += 1) {
    if (pa[i] < pb[i]) return -1;
    if (pa[i] > pb[i]) return 1;
  }
  return 0;
}

export function isVersionBelowMinimum(
  installedVersion: string,
  minimumVersion?: string | null
): boolean {
  if (!minimumVersion || !minimumVersion.trim()) return false;
  return compareAppVersions(installedVersion, minimumVersion) < 0;
}
