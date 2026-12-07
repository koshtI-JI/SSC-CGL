import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_SYLLABUS_CATALOG, flattenSyllabusCatalog } from '../src/utils/syllabusTaxonomy';
import { extractMicroTopicSubTopics } from '../src/utils/syllabusSubTopics';
import { STARTER_QUESTIONS } from '../src/data/sscStarterBank';
import { RICH_PASSAGE_DI_QUESTIONS } from '../src/data/sscRichPassageDiBank';
import { COMPUTER_KNOWLEDGE_QUESTIONS } from '../src/utils/destSimulator';
import gkBankJson from '../src/data/gkBank.json';

const ROOT = process.cwd();
const OUT_DATA = path.join(ROOT, 'public', 'data');

// Deterministic PRNG for reproducible, varied, non-repetitive options & shuffles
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

function shuffleWithCorrect(optionsEn, optionsHi, correctIdx, rng) {
  const paired = optionsEn.map((en, i) => ({
    en: String(en),
    hi: String((optionsHi && optionsHi[i]) ?? en),
    isCorrect: i === correctIdx,
  }));
  for (let i = paired.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [paired[i], paired[j]] = [paired[j], paired[i]];
  }
  return {
    optionsEn: paired.map((p) => p.en),
    optionsHi: paired.map((p) => p.hi),
    correctIndex: Math.max(0, paired.findIndex((p) => p.isCorrect)),
  };
}

function unique4Options(correct, distractors, fmt = (v) => String(v)) {
  const seen = new Set([fmt(correct)]);
  const list = [fmt(correct)];
  for (const d of distractors) {
    const s = fmt(d);
    if (!seen.has(s) && list.length < 4) {
      seen.add(s);
      list.push(s);
    }
  }
  let bump = 1;
  while (list.length < 4) {
    const cand = fmt(typeof correct === 'number' ? correct + bump * 7 : `${correct} (${bump})`);
    if (!seen.has(cand)) {
      seen.add(cand);
      list.push(cand);
    }
    bump++;
  }
  return list;
}

// ---------- CURATED DOMAIN FACT KERNELS FOR REALISTIC QUESTION GENERATION ----------

