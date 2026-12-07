import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search, Trophy, Users } from 'lucide-react';
import { listAllGroupRoomsFromFirestore } from '../lib/groupRoomFirestore';
import { listAdminGroupRoomsRemote } from '../storage/groupTestClient';
import type { GroupRoomDoc, GroupRoomStatus } from '../utils/groupTestEngine';
import { formatDateTimeShort } from '../utils/examEngine';

const STATUS_STYLE: Record<GroupRoomStatus, string> = {
  created: 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
  waiting: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-300',
  ready: 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800/70 dark:bg-indigo-950/40 dark:text-indigo-300',
  running: 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800/70 dark:bg-blue-950/40 dark:text-blue-300',
  completed: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-300',
  cancelled: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300',
  expired: 'border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400',
};

export const AdminGroupExamHistoryPanel: React.FC = () => {
  const [rooms, setRooms] = useState<GroupRoomDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | GroupRoomStatus>('all');
  const [search, setSearch] = useState('');

  const loadRooms = async () => {
    setLoading(true);
    setError(null);
    try {
      const [remoteSettled, firestoreSettled] = await Promise.allSettled([
        listAdminGroupRoomsRemote(),
        listAllGroupRoomsFromFirestore(),
      ]);

      const byId = new Map<string, GroupRoomDoc>();
      const fsRooms = firestoreSettled.status === 'fulfilled' ? firestoreSettled.value : [];
      for (const room of fsRooms) {
        byId.set(room.roomId, room);
      }

      const remoteRes =
        remoteSettled.status === 'fulfilled'
          ? remoteSettled.value
          : { ok: false, rooms: [] as GroupRoomDoc[], error: 'Gateway unavailable' };

      if (remoteRes.ok && Array.isArray(remoteRes.rooms)) {
        for (const room of remoteRes.rooms) {
          const existing = byId.get(room.roomId);
          if (!existing || room.updatedAtMs >= existing.updatedAtMs) {
            byId.set(room.roomId, room);
          }
        }
      }

      const merged = Array.from(byId.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
      setRooms(merged);

      // Only show a non-blocking notice if remote failed AND Firestore had zero rooms AND error wasn't routine offline
      if (!remoteRes.ok && merged.length === 0 && firestoreSettled.status === 'rejected') {
        setError(remoteRes.error || 'Could not load Group Exam History.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch Group Exam History.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRooms();
  }, []);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return rooms.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!needle) return true;
      return (
        r.roomCode.toLowerCase().includes(needle) ||
        r.config.title.toLowerCase().includes(needle) ||
        r.hostName.toLowerCase().includes(needle) ||
        r.participants.some((p) => p.displayName.toLowerCase().includes(needle))
      );
    });
  }, [rooms, statusFilter, search]);

  const summary = useMemo(() => {
    let active = 0;
    let finished = 0;
    let guests = 0;
    for (const r of rooms) {
      if (r.status === 'waiting' || r.status === 'ready' || r.status === 'running') active += 1;
      if (r.status === 'completed') finished += 1;
      guests += r.participants.filter((p) => p.isGuest).length;
    }
    return { total: rooms.length, active, finished, guests };
  }, [rooms]);

  return (
    <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
            Multiplayer Audit Trail
          </p>
          <h2 className="mt-0.5 font-display text-lg font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
            <Users className="h-4 w-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
            <span>Group Exam History &amp; Live Rooms</span>
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 max-w-2xl">
            Inspect active and completed Group Mock Test rooms, participant readiness, temporary guest sessions, and final room leaderboards persisted by the server hub.
          </p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => void loadRooms()}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#18202c] px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0f1520] px-4 py-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Total Rooms</div>
          <div className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white tabular-nums">
            {summary.total}
          </div>
        </div>
        <div className="rounded-xl border border-blue-200/80 dark:border-blue-900/50 bg-blue-50/50 dark:bg-blue-950/20 px-4 py-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
            Active / Lobby
          </div>
          <div className="mt-1 font-display text-xl font-bold text-blue-700 dark:text-blue-400 tabular-nums">
            {summary.active}
          </div>
        </div>
        <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 px-4 py-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Completed
          </div>
          <div className="mt-1 font-display text-xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {summary.finished}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0f1520] px-4 py-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            One-Time Guests
          </div>
          <div className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white tabular-nums">
            {summary.guests}
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-xs text-amber-900 dark:text-amber-200"
        >
          {error}
        </div>
      )}

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by room code, title, host, or participant..."
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-slate-100"
          />
        </div>
        <select
          aria-label="Filter rooms by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | GroupRoomStatus)}
          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-100"
        >
          <option value="all">All Statuses</option>
          <option value="waiting">Waiting Lobby</option>
          <option value="ready">Ready</option>
          <option value="running">Running</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
          <option value="expired">Expired</option>
        </select>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 py-10 text-center text-xs text-slate-500">
          Loading persisted Group Exam rooms...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
          No Group Exam rooms recorded yet. Rooms created by VIP students appear here automatically.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((room) => {
            const rankedResults = Object.values(room.results ?? {}).sort(
              (a, b) => b.score - a.score || b.accuracy - a.accuracy || a.totalTimeSec - b.totalTimeSec
            );
            return (
              <article
                key={room.roomId}
                className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0f1520] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-blue-700 dark:text-blue-400">
                        {room.roomCode}
                      </span>
                      <span
                        className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${STATUS_STYLE[room.status]}`}
                      >
                        {room.status}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {room.config.mode === 'challenge' ? 'Challenge Mode' : 'Live Sync Mode'} · {room.config.questionCount} Qs · {room.config.durationMinutes} min
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-sm font-bold text-slate-900 dark:text-white">
                      {room.config.title}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Host: <strong className="text-slate-700 dark:text-slate-200">{room.hostName}</strong> · Created {formatDateTimeShort(room.createdAtMs)}
                      {room.startedAtMs ? ` · Started ${formatDateTimeShort(room.startedAtMs)}` : ''}
                      {room.completedAtMs ? ` · Completed ${formatDateTimeShort(room.completedAtMs)}` : ''}
                    </p>
                  </div>
                  <div className="text-right text-[11px] text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                    {room.participants.length} / {room.config.maxParticipants} joined
                  </div>
                </div>

                {/* Participants & Results */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {room.participants.map((p) => {
                    const res = room.results?.[p.uid];
                    const rankPos = rankedResults.findIndex((r) => r.uid === p.uid);
                    return (
                      <div
                        key={p.uid}
                        className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111A2E] px-3 py-2 text-xs flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {p.displayName}{' '}
                            {p.isHost && (
                              <span className="text-[10px] font-bold text-blue-700 dark:text-blue-400">(Host)</span>
                            )}
                            {p.isGuest && (
                              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">(Guest)</span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 capitalize">
                            Status: {p.submissionStatus}
                          </div>
                        </div>
                        {res ? (
                          <div className="text-right shrink-0 font-mono tabular-nums">
                            <div className="font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                              {rankPos === 0 && <Trophy className="h-3 w-3 text-amber-500" aria-hidden="true" />}
                              <span>{res.score} pts</span>
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {res.accuracy}% · {res.correctCount}/{room.config.questionCount}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[10px] font-mono text-slate-400">—</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
