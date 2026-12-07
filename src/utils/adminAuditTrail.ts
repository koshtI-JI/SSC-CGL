export type AdminAuditAction =
  | 'question_verify'
  | 'question_edit'
  | 'question_delete'
  | 'question_import'
  | 'report_override'
  | 'report_dismiss'
  | 'scoring_update'
  | 'bulk_action'
  | 'student_account_reset';

export interface AdminAuditEntry {
  id: string;
  action: AdminAuditAction;
  actor: string;
  targetId: string;
  summary: string;
  createdAtMs: number;
}

const AUDIT_STORAGE_KEY = 'getcgl_admin_audit_log_v1';
const MAX_AUDIT_ENTRIES = 250;

export function loadAdminAuditLog(): AdminAuditEntry[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(AUDIT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AdminAuditEntry[]) : [];
  } catch {
    return [];
  }
}

export function recordAdminAuditEntry(entry: Omit<AdminAuditEntry, 'id' | 'createdAtMs'>): AdminAuditEntry {
  const full: AdminAuditEntry = {
    id: `aud_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    createdAtMs: Date.now(),
    ...entry,
  };
  if (typeof localStorage !== 'undefined') {
    try {
      const prev = loadAdminAuditLog();
      const next = [full, ...prev].slice(0, MAX_AUDIT_ENTRIES);
      localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Non-blocking audit cache
    }
  }
  return full;
}