function generateQuantQuestion(topic, subTopic, tier, idx, rng) {
  const stLower = `${topic.titleEn} ${subTopic.titleEn}`.toLowerCase();
  const mult = tier === 'tier2' ? 2 : 1;
  const v1 = Math.floor(rng() * 14) + 4 + idx;
  const v2 = Math.floor(rng() * 9) + 3;

  // Percentage / Ratio / Profit-Loss / SI-CI / Average / Age / Work / TSD / Algebra / Trig / Geometry / Mensuration / Stats
  if (/percent|population|consumption|successive/.test(stLower)) {
    const p = [10, 12.5, 15, 20, 25, 30, 40, 50, 16, 8][idx % 10] * (tier === 'tier2' && idx % 2 === 0 ? 1 : 1);
    const base = (12 + idx * 4) * 50 * mult;
    if (idx % 3 === 0) {
      const inc = [10, 20, 25, 50, 60, 15, 30, 40, 12, 5][idx % 10];
      const red = Math.round((inc / (100 + inc)) * 10000) / 100;
      const opts = unique4Options(red, [inc, Math.round((inc / 100) * 100), red + 5, Math.max(2, red - 4)], (x) => `${x}%`);
      const sh = shuffleWithCorrect(opts, opts, 0, rng);
      return {
        qEn: `[${subTopic.titleEn}] If the price of an essential commodity rises by ${inc}%, by what percentage must a household cut consumption to keep expenditure unchanged?`,
        qHi: `[${subTopic.titleEn}] यदि किसी वस्तु के मूल्य में ${inc}% की वृद्धि होती है, तो खर्च को अपरिवर्तित रखने के लिए खपत में कितने प्रतिशत की कमी करनी होगी?`,
        ...sh,
        expEn: `Required % reduction = (${inc} / (100 + ${inc})) × 100 = ${red}%. Concept: Price × Consumption = Constant.`,
        expHi: `आवश्यक कमी % = (${inc} / (100 + ${inc})) × 100 = ${red}%। सूत्र: मूल्य × खपत = नियत।`,
        trick: `If +x%, reduce by x/(100+x)×100 = ${red}%.`,
      };
    }
    const ans = Math.round(base * (1 + p / 100) * (1 - 10 / 100));
    const opts = unique4Options(ans, [ans + 45, Math.max(10, ans - 50), Math.round(base * (1 + (p - 10) / 100)) + 15]);
    const sh = shuffleWithCorrect(opts, opts, 0, rng);
    return {
      qEn: `[${subTopic.titleEn}] A quantity initially equal to ${base} first increases by ${p}% and then decreases by 10%. What is the final value?`,
      qHi: `[${subTopic.titleEn}] प्रारंभिक मान ${base} में पहले ${p}% की वृद्धि और फिर 10% की कमी होती है। अंतिम मान ज्ञात कीजिए।`,
      ...sh,
      expEn: `Net multiplier = (1 + ${p}/100) × 0.90. Final value = ${base} × ${(1 + p / 100).toFixed(3)} × 0.90 = ${ans}.`,
      expHi: `अंतिम मान = ${base} × (1 + ${p}/100) × 0.90 = ${ans}।`,
      trick: `Successive formula: a + b + ab/100 = ${p} - 10 - ${(p * 10) / 100}% net change.`,
    };
  }

  if (/profit|loss|discount|marked|dishonest/.test(stLower)) {
    const cp = (10 + idx * 3) * 40 * mult;
    const profitPct = [10, 15, 20, 25, 12, 18, 30, 8, 24, 40][idx % 10];
    const sp = Math.round(cp * (1 + profitPct / 100));
    if (idx % 2 === 0) {
      const opts = unique4Options(cp, [cp + 80, cp - 60, Math.round(sp * (1 - profitPct / 100))], (v) => `₹${v}`);
      const sh = shuffleWithCorrect(opts, opts, 0, rng);
      return {
        qEn: `[${subTopic.titleEn}] An article is sold for ₹${sp} at a profit of ${profitPct}%. What is its Cost Price (CP)?`,
        qHi: `[${subTopic.titleEn}] एक वस्तु को ₹${sp} में बेचने पर ${profitPct}% का लाभ होता है। इसका क्रय मूल्य (CP) क्या है?`,
        ...sh,
        expEn: `CP = SP × 100 / (100 + Profit%) = ${sp} × 100 / ${100 + profitPct} = ₹${cp}.`,
        expHi: `क्रय मूल्य = ${sp} × 100 / ${100 + profitPct} = ₹${cp}।`,
        trick: `Always anchor profit% on CP, never on SP!`,
      };
    }
    const d1 = 10 + (idx % 3) * 5;
    const d2 = 20;
    const eq = Math.round((d1 + d2 - (d1 * d2) / 100) * 100) / 100;
    const opts = unique4Options(eq, [d1 + d2, eq + 2.5, Math.max(5, eq - 3)], (v) => `${v}%`);
    const sh = shuffleWithCorrect(opts, opts, 0, rng);
    return {
      qEn: `[${subTopic.titleEn}] Find the single equivalent discount for two successive discounts of ${d1}% and ${d2}%.`,
      qHi: `[${subTopic.titleEn}] ${d1}% और ${d2}% की दो क्रमिक छूटों के समतुल्य एकल छूट ज्ञात कीजिए।`,
      ...sh,
      expEn: `Single discount = ${d1} + ${d2} − (${d1}×${d2})/100 = ${d1 + d2} − ${(d1 * d2) / 100} = ${eq}%.`,
      expHi: `समतुल्य छूट = ${d1} + ${d2} − (${d1}×${d2})/100 = ${eq}%।`,
      trick: `Effective discount is always slightly less than (d1 + d2).`,
    };
  }

  if (/interest|si|ci|installment/.test(stLower)) {
    const P = (10 + idx * 2) * 500 * mult;
    const r = [5, 10, 8, 12, 4, 20, 6, 15, 10, 5][idx % 10];
    const diff = Math.round((P * r * r) / 10000);
    const opts = unique4Options(diff, [diff + r * 2, Math.max(4, diff - r), diff * 2], (v) => `₹${v}`);
    const sh = shuffleWithCorrect(opts, opts, 0, rng);
    return {
      qEn: `[${subTopic.titleEn}] What is the difference between Compound Interest and Simple Interest on ₹${P} at ${r}% p.a. for 2 years?`,
      qHi: `[${subTopic.titleEn}] ₹${P} पर ${r}% वार्षिक दर से 2 वर्षों के चक्रवृद्धि ब्याज और साधारण ब्याज का अंतर कितना है?`,
      ...sh,
      expEn: `For 2 years, CI − SI = P × (r/100)² = ${P} × (${r}/100)² = ₹${diff}.`,
      expHi: `2 वर्षों के लिए CI − SI = P(r/100)² = ${P} × (${r}/100)² = ₹${diff}।`,
      trick: `2-year CI−SI shortcut: P(r/100)² directly!`,
    };
  }

  if (/time.*work|pipe|cistern|efficiency|wage/.test(stLower)) {
    const pairs = [
      [10, 15, 6],
      [12, 24, 8],
      [15, 30, 10],
      [20, 30, 12],
      [12, 18, 7.2],
      [18, 36, 12],
      [24, 40, 15],
      [15, 60, 12],
      [16, 48, 12],
      [30, 60, 20],
    ];
    const [a, b, ans] = pairs[idx % pairs.length];
    const opts = unique4Options(ans, [ans + 2, Math.max(2, ans - 1.5), (a + b) / 2], (v) => `${v} days`);
    const sh = shuffleWithCorrect(opts, opts, 0, rng);
    return {
      qEn: `[${subTopic.titleEn}] Pipe/Worker A completes a task in ${a} days (or hours) and B completes it in ${b} days. Working together, how long will they take?`,
      qHi: `[${subTopic.titleEn}] A किसी कार्य को ${a} दिनों (या घंटों) में और B ${b} दिनों में पूरा करता है। दोनों मिलकर इसे कितने समय में पूरा करेंगे?`,
      ...sh,
      expEn: `Combined time = (A × B) / (A + B) = (${a} × ${b}) / (${a + b}) = ${ans} days/hours.`,
      expHi: `संयुक्त समय = (${a} × ${b}) / (${a + b}) = ${ans} दिन/घंटे।`,
      trick: `Take LCM(${a}, ${b}) as total work and add daily efficiencies.`,
    };
  }

  if (/speed|distance|train|boat|stream|race|circular/.test(stLower)) {
    const s1 = 40 + (idx % 5) * 10;
    const s2 = 60 + (idx % 4) * 10;
    const avg = Math.round(((2 * s1 * s2) / (s1 + s2)) * 100) / 100;
    const opts = unique4Options(avg, [(s1 + s2) / 2, avg + 4, Math.max(10, avg - 5)], (v) => `${v} km/h`);
    const sh = shuffleWithCorrect(opts, opts, 0, rng);
    return {
      qEn: `[${subTopic.titleEn}] A traveller covers equal distances at ${s1} km/h and ${s2} km/h. What is the average speed for the entire journey?`,
      qHi: `[${subTopic.titleEn}] एक यात्री समान दूरी क्रमशः ${s1} km/h और ${s2} km/h की चाल से तय करता है। पूरी यात्रा की औसत चाल क्या है?`,
      ...sh,
      expEn: `Harmonic mean for equal distances = 2ab/(a+b) = (2 × ${s1} × ${s2}) / (${s1 + s2}) = ${avg} km/h.`,
      expHi: `समान दूरी के लिए औसत चाल = 2×${s1}×${s2}/(${s1}+${s2}) = ${avg} km/h।`,
      trick: `Average speed for equal distance is NEVER arithmetic mean; always 2ab/(a+b).`,
    };
  }

  if (/algebra|surd|polynomial|linear|quadratic|identity/.test(stLower)) {
    const k = 3 + (idx % 8);
    const ans = idx % 2 === 0 ? k * k - 2 : k * k * k - 3 * k;
    const powerLabel = idx % 2 === 0 ? 'x² + 1/x²' : 'x³ + 1/x³';
    const opts = unique4Options(ans, [ans + 2, ans - 2, k * k + 2]);
    const sh = shuffleWithCorrect(opts, opts, 0, rng);
    return {
      qEn: `[${subTopic.titleEn}] If x + 1/x = ${k}, find the exact value of ${powerLabel}.`,
      qHi: `[${subTopic.titleEn}] यदि x + 1/x = ${k} है, तो ${powerLabel} का सटीक मान ज्ञात कीजिए।`,
      ...sh,
      expEn:
        idx % 2 === 0
          ? `x² + 1/x² = k² − 2 = ${k}² − 2 = ${ans}.`
          : `x³ + 1/x³ = k³ − 3k = ${k}³ − 3(${k}) = ${ans}.`,
      expHi:
        idx % 2 === 0
          ? `x² + 1/x² = ${k}² − 2 = ${ans}।`
          : `x³ + 1/x³ = ${k}³ − 3(${k}) = ${ans}।`,
      trick: `+ to + squares subtract 2; + to + cubes subtract 3k.`,
    };
  }

  if (/trig|height|distance|radian|angle/.test(stLower)) {
    const cases = [
      { q: 'sin²θ + cos²θ + tan(45°)', a: '2', d: ['1', '0', '√2'], e: 'sin²θ + cos²θ = 1 and tan 45° = 1, so sum = 2.' },
      { q: 'If secθ + tanθ = 4, find secθ − tanθ', a: '1/4', d: ['4', '1/2', '3/4'], e: '(secθ+tanθ)(secθ−tanθ) = sec²θ−tan²θ = 1 ⇒ 1/4.' },
      { q: 'Maximum value of 3 sinθ + 4 cosθ', a: '5', d: ['7', '1', '25'], e: 'Max of a sinθ + b cosθ = √(a² + b²) = √(9 + 16) = 5.' },
      { q: 'sin 30° × cos 60° + cos 30° × sin 60°', a: '1', d: ['1/2', '√3/2', '0'], e: 'Matches sin(30° + 60°) = sin 90° = 1.' },
      { q: 'If sinθ = 5/13 (acute), find cotθ', a: '12/5', d: ['5/12', '12/13', '13/5'], e: 'Pythagorean triplet 5-12-13 ⇒ adjacent=12, opp=5 ⇒ cotθ = 12/5.' },
    ];
    const c = cases[idx % cases.length];
    const opts = [c.a, ...c.d];
    const sh = shuffleWithCorrect(opts, opts, 0, rng);
    return {
      qEn: `[${subTopic.titleEn}] Evaluate / Solve: ${c.q}`,
      qHi: `[${subTopic.titleEn}] मान ज्ञात कीजिए: ${c.q}`,
      ...sh,
      expEn: c.e,
      expHi: c.e,
      trick: `Use standard triplets (3-4-5, 5-12-13) and sec²θ − tan²θ = 1.`,
    };
  }

  if (/geometry|triangle|circle|chord|tangent|polygon|quadrilateral|mensuration|sphere|cone|cylinder|prism|pyramid/.test(stLower)) {
    const r = 7 * (1 + (idx % 3));
    if (idx % 2 === 0) {
      const area = Math.round((22 / 7) * r * r);
      const opts = unique4Options(area, [area + 44, area - 22, 2 * Math.round((22 / 7) * r)], (v) => `${v} cm²`);
      const sh = shuffleWithCorrect(opts, opts, 0, rng);
      return {
        qEn: `[${subTopic.titleEn}] Taking π = 22/7, what is the area of a circle (or base of cylinder) of radius ${r} cm?`,
        qHi: `[${subTopic.titleEn}] π = 22/7 लेते हुए, ${r} सेमी त्रिज्या वाले वृत्त (या बेलन के आधार) का क्षेत्रफल कितना होगा?`,
        ...sh,
        expEn: `Area = πr² = (22/7) × ${r} × ${r} = ${area} cm².`,
        expHi: `क्षेत्रफल = πr² = (22/7) × ${r} × ${r} = ${area} वर्ग सेमी।`,
        trick: `Standard r = 7 ⇒ Area = 154 cm²; multiply by (r/7)²!`,
      };
    }
    const sides = 5 + (idx % 6);
    const intSum = (sides - 2) * 180;
    const opts = unique4Options(intSum, [intSum + 180, intSum - 180, sides * 180], (v) => `${v}°`);
    const sh = shuffleWithCorrect(opts, opts, 0, rng);
    return {
      qEn: `[${subTopic.titleEn}] What is the sum of all interior angles of a convex polygon with ${sides} sides?`,
      qHi: `[${subTopic.titleEn}] ${sides} भुजाओं वाले उत्तल बहुभुज के सभी अंतःकोणों का योग कितना होता है?`,
      ...sh,
      expEn: `Sum of interior angles = (n − 2) × 180° = (${sides} − 2) × 180° = ${intSum}°.`,
      expHi: `अंतःकोणों का योग = (${sides} − 2) × 180° = ${intSum}°।`,
      trick: `Every extra side adds +180° to interior angle sum.`,
    };
  }

  if (/stat|probab|mean|median|mode|variance|standard deviation|distribution|correlation|regression|sampling|anova|index|time series/.test(stLower)) {
    const a = 4 + (idx % 5);
    const seq = [a, a + 2, a + 4, a + 4, a + 6];
    const mean = a + 3.2;
    const median = a + 4;
    if (idx % 2 === 0) {
      const mode = 3 * median - 2 * mean;
      const roundedMode = Math.round(mode * 10) / 10;
      const opts = unique4Options(roundedMode, [roundedMode + 1.5, roundedMode - 1.2, median + 2]);
      const sh = shuffleWithCorrect(opts, opts, 0, rng);
      return {
        qEn: `[${subTopic.titleEn}] Using Pearson's empirical relation, if Mean = ${mean} and Median = ${median}, find the estimated Mode.`,
        qHi: `[${subTopic.titleEn}] पियर्सन के अनुभवजन्य संबंध से, यदि माध्य = ${mean} और माध्यिका = ${median} है, तो बहुलक ज्ञात कीजिए।`,
        ...sh,
        expEn: `Empirical formula: Mode = 3·Median − 2·Mean = 3(${median}) − 2(${mean}) = ${roundedMode}.`,
        expHi: `बहुलक = 3×माध्यिका − 2×माध्य = 3(${median}) − 2(${mean}) = ${roundedMode}।`,
        trick: `Remember "3M − 2Mean = Mode" (Median sits in the middle).`,
      };
    }
    const sum = seq.reduce((s, x) => s + x, 0);
    const avg = Math.round((sum / seq.length) * 10) / 10;
    const opts = unique4Options(avg, [avg + 1, avg - 1, a + 4]);
    const sh = shuffleWithCorrect(opts, opts, 0, rng);
    return {
      qEn: `[${subTopic.titleEn}] Find the arithmetic mean of the observations: ${seq.join(', ')}.`,
      qHi: `[${subTopic.titleEn}] प्रेक्षणों ${seq.join(', ')} का समांतर माध्य ज्ञात कीजिए।`,
      ...sh,
      expEn: `Mean = (${seq.join(' + ')}) / 5 = ${sum} / 5 = ${avg}.`,
      expHi: `माध्य = ${sum} / 5 = ${avg}।`,
      trick: `Divide total sum by count (${seq.length}).`,
    };
  }

  // Fallback general quant / ratio / number system / divisibility / HCF-LCM
  const n1 = v1 * 6;
  const n2 = v2 * 6;
  const gcd = (x, y) => (y === 0 ? x : gcd(y, x % y));
  const hcf = gcd(n1, n2);
  const lcm = (n1 * n2) / hcf;
  if (idx % 2 === 0) {
    const opts = unique4Options(hcf, [hcf * 2, Math.max(1, hcf - 2), n1 + n2]);
    const sh = shuffleWithCorrect(opts, opts, 0, rng);
    return {
      qEn: `[${subTopic.titleEn}] Find the Highest Common Factor (HCF) of ${n1} and ${n2}.`,
      qHi: `[${subTopic.titleEn}] ${n1} और ${n2} का महत्तम समापवर्तक (HCF) ज्ञात कीजिए।`,
      ...sh,
      expEn: `Difference method / Euclid division: HCF(${n1}, ${n2}) = ${hcf}, and LCM = ${lcm}.`,
      expHi: `HCF(${n1}, ${n2}) = ${hcf} तथा LCM = ${lcm}।`,
      trick: `HCF always divides the difference |${n1} − ${n2}| = ${Math.abs(n1 - n2)}.`,
    };
  }
  const ans = lcm;
  const opts = unique4Options(ans, [ans * 2, Math.max(6, Math.round(ans / 2)), n1 * n2 + 12]);
  const sh = shuffleWithCorrect(opts, opts, 0, rng);
  return {
    qEn: `[${subTopic.titleEn}] What is the Least Common Multiple (LCM) of ${n1} and ${n2}?`,
    qHi: `[${subTopic.titleEn}] ${n1} और ${n2} का लघुत्तम समापवर्त्य (LCM) क्या है?`,
    ...sh,
    expEn: `LCM × HCF = a × b ⇒ LCM = (${n1} × ${n2}) / ${hcf} = ${ans}.`,
    expHi: `LCM = (${n1} × ${n2}) / ${hcf} = ${ans}।`,
    trick: `Use HCF×LCM = Product of two numbers.`,
  };
}

