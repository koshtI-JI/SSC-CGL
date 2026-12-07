export const DEST_TARGET_KEYSTROKES = 2000;
export const DEST_DURATION_SECONDS = 15 * 60; // Official SSC Tier-II benchmark constant
export const DEST_MIN_MINUTES = 1;
export const DEST_MAX_MINUTES = 5;
export const DEST_DEFAULT_MINUTES = 5;
export const DEST_DURATION_OPTIONS_MINUTES = [1, 2, 3, 4, 5] as const;
export const COMPUTER_QUIZ_DURATION_SECONDS = 15 * 60; // 15 minutes
export const COMPUTER_QUIZ_COUNT = 20;

export function getDestTargetKeystrokesForMinutes(minutes: number): number {
  const safeMin = Math.max(DEST_MIN_MINUTES, Math.min(DEST_MAX_MINUTES, Math.round(minutes || DEST_DEFAULT_MINUTES)));
  // SSC CGL pace (~27 WPM = 135 keystrokes/min; 15 min = 2025 ~= 2000 keys)
  return safeMin * 135;
}

export interface DestPassage {
  id: string;
  title: string;
  difficulty: 'Standard' | 'Moderate';
  text: string;
}

export const DEST_PASSAGES: DestPassage[] = [
  {
    id: 'dest_digital_india',
    title: 'Digital Public Infrastructure & Economic Inclusion',
    difficulty: 'Standard',
    text:
      'Over the past decade, digital public infrastructure has reshaped civic service delivery and formal financial participation across diverse regions of India. Open digital rails combining verifiable identity, interoperable instant payments, and paperless document wallets have significantly lowered transaction friction for millions of citizens and small enterprises. Rural entrepreneurs who once relied exclusively on cash ledgers now receive direct settlements within seconds, enabling transparent credit histories and wider market access. At the same time, public institutions are automating grievance redressal, tax administration, and scholarship disbursements so that eligible beneficiaries receive timely support without intermediary delays. However, sustained digital growth requires continuous investment in cybersecurity hygiene, regional language accessibility, and resilient last-mile connectivity. Training local administrative staff alongside strengthening data privacy safeguards ensures that technological modernization translates into measurable public trust. When citizens experience reliable, intuitive digital platforms, administrative efficiency improves naturally, creating a durable foundation for inclusive economic development and transparent governance in the decades ahead. Consistent keyboard speed and precision remain vital skills for modern secretariat officials managing high-volume digital correspondence, audit tables, and inter-ministerial briefs accurately within tight statutory timelines. Regular practice builds muscle memory, reduces proofreading errors, and ensures calm performance under strict examination conditions. By focusing equally on rhythm and accuracy, every aspirant can cross the two-thousand keystroke benchmark comfortably with time to verify punctuation, capitalization, and spacing before final submission of the official assessment. Careful attention to numeric entries, date formats, and official designations further minimizes avoidable transcription mistakes during data entry skill tests across central ministries and autonomous departments.',
  },
  {
    id: 'dest_urban_ecology',
    title: 'Sustainable Urban Transport & Climate Resilience',
    difficulty: 'Moderate',
    text:
      'Rapid urbanization places unprecedented pressure on municipal water networks, public transit corridors, and ambient air quality across expanding metropolitan clusters. Civic planners increasingly recognize that building wider highways alone rarely solves peak-hour congestion, because induced vehicular demand rapidly fills newly added lanes. Instead, integrated urban mobility prioritizes dedicated bus rapid transit corridors, high-frequency metro rail networks, shaded pedestrian walkways, and safe cycling tracks linking residential neighborhoods to commercial hubs. Complementing cleaner transit, sponge-city engineering uses permeable pavements, restored urban wetlands, and rooftop rainwater harvesting to absorb intense monsoon cloudbursts and recharge depleted aquifers. Waste segregation at the household level converts organic refuse into city compost and compressed biogas, reducing landfill methane emissions while supporting peri-urban agriculture. Municipal finance reforms, transparent environmental audits, and active resident welfare participation together transform sustainability blueprints into everyday civic habits. When clean air, reliable transit, and flood resilience improve simultaneously, cities become healthier, more productive, and far more equitable places for every working family. Secretariat officers drafting policy notes on municipal grants must verify numerical figures carefully, maintain uniform formatting standards, and complete lengthy official passages without losing concentration or introducing typographical slips during timed skill evaluations. Moreover, cross-departmental coordination between transport authorities, storm-water drainage engineers, and urban forestry divisions ensures that climate adaptation budgets deliver lasting ecological benefits without inflating recurring maintenance liabilities. Disciplined keyboard execution allows public administrators to document field inspections, procurement schedules, and statutory compliance reports accurately before strict submission deadlines close.',
  },
  {
    id: 'dest_financial_audit',
    title: 'Public Audit, Treasury Controls & Expenditure Accountability',
    difficulty: 'Standard',
    text:
      'Sound public financial management relies upon accurate accounting classifications, timely bank reconciliation, and rigorous parliamentary scrutiny of every rupee sanctioned from the Consolidated Fund. Pay and Accounts Offices examine departmental vouchers against approved budget heads, ensuring that sanction orders cite proper financial delegation rules before disbursements are authorized. When quarterly expenditure statements are compiled, variance explanations distinguish between capital asset creation and recurring establishment charges so that finance controllers can reallocate unspent balances prudently before the close of the fiscal year. Independent statutory auditors inspect procurement registers, utilization certificates, and grant-in-aid ledgers across central ministries and field formations to verify both arithmetic accuracy and outcome efficiency. Clear audit trails deter irregular claims, tighten inventory controls, and uphold public confidence in fiscal institutions across every tier of administration. Modern computerized accounting platforms enable real-time tracking of pending advances, tax deductions at source, and provident fund schedules, yet their reliability depends strictly upon error-free data entry at the primary workstation level. A single misplaced decimal point or transposed voucher number can distort monthly trial balances and delay statutory closure of appropriation accounts across multiple payees. Therefore, candidates aspiring to audit and accounts posts cultivate calm focus, disciplined posture, and rhythmic finger placement so that complex narrative passages and fiscal references are transcribed cleanly within fifteen minutes. Proofreading commas, hyphens, capitalized Proper Nouns, and paragraph transitions near the final minute consistently prevents avoidable penalty deductions during official skill evaluations administered across regional examination centres nationwide. Departmental reconciliation memos submitted to the Controller General of Accounts also incorporate contingency fund recoupments, public debt servicing summaries, and inter-governmental grant adjustments demanding patient accuracy under strict clock discipline.',
  },
  {
    id: 'dest_numeric_schedule',
    title: 'Numeric Verification & Secretariat Compliance Schedule (FY 2025-26)',
    difficulty: 'Moderate',
    text:
      'Circular No. 14/2025-Fin(Coord) dated 18-04-2025 directs all Drawing and Disbursing Officers (DDOs) to submit quarterly statement schedules for Q1 (April-June 2025) and Q2 (July-September 2025) positively by 15-10-2025. Under Major Head 2059 (Public Works), total sanctioned outlay of Rs. 14,820.50 lakh comprises Rs. 9,450.25 lakh under Minor Head 053 (Maintenance & Repairs) and Rs. 5,370.25 lakh under Minor Head 102 (Capital Equipment). Regional divisions #04, #11, #19, and #27 achieved 94.6%, 89.2%, 91.8%, and 87.5% utilization respectively during Phase-I inspection cycles covering 312 sub-divisions nationwide. Any unutilized grant exceeding 5.0% under Object Head 28 (Professional Services) must be surrendered using Form GFR-19A before 25-02-2026 along with signed reconciliation certificates from Audit Wing-II. Furthermore, TDS deductions under Section 194C (2.0% for corporate contractors and 1.0% for individual payees) and GST-TDS (2.0% split equally as 1.0% CGST + 1.0% SGST on invoices above Rs. 2,50,000) shall tally against e-Ledger batch IDs ending in Series A-780 to A-995. Officers keying tabular abstracts must double-check brackets, forward slashes, decimals, hyphens, and capitalized acronyms (PFMS, CAG, CBDT, CBIC, DDO, GFR) without omitting spaces around punctuation marks. Consistent touch-typing across the top number row reduces glance-away fatigue, maintains steady typing cadence above 27 words per minute, and keeps full-error incidence well below the qualifying 5.0% ceiling. Verify every digit pair carefully—for instance, 1984 vs 1948 or Rs. 6,420.00 vs Rs. 6,240.00—because numeric transpositions inside statutory compliance memos count as substantive errors under strict Data Entry Skill Test evaluation rules across central government departments. Additionally, zonal pay commissions cross-verify Sanction ID #PFMS-2025/8940 against Treasury Scroll Batch No. 409-B (dated 31-03-2026) aggregating Rs. 3,12,450.75 across 48 approved departmental vouchers, ensuring exact reconciliation prior to final annual audit closure without clerical exceptions or late-fee adjustments.',
  },
  {
    id: 'dest_parliamentary_egov',
    title: 'Citizen Charters, E-Governance & Administrative Ethics',
    difficulty: 'Standard',
    text:
      'Effective governance rests not merely on well-drafted statutes but on courteous, predictable, and time-bound service at every public interface counter. Citizen Charters published by central ministries specify measurable service standards, escalation officers, and transparent timelines for passport verification, income tax refunds, customs clearances, and pension grievances. Digital workflow portals replace opaque paper movement with timestamped file tracking, ensuring that applications move smoothly across assistant section officers without arbitrary bottlenecks or unexplained stagnation. Equally vital is adherence to civil service values—impartiality, objectivity, confidentiality of official records, and responsiveness toward marginalized citizens navigating complex regulatory procedures. When administrative teams pair ethical judgment with technical competence in office automation tools, routine correspondence, inter-departmental memoranda, and parliamentary question replies are prepared swiftly and accurately. During competitive skill assessments for secretariat and inspector cadres, typing accuracy reflects attention to detail just as strongly as typing speed demonstrates operational readiness. Maintaining even spacing between words, preserving exact spelling of administrative titles, and avoiding panic bursts of rushed keystrokes helps sustain low error percentages throughout the full fifteen-minute window. Aspirants who practice daily on diverse passages covering civic policy, finance, technology, and ecology build durable speed above two thousand key depressions with confidence to verify accuracy before final timeout. Furthermore, transparent public dashboards, standardized multilingual templates, and accountable grievance audits empower secretariat officials to deliver responsive public service while upholding strict constitutional propriety across central administrative departments, public sector boards, autonomous institutions, and subordinate directorates operating nationwide.',
  },
];

