import crypto from 'node:crypto';
import type { WebSocket } from 'ws';
import {
  DEFAULT_SCORING_CONFIG,
  type QuestionDoc,
  type QuestionResponseState,
  type ScoringConfig,
} from '../src/types/exam';
import {
  canJoinGroupRoom,
  canStartGroupRoom,
  evaluateGroupParticipantSubmission,
  generateSecureRoomCode,
  normalizeRoomCode,
  rankGroupResults,
  type GroupRoomConfig,
  type GroupRoomDoc,
} from '../src/utils/groupTestEngine';
import type { RepositoryActor } from '../src/storage/repositorySchemas';
import { shouldHardDeleteGroupRoom } from '../src/utils/dataReplacementPolicy';
import type { GithubGatewayStore } from './githubGatewayStore';

interface ConnectedClient {
  ws: WebSocket;
  uid: string;
  role: RepositoryActor['role'];
  displayName: string;
  roomId: string;
}

export class GroupRoomHub {
  private readonly store: GithubGatewayStore;
  private readonly roomsById = new Map<string, GroupRoomDoc>();
  private readonly roomIdByCode = new Map<string, string>();
  private readonly clientsByRoom = new Map<string, Set<ConnectedClient>>();

  constructor(store: GithubGatewayStore) {
    this.store = store;
    this.hydratePersistedRooms();
  }

  private hydratePersistedRooms(): void {
    const persisted = this.store.listLocalDocsInPrefix<GroupRoomDoc>('private-data/v1/groups');
    for (const room of persisted) {
      if (room && typeof room.roomId === 'string' && typeof room.roomCode === 'string') {
        this.roomsById.set(room.roomId, room);
        if (room.status === 'waiting' || room.status === 'ready' || room.status === 'running') {
          this.roomIdByCode.set(room.roomCode, room.roomId);
        }
      }
    }
  }

  listAllRoomsForAdmin(): GroupRoomDoc[] {
    const now = Date.now();
    const list: GroupRoomDoc[] = [];
    for (const room of this.roomsById.values()) {
      if ((room.status === 'created' || room.status === 'waiting') && now > room.expiresAtMs) {
        room.status = 'expired';
      }
      list.push(this.sanitizeRoomForViewer(room, { uid: 'admin', role: 'admin' }));
    }
    return list.sort((a, b) => b.createdAtMs - a.createdAtMs);
  }

  private sanitizeRoomForViewer(
    room: GroupRoomDoc,
    viewer?: { uid: string; role: RepositoryActor['role'] }
  ): GroupRoomDoc {
    const isAdmin = viewer?.role === 'admin';
    const hasSubmitted = Boolean(viewer?.uid && room.results[viewer.uid]);
    const canRevealAnswers =
      isAdmin ||
      (hasSubmitted && (room.status === 'completed' || room.config.mode === 'challenge'));
    const canRevealExplanations =
      canRevealAnswers && (isAdmin || room.config.revealExplanationsAfterCompletion !== false);

    const sanitizedQuestions: QuestionDoc[] = (room.lockedQuestions || []).map((q) => {
      if (!canRevealAnswers) {
        const {
          explanationEn: _eEn,
          explanationHi: _eHi,
          shortTrick: _st,
          ...rest
        } = q;
        return {
          ...rest,
          correctIndex: -1 as unknown as QuestionDoc['correctIndex'],
        };
      }
      if (!canRevealExplanations) {
        const {
          explanationEn: _eEn,
          explanationHi: _eHi,
          shortTrick: _st,
          ...rest
        } = q;
        return rest;
      }
      return q;
    });

    return {
      ...room,
      lockedQuestions: sanitizedQuestions,
      results: Object.fromEntries(
        rankGroupResults(room.results).map((r) => [r.uid, r])
      ),
    };
  }

  private broadcast(roomId: string, eventType: string, room: GroupRoomDoc): void {
    const clients = this.clientsByRoom.get(roomId);
    if (!clients || clients.size === 0) return;
    const serverNowMs = Date.now();
    for (const c of clients) {
      if (c.ws.readyState === 1) {
        try {
          c.ws.send(
            JSON.stringify({
              type: eventType,
              serverNowMs,
              room: this.sanitizeRoomForViewer(room, { uid: c.uid, role: c.role }),
            })
          );
        } catch {
          // ignore broken socket
        }
      }
    }
  }