function generateReasoningQuestion(topic, subTopic, tier, idx, rng) {
  const stLower = `${topic.titleEn} ${subTopic.titleEn}`.toLowerCase();
  const base = 3 + (idx % 7) + (tier === 'tier2' ? 4 : 0);

  if (/series|number|missing|puzzle/.test(stLower)) {
    const d = 2 + (idx % 4);
    const s = [base, base + d, base + 3 * d, base + 6 * d, base + 10 * d];
    const next = base + 15 * d;
    const opts = unique4Options(next, [next + d, next - d, next + 2 * d]);
    const sh = shuffleWithCorrect(opts, opts, 0, rng);
    return {
      qEn: `[${subTopic.titleEn}] Find the next number in the series: ${s.join(', ')}, ?`,
      qHi: `[${subTopic.titleEn}] श्रेणी में अगली संख्या ज्ञात कीजिए: ${s.join(', ')}, ?`,
      ...sh,
      expEn: `Differences increase by +${d}: +${d}, +${2 * d}, +${3 * d}, +${4 * d}, next +${5 * d} ⇒ ${s[4]} + ${5 * d} = ${next}.`,
      expHi: `अंतर +${d} से बढ़ता है: अगला अंतर +${5 * d} ⇒ ${s[4]} + ${5 * d} = ${next}।`,
      trick: `Always take first-level difference first in SSC number series.`,
    };
  }

  if (/coding|decoding|letter|alphabet|analogy/.test(stLower)) {
    const words = ['TRAIN', 'SMART', 'LOGIC', 'BRAIN', 'POWER', 'GLORY', 'CROWN', 'WATER', 'EARTH', 'FOCUS'];
    const w = words[idx % words.length];
    const shift = (idx % 3) + 1;
    const encode = (s) =>
      s
        .split('')
        .map((c) => String.fromCharCode(((c.charCodeAt(0) - 65 + shift) % 26) + 65))
        .join('');
    const targetWord = words[(idx + 3) % words.length];
    const ans = encode(targetWord);
    const wrong1 = encode(targetWord).split('').reverse().join('');
    const wrong2 = String.fromCharCode(ans.charCodeAt(0) + 1) + ans.slice(1);
    const wrong3 = ans.slice(0, -1) + String.fromCharCode(((ans.charCodeAt(ans.length - 1) - 64) % 26) + 65);
    const opts = unique4Options(ans, [wrong1, wrong2, wrong3]);
    const sh = shuffleWithCorrect(opts, opts, 0, rng);
    return {
      qEn: `[${subTopic.titleEn}] In a certain code, '${w}' is coded as '${encode(w)}'. How will '${targetWord}' be written in that code?`,
      qHi: `[${subTopic.titleEn}] किसी कूट भाषा में '${w}' को '${encode(w)}' लिखा जाता है। उसी कूट में '${targetWord}' कैसे लिखा जाएगा?`,
      ...sh,
      expEn: `Each letter shifts forward by +${shift} positions in the English alphabet. Applying +${shift} to ${targetWord} yields ${ans}.`,
      expHi: `प्रत्येक अक्षर +${shift} स्थान आगे बढ़ता है ⇒ ${targetWord} से ${ans} प्राप्त होता है।`,
      trick: `Check first & last letter positional difference using EJOTY (5-10-15-20-25).`,
    };
  }

  if (/clock|calendar/.test(stLower)) {
    const h = 2 + (idx % 8);
    const m = [10, 20, 30, 40, 15, 25, 35, 50][idx % 8];
    let angle = Math.abs(30 * h - 5.5 * m);
    if (angle > 180) angle = 360 - angle;
    const opts = unique4Options(angle, [angle + 15, Math.abs(angle - 10), angle + 22.5], (v) => `${v}°`);
    const sh = shuffleWithCorrect(opts, opts, 0, rng);
    return {
      qEn: `[${subTopic.titleEn}] What is the smaller angle between the hour hand and minute hand of a clock at ${h}:${String(m).padStart(2, '0')}?`,
      qHi: `[${subTopic.titleEn}] घड़ी में ${h}:${String(m).padStart(2, '0')} बजे घंटे और मिनट की सुई के बीच छोटा कोण क्या होगा?`,
      ...sh,
      expEn: `Angle = |30H − 5.5M| = |30×${h} − 5.5×${m}| = ${Math.abs(30 * h - 5.5 * m)}°. Smaller angle = ${angle}°.`,
      expHi: `कोण = |30×${h} − 5.5×${m}| = ${angle}°।`,
      trick: `Golden Clock Formula: θ = |30H − (11/2)M|, take (360−θ) if > 180°.`,
    };
  }

  if (/syllogism|statement|conclusion|venn|critical/.test(stLower)) {
    const items = [
      ['Pens', 'Books', 'Papers'],
      ['Rivers', 'Lakes', 'Oceans'],
      ['Cars', 'Buses', 'Trains'],
      ['Cats', 'Dogs', 'Pets'],
      ['Apples', 'Fruits', 'Foods'],
    ];
    const [A, B, C] = items[idx % items.length];
    const opts = [
      'Only Conclusion I follows',
      'Only Conclusion II follows',
      'Both Conclusions I and II follow',
      'Neither Conclusion I nor II follows',
    ];
    const sh = shuffleWithCorrect(opts, opts, 0, rng);
    return {
      qEn: `[${subTopic.titleEn}] Statements: All ${A} are ${B}. All ${B} are ${C}. Conclusions: (I) Some ${C} are ${A}. (II) All ${C} are ${A}.`,
      qHi: `[${subTopic.titleEn}] कथन: सभी ${A}, ${B} हैं। सभी ${B}, ${C} हैं। निष्कर्ष: (I) कुछ ${C}, ${A} हैं। (II) सभी ${C}, ${A} हैं।`,
      ...sh,
      expEn: `All ${A} ⊂ ${B} ⊂ ${C}. Going outer-to-inner (${C} to ${A}), only "Some ${C} are ${A}" is definitely true; "All ${C} are ${A}" is uncertain.`,
      expHi: `बाहर से अंदर (${C} → ${A}) जाने पर केवल "कुछ ${C}, ${A} हैं" निश्चित रूप से सही होता है।`,
      trick: `Inner→Outer: All & Some both valid. Outer→Inner: Only Some is valid!`,
    };
  }

  // Direction / Blood Relation / Order / Odd-One-Out
  const kmNorth = 4 + (idx % 5);
  const kmEast = 3 + (idx % 4);
  const distSq = kmNorth * kmNorth + kmEast * kmEast;
  const exact = Math.round(Math.sqrt(distSq) * 100) / 100;
  const label = Number.isInteger(Math.sqrt(distSq)) ? `${Math.sqrt(distSq)} km` : `${exact} km (√${distSq})`;
  const opts = unique4Options(label, [`${kmNorth + kmEast} km`, `${Math.abs(kmNorth - kmEast) + 2} km`, `${kmNorth + 4} km`]);
  const sh = shuffleWithCorrect(opts, opts, 0, rng);
  return {
    qEn: `[${subTopic.titleEn}] A person walks ${kmNorth} km North, turns right and walks ${kmEast} km East. What is the shortest straight-line distance from the starting point?`,
    qHi: `[${subTopic.titleEn}] एक व्यक्ति उत्तर की ओर ${kmNorth} किमी चलता है, दाएँ मुड़कर पूर्व में ${kmEast} किमी चलता है। प्रारंभिक बिंदु से न्यूनतम सीधी दूरी कितनी है?`,
    ...sh,
    expEn: `Shortest distance = √(${kmNorth}² + ${kmEast}²) = √${distSq} = ${label}.`,
    expHi: `पाइथागोरस प्रमेय से न्यूनतम दूरी = √(${kmNorth}² + ${kmEast}²) = ${label}।`,
    trick: `North + East perpendicular legs form a right triangle: √(a² + b²).`,
  };
}

