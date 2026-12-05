import type { SyllabusCatalog, SyllabusNoteDoc } from '../utils/syllabusTaxonomy';
import type { MicroTopicProgressRecord } from '../utils/microTopicFilter';
import type { GroupRoomDoc } from '../utils/groupTestEngine';

export type RepositoryBackendKind = 'github_private_repo' | 'local_gateway_fs' | 'local_only';

export type RepoSyncStatus =
  | 'local_only'
  | 'pending_sync'
  | 'synced_github'
  | 'synced_local_gateway'
  | 'sync_failed'
  | 'conflict';

export interface RepositoryActor {
  role: 'admin' | 'student' | 'guest';
  uid: string;
  loginId: string;
  displayName: string;
  isGuest?: boolean;
  scopedRoomId?: string;
}

export interface RepositoryReadResult<T = unknown> {
  exists: boolean;
  path: string;
  sha: string | null;
  data: T | null;
  storageBackend: RepositoryBackendKind;
  updatedAtMs?: number;
}

export interface RepositoryWriteResult<T = unknown> {
  ok: boolean;
  path: string;
  sha: string | null;
  data: T;
  storageBackend: RepositoryBackendKind;
  syncStatus: RepoSyncStatus;
  conflict?: {
    remoteSha: string;
    remoteData: unknown;
    message: string;
  };
  error?: string;
}

export interface StudentSyllabusProgressDoc {
  schemaVersion: number;
  uid: string;
  topics: Record<string, MicroTopicProgressRecord>;
  updatedAtMs: number;
}

export interface NotesCollectionDoc {
  schemaVersion: number;
  notes: SyllabusNoteDoc[];
  updatedAtMs: number;
}

const ALLOWED_V1_PATH_REGEX =
  /^private-data\/v1\/(?:auth\/[a-z0-9_-]+\.json|admin\/[a-z0-9_-]+\.json|students\/[a-zA-Z0-9_-]{2,64}\/(?:profile|progress|revision-vault|activity|syllabus-progress)\.json|students\/[a-zA-Z0-9_-]{2,64}\/attempts\/[a-zA-Z0-9_-]{2,80}\.json|questions\/[a-zA-Z0-9_-]{2,80}\.json|tests\/[a-zA-Z0-9_-]{2,80}\.json|syllabus\/catalog\.json|syllabus\/notes\/[a-zA-Z0-9_-]{2,80}\.json|groups\/[a-zA-Z0-9_-]{2,80}\.json)$/;

/**
 * Validates canonical repository data path and enforces role + UID ownership.
 * Blocks path traversal, arbitrary repo paths, public/ or src/ writes, guest access, and cross-student access.
 */
export function validateRepositoryDataPath(
  rawPath: string,
  actor: RepositoryActor,
  operation: 'read' | 'write'
): { ok: boolean; normalizedPath?: string; reason?: string } {
  if (actor.role === 'guest' || actor.isGuest) {
    return {
      ok: false,
      reason: 'Sandboxed guest sessions cannot access repository documents.',
    };
  }
  const path = String(rawPath || '').trim().replace(/\\/g, '/');
  if (!path || path.startsWith('/') || path.includes('..') || path.includes('//')) {
    return { ok: false, reason: 'Invalid repository path: traversal or malformed segments rejected.' };
  }
  if (!ALLOWED_V1_PATH_REGEX.test(path)) {
    return {
      ok: false,
      reason: `Path "${path}" is outside the allowed private-data/v1/ schema namespace.`,
    };
  }

  // auth/ and admin/ are strictly admin-only
  if (path.startsWith('private-data/v1/auth/') || path.startsWith('private-data/v1/admin/')) {
    if (actor.role !== 'admin') {
      return { ok: false, reason: 'Admin authorization required for auth/admin repository records.' };
    }
    return { ok: true, normalizedPath: path };
  }

  // Student personal records: owner student or admin
  const studentMatch = /^private-data\/v1\/students\/([^/]+)\//.exec(path);
  if (studentMatch) {
    const targetUid = studentMatch[1];
    if (actor.role === 'admin' || actor.uid === targetUid) {
      return { ok: true, normalizedPath: path };
    }
    return {
      ok: false,
      reason: `Forbidden: student "${actor.uid}" cannot ${operation} records belonging to "${targetUid}".`,
    };
  }

  // Shared syllabus, questions, tests: authenticated read for all, write for admin only
  if (
    path.startsWith('private-data/v1/syllabus/') ||
    path.startsWith('private-data/v1/questions/') ||
    path.startsWith('private-data/v1/tests/')
  ) {
    if (operation === 'read') {
      return { ok: true, normalizedPath: path };
    }
    if (actor.role === 'admin') {
      return { ok: true, normalizedPath: path };
    }
    return { ok: false, reason: 'Only administrators may modify canonical syllabus, notes, tests, or question bank.' };
  }

  // Group rooms: direct raw writes restricted to admin (participants use validated /api/groups/* endpoints)
  if (path.startsWith('private-data/v1/groups/')) {
    if (operation === 'read' || actor.role === 'admin') {
      return { ok: true, normalizedPath: path };
    }
    return {
      ok: false,
      reason: 'Use validated /api/groups endpoints for group room mutations.',
    };
  }

  return { ok: false, reason: 'Unsupported repository path.' };
}

