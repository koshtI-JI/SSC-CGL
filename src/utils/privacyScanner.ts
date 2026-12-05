export type PrivacyFindingSeverity = 'critical' | 'high';

export type PrivacyFindingCategory =
  | 'forbidden_path'
  | 'internal_prompt_or_plan'
  | 'student_record_or_pii'
  | 'credential_or_password_hash'
  | 'secret_api_key_or_token'
  | 'service_account_credential';

export interface PrivacyFinding {
  filePath: string;
  category: PrivacyFindingCategory;
  severity: PrivacyFindingSeverity;
  ruleId: string;
  message: string;
  sample?: string;
}

export interface PrivacyScanOptions {
  /**
   * Public Firebase Web App API key from `firebase-applet-config.json`.
   * Browser-facing Firebase Web config keys identify the Firebase project and are
   * intentionally public; allowlisting this exact key prevents false positives
   * while still blocking any other Google/AI API keys.
   */
  allowedFirebaseWebApiKey?: string;
}

const FORBIDDEN_PATH_PATTERNS: Array<{
  ruleId: string;
  category: PrivacyFindingCategory;
  severity: PrivacyFindingSeverity;
  regex: RegExp;
  message: string;
}> = [
  {
    ruleId: 'path-aistudio-dir',
    category: 'forbidden_path',
    severity: 'critical',
    regex: /(^|\/)(assets\/)?aistudio(\/|$)/i,
    message: 'Internal AI Studio attachment directory must never exist in public/ or build outputs.',
  },
  {
    ruleId: 'path-prompt-or-plan',
    category: 'internal_prompt_or_plan',
    severity: 'critical',
    regex: /(^|\/)(Paste_|PathToCGL_Master_Repair_Plan|Path_to_CGL_All_In_One_Implementation_Prompt|.*_Implementation_Prompt|.*_Repair_Plan)/i,
    message: 'Internal prompt, transcript, or repair plan file must never be published.',
  },
  {
    ruleId: 'path-student-report-or-backup',
    category: 'student_record_or_pii',
    severity: 'critical',
    regex: /(^|\/)(cohort_summary\.(json|md)|.*_latest\.json|damini_01\.(json|md)|damini_888\.(json|md)|demo_123\.(json|md)|admin_latest\.json|students_backup.*\.(json|csv|md))$/i,
    message: 'Private student backup or cohort report file must never exist in public/ or dist/.',
  },
  {
    ruleId: 'path-private-key-or-env',
    category: 'service_account_credential',
    severity: 'critical',
    regex: /(^|\/)(\.env($|\.(?!example$).+)|.*service[-_]?account.*\.json|.*\.(pem|key|p12|pfx))$/i,
    message: 'Private key, service account JSON, or environment secret file must never be published.',
  },
];

interface ContentRule {
  ruleId: string;
  category: PrivacyFindingCategory;
  severity: PrivacyFindingSeverity;
  regex: RegExp;
  message: string;
  isAllowedMatch?: (match: string, options: PrivacyScanOptions) => boolean;
}

