import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenText,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import heroArenaImg from '../assets/images/hero_cgl_studio_1796466044985.jpg';
import {
  getAdminCredentialsStatus,
  saveAdminCredentials,
  verifyAdminLogin,
  verifyStudentLogin,
} from '../lib/firestoreService';
import type { ScoringConfig, StudentProfile } from '../types/exam';
import { isGatewayFallbackStatus, joinGroupRoomAsGuestRemote } from '../storage/groupTestClient';
import {
  joinGroupRoomByCodeInFirestore,
  syncParticipantToFirestore,
  trySignInEphemeralGuestFirebase,
} from '../lib/groupRoomFirestore';
import { normalizeRoomCode, type GroupRoomDoc } from '../utils/groupTestEngine';
import {
  saveOneTimeGuestSession,
  validateGuestDisplayName,
  type OneTimeGuestSession,
} from '../utils/guestSession';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';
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
  const studentPasswordRef = useRef<HTMLInputElement>(null);

  const [adminInitialized, setAdminInitialized] = useState<boolean | null>(null);
  const [adminStatusReachable, setAdminStatusReachable] = useState<boolean>(true);
  const [adminStatusNotice, setAdminStatusNotice] = useState<string | null>(null);
  const [adminStatusCheckTick, setAdminStatusCheckTick] = useState(0);
  const [adminIdInput, setAdminIdInput] = useState('');
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [adminPasswordConfirm, setAdminPasswordConfirm] = useState('');
  const [showAdminPass, setShowAdminPass] = useState(false);
  const adminPasswordRef = useRef<HTMLInputElement>(null);

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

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
      let joinedRoom = res.ok ? res.room : undefined;
      let guestUid = res.guestUid;
      let guestToken = res.token;
      let resolvedName = res.displayName || nameCheck.sanitized;
      let joinedViaFirestore = false;

      if ((!joinedRoom || !guestToken || !guestUid) && isGatewayFallbackStatus(res.statusCode)) {
        const fallbackUid = `guest_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
        const fsJoin = await joinGroupRoomByCodeInFirestore({
          roomCode: code,
          actorUid: fallbackUid,
          displayName: nameCheck.sanitized,
          isGuest: true,
        });
        if (fsJoin.ok && fsJoin.room) {
          joinedRoom = fsJoin.room;
          guestUid = fallbackUid;
          guestToken = 'firestore_guest';
          resolvedName = nameCheck.sanitized;
          joinedViaFirestore = true;
        } else {
          setGuestErrorMsg(fsJoin.error || res.error || 'Unable to join group exam room.');
          return;
        }
      }

      if (!joinedRoom || !guestToken || !guestUid) {
        setGuestErrorMsg(res.error || 'Unable to join group exam room.');
        return;
      }

      const session: OneTimeGuestSession = {
        guestUid,
        displayName: resolvedName,
        roomId: joinedRoom.roomId,
        roomCode: joinedRoom.roomCode,
        token: guestToken,
        joinedAtMs: Date.now(),
        consumed: false,
      };
      saveOneTimeGuestSession(session);
      if (!joinedViaFirestore) {
        void trySignInEphemeralGuestFirebase().then(() => {
          const guestParticipant = joinedRoom?.participants.find((p) => p.uid === session.guestUid);
          if (guestParticipant && joinedRoom) {
            void syncParticipantToFirestore(joinedRoom.roomId, guestParticipant);
          }
        });
      }
      onGuestGroupJoin?.(session, joinedRoom);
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
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-arena-backdrop text-slate-950 dark:text-slate-100 flex flex-col transition-colors">
      {/* Clean Top Bar */}
      <header className="sticky top-0 z-20 shrink-0 border-b border-slate-200/80 dark:border-white/[0.08] bg-white/85 dark:bg-[#080b12]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
          <a
            href="#top"
            onClick={(e) => e.preventDefault()}
            className="flex items-center whitespace-nowrap shrink-0"
          >
            <BrandLogo size="md" />
          </a>

          {isAdminRoute && (
            <div className="hidden md:block font-mono text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400 whitespace-nowrap">
              Admin Control Gateway
            </div>
          )}

          <div className="flex items-center gap-2 shrink-0">
            {!isAdminRoute && (
              <button
                type="button"
                onClick={() => setShowRulesModal(true)}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-[#141c2c] px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.08] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpenText className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                <span>Exam Policy</span>
              </button>
            )}
            <PWAInstallButton />
            <ThemeToggleButton />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 py-4 sm:px-6 lg:py-4 min-h-0">
        {isAdminRoute ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="studio-surface relative overflow-hidden mx-auto w-full max-w-md rounded-2xl p-6 sm:p-7"
          >
            <form onSubmit={handleAdminSubmit} className="space-y-4">
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-950 dark:bg-blue-500/15 text-white dark:text-blue-400 dark:ring-1 dark:ring-blue-400/25">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">
                    {adminInitialized === false
                      ? 'Create Super Admin'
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
                  className="rounded-xl border border-amber-200/90 dark:border-amber-500/30 bg-amber-50/80 dark:bg-amber-500/10 p-3 text-xs text-amber-950 dark:text-amber-200 space-y-2"
                >
                  <p>{adminStatusNotice}</p>
                  {!adminStatusReachable && (
                    <button
                      type="button"
                      onClick={() => setAdminStatusCheckTick((n) => n + 1)}
                      className="inline-flex items-center rounded-lg border border-amber-300 dark:border-amber-500/40 bg-white dark:bg-[#0f1522] px-2.5 py-1 text-[11px] font-semibold text-amber-900 dark:text-amber-100 hover:bg-amber-100 dark:hover:bg-amber-500/20 cursor-pointer"
                    >
                      Retry Cloud Status Check
                    </button>
                  )}
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-3 text-sm text-rose-900 dark:text-rose-200"
                >
                  {errorMsg}
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-login-id"
                  className="block text-xs font-semibold uppercase tracking-[0.06em] text-slate-600 dark:text-slate-300"
                >
                  Admin ID
                </label>
                <input
                  id="admin-login-id"
                  type="text"
                  autoComplete="username"
                  value={adminIdInput}
                  onChange={(e) => setAdminIdInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && adminIdInput.trim().length > 0) {
                      e.preventDefault();
                      adminPasswordRef.current?.focus();
                    }
                  }}
                  placeholder="e.g., admin"
                  className="studio-input mt-1.5 w-full rounded-xl border border-slate-200/90 dark:border-white/[0.12] bg-slate-50/60 dark:bg-[#080b12] px-3.5 py-2.5 text-sm text-slate-950 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#0c111c] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-login-pass"
                  className="block text-xs font-semibold uppercase tracking-[0.06em] text-slate-600 dark:text-slate-300"
                >
                  Master Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    ref={adminPasswordRef}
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
                    className="studio-input w-full rounded-xl border border-slate-200/90 dark:border-white/[0.12] bg-slate-50/60 dark:bg-[#080b12] px-3.5 py-2.5 pr-10 text-sm text-slate-950 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#0c111c] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPass((v) => !v)}
                    aria-label={showAdminPass ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showAdminPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {adminInitialized === false && (
                <div>
                  <label
                    htmlFor="admin-login-confirm"
                    className="block text-xs font-semibold uppercase tracking-[0.06em] text-slate-600 dark:text-slate-300"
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
                    className="studio-input mt-1.5 w-full rounded-xl border border-slate-200/90 dark:border-white/[0.12] bg-slate-50/60 dark:bg-[#080b12] px-3.5 py-2.5 text-sm text-slate-950 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#0c111c] focus:outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={busy || adminInitialized === null}
                className="btn-cta-sheen inline-flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(15,23,42,0.45)] dark:shadow-[0_10px_28px_-10px_rgba(37,99,235,0.55)] active:scale-[0.985] disabled:opacity-50 transition-all cursor-pointer"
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
                  className="inline-flex w-full min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 dark:border-white/[0.1] bg-slate-50/80 dark:bg-white/[0.04] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Return to Student Portal</span>
                </button>
              )}
            </form>
          </motion.div>
        ) : (
          <div className="grid w-full grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch lg:max-h-[calc(100vh-88px)]">
            {/* Left Visual & Editorial Showcase */}
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
              className="studio-surface group order-2 lg:order-1 lg:col-span-7 flex flex-col overflow-hidden rounded-2xl"
            >
              <div className="relative flex min-h-[200px] sm:min-h-[228px] lg:min-h-[235px] w-full flex-col justify-end overflow-hidden bg-[#080b12]">
                {!heroImgFailed ? (
                  <img
                    src={heroArenaImg}
                    alt="Minimalist evening study desk with warm architectural lighting and focused exam workspace"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="absolute inset-0 flex h-full w-full items-center justify-center bg-gradient-to-br from-[#080b12] via-[#0f172a] to-[#080b12] p-6 text-center">
                    <span className="font-display text-lg font-semibold text-slate-200">
                      Path to CGL Assessment Arena
                    </span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#080b12] via-[#080b12]/65 to-[#080b12]/15" />
                <div className="absolute inset-0 bg-gradient-to-r from-[#080b12]/70 via-transparent to-transparent" />
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
                  className="relative z-10 p-5 sm:p-6 text-white"
                >
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-300/95">
                    SSC CGL 2026 · Tier-I &amp; Tier-II · EN / HI
                  </p>
                  <h1 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-[32px] lg:leading-[1.1] [text-wrap:balance] text-white">
                    Precision TCS iON Mock Arena for Serious Aspirants
                  </h1>
                  <p className="mt-2 max-w-xl text-xs sm:text-[13px] leading-relaxed text-slate-200/90">
                    Attempt timed Tier-I and Tier-II simulations with zero-loss resume, bilingual explanations, DEST typing, and live cohort competition.
                  </p>
                </motion.div>
              </div>

              {/* Unboxed Architectural Telemetry Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 border-y border-slate-200/80 dark:border-white/[0.08] bg-slate-50/75 dark:bg-[#0b101b] divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 dark:divide-white/[0.08]">
                <div className="px-4 py-2.5 sm:px-4">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.11em] text-blue-700 dark:text-blue-400">
                    Tier-I CBT
                  </div>
                  <div className="mt-0.5 font-mono text-xs sm:text-sm font-bold text-slate-950 dark:text-white tabular-nums whitespace-nowrap">
                    100 Qs · 60m
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    +2.0 / -0.50
                  </div>
                </div>
                <div className="px-4 py-2.5 sm:px-4 border-l border-slate-200/80 dark:border-white/[0.08] sm:border-l-0">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.11em] text-emerald-700 dark:text-emerald-400">
                    Tier-II Mains
                  </div>
                  <div className="mt-0.5 font-mono text-xs sm:text-sm font-bold text-slate-950 dark:text-white tabular-nums whitespace-nowrap">
                    Sec I–III
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    +3/-1 · Timers
                  </div>
                </div>
                <div className="px-4 py-2.5 sm:px-4">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.11em] text-amber-700 dark:text-amber-400">
                    4-Level Syllabus
                  </div>
                  <div className="mt-0.5 font-mono text-xs sm:text-sm font-bold text-slate-950 dark:text-white tabular-nums whitespace-nowrap">
                    235+ Topics
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    1,200+ Subtopics
                  </div>
                </div>
                <div className="px-4 py-2.5 sm:px-4 border-l border-slate-200/80 dark:border-white/[0.08] sm:border-l-0">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.11em] text-slate-600 dark:text-slate-300">
                    Group &amp; DEST
                  </div>
                  <div className="mt-0.5 font-mono text-xs sm:text-sm font-bold text-slate-950 dark:text-white tabular-nums whitespace-nowrap">
                    Live · 1–5 Min
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    Real Rank Board
                  </div>
                </div>
              </div>

              {/* Clean Hairline-Divided Capability Grid */}
              <div id="capabilities" className="flex flex-1 flex-col justify-center p-4 sm:p-5">
                <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                  <div className="group/cap flex items-start gap-3 rounded-xl p-1.5 -m-1.5 transition-colors hover:bg-slate-50/90 dark:hover:bg-white/[0.025]">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 transition-transform duration-200 group-hover/cap:scale-105">
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                    <div>
                      <dt className="font-display text-xs sm:text-sm font-bold text-slate-950 dark:text-white">
                        Zero-Loss Test Resume
                      </dt>
                      <dd className="mt-0.5 text-[11px] leading-snug text-slate-600 dark:text-slate-400">
                        Every answer, review flag, and remaining second saves continuously so mocks resume cleanly.
                      </dd>
                    </div>
                  </div>
                  <div className="group/cap flex items-start gap-3 rounded-xl p-1.5 -m-1.5 transition-colors hover:bg-slate-50/90 dark:hover:bg-white/[0.025]">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-400 transition-transform duration-200 group-hover/cap:scale-105">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                    <div>
                      <dt className="font-display text-xs sm:text-sm font-bold text-slate-950 dark:text-white">
                        ≥60% Completion &amp; Revision Vault
                      </dt>
                      <dd className="mt-0.5 text-[11px] leading-snug text-slate-600 dark:text-slate-400">
                        Score at least 60% correct answers to complete tests &amp; unlock XP; mistakes route to Vault.
                      </dd>
                    </div>
                  </div>
                  <div className="group/cap flex items-start gap-3 rounded-xl p-1.5 -m-1.5 transition-colors hover:bg-slate-50/90 dark:hover:bg-white/[0.025]">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 transition-transform duration-200 group-hover/cap:scale-105">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                    <div>
                      <dt className="font-display text-xs sm:text-sm font-bold text-slate-950 dark:text-white">
                        Tier-Separated Full Mocks
                      </dt>
                      <dd className="mt-0.5 text-[11px] leading-snug text-slate-600 dark:text-slate-400">
                        Dedicated Tier-I &amp; Tier-II CBT simulations with built-in Rough Pad &amp; Calculator.
                      </dd>
                    </div>
                  </div>
                  <div className="group/cap flex items-start gap-3 rounded-xl p-1.5 -m-1.5 transition-colors hover:bg-slate-50/90 dark:hover:bg-white/[0.025]">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 transition-transform duration-200 group-hover/cap:scale-105">
                      <Target className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                    <div>
                      <dt className="font-display text-xs sm:text-sm font-bold text-slate-950 dark:text-white">
                        Dream Post Cut-Off Tracker
                      </dt>
                      <dd className="mt-0.5 text-[11px] leading-snug text-slate-600 dark:text-slate-400">
                        Benchmark every score against ASO in MEA, ITI, Excise Inspector &amp; CSS UR cut-offs.
                      </dd>
                    </div>
                  </div>
                </dl>
              </div>
            </motion.section>

            {/* Right Student Sign-In Terminal */}
            <motion.section
              id="student-access"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.34, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="studio-surface order-1 lg:order-2 lg:col-span-5 flex flex-col justify-center rounded-2xl p-5 sm:p-6 overflow-y-auto no-scrollbar"
            >
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-950 dark:bg-blue-500/15 text-white dark:text-blue-400 dark:ring-1 dark:ring-blue-400/25 shadow-xs">
                    <Lock className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-blue-700 dark:text-blue-400">
                      Private Cohort Access
                    </p>
                    <h2 className="mt-0.5 font-display text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">
                      Candidate Sign In
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      Enter your assigned cohort Student ID and personal password.
                    </p>
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {errorMsg && (
                    <motion.div
                      key="student-auth-error"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18 }}
                      role="alert"
                      className="rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-3 text-xs sm:text-sm text-rose-900 dark:text-rose-200"
                    >
                      {errorMsg}
                    </motion.div>
                  )}
                </AnimatePresence>

                <form onSubmit={handleStudentSubmit} className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="student-login-id"
                      className="block text-xs font-semibold uppercase tracking-[0.06em] text-slate-600 dark:text-slate-300"
                    >
                      Student Login ID
                    </label>
                    <input
                      id="student-login-id"
                      type="text"
                      autoComplete="username"
                      value={studentIdInput}
                      onChange={(e) => setStudentIdInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          studentPasswordRef.current?.focus();
                        }
                      }}
                      placeholder="e.g., student1 or rahul_cgl"
                      className="studio-input mt-1 w-full rounded-xl border border-slate-200/90 dark:border-white/[0.12] bg-slate-50/60 dark:bg-[#080b12] px-3.5 py-2.5 text-sm text-slate-950 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#0c111c] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="student-login-pass"
                      className="block text-xs font-semibold uppercase tracking-[0.06em] text-slate-600 dark:text-slate-300"
                    >
                      Personal Password
                    </label>
                    <div className="relative mt-1">
                      <input
                        ref={studentPasswordRef}
                        id="student-login-pass"
                        type={showStudentPass ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={studentPasswordInput}
                        onChange={(e) => setStudentPasswordInput(e.target.value)}
                        placeholder="Enter your password"
                        className="studio-input w-full rounded-xl border border-slate-200/90 dark:border-white/[0.12] bg-slate-50/60 dark:bg-[#080b12] px-3.5 py-2.5 pr-10 text-sm text-slate-950 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#0c111c] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowStudentPass((v) => !v)}
                        aria-label={showStudentPass ? 'Hide password' : 'Show password'}
                        className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                      >
                        {showStudentPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="btn-cta-sheen group inline-flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 px-5 py-2.5 text-sm font-semibold text-white shadow-[0_12px_28px_-10px_rgba(15,23,42,0.48)] dark:shadow-[0_12px_30px_-10px_rgba(37,99,235,0.58)] active:scale-[0.985] disabled:opacity-50 transition-all cursor-pointer"
                  >
                    <span>{busy ? 'Checking Credentials...' : 'Enter Student Dashboard'}</span>
                    {!busy && (
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </form>

                {/* One-Time Temporary Guest Join for Group Exams (No Signup / No Persistent Account) */}
                {onGuestGroupJoin && (
                  <div
                    className="border-t border-slate-200/80 dark:border-white/[0.08] pt-3 space-y-2.5"
                    data-testid="guest-group-join-section"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Group Exam Invite?</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowGuestJoinForm((v) => !v)}
                        data-testid="toggle-guest-join-btn"
                        className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {showGuestJoinForm ? 'Hide Guest Join' : 'Join as One-Time Guest'}
                      </button>
                    </div>

                    <AnimatePresence initial={false}>
                      {showGuestJoinForm && (
                        <motion.form
                          key="guest-join-drawer"
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                          onSubmit={(e) => void handleGuestGroupJoinSubmit(e)}
                          className="space-y-2.5 rounded-xl border border-emerald-200/90 dark:border-emerald-500/25 bg-emerald-50/50 dark:bg-emerald-500/[0.07] p-3"
                          data-testid="guest-join-form"
                        >
                          <p className="text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                            No account needed. Enter your <strong>Display Name</strong> and room code for single-use Group Exam access.
                          </p>
                          {guestErrorMsg && (
                            <div
                              role="alert"
                              className="rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-2.5 py-1.5 text-xs text-rose-800 dark:text-rose-200"
                            >
                              {guestErrorMsg}
                            </div>
                          )}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label
                                htmlFor="guest-room-code"
                                className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300"
                              >
                                Room Code
                              </label>
                              <input
                                id="guest-room-code"
                                type="text"
                                value={guestRoomCodeInput}
                                onChange={(e) => setGuestRoomCodeInput(e.target.value.toUpperCase())}
                                placeholder="e.g., K7M2-P9Q4"
                                className="studio-input mt-1 w-full rounded-lg border border-slate-200/90 dark:border-white/[0.12] bg-white dark:bg-[#080b12] px-2.5 py-1.5 font-mono text-xs uppercase tracking-wider text-slate-950 dark:text-slate-100 focus:outline-none"
                              />
                            </div>
                            <div>
                              <label
                                htmlFor="guest-display-name"
                                className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300"
                              >
                                Display Name
                              </label>
                              <input
                                id="guest-display-name"
                                type="text"
                                value={guestNameInput}
                                onChange={(e) => setGuestNameInput(e.target.value)}
                                placeholder="e.g., Rohan Sharma"
                                maxLength={32}
                                className="studio-input mt-1 w-full rounded-lg border border-slate-200/90 dark:border-white/[0.12] bg-white dark:bg-[#080b12] px-2.5 py-1.5 text-xs text-slate-950 dark:text-slate-100 focus:outline-none"
                              />
                            </div>
                          </div>
                          <button
                            type="submit"
                            disabled={guestBusy}
                            data-testid="guest-join-submit-btn"
                            className="w-full min-h-[34px] rounded-lg bg-emerald-700 hover:bg-emerald-800 px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50 transition-colors cursor-pointer"
                          >
                            {guestBusy ? 'Joining Room...' : 'Join Group Exam Lobby'}
                          </button>
                        </motion.form>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                <div className="border-t border-slate-200/80 dark:border-white/[0.08] pt-3 space-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <p className="leading-snug">
                    Invite-only access · Tab switching stays signed in; auto-logout triggers if offline continuously for 60 seconds.
                  </p>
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
            </motion.section>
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
