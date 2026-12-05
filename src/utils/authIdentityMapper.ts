export type MappedAppRole = 'student' | 'admin';

export interface FirebaseAuthIdentityInput {
  authUid: string;
  email?: string | null;
  emailVerified?: boolean;
  claims?: {
    admin?: unknown;
    role?: unknown;
  };
}

/**
 * Server/admin-managed document at `/authIdentities/{authUid}`.
 * Maps an authenticated Firebase Auth user to an immutable existing Path to CGL
 * application UID (for example, preserving pre-existing cohort student UIDs
 * without ever deriving immutable UIDs from mutable loginIds or emails).
 */
export interface AuthIdentityMappingDoc {
  authUid: string;
  appUid: string;
  role: MappedAppRole;
  active: boolean;
  email?: string;
}

/**
 * Server/admin-managed document at `/admins/{authUid}` granting admin role.
 */
export interface AdminGrantDoc {
  authUid: string;
  adminId: string;
  active: boolean;
  email?: string;
}

export interface ResolvedAppIdentity {
  ok: boolean;
  role?: MappedAppRole;
  /** Immutable application student UID or admin ID. Never derived from mutable loginId. */
  appUid?: string;
  authUid: string;
  source?: 'custom_claim' | 'admins_doc' | 'auth_identities_doc';
  error?: string;
}

const VALID_APP_UID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

export function isValidImmutableAppUid(uid: unknown): uid is string {
  return typeof uid === 'string' && VALID_APP_UID_REGEX.test(uid.trim());
}

/**
 * Resolves a Firebase-authenticated user into an authorized Path to CGL identity
 * using server/admin-managed claims or Firestore mapping documents.
 *
 * Security invariants:
 * 1. NEVER derives immutable student UIDs from mutable loginIds or email addresses.
 * 2. Preserves pre-existing student UIDs via `/authIdentities/{authUid}.appUid`.
 * 3. NEVER permits client-side admin privilege escalation (an `authIdentities` doc
 *    claiming `role: 'admin'` is rejected unless ALSO backed by a server-verified
 *    custom claim or `/admins/{authUid}` grant).
 */
export function resolveAuthenticatedAppIdentity(params: {
  user: FirebaseAuthIdentityInput | null;
  expectedRole: MappedAppRole;
  identityDoc?: AuthIdentityMappingDoc | null;
  adminGrantDoc?: AdminGrantDoc | null;
}): ResolvedAppIdentity {
  const { user, expectedRole, identityDoc, adminGrantDoc } = params;
  if (!user || !user.authUid || !user.authUid.trim()) {
    return {
      ok: false,
      authUid: '',
      error: 'No authenticated Firebase session found.',
    };
  }

  const authUid = user.authUid.trim();
  const hasServerAdminClaim =
    user.claims?.admin === true || user.claims?.role === 'admin';
  const hasValidAdminGrant = Boolean(
    adminGrantDoc &&
      adminGrantDoc.active === true &&
      adminGrantDoc.authUid === authUid &&
      isValidImmutableAppUid(adminGrantDoc.adminId)
  );

  if (expectedRole === 'admin') {
    if (hasServerAdminClaim) {
      const adminId =
        hasValidAdminGrant && adminGrantDoc
          ? adminGrantDoc.adminId.trim()
          : 'admin';
      return {
        ok: true,
        role: 'admin',
        appUid: adminId,
        authUid,
        source: 'custom_claim',
      };
    }

    if (hasValidAdminGrant && adminGrantDoc) {
      return {
        ok: true,
        role: 'admin',
        appUid: adminGrantDoc.adminId.trim(),
        authUid,
        source: 'admins_doc',
      };
    }

    return {
      ok: false,
      authUid,
      error:
        'This Firebase account is not authorized for Admin Control Center access. Server-managed admin claim or /admins/{authUid} grant is required.',
    };
  }

  // Student route resolution: requires an explicit active /authIdentities/{authUid} mapping
  if (!identityDoc) {
    return {
      ok: false,
      authUid,
      error:
        'This Firebase account is not linked to an existing Path to CGL student UID yet. Ask Admin to link your Firebase UID in /authIdentities/{authUid}.',
    };
  }

  if (identityDoc.authUid !== authUid) {
    return {
      ok: false,
      authUid,
      error: 'Identity mapping mismatch: authUid does not match signed-in Firebase user.',
    };
  }

  if (identityDoc.active !== true) {
    return {
      ok: false,
      authUid,
      error: 'This student access mapping is currently paused or inactive.',
    };
  }

  if (identityDoc.role !== 'student') {
    return {
      ok: false,
      authUid,
      error: 'This Firebase identity is not mapped to a student account.',
    };
  }

  if (!isValidImmutableAppUid(identityDoc.appUid)) {
    return {
      ok: false,
      authUid,
      error: 'Mapped application student UID is invalid.',
    };
  }

  return {
    ok: true,
    role: 'student',
    appUid: identityDoc.appUid.trim(),
    authUid,
    source: 'auth_identities_doc',
  };
}

export interface StagedStudentMigrationPlanEntry {
  stableAppUid: string;
  currentLoginId: string;
  targetMappingPath: string;
  preservesHistoricalRecords: true;
  derivesUidFromLoginId: false;
}

/**
 * Generates a deterministic, non-destructive migration mapping plan for existing cohort students
 * so every pre-existing student UID remains 100% immutable when linking Firebase Auth UIDs.
 */
export function buildStagedStudentMigrationPlan(
  students: ReadonlyArray<{ uid: string; loginId: string }>
): StagedStudentMigrationPlanEntry[] {
  return students
    .filter((s) => isValidImmutableAppUid(s.uid))
    .map((s) => ({
      stableAppUid: s.uid.trim(),
      currentLoginId: s.loginId.trim(),
      targetMappingPath: `/authIdentities/{firebaseAuthUid} -> appUid: "${s.uid.trim()}"`,
      preservesHistoricalRecords: true as const,
      derivesUidFromLoginId: false as const,
    }));
}
