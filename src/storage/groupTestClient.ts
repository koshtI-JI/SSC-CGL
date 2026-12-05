import type { QuestionDoc, QuestionResponseState, ScoringConfig } from '../types/exam';
import type { GroupRoomConfig, GroupRoomDoc } from '../utils/groupTestEngine';
import { loadOneTimeGuestSession } from '../utils/guestSession';
import { getStoredGatewaySessionToken } from './repositoryDataAdapter';

function getGatewayBaseUrl(): string {
  const envBase =
    (typeof import.meta !== 'undefined' &&
      (import.meta as unknown as { env?: Record<string, string | undefined> }).env
        ?.VITE_GATEWAY_BASE_URL) ||
    '';
  return envBase.replace(/\/+$/, '');
}

function resolveActiveGroupToken(tokenOverride?: string | null): string | null {
  if (tokenOverride && tokenOverride.trim()) return tokenOverride.trim();
  const primary = getStoredGatewaySessionToken();
  if (primary) return primary;
  const guest = loadOneTimeGuestSession();
  return guest?.token ?? null;
}

function buildAuthHeaders(tokenOverride?: string | null): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = resolveActiveGroupToken(tokenOverride);
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export interface GroupWsEvent {
  type: string;
  serverNowMs: number;
  room: GroupRoomDoc;
}

export async function listMyGroupRooms(tokenOverride?: string | null): Promise<{
  ok: boolean;
  rooms: GroupRoomDoc[];
  serverNowMs: number;
  error?: string;
}> {
  try {
    const res = await fetch(`${getGatewayBaseUrl()}/api/groups`, {
      headers: buildAuthHeaders(tokenOverride),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, rooms: [], serverNowMs: Date.now(), error: json.error || `HTTP ${res.status}` };
    }
    return {
      ok: true,
      rooms: Array.isArray(json.rooms) ? (json.rooms as GroupRoomDoc[]) : [],
      serverNowMs: typeof json.serverNowMs === 'number' ? json.serverNowMs : Date.now(),
    };
  } catch (err) {
    return {
      ok: false,
      rooms: [],
      serverNowMs: Date.now(),
      error: err instanceof Error ? err.message : 'Group gateway unreachable.',
    };
  }
}

export async function listAdminGroupRoomsRemote(tokenOverride?: string | null): Promise<{
  ok: boolean;
  rooms: GroupRoomDoc[];
  serverNowMs: number;
  error?: string;
}> {
  try {
    const res = await fetch(`${getGatewayBaseUrl()}/api/admin/groups`, {
      headers: buildAuthHeaders(tokenOverride),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, rooms: [], serverNowMs: Date.now(), error: json.error || `HTTP ${res.status}` };
    }
    return {
      ok: true,
      rooms: Array.isArray(json.rooms) ? (json.rooms as GroupRoomDoc[]) : [],
      serverNowMs: typeof json.serverNowMs === 'number' ? json.serverNowMs : Date.now(),
    };
  } catch (err) {
    return {
      ok: false,
      rooms: [],
      serverNowMs: Date.now(),
      error: err instanceof Error ? err.message : 'Admin group history gateway unreachable.',
    };
  }
}

export async function createGroupRoomRemote(params: {
  config: GroupRoomConfig;
  lockedQuestions: QuestionDoc[];
  expiryMinutes?: number;
}): Promise<{ ok: boolean; room?: GroupRoomDoc; serverNowMs?: number; error?: string }> {
  try {
    const res = await fetch(`${getGatewayBaseUrl()}/api/groups`, {
      method: 'POST',
      headers: buildAuthHeaders(),
      body: JSON.stringify(params),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: json.error || `Failed to create group room (${res.status}).` };
    }
    return { ok: true, room: json.room as GroupRoomDoc, serverNowMs: json.serverNowMs };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error creating room.' };
  }
}

export async function joinGroupRoomByCodeRemote(
  roomCode: string
): Promise<{ ok: boolean; room?: GroupRoomDoc; serverNowMs?: number; error?: string }> {
  try {
    const res = await fetch(`${getGatewayBaseUrl()}/api/groups/join`, {
      method: 'POST',
      headers: buildAuthHeaders(),
      body: JSON.stringify({ roomCode }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: json.error || `Could not join room (${res.status}).` };
    }
    return { ok: true, room: json.room as GroupRoomDoc, serverNowMs: json.serverNowMs };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error joining room.' };
  }
}

export async function joinGroupRoomAsGuestRemote(
  roomCode: string,
  displayName: string
): Promise<{
  ok: boolean;
  room?: GroupRoomDoc;
  token?: string;
  guestUid?: string;
  displayName?: string;
  serverNowMs?: number;
  error?: string;
}> {
  try {
    const res = await fetch(`${getGatewayBaseUrl()}/api/groups/guest-join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomCode, displayName }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: json.error || `Could not join room as guest (${res.status}).` };
    }
    return {
      ok: true,
      room: json.room as GroupRoomDoc,
      token: String(json.token || ''),
      guestUid: String(json.guestUid || ''),
      displayName: String(json.displayName || displayName),
      serverNowMs: typeof json.serverNowMs === 'number' ? json.serverNowMs : Date.now(),
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error joining room as guest.' };
  }
}

export async function revokeGuestGatewayToken(token: string | null | undefined): Promise<void> {
  if (!token) return;
  try {
    await fetch(`${getGatewayBaseUrl()}/api/auth/logout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    // best-effort revocation
  }
}

export async function fetchGroupRoomRemote(
  roomId: string,
  tokenOverride?: string | null
): Promise<{ ok: boolean; room?: GroupRoomDoc; serverNowMs?: number; error?: string }> {
  try {
    const res = await fetch(`${getGatewayBaseUrl()}/api/groups/${encodeURIComponent(roomId)}`, {
      headers: buildAuthHeaders(tokenOverride),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: json.error || `Could not load room (${res.status}).` };
    }
    return { ok: true, room: json.room as GroupRoomDoc, serverNowMs: json.serverNowMs };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error loading room.' };
  }
}

export async function setGroupReadyRemote(
  roomId: string,
  ready: boolean,
  tokenOverride?: string | null
): Promise<{ ok: boolean; room?: GroupRoomDoc; error?: string }> {
  try {
    const res = await fetch(
      `${getGatewayBaseUrl()}/api/groups/${encodeURIComponent(roomId)}/ready`,
      {
        method: 'POST',
        headers: buildAuthHeaders(tokenOverride),
        body: JSON.stringify({ ready }),
      }
    );
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: json.error || `Ready toggle failed (${res.status}).` };
    return { ok: true, room: json.room as GroupRoomDoc };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error.' };
  }
}

export async function startGroupRoomRemote(
  roomId: string,
  tokenOverride?: string | null
): Promise<{ ok: boolean; room?: GroupRoomDoc; serverNowMs?: number; error?: string }> {
  try {
    const res = await fetch(
      `${getGatewayBaseUrl()}/api/groups/${encodeURIComponent(roomId)}/start`,
      {
        method: 'POST',
        headers: buildAuthHeaders(tokenOverride),
      }
    );
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: json.error || `Start room failed (${res.status}).` };
    return { ok: true, room: json.room as GroupRoomDoc, serverNowMs: json.serverNowMs };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error.' };
  }
}

