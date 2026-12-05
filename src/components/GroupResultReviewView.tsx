import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Languages,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import {
  SUBJECT_LABELS,
  type LanguageMode,
  type QuestionDoc,
  type QuestionResponseState,
} from '../types/exam';
import { formatSeconds, type CalculatedTestOutcome } from '../utils/examEngine';
import { resolveBilingualQuestionView } from '../utils/examTimer';
import {
  buildFullGroupStandings,
  type GroupRoomDoc,
} from '../utils/groupTestEngine';
import { QuestionTimeGraph } from './QuestionTimeGraph';

interface GroupResultReviewViewProps {
  room: GroupRoomDoc;
  currentUid: string;
  isGuestParticipant?: boolean;
  questions: QuestionDoc[];
  responsesById: Record<string, QuestionResponseState>;
  outcome: CalculatedTestOutcome;
  defaultLang?: LanguageMode;
  liveSyncConnected?: boolean;
  onRefreshRoom?: () => Promise<void> | void;
  onExit: () => void;
}

type ReviewFilter = 'all' | 'correct' | 'wrong' | 'unattempted';

export const GroupResultReviewView: React.FC<GroupResultReviewViewProps> = ({
  room,
  currentUid,
  isGuestParticipant = false,
  questions,
  responsesById,
  outcome,
  defaultLang = 'en',
  liveSyncConnected = false,
  onRefreshRoom,
  onExit,
}) => {
  const [activeTab, setActiveTab] = useState<'leaderboard' | 'review'>('leaderboard');
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');
  const [lang, setLang] = useState<LanguageMode>(defaultLang);
  const [refreshing, setRefreshing] = useState(false);

  const standings = useMemo(() => buildFullGroupStandings(room), [room]);
  const myRow = useMemo(
    () => standings.rows.find((r) => r.uid === currentUid) ?? null,
    [standings.rows, currentUid]
  );

  const answersRevealed = useMemo(
    () => questions.some((q) => typeof q.correctIndex === 'number' && q.correctIndex >= 0),
    [questions]
  );

  const reviewItems = useMemo(() => {
    return questions.map((q, idx) => {
      const resp = responsesById[q.id];
      const selectedIndex = resp ? resp.selectedIndex : -1;
      const isRevealed = typeof q.correctIndex === 'number' && q.correctIndex >= 0;
      const status: 'correct' | 'wrong' | 'unattempted' | 'pending_reveal' =
        selectedIndex < 0
          ? 'unattempted'
          : !isRevealed
            ? 'pending_reveal'
            : selectedIndex === q.correctIndex
              ? 'correct'
              : 'wrong';
      return {
        q,
        index: idx,
        selectedIndex,
        timeSpentSec: resp?.timeSpentSec ?? 0,
        status,
      };
    });
  }, [questions, responsesById]);

  const filteredReview = useMemo(() => {
    if (reviewFilter === 'all') return reviewItems;
    return reviewItems.filter((item) => item.status === reviewFilter);
  }, [reviewItems, reviewFilter]);

  const handleManualRefresh = async () => {
    if (!onRefreshRoom || refreshing) return;
    setRefreshing(true);
    try {
      await onRefreshRoom();
    } finally {
      setRefreshing(false);
    }
  };

  const letters = ['A', 'B', 'C', 'D'];
  const totalTimeSec =
    myRow?.totalTimeSec ??
    Math.max(
      1,
      Object.values(responsesById).reduce((acc, r) => acc + Math.max(0, r.timeSpentSec || 0), 0)
    );

  return (
    <div
      className="min-h-screen bg-[#F6F8FC] dark:bg-[#0e121a] text-slate-900 dark:text-slate-100"
      data-testid="group-result-review-view"
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1629] px-4 py-3.5 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              <span>Group Exam Result &amp; Review</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{room.roomCode}</span>
              {isGuestParticipant && (
                <span className="rounded bg-amber-100 dark:bg-amber-900/50 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 dark:text-amber-200">
                  One-Time Guest
                </span>
              )}
            </div>
            <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
              {room.config.title}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {onRefreshRoom && (
              <button
                type="button"
                onClick={() => void handleManualRefresh()}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#16213A] px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>Refresh Standings</span>
              </button>
            )}
            <button
              type="button"
              onClick={onExit}
              data-testid="group-result-exit-btn"
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${
                isGuestParticipant
                  ? 'bg-red-700 hover:bg-red-800 text-white'
                  : 'bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white'
              }`}
            >
              {isGuestParticipant ? (
                <>
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Exit &amp; End Guest Session</span>
                </>
              ) : (
                <>
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Back to Dashboard</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
        {/* Top KPI Summary Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Users className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
              <span>Total Participants</span>
            </div>
            <div
              className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums"
              data-testid="group-total-participants"
            >
              {standings.totalParticipants}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {standings.submittedCount} of {standings.totalParticipants} submitted
              {liveSyncConnected ? ' · Live updating' : ''}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Trophy className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
              <span>Your Group Rank</span>
            </div>
            <div
              className="mt-1.5 font-mono text-2xl font-bold text-amber-700 dark:text-amber-400 tabular-nums"
              data-testid="group-my-rank"
            >
              {myRow?.rank ? `#${myRow.rank}` : '—'}
              <span className="ml-1.5 text-xs font-normal text-slate-500 dark:text-slate-400">
                / {standings.totalParticipants}
              </span>
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {myRow?.tied ? 'Tied rank · Canonical tie-break' : 'Top-to-bottom group ranking'}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              <span>Your Total Score</span>
            </div>
            <div
              className="mt-1.5 font-mono text-2xl font-bold text-blue-700 dark:text-blue-400 tabular-nums"
              data-testid="group-my-score"
            >
              {outcome.score}
              <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                {' '}
                / {outcome.maxScore}
              </span>
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              +{room.config.positiveMarks} correct · -{room.config.negativeMarks} wrong
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Clock className="h-3.5 w-3.5 text-violet-600" aria-hidden="true" />
              <span>Accuracy &amp; Breakdown</span>
            </div>
            <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {outcome.accuracy}%
            </div>
            <div className="mt-0.5 text-[11px] font-mono text-slate-600 dark:text-slate-400 tabular-nums">
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold">{outcome.correctCount}C</span>
              {' · '}
              <span className="text-red-700 dark:text-red-400 font-semibold">{outcome.wrongCount}W</span>
              {' · '}
              <span>{outcome.skippedCount}U</span>
              {' · '}
              <span>{formatSeconds(totalTimeSec)}</span>
            </div>
          </div>
        </section>

        {/* View Switcher Tabs (Leaderboard + Personal Review — both always accessible to everyone) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('leaderboard')}
              data-testid="group-tab-leaderboard"
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${
                activeTab === 'leaderboard'
                  ? 'bg-slate-900 dark:bg-blue-600 text-white'
                  : 'bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Group Ranking Board ({standings.totalParticipants})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('review')}
              data-testid="group-tab-review"
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${
                activeTab === 'review'
                  ? 'bg-slate-900 dark:bg-blue-600 text-white'
                  : 'bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>My Answer Key &amp; Solutions ({questions.length} Qs)</span>
            </button>
          </div>

          {activeTab === 'review' && (
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'en' ? 'hi' : 'en'))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111A2E] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <Languages className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
              <span>Language: {lang === 'en' ? 'English' : 'हिन्दी'}</span>
            </button>
          )}
        </div>

        {/* SHARED GROUP LEADERBOARD (TOP-TO-BOTTOM RANKING) */}
        {activeTab === 'leaderboard' && (
          <section
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 sm:p-6 space-y-4"
            data-testid="group-leaderboard-section"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  Shared Group Leaderboard — Rank #1 to #{standings.totalParticipants}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ranked by Total Score → Accuracy % → Lowest Time Taken. Updates automatically as remaining members finish.
                </p>
              </div>
              <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-3 py-1.5 font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                {standings.submittedCount} / {standings.totalParticipants} Submitted
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs tabular-nums" data-testid="group-leaderboard-table">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="px-3.5 py-3 font-semibold">Rank</th>
                    <th className="px-3.5 py-3 font-semibold">Participant</th>
                    <th className="px-3.5 py-3 font-semibold">Total Score</th>
                    <th className="px-3.5 py-3 font-semibold">Correct / Wrong / Unattempted</th>
                    <th className="px-3.5 py-3 font-semibold">Accuracy</th>
                    <th className="px-3.5 py-3 font-semibold">Time Taken</th>
                    <th className="px-3.5 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {standings.rows.map((row) => {
                    const isMe = row.uid === currentUid;
                    return (
                      <tr
                        key={row.uid}
                        className={
                          isMe
                            ? 'bg-blue-50/70 dark:bg-blue-950/30'
                            : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                        }
                      >
                        <td className="px-3.5 py-3 font-mono font-bold text-slate-900 dark:text-white">
                          {row.rank !== null ? (
                            <span
                              className={`inline-flex items-center rounded px-2 py-0.5 ${
                                row.rank === 1
                                  ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200'
                                  : row.rank === 2
                                    ? 'bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-slate-100'
                                    : row.rank === 3
                                      ? 'bg-orange-100 dark:bg-orange-900/40 text-orange-900 dark:text-orange-200'
                                      : 'text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              #{row.rank}
                              {row.tied ? ' (Tie)' : ''}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-3.5 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {row.displayName}
                            </span>
                            {isMe && (
                              <span className="rounded bg-blue-100 dark:bg-blue-900/50 px-1.5 py-0.5 text-[10px] font-bold text-blue-800 dark:text-blue-200">
                                You
                              </span>
                            )}
                            {row.isHost && (
                              <span className="rounded bg-emerald-100 dark:bg-emerald-900/40 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-200">
                                Host
                              </span>
                            )}
                            {row.isGuest && (
                              <span className="rounded bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-200">
                                Guest
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-3.5 py-3 font-mono font-bold text-blue-700 dark:text-blue-400">
                          {row.submitted ? `${row.score} / ${row.maxScore}` : 'In Progress'}
                        </td>
                        <td className="px-3.5 py-3 font-mono">
                          {row.submitted ? (
                            <span>
                              <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                                {row.correctCount}
                              </span>
                              {' / '}
                              <span className="text-red-700 dark:text-red-400 font-semibold">
                                {row.wrongCount}
                              </span>
                              {' / '}
                              <span className="text-slate-500">{row.skippedCount}</span>
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-3.5 py-3 font-mono font-semibold text-slate-800 dark:text-slate-200">
                          {row.submitted ? `${row.accuracy}%` : '—'}
                        </td>
                        <td className="px-3.5 py-3 font-mono text-slate-700 dark:text-slate-300">
                          {row.submitted ? formatSeconds(row.totalTimeSec) : '—'}
                        </td>
                        <td className="px-3.5 py-3">
                          {row.submitted ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Submitted</span>
                            </span>
                          ) : (
                            <span className="font-medium text-amber-700 dark:text-amber-400">
                              Attempting...
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {isGuestParticipant && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 px-4 py-3 text-xs text-amber-950 dark:text-amber-100">
                <strong>One-Time Guest Notice:</strong> Review your personal answer key &amp; solutions using the tab above before exiting. Clicking <strong>Exit &amp; End Guest Session</strong> permanently closes this single-use guest session.
              </div>
            )}
          </section>
        )}

        {/* PERSONAL ANSWER KEY & SOLUTION REVIEW */}
        {activeTab === 'review' && (
          <section className="space-y-4" data-testid="group-personal-review-section">
            {!answersRevealed && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-xs text-amber-950 dark:text-amber-100">
                <strong>Answer Key Locked Until Completion:</strong> Correct answers and solutions remain hidden while other participants are still taking this live test. Click <strong>Refresh Standings</strong> once everyone finishes.
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ['all', `All (${reviewItems.length})`],
                  ['correct', `Correct (${outcome.correctCount})`],
                  ['wrong', `Wrong (${outcome.wrongCount})`],
                  ['unattempted', `Unattempted (${outcome.skippedCount})`],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setReviewFilter(id)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                    reviewFilter === id
                      ? 'bg-blue-700 text-white'
                      : 'bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <QuestionTimeGraph
              onSelectQuestionNumber={(qNum) => {
                setReviewFilter('all');
                window.setTimeout(() => {
                  document.getElementById(`group-sol-q-${qNum}`)?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center',
                  });
                }, 30);
              }}
              items={reviewItems.map((it) => ({
                questionNumber: it.index + 1,
                subject: it.q.subject,
                topic: it.q.topic,
                timeSpentSec: it.timeSpentSec,
                isCorrect: it.status === 'correct',
                isSkipped: it.status === 'unattempted',
              }))}
            />

            <div className="space-y-4">
              {filteredReview.map(({ q, index, selectedIndex, timeSpentSec, status }) => {
                const view = resolveBilingualQuestionView({ question: q, lang });
                const explanation =
                  view.primaryExplanation || q.explanationEn || q.explanationHi || '';

                return (
                  <article
                    key={q.id}
                    id={`group-sol-q-${index + 1}`}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 space-y-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          Q{index + 1}
                        </span>
                        <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-medium text-slate-700 dark:text-slate-300">
                          {SUBJECT_LABELS[q.subject]?.short || q.subject} · {q.topic}
                        </span>
                        <span className="font-mono text-slate-500 dark:text-slate-400">
                          Time: {timeSpentSec}s
                        </span>
                      </div>

                      {status === 'correct' && (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-100 dark:bg-emerald-900/40 px-2.5 py-0.5 font-semibold text-emerald-800 dark:text-emerald-200">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Correct (+{room.config.positiveMarks})</span>
                        </span>
                      )}
                      {status === 'wrong' && (
                        <span className="inline-flex items-center gap-1 rounded bg-red-100 dark:bg-red-900/40 px-2.5 py-0.5 font-semibold text-red-800 dark:text-red-200">
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Wrong (-{room.config.negativeMarks})</span>
                        </span>
                      )}
                      {status === 'unattempted' && (
                        <span className="rounded bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 font-semibold text-slate-600 dark:text-slate-300">
                          Unattempted (0)
                        </span>
                      )}
                      {status === 'pending_reveal' && (
                        <span className="rounded bg-amber-100 dark:bg-amber-900/40 px-2.5 py-0.5 font-semibold text-amber-800 dark:text-amber-200">
                          Submitted · Answer Locked
                        </span>
                      )}
                    </div>

                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-relaxed text-slate-900 dark:text-slate-100 whitespace-pre-line">
                        {view.primaryStem}
                      </p>
                      {view.secondaryStem && view.secondaryStem !== view.primaryStem && (
                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 whitespace-pre-line">
                          {view.secondaryStem}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      {view.primaryOptions.map((optText, optIdx) => {
                        const secondaryOpt = view.secondaryOptions?.[optIdx]?.trim() || '';
                        const isRevealed = typeof q.correctIndex === 'number' && q.correctIndex >= 0;
                        const isCorrectOpt = isRevealed && optIdx === q.correctIndex;
                        const isUserChoice = optIdx === selectedIndex;
                        let boxClass =
                          'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0B1020] text-slate-800 dark:text-slate-200';
                        if (isCorrectOpt) {
                          boxClass =
                            'border-emerald-400 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-950 dark:text-emerald-100 font-semibold';
                        } else if (isUserChoice && isRevealed && !isCorrectOpt) {
                          boxClass =
                            'border-red-400 dark:border-red-700 bg-red-50 dark:bg-red-950/35 text-red-950 dark:text-red-100 font-semibold';
                        } else if (isUserChoice) {
                          boxClass =
                            'border-blue-400 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/35 text-blue-950 dark:text-blue-100 font-semibold';
                        }

                        return (
                          <div
                            key={optIdx}
                            className={`flex items-start justify-between gap-2 rounded-lg border px-3 py-2.5 ${boxClass}`}
                          >
                            <div className="flex items-start gap-2">
                              <span className="font-mono font-bold">{letters[optIdx] || optIdx + 1}.</span>
                              <div>
                                <div>{optText}</div>
                                {secondaryOpt && secondaryOpt !== optText && (
                                  <div className="mt-0.5 text-[11px] opacity-80">{secondaryOpt}</div>
                                )}
                              </div>
                            </div>
                            <div className="shrink-0 text-[10px] uppercase font-bold">
                              {isCorrectOpt && isUserChoice
                                ? 'Your Answer ✓'
                                : isCorrectOpt
                                  ? 'Correct Answer'
                                  : isUserChoice
                                    ? isRevealed
                                      ? 'Your Choice ✗'
                                      : 'Your Choice'
                                    : ''}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {(explanation || q.shortTrick) && (
                      <div className="rounded-lg border border-blue-200 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/25 p-3.5 text-xs space-y-1.5">
                        {explanation && (
                          <div>
                            <span className="font-bold text-blue-900 dark:text-blue-200">Solution: </span>
                            <span className="text-slate-800 dark:text-slate-200 whitespace-pre-line">
                              {explanation}
                            </span>
                          </div>
                        )}
                        {q.shortTrick && (
                          <div>
                            <span className="font-bold text-emerald-800 dark:text-emerald-300">
                              Exam Trick:{' '}
                            </span>
                            <span className="text-slate-800 dark:text-slate-200">{q.shortTrick}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}

              {filteredReview.length === 0 && (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  No questions match the selected filter.
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