export interface DestTypingMetrics {
  keyDepressions: number;
  targetKeystrokes: number;
  progressPercent: number;
  correctChars: number;
  errorCount: number;
  accuracy: number;
  grossWpm: number;
  netWpm: number;
  errorPercentage: number;
  qualified: boolean;
  omissionCount?: number;
  extraWordCount?: number;
  substitutionCount?: number;
  backspaceCount?: number;
}

function tokenizeWords(text: string): string[] {
  return text.trim().length === 0 ? [] : text.trim().split(/\s+/);
}

/**
 * Word-level bounded Needleman-Wunsch / LCS alignment so skipping 1 word does not cascade-penalize
 * every subsequent word in the passage, while still charging character-level errors within mismatched words.
 */
function alignTypedWordsToTarget(
  targetWords: string[],
  typedWords: string[],
  typedEndsWithSpace: boolean
): {
  correctChars: number;
  charErrors: number;
  omissionCount: number;
  extraWordCount: number;
  substitutionCount: number;
} {
  if (typedWords.length === 0) {
    return {
      correctChars: 0,
      charErrors: 0,
      omissionCount: 0,
      extraWordCount: 0,
      substitutionCount: 0,
    };
  }

  // Handle in-progress partial last word (e.g., typing mid-word or slice(0, 2000)) without false penalty
  const lastWordIdx = typedWords.length - 1;
  const maxTargetSlice = Math.min(targetWords.length, typedWords.length + Math.max(25, Math.ceil(typedWords.length * 0.2)));
  const tSlice = targetWords.slice(0, maxTargetSlice);

  // Fast-path exact prefix when candidate has typed cleanly word-for-word so far
  let prefixMismatch = false;
  for (let idx = 0; idx < typedWords.length; idx++) {
    if (idx >= tSlice.length) {
      prefixMismatch = true;
      break;
    }
    if (idx === lastWordIdx && !typedEndsWithSpace && tSlice[idx].startsWith(typedWords[idx])) {
      continue;
    }
    if (tSlice[idx] !== typedWords[idx]) {
      prefixMismatch = true;
      break;
    }
  }
  if (!prefixMismatch) {
    const cleanChars =
      typedWords.reduce((sum, w) => sum + w.length, 0) + Math.max(0, typedWords.length - 1);
    return {
      correctChars: cleanChars,
      charErrors: 0,
      omissionCount: 0,
      extraWordCount: 0,
      substitutionCount: 0,
    };
  }
  const n = tSlice.length;
  const m = typedWords.length;

  // Compute LCS DP matrix on normalized lowercase first for structural alignment, preferring exact matches
  const dp: Uint16Array[] = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      if (tSlice[i - 1] === typedWords[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 2;
      } else if (tSlice[i - 1].toLowerCase() === typedWords[j - 1].toLowerCase()) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = dp[i - 1][j] >= dp[i][j - 1] ? dp[i - 1][j] : dp[i][j - 1];
      }
    }
  }

  // Backtrack matched target <-> typed word pairs
  const matchedPairs: Array<{ ti: number; yi: number }> = [];
  let i = n;
  let j = m;
  while (i > 0 && j > 0) {
    const exactMatch = tSlice[i - 1] === typedWords[j - 1];
    const caseMatch = !exactMatch && tSlice[i - 1].toLowerCase() === typedWords[j - 1].toLowerCase();
    if ((exactMatch && dp[i][j] === dp[i - 1][j - 1] + 2) || (caseMatch && dp[i][j] === dp[i - 1][j - 1] + 1)) {
      matchedPairs.push({ ti: i - 1, yi: j - 1 });
      i -= 1;
      j -= 1;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      i -= 1;
    } else {
      j -= 1;
    }
  }
  matchedPairs.reverse();

  let correctChars = 0;
  let charErrors = 0;
  let omissionCount = 0;
  let extraWordCount = 0;
  let substitutionCount = 0;

  let prevT = -1;
  let prevY = -1;

  const scoreGap = (tGapCount: number, yGapCount: number, tStart: number, yStart: number) => {
    const paired = Math.min(tGapCount, yGapCount);
    substitutionCount += paired;
    for (let k = 0; k < paired; k++) {
      const tw = tSlice[tStart + k];
      const yw = typedWords[yStart + k];
      const maxLen = Math.max(tw.length, yw.length);
      for (let c = 0; c < maxLen; c++) {
        if (c < tw.length && c < yw.length && tw[c] === yw[c]) correctChars += 1;
        else charErrors += 1;
      }
    }
    if (tGapCount > paired) {
      const missedWords = tGapCount - paired;
      omissionCount += missedWords;
      for (let k = paired; k < tGapCount; k++) {
        charErrors += tSlice[tStart + k].length;
      }
    }
    if (yGapCount > paired) {
      const addedWords = yGapCount - paired;
      extraWordCount += addedWords;
      for (let k = paired; k < yGapCount; k++) {
        charErrors += typedWords[yStart + k].length;
      }
    }
  };

  for (const pair of matchedPairs) {
    const tGap = pair.ti - prevT - 1;
    const yGap = pair.yi - prevY - 1;
    if (tGap > 0 || yGap > 0) {
      scoreGap(tGap, yGap, prevT + 1, prevY + 1);
    }
    const tw = tSlice[pair.ti];
    const yw = typedWords[pair.yi];
    if (tw === yw) {
      correctChars += yw.length;
    } else {
      // Case mismatch on matched word: count differing characters cleanly
      const maxLen = Math.max(tw.length, yw.length);
      for (let c = 0; c < maxLen; c++) {
        if (c < tw.length && c < yw.length && tw[c] === yw[c]) correctChars += 1;
        else charErrors += 1;
      }
      substitutionCount += 1;
    }
    prevT = pair.ti;
    prevY = pair.yi;
  }

  // Only charge trailing extra typed words against the next target words if candidate typed past last anchor
  const tailY = m - (prevY + 1);
  if (tailY > 0) {
    const availTargetTail = Math.min(tailY, n - (prevT + 1));
    scoreGap(availTargetTail, tailY, prevT + 1, prevY + 1);
  }

  // Account for spaces between matched tokens
  const spaceBonus = Math.max(0, m - 1);
  correctChars += spaceBonus;

  return {
    correctChars,
    charErrors,
    omissionCount,
    extraWordCount,
    substitutionCount,
  };
}

