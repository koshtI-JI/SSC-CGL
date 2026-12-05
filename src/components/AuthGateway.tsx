import React, { Suspense, lazy, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpenText,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  Users,
} from 'lucide-react';
import heroArenaImg from '../assets/images/hero_cgl_arena_1794665281724.jpg';
import {
  getAdminCredentialsStatus,
  saveAdminCredentials,
  verifyAdminLogin,
  verifyStudentLogin,
} from '../lib/firestoreService';
import {
  signInWithFirebaseEmailPassword,
  signInWithFirebaseGoogle,
} from '../lib/firebaseAuthBridge';
import type { ScoringConfig, StudentProfile } from '../types/exam';
import { joinGroupRoomAsGuestRemote } from '../storage/groupTestClient';
import { syncParticipantToFirestore, trySignInEphemeralGuestFirebase } from '../lib/groupRoomFirestore';
import { normalizeRoomCode, type GroupRoomDoc } from '../utils/groupTestEngine';
import {
  saveOneTimeGuestSession,
  validateGuestDisplayName,
  type OneTimeGuestSession,
} from '../utils/guestSession';
import { ThemeToggleButton } from './ThemeToggleButton';

const RulesGuideModal = lazy(() =>
  import('./RulesGuideModal').then((m) => ({ default: m.RulesGuideModal }))
);

export interface GatewayAuthProof {
  password?: string;
  firebaseIdToken?: string;
}

interface AuthGatewayProps {
  routeMode?: 'student' | 'admin_om';
  scoringConfig?: ScoringConfig;
  initialGroupRoomCode?: string | null;
  onStudentLogin: (student: StudentProfile, authProof?: GatewayAuthProof) => void;
  onAdminLogin: (adminId: string, authProof?: GatewayAuthProof) => void;
  onGuestGroupJoin?: (guestSession: OneTimeGuestSession, room: GroupRoomDoc) => void;
  onBackToStudentHome?: () => void;
}