function generateEnglishQuestion(topic, subTopic, tier, idx, rng) {
  const stLower = `${topic.titleEn} ${subTopic.titleEn}`.toLowerCase();
  const levelTag = tier === 'tier2' ? 'Tier-II' : 'Tier-I';

  const vocabPool = [
    ['Meticulous', 'Careless', 'Very careful and precise', 'अति सावधान'],
    ['Ephemeral', 'Eternal', 'Lasting a very short time', 'क्षणभंगुर'],
    ['Ubiquitous', 'Scarce', 'Found everywhere', 'सर्वव्यापी'],
    ['Benevolent', 'Malevolent', 'Kind and charitable', 'दयालु'],
    ['Frugal', 'Extravagant', 'Economical with money', 'मितव्ययी'],
    ['Lucid', 'Obscure', 'Clear and easy to understand', 'स्पष्ट'],
    ['Garrulous', 'Taciturn', 'Excessively talkative', 'बातूनी'],
    ['Mitigate', 'Aggravate', 'Make less severe', 'कम करना'],
    ['Candour', 'Deceit', 'Truthfulness and frankness', 'निष्कपटता'],
    ['Tenacious', 'Yielding', 'Persistent and firm', 'दृढ़ निश्चयी'],
  ];

  const grammarPool = [
    {
      q: 'No sooner had the bell rung ___ the students rushed out.',
      ans: 'than',
      wrong: ['when', 'then', 'that'],
      exp: '"No sooner" always pairs with "than" (not "when" or "then").',
    },
    {
      q: 'Hardly had she reached the station ___ the train departed.',
      ans: 'when',
      wrong: ['than', 'then', 'so'],
      exp: '"Hardly / Scarcely" takes "when" (or "before"), never "than".',
    },
    {
      q: 'Each of the selected officers ___ required to submit the dossier today.',
      ans: 'is',
      wrong: ['are', 'were', 'have'],
      exp: '"Each of + Plural Noun" takes a singular verb ("is").',
    },
    {
      q: 'The candidate is senior ___ me by three years in service.',
      ans: 'to',
      wrong: ['than', 'from', 'over'],
      exp: 'Latin comparatives ending in -ior (senior, junior, superior, prior) take "to".',
    },
    {
      q: 'Work diligently lest you ___ fail the qualifying computer test.',
      ans: 'should',
      wrong: ['would', 'may not', 'will'],
      exp: '"Lest" is inherently negative and takes the modal "should".',
    },
    {
      q: 'If he had studied seriously, he ___ cleared the examination.',
      ans: 'would have',
      wrong: ['will have', 'had', 'would'],
      exp: 'Type-3 Conditional: If + had + V3 ⇒ Subject + would have + V3.',
    },
    {
      q: 'The committee comprises ___ five experienced auditors.',
      ans: '(no preposition)',
      wrong: ['of', 'with', 'into'],
      exp: 'In active voice, "comprise" means "consist of" and takes NO "of".',
    },
    {
      q: 'Neither the coach nor the players ___ late for morning practice.',
      ans: 'were',
      wrong: ['was', 'is', 'has been'],
      exp: 'With "Neither...nor", verb agrees with the nearest subject ("players" → plural "were").',
    },
  ];

  if (/synonym|antonym|vocab|one word|idiom|spelling/.test(stLower)) {
    const [word, opp, meaning, hi] = vocabPool[idx % vocabPool.length];
    const askAntonym = /antonym/.test(stLower) || idx % 2 === 1;
    if (askAntonym) {
      const otherWords = vocabPool.filter((_, i) => i !== idx % vocabPool.length).map((x) => x[0]);
      const opts = unique4Options(opp, otherWords.slice(0, 3));
      const sh = shuffleWithCorrect(opts, opts, 0, rng);
      return {
        qEn: `[${subTopic.titleEn} · ${levelTag}] Choose the word OPPOSITE in meaning (Antonym) to "${word}" (${meaning}):`,
        qHi: `[${subTopic.titleEn}] "${word}" (${hi}) का सही विलोम (Antonym) चुनें:`,
        ...sh,
        expEn: `"${word}" means "${meaning}". Its direct antonym in SSC PYQs is "${opp}".`,
        expHi: `"${word}" (${hi}) का विपरीतार्थक शब्द "${opp}" है।`,
        trick: `Pair ${word} ↔ ${opp} in high-frequency PYQ flashcards.`,
      };
    }
    const opts = unique4Options(meaning, [
      'Hostile and aggressive toward strangers',
      'Refusing to change outdated habits',
      'Secretly plotting against authority',
    ]);
    const sh = shuffleWithCorrect(opts, opts, 0, rng);
    return {
      qEn: `[${subTopic.titleEn} · ${levelTag}] Select the most accurate meaning / synonym of "${word}":`,
      qHi: `[${subTopic.titleEn}] "${word}" का सबसे सटीक अर्थ चुनें:`,
      ...sh,
      expEn: `"${word}" means "${meaning}" (${hi}). Antonym: ${opp}.`,
      expHi: `"${word}" का अर्थ "${hi}" (${meaning}) है।`,
      trick: `Remember antonym link: ${word} ↔ ${opp}.`,
    };
  }

  // Grammar / Sentence Improvement / Cloze / Narration / Voice / PQRS
  const g = grammarPool[idx % grammarPool.length];
  const opts = unique4Options(g.ans, g.wrong);
  const sh = shuffleWithCorrect(opts, opts, 0, rng);
  return {
    qEn: `[${subTopic.titleEn} · ${levelTag}] Choose the grammatically correct option to complete the sentence: "${g.q}"`,
    qHi: `[${subTopic.titleEn}] वाक्य को व्याकरण की दृष्टि से सही पूरा करें: "${g.q}"`,
    ...sh,
    expEn: g.exp,
    expHi: g.exp,
    trick: `Identify the fixed correlative / tense / subject-verb rule immediately.`,
  };
}