  private async persistRoom(room: GroupRoomDoc, actor: RepositoryActor, commitMessage: string): Promise<void> {
    this.roomsById.set(room.roomId, room);
    this.roomIdByCode.set(room.roomCode, room.roomId);
    await this.store.writeDoc({
      repoPath: `private-data/v1/groups/${room.roomId}.json`,
      data: room,
      actor,
      commitMessage,
      skipPathWriteGuardForSystem: true,
    });
  }

  async createRoom(params: {
    actor: RepositoryActor;
    config: GroupRoomConfig;
    lockedQuestions: QuestionDoc[];
    expiryMinutes?: number;
  }): Promise<{ ok: boolean; room?: GroupRoomDoc; error?: string }> {
    if (!params.lockedQuestions || params.lockedQuestions.length === 0) {
      return { ok: false, error: 'Cannot create a group test with zero questions.' };
    }
    const now = Date.now();
    let roomCode = generateSecureRoomCode(8);
    let roomId = `grp_${roomCode.replace(/-/g, '')}`;
    while (this.roomIdByCode.has(roomCode) || this.roomsById.has(roomId)) {
      roomCode = generateSecureRoomCode(8);
      roomId = `grp_${roomCode.replace(/-/g, '')}`;
    }

    const expiryMs = Math.max(15, Math.min(7 * 24 * 60, params.expiryMinutes ?? 180)) * 60 * 1000;
    const room: GroupRoomDoc = {
      schemaVersion: 1,
      roomId,
      roomCode,
      hostUid: params.actor.uid,
      hostName: params.actor.displayName,
      status: 'waiting',
      config: {
        ...params.config,
        questionCount: params.lockedQuestions.length,
        questionIds: params.lockedQuestions.map((q) => q.id),
        maxParticipants: Math.max(2, Math.min(10, params.config.maxParticipants || 5)),
      },
      lockedQuestions: params.lockedQuestions,
      participants: [
        {
          uid: params.actor.uid,
          displayName: params.actor.displayName,
          isHost: true,
          isGuest: false,
          ready: false,
          connected: true,
          joinedAtMs: now,
          lastSeenAtMs: now,
          submissionStatus: 'joined',
        },
      ],
      createdAtMs: now,
      expiresAtMs:
        params.config.mode === 'challenge' && params.config.challengeDeadlineAtMs
          ? params.config.challengeDeadlineAtMs
          : now + expiryMs,
      startedAtMs: undefined,
      endsAtMs: undefined,
      results: {},
      updatedAtMs: now,
    };

    await this.persistRoom(room, params.actor, `chore(groups): create room ${room.roomCode}`);
    return { ok: true, room: this.sanitizeRoomForViewer(room, params.actor) };
  }

  listRoomsForUser(uid: string, role: RepositoryActor['role'] = 'student'): GroupRoomDoc[] {
    const now = Date.now();
    // Opportunistically purge expired temporary rooms with zero submissions before listing
    void this.purgeExpiredTemporaryRooms(now);
    const result: GroupRoomDoc[] = [];
    for (const room of this.roomsById.values()) {
      if (room.status === 'waiting' && now > room.expiresAtMs) {
        room.status = 'expired';
      }
      if (
        room.hostUid === uid ||
        room.participants.some((p) => p.uid === uid)
      ) {
        result.push(this.sanitizeRoomForViewer(room, { uid, role }));
      }
    }
    return result.sort((a, b) => b.createdAtMs - a.createdAtMs);
  }

  /**
   * Immediately disconnects all active WebSocket connections belonging to a given user UID
   * (called when a user's password or Login ID is replaced or their access is revoked).
   */
  disconnectUserSockets(uid: string): number {
    const cleanUid = uid.trim();
    if (!cleanUid) return 0;
    let closed = 0;
    for (const [roomId, clients] of this.clientsByRoom.entries()) {
      for (const client of Array.from(clients)) {
        if (client.uid === cleanUid) {
          clients.delete(client);
          try {
            client.ws.close(4401, 'Session invalidated by credential update');
          } catch {
            // ignore broken socket
          }
          closed += 1;
        }
      }
      if (clients.size === 0) {
        this.clientsByRoom.delete(roomId);
      }
    }
    return closed;
  }

  private async hardRemoveRoomRecord(room: GroupRoomDoc, actor: RepositoryActor, reason: string): Promise<boolean> {
    this.roomsById.delete(room.roomId);
    if (this.roomIdByCode.get(room.roomCode) === room.roomId) {
      this.roomIdByCode.delete(room.roomCode);
    }
    const clients = this.clientsByRoom.get(room.roomId);
    if (clients) {
      for (const c of Array.from(clients)) {
        try {
          c.ws.close(4410, reason);
        } catch {
          // ignore
        }
      }
      this.clientsByRoom.delete(room.roomId);
    }
    const del = await this.store.deleteDoc({
      repoPath: `private-data/v1/groups/${room.roomId}.json`,
      actor,
      commitMessage: `chore(groups): hard delete temporary room ${room.roomCode} (${reason})`,
      skipPathWriteGuardForSystem: true,
    });
    return del.deleted;
  }

