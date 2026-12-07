import fs from 'node:fs';
import path from 'node:path';

/**
 * Automated Pre-Build & Post-Build Public Asset Privacy Gate.
 * Scans `public/`, `dist/`, and `dist-maintenance/` (or explicit CLI directories)
 * for internal prompts/plans, private student records, password hashes, AI/GitHub
 * secrets, and service-account credentials while allowlisting the public Firebase
 * browser Web App config `apiKey` from `firebase-applet-config.json`.
 */

const ROOT = process.cwd();

function readAllowedFirebaseWebApiKey() {
  const cfgPath = path.join(ROOT, 'firebase-applet-config.json');
  if (!fs.existsSync(cfgPath)) return undefined;
  try {
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    return typeof parsed.apiKey === 'string' && parsed.apiKey.trim()
      ? parsed.apiKey.trim()
      : undefined;
  } catch {
    return undefined;
  }
}

const FORBIDDEN_PATH_RULES = [
  {
    ruleId: 'path-aistudio-dir',
    category: 'forbidden_path',
    regex: /(^|\/)(assets\/)?aistudio(\/|$)/i,
    message: 'Internal AI Studio attachment directory must never exist in public/ or build outputs.',
  },
  {
    ruleId: 'path-prompt-or-plan',
    category: 'internal_prompt_or_plan',
    regex: /(^|\/)(Paste_|PathToCGL_Master_Repair_Plan|Path_to_CGL_All_In_One_Implementation_Prompt|.*_Implementation_Prompt|.*_Repair_Plan)/i,
    message: 'Internal prompt, transcript, or repair plan file must never be published.',
  },
  {
    ruleId: 'path-student-report-or-backup',
    category: 'student_record_or_pii',
    regex: /(^|\/)(cohort_summary\.(json|md)|.*_latest\.json|damini_01\.(json|md)|damini_888\.(json|md)|demo_123\.(json|md)|admin_latest\.json|students_backup.*\.(json|csv|md))$/i,
    message: 'Private student backup or cohort report file must never exist in public/ or dist/.',
  },
  {
    ruleId: 'path-private-key-or-env',
    category: 'service_account_credential',
    regex: /(^|\/)(\.env($|\.(?!example$).+)|.*service[-_]?account.*\.json|.*\.(pem|key|p12|pfx))$/i,
    message: 'Private key, service account JSON, or environment secret file must never be published.',
  },
  {
    ruleId: 'path-private-data-dir',
    category: 'student_record_or_pii',
    regex: /(^|\/)(\.private-data-local|private-data)(\/|$)/i,
    message: 'Private GitHub repository storage directory (private-data/) must never exist inside public/ or build outputs.',
  },
];

const CONTENT_RULES = [
  {
    ruleId: 'content-aistudio-prompt-marker',
    category: 'internal_prompt_or_plan',
    regex: /AIS_METADATA_SECTION_START|PATH TO CGL — ALL-IN-ONE IMPLEMENTATION|PATH TO CGL v2\.4\.0 — MASTER REPAIR|PathToCGL_Master_Repair_Plan|Paste November \d+/i,
    message: 'Internal AI Studio prompt, repair plan, or execution transcript marker detected.',
  },
  {
    ruleId: 'content-private-student-identifier',
    category: 'student_record_or_pii',
    regex: /\b(damini_01|damini_888|demo_123|omkoshti8@gmail\.com)\b/i,
    message: 'Private student UID, student login ID, or owner email detected in public/build asset.',
  },
  {
    ruleId: 'content-student-backup-payload',
    category: 'student_record_or_pii',
    regex: /"attemptsHistory"\s*:\s*\[\s*\{|"cohort_summary"|"totalSubmissions"\s*:\s*\d+\s*,\s*"bestScore"/,
    message: 'Serialized student progress backup or cohort report payload detected.',
  },
  {
    ruleId: 'content-plaintext-password-value',
    category: 'credential_or_password_hash',
    regex: /"currentPassword"\s*:\s*"[^"]{2,}"/,
    message: 'Serialized legacy plaintext currentPassword field detected.',
  },
  {
    ruleId: 'content-password-hash-value',
    category: 'credential_or_password_hash',
    regex: /pbkdf2_v1\$[0-9a-f]{16}\$\d+\$[0-9a-f]{64}|\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}|"passwordHash"\s*:\s*"[0-9a-f:$]{32,}"/i,
    message: 'Serialized password hash detected in public/build asset.',
  },
  {
    ruleId: 'content-service-account-key',
    category: 'service_account_credential',
    regex: /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----|"type"\s*:\s*"service_account"|"private_key_id"\s*:\s*"[0-9a-f]{16,}"/,
    message: 'Firebase or cloud service-account private key material detected.',
  },
  {
    ruleId: 'content-github-token',
    category: 'secret_api_key_or_token',
    regex: /\b(ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|gho_[A-Za-z0-9]{20,}|ghu_[A-Za-z0-9]{20,}|ghs_[A-Za-z0-9]{20,})\b/,
    message: 'GitHub personal access token or OAuth token detected.',
  },
  {
    ruleId: 'content-ai-provider-key',
    category: 'secret_api_key_or_token',
    regex: /\b(sk-proj-[A-Za-z0-9_-]{20,}|sk-or-v1-[A-Za-z0-9_-]{16,}|sk-ant-[A-Za-z0-9_-]{16,}|gsk_[A-Za-z0-9_-]{16,}|xai-[A-Za-z0-9_-]{16,}|csk-[A-Za-z0-9_-]{16,}|sk-[A-Za-z0-9]{32,})\b/,
    message: 'Secret AI provider API key (OpenRouter/Groq/OpenAI/Anthropic/xAI/Cerebras) detected.',
  },
  {
    ruleId: 'content-non-firebase-google-api-key',
    category: 'secret_api_key_or_token',
    regex: /\bAIza[0-9A-Za-z_-]{35}\b/g,
    message: 'Unexpected Google API key detected (not matching allowlisted Firebase Web App config).',
    isAllowed: (match, allowedKey) => Boolean(allowedKey && match === allowedKey),
  },
];