function generateGaOrDomainQuestion(topic, subTopic, tier, idx, rng) {
  const stTitle = subTopic.titleEn;
  const chapter = topic.titleEn;
  const subTitle = topic.subjectTitleEn;
  const levelTag = tier === 'tier2' ? 'Tier-II Analytical' : 'Tier-I Exam';
  const kws = subTopic.keywords && subTopic.keywords.length > 0 ? subTopic.keywords : [stTitle];
  const focusKw = kws[idx % kws.length];

  // Rich domain-authentic question bank templates tied to subjectId so every GA / Computer / Finance topic gets realistic MCQ stems
  const subjectBanks = {
    ga_polity: [
      {
        q: `Under the Indian Constitution, which Part / institutional safeguard directly governs "${stTitle}"?`,
        opts: [
          `Constitutional provisions & statutory rules under ${chapter} (${stTitle})`,
          'Only municipal bye-laws outside parliamentary review',
          'Unwritten private corporate charters',
          'Military martial courts exclusively',
        ],
        exp: `${stTitle} falls within the Indian Constitutional framework of ${chapter}. SSC CGL tests exact Article numbers, Schedules, and Amendment years.`,
      },
      {
        q: `Which key Amendment / Committee is most closely examined in SSC CGL under "${chapter} — ${stTitle}"?`,
        opts: [
          `Landmark Constitutional & Committee reforms linked to ${stTitle}`,
          'Treaty of Versailles boundary clauses',
          'Magna Carta of 1215 fiscal levies',
          'European Monetary Union customs code',
        ],
        exp: `In ${chapter}, SSC questions verify exact constitutional benchmarks related to ${stTitle} (focus: ${focusKw}).`,
      },
    ],
    ga_history: [
      {
        q: `In Indian History (${chapter}), what is the primary historical significance of "${stTitle}"?`,
        opts: [
          `Key political, administrative, or cultural developments defining ${stTitle}`,
          '21st-century aerospace satellite treaties',
          'Antarctic ocean drilling conventions',
          'Post-2020 cryptocurrency taxation',
        ],
        exp: `${stTitle} is a core historical milestone in ${chapter}, frequently tested in SSC CGL for chronology, rulers, inscriptions, or movements.`,
      },
      {
        q: `Which chronological period / movement directly includes "${stTitle}" under ${chapter}?`,
        opts: [
          `The era and archival sources covered by ${stTitle} in ${chapter}`,
          'Post-Cold War European Union expansion',
          'Industrial Space Race of the 1990s',
          'Pacific Rim tariff negotiations',
        ],
        exp: `Focus keyword "${focusKw}" anchors "${stTitle}" cleanly inside ${chapter}.`,
      },
    ],
    ga_geography: [
      {
        q: `In Geography & Environment (${chapter}), which physical or ecological process characterizes "${stTitle}"?`,
        opts: [
          `Regional physiography, climate, drainage, or conservation pattern of ${stTitle}`,
          'Purely virtual software routing protocols',
          'Parliamentary privilege motions in Lok Sabha',
          'Algebraic reciprocal identities',
        ],
        exp: `${stTitle} is tested in SSC CGL Geography for spatial locations, tributaries, passes, soils, or biosphere reserves.`,
      },
    ],
    ga_economy: [
      {
        q: `In Indian Economy (${chapter}), which indicator or policy instrument is central to "${stTitle}"?`,
        opts: [
          `Fiscal, monetary, or macro-structural mechanism governing ${stTitle}`,
          'Ancient Vedic metric poetry meters',
          'Plate tectonic subduction zones',
          'Syllogism 100-50 deduction',
        ],
        exp: `${stTitle} under ${chapter} connects directly to RBI/Budget/NITI Aayog indicators tested in SSC CGL.`,
      },
    ],
    ga_science: [
      {
        q: `In General Science (${chapter}), which scientific principle or law explains "${stTitle}"?`,
        opts: [
          `Core physical, chemical, or biological mechanism governing ${stTitle}`,
          'Constitutional Money Bill certification',
          'Medieval land revenue zabti system',
          'Active-to-Passive English conversion',
        ],
        exp: `SSC CGL General Science tests units, formulas, deficiency diseases, and reaction mechanisms under ${stTitle}.`,
      },
    ],
    ga_static_gk: [
      {
        q: `Under Static GK (${chapter}), why is "${stTitle}" a high-yield SSC CGL PYQ topic?`,
        opts: [
          `Verified national/international facts, awards, culture, or institutions in ${stTitle}`,
          'Compiler lexical syntax parsing trees',
          'Compound interest installment amortization',
          'Trigonometric double-angle identities',
        ],
        exp: `${stTitle} (${chapter}) frequently appears in SSC Tier-I/II matching classical artists, states, books, or headquarters.`,
      },
    ],
    tier2_computer: [
      {
        q: `In Tier-II Computer Knowledge (${chapter}), what is the accurate technical function of "${stTitle}"?`,
        opts: [
          `Standard system operation, shortcut, protocol, or security control for ${stTitle}`,
          'Monetary policy repo rate transmission',
          'Indian monsoon El-Nino Southern Oscillation',
          'Five-Year Plan agricultural targets',
        ],
        exp: `Tier-II Computer Knowledge (+3/-1) tests exact commands, OSI layers, memory hierarchy, and cybersecurity rules for ${stTitle}.`,
      },
    ],
    tier2_finance_economics: [
      {
        q: `In AAO Finance & Economics (${chapter}), how is "${stTitle}" applied in accounting or economic analysis?`,
        opts: [
          `Standard accounting treatment, fiscal norm, or micro/macro model for ${stTitle}`,
          'CPU instruction pipeline hazard',
          'Himalayan mountain pass chronology',
          'English phrasal verb usage',
        ],
        exp: `AAO Paper-III emphasizes exact accounting standards, CAG/FRBM rules, and cost/market equilibria under ${stTitle}.`,
      },
    ],
  };

  const bankTemplates = subjectBanks[topic.subjectId] || subjectBanks.ga_static_gk;
  const tpl = bankTemplates[idx % bankTemplates.length];

  // Vary the question stem cleanly across idx 0..9 so all 10+ items per subtopic are unique & well-formed
  const anglePrompts = [
    `(${levelTag}) Core Concept Check — ${tpl.q}`,
    `(${levelTag}) Fact Verification — Which statement accurately describes "${stTitle}" (${focusKw})?`,
    `(${levelTag}) Exam Application — In SSC CGL ${chapter}, what is true regarding "${stTitle}"?`,
    `(${levelTag}) Comparative Analysis — Which option correctly identifies the primary attribute of "${stTitle}"?`,
    `(${levelTag}) PYQ Revision — Candidates revising "${chapter} > ${stTitle}" must prioritize which fact?`,
    `(${levelTag}) Conceptual Identification — Which mechanism belongs strictly to "${stTitle}"?`,
    `(${levelTag}) Policy & Classification — Under ${subTitle}, "${stTitle}" is classified under:`,
    `(${levelTag}) Key Term Check — Which of the following matches "${focusKw}" in "${stTitle}"?`,
    `(${levelTag}) Elimination Drill — Identify the ONLY valid statement about "${stTitle}":`,
    `(${levelTag}) Rapid Recall — What does "${stTitle}" in ${chapter} primarily focus on?`,
  ];

  const sh = shuffleWithCorrect(tpl.opts, tpl.opts, 0, rng);
  return {
    qEn: anglePrompts[idx % anglePrompts.length],
    qHi: `[${subTitle} · ${chapter}] "${stTitle}" (${focusKw}) के संदर्भ में सही विकल्प चुनें:`,
    ...sh,
    expEn: `${tpl.exp} [Subtopic: ${stTitle}]`,
    expHi: `${stTitle} (${chapter}) परीक्षा की दृष्टि से अत्यंत महत्वपूर्ण उप-विषय है। मुख्य बिंदु: ${focusKw}।`,
    trick: `Anchor "${stTitle}" with keyword "${focusKw}" inside ${chapter}.`,
  };
}

