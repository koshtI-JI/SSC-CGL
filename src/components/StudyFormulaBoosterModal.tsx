import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Loader2,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { aiFormulaLookup } from '../lib/aiClient';
import type { SubjectKey } from '../types/exam';
import { loadStarredIds, toggleStarredId } from '../utils/giftAndFocusConfig';
import { normalizeAiFormulaCards, type FormulaCardItem } from '../utils/studyCoach';

interface StudyFormulaBoosterModalProps {
  uid?: string;
  onClose: () => void;
}

interface BilingualFormulaEntry extends FormulaCardItem {
  titleHi: string;
  contentHi: string;
  examTipHi: string;
  whyItWorks?: string;
  whyItWorksHi?: string;
  stepByStep?: string[];
  stepByStepHi?: string[];
  workedExample?: string;
  workedExampleHi?: string;
}

const SAVED_AI_FORMULAS_KEY = 'getcgl_saved_ai_formulas_v1';

export const BOOSTER_ENTRIES: BilingualFormulaEntry[] = [
  // Quant
  {
    id: 'builtin_quant_algebra_1',
    subject: 'quant',
    topic: 'Algebra',
    title: 'Reciprocal Identities (x + 1/x)',
    titleHi: 'व्युत्क्रम सूत्र (x + 1/x पहचान)',
    content:
      'If x + 1/x = k: then x² + 1/x² = k² − 2, x³ + 1/x³ = k³ − 3k, and x⁵ + 1/x⁵ = (x² + 1/x²)(x³ + 1/x³) − (x + 1/x). If x + 1/x = √3, then x⁶ = −1.',
    contentHi:
      'यदि x + 1/x = k हो: तो x² + 1/x² = k² − 2, x³ + 1/x³ = k³ − 3k, और x⁵ + 1/x⁵ = (x² + 1/x²)(x³ + 1/x³) − (x + 1/x). यदि x + 1/x = √3 हो, तो x⁶ = −1.',
    whyItWorks:
      'Because (x + 1/x)² = x² + 1/x² + 2·x·(1/x). Here x and 1/x cancel out to leave just +2, which goes to the other side as −2!',
    whyItWorksHi:
      'क्योंकि (x + 1/x)² खोलने पर बीच का 2·x·(1/x) कटकर सिर्फ +2 बचता है — वही दाईं तरफ जाकर k² − 2 बन जाता है।',
    stepByStep: [
      'Step 1: Identify given k in x + 1/x = k (or if x − 1/x = k, then x² + 1/x² = k² + 2).',
      'Step 2: Square rule: k² − 2 gives power 2. Repeat once more for power 4.',
      'Step 3: Cube rule: k³ − 3k gives power 3.',
      'Step 4: Multiply power 2 and power 3, then subtract k once to remove the extra (x + 1/x) cross-term for power 5.',
    ],
    stepByStepHi: [
      'स्टेप 1: पहले देखें कि x + 1/x = k दिया है या x − 1/x = k (माइनस होने पर वर्ग में k² + 2 होता है)।',
      'स्टेप 2: x² + 1/x² के लिए k² − 2 लगाएं।',
      'स्टेप 3: x³ + 1/x³ के लिए k³ − 3k लगाएं।',
      'स्टेप 4: घात 5 के लिए (घात 2) × (घात 3) − k करें।',
    ],
    workedExample:
      'Q: If x + 1/x = 4, find x³ + 1/x³ and x⁵ + 1/x⁵.\nSol: x² + 1/x² = 4² − 2 = 14. x³ + 1/x³ = 4³ − 3(4) = 64 − 12 = 52. So x⁵ + 1/x⁵ = 14 × 52 − 4 = 728 − 4 = 724.',
    workedExampleHi:
      'प्रश्न: यदि x + 1/x = 4 हो, तो x³ + 1/x³ व x⁵ + 1/x⁵ निकालें।\nहल: x² + 1/x² = 16 − 2 = 14। x³ + 1/x³ = 64 − 12 = 52। अतः x⁵ + 1/x⁵ = (14 × 52) − 4 = 724।',
    examTip: 'When x + 1/x = 2, put x = 1 directly; when x + 1/x = −2, put x = −1.',
    examTipHi: 'जब x + 1/x = 2 हो तो सीधे x = 1 रखें; जब x + 1/x = −2 हो तो x = −1 रखें।',
  },
  {
    id: 'builtin_quant_trig_1',
    subject: 'quant',
    topic: 'Trigonometry',
    title: 'SSC Favourite Trig Identities & Max/Min',
    titleHi: 'त्रिकोणमिति (Trigonometry) के प्रमुख सूत्र और Max/Min',
    content:
      'sec²θ − tan²θ = 1 ⇒ (secθ − tanθ) = 1/(secθ + tanθ). For a·sinθ + b·cosθ: Max = +√(a² + b²), Min = −√(a² + b²).',
    contentHi:
      'sec²θ − tan²θ = 1 ⇒ (secθ − tanθ) = 1/(secθ + tanθ). a·sinθ + b·cosθ के लिए: अधिकतम मान = +√(a² + b²), न्यूनतम मान = −√(a² + b²).',
    whyItWorks:
      'From a² − b² = (a − b)(a + b), sec²θ − tan²θ = 1 splits into (secθ − tanθ)(secθ + tanθ) = 1, so one bracket is always the exact reciprocal of the other!',
    whyItWorksHi:
      'a² − b² = (a − b)(a + b) लगाने पर (secθ − tanθ)(secθ + tanθ) = 1 मिलता है — मतलब दोनों कोष्ठक एक-दूसरे के ठीक उलटे (reciprocal) होते हैं।',
    stepByStep: [
      'Step 1: If secθ + tanθ = p, write secθ − tanθ = 1/p immediately.',
      'Step 2: Add both equations: 2·secθ = p + 1/p ⇒ secθ = (p² + 1) / (2p).',
      'Step 3: For Max/Min of a·sinθ + b·cosθ, compute hypotenuse √(a² + b²) — no calculus needed!',
    ],
    stepByStepHi: [
      'स्टेप 1: यदि secθ + tanθ = p दिया हो, तो तुरंत secθ − tanθ = 1/p लिखें।',
      'स्टेप 2: दोनों को जोड़ने पर 2·secθ = p + 1/p मिल जाता है जिससे cosθ/sinθ तुरंत निकल आते हैं।',
      'स्टेप 3: a·sinθ + b·cosθ के अधिकतम/न्यूनतम मान के लिए सीधे √(a² + b²) लगाएं।',
    ],
    workedExample:
      'Q: If secθ + tanθ = 3, find sinθ.\nSol: secθ − tanθ = 1/3. Adding: 2·secθ = 3 + 1/3 = 10/3 ⇒ secθ = 5/3 (H=5, B=3 ⇒ P=4). Therefore sinθ = P/H = 4/5.',
    workedExampleHi:
      'प्रश्न: यदि secθ + tanθ = 3 हो तो sinθ बताएं।\nहल: secθ − tanθ = 1/3। जोड़ने पर 2·secθ = 10/3 ⇒ secθ = 5/3 (कर्ण=5, आधार=3 ⇒ लम्ब=4)। अतः sinθ = 4/5।',
    examTip: 'Value-putting (θ = 0°, 45°, 90°) solves 60% of Tier-I trig MCQs in <15 seconds (avoid 0/0 denominator).',
    examTipHi: 'θ = 0°, 45°, 90° मान रखकर (Value-putting) Tier-I के 60% सवाल 15 सेकंड से कम में हल होते हैं (0/0 से बचें)।',
  },
  {
    id: 'builtin_quant_geom_1',
    subject: 'quant',
    topic: 'Geometry',
    title: 'Circle & Triangle Quick Theorems',
    titleHi: 'वृत्त (Circle) और त्रिभुज के त्वरित प्रमेय',
    content:
      'Alternate Segment Theorem: Angle between tangent and chord = angle in alternate segment. Chord intersection: PA × PB = PC × PD = PT². Incenter angle ∠BIC = 90° + ∠A/2; Excenter = 90° − ∠A/2.',
    contentHi:
      'Alternate Segment Theorem: स्पर्शरेखा और जीवा का कोण = एकांतर वृत्तखंड का कोण। जीवा प्रतिच्छेदन: PA × PB = PC × PD = PT²। अंतःकेंद्र ∠BIC = 90° + ∠A/2; बहिष्केंद्र = 90° − ∠A/2.',
    whyItWorks:
      'Incenter I is formed by internal angle bisectors of ∠B and ∠C. So in ΔBIC, ∠B/2 + ∠C/2 + ∠BIC = 180°. Since ∠B + ∠C = 180° − ∠A, half of that gives ∠BIC = 90° + ∠A/2.',
    whyItWorksHi:
      'अंतःकेंद्र I, कोण B व C के अर्धकों से बनता है। ΔBIC में ∠BIC = 180° − (∠B + ∠C)/2 = 180° − (180° − ∠A)/2 = 90° + ∠A/2 सिद्ध होता है।',
    stepByStep: [
      'Step 1: Read carefully whether the point I is Incenter (+ ∠A/2), Circumcenter (2∠A), or Orthocenter (180° − ∠A).',
      'Step 2: For secant-tangent PT² = PA × PB, always measure PA and PB starting from external point P (do NOT use chord length AB alone!).',
      'Step 3: For two circles of distance d, direct tangent uses (r₁ − r₂) while transverse (crossing) tangent uses (r₁ + r₂).',
    ],
    stepByStepHi: [
      'स्टेप 1: ध्यान से पढ़ें कि केंद्र अंतःकेंद्र (90°+A/2), परिकेंद्र (2A) या लम्बकेंद्र (180°−A) है।',
      'स्टेप 2: PT² = PA × PB में हमेशा बाहरी बिंदु P से ही दोनों दूरियां (PA और PB) नापें, अकेली जीवा AB न लें।',
      'स्टेप 3: सीधी उभयनिष्ठ स्पर्शरेखा में (r₁ − r₂) और तिर्यक में (r₁ + r₂) लगता है।',
    ],
    workedExample:
      'Q: Secant PAB cuts circle at A, B with PA = 4 cm, AB = 5 cm, and PT is tangent. Find PT.\nSol: PB = PA + AB = 4 + 5 = 9 cm (common trap is using 5!). PT² = 4 × 9 = 36 ⇒ PT = 6 cm.',
    workedExampleHi:
      'प्रश्न: छेदक रेखा PAB में PA = 4 cm, AB = 5 cm व PT स्पर्शरेखा है, PT निकालें।\nहल: PB = 4 + 5 = 9 cm (सिर्फ 5 लेना गलत है)। PT² = 4 × 9 = 36 ⇒ PT = 6 cm।',
    examTip: 'Common external tangent length = √(d² − (r₁ − r₂)²); Transverse tangent = √(d² − (r₁ + r₂)²).',
    examTipHi: 'उभयनिष्ठ बाह्य स्पर्शरेखा = √(d² − (r₁ − r₂)²); तिर्यक स्पर्शरेखा = √(d² − (r₁ + r₂)²).',
  },
  {
    id: 'builtin_quant_mens_1',
    subject: 'quant',
    topic: 'Mensuration',
    title: '3D Volume & Ratio Shortcuts',
    titleHi: '3D क्षेत्रमिति (Mensuration) आयतन व अनुपात शॉर्टकट',
    content:
      'Cylinder : Cone : Hemisphere (equal r and h = r) volume ratio = 3 : 1 : 2. Sphere volume = (4/3)πr³; Frustum volume = (1/3)πh(R² + r² + Rr).',
    contentHi:
      'बेलन : शंकु : अर्धगोला (समान r व h = r) आयतन अनुपात = 3 : 1 : 2। गोले का आयतन = (4/3)πr³; छिन्नक (Frustum) = (1/3)πh(R² + r² + Rr).',
    whyItWorks:
      'When h = r: Cylinder = πr³, Cone = (1/3)πr³, Hemisphere = (2/3)πr³. Multiplying all three by 3 gives the clean integer ratio 3 : 1 : 2!',
    whyItWorksHi:
      'जब h = r हो तो बेलन = πr³, शंकु = (1/3)πr³, अर्धगोला = (2/3)πr³ होता है। तीनों को 3 से गुणा करने पर सीधा 3 : 1 : 2 अनुपात मिलता है।',
    stepByStep: [
      'Step 1: Whenever a solid is melted and recast into small balls/cones, equate total Volume BEFORE = Volume AFTER (Surface Area changes, Volume NEVER changes!).',
      'Step 2: When radius changes by x%, Area changes by 2x + x²/100 %; Volume changes in 3 successive steps.',
      'Step 3: Before doing full π = 22/7 arithmetic, check which option is divisible by 11 (since 22 = 2 × 11).',
    ],
    stepByStepHi: [
      'स्टेप 1: किसी ठोस को पिघलाकर दूसरी आकृति बनाने पर हमेशा "पहले का आयतन = बाद का आयतन" बराबर करें।',
      'स्टेप 2: यदि त्रिज्या x% बढ़े तो क्षेत्रफल (2x + x²/100)% बदलता है।',
      'स्टेप 3: पूरी गणना से पहले विकल्पों में 11 और 7 से भाग जाने की जांच करें क्योंकि π = 22/7 में 11 छिपा होता है।',
    ],
    workedExample:
      'Q: A sphere of radius 6 cm is melted into small spheres of radius 2 cm. How many balls form?\nSol: n = R³/r³ = 6³/2³ = (6/2)³ = 3³ = 27 balls (4/3·π cancels out!).',
    workedExampleHi:
      'प्रश्न: 6 cm त्रिज्या का गोला पिघलाकर 2 cm त्रिज्या के कितने गोले बनेंगे?\nहल: n = R³/r³ = (6/2)³ = 3³ = 27 गोले (4/3·π कट जाता है!)।',
    examTip: 'Use π = 22/7 and check divisibility by 11 or 7 on options first before multiplying!',
    examTipHi: 'गुणा करने से पहले विकल्पों (options) में 11 या 7 से विभाज्यता (divisibility) जांच लें!',
  },
  {
    id: 'builtin_quant_pl_1',
    subject: 'quant',
    topic: 'Profit & Loss',
    title: 'Successive Discount & Dishonest Shopkeeper',
    titleHi: 'क्रमिक छूट (Discount) और बेईमान दुकानदार ट्रिक',
    content:
      'Equivalent discount of x% & y% = x + y − (xy/100)%. CP / MP = (100 − Discount%) / (100 + Profit%).',
    contentHi:
      'x% और y% की समतुल्य छूट = x + y − (xy/100)%। क्रय मूल्य / अंकित मूल्य (CP/MP) = (100 − छूट%) / (100 + लाभ%)।',
    whyItWorks:
      'Discount is always given on Marked Price (MP), while Profit/Loss is calculated on Cost Price (CP). Equating SP from both sides gives MP·(100−D) = CP·(100+P), hence CP/MP = (100−D)/(100+P)!',
    whyItWorksHi:
      'छूट हमेशा अंकित मूल्य (MP) पर और लाभ क्रय मूल्य (CP) पर होता है। दोनों से विक्रय मूल्य (SP) बराबर करने पर CP/MP = (100 − D)/(100 + P) सीधा निकलता है।',
    stepByStep: [
      'Step 1: For two successive discounts (say 20% + 10%), NEVER add directly to 30%; subtract (20×10)/100 = 2% ⇒ net 28%.',
      'Step 2: When Discount% and Profit% are both given in the question, immediately write the CP : MP ratio using (100 − D) : (100 + P).',
      'Step 3: For dishonest weight, Money paid by customer is for 1000g, Cost to shopkeeper is only w grams ⇒ Profit% = [(1000 − w)/w] × 100.',
    ],
    stepByStepHi: [
      'स्टेप 1: 20% व 10% की दो छूट सीधे 30% नहीं होती — xy/100 = 2% घटाकर 28% बनेगी।',
      'स्टेप 2: छूट% और लाभ% साथ दिखते ही CP : MP = (100 − छूट%) : (100 + लाभ%) लिखें।',
      'स्टेप 3: कम तौल में दुकानदार का वास्तविक खर्च w ग्राम का ही है, अतः हर (denominator) में हमेशा w रखें।',
    ],
    workedExample:
      'Q: After giving 20% discount, a trader still earns 20% profit. If CP = Rs 400, find MP.\nSol: CP / MP = (100 − 20) / (100 + 20) = 80 / 120 = 2 / 3. Since 2 parts = 400 ⇒ 1 part = 200 ⇒ MP = 3 × 200 = Rs 600.',
    workedExampleHi:
      'प्रश्न: 20% छूट के बाद भी 20% लाभ हो और CP = ₹400 हो, तो MP बताएं।\nहल: CP/MP = (100−20)/(100+20) = 80/120 = 2/3। जब 2 भाग = 400 तो 3 भाग (MP) = ₹600।',
    examTip: 'For dishonest weight (uses w instead of 1000g): Profit% = ((1000 − w) / w) × 100.',
    examTipHi: 'गलत बाट (1000g के बदले w ग्राम तोलने पर): लाभ% = ((1000 − w) / w) × 100।',
  },
  {
    id: 'builtin_quant_tsw_1',
    subject: 'quant',
    topic: 'Time, Speed & Work',
    title: 'Average Speed & Efficiency',
    titleHi: 'औसत चाल और कार्यक्षमता (Efficiency) सूत्र',
    content:
      'Equal distance at speeds a & b: Avg speed = 2ab / (a + b). Same distance ratio: Speed ∝ 1/Time. M₁D₁H₁/W₁ = M₂D₂H₂/W₂.',
    contentHi:
      'समान दूरी चाल a व b से तय करने पर: औसत चाल = 2ab / (a + b)। समान दूरी के लिए चाल ∝ 1/समय। M₁D₁H₁/W₁ = M₂D₂H₂/W₂.',
    whyItWorks:
      'Average speed is Total Distance / Total Time (NOT (a+b)/2). For two equal legs of distance D, Total Time = D/a + D/b = D(a+b)/ab, so 2D / Total Time simplifies cleanly to 2ab/(a+b)!',
    whyItWorksHi:
      'औसत चाल = कुल दूरी / कुल समय होता है (सीधा औसत (a+b)/2 गलत है)। बराबर दूरी D आने-जाने पर कुल समय D/a + D/b रखने से सूत्र 2ab/(a+b) बनता है।',
    stepByStep: [
      'Step 1: Check whether distances are equal or times are equal (if equal time, avg speed IS (a+b)/2).',
      'Step 2: In Time & Work, take LCM of days as Total Work so all daily efficiencies become clean whole numbers.',
      'Step 3: Always match units before multiplying (km/h × 5/18 = m/s; min ÷ 60 = hours).',
    ],
    stepByStepHi: [
      'स्टेप 1: पहले देखें कि दूरी समान है या समय समान (दूरी समान पर 2ab/(a+b) लगता है)।',
      'स्टेप 2: समय व कार्य में दिनों का LCM ही कुल कार्य मान लें ताकि प्रतिदिन क्षमता पूर्ण संख्या बन जाए।',
      'स्टेप 3: गुणा से पहले इकाइयां (km/h ↔ m/s) समान जरूर करें।',
    ],
    workedExample:
      'Q: A car goes from A to B at 40 km/h and returns at 60 km/h. Find average speed.\nSol: Avg Speed = (2 × 40 × 60) / (40 + 60) = 4800 / 100 = 48 km/h (Note: trap option 50 is wrong!).',
    workedExampleHi:
      'प्रश्न: कार A से B तक 40 km/h से जाकर 60 km/h से लौटती है। औसत चाल?\nहल: (2 × 40 × 60)/(40 + 60) = 4800/100 = 48 km/h (50 गलत विकल्प है!)।',
    examTip: 'Convert km/h to m/s by multiplying × (5/18); m/s to km/h by × (18/5).',
    examTipHi: 'km/h को m/s में बदलने के लिए × (5/18) करें; m/s से km/h के लिए × (18/5) करें।',
  },
  // Reasoning
  {
    id: 'builtin_reas_sylo_1',
    subject: 'reasoning',
    topic: 'Syllogism',
    title: '100-50 Rule & Either-Or Conditions',
    titleHi: 'न्याय निगमन (Syllogism) 100-50 नियम व Either-Or शर्तें',
    content:
      'All A are B ⇒ A=100, B=50. Some A are B ⇒ A=50, B=50. No A is B ⇒ A=100, B=100. Either-Or needs: (1) Same elements, (2) Both conclusions individually false, (3) One positive + one negative.',
    contentHi:
      'सभी A, B हैं ⇒ A=100, B=50। कुछ A, B हैं ⇒ A=50, B=50। कोई A, B नहीं ⇒ A=100, B=100। Either-Or शर्तें: (1) समान पद, (2) दोनों निष्कर्ष अलग-अलग गलत, (3) एक सकारात्मक + एक नकारात्मक।',
    whyItWorks:
      'Think of 100 as full Rs 100 income and 50 as Rs 50 income. You can spend Rs 50 out of 100 ("All" supports "Some"), but you can NEVER spend Rs 100 out of 50 income!',
    whyItWorksHi:
      '100 को ₹100 कमाई और 50 को ₹50 कमाई समझें। ₹100 में से ₹50 खर्च कर सकते हैं (All से Some सही), पर ₹50 में से ₹100 खर्च नहीं कर सकते।',
    stepByStep: [
      'Step 1: Positive statement gives ONLY positive definite conclusion; Negative gives ONLY negative.',
      'Step 2: For linking 2 statements, common middle word MUST have value 100 in at least one statement.',
      'Step 3: Exception check for Either-Or: "All + No" pair does NOT form Either-Or in SSC CGL; use "Some + No" or "Some + Some not".',
    ],
    stepByStepHi: [
      'स्टेप 1: सकारात्मक कथन से केवल सकारात्मक निष्कर्ष निकलता है।',
      'स्टेप 2: दो कथन जोड़ने के लिए साझा शब्द (middle term) पर कम से कम एक जगह 100 होना जरूरी है।',
      'स्टेप 3: Either-Or के लिए "Some + No" या "Some + Some Not" जोड़ी बनती है ("All + No" नहीं)।',
    ],
    workedExample:
      'Statements: All pens are books; Some books are pencils.\nCommon term "books" is 50 in both sentences ⇒ Pen and Pencil CANNOT connect! So "Some pens are pencils" is false; unless paired with "No pen is pencil" (Either-Or).',
    workedExampleHi:
      'कथन: सभी कलम किताबें हैं; कुछ किताबें पेंसिल हैं।\nयहाँ साझा शब्द "किताबें" दोनों जगह 50-50 है ⇒ कलम व पेंसिल जुड़ नहीं सकते!',
    examTip: 'Never assume "Some A are B" means "Some A are NOT B".',
    examTipHi: '"कुछ A, B हैं" का अर्थ कभी भी "कुछ A, B नहीं हैं" न मानें।',
  },
  {
    id: 'builtin_reas_dice_1',
    subject: 'reasoning',
    topic: 'Dice & Cube',
    title: 'One-Common & Two-Common Face Rules',
    titleHi: 'पासा (Dice) और घन (Cube) के विपरीत फलक नियम',
    content:
      'Two faces common ⇒ remaining third faces are opposite. One face common ⇒ rotate clockwise from common face in both views to map opposite pairs. Painted cube (n×n×n): 3-face=8, 2-face=12(n−2), 1-face=6(n−2)², 0-face=(n−2)³.',
    contentHi:
      'दो फलक समान ⇒ बचे तीसरे फलक विपरीत होते हैं। एक फलक समान ⇒ दोनों में समान फलक से घड़ी की दिशा (clockwise) घूमकर विपरीत निकालें। रंगा घन (n×n×n): 3-सतह=8, 2-सतह=12(n−2), 1-सतह=6(n−2)², 0-सतह=(n−2)³।',
    whyItWorks:
      'A cube has 8 corners (3 faces visible), 12 edges (middle pieces show 2 faces), 6 center faces (1 face visible), and the hidden inner core of (n−2)³ blocks has 0 painted faces!',
    whyItWorksHi:
      'घन में 8 कोने (3 रंगीन सतह), 12 किनारे (2 रंगीन), 6 मुख्य फलक (1 रंगीन) और अंदर छिपा भाग (0 रंगीन) होता है — इसलिए सूत्र हमेशा 8, 12, 6 से शुरू होते हैं।',
    stepByStep: [
      'Step 1: First compare any two dice views that share 1 common face — write clockwise sequence for both.',
      'Step 2: Vertical pairs between those two 3-letter lists are opposite; the missing 6th face is opposite the common face!',
      'Step 3: In a cut cube, first find n = (Big Side / Small Side), then plug n into 8, 12(n−2), 6(n−2)², (n−2)³.',
    ],
    stepByStepHi: [
      'स्टेप 1: जिन दो पासों में 1 अंक समान हो, उन्हें चुनें और उस अंक से घड़ी की दिशा में 3-3 अंक लिखें।',
      'स्टेप 2: ऊपर-नीचे आने वाले अंक विपरीत होंगे, और गायब छठा अंक समान अंक का विपरीत होगा।',
      'स्टेप 3: कटे घन के सवाल में पहले n = बड़ी भुजा / छोटी भुजा निकालें।',
    ],
    workedExample:
      'Q: View 1: [2, 5, 3] and View 2: [2, 6, 4] clockwise. Find opposite of 2 and 5.\nSol: From common 2 clockwise -> View1: 2-3-5, View2: 2-4-6. So 3↔4, 5↔6, and missing 1↔2.',
    workedExampleHi:
      'प्रश्न: चित्र 1 में घड़ी दिशा 2-3-5 और चित्र 2 में 2-4-6 है। 2 व 5 का विपरीत?\nहल: आमने-सामने रखने पर 3↔4, 5↔6 और बचा हुआ 1↔2 विपरीत होगा।',
    examTip: 'In open dice, alternate boxes in a straight line are always opposite.',
    examTipHi: 'खुले पासे (Open Dice) में सीधी लाइन का हर एकान्तर (alternate) बॉक्स विपरीत होता है।',
  },
  {
    id: 'builtin_reas_clock_1',
    subject: 'reasoning',
    topic: 'Clock & Calendar',
    title: 'Angle & Odd-Days Formula',
    titleHi: 'घड़ी का कोण और कैलेंडर विषम दिन (Odd Days) सूत्र',
    content:
      'Angle between hands at H:M = |30H − 5.5M|°. Calendar odd days: 100 yrs = 5, 200 = 3, 300 = 1, 400 = 0. Leap year repeats after +28 yrs (unless crossing non-leap century).',
    contentHi:
      'H:M बजे सुइयों के बीच कोण = |30H − 5.5M|°। कैलेंडर विषम दिन: 100 वर्ष = 5, 200 = 3, 300 = 1, 400 = 0। लीप वर्ष +28 वर्ष बाद दोहराता है।',
    whyItWorks:
      'The minute hand moves 6° per minute, while the hour hand moves 0.5° per minute (and starts 30° ahead per hour). Their relative speed difference is 5.5°/min — giving |30H − 5.5M|°!',
    whyItWorksHi:
      'मिनट की सुई 6°/मिनट और घंटे की सुई 0.5°/मिनट चलती है, यानी सापेक्ष चाल 5.5°/मिनट है — इसी से सीधा सूत्र |30H − 5.5M|° बनता है।',
    stepByStep: [
      'Step 1: Plug H and M directly into |30H − 11M/2|.',
      'Step 2: If the result is > 180°, subtract it from 360° whenever the question asks for the smaller interior angle (or check options for reflex angle).',
      'Step 3: For Calendar year repetition: Remainder 0 ⇒ +28 yrs, Rem 1 ⇒ +6 yrs, Rem 2 or 3 ⇒ +11 yrs.',
    ],
    stepByStepHi: [
      'स्टेप 1: |30H − 5.5M| में सीधे घंटे (H) और मिनट (M) रखें।',
      'स्टेप 2: यदि उत्तर 180° से बड़ा आए और विकल्प में न हो, तो 360° में से घटाकर छोटा कोण निकालें।',
      'स्टेप 3: कैलेंडर दोहराव: वर्ष÷4 शेष 0 ⇒ +28, शेष 1 ⇒ +6, शेष 2 या 3 ⇒ +11 वर्ष।',
    ],
    workedExample:
      'Q: Find the smaller angle between clock hands at 4:20.\nSol: |30(4) − 5.5(20)| = |120 − 110| = 10° (Not 0°! Hour hand moved 10° past 4 during 20 minutes).',
    workedExampleHi:
      'प्रश्न: 4:20 बजे दोनों सुइयों के बीच कोण निकालें।\nहल: |30(4) − 5.5(20)| = |120 − 110| = 10° (0° नहीं होगा क्योंकि 20 मिनट में घंटे की सुई भी 10° आगे बढ़ी!)।',
    examTip: 'Month code (non-leap) or anchor dates like 15 Aug 1947 (Friday) save 30 seconds.',
    examTipHi: 'महीने के कोड या एंकर तारीख (15 Aug 1947 = शुक्रवार) याद रखने से 30 सेकंड बचते हैं।',
  },
  // English
  {
    id: 'builtin_eng_gram_1',
    subject: 'english',
    topic: 'Grammar Rules',
    title: 'Conditionals & Inversion Traps',
    titleHi: 'अंग्रेजी ग्रामर: Conditionals और Inversion के नियम',
    content:
      'Type 3: If + Subject + had + V3, Subject + would have + V3 (never "would have" inside the If-clause). Hardly/Scarcely takes "when" and inversion (Hardly had he arrived when...). No sooner takes "than".',
    contentHi:
      'Type 3: If + Subject + had + V3, Subject + would have + V3 (If वाले हिस्से में "would have" न लगाएं)। Hardly/Scarcely के साथ "when" व inversion आता है। No sooner के साथ हमेशा "than" लगता है।',
    whyItWorks:
      'Two future/hypothetical modal clauses cannot sit together in a conditional sentence. The "If" part states the past unreal condition ("had + V3"), and only the main result clause takes "would have + V3".',
    whyItWorksHi:
      'एक ही शर्त वाले वाक्य में दो बार would/will नहीं लगता। "If" वाला भाग शर्त दिखाता है (had + V3) और दूसरा परिणाम वाला भाग ही "would have + V3" लेता है।',
    stepByStep: [
      'Step 1: Spot "If / Had / Suppose" clause -> check that NO "will / would" appears inside it.',
      'Step 2: Spot sentence-opening negative adverbs ("Hardly, Scarcely, Seldom, No sooner") -> verb MUST come BEFORE subject (had he / did he).',
      'Step 3: Check pair conjunctions: Hardly/Scarcely → WHEN; No sooner → THAN (not "then"!).',
    ],
    stepByStepHi: [
      'स्टेप 1: "If" वाले हिस्से में कभी भी will/would न होने दें।',
      'स्टेप 2: वाक्य की शुरुआत Hardly/Scarcely/No sooner से हो तो सहायक क्रिया (had/did) कर्ता से पहले आती है।',
      'स्टेप 3: जोड़ी मिलाएं: Hardly...when तथा No sooner...than (then नहीं!)।',
    ],
    workedExample:
      'Wrong: "If he would have studied, he had passed."\nRight: "If he had studied, he would have passed." (Also check: "No sooner did the bell ring THAN [not then] students entered.")',
    workedExampleHi:
      'गलत: "If he would have studied, he had passed."\nसही: "If he had studied, he would have passed." ("No sooner did... than" में then के बदले than आएगा)।',
    examTip: '"Lest" is always followed by "should" (never "not").',
    examTipHi: '"Lest" के बाद हमेशा "should" आता है ("not" कभी नहीं लगता)।',
  },
  {
    id: 'builtin_eng_prep_1',
    subject: 'english',
    topic: 'Prepositions & Verbs',
    title: 'SSC Fixed Preposition Must-Knows',
    titleHi: 'SSC के Fixed Prepositions और Subject-Verb नियम',
    content:
      'Comprise (no "of" in active voice) = Consist of. Cope with (never "cope up with"). Discuss/Describe/Order/Attack/Resemble take NO preposition in active voice. Senior/Junior/Prefer take "to", not "than".',
    contentHi:
      'Comprise (active में "of" नहीं) = Consist of। Cope with होता है ("cope up with" गलत है)। Discuss/Describe/Attack के साथ active में preposition नहीं लगता। Senior/Junior/Prefer के साथ "to" आता है।',
    whyItWorks:
      'Verbs like "discuss" (= talk about) and "comprise" (= consist of) ALREADY carry the preposition meaning built inside them, so adding "about" or "of" creates a redundant error!',
    whyItWorksHi:
      '"Discuss" का अर्थ ही "talk about" और "Comprise" का अर्थ "consist of" होता है — इनके साथ दोबारा about या of लगाना दोहराव (superfluous error) है।',
    stepByStep: [
      'Step 1: Check Latin adjectives ending in -ior (Senior, Junior, Superior, Inferior, Prior, Prefer) -> replace "than" with "to".',
      'Step 2: In "Each of / One of / Neither of + Noun + Verb", lock the Noun as PLURAL and the Verb/Pronoun as SINGULAR.',
      'Step 3: Check "Despite" (NO "of") vs "In spite of" (needs "of").',
    ],
    stepByStepHi: [
      'स्टेप 1: -ior वाले शब्दों (Senior, Junior, Prefer) के बाद "than" काटकर "to" लगाएं।',
      'स्टेप 2: "One of / Each of" के बाद Noun हमेशा बहुवचन (Plural) और Verb हमेशा एकवचन (Singular) आएगा।',
      'स्टेप 3: "Despite" के साथ कभी "of" न लगाएं ("In spite of" सही है)।',
    ],
    workedExample:
      'Wrong: "One of my friend live in Delhi and is senior than me."\nRight: "One of my friends lives in Delhi and is senior to me."',
    workedExampleHi:
      'गलत: "One of my friend live..."\nसही: "One of my friends lives in Delhi and is senior to me."',
    examTip: '"Each of / One of / Neither of" + Plural Noun + Singular Verb.',
    examTipHi: '"Each of / One of / Neither of" के बाद Plural Noun और Singular Verb आता है।',
  },
  {
    id: 'builtin_eng_cloze_1',
    subject: 'english',
    topic: 'Cloze & Comprehension',
    title: 'Cloze Test 3-Step Elimination',
    titleHi: 'Cloze Test हल करने की 3-स्टेप ट्रिक',
    content:
      '1) Read whole passage first for tone (+ve/-ve) and tense. 2) Check collocation & preposition immediately after the blank. 3) Eliminate grammatically wrong parts of speech before picking vocabulary.',
    contentHi:
      '1) पहले पूरा passage पढ़कर tone (+ve/-ve) और tense समझें। 2) Blank के तुरंत बाद वाला preposition और collocation देखें। 3) गलत parts of speech को पहले eliminate करें।',
    whyItWorks:
      'Even if two words look similar in Hindi meaning, only one matches the exact grammar slot (Noun vs Verb vs Adverb) and the fixed preposition right after the blank!',
    whyItWorksHi:
      'दो शब्दों का हिंदी अर्थ एक जैसा लग सकता है, लेकिन रिक्त स्थान के ठीक पहले/बाद आने वाला preposition और grammar form (Noun/Adj/Verb) सिर्फ एक ही विकल्प को सही साबित करता है।',
    stepByStep: [
      'Step 1: Skim the entire passage in 20 seconds WITHOUT looking at options to identify past vs present tense and positive vs critical tone.',
      'Step 2: Look immediately before and after the blank: "a/an" demands singular countable vowel/consonant noun; "to + ___" demands V1; "by/for + ___" prefers V-ing/noun.',
      'Step 3: Check prepositions right after the blank (e.g., "___ to" picks "conducive/prone", while "___ of" picks "devoid/capable").',
    ],
    stepByStepHi: [
      'स्टेप 1: पहले बिना विकल्प देखे पूरा पैराग्राफ 20 सेकंड में पढ़कर काल (Tense) व भाव (+ve/-ve) पहचानें।',
      'स्टेप 2: रिक्त स्थान के ठीक आगे-पीछे Article (a/an/the) या Preposition देखें।',
      'स्टेप 3: हमेशा पहले व्याकरण (grammar) से 2 गलत विकल्प हटाएं, फिर अर्थ मिलाएं।',
    ],
    workedExample:
      'Blank: "Good sleep is conducive ____ better memory retention."\nNotice "to" right after blank -> Options: (a) of, (b) for, (c) to, (d) with. Only "to" collocates with "conducive"!',
    workedExampleHi:
      'उदाहरण: "Good sleep is conducive ___ memory."\nयहाँ "conducive" के साथ निश्चित preposition हमेशा "to" आता है।',
    examTip: 'Never pick a blank solely on the sentence before—often the clue is in the very next sentence.',
    examTipHi: 'सिर्फ पिछला वाक्य देखकर विकल्प न चुनें—अक्सर असली संकेत अगले वाक्य में होता है।',
  },
  // GA
  {
    id: 'builtin_ga_polity_1',
    subject: 'ga',
    topic: 'Polity',
    title: 'High-Frequency Articles & Amendments',
    titleHi: 'संविधान (Polity): महत्वपूर्ण अनुच्छेद व संशोधन',
    content:
      'Art 14–18 Equality, Art 19–22 Freedom, Art 32 Constitutional Remedies, Art 40 Panchayats, Art 44 UCC, Art 51A Fundamental Duties (42nd Amend 1976, Swaran Singh Committee), Art 280 Finance Commission, Art 368 Amendment.',
    contentHi:
      'अनु. 14–18 समानता, 19–22 स्वतंत्रता, 32 संवैधानिक उपचार, 40 पंचायत, 44 UCC, 51A मौलिक कर्तव्य (42वां संशोधन 1976), अनु. 280 वित्त आयोग, अनु. 368 संविधान संशोधन।',
    whyItWorks:
      'Indian Constitution Articles follow clear Blocks: Part III (12–35) Fundamental Rights, Part IV (36–51) DPSP, Part IVA (51A) Duties. Knowing block boundaries eliminates 2–3 wrong MCQ options instantly!',
    whyItWorksHi:
      'संविधान के अनुच्छेद स्पष्ट भागों में बंटे हैं: भाग-3 (12–35) मौलिक अधिकार, भाग-4 (36–51) नीति निर्देशक तत्व, भाग-4A (51A) कर्तव्य — रेंज याद रखने से गलत विकल्प तुरंत कटते हैं।',
    stepByStep: [
      'Step 1: Memorize Part III vs Part IV vs Part IVA blocks first.',
      'Step 2: Link 42nd Amendment (1976, Mini-Constitution: Socialist/Secular/Integrity + 10 Duties) vs 44th (1978: Right to Property moved to Art 300A).',
      'Step 3: Remember Money Bill = Art 110 (Speaker certifies; Rajya Sabha max 14 days), Budget (Annual Financial Statement) = Art 112.',
    ],
    stepByStepHi: [
      'स्टेप 1: भाग 3, 4 और 4A की संख्या रेंज पक्की करें।',
      'स्टेप 2: 42वां संशोधन 1976 (मूल कर्तव्य व प्रस्तावना के 3 शब्द) और 44वां 1978 (संपत्ति का अधिकार 300A) का अंतर याद रखें।',
      'स्टेप 3: धन विधेयक (Art 110) व वार्षिक वित्तीय विवरण/बजट (Art 112) बार-बार पूछे जाते हैं।',
    ],
    workedExample:
      'SSC Trap: How many Fundamental Duties were originally added by 42nd Amendment (1976)? Answer = 10 (NOT 11! The 11th duty on education Art 51A(k) was added later by 86th Amendment 2002).',
    workedExampleHi:
      'SSC ट्रैप: 42वें संशोधन (1976) में मूल रूप से 10 मौलिक कर्तव्य जोड़े गए थे (11 नहीं! 11वां कर्तव्य 86वें संशोधन 2002 से जुड़ा)।',
    examTip:
      '61st Amend (voting age 21→18), 73rd/74th (Panchayat/Municipality), 86th (Art 21A Right to Education), 101st (GST).',
    examTipHi:
      '61वां संशोधन (मतदान उम्र 21→18), 73/74वां (पंचायत/नगरपालिका), 86वां (शिक्षा का अधिकार Art 21A), 101वां (GST)।',
  },
  {
    id: 'builtin_ga_art_1',
    subject: 'ga',
    topic: 'Art & Culture',
    title: '8 Classical Dances & Gharana Maestros',
    titleHi: '8 शास्त्रीय नृत्य और प्रमुख वाद्ययंत्र कलाकार',
    content:
      'Bharatanatyam (TN), Kathak (UP/North), Kathakali & Mohiniyattam (Kerala), Kuchipudi (AP), Odissi (Odisha), Manipuri (Manipur), Sattriya (Assam — Srimanta Sankardev).',
    contentHi:
      'भरतनाट्यम (तमिलनाडु), कथक (उत्तर भारत/UP), कथकली व मोहिनीअट्टम (केरल), कुचिपुड़ी (आंध्र प्रदेश), ओडिसी (ओडिशा), मणिपुरी (मणिपुर), सत्रिया (असम — श्रीमंत शंकरदेव)।',
    whyItWorks:
      'Sangeet Natak Akademi recognizes exactly 8 classical dances (plus Chhau often tested in folk/semi-classical). Linking each dance with its founding state + top Padma/Bharat Ratna exponent unlocks 2–4 guaranteed marks.',
    whyItWorksHi:
      'संगीत नाटक अकादमी द्वारा 8 शास्त्रीय नृत्य मान्यता प्राप्त हैं। हर नृत्य के राज्य + प्रसिद्ध पद्म विभूषण/भारत रत्न कलाकार जोड़कर पढ़ने से प्रश्न गलत नहीं होता।',
    stepByStep: [
      'Step 1: Group dances by South states: TN = Bharatanatyam; Kerala = Kathakali & Mohiniyattam; Andhra = Kuchipudi.',
      'Step 2: Group East/North: Assam = Sattriya (newest, 2000 recognition); Odisha = Odissi (Kelucharan Mohapatra); North = Kathak (Birju Maharaj).',
      'Step 3: Lock Bharat Ratna musicians: M.S. Subbulakshmi (1998), Ravi Shankar (1999), Lata Mangeshkar & Bismillah Khan (2001), Bhimsen Joshi (2009).',
    ],
    stepByStepHi: [
      'स्टेप 1: दक्षिण राज्य समूह बनाएं: तमिलनाडु (भरतनाट्यम), केरल (कथकली व मोहिनीअट्टम), आंध्र (कुचिपुड़ी)।',
      'स्टेप 2: असम का सत्रिया (श्रीमंत शंकरदेव) और ओडिशा के केलुचरण महापात्र (ओडिसी) जरूर याद रखें।',
      'स्टेप 3: भारत रत्न संगीतकार: सुब्बुलक्ष्मी (1998), रविशंकर (1999), बिस्मिल्लाह खान (2001), भीमसेन जोशी (2009)।',
    ],
    workedExample:
      'Quick Match Drill: Rukmini Devi Arundale → Bharatanatyam | Pandit Birju Maharaj → Kathak | Kelucharan Mohapatra → Odissi | Vempati Chinna Satyam → Kuchipudi | Pt. Shivkumar Sharma → Santoor.',
    workedExampleHi:
      'त्वरित मिलान: रुक्मिणी देवी (भरतनाट्यम) | बिरजू महाराज (कथक) | केलुचरण महापात्र (ओडिसी) | शिवकुमार शर्मा (संतूर)।',
    examTip:
      'SSC loves matching musical instruments (Santoor-Shivkumar Sharma, Shehnai-Bismillah Khan, Tabla-Alla Rakha/Zakir Hussain) with Padma awards.',
    examTipHi:
      'संतूर-शिवकुमार शर्मा, शहनाई-बिस्मिल्लाह खान, तबला-अल्ला रक्खा/ज़ाकिर हुसैन और उनके पद्म पुरस्कार SSC बार-बार पूछता है।',
  },
  {
    id: 'builtin_ga_sci_1',
    subject: 'ga',
    topic: 'Science & Geography',
    title: 'Vitamins, Alloys & Indian River Tributaries',
    titleHi: 'विटामिन, मिश्रधातु (Alloys) और भारतीय नदियां',
    content:
      'Fat-soluble vitamins: A, D, E, K. Water-soluble: B-complex & C. Brass = Cu+Zn, Bronze = Cu+Sn, Solder = Pb+Sn. Ganga left-bank: Gomti, Ghaghara, Gandak, Kosi; Right-bank: Yamuna, Son.',
    contentHi:
      'वसा में घुलनशील विटामिन: A, D, E, K। पानी में घुलनशील: B व C। पीतल = Cu+Zn, कांसा = Cu+Sn, टांका (Solder) = Pb+Sn। गंगा बाईं सहायक: गोमती, घाघरा, गंडक, कोसी; दाईं: यमुना, सोन।',
    whyItWorks:
      'In Brass vs Bronze: Brass ends in "ss" and pairs with "Z" (Cu + Zinc); Bronze has "z" so pairs with Tin (Cu + Sn)! In river banks, imagine facing downstream (west → east toward Bay of Bengal): Himalayas are on your LEFT, Vindhya/Peninsula on your RIGHT.',
    whyItWorksHi:
      'पीतल (Brass) = तांबा + जस्ता (Cu+Zn) और कांसा (Bronze) = तांबा + टिन (Cu+Sn)। नदी के बहाव (पूर्व दिशा) की ओर मुंह करने पर हिमालय वाली नदियां बाईं और प्रायद्वीपीय (यमुना/सोन) दाईं ओर होती हैं।',
    stepByStep: [
      'Step 1: Learn Vitamin chemical names with "Rath Ek Toffee": A=Retinol, B1=Thiamine, C=Ascorbic Acid, D=Calciferol, E=Tocopherol, K=Phylloquinone.',
      'Step 2: Link Vitamin deficiency: A→Night blindness, B1→Beriberi, C→Scurvy, D→Rickets, K→Blood clotting delay.',
      'Step 3: Separate Peninsular west-flowing rivers (Narmada, Tapi, Mahi, Sabarmati -> Arabian Sea estuaries) vs east-flowing deltas (Godavari, Krishna, Kaveri, Mahanadi).',
    ],
    stepByStepHi: [
      'स्टेप 1: रासायनिक नाम: A-रेटिनॉल, B1-थायमिन, C-एस्कॉर्बिक अम्ल, D-कैल्सीफेरोल, E-टोकोफेरोल, K-फिलोक्विनोन।',
      'स्टेप 2: कमी से रोग: A-रतौंधी, B1-बेरीबेरी, C-स्कर्वी, D-रिकेट्स, K-रक्त का थक्का न जमना।',
      'स्टेप 3: पश्चिम की ओर अरब सागर में गिरने वाली प्रमुख नदियां: नर्मदा व तापी (डेल्टा नहीं, एश्चुअरी बनाती हैं)।',
    ],
    workedExample:
      'Common Confusion Clear-up: Which Vitamin contains Cobalt? Vitamin B12 (Cyanocobalamin). Which river crosses Tropic of Cancer TWICE in India? Mahi River!',
    workedExampleHi:
      'अक्सर पूछे जाने वाले तथ्य: कोबाल्ट किसमें होता है? विटामिन B12 (साइनोकोबालामिन)। कर्क रेखा को दो बार काटने वाली भारतीय नदी? माही नदी!',
    examTip:
      'Remember SI units (Force-Newton, Pressure-Pascal, Power-Watt, Charge-Coulomb, Resistance-Ohm) for easy 2 marks.',
    examTipHi:
      'SI मात्रक (बल-न्यूटन, दाब-पास्कल, शक्ति-वाट, आवेश-कूलॉम, प्रतिरोध-ओम) पक्के 2 नंबर दिलाते हैं।',
  },
];

