import test, { after, before, beforeEach } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

const PROJECT_ID = 'total-reflector-plkqp';
const DRAFT_RULES_PATH = path.resolve(process.cwd(), 'DRAFT_firestore.rules');
const HOST_PORT = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
const [EMU_HOST, EMU_PORT_STR] = HOST_PORT.split(':');
const EMU_PORT = Number(EMU_PORT_STR || 8080);

const LINKED_DAMINI_AUTH_UID = 'fb_google_damini_991';
const LINKED_DAMINI_APP_UID = 'damini_01';
const LINKED_DEMO_AUTH_UID = 'fb_email_demo_772';
const LINKED_DEMO_APP_UID = 'demo_123';
const ADMIN_CLAIM_AUTH_UID = 'fb_admin_claim_1';
const ADMIN_GRANT_AUTH_UID = 'fb_admin_grant_2';
const ANON_GUEST_UID = 'anon_guest_551';
const HARDCODED_EMAIL_SPOOF_UID = 'fb_legacy_email_only';

let testEnv: RulesTestEnvironment;

function nonAnonOpts(extra?: Record<string, unknown>) {
  return {
    firebase: { sign_in_provider: 'google.com' as const },
    email_verified: true,
    ...extra,
  };
}

function anonOpts() {
  return {
    provider_id: 'anonymous' as const,
    firebase: { sign_in_provider: 'anonymous' as const },
  };
}