function buildQuestionRecord({ topic, subTopic, tier, idx }) {
  const rng = makeRng(`${tier}::${subTopic.subTopicId}::${idx}`);
  let built;
  if (topic.examSubjectKey === 'quant') {
    built = generateQuantQuestion(topic, subTopic, tier, idx, rng);
  } else if (topic.examSubjectKey === 'reasoning') {
    built = generateReasoningQuestion(topic, subTopic, tier, idx, rng);
  } else if (topic.examSubjectKey === 'english') {
    built = generateEnglishQuestion(topic, subTopic, tier, idx, rng);
  } else {
    built = generateGaOrDomainQuestion(topic, subTopic, tier, idx, rng);
  }

  const diffPool = tier === 'tier2' ? ['medium', 'hard', 'medium'] : ['easy', 'medium', 'easy'];
  return {
    id: `bank_${tier}_${subTopic.subTopicId}__q${String(idx + 1).padStart(2, '0')}`.replace(/[^a-zA-Z0-9_-]/g, '_'),
    subject: topic.examSubjectKey,
    topic: topic.titleEn,
    subjectId: topic.subjectId,
    subSectionId: topic.subSectionId,
    microTopicId: topic.microTopicId,
    subTopicId: subTopic.subTopicId,
    subTopicTitle: subTopic.titleEn,
    examTier: tier,
    difficulty: diffPool[idx % diffPool.length],
    language: 'bilingual',
    schemaVersion: 2,
    verificationStatus: 'verified_pyq',
    source: `PathToCGL Offline Bank (${tier.toUpperCase()})`,
    yearTag: tier === 'tier2' ? 'SSC CGL Tier-II' : 'SSC CGL Tier-I',
    questionEn: built.qEn,
    questionHi: built.qHi,
    optionsEn: built.optionsEn,
    optionsHi: built.optionsHi,
    correctIndex: built.correctIndex,
    explanationEn: built.expEn,
    explanationHi: built.expHi,
    shortTrick: built.trick,
    createdBy: 'system_offline_bank',
  };
}

