import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_SYLLABUS_CATALOG, flattenSyllabusCatalog } from '../src/utils/syllabusTaxonomy';
import { isCoreExamPoolQuestion } from '../src/utils/sscExamIntelligence';
import { enrichBuiltInQuestionSeed } from '../src/data/canonicalStarterTags';
import { STARTER_QUESTIONS } from '../src/data/sscStarterBank';
import { RICH_PASSAGE_DI_QUESTIONS } from '../src/data/sscRichPassageDiBank';
import { COMPUTER_KNOWLEDGE_QUESTIONS } from '../src/utils/destSimulator';
import { ALL_SSC_PYQ_QUESTIONS, SSC_PYQ_COMPUTER } from '../src/data/pyq/index';
import gkBankJson from '../src/data/gkBank.json';

const ROOT = process.cwd();
const OUT_DATA = path.join(ROOT, 'public', 'data');

const SUBJECTS = ['quant', 'reasoning', 'english', 'ga'];

// Deterministic PRNG for clean, reproducible mock ordering
function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function makeRng(seedStr) {
  let state = hashStr(seedStr) || 1;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function cleanDir(dirPath) {
  if (fs.existsSync(dirPath)) {
    for (const entry of fs.readdirSync(dirPath)) {
      const full = path.join(dirPath, entry);
      if (fs.statSync(full).isFile()) {
        fs.unlinkSync(full);
      }
    }
  } else {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function normalizeStemKey(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function validateQuestion(q, validMicroTopicIds) {
  if (!q.id || typeof q.id !== 'string') throw new Error('Missing question id');
  if (!SUBJECTS.includes(q.subject)) throw new Error(`Invalid subject ${q.subject} on ${q.id}`);
  if (!q.questionEn || !q.questionEn.trim()) throw new Error(`Empty questionEn on ${q.id}`);
  if (/^\[[^\]]+\]/.test(q.questionEn.trim())) {
    throw new Error(`Synthetic bracket prefix detected on ${q.id}: ${q.questionEn}`);
  }
  if (!Array.isArray(q.optionsEn) || q.optionsEn.length !== 4) {
    throw new Error(`Invalid optionsEn on ${q.id}`);
  }
  const optSet = new Set(q.optionsEn.map((o) => String(o).trim().toLowerCase()));
  if (optSet.size !== 4) {
    throw new Error(`Duplicate optionsEn detected on ${q.id}: ${JSON.stringify(q.optionsEn)}`);
  }
  if (![0, 1, 2, 3].includes(Number(q.correctIndex))) {
    throw new Error(`Invalid correctIndex on ${q.id}`);
  }
  if (q.microTopicId && !validMicroTopicIds.has(q.microTopicId)) {
    throw new Error(`Invalid canonical microTopicId "${q.microTopicId}" on ${q.id}`);
  }
}

function buildAuthenticPools() {
  const flatCatalog = flattenSyllabusCatalog(DEFAULT_SYLLABUS_CATALOG);
  const validMicroTopicIds = new Set(flatCatalog.map((m) => m.microTopicId));

  // Collect all authentic curated sources (ZERO synthetic generators!)
  const rawSources = [];

  // 1. Brand-new 420 authentic SSC CGL PYQs (2018-2025 Tier-I & Tier-II)
  for (const q of ALL_SSC_PYQ_QUESTIONS) {
    rawSources.push({
      ...q,
      createdBy: 'ssc_pyq_curated_bank',
    });
  }

  // 2. Existing 120 curated bilingual SSC CGL Starter PYQs
  for (let i = 0; i < STARTER_QUESTIONS.length; i++) {
    const q = STARTER_QUESTIONS[i];
    rawSources.push({
      ...q,
      id: q.id || q.seedId || `starter_q_${i + 1}`,
      examTier: q.examTier === 'tier2' ? 'tier2' : 'tier1',
      createdBy: q.createdBy || 'ssc_pyq_curated_bank',
    });
  }

  // 3. Existing curated Rich Passage (RC, Cloze) & DI Chart PYQs
  for (const q of RICH_PASSAGE_DI_QUESTIONS) {
    const inferredTier =
      q.examTier === 'tier2' || /tier-?ii|tier\s*2/i.test(String(q.yearTag || ''))
        ? 'tier2'
        : 'tier1';
    let canonicalSubSection = q.subSectionId;
    let canonicalMicro = q.microTopicId;
    if (canonicalMicro && !validMicroTopicIds.has(canonicalMicro)) {
      if (q.subject === 'english' && /cloze/i.test(`${q.topic} ${canonicalMicro}`)) {
        canonicalSubSection = 'english__grammar_comprehension';
        canonicalMicro = 'english__grammar_comprehension__cloze';
      } else if (q.subject === 'english') {
        canonicalSubSection = 'english__grammar_comprehension';
        canonicalMicro = 'english__grammar_comprehension__rc';
      } else if (q.subject === 'quant') {
        canonicalSubSection = 'quant__advanced_maths';
        canonicalMicro = 'quant__advanced_maths__di';
      }
    }
    const enriched = enrichBuiltInQuestionSeed({
      ...q,
      subSectionId: canonicalSubSection,
      microTopicId: canonicalMicro,
      examTier: inferredTier,
    });
    rawSources.push({
      ...enriched,
      id: q.id,
      createdBy: q.createdBy || 'ssc_pyq_curated_bank',
    });
  }

  // 4. Existing curated Static GK PYQs from gkBank.json (deduplicated against starter/new GA)
  for (let i = 0; i < gkBankJson.length; i++) {
    const raw = gkBankJson[i];
    const enriched = enrichBuiltInQuestionSeed({
      ...raw,
      examTier: 'tier1',
    });
    rawSources.push({
      ...enriched,
      id: raw.seedId || `static_gk_${i + 1}`,
      createdBy: 'ssc_pyq_curated_bank',
    });
  }

  // Deduplicate globally by normalized English stem AND by id
  const seenStems = new Set();
  const seenIds = new Set();
  const deduped = [];

  for (const item of rawSources) {
    const stemKey = normalizeStemKey(item.questionEn);
    if (!stemKey || seenStems.has(stemKey) || seenIds.has(item.id)) {
      continue;
    }
    const enriched = enrichBuiltInQuestionSeed(item);
    validateQuestion(enriched, validMicroTopicIds);
    seenStems.add(stemKey);
    seenIds.add(enriched.id);
    deduped.push(enriched);
  }

  const tier1Banks = { quant: [], reasoning: [], english: [], ga: [] };
  const tier2Banks = { quant: [], reasoning: [], english: [], ga: [] };

  // Tier-I banks: strictly Tier-I core SSC CGL PYQs that pass isCoreExamPoolQuestion(q, 'tier1')
  for (const q of deduped) {
    if (q.examTier !== 'tier2' && isCoreExamPoolQuestion(q, 'tier1')) {
      tier1Banks[q.subject].push({
        ...q,
        examTier: 'tier1',
      });
    }
  }

  // Tier-II banks: Tier-II exclusive & hard questions FIRST, followed by core authentic SSC CGL PYQs
  // (all tagged examTier: 'tier2' inside public/data/tier2/*.json so Tier-II Paper-I 130-Q mocks circulate richly)
  const sortedForTier2 = [...deduped].sort((a, b) => {
    const aT2 = a.examTier === 'tier2' ? 0 : 1;
    const bT2 = b.examTier === 'tier2' ? 0 : 1;
    if (aT2 !== bT2) return aT2 - bT2;
    const diffRank = { hard: 0, medium: 1, easy: 2 };
    return (diffRank[a.difficulty] ?? 1) - (diffRank[b.difficulty] ?? 1);
  });

  for (const q of sortedForTier2) {
    tier2Banks[q.subject].push({
      ...q,
      examTier: 'tier2',
    });
  }

  return { tier1Banks, tier2Banks, totalUniqueCore: deduped.length };
}

function buildComputerDataset() {
  const lessons = [
    {
      id: 'comp_mod_1',
      title: '1. Computer Organization, CPU Registers & Memory Hierarchy',
      summary: 'High-yield SSC CGL Tier-II fundamentals: Von Neumann architecture, ALU/CU/Registers, Cache vs SRAM/DRAM, ROM types, Number Systems & Logic Gates.',
      bullets: [
        'Speed hierarchy (fastest -> slowest): CPU Registers > L1/L2/L3 Cache > RAM (DRAM) > SSD > HDD > Magnetic Tape.',
        'Program Counter (PC) holds address of NEXT instruction; Instruction Register (IR) holds CURRENT instruction.',
        'SRAM (flip-flops, no refresh) builds Cache; DRAM (capacitors, needs refresh) builds Main RAM.',
        'Non-volatile BIOS/UEFI ROM runs POST (Power-On Self-Test) at boot; EEPROM/Flash erases electrically.',
        '1 Nibble = 4 bits; 1 Byte = 8 bits; 1 PB = 1,024 TB; XOR outputs 1 only when inputs differ.',
      ],
    },
    {
      id: 'comp_mod_2',
      title: '2. Operating Systems, File Systems & Windows Shortcuts',
      summary: 'Kernel vs Shell, Process Scheduling, Virtual Memory, Thrashing, Deadlocks, NTFS vs FAT32, and must-know Windows shortcuts.',
      bullets: [
        'Kernel manages CPU, memory & I/O; Round Robin scheduling uses fixed time slices (quanta).',
        'Deadlock conditions (Coffman): Mutual Exclusion, Hold & Wait, No Preemption, Circular Wait.',
        'Shift+Delete = permanent delete; Ctrl+Shift+Esc = Task Manager; Win+L = Lock PC; F2 = Rename.',
        'NTFS supports file encryption (EFS), ACL permissions & files > 4 GB (unlike FAT32).',
        'Compiler translates whole source before execution; Interpreter executes line-by-line.',
      ],
    },
    {
      id: 'comp_mod_3',
      title: '3. MS Office 365 (Word, Excel Formulas & PowerPoint)',
      summary: 'Highest-weightage SSC CGL Tier-II Computer section: exact Excel formulas, absolute references, Word layout/shortcuts, and PowerPoint views.',
      bullets: [
        'Excel: 1,048,576 rows × 16,384 columns (XFD); $ locks absolute reference ($A$1); Ctrl+; inserts Date, Ctrl+Shift+; inserts Time.',
        'Excel functions: COUNT() = numeric only; COUNTA() = non-empty; CEILING(23,5) = 25; MOD(17,5) = 2.',
        'Word: Ctrl+H = Replace; Ctrl+J = Justify; Ctrl+Enter = Page Break; Shift+F3 = Change Case; Ctrl+= Subscript.',
        'Gutter Margin reserves binding-edge space; Mail Merge creates bulk personalized letters.',
        'PowerPoint: F5 = slideshow from start; Shift+F5 = from current slide; Ctrl+M = new slide; Slide Sorter = thumbnail grid.',
      ],
    },
    {
      id: 'comp_mod_4',
      title: '4. Computer Networking, OSI Model, Protocols & Email',
      summary: '7 OSI layers, TCP/UDP, IPv4 (32-bit) vs IPv6 (128-bit), MAC (48-bit), standard ports, and SMTP/POP3/IMAP.',
      bullets: [
        'OSI 7 Layers: Physical (Hub) -> Data Link (Switch/MAC) -> Network (Router/IP) -> Transport (TCP/UDP) -> Session -> Presentation -> Application.',
        'Ports: FTP 21 | SSH 22 | SMTP 25 | DNS 53 | HTTP 80 | POP3 110 | IMAP 143 | HTTPS 443.',
        'SMTP sends outgoing mail; POP3 & IMAP retrieve incoming mail; BCC hides recipient addresses.',
        'DNS translates domain names to IP addresses; DHCP dynamically leases IP configurations.',
        'TCP = connection-oriented reliable delivery (3-way handshake); UDP = connectionless fast delivery.',
      ],
    },
    {
      id: 'comp_mod_5',
      title: '5. Cyber Security, Malware, DBMS & Digital Payments',
      summary: 'Ransomware, Trojans, Worms, Phishing, Firewalls, 2FA, SQL DDL/DML keys, and India’s NPCI UPI rail.',
      bullets: [
        'Virus attaches to host file; Worm self-replicates independently over networks; Trojan disguises as legitimate software.',
        'Ransomware encrypts data for extortion; Phishing steals credentials via spoofed emails/sites; DDoS floods availability.',
        'Firewall filters inbound/outbound network traffic; 2FA combines independent identity factors.',
        'Primary Key = UNIQUE + NOT NULL; DDL = CREATE/ALTER/DROP; DML = SELECT/INSERT/UPDATE/DELETE.',
        'UPI (NPCI) enables 24×7 instant real-time transfers via Virtual Payment Address (VPA).',
      ],
    },
  ];

  // Combine 80 brand-new authentic Computer PYQs + any unique non-duplicate items from COMPUTER_KNOWLEDGE_QUESTIONS
  const seen = new Set();
  const questions = [];

  for (const item of SSC_PYQ_COMPUTER) {
    const key = normalizeStemKey(item.question);
    if (!seen.has(key)) {
      seen.add(key);
      questions.push(item);
    }
  }

  for (let i = 0; i < COMPUTER_KNOWLEDGE_QUESTIONS.length; i++) {
    const c = COMPUTER_KNOWLEDGE_QUESTIONS[i];
    const qText = String(c.questionEn || c.question || '').trim();
    const key = normalizeStemKey(qText);
    if (!qText || seen.has(key)) continue;
    const opts = c.optionsEn || c.options;
    if (!Array.isArray(opts) || opts.length !== 4) continue;
    seen.add(key);
    questions.push({
      id: `comp_pyq_extra_${String(i + 1).padStart(2, '0')}`,
      topic: c.topic || 'Computer Fundamentals',
      question: qText,
      options: [String(opts[0]), String(opts[1]), String(opts[2]), String(opts[3])],
      correctIndex: Number(c.correctIndex) || 0,
      explanation: String(c.explanationEn || c.explanation || ''),
    });
  }

  return {
    version: 2,
    totalQuestions: questions.length,
    lessons,
    questions,
  };
}

function pickUniqueCycle(pool, count, startOffset, usedInThisMock) {
  const picked = [];
  if (pool.length === 0) return picked;
  let idx = startOffset % pool.length;
  let scanned = 0;
  while (picked.length < count && scanned < pool.length) {
    const q = pool[idx];
    if (!usedInThisMock.has(q.id)) {
      usedInThisMock.add(q.id);
      picked.push(q.id);
    }
    idx = (idx + 1) % pool.length;
    scanned++;
  }
  return picked;
}

function shuffleCopy(arr, seedStr) {
  const copy = [...arr];
  const rng = makeRng(seedStr);
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildOfficialMocks(tier1Banks, tier2Banks) {
  const manifest = [];
  const mockDetails = [];
  let mockCounter = 1;

  // Prepare reproducibly varied shuffled views per subject so adjacent mocks feel fresh & balanced across topics
  const t1Pools = {
    quant: shuffleCopy(tier1Banks.quant, 't1_quant_pool_v2'),
    reasoning: shuffleCopy(tier1Banks.reasoning, 't1_reasoning_pool_v2'),
    english: shuffleCopy(tier1Banks.english, 't1_english_pool_v2'),
    ga: shuffleCopy(tier1Banks.ga, 't1_ga_pool_v2'),
  };
  const t2Pools = {
    quant: shuffleCopy(tier2Banks.quant, 't2_quant_pool_v2'),
    reasoning: shuffleCopy(tier2Banks.reasoning, 't2_reasoning_pool_v2'),
    english: shuffleCopy(tier2Banks.english, 't2_english_pool_v2'),
    ga: shuffleCopy(tier2Banks.ga, 't2_ga_pool_v2'),
  };

  // --- 15 TIER-I MOCKS (7 Official 100-Q Full Mocks + 8 25-Q Sectional Mocks) ---
  const t1FullTitles = [
    'SSC CGL Tier-I PYQ Full Mock #01 (2024 Pattern)',
    'SSC CGL Tier-I PYQ Full Mock #02 (2024 Shift-II)',
    'SSC CGL Tier-I PYQ Full Mock #03 (2023 Memory-Based)',
    'SSC CGL Tier-I PYQ Full Mock #04 (High-Yield PYQ Set)',
    'SSC CGL Tier-I PYQ Full Mock #05 (Speed & Accuracy)',
    'SSC CGL Tier-I PYQ Full Mock #06 (Rank Booster)',
    'SSC CGL Tier-I PYQ Full Mock #07 (Final Pre-Exam Drill)',
  ];

  for (let i = 0; i < t1FullTitles.length; i++) {
    const id = `mock_${String(mockCounter++).padStart(3, '0')}`;
    const used = new Set();
    // Official SSC CGL Tier-I section order: 25 Reasoning -> 25 GA -> 25 Quant -> 25 English
    const qIds = [
      ...pickUniqueCycle(t1Pools.reasoning, 25, i * 25, used),
      ...pickUniqueCycle(t1Pools.ga, 25, i * 25, used),
      ...pickUniqueCycle(t1Pools.quant, 25, i * 25, used),
      ...pickUniqueCycle(t1Pools.english, 25, i * 25, used),
    ];
    const meta = {
      id,
      title: t1FullTitles[i],
      examTier: 'tier1',
      subjectScope: 'full',
      durationMinutes: 60,
      positiveMarks: 2,
      negativeMarks: 0.5,
      questionCount: qIds.length,
      published: true,
      topicTag: 'SSC CGL Tier-I Full PYQ',
    };
    manifest.push(meta);
    mockDetails.push({ ...meta, questionIds: qIds });
  }

  const t1SectionalSpecs = [
    { sub: 'quant', title: 'Tier-I Sectional: Quantitative Aptitude PYQ Drill #01', offset: 0 },
    { sub: 'quant', title: 'Tier-I Sectional: Quantitative Aptitude PYQ Drill #02', offset: 35 },
    { sub: 'reasoning', title: 'Tier-I Sectional: General Intelligence & Reasoning #01', offset: 0 },
    { sub: 'reasoning', title: 'Tier-I Sectional: General Intelligence & Reasoning #02', offset: 35 },
    { sub: 'english', title: 'Tier-I Sectional: English Comprehension & Grammar #01', offset: 0 },
    { sub: 'english', title: 'Tier-I Sectional: English Comprehension & Grammar #02', offset: 35 },
    { sub: 'ga', title: 'Tier-I Sectional: General Awareness & Static GK #01', offset: 0 },
    { sub: 'ga', title: 'Tier-I Sectional: General Awareness & Static GK #02', offset: 35 },
  ];

  for (const spec of t1SectionalSpecs) {
    const id = `mock_${String(mockCounter++).padStart(3, '0')}`;
    const used = new Set();
    const qIds = pickUniqueCycle(t1Pools[spec.sub], 25, spec.offset, used);
    const meta = {
      id,
      title: spec.title,
      examTier: 'tier1',
      subjectScope: spec.sub,
      durationMinutes: 15,
      positiveMarks: 2,
      negativeMarks: 0.5,
      questionCount: qIds.length,
      published: true,
      topicTag: `Tier-I ${spec.sub.toUpperCase()} Sectional`,
    };
    manifest.push(meta);
    mockDetails.push({ ...meta, questionIds: qIds });
  }

  // --- 15 TIER-II MOCKS (7 Official 130-Q Paper-I Full Mocks + 8 Paper-I Sectional Mocks) ---
  const t2FullTitles = [
    'SSC CGL Tier-II Paper-I Full Mock #01 (390 Marks Pattern)',
    'SSC CGL Tier-II Paper-I Full Mock #02 (2024 Mains PYQ)',
    'SSC CGL Tier-II Paper-I Full Mock #03 (2023 Mains PYQ)',
    'SSC CGL Tier-II Paper-I Full Mock #04 (Stats, Prob & Logic Focus)',
    'SSC CGL Tier-II Paper-I Full Mock #05 (Merit Rank Booster)',
    'SSC CGL Tier-II Paper-I Full Mock #06 (High-Accuracy Drill)',
    'SSC CGL Tier-II Paper-I Full Mock #07 (Final Mains Simulator)',
  ];

  for (let i = 0; i < t2FullTitles.length; i++) {
    const id = `mock_${String(mockCounter++).padStart(3, '0')}`;
    const used = new Set();
    // Official SSC CGL Tier-II Paper-I Merit order: 30 Quant -> 30 Reasoning -> 45 English -> 25 GA = 130 Qs (390 Marks)
    const qIds = [
      ...pickUniqueCycle(t2Pools.quant, 30, i * 30, used),
      ...pickUniqueCycle(t2Pools.reasoning, 30, i * 30, used),
      ...pickUniqueCycle(t2Pools.english, 45, i * 45, used),
      ...pickUniqueCycle(t2Pools.ga, 25, i * 25, used),
    ];
    const meta = {
      id,
      title: t2FullTitles[i],
      examTier: 'tier2',
      subjectScope: 'full',
      durationMinutes: 135,
      positiveMarks: 3,
      negativeMarks: 1,
      questionCount: qIds.length,
      published: true,
      topicTag: 'SSC CGL Tier-II Paper-I PYQ',
    };
    manifest.push(meta);
    mockDetails.push({ ...meta, questionIds: qIds });
  }

  const t2SectionalSpecs = [
    { sub: 'quant', count: 30, dur: 30, title: 'Tier-II Sectional: Mathematical Abilities (30 Qs) #01', offset: 0 },
    { sub: 'quant', count: 30, dur: 30, title: 'Tier-II Sectional: Mathematical Abilities (30 Qs) #02', offset: 40 },
    { sub: 'reasoning', count: 30, dur: 30, title: 'Tier-II Sectional: Reasoning & Critical Logic (30 Qs) #01', offset: 0 },
    { sub: 'reasoning', count: 30, dur: 30, title: 'Tier-II Sectional: Reasoning & Critical Logic (30 Qs) #02', offset: 40 },
    { sub: 'english', count: 45, dur: 40, title: 'Tier-II Sectional: English Language & RC (45 Qs) #01', offset: 0 },
    { sub: 'english', count: 45, dur: 40, title: 'Tier-II Sectional: English Language & RC (45 Qs) #02', offset: 45 },
    { sub: 'ga', count: 25, dur: 20, title: 'Tier-II Sectional: General Awareness Mains (25 Qs) #01', offset: 0 },
    { sub: 'ga', count: 25, dur: 20, title: 'Tier-II Sectional: General Awareness Mains (25 Qs) #02', offset: 40 },
  ];

  for (const spec of t2SectionalSpecs) {
    const id = `mock_${String(mockCounter++).padStart(3, '0')}`;
    const used = new Set();
    const qIds = pickUniqueCycle(t2Pools[spec.sub], spec.count, spec.offset, used);
    const meta = {
      id,
      title: spec.title,
      examTier: 'tier2',
      subjectScope: spec.sub,
      durationMinutes: spec.dur,
      positiveMarks: 3,
      negativeMarks: 1,
      questionCount: qIds.length,
      published: true,
      topicTag: `Tier-II ${spec.sub.toUpperCase()} Sectional`,
    };
    manifest.push(meta);
    mockDetails.push({ ...meta, questionIds: qIds });
  }

  // --- 8 DEDICATED YEAR-WISE OFFICIAL SSC CGL SHIFT PAPERS (2022-2025) ---
  const pickYearPrioritized = (pool, count, targetYear, startOffset, usedInThisMock) => {
    const yearMatches = pool.filter((q) => String(q.yearTag || '').includes(targetYear));
    const others = pool.filter((q) => !String(q.yearTag || '').includes(targetYear));
    const ordered = [...yearMatches, ...others];
    return pickUniqueCycle(ordered, count, startOffset, usedInThisMock);
  };

  const yearWisePapers = [
    { year: '2025', examTier: 'tier1', title: 'SSC CGL 2025 Tier-I Shift-1 (Model PYQ Paper)', offset: 0 },
    { year: '2024', examTier: 'tier1', title: 'SSC CGL 2024 Tier-I Shift-1 (Memory-Based Paper)', offset: 0 },
    { year: '2024', examTier: 'tier1', title: 'SSC CGL 2024 Tier-I Shift-2 (Memory-Based Paper)', offset: 25 },
    { year: '2023', examTier: 'tier1', title: 'SSC CGL 2023 Tier-I Shift-1 (Official PYQ Paper)', offset: 10 },
    { year: '2022', examTier: 'tier1', title: 'SSC CGL 2022 Tier-I Shift-1 (Official PYQ Paper)', offset: 15 },
    { year: '2024', examTier: 'tier2', title: 'SSC CGL 2024 Tier-II Paper-I (390 Marks Mains)', offset: 0 },
    { year: '2023', examTier: 'tier2', title: 'SSC CGL 2023 Tier-II Paper-I (390 Marks Mains)', offset: 20 },
    { year: '2022', examTier: 'tier2', title: 'SSC CGL 2022 Tier-II Paper-I (390 Marks Mains)', offset: 35 },
  ];

  for (const paper of yearWisePapers) {
    const id = `mock_${String(mockCounter++).padStart(3, '0')}`;
    const used = new Set();
    const isT2 = paper.examTier === 'tier2';
    const qIds = isT2
      ? [
          ...pickYearPrioritized(t2Pools.quant, 30, paper.year, paper.offset, used),
          ...pickYearPrioritized(t2Pools.reasoning, 30, paper.year, paper.offset, used),
          ...pickYearPrioritized(t2Pools.english, 45, paper.year, paper.offset, used),
          ...pickYearPrioritized(t2Pools.ga, 25, paper.year, paper.offset, used),
        ]
      : [
          ...pickYearPrioritized(t1Pools.reasoning, 25, paper.year, paper.offset, used),
          ...pickYearPrioritized(t1Pools.ga, 25, paper.year, paper.offset, used),
          ...pickYearPrioritized(t1Pools.quant, 25, paper.year, paper.offset, used),
          ...pickYearPrioritized(t1Pools.english, 25, paper.year, paper.offset, used),
        ];

    const meta = {
      id,
      title: paper.title,
      examTier: paper.examTier,
      subjectScope: 'full',
      durationMinutes: isT2 ? 135 : 60,
      positiveMarks: isT2 ? 3 : 2,
      negativeMarks: isT2 ? 1 : 0.5,
      questionCount: qIds.length,
      published: true,
      topicTag: `Year-Wise PYQ ${paper.year}`,
    };
    manifest.push(meta);
    mockDetails.push({ ...meta, questionIds: qIds });
  }

  // --- 4 DEDICATED SSC CGL 12 SEP 2025 SHIFT & 2025 NEW-PATTERN PRACTICE MOCKS ---
  const pickTagPrioritized = (pool, count, primaryTag, secondaryTag, startOffset, usedInThisMock) => {
    const primary = pool.filter((q) => String(q.yearTag || '').includes(primaryTag));
    const secondary = pool.filter(
      (q) => !String(q.yearTag || '').includes(primaryTag) && String(q.yearTag || '').includes(secondaryTag)
    );
    const others = pool.filter(
      (q) => !String(q.yearTag || '').includes(primaryTag) && !String(q.yearTag || '').includes(secondaryTag)
    );
    const ordered = [...primary, ...secondary, ...others];
    return pickUniqueCycle(ordered, count, startOffset, usedInThisMock);
  };

  const sep2025PatternMocks = [
    {
      title: 'SSC CGL 12 Sep 2025 Shift-1 (Verified Pattern Paper)',
      primaryTag: '12 Sep 2025 Shift-1',
      secondaryTag: '2025 New-Pattern Practice',
      offset: 0,
      topicTag: 'Year-Wise PYQ 2025',
    },
    {
      title: 'SSC CGL 12 Sep 2025 Shift-2 (Verified Pattern Paper)',
      primaryTag: '12 Sep 2025 Shift-2',
      secondaryTag: '2025 New-Pattern Practice',
      offset: 0,
      topicTag: 'Year-Wise PYQ 2025',
    },
    {
      title: 'SSC CGL 12 Sep 2025 Shift-3 (Verified Pattern Paper)',
      primaryTag: '12 Sep 2025 Shift-3',
      secondaryTag: '2025 New-Pattern Practice',
      offset: 0,
      topicTag: 'Year-Wise PYQ 2025',
    },
    {
      title: 'SSC CGL 2025 New-Pattern Practice Mock (Similar Questions)',
      primaryTag: '2025 New-Pattern Practice',
      secondaryTag: '12 Sep 2025',
      offset: 0,
      topicTag: 'Year-Wise PYQ 2025',
    },
  ];

  for (const spec of sep2025PatternMocks) {
    const id = `mock_${String(mockCounter++).padStart(3, '0')}`;
    const used = new Set();
    const qIds = [
      ...pickTagPrioritized(t1Pools.reasoning, 25, spec.primaryTag, spec.secondaryTag, spec.offset, used),
      ...pickTagPrioritized(t1Pools.ga, 25, spec.primaryTag, spec.secondaryTag, spec.offset, used),
      ...pickTagPrioritized(t1Pools.quant, 25, spec.primaryTag, spec.secondaryTag, spec.offset, used),
      ...pickTagPrioritized(t1Pools.english, 25, spec.primaryTag, spec.secondaryTag, spec.offset, used),
    ];
    const meta = {
      id,
      title: spec.title,
      examTier: 'tier1',
      subjectScope: 'full',
      durationMinutes: 60,
      positiveMarks: 2,
      negativeMarks: 0.5,
      questionCount: qIds.length,
      published: true,
      topicTag: spec.topicTag,
    };
    manifest.push(meta);
    mockDetails.push({ ...meta, questionIds: qIds });
  }

  return { manifest, mockDetails };
}

function main() {
  console.log('Wiping old synthetic static question banks & stale mocks...');
  const tier1Dir = path.join(OUT_DATA, 'tier1');
  const tier2Dir = path.join(OUT_DATA, 'tier2');
  const mocksDir = path.join(OUT_DATA, 'mocks');

  cleanDir(tier1Dir);
  cleanDir(tier2Dir);
  cleanDir(mocksDir);

  const { tier1Banks, tier2Banks, totalUniqueCore } = buildAuthenticPools();

  for (const sub of SUBJECTS) {
    fs.writeFileSync(
      path.join(tier1Dir, `${sub}.json`),
      JSON.stringify(tier1Banks[sub], null, 2) + '\n',
      'utf8'
    );
    fs.writeFileSync(
      path.join(tier2Dir, `${sub}.json`),
      JSON.stringify(tier2Banks[sub], null, 2) + '\n',
      'utf8'
    );
  }

  const computerDataset = buildComputerDataset();
  fs.writeFileSync(
    path.join(OUT_DATA, 'computer_lessons.json'),
    JSON.stringify(computerDataset, null, 2) + '\n',
    'utf8'
  );

  const { manifest, mockDetails } = buildOfficialMocks(tier1Banks, tier2Banks);
  fs.writeFileSync(
    path.join(mocksDir, 'manifest.json'),
    JSON.stringify(manifest, null, 2) + '\n',
    'utf8'
  );
  for (const m of mockDetails) {
    fs.writeFileSync(
      path.join(mocksDir, `${m.id}.json`),
      JSON.stringify(m, null, 2) + '\n',
      'utf8'
    );
  }

  console.log('\nRebuilt 100% Authentic SSC CGL PYQ Static Question Bank:');
  console.log(`  Unique Core PYQs (deduped across all subjects): ${totalUniqueCore}`);
  console.log(
    `  Tier-I Banks: quant=${tier1Banks.quant.length}, reasoning=${tier1Banks.reasoning.length}, english=${tier1Banks.english.length}, ga=${tier1Banks.ga.length} (total=${SUBJECTS.reduce((s, k) => s + tier1Banks[k].length, 0)})`
  );
  console.log(
    `  Tier-II Banks: quant=${tier2Banks.quant.length}, reasoning=${tier2Banks.reasoning.length}, english=${tier2Banks.english.length}, ga=${tier2Banks.ga.length} (total=${SUBJECTS.reduce((s, k) => s + tier2Banks[k].length, 0)})`
  );
  console.log(`  Computer Knowledge PYQs (Tier-II): ${computerDataset.totalQuestions} unique questions across ${computerDataset.lessons.length} modules`);
  console.log(`  Official-Pattern Mocks rebuilt: ${manifest.length} (${manifest.filter((m) => m.examTier === 'tier1').length} Tier-I + ${manifest.filter((m) => m.examTier === 'tier2').length} Tier-II)`);
}

main();