export function validateRepositoryJsonPayload(
  repoPath: string,
  payload: unknown
): { ok: boolean; reason?: string } {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false, reason: 'Repository JSON payload must be a non-null JSON object.' };
  }
  const obj = payload as Record<string, unknown>;

  // Block plaintext password fields across every schema
  if ('currentPassword' in obj || 'password' in obj || 'githubToken' in obj) {
    return {
      ok: false,
      reason: 'Forbidden secret or plaintext password field detected in repository payload.',
    };
  }

  if (repoPath === 'private-data/v1/syllabus/catalog.json') {
    const catalog = obj as Partial<SyllabusCatalog>;
    if (typeof catalog.schemaVersion !== 'number' || !Array.isArray(catalog.subjects)) {
      return { ok: false, reason: 'Invalid SyllabusCatalog schema: schemaVersion and subjects[] required.' };
    }
    return { ok: true };
  }

  if (repoPath.startsWith('private-data/v1/syllabus/notes/')) {
    const notesDoc = obj as Partial<NotesCollectionDoc>;
    if (!Array.isArray(notesDoc.notes)) {
      return { ok: false, reason: 'Invalid syllabus notes schema: notes[] array required.' };
    }
    return { ok: true };
  }

  if (repoPath.endsWith('/syllabus-progress.json')) {
    const prog = obj as Partial<StudentSyllabusProgressDoc>;
    if (typeof prog.uid !== 'string' || !prog.topics || typeof prog.topics !== 'object') {
      return { ok: false, reason: 'Invalid StudentSyllabusProgressDoc schema: uid and topics map required.' };
    }
    return { ok: true };
  }

  if (repoPath.startsWith('private-data/v1/groups/')) {
    const room = obj as Partial<GroupRoomDoc>;
    if (!room.roomId || !room.roomCode || !room.hostUid || !room.config) {
      return { ok: false, reason: 'Invalid GroupRoomDoc schema.' };
    }
    return { ok: true };
  }

  return { ok: true };
}

/**
 * Conflict resolver for per-student syllabus progress:
 * Monotonically merges local and remote progress so newer progress is NEVER overwritten by older state.
 */
export function mergeStudentSyllabusProgress(
  localDoc: StudentSyllabusProgressDoc,
  remoteDoc: StudentSyllabusProgressDoc
): StudentSyllabusProgressDoc {
  const mergedTopics: Record<string, MicroTopicProgressRecord> = { ...remoteDoc.topics };

  for (const [topicId, localRec] of Object.entries(localDoc.topics)) {
    const remoteRec = mergedTopics[topicId];
    if (!remoteRec) {
      mergedTopics[topicId] = localRec;
      continue;
    }
    const localNewer = (localRec.updatedAtMs || 0) >= (remoteRec.updatedAtMs || 0);
    mergedTopics[topicId] = {
      microTopicId: topicId,
      subjectId: localRec.subjectId || remoteRec.subjectId,
      subSectionId: localRec.subSectionId || remoteRec.subSectionId,
      // Respect explicit uncheck only if local is strictly newer; otherwise preserve read state
      markedAsRead: localNewer ? localRec.markedAsRead : remoteRec.markedAsRead,
      lastReadAtMs: Math.max(localRec.lastReadAtMs || 0, remoteRec.lastReadAtMs || 0) || undefined,
      testsAttempted: Math.max(localRec.testsAttempted || 0, remoteRec.testsAttempted || 0),
      bestAccuracy: Math.max(localRec.bestAccuracy || 0, remoteRec.bestAccuracy || 0),
      lastPracticedAtMs:
        Math.max(localRec.lastPracticedAtMs || 0, remoteRec.lastPracticedAtMs || 0) || undefined,
      updatedAtMs: Math.max(localRec.updatedAtMs || 0, remoteRec.updatedAtMs || 0, Date.now()),
    };
  }

  return {
    schemaVersion: Math.max(localDoc.schemaVersion || 1, remoteDoc.schemaVersion || 1),
    uid: localDoc.uid || remoteDoc.uid,
    topics: mergedTopics,
    updatedAtMs: Math.max(localDoc.updatedAtMs || 0, remoteDoc.updatedAtMs || 0, Date.now()),
  };
}