export async function submitGroupAttemptRemote(params: {
  roomId: string;
  responses: Record<string, QuestionResponseState>;
  totalTimeSec: number;
  scoringConfig: ScoringConfig;
  autoSubmitted?: boolean;
  tokenOverride?: string | null;
}): Promise<{ ok: boolean; room?: GroupRoomDoc; error?: string }> {
  try {
    const res = await fetch(
      `${getGatewayBaseUrl()}/api/groups/${encodeURIComponent(params.roomId)}/submit`,
      {
        method: 'POST',
        headers: buildAuthHeaders(params.tokenOverride),
        body: JSON.stringify({
          responses: params.responses,
          totalTimeSec: params.totalTimeSec,
          scoringConfig: params.scoringConfig,
          autoSubmitted: params.autoSubmitted,
        }),
      }
    );
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: json.error || `Submission failed (${res.status}).` };
    return { ok: true, room: json.room as GroupRoomDoc };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error.' };
  }
}

export async function cancelGroupRoomRemote(
  roomId: string,
  tokenOverride?: string | null
): Promise<{ ok: boolean; room?: GroupRoomDoc; error?: string }> {
  try {
    const res = await fetch(
      `${getGatewayBaseUrl()}/api/groups/${encodeURIComponent(roomId)}/cancel`,
      {
        method: 'POST',
        headers: buildAuthHeaders(tokenOverride),
      }
    );
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: json.error || `Cancel failed (${res.status}).` };
    return { ok: true, room: json.room as GroupRoomDoc };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error.' };
  }
}

/**
 * Connects to the real-time WebSocket room relay (`/ws/groups`) with automatic reconnect.
 */
export function connectGroupRoomWebSocket(
  roomId: string,
  callbacks: {
    onEvent: (event: GroupWsEvent) => void;
    onConnectionChange?: (state: 'connecting' | 'connected' | 'disconnected') => void;
    tokenOverride?: string | null;
  }
): () => void {
  if (typeof window === 'undefined' || typeof WebSocket === 'undefined') {
    return () => {};
  }
  const token = resolveActiveGroupToken(callbacks.tokenOverride);
  if (!token) {
    callbacks.onConnectionChange?.('disconnected');
    return () => {};
  }

  let closed = false;
  let socket: WebSocket | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  const buildWsUrl = () => {
    const base = getGatewayBaseUrl();
    if (base) {
      const wsBase = base.replace(/^http/i, 'ws');
      return `${wsBase}/ws/groups?roomId=${encodeURIComponent(roomId)}`;
    }
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws/groups?roomId=${encodeURIComponent(roomId)}`;
  };

  const connect = () => {
    if (closed) return;
    callbacks.onConnectionChange?.('connecting');
    try {
      socket = new WebSocket(buildWsUrl());
      socket.onopen = () => {
        if (closed || !socket) return;
        try {
          socket.send(JSON.stringify({ type: 'auth', token, roomId }));
          callbacks.onConnectionChange?.('connected');
        } catch {
          callbacks.onConnectionChange?.('disconnected');
        }
      };
      socket.onmessage = (ev) => {
        try {
          const parsed = JSON.parse(String(ev.data)) as GroupWsEvent;
          if (parsed && parsed.room) {
            callbacks.onEvent(parsed);
          }
        } catch {
          // ignore malformed event
        }
      };
      socket.onclose = () => {
        if (closed) return;
        callbacks.onConnectionChange?.('disconnected');
        reconnectTimer = setTimeout(connect, 2000);
      };
      socket.onerror = () => {
        // close event handles reconnect
      };
    } catch {
      callbacks.onConnectionChange?.('disconnected');
    }
  };

  connect();

  return () => {
    closed = true;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    if (socket && socket.readyState <= 1) {
      try {
        socket.close();
      } catch {
        // ignore
      }
    }
  };
}