async function seedBaselineData() {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const now = serverTimestamp();

    await setDoc(doc(db, 'admins', ADMIN_GRANT_AUTH_UID), {
      authUid: ADMIN_GRANT_AUTH_UID,
      adminId: 'admin',
      active: true,
      email: 'ops@pathtocgl.local',
      updatedAt: now,
    });

    await setDoc(doc(db, 'authIdentities', LINKED_DAMINI_AUTH_UID), {
      authUid: LINKED_DAMINI_AUTH_UID,
      appUid: LINKED_DAMINI_APP_UID,
      role: 'student',
      active: true,
      email: 'damini@pathtocgl.local',
      updatedAt: now,
    });

    await setDoc(doc(db, 'authIdentities', LINKED_DEMO_AUTH_UID), {
      authUid: LINKED_DEMO_AUTH_UID,
      appUid: LINKED_DEMO_APP_UID,
      role: 'student',
      active: true,
      email: 'demo@pathtocgl.local',
      updatedAt: now,
    });

    await setDoc(doc(db, 'settings', 'adminCredentials'), {
      adminId: 'admin',
      passwordHash: 'pbkdf2_v1$salt123456$hashvalue0123456789abcdef',
      credentialUpdatedAtMs: 1700000000000,
      updatedAt: now,
    });

    await setDoc(doc(db, 'settings', 'scoring'), {
      pointsPerCorrect: 2,
      negativeMarks: 0.5,
      xpAttemptBase: 10,
      xpPerCorrect: 2,
      xpAccuracyThreshold: 80,
      xpAccuracyBonus: 25,
      updatedAt: now,
    });

    await setDoc(doc(db, 'vipInvites', LINKED_DAMINI_APP_UID), {
      loginId: 'damini_cgl',
      displayName: 'Damini',
      targetPost: 'ASO in MEA',
      slotNumber: 1,
      active: true,
      passwordHash: 'pbkdf2_v1$salt123456$studenthash0123456789ab',
      createdAt: now,
      updatedAt: now,
    });

    await setDoc(doc(db, 'students', LINKED_DAMINI_APP_UID), {
      uid: LINKED_DAMINI_APP_UID,
      loginId: 'damini_cgl',
      displayName: 'Damini',
      targetPost: 'ASO in MEA',
      slotNumber: 1,
      cohortId: 'ssc_cgl_vip',
      createdAt: now,
      updatedAt: now,
    });

    await setDoc(doc(db, 'students', LINKED_DEMO_APP_UID), {
      uid: LINKED_DEMO_APP_UID,
      loginId: 'demo_user',
      displayName: 'Demo Aspirant',
      targetPost: 'Income Tax Inspector',
      slotNumber: 2,
      cohortId: 'ssc_cgl_vip',
      createdAt: now,
      updatedAt: now,
    });

    await setDoc(doc(db, 'students', 'admin_preview'), {
      uid: 'admin_preview',
      loginId: 'admin_preview',
      displayName: 'Admin Preview',
      targetPost: 'ASO in MEA',
      slotNumber: 1,
      cohortId: 'ssc_cgl_vip',
      createdAt: now,
      updatedAt: now,
    });

    await setDoc(doc(db, 'leaderboard', LINKED_DAMINI_APP_UID), {
      uid: LINKED_DAMINI_APP_UID,
      displayName: 'Damini',
      targetPost: 'ASO in MEA',
      cohortId: 'ssc_cgl_vip',
      totalXp: 500,
      testsAttempted: 2,
      bestScore: 140,
      avgAccuracy: 82,
      totalTimeSec: 3600,
      updatedAt: now,
    });

    await setDoc(doc(db, 'questions', 'q_seed_1'), {
      subject: 'quant',
      topic: 'Percentage',
      difficulty: 'easy',
      source: 'PYQ',
      questionEn: 'What is 25% of 200?',
      optionsEn: ['25', '50', '75', '100'],
      correctIndex: 1,
      createdBy: 'admin',
      createdAt: now,
      updatedAt: now,
    });

    await setDoc(doc(db, 'tests', 't_pub_1'), {
      title: 'Tier-I Practice 1',
      subjectScope: 'full',
      durationMinutes: 60,
      positiveMarks: 2,
      negativeMarks: 0.5,
      questionIds: ['q_seed_1'],
      questionCount: 1,
      published: true,
      createdBy: 'admin',
      createdAt: now,
      updatedAt: now,
    });

    await setDoc(doc(db, 'tests', 't_draft_demo'), {
      title: 'Demo Private Custom Test',
      subjectScope: 'quant',
      durationMinutes: 15,
      positiveMarks: 2,
      negativeMarks: 0.5,
      questionIds: ['q_seed_1'],
      questionCount: 1,
      published: false,
      createdBy: LINKED_DEMO_APP_UID,
      createdAt: now,
      updatedAt: now,
    });

    await setDoc(doc(db, 'attempts', 'att_demo_1'), {
      uid: LINKED_DEMO_APP_UID,
      studentName: 'Demo Aspirant',
      testId: 't_pub_1',
      testTitle: 'Tier-I Practice 1',
      subjectScope: 'full',
      score: 2,
      maxScore: 2,
      accuracy: 100,
      correctCount: 1,
      wrongCount: 0,
      skippedCount: 0,
      totalTimeSec: 20,
      xpEarned: 37,
      sectionStats: {},
      createdAt: now,
    });

    await setDoc(doc(db, 'supportTickets', 'tkt_damini_1'), {
      uid: LINKED_DAMINI_APP_UID,
      loginId: 'damini_cgl',
      studentName: 'Damini',
      targetPost: 'ASO in MEA',
      subject: 'Syllabus doubt',
      message: 'Please clarify Tier-II Computer qualifying marks.',
      status: 'open',
      resolutionNotified: false,
      resolutionAcked: false,
      createdAtMs: 1700000000000,
      resolvedAtMs: 0,
      createdAt: now,
      updatedAt: now,
    });

    await setDoc(doc(db, 'groupRooms', 'grp_room_1'), {
      roomId: 'grp_room_1',
      roomCode: 'ABCD-1234',
      hostUid: LINKED_DAMINI_APP_UID,
      hostName: 'Damini',
      title: 'Friends Quant Sprint',
      mode: 'live',
      status: 'waiting',
      durationMinutes: 20,
      questionCount: 10,
      positiveMarks: 2,
      negativeMarks: 0.5,
      maxParticipants: 4,
      createdAtMs: 1700000000000,
      expiresAtMs: 1700003600000,
      updatedAtMs: 1700000000000,
      createdAt: now,
      updatedAt: now,
    });

    await setDoc(doc(db, 'groupRooms', 'grp_room_1', 'participants', LINKED_DAMINI_APP_UID), {
      roomId: 'grp_room_1',
      uid: LINKED_DAMINI_APP_UID,
      displayName: 'Damini',
      isHost: true,
      isGuest: false,
      ready: false,
      connected: true,
      submissionStatus: 'joined',
      joinedAtMs: 1700000000000,
      lastSeenAtMs: 1700000000000,
      updatedAt: now,
    });
  });
}

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      host: EMU_HOST,
      port: EMU_PORT,
      rules: fs.readFileSync(DRAFT_RULES_PATH, 'utf8'),
    },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  await seedBaselineData();
});