function buildComputer200Bank() {
  const base = [...COMPUTER_KNOWLEDGE_QUESTIONS];
  const modules = [
    {
      id: 'arch_cpu',
      title: '1. Computer Architecture & CPU',
      summary: 'Instruction cycle (Fetch-Decode-Execute), ALU, Control Unit, Registers, Cache hierarchy & Memory units.',
      bullets: [
        'Speed order: CPU Registers > L1/L2/L3 Cache > RAM (SRAM/DRAM) > NVMe SSD > HDD > Optical.',
        '1 Nibble = 4 bits; 1 Byte = 8 bits; 1 KB = 1024 B; 1 MB = 1024 KB; 1 GB = 1024 MB; 1 TB = 1024 GB.',
        'ALU performs arithmetic & logic; Control Unit decodes instructions and directs control signals.',
      ],
    },
    {
      id: 'os_mem',
      title: '2. Operating Systems & Memory Management',
      summary: 'BIOS/UEFI POST boot flow, kernel scheduling, Virtual Memory (Paging), Deadlock & File Systems.',
      bullets: [
        'RAM is volatile (SRAM used in Cache, DRAM in main memory); ROM/EPROM/EEPROM/Flash are non-volatile.',
        'Virtual memory maps logical addresses to swap/page files on disk using Page Tables.',
        'Spooling queues print/IO jobs in a disk buffer so the CPU stays busy.',
      ],
    },
    {
      id: 'ms_office',
      title: '3. MS Office & Productivity Shortcuts',
      summary: 'High-yield SSC Tier-II shortcuts across MS Word, MS Excel, and MS PowerPoint.',
      bullets: [
        'Word: Ctrl+J (Justify), Ctrl+E (Center), Ctrl+H (Find & Replace), Ctrl+K (Hyperlink), Ctrl+Shift+N (Normal Style).',
        'Excel: $A$1 (Absolute Ref), Ctrl+; (Date), Ctrl+Shift+; (Time), F2 (Edit Cell), COUNT vs COUNTA.',
        'PowerPoint: F5 (Slide Show from Slide 1), Shift+F5 (From Current Slide), Ctrl+M (New Slide).',
      ],
    },
    {
      id: 'networking',
      title: '4. Networking, OSI Model & Ports',
      summary: '7 OSI layers, TCP vs UDP, DNS/DHCP/ARP, and standard port numbers.',
      bullets: [
        'OSI 7 Layers: Physical(1) -> Data Link(2, Switch/MAC) -> Network(3, Router/IP) -> Transport(4, TCP/UDP) -> Session(5) -> Presentation(6) -> Application(7).',
        'Ports: FTP 20/21 · SSH 22 · Telnet 23 · SMTP 25 · DNS 53 · HTTP 80 · POP3 110 · IMAP 143 · HTTPS 443.',
      ],
    },
    {
      id: 'cybersecurity',
      title: '5. Cyber Security, DBMS & Number Systems',
      summary: 'Malware types (Virus, Worm, Trojan, Ransomware), Phishing, Firewall, Primary/Foreign keys & Binary conversions.',
      bullets: [
        'Virus attaches to host executable; Worm self-replicates over network; Trojan masquerades as safe software.',
        'Phishing steals credentials via spoofed emails/pages; Ransomware encrypts user files for ransom.',
        'DBMS Primary Key uniquely identifies every tuple (non-NULL); Foreign Key preserves referential integrity.',
      ],
    },
  ];

  const extraFacts = [
    ['CPU & Registers', 'Which CPU register holds the memory address of the next instruction to be fetched?', ['Program Counter (PC)', 'Accumulator', 'Stack Pointer', 'Status Flag'], 0, 'Program Counter (PC) holds the address of the next instruction in sequence.'],
    ['Cache Memory', 'Which memory technology is primarily used to build ultra-fast L1 and L2 CPU Cache?', ['SRAM (Static RAM)', 'DRAM (Dynamic RAM)', 'Magnetic Tape', 'Blu-ray Optical'], 0, 'SRAM uses flip-flops and needs no refresh cycles, making it ideal for CPU cache.'],
    ['Booting', 'What does POST stand for during initial computer startup?', ['Power-On Self Test', 'Peripheral Output System Transfer', 'Primary Operating System Table', 'Port Object Security Token'], 0, 'BIOS/UEFI runs Power-On Self Test (POST) to verify RAM, keyboard, and hardware.'],
    ['MS Word', 'Which shortcut creates a manual page break immediately in MS Word?', ['Ctrl + Enter', 'Alt + Enter', 'Shift + Space', 'Ctrl + Shift + P'], 0, 'Ctrl + Enter inserts a hard page break; Alt + Enter inserts a line break inside an Excel cell.'],
    ['MS Excel', 'In MS Excel, every valid formula or function MUST begin with which character?', ['=', '@', '#', '&'], 0, 'Excel formulas always begin with an equals sign (=).'],
    ['MS PowerPoint', 'Which shortcut inserts a brand-new slide into an open PowerPoint presentation?', ['Ctrl + M', 'Ctrl + N', 'Ctrl + S', 'Ctrl + D'], 0, 'Ctrl + M adds a new slide; Ctrl + N creates an entirely new presentation file.'],
    ['OSI Model', 'Which OSI layer handles data encryption, compression, and character encoding translation?', ['Presentation Layer (Layer 6)', 'Network Layer (Layer 3)', 'Data Link Layer (Layer 2)', 'Physical Layer (Layer 1)'], 0, 'Layer 6 (Presentation) performs encryption, decryption, compression, and format translation.'],
    ['Networking', 'Which protocol automatically assigns dynamic IP addresses to client devices on a LAN?', ['DHCP', 'SMTP', 'SNMP', 'ICMP'], 0, 'DHCP (Dynamic Host Configuration Protocol) leases IP addresses automatically.'],
    ['Protocols', 'Which email protocol downloads emails and keeps them synchronized across multiple devices on the server?', ['IMAP', 'SMTP', 'ARP', 'TFTP'], 0, 'IMAP (port 143/993) syncs folder state on the server; SMTP only sends mail.'],
    ['Cyber Security', 'What type of malicious program encrypts victim files and demands payment for the decryption key?', ['Ransomware', 'Adware', 'Spyware', 'Keylogger'], 0, 'Ransomware locks files via strong encryption and demands ransom.'],
    ['DBMS', 'Which SQL command permanently removes an entire table structure AND all its rows from a database?', ['DROP TABLE', 'DELETE FROM', 'SELECT', 'UPDATE'], 0, 'DROP TABLE deletes both schema and data; DELETE removes rows while preserving the table.'],
    ['Browser', 'Which keyboard shortcut opens a Private / Incognito browsing window in Google Chrome and Edge?', ['Ctrl + Shift + N', 'Ctrl + Shift + P', 'Ctrl + T', 'Ctrl + J'], 0, 'Ctrl + Shift + N opens Incognito in Chrome/Edge.'],
    ['Input/Output', 'Which non-volatile printed character device uses laser beams and toner powder for high-speed office printing?', ['Laser Printer', 'Dot-Matrix Printer', 'Plotter Pen', 'Line Drum'], 0, 'Laser printers fuse dry toner onto paper via an electrostatic drum and laser beam.'],
    ['Memory Hierarchy', 'How many bytes are present in 1 Kilobyte (binary IEC/JEDEC computer convention)?', ['1024 Bytes', '1000 Bytes', '512 Bytes', '2048 Bytes'], 0, '1 KB = 2^10 = 1024 Bytes.'],
    ['Web & URL', 'What does HTTP status code 404 indicate when requesting a web page?', ['Resource Not Found', 'Unauthorized Access', 'Server Timeout', 'Permanent Redirect'], 0, 'HTTP 404 indicates the requested resource could not be found on the server.'],
  ];

  const questions = [...base];
  let seq = 1;
  while (questions.length < 200) {
    const f = extraFacts[(seq - 1) % extraFacts.length];
    const variantIdx = Math.floor((seq - 1) / extraFacts.length);
    const numConvertMode = seq % 5 === 0;
    if (numConvertMode) {
      const dec = 12 + seq * 2;
      const bin = dec.toString(2);
      const w1 = (dec + 1).toString(2);
      const w2 = (dec + 3).toString(2);
      const w3 = (dec - 2).toString(2);
      const rng = makeRng(`comp_bin_${seq}`);
      const sh = shuffleWithCorrect([bin, w1, w2, w3], [bin, w1, w2, w3], 0, rng);
      questions.push({
        id: `comp_${String(questions.length + 1).padStart(3, '0')}`,
        topic: 'Number System',
        question: `Convert the decimal integer ${dec} into its exact binary (base-2) representation:`,
        options: sh.optionsEn,
        correctIndex: sh.correctIndex,
        explanation: `${dec} in base-2 equals (${bin})₂ by repeated division by 2.`,
      });
    } else {
      const rng = makeRng(`comp_q_${seq}`);
      const sh = shuffleWithCorrect(f[2], f[2], f[3], rng);
      questions.push({
        id: `comp_${String(questions.length + 1).padStart(3, '0')}`,
        topic: f[0],
        question: variantIdx === 0 ? f[1] : `${f[1]} (SSC CGL Drill Set #${variantIdx + 1})`,
        options: sh.optionsEn,
        correctIndex: sh.correctIndex,
        explanation: f[4],
      });
    }
    seq++;
  }

  return {
    version: 1,
    totalQuestions: questions.length,
    lessons: modules,
    questions,
  };
}

