import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Keyboard,
  MonitorCheck,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  XCircle,
} from 'lucide-react';
import { recordDailyQuestionActivity } from '../lib/firestoreService';
import {
  loadComputerLessonsData,
  type ComputerLessonCard,
  type ComputerMcqItem,
} from '../lib/questionService';
import type { StudentProfile } from '../types/exam';
import {
  COMPUTER_KNOWLEDGE_QUESTIONS,
  COMPUTER_QUIZ_COUNT,
  COMPUTER_QUIZ_DURATION_SECONDS,
  computeDestTypingMetrics,
  DEST_DEFAULT_MINUTES,
  DEST_DURATION_OPTIONS_MINUTES,
  DEST_PASSAGES,
  getDestTargetKeystrokesForMinutes,
  scoreComputerQuiz,
  type ComputerQuizQuestion,
} from '../utils/destSimulator';
import {
  loadDestSimulatorHistory,
  saveDestSimulatorRecord,
  shouldAutoSubmitDestTyping,
  type DestSimulatorHistoryRecord,
} from '../utils/destHistoryStore';
import { formatSeconds } from '../utils/examEngine';

interface DestComputerSimulatorProps {
  student: StudentProfile;
  onBack: () => void;
}

type SimulatorTab = 'typing' | 'computer';

const DEFAULT_COMPUTER_LESSONS: ComputerLessonCard[] = [
  {
    id: 'arch_cpu',
    title: '1. Computer Architecture & CPU',
    summary: 'Instruction cycle (Fetch-Decode-Execute), ALU, Control Unit, Registers, and System Buses.',
    bullets: [
      'Fastest to slowest memory: CPU Registers > L1/L2/L3 Cache > RAM (DRAM/SRAM) > NVMe/SSD > HDD > Optical.',
      '1 Nibble = 4 bits; 1 Byte = 8 bits; 1 KB = 1024 Bytes; 1 MB = 1024 KB; 1 GB = 1024 MB.',
    ],
  },
  {
    id: 'os_mem',
    title: '2. Operating Systems & Memory Management',
    summary: 'Kernel scheduling, Virtual Memory (Paging), Cache hit/miss, BIOS/UEFI POST boot flow.',
    bullets: [
      'RAM is volatile (loses data on power-off); ROM/EPROM/EEPROM & Flash hold non-volatile firmware.',
      'Virtual memory uses disk swap space to extend apparent addressable memory via page tables.',
    ],
  },
  {
    id: 'ms_office',
    title: '3. MS Office & Productivity Shortcuts',
    summary: 'High-frequency SSC Tier-II shortcuts in MS Word, Excel cell referencing, and PowerPoint.',
    bullets: [
      'Word: Ctrl+J (Justify), Ctrl+E (Center), Ctrl+K (Insert Hyperlink), Ctrl+Shift+N (Normal Style).',
      'Excel: $A$1 (Absolute Ref), Ctrl+; (Current Date), Ctrl+Shift+; (Time), F2 (Edit Active Cell).',
      'PowerPoint: F5 (Slide Show from Slide 1), Shift+F5 (From Current Slide).',
    ],
  },
  {
    id: 'networking',
    title: '4. Networking, OSI Model & Ports',
    summary: '7 OSI layers, TCP vs UDP, and standard application port numbers tested repeatedly.',
    bullets: [
      'OSI Layers: Physical(1) -> Data Link(2, Switch/MAC) -> Network(3, Router/IP) -> Transport(4, TCP/UDP) -> Session(5) -> Presentation(6) -> Application(7).',
      'Key Ports: FTP 20/21 · SSH 22 · SMTP 25 (Send Mail) · DNS 53 · HTTP 80 · POP3 110 · IMAP 143 · HTTPS 443.',
    ],
  },
  {
    id: 'cybersecurity',
    title: '5. Cyber Security & Malware Hygiene',
    summary: 'Phishing, Ransomware, Trojan, Worm, Firewall, Encryption, and Digital Signatures.',
    bullets: [
      'Virus needs host file execution; Worm self-replicates across networks; Trojan disguises as legitimate software.',
      'Firewall filters packets by port/IP rules; HTTPS uses TLS/SSL asymmetric+symmetric encryption.',
    ],
  },
];

function drawQuizSlice(
  pool: ComputerQuizQuestion[],
  topicFilter: string,
  count: number
): ComputerQuizQuestion[] {
  const filtered =
    topicFilter === 'all'
      ? pool
      : pool.filter((q) => q.topic.toLowerCase() === topicFilter.toLowerCase());
  const source = filtered.length > 0 ? filtered : pool;
  const copy = [...source];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy.slice(0, Math.min(count, copy.length));
}