  /**
   * Physically purges expired or cancelled temporary group rooms with zero finalized results.
   * Strictly preserves completed rooms and any room that holds finalized participant scores.
   */
  async purgeExpiredTemporaryRooms(
    nowMs = Date.now(),
    actor: RepositoryActor = {
      uid: 'system_cleanup',
      loginId: 'system_cleanup',
      role: 'admin',
      displayName: 'System Cleanup',
    }
  ): Promise<{ purgedRoomIds: string[]; preservedRooms: number }> {
    const purgedRoomIds: string[] = [];
    let preservedRooms = 0;

    for (const room of Array.from(this.roomsById.values())) {
      if (shouldHardDeleteGroupRoom(room, nowMs)) {
        const deleted = await this.hardRemoveRoomRecord(room, actor, 'expired_or_cancelled');
        if (deleted) {
          purgedRoomIds.push(room.roomId);
        }
      } else {
        preservedRooms += 1;
      }
    }
    return { purgedRoomIds, preservedRooms };
  }

  getRoom(roomId: string, actor: RepositoryActor): { ok: boolean; room?: GroupRoomDoc; statusCode: number; error?: string } {
    if (actor.role === 'guest' && actor.scopedRoomId !== roomId) {
      return { ok: false, statusCode: 403, error: 'Guest sessions are strictly limited to their joined group exam room.' };
    }
    const room = this.roomsById.get(roomId);
    if (!room) return { ok: false, statusCode: 404, error: 'Group room not found.' };
    if (
      actor.role !== 'admin' &&
      room.hostUid !== actor.uid &&
      !room.participants.some((p) => p.uid === actor.uid)
    ) {
      return { ok: false, statusCode: 403, error: 'Access denied: you are not a participant of this private room.' };
    }
    if (room.status === 'waiting' && Date.now() > room.expiresAtMs) {
      room.status = 'expired';
    }
    return { ok: true, statusCode: 200, room: this.sanitizeRoomForViewer(room, actor) };
  }

  async joinByCode(
    rawCode: string,
    actor: RepositoryActor
  ): Promise<{ ok: boolean; statusCode: number; room?: GroupRoomDoc; error?: string }> {
    const code = normalizeRoomCode(rawCode);
    const roomId = this.roomIdByCode.get(code);
    if (!roomId) {
      return { ok: false, statusCode: 404, error: `Invalid or unknown room code "${code}".` };
    }
    const room = this.roomsById.get(roomId);
    if (!room) {
      return { ok: false, statusCode: 404, error: 'Group room no longer exists.' };
    }

    const now = Date.now();
    if (room.status === 'waiting' && now > room.expiresAtMs) {
      room.status = 'expired';
    }

    const check = canJoinGroupRoom(room, actor.uid, now);
    if (!check.allowed) {
      return { ok: false, statusCode: 403, error: check.reason || 'Cannot join this room.' };
    }

    const existing = room.participants.find((p) => p.uid === actor.uid);
    if (existing) {
      existing.connected = true;
      existing.lastSeenAtMs = now;
    } else {
      room.participants.push({
        uid: actor.uid,
        displayName: actor.displayName,
        isHost: false,
        isGuest: actor.role === 'guest' || Boolean(actor.isGuest),
        ready: false,
        connected: true,
        joinedAtMs: now,
        lastSeenAtMs: now,
        submissionStatus: 'joined',
      });
      // New entrant is Not Ready -> revert room status to 'waiting' if it was previously 'ready'
      if (room.status === 'ready') {
        room.status = 'waiting';
      }
    }
    room.updatedAtMs = now;
    await this.persistRoom(room, actor, `chore(groups): participant joined ${room.roomCode}`);
    this.broadcast(room.roomId, 'participant:joined', room);
    return { ok: true, statusCode: 200, room: this.sanitizeRoomForViewer(room, actor) };
  }