export function computeDestTypingMetrics(
  targetText: string,
  typedText: string,
  elapsedSec: number,
  backspaceCount: number = 0,
  targetKeystrokesOverride?: number
): DestTypingMetrics {
  const keyDepressions = typedText.length;
  const targetKeystrokes =
    typeof targetKeystrokesOverride === 'number' && targetKeystrokesOverride > 0
      ? Math.round(targetKeystrokesOverride)
      : DEST_TARGET_KEYSTROKES;
  const clampedElapsed = Math.max(1, elapsedSec);
  const minutes = clampedElapsed / 60;

  const targetWords = tokenizeWords(targetText);
  const typedWords = tokenizeWords(typedText);
  const aligned = alignTypedWordsToTarget(targetWords, typedWords, /\s$/.test(typedText));

  const errorCount = aligned.charErrors;
  const correctChars = Math.min(keyDepressions, Math.max(0, keyDepressions - errorCount));

  const accuracy =
    keyDepressions > 0 ? Math.round((correctChars / keyDepressions) * 1000) / 10 : 100;
  const errorPercentage =
    keyDepressions > 0 ? Math.round((errorCount / (correctChars + errorCount)) * 1000) / 10 : 0;
  const progressPercent = Math.min(
    100,
    Math.round((keyDepressions / targetKeystrokes) * 1000) / 10
  );

  // Standard 5 keystrokes = 1 word
  const grossWpm = Math.round((keyDepressions / 5 / minutes) * 10) / 10;
  const netWords = Math.max(0, keyDepressions / 5 - errorCount);
  const netWpm = Math.round((netWords / minutes) * 10) / 10;

  const qualified = keyDepressions >= targetKeystrokes && errorPercentage <= 5;

  return {
    keyDepressions,
    targetKeystrokes,
    progressPercent,
    correctChars,
    errorCount,
    accuracy,
    grossWpm,
    netWpm,
    errorPercentage,
    qualified,
    omissionCount: aligned.omissionCount,
    extraWordCount: aligned.extraWordCount,
    substitutionCount: aligned.substitutionCount,
    backspaceCount,
  };
}