const SUBJECT_TABS: Array<{ id: 'all' | SubjectKey; label: string }> = [
  { id: 'all', label: 'All Subjects' },
  { id: 'quant', label: 'Quant' },
  { id: 'reasoning', label: 'Reasoning' },
  { id: 'english', label: 'English' },
  { id: 'ga', label: 'GA / GK' },
];

const QUICK_AI_TOPICS: Array<{ label: string; query: string; subject: 'all' | SubjectKey }> = [
  { label: 'Boat & Stream', query: 'Boat and Stream shortcuts and formulas', subject: 'quant' },
  { label: 'Mixture & Alligation', query: 'Mixture and Alligation replacement formula', subject: 'quant' },
  { label: 'SI & CI Difference', query: 'Compound and Simple Interest 2 year 3 year difference formula', subject: 'quant' },
  { label: 'Active & Passive Voice', query: 'Active and Passive Voice tense conversion rules', subject: 'english' },
  { label: 'Number Series Tricks', query: 'SSC Reasoning number series difference patterns', subject: 'reasoning' },
  { label: 'Amendments & Plans', query: 'SSC CGL Constitutional Amendments and Five Year Plans', subject: 'ga' },
];

export function loadSavedAiFormulas(): FormulaCardItem[] {
  try {
    const raw = window.localStorage.getItem(SAVED_AI_FORMULAS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return normalizeAiFormulaCards(parsed, 'all');
  } catch {
    return [];
  }
}

export const StudyFormulaBoosterModal: React.FC<StudyFormulaBoosterModalProps> = ({
  uid = 'default',
  onClose,
}) => {
  const [starredIds, setStarredIds] = useState<string[]>(() => loadStarredIds(uid, 'formula'));
  const [subject, setSubject] = useState<'all' | SubjectKey>('all');
  const [query, setQuery] = useState('');
  const [aiLang, setAiLang] = useState<'en' | 'hi'>('en');
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  const [aiCards, setAiCards] = useState<FormulaCardItem[]>([]);
  const [aiLastQuery, setAiLastQuery] = useState('');
  const [aiLastSubject, setAiLastSubject] = useState<'all' | SubjectKey>('all');
  const [aiCached, setAiCached] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  const [savedAiCards, setSavedAiCards] = useState<FormulaCardItem[]>(() => loadSavedAiFormulas());
  const aiSessionCacheRef = useRef<Map<string, FormulaCardItem[]>>(new Map());

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_AI_FORMULAS_KEY, JSON.stringify(savedAiCards));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedAiCards]);

  const savedKeySet = useMemo(() => {
    return new Set(savedAiCards.map((c) => `${c.subject}::${c.title.toLowerCase()}`));
  }, [savedAiCards]);

  const isCardSaved = (card: FormulaCardItem) =>
    savedKeySet.has(`${card.subject}::${card.title.toLowerCase()}`);

  const toggleSaveAiCard = (card: FormulaCardItem) => {
    const key = `${card.subject}::${card.title.toLowerCase()}`;
    setSavedAiCards((prev) => {
      const exists = prev.some((c) => `${c.subject}::${c.title.toLowerCase()}` === key);
      if (exists) {
        return prev.filter((c) => `${c.subject}::${c.title.toLowerCase()}` !== key);
      }
      return [{ ...card, isAi: true }, ...prev].slice(0, 24);
    });
  };

  const runAiFormulaLookup = async (
    customQuery?: string,
    customSubject?: 'all' | SubjectKey,
    customLang?: 'en' | 'hi'
  ) => {
    const effectiveQuery = (customQuery ?? query).trim();
    const effectiveSubject = customSubject ?? subject;
    const effectiveLang = customLang ?? aiLang;

    if (effectiveQuery.length < 2) {
      setAiError('Koi topic ya formula likho (kam se kam 2 letters), jaise "Boat and Stream" ya "Conditional tense".');
      return;
    }

    const sessionKey = `${effectiveSubject}:${effectiveLang}:${effectiveQuery.toLowerCase()}`;
    const instantHit = aiSessionCacheRef.current.get(sessionKey);
    if (instantHit) {
      setShowSavedOnly(false);
      setAiError('');
      setAiCards(instantHit);
      setAiLastQuery(effectiveQuery);
      setAiLastSubject(effectiveSubject);
      setAiCached(true);
      return;
    }

    setShowSavedOnly(false);
    setAiLoading(true);
    setAiError('');

    try {
      const payload = await aiFormulaLookup({
        query: effectiveQuery,
        subject: effectiveSubject,
        lang: effectiveLang,
      });

      const normalized = normalizeAiFormulaCards(payload.cards, effectiveSubject);
      if (normalized.length === 0) {
        setAiCards([]);
        setAiError('Is topic par formula card generate nahi ho paaya. Thoda specific topic likh kar try karo.');
      } else {
        aiSessionCacheRef.current.set(sessionKey, normalized);
        setAiCards(normalized);
        setAiLastQuery(effectiveQuery);
        setAiLastSubject(effectiveSubject);
        setAiCached(Boolean(payload.cached));
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach AI formula service.';
      setAiError(msg);
    } finally {
      setAiLoading(false);
    }
  };

  const handleLangToggle = (nextLang: 'en' | 'hi') => {
    setAiLang(nextLang);
    // If AI formula cards are already visible, immediately translate them to the newly selected language!
    if (aiCards.length > 0 && aiLastQuery && !aiLoading) {
      void runAiFormulaLookup(aiLastQuery, aiLastSubject, nextLang);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runAiFormulaLookup();
  };

  const filteredBuiltin = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BOOSTER_ENTRIES.filter((entry) => {
      if (subject !== 'all' && entry.subject !== subject) return false;
      if (!q) return true;
      return (
        entry.topic.toLowerCase().includes(q) ||
        entry.title.toLowerCase().includes(q) ||
        entry.titleHi.toLowerCase().includes(q) ||
        entry.content.toLowerCase().includes(q) ||
        entry.contentHi.toLowerCase().includes(q) ||
        entry.examTip.toLowerCase().includes(q) ||
        entry.examTipHi.toLowerCase().includes(q)
      );
    }).map<FormulaCardItem>((entry) => ({
      ...entry,
      title: aiLang === 'hi' ? entry.titleHi : entry.title,
      content: aiLang === 'hi' ? entry.contentHi : entry.content,
      examTip: aiLang === 'hi' ? entry.examTipHi : entry.examTip,
    }));
  }, [subject, query, aiLang]);

  const filteredSaved = useMemo(() => {
    const q = query.trim().toLowerCase();
    return savedAiCards.filter((entry) => {
      if (subject !== 'all' && entry.subject !== subject) return false;
      if (!q) return true;
      return (
        entry.topic.toLowerCase().includes(q) ||
        entry.title.toLowerCase().includes(q) ||
        entry.content.toLowerCase().includes(q) ||
        entry.examTip.toLowerCase().includes(q)
      );
    });
  }, [savedAiCards, subject, query]);

  const renderCard = (item: FormulaCardItem, allowSaveToggle: boolean) => {
    const saved = isCardSaved(item);
    return (
      <article
        key={item.id}
        className={`rounded-xl border p-4 space-y-2 ${
          item.isAi
            ? 'border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/40 dark:bg-indigo-950/15'
            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1020]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded border border-blue-200 dark:border-blue-800/60 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-blue-800 dark:text-blue-300">
              {item.subject.toUpperCase()} · {item.topic}
            </span>
            {item.isAi && (
              <span className="inline-flex items-center gap-1 rounded border border-indigo-200 dark:border-indigo-700/60 bg-indigo-100/80 dark:bg-indigo-900/40 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800 dark:text-indigo-200">
                <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                AI Card
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStarredIds(toggleStarredId(uid, 'formula', item.id))}
              aria-label={starredIds.includes(item.id) ? `Unstar ${item.title}` : `Star ${item.title} for Last-Minute Revision`}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                starredIds.includes(item.id)
                  ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] text-slate-500 dark:text-slate-400 hover:border-amber-400'
              }`}
            >
              <Star
                className={`h-3 w-3 ${starredIds.includes(item.id) ? 'fill-amber-400 text-amber-500' : ''}`}
                aria-hidden="true"
              />
              <span>{starredIds.includes(item.id) ? 'Starred' : 'Star'}</span>
            </button>

            {allowSaveToggle && (
              <button
                type="button"
                onClick={() => toggleSaveAiCard(item)}
                aria-label={saved ? `Remove ${item.title} from saved AI formulas` : `Save ${item.title} to pocket sheet`}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  saved
                    ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-200/80'
                    : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {saved ? (
                  <>
                    <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Saved
                  </>
                ) : (
                  <>
                    <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                    Save
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
          {item.title}
        </h3>
        <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line">
          {item.content}
        </p>

        {item.example && (
          <p className="rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#10141c] px-2.5 py-1.5 text-[11px] text-slate-700 dark:text-slate-300">
            <strong>{aiLang === 'hi' ? 'उदाहरण:' : 'Example:'}</strong> {item.example}
          </p>
        )}

        {item.examTip && (
          <p className="rounded-lg border border-emerald-200/80 dark:border-emerald-800/50 bg-emerald-50/70 dark:bg-emerald-950/25 px-2.5 py-1.5 text-[11px] font-medium text-emerald-950 dark:text-emerald-200">
            <strong>{aiLang === 'hi' ? 'एग्जाम शॉर्टकट:' : 'Exam Shortcut:'}</strong> {item.examTip}
          </p>
        )}
      </article>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="formula-booster-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <div className="flex items-start gap-2.5">
            <BookOpen className="mt-0.5 h-5 w-5 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
            <div>
              <h2 id="formula-booster-title" className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                SSC CGL AI Formula &amp; Shortcut Pocket Sheet
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                High-yield built-in rules + instant AI lookup for any SSC CGL formula, grammar trap, or static GK fact.
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close Formula & Shortcut Sheet"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Filter + AI Search Controls */}
        <div className="flex flex-col gap-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0E1629] px-5 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {SUBJECT_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSubject(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    subject === tab.id
                      ? 'bg-blue-700 text-white'
                      : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#16213A] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div
                className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#16213A] p-0.5"
                role="group"
                aria-label="Formula language"
              >
                <button
                  type="button"
                  onClick={() => handleLangToggle('en')}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    aiLang === 'en'
                      ? 'bg-blue-700 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => handleLangToggle('hi')}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    aiLang === 'hi'
                      ? 'bg-blue-700 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  EN + हिं
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowSavedOnly((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  showSavedOnly
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#16213A] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Saved AI ({savedAiCards.length})
              </button>
            </div>
          </div>

          <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (aiError) setAiError('');
                }}
                placeholder="Type any topic (e.g. Boat & Stream, Circle Tangent, Active Passive) & press Enter for AI..."
                aria-label="Search built-in formulas or ask AI for any formula"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] py-2 pl-8 pr-3 text-xs text-slate-900 dark:text-slate-100 focus:border-blue-700 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={aiLoading}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer shrink-0"
            >
              {aiLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Fetching Formula...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Ask AI Formula
                </>
              )}
            </button>
          </form>

          {/* Quick Topic Prompt Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-0.5">
              Quick AI Lookup:
            </span>
            {QUICK_AI_TOPICS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                disabled={aiLoading}
                onClick={() => {
                  setSubject(chip.subject);
                  setQuery(chip.query);
                  void runAiFormulaLookup(chip.query, chip.subject);
                }}
                className="rounded-md border border-indigo-200 dark:border-indigo-800/60 bg-white dark:bg-[#1a2030] px-2 py-1 text-[11px] font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 disabled:opacity-50 transition-colors cursor-pointer"
              >
                + {chip.label}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {aiError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 px-4 py-3 text-xs font-medium text-rose-800 dark:text-rose-200"
            >
              {aiError}
            </div>
          )}

          {aiLoading && (
            <div className="flex items-center gap-2.5 rounded-xl border border-indigo-200 dark:border-indigo-800/60 bg-indigo-50/70 dark:bg-indigo-950/20 px-4 py-3 text-xs font-medium text-indigo-800 dark:text-indigo-200">
              <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
              Generating SSC CGL revision cards for &ldquo;{query.trim() || 'your topic'}&rdquo;...
            </div>
          )}

          {showSavedOnly ? (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  Saved AI Revision Cards ({filteredSaved.length})
                </h3>
                {savedAiCards.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSavedAiCards([])}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    Clear All
                  </button>
                )}
              </div>

              {filteredSaved.length === 0 ? (
                <p className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                  Abhi koi AI formula save nahi hai. Upar &ldquo;Ask AI Formula&rdquo; se koi bhi topic search karke &ldquo;Save&rdquo; par click karo!
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  {filteredSaved.map((item) => renderCard(item, true))}
                </div>
              )}
            </section>
          ) : (
            <>
              {aiCards.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                      <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                        AI Formula Cards for &ldquo;{aiLastQuery}&rdquo;
                      </h3>
                      {aiCached && (
                        <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          Instant Cache
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAiCards([]);
                        setAiLastQuery('');
                      }}
                      className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                    >
                      Clear AI Results
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                    {aiCards.map((item) => renderCard(item, true))}
                  </div>
                </section>
              )}

              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {aiLang === 'hi'
                      ? `बिल्ट-इन पॉकेट फॉर्मूला शीट (${filteredBuiltin.length})`
                      : `Built-in Pocket Formula Sheet (${filteredBuiltin.length})`}
                  </h3>
                </div>

                {filteredBuiltin.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center space-y-3">
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Built-in sheet me &ldquo;{query}&rdquo; nahi mila — par AI se turant nikal sakte ho!
                    </p>
                    <button
                      type="button"
                      disabled={aiLoading}
                      onClick={() => void runAiFormulaLookup()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      Ask AI for &ldquo;{query.trim()}&rdquo;
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                    {filteredBuiltin.map((item) => renderCard(item, false))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