export const AuthGateway: React.FC<AuthGatewayProps> = ({
  routeMode = 'student',
  scoringConfig,
  initialGroupRoomCode = null,
  onStudentLogin,
  onAdminLogin,
  onGuestGroupJoin,
  onBackToStudentHome,
}) => {
  const isAdminRoute = routeMode === 'admin_om';

  const [studentIdInput, setStudentIdInput] = useState('');
  const [studentPasswordInput, setStudentPasswordInput] = useState('');
  const [showStudentPass, setShowStudentPass] = useState(false);

  const [adminInitialized, setAdminInitialized] = useState<boolean | null>(null);
  const [adminStatusReachable, setAdminStatusReachable] = useState<boolean>(true);
  const [adminStatusNotice, setAdminStatusNotice] = useState<string | null>(null);
  const [adminStatusCheckTick, setAdminStatusCheckTick] = useState(0);
  const [adminIdInput, setAdminIdInput] = useState('');
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [adminPasswordConfirm, setAdminPasswordConfirm] = useState('');
  const [showAdminPass, setShowAdminPass] = useState(false);

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showFirebaseAuthForm, setShowFirebaseAuthForm] = useState(false);
  const [fbEmailInput, setFbEmailInput] = useState('');
  const [fbPasswordInput, setFbPasswordInput] = useState('');
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  // One-Time Guest Group Exam Join state (strictly sessionStorage, Display Name + Room Code only)
  const [showGuestJoinForm, setShowGuestJoinForm] = useState<boolean>(Boolean(initialGroupRoomCode));
  const [guestRoomCodeInput, setGuestRoomCodeInput] = useState<string>(
    initialGroupRoomCode ? normalizeRoomCode(initialGroupRoomCode) : ''
  );
  const [guestNameInput, setGuestNameInput] = useState<string>('');
  const [guestBusy, setGuestBusy] = useState<boolean>(false);
  const [guestErrorMsg, setGuestErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (initialGroupRoomCode) {
      setGuestRoomCodeInput(normalizeRoomCode(initialGroupRoomCode));
      setShowGuestJoinForm(true);
    }
  }, [initialGroupRoomCode]);

  useEffect(() => {
    setShowRulesModal(false);
    setErrorMsg(null);
    setGuestErrorMsg(null);
  }, [routeMode]);

  useEffect(() => {
    if (!isAdminRoute) return;
    let active = true;
    setAdminInitialized(null);
    getAdminCredentialsStatus()
      .then((res) => {
        if (!active) return;
        setAdminStatusReachable(res.reachable);
        setAdminStatusNotice(res.reason ?? null);
        // SECURITY (Fail-Closed): Only allow First-Time Setup when cloud was authoritatively reached and confirmed uninitialized
        const canSetup = res.reachable && !res.initialized;
        setAdminInitialized(!canSetup);
        if (canSetup && !adminIdInput) {
          setAdminIdInput('admin');
        }
      })
      .catch(() => {
        if (!active) return;
        setAdminStatusReachable(false);
        setAdminStatusNotice(
          'Unable to verify Admin setup status right now. First-time setup is blocked until connection is restored.'
        );
        setAdminInitialized(true);
      });
    return () => {
      active = false;
    };
  }, [isAdminRoute, adminStatusCheckTick]);

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!studentIdInput.trim() || !studentPasswordInput) {
      setErrorMsg('Please enter both your Student ID and Password.');
      return;
    }

    setBusy(true);
    try {
      const res = await verifyStudentLogin(studentIdInput, studentPasswordInput);
      if (!res.ok || !res.student) {
        setErrorMsg(res.error ?? 'Invalid Student ID or Password.');
        return;
      }
      onStudentLogin(res.student, { password: studentPasswordInput });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleFirebaseGoogleSignIn = async (expectedRole: 'student' | 'admin') => {
    setErrorMsg(null);
    setBusy(true);
    try {
      const res = await signInWithFirebaseGoogle(expectedRole);
      if (!res.ok) {
        setErrorMsg(res.error ?? 'Firebase Google sign-in failed.');
        return;
      }
      if (expectedRole === 'admin' && res.adminId) {
        onAdminLogin(res.adminId, { firebaseIdToken: res.firebaseIdToken });
      } else if (expectedRole === 'student' && res.student) {
        onStudentLogin(res.student, { firebaseIdToken: res.firebaseIdToken });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleFirebaseEmailSignIn = async (
    e: React.FormEvent,
    expectedRole: 'student' | 'admin'
  ) => {
    e.preventDefault();
    setErrorMsg(null);
    setBusy(true);
    try {
      const res = await signInWithFirebaseEmailPassword(
        fbEmailInput,
        fbPasswordInput,
        expectedRole
      );
      if (!res.ok) {
        setErrorMsg(res.error ?? 'Firebase email sign-in failed.');
        return;
      }
      if (expectedRole === 'admin' && res.adminId) {
        onAdminLogin(res.adminId, { firebaseIdToken: res.firebaseIdToken });
      } else if (expectedRole === 'student' && res.student) {
        onStudentLogin(res.student, { firebaseIdToken: res.firebaseIdToken });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGuestGroupJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuestErrorMsg(null);
    const code = normalizeRoomCode(guestRoomCodeInput);
    if (!code) {
      setGuestErrorMsg('Please enter the Group Room Code shared by your Host.');
      return;
    }
    const nameCheck = validateGuestDisplayName(guestNameInput);
    if (!nameCheck.ok) {
      setGuestErrorMsg(nameCheck.error || 'Please enter a valid Display Name.');
      return;
    }

    setGuestBusy(true);
    try {
      const res = await joinGroupRoomAsGuestRemote(code, nameCheck.sanitized);
      if (!res.ok || !res.room || !res.token || !res.guestUid) {
        setGuestErrorMsg(res.error || 'Unable to join group exam room.');
        return;
      }

      const session: OneTimeGuestSession = {
        guestUid: res.guestUid,
        displayName: res.displayName || nameCheck.sanitized,
        roomId: res.room.roomId,
        roomCode: res.room.roomCode,
        token: res.token,
        joinedAtMs: Date.now(),
        consumed: false,
      };
      // Strictly stored in sessionStorage (never localStorage) and bound only to this single room
      saveOneTimeGuestSession(session);
      void trySignInEphemeralGuestFirebase().then(() => {
        const guestParticipant = res.room?.participants.find((p) => p.uid === session.guestUid);
        if (guestParticipant && res.room) {
          void syncParticipantToFirestore(res.room.roomId, guestParticipant);
        }
      });
      onGuestGroupJoin?.(session, res.room);
    } catch (err) {
      setGuestErrorMsg(err instanceof Error ? err.message : 'Network error joining group room.');
    } finally {
      setGuestBusy(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const isFirstTimeSetup = adminInitialized === false && adminStatusReachable;
    const minPassLen = isFirstTimeSetup ? 6 : 4;
    const cleanId = adminIdInput.trim();
    if (cleanId.length < 2 || adminPasswordInput.length < minPassLen) {
      setErrorMsg(
        `Enter an Admin ID (min 2 chars) and Password (min ${minPassLen} chars).`
      );
      return;
    }

    setBusy(true);
    try {
      if (!isFirstTimeSetup) {
        const res = await verifyAdminLogin(cleanId, adminPasswordInput);
        if (!res.ok || !res.adminId) {
          setErrorMsg(res.error ?? 'Invalid Admin ID or Master Password.');
          return;
        }
        onAdminLogin(res.adminId, { password: adminPasswordInput });
      } else {
        if (adminPasswordInput !== adminPasswordConfirm) {
          setErrorMsg('Master Password confirmation does not match.');
          return;
        }
        const savedId = await saveAdminCredentials(cleanId, adminPasswordInput, {
          requireUninitialized: true,
        });
        onAdminLogin(savedId, { password: adminPasswordInput });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Admin login failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-arena-backdrop text-slate-900 dark:text-slate-100 flex flex-col transition-colors">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200/90 dark:border-slate-800/80 bg-white/90 dark:bg-[#0f141d]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 sm:gap-8 px-4 py-3 sm:px-6">
          <a
            href="#top"
            onClick={(e) => e.preventDefault()}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-700 to-indigo-800 text-white shadow-xs ring-1 ring-blue-500/30"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M12 3l7 4v5c0 4.5-3 8-7 9-4-1-7-4.5-7-9V7l7-4z" />
                <path d="M9.5 12.2l1.8 1.8 3.5-3.8" stroke="#fbbf24" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              Path to CGL
            </span>
            <span className="hidden sm:inline rounded-md border border-blue-200/80 dark:border-blue-800/70 bg-blue-50/80 dark:bg-blue-950/50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-blue-700 dark:text-blue-300">
              2026 ARENA
            </span>
          </a>

          {!isAdminRoute ? (
            <nav
              aria-label="Portal overview"
              className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
            >
              <a
                href="#capabilities"
                className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Exam Capabilities
              </a>
              <a
                href="#student-access"
                className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Candidate Sign In
              </a>
            </nav>
          ) : (
            <div className="hidden md:block text-sm font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
              Admin Control Gateway
            </div>
          )}

          <div className="flex items-center gap-2 shrink-0">
            {!isAdminRoute && (
              <button
                type="button"
                onClick={() => setShowRulesModal(true)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131924] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpenText className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
                <span>Exam Policy</span>
              </button>
            )}
            <ThemeToggleButton />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 py-8 sm:px-6 lg:py-10">
        {isAdminRoute ? (
          <div className="relative overflow-hidden mx-auto w-full max-w-md rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#131924] p-7 sm:p-8 shadow-[0_12px_36px_-12px_rgba(15,23,42,0.12)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-700 via-indigo-600 to-amber-500"
            />
            <form onSubmit={handleAdminSubmit} className="space-y-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    {adminInitialized === false
                      ? 'Create Super Admin ID & Password'
                      : 'Admin Control Center'}
                  </h1>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    {adminInitialized === false
                      ? 'First-time setup: configure your Admin ID and Master Password.'
                      : 'Sign in with your Admin ID and Master Password to manage the cohort.'}
                  </p>
                </div>
              </div>

              {adminStatusNotice && (
                <div
                  role="status"
                  className="rounded-lg border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-950 dark:text-amber-200 space-y-2"
                >
                  <p>{adminStatusNotice}</p>
                  {!adminStatusReachable && (
                    <button
                      type="button"
                      onClick={() => setAdminStatusCheckTick((n) => n + 1)}
                      className="inline-flex items-center rounded-md border border-amber-300 dark:border-amber-700 bg-white dark:bg-[#131924] px-2.5 py-1 text-[11px] font-semibold text-amber-900 dark:text-amber-100 hover:bg-amber-100 dark:hover:bg-amber-900/40 cursor-pointer"
                    >
                      Retry Cloud Status Check
                    </button>
                  )}
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 dark:border-red-800/70 bg-red-50 dark:bg-red-950/40 p-3 text-sm text-red-900 dark:text-red-200"
                >
                  {errorMsg}
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-login-id"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Admin ID
                </label>
                <input
                  id="admin-login-id"
                  type="text"
                  autoComplete="username"
                  value={adminIdInput}
                  onChange={(e) => setAdminIdInput(e.target.value)}
                  placeholder="e.g., admin"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b0f17] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-login-pass"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Master Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="admin-login-pass"
                    type={showAdminPass ? 'text' : 'password'}
                    autoComplete={
                      adminInitialized === false && adminStatusReachable
                        ? 'new-password'
                        : 'current-password'
                    }
                    value={adminPasswordInput}
                    onChange={(e) => setAdminPasswordInput(e.target.value)}
                    placeholder={
                      adminInitialized === false && adminStatusReachable
                        ? 'Minimum 6 characters'
                        : 'Enter Master Password'
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b0f17] px-3.5 py-2.5 pr-10 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPass((v) => !v)}
                    aria-label={showAdminPass ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showAdminPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {adminInitialized === false && (
                <div>
                  <label
                    htmlFor="admin-login-confirm"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    Confirm Master Password
                  </label>
                  <input
                    id="admin-login-confirm"
                    type="password"
                    autoComplete="new-password"
                    value={adminPasswordConfirm}
                    onChange={(e) => setAdminPasswordConfirm(e.target.value)}
                    placeholder="Re-enter Master Password"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b0f17] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={busy || adminInitialized === null}
                className="inline-flex w-full min-h-[42px] items-center justify-center gap-2 rounded-lg bg-slate-900 dark:bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 dark:hover:bg-blue-500 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                <span>
                  {busy
                    ? 'Verifying...'
                    : adminInitialized === false
                      ? 'Save & Enter Control Center'
                      : 'Login to Admin Control Center'}
                </span>
              </button>

              {onBackToStudentHome && (
                <button
                  type="button"
                  onClick={onBackToStudentHome}
                  className="inline-flex w-full min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#192231] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Return to Student Portal</span>
                </button>
              )}

              <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleFirebaseGoogleSignIn('admin')}
                  className="inline-flex w-full min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f141d] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                  <span>Sign in with Linked Firebase Google Account</span>
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="grid w-full grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
              {/* Left Visual & Editorial Showcase */}
              <section className="order-2 lg:order-1 lg:col-span-7 flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#131924] shadow-[0_12px_36px_-14px_rgba(15,23,42,0.10)]">
                <div className="relative h-56 sm:h-68 lg:h-76 w-full overflow-hidden bg-slate-900">
                  {!heroImgFailed ? (
                    <img
                      src={heroArenaImg}
                      alt="Focused SSC CGL study desk with analytical mock performance display"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-8 text-center">
                      <span className="font-display text-lg font-semibold text-slate-200">
                        Path to CGL Assessment Arena
                      </span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b0f17] via-[#0b0f17]/70 to-[#0b0f17]/20" />
                  <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 text-white">
                    <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-white/20 bg-slate-900/70 backdrop-blur-xs px-3 py-1 text-[11px] font-semibold text-blue-100">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                      <span>SSC CGL 2026 Cohort · Tier-I &amp; Tier-II · Bilingual EN / HI</span>
                    </div>
                    <h1 className="mt-2.5 font-display text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-4xl [text-wrap:balance] drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]">
                      Precision TCS iON Mock Arena for Serious Aspirants
                    </h1>
                  </div>
                </div>

                <div id="capabilities" className="flex flex-1 flex-col justify-between p-6 sm:p-7 space-y-5">
                  <div className="space-y-4">
                    <p className="text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300 max-w-2xl">
                      Built exclusively for dedicated SSC CGL aspirants. Attempt authentic TCS iON
                      timed mocks with zero-loss resume, bilingual explanations, DEST typing, and live cohort competition.
                    </p>

                    {/* SSC CGL Pattern Quick-Spec Strip */}
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      <div className="rounded-xl border border-blue-200/70 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 px-3 py-2.5">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                          Tier-I CBT
                        </div>
                        <div className="mt-0.5 font-mono text-xs font-bold text-slate-900 dark:text-white">
                          100 Qs · 60m
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">+2.0 / -0.50</div>
                      </div>
                      <div className="rounded-xl border border-emerald-200/70 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-3 py-2.5">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                          Tier-II Mains
                        </div>
                        <div className="mt-0.5 font-mono text-xs font-bold text-slate-900 dark:text-white">
                          Sec I–III · +3/-1
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">Module Timers</div>
                      </div>
                      <div className="rounded-xl border border-amber-200/70 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 px-3 py-2.5">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400">
                          3-Level Syllabus
                        </div>
                        <div className="mt-0.5 font-mono text-xs font-bold text-slate-900 dark:text-white">
                          135+ Topics
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">Notes + Drill</div>
                      </div>
                      <div className="rounded-xl border border-indigo-200/70 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/30 px-3 py-2.5">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                          Group &amp; DEST
                        </div>
                        <div className="mt-0.5 font-mono text-xs font-bold text-slate-900 dark:text-white">
                          Live WS · 2000 KD
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">Real Rank Board</div>
                      </div>
                    </div>
                  </div>

                  <dl className="grid grid-cols-1 gap-4 border-t border-slate-200 dark:border-slate-800 pt-5 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-200/70 dark:border-slate-800/90 bg-slate-50/60 dark:bg-[#0f141d] p-3.5">
                      <dt className="text-sm font-semibold text-slate-900 dark:text-white">
                        Zero-Loss Test Resume
                      </dt>
                      <dd className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        Every answer, review flag, and remaining second saves continuously so mocks resume cleanly.
                      </dd>
                    </div>
                    <div className="rounded-xl border border-slate-200/70 dark:border-slate-800/90 bg-slate-50/60 dark:bg-[#0f141d] p-3.5">
                      <dt className="text-sm font-semibold text-slate-900 dark:text-white">
                        Strict &gt;80% XP &amp; Revision Vault
                      </dt>
                      <dd className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        Solve strictly over 80% of questions to unlock XP; wrong or skipped items auto-route to your Vault.
                      </dd>
                    </div>
                    <div className="rounded-xl border border-slate-200/70 dark:border-slate-800/90 bg-slate-50/60 dark:bg-[#0f141d] p-3.5">
                      <dt className="text-sm font-semibold text-slate-900 dark:text-white">
                        Camera-Verified Full Mocks
                      </dt>
                      <dd className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        Full Tier-I/II simulations track tab focus and include built-in Rough Pad &amp; Scientific Calculator.
                      </dd>
                    </div>
                    <div className="rounded-xl border border-slate-200/70 dark:border-slate-800/90 bg-slate-50/60 dark:bg-[#0f141d] p-3.5">
                      <dt className="text-sm font-semibold text-slate-900 dark:text-white">
                        Dream Post Cut-Off Tracker
                      </dt>
                      <dd className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        Benchmark every score against ASO in MEA, ITI, Excise Inspector &amp; CSS UR cut-offs.
                      </dd>
                    </div>
                  </dl>
                </div>
              </section>

              {/* Right Student Sign-In Terminal */}
              <section
                id="student-access"
                className="relative overflow-hidden order-1 lg:order-2 lg:col-span-5 flex flex-col justify-center rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#131924] p-6 sm:p-8 shadow-[0_12px_36px_-12px_rgba(15,23,42,0.12)]"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-700 via-indigo-600 to-emerald-500"
                />
                <div className="space-y-6">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400">
                      <Lock className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                        Candidate Sign In
                      </h2>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                        Enter your assigned cohort Student ID and personal password.
                      </p>
                    </div>
                  </div>

                  {errorMsg && (
                    <div
                      role="alert"
                      className="rounded-lg border border-red-200 dark:border-red-800/70 bg-red-50 dark:bg-red-950/40 p-3 text-sm text-red-900 dark:text-red-200"
                    >
                      {errorMsg}
                    </div>
                  )}

                  <form onSubmit={handleStudentSubmit} className="space-y-4">
                    <div>
                      <label
                        htmlFor="student-login-id"
                        className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                      >
                        Student Login ID
                      </label>
                      <input
                        id="student-login-id"
                        type="text"
                        autoComplete="username"
                        value={studentIdInput}
                        onChange={(e) => setStudentIdInput(e.target.value)}
                        placeholder="e.g., student1 or rahul_cgl"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b0f17] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="student-login-pass"
                        className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                      >
                        Personal Password
                      </label>
                      <div className="relative mt-1.5">
                        <input
                          id="student-login-pass"
                          type={showStudentPass ? 'text' : 'password'}
                          autoComplete="current-password"
                          value={studentPasswordInput}
                          onChange={(e) => setStudentPasswordInput(e.target.value)}
                          placeholder="Enter your password"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b0f17] px-3.5 py-2.5 pr-10 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowStudentPass((v) => !v)}
                          aria-label={showStudentPass ? 'Hide password' : 'Show password'}
                          className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                        >
                          {showStudentPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full min-h-[44px] rounded-xl bg-blue-700 hover:bg-blue-800 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-700/25 disabled:opacity-50 transition-all cursor-pointer"
                    >
                      {busy ? 'Checking Credentials...' : 'Enter Student Dashboard'}
                    </button>
                  </form>

                  {/* Optional Backward-Compatible Firebase Auth Sign-In (Preserves Canonical Student UID) */}
                  <div className="border-t border-slate-200 dark:border-slate-800 pt-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        Linked Firebase Account (Optional)
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowFirebaseAuthForm((v) => !v)}
                        className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        {showFirebaseAuthForm ? 'Hide Firebase Sign-In' : 'Use Google / Email'}
                      </button>
                    </div>
                    {showFirebaseAuthForm && (
                      <div className="space-y-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0f141d] p-3">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleFirebaseGoogleSignIn('student')}
                          className="w-full min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131924] px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                        >
                          Continue with Google (Mapped UID)
                        </button>
                        <form
                          onSubmit={(e) => void handleFirebaseEmailSignIn(e, 'student')}
                          className="space-y-2"
                        >
                          <input
                            type="email"
                            value={fbEmailInput}
                            onChange={(e) => setFbEmailInput(e.target.value)}
                            placeholder="Linked Firebase Email"
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b0f17] px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                          />
                          <input
                            type="password"
                            value={fbPasswordInput}
                            onChange={(e) => setFbPasswordInput(e.target.value)}
                            placeholder="Firebase Password"
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b0f17] px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                          />
                          <button
                            type="submit"
                            disabled={busy}
                            className="w-full min-h-[34px] rounded-lg bg-slate-900 dark:bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                          >
                            Sign In with Firebase Email
                          </button>
                        </form>
                      </div>
                    )}
                  </div>

                  {/* One-Time Temporary Guest Join for Group Exams (No Signup / No Persistent Account) */}
                  {onGuestGroupJoin && (
                    <div
                      className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3"
                      data-testid="guest-group-join-section"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                          <Users className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Invited to a Group Exam?</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowGuestJoinForm((v) => !v)}
                          data-testid="toggle-guest-join-btn"
                          className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          {showGuestJoinForm ? 'Hide Guest Join' : 'Join as One-Time Guest'}
                        </button>
                      </div>

                      {showGuestJoinForm && (
                        <form
                          onSubmit={(e) => void handleGuestGroupJoinSubmit(e)}
                          className="space-y-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-3.5"
                          data-testid="guest-join-form"
                        >
                          <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                            No account or signup required. Enter your <strong>Display Name</strong> and room code for single-use access to this Group Exam room only.
                          </p>
                          {guestErrorMsg && (
                            <div
                              role="alert"
                              className="rounded-md border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-2.5 py-2 text-xs text-red-800 dark:text-red-200"
                            >
                              {guestErrorMsg}
                            </div>
                          )}
                          <div>
                            <label
                              htmlFor="guest-room-code"
                              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                            >
                              Group Room Code
                            </label>
                            <input
                              id="guest-room-code"
                              type="text"
                              value={guestRoomCodeInput}
                              onChange={(e) => setGuestRoomCodeInput(e.target.value.toUpperCase())}
                              placeholder="e.g., K7M2-P9Q4"
                              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b0f17] px-3 py-2 font-mono text-xs uppercase tracking-wider text-slate-900 dark:text-slate-100"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="guest-display-name"
                              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                            >
                              Your Display Name
                            </label>
                            <input
                              id="guest-display-name"
                              type="text"
                              value={guestNameInput}
                              onChange={(e) => setGuestNameInput(e.target.value)}
                              placeholder="e.g., Rohan Sharma"
                              maxLength={32}
                              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b0f17] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                            />
                          </div>
                          <button
                            type="submit"
                            disabled={guestBusy}
                            data-testid="guest-join-submit-btn"
                            className="w-full min-h-[38px] rounded-lg bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 transition-colors cursor-pointer"
                          >
                            {guestBusy ? 'Joining Room...' : 'Join Group Exam Lobby'}
                          </button>
                        </form>
                      )}
                    </div>
                  )}

                  <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-2 text-xs text-slate-500 dark:text-slate-400">
                    <p>Invite-only access · Tab switching stays signed in; auto-logout triggers if offline continuously for 60 seconds.</p>
                    <button
                      type="button"
                      onClick={() => setShowRulesModal(true)}
                      className="inline-flex items-center gap-1.5 font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      <BookOpenText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Read Rules, XP Formula &amp; Camera Policy</span>
                    </button>
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}
      </main>

      {showRulesModal && (
        <Suspense fallback={null}>
          <RulesGuideModal
            onClose={() => setShowRulesModal(false)}
            scoringConfig={scoringConfig}
          />
        </Suspense>
      )}
    </div>
  );
};