export interface ComputerQuizQuestion {
  id: string;
  topic: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export const COMPUTER_KNOWLEDGE_QUESTIONS: ComputerQuizQuestion[] = [
  {
    id: 'comp_01',
    topic: 'Computer Architecture',
    question: 'Which memory sits closest to the CPU execution core and offers the fastest access speed?',
    options: ['CPU Registers', 'SSD Flash', 'DDR4 RAM', 'Optical Disk'],
    correctIndex: 0,
    explanation: 'CPU Registers are inside the processor and have sub-nanosecond access speed, faster than L1/L2/L3 cache and RAM.',
  },
  {
    id: 'comp_02',
    topic: 'Memory Units',
    question: 'One Nibble in digital computer architecture is strictly equal to how many bits?',
    options: ['2 bits', '4 bits', '8 bits', '16 bits'],
    correctIndex: 1,
    explanation: '1 Nibble = 4 bits (half a Byte), while 1 Byte = 8 bits.',
  },
  {
    id: 'comp_03',
    topic: 'MS Excel',
    question: 'In MS Excel, which keyboard shortcut inserts the current system date into the active cell?',
    options: ['Ctrl + ;', 'Ctrl + Shift + ;', 'Alt + D', 'Ctrl + F5'],
    correctIndex: 0,
    explanation: 'Ctrl + ; inserts the current date, whereas Ctrl + Shift + ; inserts the current time.',
  },
  {
    id: 'comp_04',
    topic: 'Networking (OSI)',
    question: 'At which layer of the OSI reference model does an IP Router primarily operate?',
    options: ['Physical Layer', 'Data Link Layer', 'Network Layer', 'Transport Layer'],
    correctIndex: 2,
    explanation: 'Routers examine logical IP addresses and perform packet forwarding at Layer 3 (Network Layer).',
  },
  {
    id: 'comp_05',
    topic: 'Protocols & Ports',
    question: 'Which default TCP port number is reserved for secure HTTPS web traffic?',
    options: ['21', '25', '80', '443'],
    correctIndex: 3,
    explanation: 'HTTPS uses port 443 (HTTP uses 80, FTP uses 21, SMTP uses 25).',
  },
  {
    id: 'comp_06',
    topic: 'Operating Systems',
    question: 'Which program runs immediately when a computer powers on to perform POST and load the OS kernel?',
    options: ['Compiler', 'BIOS / UEFI Firmware', 'Task Scheduler', 'Device Driver'],
    correctIndex: 1,
    explanation: 'BIOS/UEFI stored in non-volatile ROM runs Power-On Self Test (POST) and triggers the bootloader.',
  },
  {
    id: 'comp_07',
    topic: 'MS Word',
    question: 'In MS Word, pressing Ctrl + H opens which dialog box?',
    options: ['Header & Footer', 'Hyperlink', 'Find and Replace', 'History'],
    correctIndex: 2,
    explanation: 'Ctrl + F opens Find, whereas Ctrl + H opens the Replace tab of Find and Replace.',
  },
  {
    id: 'comp_08',
    topic: 'Cyber Security',
    question: 'What type of malware disguises itself as a legitimate useful application to trick users into installing it?',
    options: ['Trojan Horse', 'Firewall', 'VPN Tunnel', 'Checksum'],
    correctIndex: 0,
    explanation: 'A Trojan Horse poses as harmless software without self-replicating like a worm.',
  },
  {
    id: 'comp_09',
    topic: 'MS Excel Formulas',
    question: 'Which MS Excel function counts ONLY cells within a range that contain numeric values?',
    options: ['COUNTA()', 'COUNT()', 'COUNTBLANK()', 'SUMIF()'],
    correctIndex: 1,
    explanation: 'COUNT() counts numeric cells only; COUNTA() counts all non-empty cells.',
  },
  {
    id: 'comp_10',
    topic: 'Number System',
    question: 'What is the binary equivalent of decimal number 25?',
    options: ['11001', '10101', '11100', '10011'],
    correctIndex: 0,
    explanation: '25 = 16 + 8 + 1 = 1*2^4 + 1*2^3 + 0*2^2 + 0*2^1 + 1*2^0 = 11001.',
  },
  {
    id: 'comp_11',
    topic: 'Storage & Firmware',
    question: 'Which type of ROM can be erased and reprogrammed electrically without removing the chip?',
    options: ['PROM', 'EPROM (UV)', 'EEPROM', 'Mask ROM'],
    correctIndex: 2,
    explanation: 'EEPROM stands for Electrically Erasable Programmable Read-Only Memory (flash memory builds on it).',
  },
  {
    id: 'comp_12',
    topic: 'Internet & DNS',
    question: 'What is the primary function of DNS (Domain Name System) on the Internet?',
    options: [
      'Encrypting email attachments',
      'Translating human-readable domain names into IP addresses',
      'Compressing video streams',
      'Blocking unauthorized USB drives',
    ],
    correctIndex: 1,
    explanation: 'DNS acts like the phonebook of the Internet, resolving domain names (like ssc.gov.in) to IP addresses.',
  },
  {
    id: 'comp_13',
    topic: 'MS PowerPoint',
    question: 'In MS PowerPoint, which key starts the Slide Show directly from the very first slide?',
    options: ['F2', 'F5', 'Shift + F5', 'Alt + S'],
    correctIndex: 1,
    explanation: 'F5 starts from the first slide, while Shift + F5 starts from the currently selected slide.',
  },
  {
    id: 'comp_14',
    topic: 'Browser & Keyboard Shortcuts',
    question: 'In modern web browsers, which shortcut reopens the most recently closed browser tab?',
    options: ['Ctrl + Shift + T', 'Ctrl + W', 'Ctrl + Shift + N', 'Alt + Tab'],
    correctIndex: 0,
    explanation: 'Ctrl + Shift + T restores the last closed tab; Ctrl + W closes the current tab.',
  },
  {
    id: 'comp_15',
    topic: 'Data Communication',
    question: 'Which protocol guarantees reliable, ordered, error-checked delivery of byte streams between applications?',
    options: ['UDP', 'TCP', 'ICMP', 'ARP'],
    correctIndex: 1,
    explanation: 'TCP (Transmission Control Protocol) provides connection-oriented, acknowledged, ordered packet delivery.',
  },
  {
    id: 'comp_16',
    topic: 'MS Excel Cell Referencing',
    question: 'Which symbol locks a column or row in an MS Excel formula to make it an absolute reference (e.g., $A$1)?',
    options: ['#', '&', '$', '@'],
    correctIndex: 2,
    explanation: 'The dollar sign ($) fixes column and/or row references when copying formulas across cells.',
  },
  {
    id: 'comp_17',
    topic: 'Database Basics',
    question: 'In a relational database table, a column (or set of columns) that uniquely identifies every row without NULL values is called:',
    options: ['Foreign Key', 'Primary Key', 'Composite Alias', 'Check Index'],
    correctIndex: 1,
    explanation: 'A Primary Key uniquely identifies each record in a table and cannot contain NULL values.',
  },
  {
    id: 'comp_18',
    topic: 'Cyber Security',
    question: 'Sending fraudulent emails disguised as trusted banks or agencies to steal login credentials is known as:',
    options: ['Phishing', 'Defragmentation', 'Spooling', 'Multiplexing'],
    correctIndex: 0,
    explanation: 'Phishing uses deceptive messages or spoofed sites to harvest passwords, OTPs, or financial details.',
  },
  {
    id: 'comp_19',
    topic: 'MS Word Formatting',
    question: 'Which keyboard shortcut aligns selected paragraph text cleanly to BOTH left and right margins (Justify)?',
    options: ['Ctrl + E', 'Ctrl + J', 'Ctrl + R', 'Ctrl + L'],
    correctIndex: 1,
    explanation: 'Ctrl + J justifies text, Ctrl + E centers, Ctrl + L left-aligns, and Ctrl + R right-aligns.',
  },
  {
    id: 'comp_20',
    topic: 'Email Protocols',
    question: 'Which standard protocol is primarily used to SEND outgoing email messages from a client to a mail server?',
    options: ['IMAP', 'POP3', 'SMTP', 'SNMP'],
    correctIndex: 2,
    explanation: 'SMTP (Simple Mail Transfer Protocol) handles outgoing mail transmission; IMAP and POP3 retrieve incoming mail.',
  },
];

export interface ComputerQuizOutcome {
  correctCount: number;
  wrongCount: number;
  unattemptedCount: number;
  score: number;
  maxScore: number;
  accuracy: number;
  qualifyingPassed: boolean;
}

export function scoreComputerQuiz(
  questions: ComputerQuizQuestion[],
  selectedById: Record<string, number>
): ComputerQuizOutcome {
  let correctCount = 0;
  let wrongCount = 0;
  let unattemptedCount = 0;

  for (const q of questions) {
    const pick = selectedById[q.id];
    if (pick === undefined || pick < 0 || pick > 3) {
      unattemptedCount += 1;
    } else if (pick === q.correctIndex) {
      correctCount += 1;
    } else {
      wrongCount += 1;
    }
  }

  // SSC CGL Tier-II Computer Knowledge Pattern: +3 / -1 (max 60, UR qualifying 18)
  const rawScore = correctCount * 3 - wrongCount * 1;
  const maxScore = questions.length * 3;
  const attempted = correctCount + wrongCount;
  const accuracy = attempted > 0 ? Math.round((correctCount / attempted) * 1000) / 10 : 0;

  return {
    correctCount,
    wrongCount,
    unattemptedCount,
    score: rawScore,
    maxScore,
    accuracy,
    qualifyingPassed: rawScore >= Math.round(maxScore * 0.3),
  };
}