after(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

test('1. Unauthenticated users are denied across all collections including public tests, questions, settings, and groupRooms', async () => {
  const db = testEnv.unauthenticatedContext().firestore();

  await assertFails(getDoc(doc(db, 'settings', 'adminCredentials')));
  await assertFails(getDoc(doc(db, 'settings', 'scoring')));
  await assertFails(getDoc(doc(db, 'questions', 'q_seed_1')));
  await assertFails(getDoc(doc(db, 'tests', 't_pub_1')));
  await assertFails(getDoc(doc(db, 'leaderboard', LINKED_DAMINI_APP_UID)));
  await assertFails(getDoc(doc(db, 'students', LINKED_DAMINI_APP_UID)));
  await assertFails(getDoc(doc(db, 'vipInvites', LINKED_DAMINI_APP_UID)));
  await assertFails(getDoc(doc(db, 'groupRooms', 'grp_room_1')));
  await assertFails(
    setDoc(doc(db, 'questions', 'q_unauth'), {
      subject: 'quant',
      topic: 'Ratio',
      difficulty: 'easy',
      source: 'Fake',
      questionEn: 'x?',
      optionsEn: ['1', '2', '3', '4'],
      correctIndex: 0,
      createdBy: 'unauth',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
});

test('2. Anonymous users are blocked from all non-group collections and restricted strictly to own groupRoom participation/submission', async () => {
  const anonDb = testEnv.authenticatedContext(ANON_GUEST_UID, anonOpts()).firestore();

  // Blocked non-group collections
  await assertFails(getDoc(doc(anonDb, 'questions', 'q_seed_1')));
  await assertFails(getDoc(doc(anonDb, 'tests', 't_pub_1')));
  await assertFails(getDoc(doc(anonDb, 'settings', 'scoring')));
  await assertFails(getDoc(doc(anonDb, 'settings', 'adminCredentials')));
  await assertFails(getDoc(doc(anonDb, 'leaderboard', LINKED_DAMINI_APP_UID)));
  await assertFails(getDoc(doc(anonDb, 'students', LINKED_DAMINI_APP_UID)));
  await assertFails(getDocs(collection(anonDb, 'questions')));

  // Cannot join as another user UID or read submissions before participating
  await assertFails(
    getDocs(collection(anonDb, 'groupRooms', 'grp_room_1', 'submissions'))
  );
  await assertFails(
    setDoc(doc(anonDb, 'groupRooms', 'grp_room_1', 'participants', LINKED_DEMO_APP_UID), {
      roomId: 'grp_room_1',
      uid: LINKED_DEMO_APP_UID,
      displayName: 'Spoof',
      isHost: false,
      isGuest: true,
      ready: true,
      connected: true,
      submissionStatus: 'joined',
      joinedAtMs: 1700000000100,
      lastSeenAtMs: 1700000000100,
      updatedAt: serverTimestamp(),
    })
  );

  // Permitted group room operations scoped to own anonymous UID
  await assertSucceeds(getDoc(doc(anonDb, 'groupRooms', 'grp_room_1')));
  await assertSucceeds(
    setDoc(doc(anonDb, 'groupRooms', 'grp_room_1', 'participants', ANON_GUEST_UID), {
      roomId: 'grp_room_1',
      uid: ANON_GUEST_UID,
      displayName: 'Guest Kavya',
      isHost: false,
      isGuest: true,
      ready: false,
      connected: true,
      submissionStatus: 'joined',
      joinedAtMs: 1700000000200,
      lastSeenAtMs: 1700000000200,
      updatedAt: serverTimestamp(),
    })
  );
  await assertSucceeds(
    updateDoc(doc(anonDb, 'groupRooms', 'grp_room_1', 'participants', ANON_GUEST_UID), {
      ready: true,
      lastSeenAtMs: 1700000000300,
      updatedAt: serverTimestamp(),
    })
  );
  // Cannot promote self to isHost on participant update
  await assertFails(
    updateDoc(doc(anonDb, 'groupRooms', 'grp_room_1', 'participants', ANON_GUEST_UID), {
      isHost: true,
      updatedAt: serverTimestamp(),
    })
  );
  await assertSucceeds(
    setDoc(doc(anonDb, 'groupRooms', 'grp_room_1', 'submissions', ANON_GUEST_UID), {
      roomId: 'grp_room_1',
      uid: ANON_GUEST_UID,
      displayName: 'Guest Kavya',
      isHost: false,
      isGuest: true,
      score: 14,
      maxScore: 20,
      accuracy: 80,
      correctCount: 8,
      wrongCount: 2,
      skippedCount: 0,
      totalTimeSec: 320,
      completionStatus: 'submitted',
      submittedAtMs: 1700000320000,
      submittedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
  // Once participant, can list room submissions (does not grant access to other rooms)
  await assertSucceeds(getDocs(collection(anonDb, 'groupRooms', 'grp_room_1', 'submissions')));
  await assertFails(getDocs(collection(anonDb, 'groupRooms', 'grp_other_room', 'submissions')));
});

test('3. Existing canonical student UIDs remain fully compatible via /authIdentities/{authUid} mapping', async () => {
  const daminiDb = testEnv
    .authenticatedContext(LINKED_DAMINI_AUTH_UID, nonAnonOpts({ email: 'damini@pathtocgl.local' }))
    .firestore();

  // Can read own identity mapping & canonical student profile keyed by damini_01 (NOT authUid)
  await assertSucceeds(getDoc(doc(daminiDb, 'authIdentities', LINKED_DAMINI_AUTH_UID)));
  await assertSucceeds(getDoc(doc(daminiDb, 'students', LINKED_DAMINI_APP_UID)));
  await assertSucceeds(getDoc(doc(daminiDb, 'settings', 'scoring')));
  await assertSucceeds(getDoc(doc(daminiDb, 'questions', 'q_seed_1')));

  // Can update own profile preserving immutable uid/cohortId/createdAt
  await assertSucceeds(
    updateDoc(doc(daminiDb, 'students', LINKED_DAMINI_APP_UID), {
      city: 'Jaipur',
      updatedAt: serverTimestamp(),
    })
  );

  // Can write own subcollections (revisionVault, testDrafts) under damini_01
  await assertSucceeds(
    setDoc(doc(daminiDb, 'students', LINKED_DAMINI_APP_UID, 'revisionVault', 'q_seed_1'), {
      uid: LINKED_DAMINI_APP_UID,
      questionId: 'q_seed_1',
      testId: 't_pub_1',
      testTitle: 'Tier-I Practice 1',
      subject: 'quant',
      lastSelectedIndex: 0,
      mastered: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
});

test('4. Student ownership isolation blocks cross-student reads and writes', async () => {
  const daminiDb = testEnv
    .authenticatedContext(LINKED_DAMINI_AUTH_UID, nonAnonOpts())
    .firestore();

  await assertFails(getDoc(doc(daminiDb, 'students', LINKED_DEMO_APP_UID)));
  await assertFails(
    updateDoc(doc(daminiDb, 'students', LINKED_DEMO_APP_UID), {
      city: 'Tampered',
      updatedAt: serverTimestamp(),
    })
  );
  await assertFails(getDoc(doc(daminiDb, 'attempts', 'att_demo_1')));
  await assertFails(getDoc(doc(daminiDb, 'tests', 't_draft_demo')));
  await assertFails(getDoc(doc(daminiDb, 'authIdentities', LINKED_DEMO_AUTH_UID)));
  await assertFails(
    setDoc(doc(daminiDb, 'students', LINKED_DEMO_APP_UID, 'testDrafts', 't_pub_1'), {
      uid: LINKED_DEMO_APP_UID,
      testId: 't_pub_1',
      testTitle: 'Tier-I Practice 1',
      subjectScope: 'full',
      currentIdx: 0,
      secondsLeft: 300,
      lang: 'en',
      answeredCount: 0,
      totalQuestions: 1,
      responses: {},
      updatedAtMs: 1700000001000,
      updatedAt: serverTimestamp(),
    })
  );
});

test('5. Students cannot tamper with admin-controlled fields, XP bounds, scores, credentials, or escalation docs', async () => {
  const daminiDb = testEnv
    .authenticatedContext(LINKED_DAMINI_AUTH_UID, nonAnonOpts())
    .firestore();

  // Blocked from reading vipInvites or settings/adminCredentials
  await assertFails(getDoc(doc(daminiDb, 'vipInvites', LINKED_DAMINI_APP_UID)));
  await assertFails(getDoc(doc(daminiDb, 'settings', 'adminCredentials')));
  await assertFails(getDocs(collection(daminiDb, 'settings')));

  // Blocked from self-granting admin or remapping appUid
  await assertFails(
    setDoc(doc(daminiDb, 'admins', LINKED_DAMINI_AUTH_UID), {
      authUid: LINKED_DAMINI_AUTH_UID,
      adminId: 'admin',
      active: true,
      updatedAt: serverTimestamp(),
    })
  );
  await assertFails(
    updateDoc(doc(daminiDb, 'authIdentities', LINKED_DAMINI_AUTH_UID), {
      appUid: LINKED_DEMO_APP_UID,
      updatedAt: serverTimestamp(),
    })
  );

  // Blocked from admin collections: questions, tasks, corrected_questions_bank, published tests
  await assertFails(
    setDoc(doc(daminiDb, 'questions', 'q_stu_forge'), {
      subject: 'quant',
      topic: 'Algebra',
      difficulty: 'easy',
      source: 'Student',
      questionEn: '1+1?',
      optionsEn: ['1', '2', '3', '4'],
      correctIndex: 1,
      createdBy: LINKED_DAMINI_APP_UID,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
  await assertFails(
    setDoc(doc(daminiDb, 'tests', 't_stu_pub_forge'), {
      title: 'Forged Published Test',
      subjectScope: 'quant',
      durationMinutes: 10,
      positiveMarks: 2,
      negativeMarks: 0.5,
      questionIds: ['q_seed_1'],
      questionCount: 1,
      published: true,
      createdBy: LINKED_DAMINI_APP_UID,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // Blocked XP ledger tampering: 'admin' sourceType or deltaXp > 1000
  await assertFails(
    setDoc(doc(daminiDb, 'xpLedger', 'xp_forge_admin'), {
      uid: LINKED_DAMINI_APP_UID,
      studentName: 'Damini',
      deltaXp: 500,
      reason: 'Fake admin bonus',
      sourceType: 'admin',
      refId: 'ref_1',
      createdBy: LINKED_DAMINI_APP_UID,
      createdAt: serverTimestamp(),
    })
  );
  await assertFails(
    setDoc(doc(daminiDb, 'xpLedger', 'xp_forge_huge'), {
      uid: LINKED_DAMINI_APP_UID,
      studentName: 'Damini',
      deltaXp: 1500,
      reason: 'Inflated XP',
      sourceType: 'test',
      refId: 't_pub_1',
      createdBy: LINKED_DAMINI_APP_UID,
      createdAt: serverTimestamp(),
    })
  );

  // Blocked Leaderboard XP spike (> +1000 per update) & testsAttempted jump (> +1)
  await assertFails(
    updateDoc(doc(daminiDb, 'leaderboard', LINKED_DAMINI_APP_UID), {
      totalXp: 2500,
      testsAttempted: 3,
      updatedAt: serverTimestamp(),
    })
  );
  await assertFails(
    updateDoc(doc(daminiDb, 'leaderboard', LINKED_DAMINI_APP_UID), {
      totalXp: 600,
      testsAttempted: 5,
      updatedAt: serverTimestamp(),
    })
  );
  // Allowed legitimate single-test leaderboard update (<= +1000 XP, +1 attempt)
  await assertSucceeds(
    updateDoc(doc(daminiDb, 'leaderboard', LINKED_DAMINI_APP_UID), {
      totalXp: 540,
      testsAttempted: 3,
      updatedAt: serverTimestamp(),
    })
  );

  // SupportTicket: student CANNOT self-resolve status or add adminReply, CAN ack resolutionAcked
  await assertFails(
    updateDoc(doc(daminiDb, 'supportTickets', 'tkt_damini_1'), {
      status: 'resolved',
      adminReply: 'Self resolved',
      updatedAt: serverTimestamp(),
    })
  );
  await assertSucceeds(
    updateDoc(doc(daminiDb, 'supportTickets', 'tkt_damini_1'), {
      resolutionAcked: true,
      updatedAt: serverTimestamp(),
    })
  );
});

test('6. Hardcoded email without claim or /admins doc has zero admin privilege; verified Admin + admin_preview work while adminCredentials reads remain denied', async () => {
  // Formerly hardcoded email WITHOUT admin claim or /admins doc -> DENIED
  const spoofAdminDb = testEnv
    .authenticatedContext(HARDCODED_EMAIL_SPOOF_UID, {
      ...nonAnonOpts({ email: 'omkoshti8@gmail.com' }),
    })
    .firestore();
  await assertFails(getDoc(doc(spoofAdminDb, 'vipInvites', LINKED_DAMINI_APP_UID)));
  await assertFails(getDoc(doc(spoofAdminDb, 'settings', 'adminCredentials')));

  // Genuine Admin (/admins/{authUid} active grant)
  const adminDb = testEnv
    .authenticatedContext(ADMIN_GRANT_AUTH_UID, nonAnonOpts({ email: 'ops@pathtocgl.local' }))
    .firestore();

  // Even Admin client cannot GET or LIST settings/adminCredentials
  await assertFails(getDoc(doc(adminDb, 'settings', 'adminCredentials')));
  await assertFails(getDocs(collection(adminDb, 'settings')));

  // Admin can read scoring, vipInvites, admin_preview profile, and write admin-only collections
  await assertSucceeds(getDoc(doc(adminDb, 'settings', 'scoring')));
  await assertSucceeds(getDoc(doc(adminDb, 'vipInvites', LINKED_DAMINI_APP_UID)));
  await assertSucceeds(getDoc(doc(adminDb, 'students', 'admin_preview')));
  await assertSucceeds(
    updateDoc(doc(adminDb, 'supportTickets', 'tkt_damini_1'), {
      status: 'resolved',
      adminReply: 'Qualifying marks verified per SSC notice.',
      resolutionNotified: true,
      resolvedAtMs: 1700000100000,
      updatedAt: serverTimestamp(),
    })
  );

  // Normal student cannot impersonate admin_preview
  const daminiDb = testEnv
    .authenticatedContext(LINKED_DAMINI_AUTH_UID, nonAnonOpts())
    .firestore();
  await assertFails(getDoc(doc(daminiDb, 'students', 'admin_preview')));
});

test('7. All V2 schemas and optional fields (Question V2, MockTest V2/Tier-II, TestAttempt V2, TestDraft deadline, Leaderboard stats) are accepted and malformed payloads rejected', async () => {
  const adminDb = testEnv
    .authenticatedContext(ADMIN_CLAIM_AUTH_UID, nonAnonOpts({ admin: true }))
    .firestore();
  const daminiDb = testEnv
    .authenticatedContext(LINKED_DAMINI_AUTH_UID, nonAnonOpts())
    .firestore();

  // V2 Question with 3-level taxonomy, language, sourceReference, verificationStatus, schemaVersion, metadata
  await assertSucceeds(
    setDoc(doc(adminDb, 'questions', 'q_v2_valid'), {
      subject: 'ga',
      topic: 'Indus Valley',
      subjectId: 'ga_history',
      subSectionId: 'ga_history__ancient',
      microTopicId: 'ga_history__ancient__indus_valley',
      difficulty: 'medium',
      language: 'bilingual',
      yearTag: 'SSC CGL 2024 Tier-I',
      metadata: {
        exam: 'SSC CGL',
        year: '2024',
        tier: 'Tier-I',
        shift: 'Shift 2',
      },
      source: 'PYQ Verified',
      sourceReference: 'SSC CGL 2024-09-10 S2 Q14',
      verificationStatus: 'verified_pyq',
      schemaVersion: 2,
      questionEn: 'Which site had a dockyard?',
      questionHi: 'किस स्थल पर गोदीबाड़ा था?',
      optionsEn: ['Harappa', 'Lothal', 'Ropar', 'Banawali'],
      optionsHi: ['हड़प्पा', 'लोथल', 'रोपड़', 'बनावली'],
      correctIndex: 1,
      explanationEn: 'Lothal in Gujarat had a tidal brick dockyard.',
      explanationHi: 'लोथल (गुजरात) में ईंट का गोदीबाड़ा था।',
      shortTrick: 'Lothal = Dock',
      createdBy: 'admin',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // V2 MockTest with assessmentType, examTier, cameraPolicy, sectionDurationsSec
  await assertSucceeds(
    setDoc(doc(adminDb, 'tests', 't_v2_tier2'), {
      title: 'Tier-II Section-II Official Sim',
      subjectScope: 'full',
      durationMinutes: 60,
      positiveMarks: 3,
      negativeMarks: 1,
      questionIds: ['q_v2_valid'],
      questionCount: 1,
      published: true,
      examMode: 'standard',
      assessmentType: 'tier2_full_mock',
      examTier: 'tier2',
      cameraPolicy: 'required',
      sectionOrder: ['english', 'ga'],
      sectionDurationsSec: { english: 2400, ga: 1200 },
      createdBy: 'admin',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // V2 TestAttempt + TestDraft with deadline anchoring
  await assertSucceeds(
    setDoc(doc(daminiDb, 'attempts', 'att_damini_v2'), {
      uid: LINKED_DAMINI_APP_UID,
      studentName: 'Damini',
      testId: 't_v2_tier2',
      testTitle: 'Tier-II Section-II Official Sim',
      subjectScope: 'full',
      assessmentType: 'tier2_full_mock',
      examTier: 'tier2',
      score: 3,
      maxScore: 3,
      accuracy: 100,
      correctCount: 1,
      wrongCount: 0,
      skippedCount: 0,
      totalTimeSec: 18,
      xpEarned: 37,
      sectionStats: {},
      createdAt: serverTimestamp(),
    })
  );

  await assertSucceeds(
    setDoc(doc(daminiDb, 'students', LINKED_DAMINI_APP_UID, 'testDrafts', 't_v2_tier2'), {
      uid: LINKED_DAMINI_APP_UID,
      testId: 't_v2_tier2',
      testTitle: 'Tier-II Section-II Official Sim',
      subjectScope: 'full',
      currentIdx: 0,
      secondsLeft: 3580,
      lang: 'en',
      answeredCount: 0,
      totalQuestions: 1,
      responses: {},
      sectionSecondsLeft: { english: 2380, ga: 1200 },
      activeSectionIdx: 0,
      examSessionId: 'sess_1',
      deadlineAtMs: 1700003600000,
      sectionDeadlineAtMs: 1700002400000,
      updatedAtMs: 1700000020000,
      updatedAt: serverTimestamp(),
    })
  );

  // V2 Leaderboard extended stats accepted
  await assertSucceeds(
    updateDoc(doc(daminiDb, 'leaderboard', LINKED_DAMINI_APP_UID), {
      totalXp: 537,
      testsAttempted: 3,
      accuracyCorrectTotal: 42,
      accuracyAttemptedTotal: 50,
      bestScorePercent: 90,
      bestScoreMax: 200,
      updatedAt: serverTimestamp(),
    })
  );

  // Reject unknown/unexpected field on V2 Question (hasOnly enforcement)
  await assertFails(
    setDoc(doc(adminDb, 'questions', 'q_v2_bad_field'), {
      subject: 'quant',
      topic: 'Percentage',
      difficulty: 'easy',
      source: 'PYQ',
      questionEn: 'x?',
      optionsEn: ['1', '2', '3', '4'],
      correctIndex: 0,
      unexpectedSecretField: 'leak',
      createdBy: 'admin',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
});