const TEXT_EXTENSIONS = new Set([
  '.html',
  '.htm',
  '.js',
  '.mjs',
  '.cjs',
  '.css',
  '.json',
  '.txt',
  '.md',
  '.svg',
  '.xml',
  '.yml',
  '.yaml',
  '.map',
  '.csv',
  '.env',
]);

function isTextFile(relPath) {
  const base = path.basename(relPath).toLowerCase();
  if (!base.includes('.')) return true;
  return TEXT_EXTENSIONS.has(path.extname(base));
}

function walkDir(absDir, results = []) {
  if (!fs.existsSync(absDir)) return results;
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const full = path.join(absDir, entry.name);
    if (entry.isDirectory()) {
      walkDir(full, results);
    } else if (entry.isFile()) {
      results.push(full);
    }
  }
  return results;
}

function redact(raw) {
  const s = String(raw).replace(/\s+/g, ' ').trim();
  if (s.length <= 14) return `${s.slice(0, 4)}***`;
  return `${s.slice(0, 8)}...${s.slice(-4)}`;
}

const args = process.argv.slice(2).filter((a) => !a.startsWith('-'));
const targets =
  args.length > 0 ? args : ['public', 'dist', 'dist-maintenance', 'dist-sw-cleanup-release'];

const allowedFirebaseWebApiKey = readAllowedFirebaseWebApiKey();
const violations = [];
let scannedDirs = [];
let scannedFiles = 0;

for (const relTarget of targets) {
  const absTarget = path.resolve(ROOT, relTarget);
  if (!fs.existsSync(absTarget)) continue;
  scannedDirs.push(relTarget);
  const files = walkDir(absTarget);
  for (const absFile of files) {
    scannedFiles += 1;
    const relPath = path.relative(ROOT, absFile).replace(/\\/g, '/');

    for (const rule of FORBIDDEN_PATH_RULES) {
      if (rule.regex.test(relPath)) {
        violations.push({ file: relPath, ruleId: rule.ruleId, message: rule.message });
      }
    }

    if (!isTextFile(relPath)) continue;
    const content = fs.readFileSync(absFile, 'utf8');
    for (const rule of CONTENT_RULES) {
      if (rule.regex.global) {
        rule.regex.lastIndex = 0;
        let m;
        while ((m = rule.regex.exec(content)) !== null) {
          if (rule.isAllowed && rule.isAllowed(m[0], allowedFirebaseWebApiKey)) {
            continue;
          }
          violations.push({
            file: relPath,
            ruleId: rule.ruleId,
            message: rule.message,
            sample: redact(m[0]),
          });
          break;
        }
      } else {
        const m = rule.regex.exec(content);
        if (m && !(rule.isAllowed && rule.isAllowed(m[0], allowedFirebaseWebApiKey))) {
          violations.push({
            file: relPath,
            ruleId: rule.ruleId,
            message: rule.message,
            sample: redact(m[0]),
          });
        }
      }
    }
  }
}

if (violations.length > 0) {
  console.error(
    `[privacy:check] FAILED — ${violations.length} privacy/secret violation(s) found across [${scannedDirs.join(', ')}]:`
  );
  for (const v of violations) {
    console.error(`  - ${v.file} [${v.ruleId}]: ${v.message}${v.sample ? ` (sample: ${v.sample})` : ''}`);
  }
  process.exit(1);
}

console.log(
  `[privacy:check] PASSED — scanned ${scannedFiles} file(s) across [${scannedDirs.join(', ')}] with 0 privacy/secret violations.`
);
