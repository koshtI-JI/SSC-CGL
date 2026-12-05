import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isScannableTextFile,
  scanFileForPrivacyViolations,
  scanPathForPrivacyViolations,
} from './privacyScanner';

const SAMPLE_FIREBASE_WEB_KEY = 'AIzaSyTestFirebasePublicWebAppConfigKey1234';

test('scanPathForPrivacyViolations blocks internal AI Studio folders, prompts, student backups, and private keys', () => {
  const badPaths = [
    'public/assets/aistudio/Paste_November_19__2026_-_9_16PM_1c199d24',
    'dist/assets/aistudio/PathToCGL_Master_Repair_Plan_b41b4299.txt',
    'public/Path_to_CGL_All_In_One_Implementation_Prompt_409a63a9.md',
    'public/cohort_summary.json',
    'public/damini_01_latest.json',
    'dist/firebase-service-account.json',
    'public/.env.local',
    'public/cert.pem',
  ];

  for (const p of badPaths) {
    const findings = scanPathForPrivacyViolations(p);
    assert.ok(findings.length > 0, `Expected path violation for ${p}`);
  }

  const goodPaths = [
    'public/404.html',
    'public/app-control.json',
    'public/icon.svg',
    'public/pwa-192x192.png',
    'dist/index.html',
    'dist/assets/index-abc123.js',
  ];
  for (const p of goodPaths) {
    assert.deepEqual(scanPathForPrivacyViolations(p), [], `Unexpected path violation for ${p}`);
  }
});

test('scanFileForPrivacyViolations catches prompts, student PII, password hashes, AI keys, GitHub tokens, and service accounts', () => {
  const cases: Array<{ name: string; content: string; expectedCategory: string }> = [
    {
      name: 'dist/notes.txt',
      content: 'PATH TO CGL — ALL-IN-ONE IMPLEMENTATION prompt transcript',
      expectedCategory: 'internal_prompt_or_plan',
    },
    {
      name: 'dist/student.json',
      content: '{"uid":"damini_01","loginId":"damini_888"}',
      expectedCategory: 'student_record_or_pii',
    },
    {
      name: 'dist/backup.json',
      content: '{"attemptsHistory":[{"testId":"t1","score":150}]}',
      expectedCategory: 'student_record_or_pii',
    },
    {
      name: 'dist/legacy.json',
      content: '{"currentPassword":"secretPassword123"}',
      expectedCategory: 'credential_or_password_hash',
    },
    {
      name: 'dist/hash.json',
      content: `pbkdf2_v1$${'a'.repeat(16)}$100000$${'b'.repeat(64)}`,
      expectedCategory: 'credential_or_password_hash',
    },
    {
      name: 'dist/token.js',
      content: 'const tok = "ghp_1234567890abcdefghijklmnopqrstuv";',
      expectedCategory: 'secret_api_key_or_token',
    },
    {
      name: 'dist/openai.js',
      content: 'const k = "sk-proj-1234567890abcdefghijklmnopqrstuv";',
      expectedCategory: 'secret_api_key_or_token',
    },
    {
      name: 'dist/groq.js',
      content: 'const k = "gsk_1234567890abcdefghijklmnopqrstuv";',
      expectedCategory: 'secret_api_key_or_token',
    },
    {
      name: 'dist/sa.json',
      content: '{"type":"service_account","private_key":"-----BEGIN PRIVATE KEY-----"}',
      expectedCategory: 'service_account_credential',
    },
  ];

  for (const tc of cases) {
    const findings = scanFileForPrivacyViolations(tc.name, tc.content, {
      allowedFirebaseWebApiKey: SAMPLE_FIREBASE_WEB_KEY,
    });
    assert.ok(
      findings.some((f) => f.category === tc.expectedCategory),
      `Expected category ${tc.expectedCategory} for ${tc.name}, got ${JSON.stringify(findings)}`
    );
  }
});

test('scanFileForPrivacyViolations allowlists Firebase Web App config apiKey while flagging unknown Google API keys', () => {
  const bundleWithFirebaseKey = `const firebaseConfig = { apiKey: "${SAMPLE_FIREBASE_WEB_KEY}", projectId: "demo" };`;
  const allowedRes = scanFileForPrivacyViolations('dist/assets/index.js', bundleWithFirebaseKey, {
    allowedFirebaseWebApiKey: SAMPLE_FIREBASE_WEB_KEY,
  });
  assert.deepEqual(allowedRes, []);

  const bundleWithLeakedGeminiKey = `const geminiKey = "AIzaSyLeakedSecretGeminiApiKey999999999";`;
  const leakedRes = scanFileForPrivacyViolations('dist/assets/index.js', bundleWithLeakedGeminiKey, {
    allowedFirebaseWebApiKey: SAMPLE_FIREBASE_WEB_KEY,
  });
  assert.equal(leakedRes.length, 1);
  assert.equal(leakedRes[0].ruleId, 'content-non-firebase-google-api-key');
});

test('isScannableTextFile scans extensionless files and skips binary images', () => {
  assert.equal(isScannableTextFile('public/Paste_blob_1234'), true);
  assert.equal(isScannableTextFile('dist/assets/index-123.js'), true);
  assert.equal(isScannableTextFile('public/pwa-192x192.png'), false);
  assert.equal(isScannableTextFile('dist/assets/hero.jpg'), false);
});