const CONTENT_RULES: ContentRule[] = [
  {
    ruleId: 'content-aistudio-prompt-marker',
    category: 'internal_prompt_or_plan',
    severity: 'critical',
    regex: /AIS_METADATA_SECTION_START|PATH TO CGL — ALL-IN-ONE IMPLEMENTATION|PATH TO CGL v2\.4\.0 — MASTER REPAIR|PathToCGL_Master_Repair_Plan|Paste November \d+/i,
    message: 'Internal AI Studio prompt, repair plan, or execution transcript marker detected.',
  },
  {
    ruleId: 'content-private-student-identifier',
    category: 'student_record_or_pii',
    severity: 'critical',
    regex: /\b(damini_01|damini_888|demo_123|omkoshti8@gmail\.com)\b/i,
    message: 'Private student UID, student login ID, or owner email detected in public/build asset.',
  },
  {
    ruleId: 'content-student-backup-payload',
    category: 'student_record_or_pii',
    severity: 'critical',
    regex: /"attemptsHistory"\s*:\s*\[\s*\{|"cohort_summary"|"totalSubmissions"\s*:\s*\d+\s*,\s*"bestScore"/,
    message: 'Serialized student progress backup or cohort report payload detected.',
  },
  {
    ruleId: 'content-plaintext-password-value',
    category: 'credential_or_password_hash',
    severity: 'critical',
    regex: /"currentPassword"\s*:\s*"[^"]{2,}"/,
    message: 'Serialized legacy plaintext currentPassword field detected.',
  },
  {
    ruleId: 'content-password-hash-value',
    category: 'credential_or_password_hash',
    severity: 'critical',
    regex: /pbkdf2_v1\$[0-9a-f]{16}\$\d+\$[0-9a-f]{64}|\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}|"passwordHash"\s*:\s*"[0-9a-f:$]{32,}"/i,
    message: 'Serialized password hash detected in public/build asset.',
  },
  {
    ruleId: 'content-service-account-key',
    category: 'service_account_credential',
    severity: 'critical',
    regex: /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----|"type"\s*:\s*"service_account"|"private_key_id"\s*:\s*"[0-9a-f]{16,}"/,
    message: 'Firebase or cloud service-account private key material detected.',
  },
  {
    ruleId: 'content-github-token',
    category: 'secret_api_key_or_token',
    severity: 'critical',
    regex: /\b(ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|gho_[A-Za-z0-9]{20,}|ghu_[A-Za-z0-9]{20,}|ghs_[A-Za-z0-9]{20,})\b/,
    message: 'GitHub personal access token or OAuth token detected.',
  },
  {
    ruleId: 'content-ai-provider-key',
    category: 'secret_api_key_or_token',
    severity: 'critical',
    regex: /\b(sk-proj-[A-Za-z0-9_-]{20,}|sk-or-v1-[A-Za-z0-9]{20,}|sk-ant-[A-Za-z0-9_-]{20,}|gsk_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{32,})\b/,
    message: 'Secret AI provider API key (OpenAI/Groq/OpenRouter/Anthropic) detected.',
  },
  {
    ruleId: 'content-non-firebase-google-api-key',
    category: 'secret_api_key_or_token',
    severity: 'high',
    regex: /\bAIza[0-9A-Za-z_-]{35}\b/g,
    message: 'Unexpected Google API key detected (not matching allowlisted Firebase Web App config).',
    isAllowedMatch: (match, options) =>
      Boolean(options.allowedFirebaseWebApiKey && match === options.allowedFirebaseWebApiKey),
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

export function isScannableTextFile(filePath: string): boolean {
  const lower = filePath.toLowerCase();
  const base = lower.split('/').pop() ?? lower;
  if (!base.includes('.')) {
    // Extensionless files (e.g. pasted text blobs) MUST be scanned
    return true;
  }
  const ext = base.slice(base.lastIndexOf('.'));
  return TEXT_EXTENSIONS.has(ext);
}

export function scanPathForPrivacyViolations(relativeFilePath: string): PrivacyFinding[] {
  const normalized = relativeFilePath.replace(/\\/g, '/');
  const findings: PrivacyFinding[] = [];
  for (const rule of FORBIDDEN_PATH_PATTERNS) {
    if (rule.regex.test(normalized)) {
      findings.push({
        filePath: normalized,
        category: rule.category,
        severity: rule.severity,
        ruleId: rule.ruleId,
        message: rule.message,
      });
    }
  }
  return findings;
}

function redactSample(raw: string): string {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (clean.length <= 14) return `${clean.slice(0, 4)}***`;
  return `${clean.slice(0, 8)}...${clean.slice(-4)}`;
}

export function scanFileContentForPrivacyViolations(
  relativeFilePath: string,
  content: string,
  options: PrivacyScanOptions = {}
): PrivacyFinding[] {
  const normalized = relativeFilePath.replace(/\\/g, '/');
  const findings: PrivacyFinding[] = [];

  for (const rule of CONTENT_RULES) {
    if (rule.regex.global) {
      rule.regex.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = rule.regex.exec(content)) !== null) {
        const matchedText = match[0];
        if (rule.isAllowedMatch?.(matchedText, options)) {
          continue;
        }
        findings.push({
          filePath: normalized,
          category: rule.category,
          severity: rule.severity,
          ruleId: rule.ruleId,
          message: rule.message,
          sample: redactSample(matchedText),
        });
        break;
      }
    } else {
      const match = rule.regex.exec(content);
      if (match) {
        const matchedText = match[0];
        if (!rule.isAllowedMatch?.(matchedText, options)) {
          findings.push({
            filePath: normalized,
            category: rule.category,
            severity: rule.severity,
            ruleId: rule.ruleId,
            message: rule.message,
            sample: redactSample(matchedText),
          });
        }
      }
    }
  }

  return findings;
}

export function scanFileForPrivacyViolations(
  relativeFilePath: string,
  content: string | null,
  options: PrivacyScanOptions = {}
): PrivacyFinding[] {
  const pathFindings = scanPathForPrivacyViolations(relativeFilePath);
  const contentFindings =
    content !== null && isScannableTextFile(relativeFilePath)
      ? scanFileContentForPrivacyViolations(relativeFilePath, content, options)
      : [];
  return [...pathFindings, ...contentFindings];
}