  async setParticipantReady(
    roomId: string,
    actor: RepositoryActor,
    ready: boolean
  ): Promise<{ ok: boolean; statusCode: number; room?: GroupRoomDoc; error?: string }> {
    if (actor.role === 'guest' && actor.scopedRoomId !== roomId) {
      return { ok: false, statusCode: 403, error: 'Guest sessions are strictly limited to their joined room.' };
    }
    const room = this.roomsById.get(roomId);
    if (!room) return { ok: false, statusCode: 404, error: 'Group room not found.' };
    const p = room.participants.find((part) => part.uid === actor.uid);
    if (!p) return { ok: false, statusCode: 403, error: 'Not a participant in this room.' };
    if (room.status !== 'created' && room.status !== 'waiting' && room.status !== 'ready') {
      return { ok: false, statusCode: 409, error: `Cannot toggle ready in "${room.status}" state.` };
    }
    p.ready = Boolean(ready);
    p.submissionStatus = p.ready ? 'ready' : 'joined';
    p.lastSeenAtMs = Date.now();
    room.status =
      room.participants.length >= 1 && room.participants.every((x) => x.ready)
        ? 'ready'
        : 'waiting';
    room.updatedAtMs = Date.now();
    await this.persistRoom(room, actor, `chore(groups): participant ready ${room.roomCode}`);
    this.broadcast(room.roomId, 'participant:ready', room);
    return { ok: true, statusCode: 200, room: this.sanitizeRoomForViewer(room, actor) };
  }

  async startRoom(
    roomId: string,
    actor: RepositoryActor
  ): Promise<{ ok: boolean; statusCode: number; room?: GroupRoomDoc; error?: string }> {
    if (actor.role === 'guest') {
      return { ok: false, statusCode: 403, error: 'Only the room host can start the live group test.' };
    }
    const room = this.roomsById.get(roomId);
    if (!room) return { ok: false, statusCode: 404, error: 'Group room not found.' };
    if (room.hostUid !== actor.uid && actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only the room host can start the live group test.' };
    }
    if (room.status === 'running') {
      return { ok: true, statusCode: 200, room: this.sanitizeRoomForViewer(room, actor) };
    }
    if (room.status !== 'created' && room.status !== 'waiting' && room.status !== 'ready') {
      return { ok: false, statusCode: 409, error: `Room cannot be started from "${room.status}" state.` };
    }
    const startGate = canStartGroupRoom(room);
    if (!startGate.canStart) {
      return {
        ok: false,
        statusCode: 409,
        error: startGate.reason || 'Waiting for all members to be ready...',
      };
    }
    const now = Date.now();
    room.status = 'running';
    room.startedAtMs = now;
    room.endsAtMs = now + room.config.durationMinutes * 60 * 1000;
    room.updatedAtMs = now;
    for (const p of room.participants) {
      if (p.submissionStatus === 'joined' || p.submissionStatus === 'ready') {
        p.submissionStatus = 'in_progress';
      }
    }
    await this.persistRoom(room, actor, `chore(groups): start live room ${room.roomCode}`);
    this.broadcast(room.roomId, 'room:started', room);
    return { ok: true, statusCode: 200, room: this.sanitizeRoomForViewer(room, actor) };
  }

  async submitAttempt(params: {
    roomId: string;
    actor: RepositoryActor;
    responses: Record<string, QuestionResponseState>;
    totalTimeSec: number;
    scoringConfig?: ScoringConfig;
    autoSubmitted?: boolean;
  }): Promise<{ ok: boolean; statusCode: number; room?: GroupRoomDoc; error?: string }> {
    if (params.actor.role === 'guest' && params.actor.scopedRoomId !== params.roomId) {
      return { ok: false, statusCode: 403, error: 'Guest sessions can only submit to their joined room.' };
    }
    const room = this.roomsById.get(params.roomId);
    if (!room) return { ok: false, statusCode: 404, error: 'Group room not found.' };

    const participant = room.participants.find((p) => p.uid === params.actor.uid);
    if (!participant) {
      return { ok: false, statusCode: 403, error: 'Only joined room participants may submit.' };
    }

    // Strict anti-duplicate submission protection
    if (room.results[params.actor.uid]) {
      return {
        ok: false,
        statusCode: 409,
        error: 'Duplicate submission rejected: your attempt for this group test is already finalized.',
      };
    }

    if (room.status !== 'running') {
      return {
        ok: false,
        statusCode: 409,
        error: `Submissions are only accepted while the room is running (current state: ${room.status}).`,
      };
    }

    const now = Date.now();
    const clampedTotalTimeSec = Math.max(
      0,
      Math.min(room.config.durationMinutes * 60 + 60, Math.round(params.totalTimeSec || 0))
    );
    const { result } = evaluateGroupParticipantSubmission({
      room,
      uid: params.actor.uid,
      displayName: participant.displayName,
      isGuest: Boolean(participant.isGuest || params.actor.role === 'guest'),
      responses: params.responses,
      totalTimeSec: clampedTotalTimeSec,
      // Authoritative scoring uses server-stored room.config.positiveMarks/negativeMarks + DEFAULT_SCORING_CONFIG (never trust client scoringConfig)
      scoringConfig: DEFAULT_SCORING_CONFIG,
      autoSubmitted: params.autoSubmitted,
      nowMs: now,
    });

    room.results[params.actor.uid] = result;
    const ranked = rankGroupResults(room.results);
    room.results = Object.fromEntries(ranked.map((r) => [r.uid, r]));

    participant.submittedAtMs = now;
    participant.submissionStatus = 'submitted';
    room.updatedAtMs = now;

    // Auto-complete live room once all joined participants submit
    const allSubmitted =
      room.config.mode === 'live' &&
      room.participants.length > 0 &&
      room.participants.every((p) => Boolean(room.results[p.uid]));
    if (allSubmitted) {
      room.status = 'completed';
      room.completedAtMs = now;
    }

    await this.persistRoom(
      room,
      params.actor,
      `chore(groups): submit attempt for ${room.roomCode}`
    );
    this.broadcast(
      room.roomId,
      allSubmitted ? 'room:completed' : 'participant:submitted',
      room
    );
    return { ok: true, statusCode: 200, room: this.sanitizeRoomForViewer(room, params.actor) };
  }