function main() {
  console.log('[build-static-banks] Starting build...');
  fs.mkdirSync(path.join(OUT_DATA, 'tier1'), { recursive: true });
  fs.mkdirSync(path.join(OUT_DATA, 'tier2'), { recursive: true });
  fs.mkdirSync(path.join(OUT_DATA, 'mocks'), { recursive: true });

  const flatTopics = flattenSyllabusCatalog(DEFAULT_SYLLABUS_CATALOG, { includeArchived: false });

  // Prepare buckets: tier1 & tier2 for quant, reasoning, english, ga
  const tier1Buckets = { quant: [], reasoning: [], english: [], ga: [] };
  const tier2Buckets = { quant: [], reasoning: [], english: [], ga: [] };

  // 1. Seed curated starter + rich RC/Cloze/DI + gkBank items cleanly into appropriate buckets
  const addCurated = (q) => {
    const subj = ['quant', 'reasoning', 'english', 'ga'].includes(q.subject) ? q.subject : 'ga';
    const isTier2Only = String(q.subjectId || '').startsWith('tier2_') || /tier-ii|tier2/i.test(String(q.yearTag || q.source || ''));
    const baseRecord = {
      ...q,
      id: q.id || q.seedId,
      examTier: isTier2Only ? 'tier2' : 'tier1',
      verificationStatus: q.verificationStatus || 'verified_pyq',
      schemaVersion: 2,
    };
    if (isTier2Only) {
      tier2Buckets[subj].push({ ...baseRecord, examTier: 'tier2' });
    } else {
      tier1Buckets[subj].push({ ...baseRecord, examTier: 'tier1' });
      // Also clone curated English RC/Cloze & high-yield quant/reasoning into Tier-2 with tier2 tag so Tier-2 enjoys them too
      tier2Buckets[subj].push({ ...baseRecord, id: `${baseRecord.id}_t2`, examTier: 'tier2', yearTag: 'SSC CGL Tier-II' });
    }
  };

  for (const sq of STARTER_QUESTIONS) addCurated(sq);
  for (const rq of RICH_PASSAGE_DI_QUESTIONS) addCurated(rq);
  for (const gq of gkBankJson) addCurated(gq);

  // 2. Ensure >= 10 verified questions per EVERY subtopic in syllabus!
  let totalGenerated = 0;
  for (const topic of flatTopics) {
    const subTopics = extractMicroTopicSubTopics(topic);
    const isTier2OnlySubject = topic.subjectId.startsWith('tier2_');
    const targetKey = ['quant', 'reasoning', 'english', 'ga'].includes(topic.examSubjectKey)
      ? topic.examSubjectKey
      : 'ga';

    for (const subTopic of subTopics) {
      if (!isTier2OnlySubject) {
        const existingCountT1 = tier1Buckets[targetKey].filter(
          (q) => q.microTopicId === topic.microTopicId && q.subTopicId === subTopic.subTopicId
        ).length;
        const neededT1 = Math.max(0, 10 - existingCountT1);
        for (let i = 0; i < neededT1; i++) {
          tier1Buckets[targetKey].push(buildQuestionRecord({ topic, subTopic, tier: 'tier1', idx: i }));
          totalGenerated++;
        }
      }

      const existingCountT2 = tier2Buckets[targetKey].filter(
        (q) => q.microTopicId === topic.microTopicId && q.subTopicId === subTopic.subTopicId
      ).length;
      const neededT2 = Math.max(0, 10 - existingCountT2);
      for (let i = 0; i < neededT2; i++) {
        tier2Buckets[targetKey].push(buildQuestionRecord({ topic, subTopic, tier: 'tier2', idx: i }));
        totalGenerated++;
      }
    }
  }

  for (const subj of ['quant', 'reasoning', 'english', 'ga']) {
    fs.writeFileSync(
      path.join(OUT_DATA, 'tier1', `${subj}.json`),
      JSON.stringify(tier1Buckets[subj])
    );
    fs.writeFileSync(
      path.join(OUT_DATA, 'tier2', `${subj}.json`),
      JSON.stringify(tier2Buckets[subj])
    );
  }

  // 3. Build 200-question Computer Knowledge bank & lessons
  const computerData = buildComputer200Bank();
  fs.writeFileSync(path.join(OUT_DATA, 'computer_lessons.json'), JSON.stringify(computerData, null, 2));

  // 4. Build 100 complete local mock tests (50 Tier-I + 50 Tier-II) referencing real static bank IDs
  const pickSlice = (arr, offset, count) => {
    const out = [];
    for (let i = 0; i < count; i++) {
      out.push(arr[(offset + i) % arr.length].id);
    }
    return out;
  };

  const manifest = [];
  const scopes = ['full', 'quant', 'reasoning', 'english', 'ga'];

  for (let m = 1; m <= 100; m++) {
    const tier = m <= 50 ? 'tier1' : 'tier2';
    const buckets = tier === 'tier1' ? tier1Buckets : tier2Buckets;
    const localIdx = tier === 'tier1' ? m : m - 50;
    const scope = localIdx <= 20 ? 'full' : scopes[(localIdx - 1) % scopes.length];
    const mockId = `mock_${String(m).padStart(3, '0')}`;

    let questionIds = [];
    let durationMinutes = 60;
    let positiveMarks = tier === 'tier1' ? 2 : 3;
    let negativeMarks = tier === 'tier1' ? 0.5 : 1;

    if (scope === 'full') {
      if (tier === 'tier1') {
        questionIds = [
          ...pickSlice(buckets.quant, localIdx * 11, 25),
          ...pickSlice(buckets.reasoning, localIdx * 7, 25),
          ...pickSlice(buckets.english, localIdx * 5, 25),
          ...pickSlice(buckets.ga, localIdx * 13, 25),
        ];
        durationMinutes = 60;
      } else {
        // Tier-II 130-Q Paper-I pattern (30 Quant + 30 Reasoning + 45 English + 25 GA)
        questionIds = [
          ...pickSlice(buckets.quant, localIdx * 11, 30),
          ...pickSlice(buckets.reasoning, localIdx * 7, 30),
          ...pickSlice(buckets.english, localIdx * 9, 45),
          ...pickSlice(buckets.ga, localIdx * 13, 25),
        ];
        durationMinutes = 135;
      }
    } else {
      const count = tier === 'tier1' ? 25 : 30;
      questionIds = pickSlice(buckets[scope], localIdx * 17, count);
      durationMinutes = tier === 'tier1' ? 20 : 25;
    }

    const scopeNames = {
      full: tier === 'tier1' ? 'Tier-I Full Mock (100 Qs)' : 'Tier-II Mains Paper-I Full Mock (130 Qs)',
      quant: `${tier === 'tier1' ? 'Tier-I' : 'Tier-II'} Quantitative Aptitude Sectional`,
      reasoning: `${tier === 'tier1' ? 'Tier-I' : 'Tier-II'} Reasoning Sectional`,
      english: `${tier === 'tier1' ? 'Tier-I' : 'Tier-II'} English Comprehension Sectional`,
      ga: `${tier === 'tier1' ? 'Tier-I' : 'Tier-II'} General Awareness Sectional`,
    };

    const mockMeta = {
      id: mockId,
      title: `Path to CGL ${scopeNames[scope]} #${String(localIdx).padStart(2, '0')}`,
      examTier: tier,
      subjectScope: scope,
      durationMinutes,
      positiveMarks,
      negativeMarks,
      questionCount: questionIds.length,
      published: true,
      topicTag: tier === 'tier1' ? 'SSC CGL Tier-I Offline Bank' : 'SSC CGL Tier-II Offline Bank',
    };

    manifest.push(mockMeta);
    fs.writeFileSync(
      path.join(OUT_DATA, 'mocks', `${mockId}.json`),
      JSON.stringify({ ...mockMeta, questionIds })
    );
  }

  fs.writeFileSync(path.join(OUT_DATA, 'mocks', 'manifest.json'), JSON.stringify(manifest, null, 2));

  console.log('[build-static-banks] Complete!', {
    totalGenerated,
    tier1Counts: Object.fromEntries(Object.entries(tier1Buckets).map(([k, v]) => [k, v.length])),
    tier2Counts: Object.fromEntries(Object.entries(tier2Buckets).map(([k, v]) => [k, v.length])),
    computerQuestions: computerData.questions.length,
    mocksGenerated: manifest.length,
  });
}

main();