export const DestComputerSimulator: React.FC<DestComputerSimulatorProps> = ({
  student,
  onBack,
}) => {
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [activeTab, setActiveTab] = useState<SimulatorTab>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'computer' : 'typing'
  );

  useEffect(() => {
    const onResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobileViewport(mobile);
      if (mobile) {
        setActiveTab('computer');
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // --- Module A: DEST Typing Test State (Strictly 1–5 Minutes) ---
  const [destDurationMin, setDestDurationMin] = useState<number>(DEST_DEFAULT_MINUTES);
  const totalDestSeconds = destDurationMin * 60;
  const targetKeystrokes = getDestTargetKeystrokesForMinutes(destDurationMin);

  const [selectedPassageId, setSelectedPassageId] = useState<string>(DEST_PASSAGES[0].id);
  const [typedText, setTypedText] = useState('');
  const [typingRunning, setTypingRunning] = useState(false);
  const [typingSecondsLeft, setTypingSecondsLeft] = useState(DEST_DEFAULT_MINUTES * 60);
  const [typingSubmitted, setTypingSubmitted] = useState(false);
  const [pasteBlockedNotice, setPasteBlockedNotice] = useState(false);
  const [backspaceCount, setBackspaceCount] = useState(0);
  const typingAreaRef = useRef<HTMLTextAreaElement | null>(null);
  const typingDeadlineRef = useRef<number | null>(null);
  const typingSavedRef = useRef(false);
  const quizSavedRef = useRef(false);
  const [savedHistory, setSavedHistory] = useState<DestSimulatorHistoryRecord[]>(() =>
    loadDestSimulatorHistory(student.uid)
  );

  // --- Module B: 200-Question Inbuilt Computer Knowledge Bank ---
  const [lessons, setLessons] = useState<ComputerLessonCard[]>(DEFAULT_COMPUTER_LESSONS);
  const [fullComputerBank, setFullComputerBank] = useState<ComputerQuizQuestion[]>(
    COMPUTER_KNOWLEDGE_QUESTIONS
  );
  const [topicFilter, setTopicFilter] = useState<string>('all');
  const [showComputerLessons, setShowComputerLessons] = useState(true);
  const [activeLessonId, setActiveLessonId] = useState<string>(DEFAULT_COMPUTER_LESSONS[0].id);

  const [activeQuizQuestions, setActiveQuizQuestions] = useState<ComputerQuizQuestion[]>(
    COMPUTER_KNOWLEDGE_QUESTIONS
  );
  const [quizStarted, setQuizStarted] = useState(false);
  const [quizSecondsLeft, setQuizSecondsLeft] = useState(COMPUTER_QUIZ_DURATION_SECONDS);
  const [quizCurrentIdx, setQuizCurrentIdx] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizMarked, setQuizMarked] = useState<Record<string, boolean>>({});
  const [quizVisited, setQuizVisited] = useState<Record<string, boolean>>({
    [COMPUTER_KNOWLEDGE_QUESTIONS[0].id]: true,
  });
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const quizDeadlineRef = useRef<number | null>(null);

  useEffect(() => {
    setSavedHistory(loadDestSimulatorHistory(student.uid));
  }, [student.uid]);

  useEffect(() => {
    let mounted = true;
    void loadComputerLessonsData().then((dataset) => {
      if (!mounted) return;
      if (dataset.lessons.length > 0) {
        setLessons(dataset.lessons);
        setActiveLessonId(dataset.lessons[0].id);
      }
      if (dataset.questions.length > 0) {
        const normalizedPool: ComputerQuizQuestion[] = dataset.questions.map((item: ComputerMcqItem) => ({
          id: item.id,
          topic: item.topic,
          question: item.question,
          options: item.options,
          correctIndex: item.correctIndex,
          explanation: item.explanation,
        }));
        setFullComputerBank(normalizedPool);
        if (!quizStarted && !quizSubmitted && Object.keys(quizAnswers).length === 0) {
          const initialSet = drawQuizSlice(normalizedPool, 'all', COMPUTER_QUIZ_COUNT);
          setActiveQuizQuestions(initialSet);
          if (initialSet[0]) {
            setQuizVisited({ [initialSet[0].id]: true });
          }
        }
      }
    });
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const computerTopics = useMemo(() => {
    const counts = new Map<string, number>();
    for (const q of fullComputerBank) {
      counts.set(q.topic, (counts.get(q.topic) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [fullComputerBank]);

  const activePassage = useMemo(
    () => DEST_PASSAGES.find((p) => p.id === selectedPassageId) ?? DEST_PASSAGES[0],
    [selectedPassageId]
  );

  const typingElapsedSec = Math.max(1, totalDestSeconds - typingSecondsLeft);
  const typingMetrics = useMemo(
    () =>
      computeDestTypingMetrics(
        activePassage.text,
        typedText,
        typingElapsedSec,
        backspaceCount,
        targetKeystrokes
      ),
    [activePassage.text, typedText, typingElapsedSec, backspaceCount, targetKeystrokes]
  );

  useEffect(() => {
    if (!typingRunning || typingSubmitted) {
      typingDeadlineRef.current = null;
      return;
    }
    if (!typingDeadlineRef.current) {
      typingDeadlineRef.current = Date.now() + typingSecondsLeft * 1000;
    }
    const syncTypingClock = () => {
      if (!typingDeadlineRef.current) return;
      const remaining = Math.max(0, Math.ceil((typingDeadlineRef.current - Date.now()) / 1000));
      setTypingSecondsLeft(remaining);
      if (shouldAutoSubmitDestTyping(remaining)) {
        setTypingRunning(false);
        setTypingSubmitted(true);
      }
    };
    const timer = window.setInterval(syncTypingClock, 500);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typingRunning, typingSubmitted]);

  useEffect(() => {
    if (!typingSubmitted || typingSavedRef.current || typedText.length === 0) return;
    typingSavedRef.current = true;
    const next = saveDestSimulatorRecord({
      id: `dest_${student.uid}_${Date.now()}`,
      uid: student.uid,
      kind: 'dest',
      passageId: activePassage.id,
      passageTitle: `${activePassage.title} (${destDurationMin}m)`,
      keyDepressions: typingMetrics.keyDepressions,
      correctChars: typingMetrics.correctChars,
      errorCount: typingMetrics.errorCount,
      accuracy: typingMetrics.accuracy,
      errorPercentage: typingMetrics.errorPercentage,
      grossWpm: typingMetrics.grossWpm,
      netWpm: typingMetrics.netWpm,
      qualified: typingMetrics.qualified,
      elapsedSec: typingElapsedSec,
      completedAtMs: Date.now(),
    });
    setSavedHistory(next);
    void recordDailyQuestionActivity({
      uid: student.uid,
      studentName: student.displayName,
      attemptedCount: 0,
      correctCount: 0,
      timeSec: typingElapsedSec,
      isTestCompleted: true,
    });
  }, [
    typingSubmitted,
    typedText.length,
    student.uid,
    student.displayName,
    activePassage.id,
    activePassage.title,
    destDurationMin,
    typingMetrics,
    typingElapsedSec,
  ]);

  const handleResetTyping = (nextPassageId?: string, nextDurationMin?: number) => {
    if (nextPassageId) setSelectedPassageId(nextPassageId);
    const effectiveMin = nextDurationMin ?? destDurationMin;
    if (nextDurationMin) setDestDurationMin(nextDurationMin);
    typingDeadlineRef.current = null;
    typingSavedRef.current = false;
    setTypedText('');
    setTypingRunning(false);
    setTypingSecondsLeft(effectiveMin * 60);
    setTypingSubmitted(false);
    setPasteBlockedNotice(false);
    setBackspaceCount(0);
  };

  const handleTypingChange = (nextValue: string) => {
    if (typingSubmitted) return;
    if (!typingRunning && nextValue.length > 0) {
      typingDeadlineRef.current = Date.now() + typingSecondsLeft * 1000;
      setTypingRunning(true);
    }
    const maxLen = Math.max(targetKeystrokes + 150, activePassage.text.length + 50);
    const capped = nextValue.slice(0, maxLen);
    setTypedText(capped);
  };

  useEffect(() => {
    if (!quizStarted || quizSubmitted) {
      quizDeadlineRef.current = null;
      return;
    }
    if (!quizDeadlineRef.current) {
      quizDeadlineRef.current = Date.now() + quizSecondsLeft * 1000;
    }
    const syncQuizClock = () => {
      if (!quizDeadlineRef.current) return;
      const remaining = Math.max(0, Math.ceil((quizDeadlineRef.current - Date.now()) / 1000));
      setQuizSecondsLeft(remaining);
      if (remaining <= 0) {
        setQuizSubmitted(true);
      }
    };
    const timer = window.setInterval(syncQuizClock, 500);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizStarted, quizSubmitted]);

  const quizOutcome = useMemo(
    () => (quizSubmitted ? scoreComputerQuiz(activeQuizQuestions, quizAnswers) : null),
    [quizSubmitted, activeQuizQuestions, quizAnswers]
  );

  const quizElapsedSec = Math.max(1, COMPUTER_QUIZ_DURATION_SECONDS - quizSecondsLeft);
  useEffect(() => {
    if (!quizSubmitted || !quizOutcome || quizSavedRef.current) return;
    quizSavedRef.current = true;
    const next = saveDestSimulatorRecord({
      id: `comp_${student.uid}_${Date.now()}`,
      uid: student.uid,
      kind: 'computer_knowledge',
      score: quizOutcome.score,
      maxScore: quizOutcome.maxScore,
      correctCount: quizOutcome.correctCount,
      wrongCount: quizOutcome.wrongCount,
      unattemptedCount: quizOutcome.unattemptedCount,
      accuracy: quizOutcome.accuracy,
      qualifyingPassed: quizOutcome.qualifyingPassed,
      elapsedSec: quizElapsedSec,
      completedAtMs: Date.now(),
    });
    setSavedHistory(next);
    const attemptedTotal = quizOutcome.correctCount + quizOutcome.wrongCount;
    void recordDailyQuestionActivity({
      uid: student.uid,
      studentName: student.displayName,
      subject: 'ga',
      attemptedCount: attemptedTotal,
      correctCount: quizOutcome.correctCount,
      timeSec: quizElapsedSec,
      isTestCompleted: true,
    });
  }, [quizSubmitted, quizOutcome, student.uid, student.displayName, quizElapsedSec]);

  const destHistoryItems = useMemo(
    () => savedHistory.filter((item) => item.kind === 'dest'),
    [savedHistory]
  );
  const computerHistoryItems = useMemo(
    () => savedHistory.filter((item) => item.kind === 'computer_knowledge'),
    [savedHistory]
  );

  const activeQuizQuestion = activeQuizQuestions[quizCurrentIdx] ?? activeQuizQuestions[0];

  const handleResetQuiz = (nextTopic?: string) => {
    const chosenTopic = nextTopic ?? topicFilter;
    if (nextTopic !== undefined) setTopicFilter(nextTopic);
    const nextSlice = drawQuizSlice(fullComputerBank, chosenTopic, COMPUTER_QUIZ_COUNT);
    setActiveQuizQuestions(nextSlice);
    quizDeadlineRef.current = null;
    quizSavedRef.current = false;
    setQuizStarted(false);
    setQuizSecondsLeft(COMPUTER_QUIZ_DURATION_SECONDS);
    setQuizCurrentIdx(0);
    setQuizAnswers({});
    setQuizMarked({});
    setQuizVisited(nextSlice[0] ? { [nextSlice[0].id]: true } : {});
    setQuizSubmitted(false);
  };

  const navigateQuizQuestion = (idx: number) => {
    if (idx < 0 || idx >= activeQuizQuestions.length) return;
    const target = activeQuizQuestions[idx];
    setQuizVisited((prev) => ({ ...prev, [target.id]: true }));
    setQuizCurrentIdx(idx);
    if (!quizStarted) setQuizStarted(true);
  };

  const selectQuizOption = (optIndex: number) => {
    if (quizSubmitted || !activeQuizQuestion) return;
    if (!quizStarted) setQuizStarted(true);
    setQuizVisited((prev) => ({ ...prev, [activeQuizQuestion.id]: true }));
    setQuizAnswers((prev) => ({ ...prev, [activeQuizQuestion.id]: optIndex }));
  };

  const renderPassagePreview = () => {
    const target = activePassage.text;
    const windowStart = Math.max(0, typedText.length - 120);
    const windowEnd = Math.min(target.length, windowStart + 720);
    const prefixEllipsis = windowStart > 0 ? '...' : '';
    const suffixEllipsis = windowEnd < target.length ? '...' : '';

    const chars = target.slice(windowStart, windowEnd).split('');
    return (
      <div
        aria-label="Reference typing passage"
        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1020] p-4 font-mono text-sm leading-7 tracking-wide select-none text-slate-700 dark:text-slate-300"
      >
        {prefixEllipsis && <span className="text-slate-400">{prefixEllipsis} </span>}
        {chars.map((ch, offset) => {
          const absIdx = windowStart + offset;
          let cls = 'text-slate-700 dark:text-slate-300';
          if (absIdx < typedText.length) {
            if (typedText[absIdx] === ch) {
              cls = 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300';
            } else {
              cls = 'bg-red-100 dark:bg-red-950/70 text-red-800 dark:text-red-300 underline';
            }
          } else if (absIdx === typedText.length) {
            cls = 'bg-blue-600 text-white rounded-xs px-0.5';
          }
          return (
            <span key={absIdx} className={cls}>
              {ch}
            </span>
          );
        })}
        {suffixEllipsis && <span className="text-slate-400"> {suffixEllipsis}</span>}
      </div>
    );
  };

  const effectiveTab: SimulatorTab = isMobileViewport ? 'computer' : activeTab;

  return (
    <div className="min-h-screen bg-[#f5f7fb] dark:bg-[#070b14] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Top Bar */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1625]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#18202c] px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Dashboard</span>
            </button>
            <div>
              <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                {isMobileViewport
                  ? 'Computer Knowledge Simulator'
                  : 'DEST & Computer Knowledge Simulator'}
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {student.displayName} · Target: {student.targetPost} · {fullComputerBank.length} Inbuilt Computer MCQs
              </p>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="DEST and Computer Modules"
            className="flex flex-wrap max-w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#0B1020] p-1 gap-1"
          >
            {/* Hide DEST Typing option completely on mobile viewports */}
            {!isMobileViewport && (
              <button
                type="button"
                role="tab"
                aria-selected={effectiveTab === 'typing'}
                onClick={() => setActiveTab('typing')}
                className={`hidden md:inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                  effectiveTab === 'typing'
                    ? 'bg-blue-700 text-white shadow-xs'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Keyboard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>DEST Typing (1–5 Min · {targetKeystrokes} Keys)</span>
              </button>
            )}
            <button
              type="button"
              role="tab"
              aria-selected={effectiveTab === 'computer'}
              onClick={() => setActiveTab('computer')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                effectiveTab === 'computer'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <MonitorCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Computer Knowledge ({fullComputerBank.length} Bank · {activeQuizQuestions.length} Q Quiz)</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {effectiveTab === 'typing' ? (
          <section className="space-y-5">
            {/* Controls & Passage Selector */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1625] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <label htmlFor="dest-passage-select" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Passage:
                  </label>
                  <select
                    id="dest-passage-select"
                    value={activePassage.id}
                    disabled={typingRunning && !typingSubmitted}
                    onChange={(e) => handleResetTyping(e.target.value)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100 disabled:opacity-60"
                  >
                    {DEST_PASSAGES.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.difficulty})
                      </option>
                    ))}
                  </select>

                  {/* Strictly 1–5 Minute Duration Selector */}
                  <div className="flex items-center gap-1.5" role="group" aria-label="DEST Test Duration (1 to 5 Minutes)">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      Timer:
                    </span>
                    {DEST_DURATION_OPTIONS_MINUTES.map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        disabled={typingRunning && !typingSubmitted}
                        onClick={() => handleResetTyping(undefined, mins)}
                        className={`rounded-md px-2.5 py-1 font-mono text-xs font-bold cursor-pointer disabled:opacity-50 ${
                          destDurationMin === mins
                            ? 'bg-blue-700 text-white'
                            : 'border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1020] text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {mins}m
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!typingRunning && !typingSubmitted && (
                    <button
                      type="button"
                      onClick={() => {
                        setTypingRunning(true);
                        typingAreaRef.current?.focus();
                      }}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
                    >
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Start {destDurationMin}-Min Sprint</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleResetTyping()}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#18202c] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                  {!typingSubmitted && (
                    <button
                      type="button"
                      disabled={typedText.length === 0}
                      onClick={() => {
                        setTypingRunning(false);
                        setTypingSubmitted(true);
                      }}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Submit Typing Test</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Metrics Strip */}
              <div className="grid grid-cols-2 gap-3 border-t border-slate-200 dark:border-slate-800 pt-4 sm:grid-cols-5">
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1020] px-3.5 py-2.5">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Time Remaining</div>
                  <div
                    className={`mt-0.5 font-mono text-lg font-bold tabular-nums ${
                      typingSecondsLeft <= 30 ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {formatSeconds(typingSecondsLeft)}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1020] px-3.5 py-2.5">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Key Depressions</div>
                  <div className="mt-0.5 font-mono text-lg font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                    {typingMetrics.keyDepressions} / {targetKeystrokes}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1020] px-3.5 py-2.5">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Accuracy</div>
                  <div className="mt-0.5 font-mono text-lg font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {typingMetrics.accuracy}%
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1020] px-3.5 py-2.5">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Error Rate</div>
                  <div className="mt-0.5 font-mono text-lg font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                    {typingMetrics.errorPercentage}% ({typingMetrics.errorCount})
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1020] px-3.5 py-2.5">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Net Typing Speed</div>
                  <div className="mt-0.5 font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                    {typingMetrics.netWpm} WPM
                  </div>
                </div>
              </div>

              {/* Progress bar */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <span>{destDurationMin}-Min Benchmark Target ({targetKeystrokes} Key Depressions)</span>
                  <span className="font-mono tabular-nums">{typingMetrics.progressPercent}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full bg-blue-700 dark:bg-blue-500 transition-all"
                    style={{ width: `${typingMetrics.progressPercent}%` }}
                  />
                </div>
              </div>
            </div>

            {typingSubmitted && (
              <div
                className={`rounded-2xl border p-5 space-y-3 ${
                  typingMetrics.qualified
                    ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/30'
                    : 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck
                      className={`h-5 w-5 ${
                        typingMetrics.qualified
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                      aria-hidden="true"
                    />
                    <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {typingMetrics.qualified
                        ? `DEST ${destDurationMin}-Min Qualifying Pace Met (${targetKeystrokes}+ Keys · <=5% Error)`
                        : 'DEST Typing Sprint Completed'}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleResetTyping()}
                    className="rounded-lg bg-slate-900 dark:bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    Try Again
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4 font-mono tabular-nums">
                  <div>Keystrokes: <strong>{typingMetrics.keyDepressions} / {targetKeystrokes}</strong></div>
                  <div>Correct Chars: <strong>{typingMetrics.correctChars}</strong></div>
                  <div>Errors: <strong>{typingMetrics.errorCount} ({typingMetrics.errorPercentage}%)</strong></div>
                  <div>Gross / Net WPM: <strong>{typingMetrics.grossWpm} / {typingMetrics.netWpm}</strong></div>
                  <div>Omissions: <strong>{typingMetrics.omissionCount ?? 0}</strong></div>
                  <div>Extra Words: <strong>{typingMetrics.extraWordCount ?? 0}</strong></div>
                  <div>Substitutions: <strong>{typingMetrics.substitutionCount ?? 0}</strong></div>
                  <div>Backspaces: <strong>{typingMetrics.backspaceCount ?? 0}</strong></div>
                </div>
              </div>
            )}

            {/* Passage + Typing Area */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1625] p-5 space-y-4">
              {renderPassagePreview()}

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="dest-typing-input" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Type here (Timer starts automatically on your first keystroke · Copy/Paste disabled)
                  </label>
                  {pasteBlockedNotice && (
                    <span className="text-[11px] font-semibold text-red-600 dark:text-red-400">
                      Paste is disabled in SSC CGL DEST exam mode.
                    </span>
                  )}
                </div>
                <textarea
                  ref={typingAreaRef}
                  id="dest-typing-input"
                  rows={7}
                  value={typedText}
                  disabled={typingSubmitted}
                  spellCheck={false}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  onPaste={(e) => {
                    e.preventDefault();
                    setPasteBlockedNotice(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Backspace' && !typingSubmitted) {
                      setBackspaceCount((c) => c + 1);
                    }
                  }}
                  onChange={(e) => handleTypingChange(e.target.value)}
                  placeholder="Begin typing the reference passage above accurately to count key depressions..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] p-4 font-mono text-sm leading-6 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none disabled:opacity-65"
                />
                {!typingSubmitted && typedText.length >= targetKeystrokes && (
                  <div
                    role="status"
                    className="rounded-lg border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/30 px-3.5 py-2 text-xs font-medium text-emerald-900 dark:text-emerald-200"
                  >
                    {targetKeystrokes}+ keystrokes reached. Review spacing/punctuation or click &ldquo;Submit Typing Test&rdquo;.
                  </div>
                )}
              </div>
            </div>

            {destHistoryItems.length > 0 && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1625] p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    Saved DEST Typing Attempts ({destHistoryItems.length})
                  </h2>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Persisted locally across reloads
                  </span>
                </div>
                <div className="space-y-2">
                  {destHistoryItems.slice(0, 6).map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1020] px-3.5 py-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {item.passageTitle}
                        </span>
                        <span className="ml-2 text-[11px] text-slate-500 dark:text-slate-400">
                          {new Date(item.completedAtMs).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
                        <span>{item.keyDepressions} keys</span>
                        <span>{item.netWpm} WPM</span>
                        <span>{item.accuracy}% acc</span>
                        <span
                          className={`font-semibold ${
                            item.qualified
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {item.qualified ? 'Qualified' : 'Practice'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        ) : (
          <section className="space-y-5">
            {/* Topic-Wise Computer Knowledge Quick Lessons + 200-Q Practice Filter */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1625] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    Tier-II Computer Knowledge Topic Lessons &amp; {fullComputerBank.length}-MCQ Bank
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Revise core modules or filter fresh 20-question +3/-1 drills from our {fullComputerBank.length}-question SSC inbuilt bank
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowComputerLessons((v) => !v)}
                  className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  {showComputerLessons ? 'Collapse Lessons' : `Show Lessons (${lessons.length} Modules)`}
                </button>
              </div>

              {showComputerLessons && (() => {
                const activeLesson =
                  lessons.find((l) => l.id === activeLessonId) ?? lessons[0];
                return (
                  <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-3">
                    <div className="flex flex-wrap gap-1.5">
                      {lessons.map((lesson) => (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() => setActiveLessonId(lesson.id)}
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                            activeLesson.id === lesson.id
                              ? 'bg-blue-700 text-white'
                              : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1020] text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {lesson.title}
                        </button>
                      ))}
                    </div>
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1020] p-4 space-y-2 text-xs">
                      <div className="font-bold text-slate-900 dark:text-white">{activeLesson.title}</div>
                      <p className="text-slate-600 dark:text-slate-300">{activeLesson.summary}</p>
                      <ul className="list-disc pl-5 space-y-1 text-slate-700 dark:text-slate-300">
                        {activeLesson.bullets.map((b, bi) => (
                          <li key={bi}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                );
              })()}

              {/* Topic Quiz Filter & Shuffle Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800 pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="computer-topic-filter" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Quiz Topic:
                  </label>
                  <select
                    id="computer-topic-filter"
                    value={topicFilter}
                    onChange={(e) => handleResetQuiz(e.target.value)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1020] px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100"
                  >
                    <option value="all">
                      All Computer Topics Mixed ({fullComputerBank.length} Qs)
                    </option>
                    {computerTopics.map(([topicName, count]) => (
                      <option key={topicName} value={topicName}>
                        {topicName} ({count} Qs)
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => handleResetQuiz(topicFilter)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 px-3 py-1.5 text-xs font-semibold text-blue-800 dark:text-blue-200 hover:bg-blue-100 cursor-pointer"
                >
                  <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Draw Fresh {COMPUTER_QUIZ_COUNT}-Q Set</span>
                </button>
              </div>
            </div>

            {quizSubmitted && quizOutcome ? (
              <div className="space-y-5">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1625] p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
                        SSC CGL Tier-II Computer Knowledge Scorecard
                      </p>
                      <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                        {quizOutcome.score} / {quizOutcome.maxScore}{' '}
                        <span
                          className={`ml-2 text-sm font-semibold ${
                            quizOutcome.qualifyingPassed
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-red-700 dark:text-red-400'
                          }`}
                        >
                          ({quizOutcome.qualifyingPassed ? 'UR Qualifying >=30% Passed' : 'Below Qualifying Threshold'})
                        </span>
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleResetQuiz(topicFilter)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>New Random Computer Quiz</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t border-slate-200 dark:border-slate-800 pt-4 sm:grid-cols-4 font-mono text-xs tabular-nums">
                    <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/30 p-3 text-emerald-900 dark:text-emerald-200">
                      Correct (+3): <strong className="text-base">{quizOutcome.correctCount}</strong>
                    </div>
                    <div className="rounded-lg bg-red-50 dark:bg-red-950/30 p-3 text-red-900 dark:text-red-200">
                      Wrong (-1): <strong className="text-base">{quizOutcome.wrongCount}</strong>
                    </div>
                    <div className="rounded-lg bg-slate-100 dark:bg-slate-800/70 p-3 text-slate-800 dark:text-slate-200">
                      Unattempted: <strong className="text-base">{quizOutcome.unattemptedCount}</strong>
                    </div>
                    <div className="rounded-lg bg-blue-50 dark:bg-blue-950/30 p-3 text-blue-900 dark:text-blue-200">
                      Accuracy: <strong className="text-base">{quizOutcome.accuracy}%</strong>
                    </div>
                  </div>
                </div>

                {/* Detailed Review */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1625] p-6 space-y-4">
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Solution &amp; Concept Review (All {activeQuizQuestions.length} Questions)
                  </h3>
                  <div className="space-y-3">
                    {activeQuizQuestions.map((q, idx) => {
                      const picked = quizAnswers[q.id];
                      const isCorrect = picked === q.correctIndex;
                      const isSkipped = picked === undefined;
                      return (
                        <div
                          key={q.id}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1020] p-4 space-y-2 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-blue-700 dark:text-blue-400">
                              Q{idx + 1} · {q.topic}
                            </span>
                            {isCorrect ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                Correct (+3)
                              </span>
                            ) : isSkipped ? (
                              <span className="font-semibold text-slate-500 dark:text-slate-400">
                                Unattempted (0)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-semibold text-red-600 dark:text-red-400">
                                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                Wrong (-1)
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                            {q.question}
                          </p>
                          <div className="text-slate-700 dark:text-slate-300">
                            Correct Answer: <strong>{q.options[q.correctIndex]}</strong>
                            {!isSkipped && !isCorrect && (
                              <span className="ml-3 text-red-600 dark:text-red-400">
                                Your Pick: {q.options[picked]}
                              </span>
                            )}
                          </div>
                          <p className="text-slate-600 dark:text-slate-400">{q.explanation}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : activeQuizQuestion ? (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Active Question Panel */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1625] p-6 space-y-5 lg:col-span-8">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                    <div>
                      <span className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                        {activeQuizQuestion.topic}
                      </span>
                      <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        Question {quizCurrentIdx + 1} of {activeQuizQuestions.length}
                      </h2>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1020] px-2.5 py-1 font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                        +3 / -1
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1 font-mono text-sm font-bold tabular-nums ${
                          quizSecondsLeft <= 60
                            ? 'border-red-300 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300'
                            : 'border-slate-200 bg-slate-50 text-slate-900 dark:border-slate-700 dark:bg-[#0B1020] dark:text-white'
                        }`}
                      >
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatSeconds(quizSecondsLeft)}
                      </span>
                    </div>
                  </div>

                  <p className="text-base font-medium leading-relaxed text-slate-900 dark:text-slate-100">
                    {activeQuizQuestion.question}
                  </p>

                  <div className="space-y-2.5">
                    {activeQuizQuestion.options.map((opt, optIdx) => {
                      const picked = quizAnswers[activeQuizQuestion.id] === optIdx;
                      return (
                        <button
                          key={`${activeQuizQuestion.id}_${optIdx}`}
                          type="button"
                          onClick={() => selectQuizOption(optIdx)}
                          className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors cursor-pointer ${
                            picked
                              ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-950 dark:text-blue-100 font-semibold'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1020] text-slate-800 dark:text-slate-200 hover:border-blue-400'
                          }`}
                        >
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-bold ${
                              picked
                                ? 'border-blue-600 bg-blue-700 text-white'
                                : 'border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {String.fromCharCode(65 + optIdx)}
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800 pt-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setQuizAnswers((prev) => {
                            const next = { ...prev };
                            delete next[activeQuizQuestion.id];
                            return next;
                          });
                        }}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Clear Response
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setQuizMarked((prev) => ({
                            ...prev,
                            [activeQuizQuestion.id]: !prev[activeQuizQuestion.id],
                          }));
                          if (quizCurrentIdx + 1 < activeQuizQuestions.length) {
                            navigateQuizQuestion(quizCurrentIdx + 1);
                          }
                        }}
                        className="rounded-lg border border-violet-300 dark:border-violet-700 bg-violet-50 dark:bg-violet-950/30 px-3 py-2 text-xs font-semibold text-violet-900 dark:text-violet-200 hover:bg-violet-100 cursor-pointer"
                      >
                        {quizMarked[activeQuizQuestion.id] ? 'Unmark Review' : 'Mark & Next'}
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={quizCurrentIdx === 0}
                        onClick={() => navigateQuizQuestion(quizCurrentIdx - 1)}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-45 cursor-pointer"
                      >
                        Previous
                      </button>
                      {quizCurrentIdx + 1 < activeQuizQuestions.length ? (
                        <button
                          type="button"
                          onClick={() => navigateQuizQuestion(quizCurrentIdx + 1)}
                          className="rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                        >
                          Save &amp; Next
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setQuizSubmitted(true)}
                          className="rounded-lg bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                        >
                          Submit Computer Quiz
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Palette Sidebar */}
                <aside className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1625] p-5 space-y-4 lg:col-span-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      Question Palette (1–{activeQuizQuestions.length})
                    </h3>
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {Object.keys(quizAnswers).length}/{activeQuizQuestions.length} answered
                    </span>
                  </div>

                  <div className="grid grid-cols-5 gap-2">
                    {activeQuizQuestions.map((q, idx) => {
                      const isAns = quizAnswers[q.id] !== undefined;
                      const isMark = Boolean(quizMarked[q.id]);
                      const isVis = Boolean(quizVisited[q.id]);
                      let btnCls =
                        'border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-[#0B1020] dark:text-slate-300';
                      if (isAns && isMark) {
                        btnCls = 'border-violet-600 bg-violet-700 text-white ring-2 ring-emerald-400';
                      } else if (isMark) {
                        btnCls = 'border-violet-600 bg-violet-700 text-white';
                      } else if (isAns) {
                        btnCls = 'border-emerald-600 bg-emerald-600 text-white';
                      } else if (isVis) {
                        btnCls = 'border-red-500 bg-red-600 text-white';
                      }
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => navigateQuizQuestion(idx)}
                          className={`h-9 rounded-lg border font-mono text-xs font-bold tabular-nums cursor-pointer ${btnCls} ${
                            idx === quizCurrentIdx ? 'ring-2 ring-blue-500 ring-offset-1' : ''
                          }`}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setQuizSubmitted(true)}
                    className="w-full rounded-lg bg-emerald-700 hover:bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    Submit Computer Quiz Now
                  </button>
                </aside>
              </div>
            ) : null}

            {computerHistoryItems.length > 0 && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1625] p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    Saved Computer Knowledge Attempts ({computerHistoryItems.length})
                  </h2>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Persisted locally across reloads
                  </span>
                </div>
                <div className="space-y-2">
                  {computerHistoryItems.slice(0, 6).map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1020] px-3.5 py-2 text-xs"
                    >
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {new Date(item.completedAtMs).toLocaleString()}
                      </span>
                      <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
                        <strong className="text-slate-900 dark:text-white">
                          {item.score}/{item.maxScore}
                        </strong>
                        <span>{item.accuracy}% acc</span>
                        <span
                          className={`font-semibold ${
                            item.qualifyingPassed
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {item.qualifyingPassed ? 'Qualified' : 'Below Threshold'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
};