  async cancelRoom(
    roomId: string,
    actor: RepositoryActor
  ): Promise<{ ok: boolean; statusCode: number; room?: GroupRoomDoc; deleted?: boolean; error?: string }> {
    const room = this.roomsById.get(roomId);
    if (!room) return { ok: false, statusCode: 404, error: 'Group room not found.' };
    if (room.hostUid !== actor.uid && actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only the room host may cancel the room.' };
    }
    room.status = 'cancelled';
    room.updatedAtMs = Date.now();
    const finalSnapshot = this.sanitizeRoomForViewer(room, actor);
    this.broadcast(room.roomId, 'room:cancelled', room);

    // Hard Deletion Policy: if no finalized results exist, physically delete the temporary room record
    // from memory, roomCode index, sockets, and persistent storage instead of leaving a cancelled copy.
    if (Object.keys(room.results || {}).length === 0) {
      const deleted = await this.hardRemoveRoomRecord(room, actor, 'room_cancelled');
      return { ok: true, statusCode: 200, room: finalSnapshot, deleted };
    }

    await this.persistRoom(room, actor, `chore(groups): cancel room ${room.roomCode}`);
    return { ok: true, statusCode: 200, room: finalSnapshot, deleted: false };
  }

  attachWebSocket(ws: WebSocket, roomId: string, actor: RepositoryActor): void {
    const room = this.roomsById.get(roomId);
    if (
      !room ||
      (actor.role === 'guest' && actor.scopedRoomId !== roomId) ||
      (actor.role !== 'admin' &&
        room.hostUid !== actor.uid &&
        !room.participants.some((p) => p.uid === actor.uid))
    ) {
      ws.close(4403, 'Unauthorized room access');
      return;
    }

    if (!this.clientsByRoom.has(roomId)) {
      this.clientsByRoom.set(roomId, new Set());
    }
    const client: ConnectedClient = {
      ws,
      uid: actor.uid,
      role: actor.role,
      displayName: actor.displayName,
      roomId,
    };
    this.clientsByRoom.get(roomId)!.add(client);

    const participant = room.participants.find((p) => p.uid === actor.uid);
    if (participant) {
      participant.connected = true;
      participant.lastSeenAtMs = Date.now();
      if (room.status === 'running' && participant.submissionStatus === 'disconnected') {
        participant.submissionStatus = 'in_progress';
      }
    }

    // Initial full state sync with server-authoritative clock (answer-sanitized for viewer)
    ws.send(
      JSON.stringify({
        type: 'room:state',
        serverNowMs: Date.now(),
        room: this.sanitizeRoomForViewer(room, actor),
      })
    );

    ws.on('close', () => {
      const set = this.clientsByRoom.get(roomId);
      set?.delete(client);
      // Important Part J4 rule: if host disconnects during running exam, room continues according to authoritative timing!
      const p = room.participants.find((x) => x.uid === actor.uid);
      if (p) {
        p.connected = false;
        p.lastSeenAtMs = Date.now();
        if (room.status === 'running' && p.submissionStatus === 'in_progress') {
          p.submissionStatus = 'disconnected';
        }
      }
      this.broadcast(roomId, 'participant:presence', room);
    });
  }
}
