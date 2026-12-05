import {
  GoogleAuthProvider,
  getIdTokenResult,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import type { StudentProfile } from '../types/exam';
import {
  resolveAuthenticatedAppIdentity,
  type AdminGrantDoc,
  type AuthIdentityMappingDoc,
  type MappedAppRole,
  type ResolvedAppIdentity,
} from '../utils/authIdentityMapper';
import { auth, db } from './firebase';
import { restoreStudentSession } from './firestoreService';

export interface FirebaseAuthSignInResult {
  ok: boolean;
  identity?: ResolvedAppIdentity;
  student?: StudentProfile;
  adminId?: string;
  firebaseIdToken?: string;
  error?: string;
}

function formatFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'This Firebase Auth sign-in provider is not yet enabled in Firebase Console. Use the legacy login form until cutover is enabled.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before completing authentication.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by the browser. Allow popups or use Firebase Email/Password sign-in.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid Firebase email or password.';
    case 'auth/unauthorized-domain':
      return 'This domain is not yet authorized in Firebase Authentication settings.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Firebase Authentication. Check your connection and retry.';
    default:
      return err instanceof Error ? err.message : 'Firebase Authentication failed.';
  }
}

async function resolveSignedInFirebaseUser(
  user: User,
  expectedRole: MappedAppRole
): Promise<FirebaseAuthSignInResult> {
  let claims: { admin?: unknown; role?: unknown } = {};
  try {
    const tokenRes = await getIdTokenResult(user);
    claims = {
      admin: tokenRes.claims?.admin,
      role: tokenRes.claims?.role,
    };
  } catch {
    // Continue using Firestore server-managed mapping docs when custom claims are absent
  }

  let identityDoc: AuthIdentityMappingDoc | null = null;
  let adminGrantDoc: AdminGrantDoc | null = null;

  try {
    if (expectedRole === 'admin') {
      const adminSnap = await getDoc(doc(db, 'admins', user.uid));
      if (adminSnap.exists()) {
        const d = adminSnap.data() as Record<string, unknown>;
        adminGrantDoc = {
          authUid: user.uid,
          adminId: typeof d.adminId === 'string' ? d.adminId : 'admin',
          active: d.active === true,
          email: typeof d.email === 'string' ? d.email : undefined,
        };
      }
    } else {
      const mapSnap = await getDoc(doc(db, 'authIdentities', user.uid));
      if (mapSnap.exists()) {
        const d = mapSnap.data() as Record<string, unknown>;
        identityDoc = {
          authUid: user.uid,
          appUid: typeof d.appUid === 'string' ? d.appUid : '',
          role: d.role === 'admin' ? 'admin' : 'student',
          active: d.active === true,
          email: typeof d.email === 'string' ? d.email : undefined,
        };
      }
    }
  } catch {
    // Mapping collections may not yet be provisioned prior to owner cutover; fail closed cleanly
  }

  const resolved = resolveAuthenticatedAppIdentity({
    user: {
      authUid: user.uid,
      email: user.email,
      emailVerified: user.emailVerified,
      claims,
    },
    expectedRole,
    identityDoc,
    adminGrantDoc,
  });

  if (!resolved.ok || !resolved.appUid) {
    await signOutFirebaseAuth();
    return {
      ok: false,
      identity: resolved,
      error: resolved.error ?? 'Firebase account is not authorized for this portal.',
    };
  }

  const firebaseIdToken = await user.getIdToken().catch(() => undefined);

  if (expectedRole === 'admin') {
    return {
      ok: true,
      identity: resolved,
      adminId: resolved.appUid,
      firebaseIdToken,
    };
  }

  // Hydrate existing immutable student profile (preserving damini_01 / demo_123 / etc.)
  const restored = await restoreStudentSession(resolved.appUid);
  if (!restored.ok || !restored.student) {
    await signOutFirebaseAuth();
    return {
      ok: false,
      identity: resolved,
      error: `Mapped student UID "${resolved.appUid}" could not be loaded from the active cohort roster.`,
    };
  }

  return {
    ok: true,
    identity: resolved,
    student: restored.student,
    firebaseIdToken,
  };
}

export async function signInWithFirebaseGoogle(
  expectedRole: MappedAppRole
): Promise<FirebaseAuthSignInResult> {
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await signInWithPopup(auth, provider);
    return await resolveSignedInFirebaseUser(cred.user, expectedRole);
  } catch (err) {
    return {
      ok: false,
      error: formatFirebaseAuthError(err),
    };
  }
}

export async function signInWithFirebaseEmailPassword(
  email: string,
  password: string,
  expectedRole: MappedAppRole
): Promise<FirebaseAuthSignInResult> {
  const cleanEmail = email.trim();
  if (!cleanEmail || !password) {
    return {
      ok: false,
      error: 'Enter both your Firebase email address and password.',
    };
  }
  try {
    const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
    return await resolveSignedInFirebaseUser(cred.user, expectedRole);
  } catch (err) {
    return {
      ok: false,
      error: formatFirebaseAuthError(err),
    };
  }
}

export async function signOutFirebaseAuth(): Promise<void> {
  try {
    if (auth.currentUser) {
      await signOut(auth);
    }
  } catch {
    // Ignore Firebase Auth sign-out failures cleanly
  }
}

export function observeFirebaseAuthUser(
  listener: (user: User | null) => void
): () => void {
  return onAuthStateChanged(auth, listener);
}
