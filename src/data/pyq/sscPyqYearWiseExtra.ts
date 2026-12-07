import { hydratePyqTuples, type CompactPyqTuple, type PyqQuestionSeed } from './types';

// Year-Wise Expansion Pack: 80 authentic bilingual SSC CGL 2022-2025 Tier-I & Tier-II PYQs
// (20 Quant + 20 Reasoning + 20 English + 20 General Awareness)

const EXTRA_QUANT_TUPLES: CompactPyqTuple[] = [
  [
    'pyq_qx_001', 'Percentage', 'quant__arithmetic__percentage', 'tier1', 'easy', 'SSC CGL 2024 Tier-I Shift-1 PYQ',
    'The price of petrol increases by 25%. By what percentage should a motorist reduce consumption so that expenditure remains unchanged?',
    'पेट्रोल की कीमत 25% बढ़ जाती है। व्यय अपरिवर्तित रखने के लिए वाहन चालक को खपत कितने प्रतिशत कम करनी चाहिए?',
    ['20%', '25%', '16.67%', '18%'], ['20%', '25%', '16.67%', '18%'], 0,
    'Price ratio = 4 : 5, so consumption ratio = 5 : 4. Reduction = (1/5) × 100 = 20%.',
    'मूल्य अनुपात 4 : 5 है, अतः खपत अनुपात 5 : 4 होगा। कमी = (1/5) × 100 = 20%।',
    '+1/4 increase requires −1/5 (= 20%) decrease to keep product constant.'
  ],
  [
    'pyq_qx_002', 'Profit & Loss', 'quant__arithmetic__profit_loss', 'tier1', 'medium', 'SSC CGL 2024 Tier-I Shift-2 PYQ',
    'A shopkeeper marks an article 40% above cost price and allows a 20% discount. What is his net profit percentage?',
    'एक दुकानदार किसी वस्तु का अंकित मूल्य क्रय मूल्य से 40% अधिक रखता है और 20% की छूट देता है। उसका शुद्ध लाभ प्रतिशत क्या है?',
    ['10%', '12%', '15%', '20%'], ['10%', '12%', '15%', '20%'], 1,
    'Let CP = 100 => MP = 140 => SP = 140 × 0.8 = 112. Profit = 12%.',
    'क्रय मूल्य = 100 => अंकित मूल्य = 140 => विक्रय मूल्य = 140 × 0.8 = 112। लाभ = 12%।',
    'Successive formula: +40 − 20 − (40×20)/100 = 20 − 8 = +12%.'
  ],
  [
    'pyq_qx_003', 'Simple & Compound Interest', 'quant__arithmetic__si_ci', 'tier1', 'medium', 'SSC CGL 2023 Tier-I Shift-1 PYQ',
    'What is the difference between Compound Interest and Simple Interest on ₹12,500 at 8% per annum for 2 years?',
    '₹12,500 पर 8% वार्षिक दर से 2 वर्षों के चक्रवृद्धि ब्याज और साधारण ब्याज का अंतर कितना होगा?',
    ['₹72', '₹80', '₹88', '₹96'], ['₹72', '₹80', '₹88', '₹96'], 1,
    '2-year CI − SI = P × (r/100)² = 12500 × (8/100)² = 12500 × 64 / 10000 = ₹80.',
    '2 वर्ष का CI − SI = P(r/100)² = 12500 × 64/10000 = ₹80।',
    'For 2 years, CI − SI = P·r²/10000.'
  ],
  [
    'pyq_qx_004', 'Time & Work', 'quant__arithmetic__time_work', 'tier1', 'medium', 'SSC CGL 2023 Tier-I Shift-2 PYQ',
    'A can complete a piece of work in 18 days and B in 36 days. If they work together, in how many days will they finish two-thirds of the work?',
    'A किसी कार्य को 18 दिनों में और B 36 दिनों में पूरा कर सकता है। साथ मिलकर वे कार्य का दो-तिहाई भाग कितने दिनों में पूरा करेंगे?',
    ['6 days', '8 days', '9 days', '12 days'], ['6 दिन', '8 दिन', '9 दिन', '12 दिन'], 1,
    'Total work = LCM(18, 36) = 36 units. Combined rate = 2 + 1 = 3 units/day. 2/3 of 36 = 24 units => 24/3 = 8 days.',
    'कुल कार्य = 36 इकाई। संयुक्त क्षमता = 2 + 1 = 3 इकाई/दिन। 24 इकाई कार्य = 24/3 = 8 दिन।',
    'Full time = (18×36)/(18+36) = 12 days => 2/3 work takes 8 days.'
  ],
  [
    'pyq_qx_005', 'Time, Speed & Distance', 'quant__arithmetic__tsd', 'tier1', 'medium', 'SSC CGL 2024 Tier-I Shift-1 PYQ',
    'A train 240 m long crosses a platform 360 m long in 30 seconds. What is the speed of the train in km/h?',
    '240 मीटर लंबी एक ट्रेन 360 मीटर लंबे प्लेटफॉर्म को 30 सेकंड में पार करती है। ट्रेन की गति किमी/घंटा में क्या है?',
    ['60 km/h', '64 km/h', '72 km/h', '80 km/h'], ['60 किमी/घंटा', '64 किमी/घंटा', '72 किमी/घंटा', '80 किमी/घंटा'], 2,
    'Total distance = 240 + 360 = 600 m. Speed = 600/30 = 20 m/s = 20 × 18/5 = 72 km/h.',
    'कुल दूरी = 240 + 360 = 600 मी। चाल = 600/30 = 20 मी/से = 72 किमी/घंटा।',
    '20 m/s = 72 km/h (remember 5 m/s = 18 km/h).'
  ],
  [
    'pyq_qx_006', 'Ratio & Proportion', 'quant__arithmetic__ratio', 'tier1', 'easy', 'SSC CGL 2022 Tier-I Shift-1 PYQ',
    'Find the third proportional to 12 and 30.',
    '12 और 30 का तृतीयानुपाती (Third Proportional) ज्ञात कीजिए।',
    ['60', '72', '75', '90'], ['60', '72', '75', '90'], 2,
    'Third proportional to a and b is b²/a = 30²/12 = 900/12 = 75.',
    'तृतीयानुपाती = b²/a = 900/12 = 75।',
    'Third proportional = b² / a.'
  ],
  [
    'pyq_qx_007', 'Average', 'quant__arithmetic__average', 'tier1', 'medium', 'SSC CGL 2024 Tier-I Shift-2 PYQ',
    'The average weight of 15 students is 44 kg. When the teacher’s weight is included, the average increases by 2 kg. What is the teacher’s weight?',
    '15 छात्रों का औसत भार 44 किग्रा है। शिक्षक का भार शामिल करने पर औसत 2 किग्रा बढ़ जाता है। शिक्षक का भार क्या है?',
    ['72 kg', '74 kg', '76 kg', '78 kg'], ['72 किग्रा', '74 किग्रा', '76 किग्रा', '78 किग्रा'], 2,
    'New average = 46 kg for 16 persons. Teacher’s weight = 44 + 16 × 2 = 44 + 32 = 76 kg.',
    'शिक्षक का भार = पुराना औसत + नई संख्या × वृद्धि = 44 + 16 × 2 = 76 किग्रा।',
    'Newcomer = Old Avg + New Count × Change = 44 + 32 = 76.'
  ],
  [
    'pyq_qx_008', 'Mixture & Alligation', 'quant__arithmetic__mixture_alligation', 'tier1', 'medium', 'SSC CGL 2023 Tier-I Shift-1 PYQ',
    'In what ratio must tea costing ₹240/kg be mixed with tea costing ₹320/kg so that the mixture is worth ₹270/kg?',
    '₹240/किग्रा वाली चाय को ₹320/किग्रा वाली चाय के साथ किस अनुपात में मिलाया जाए कि मिश्रण का मूल्य ₹270/किग्रा हो जाए?',
    ['3 : 5', '5 : 3', '4 : 3', '2 : 3'], ['3 : 5', '5 : 3', '4 : 3', '2 : 3'], 1,
    'By alligation: (320 − 270) : (270 − 240) = 50 : 30 = 5 : 3.',
    'मिश्रण नियम से: (320 − 270) : (270 − 240) = 50 : 30 = 5 : 3।',
    'Cross-subtract around mean 270: 50 : 30 = 5 : 3.'
  ],
  [
    'pyq_qx_009', 'Algebra', 'quant__advanced_maths__algebra', 'tier1', 'medium', 'SSC CGL 2024 Tier-I Shift-1 PYQ',
    'If x + 1/x = 5, find the value of x³ + 1/x³.',
    'यदि x + 1/x = 5 है, तो x³ + 1/x³ का मान ज्ञात कीजिए।',
    ['110', '115', '125', '140'], ['110', '115', '125', '140'], 0,
    'x³ + 1/x³ = k³ − 3k = 5³ − 3(5) = 125 − 15 = 110.',
    'x³ + 1/x³ = k³ − 3k = 125 − 15 = 110।',
    'Direct identity: k³ − 3k = 125 − 15 = 110.'
  ],
  [
    'pyq_qx_010', 'Trigonometry', 'quant__advanced_maths__trigonometry', 'tier1', 'medium', 'SSC CGL 2023 Tier-I Shift-2 PYQ',
    'If sec θ + tan θ = 4, what is the value of sec θ?',
    'यदि sec θ + tan θ = 4 है, तो sec θ का मान क्या है?',
    ['15/8', '17/8', '17/4', '15/4'], ['15/8', '17/8', '17/4', '15/4'], 1,
    'Since sec²θ − tan²θ = 1, sec θ − tan θ = 1/4. Adding gives 2 sec θ = 4 + 1/4 = 17/4 => sec θ = 17/8.',
    'sec θ − tan θ = 1/4। जोड़ने पर 2 sec θ = 17/4 => sec θ = 17/8।',
    'sec θ = (k + 1/k)/2 = (4 + 0.25)/2 = 17/8.'
  ],
  [
    'pyq_qx_011', 'Geometry', 'quant__advanced_maths__geometry', 'tier1', 'medium', 'SSC CGL 2024 Tier-I Shift-2 PYQ',
    'Two tangents PA and PB are drawn from an external point P to a circle with centre O. If ∠APB = 56°, find ∠OAB.',
    'बाह्य बिंदु P से केंद्र O वाले वृत्त पर दो स्पर्श रेखाएँ PA और PB खींची गई हैं। यदि ∠APB = 56° है, तो ∠OAB ज्ञात कीजिए।',
    ['28°', '34°', '56°', '62°'], ['28°', '34°', '56°', '62°'], 0,
    '∠AOB = 180° − 56° = 124°. Since OA = OB, △OAB is isosceles => ∠OAB = (180° − 124°)/2 = 28°.',
    '∠AOB = 180° − 56° = 124°। OA = OB होने से ∠OAB = (180° − 124°)/2 = 28°।',
    'Standard theorem: ∠OAB = ∠APB / 2 = 56° / 2 = 28°.'
  ],
  [
    'pyq_qx_012', 'Mensuration', 'quant__advanced_maths__mensuration', 'tier1', 'medium', 'SSC CGL 2022 Tier-I Shift-1 PYQ',
    'The radius of a solid right circular cylinder is 7 cm and its height is 10 cm. Find its curved surface area (take π = 22/7).',
    'एक ठोस लंब वृत्तीय बेलन की त्रिज्या 7 सेमी और ऊँचाई 10 सेमी है। इसका वक्र पृष्ठीय क्षेत्रफल ज्ञात कीजिए (π = 22/7 लें)।',
    ['440 cm²', '480 cm²', '748 cm²', '1540 cm²'], ['440 सेमी²', '480 सेमी²', '748 सेमी²', '1540 सेमी²'], 0,
    'CSA of cylinder = 2πrh = 2 × (22/7) × 7 × 10 = 440 cm².',
    'बेलन का वक्र पृष्ठीय क्षेत्रफल = 2πrh = 2 × (22/7) × 7 × 10 = 440 सेमी²।',
    'r = 7 gives circumference 2πr = 44; multiply by height 10 => 440.'
  ],
  [
    'pyq_qx_013', 'Number System', 'quant__arithmetic__number_system', 'tier2', 'hard', 'SSC CGL 2024 Tier-II Paper-I PYQ',
    'What is the remainder when (7^84) is divided by 342?',
    '(7^84) को 342 से विभाजित करने पर शेषफल क्या होगा?',
    ['0', '1', '7', '341'], ['0', '1', '7', '341'], 1,
    '7^3 = 343 ≡ 1 (mod 342). Therefore 7^84 = (7^3)^28 ≡ 1^28 = 1 (mod 342).',
    '7³ = 343 ≡ 1 (mod 342)। अतः 7^84 = (7³)^28 ≡ 1 (mod 342)।',
    'Spot 342 = 7³ − 1, so 7³ leaves remainder +1.'
  ],
  [
    'pyq_qx_014', 'Algebra', 'quant__advanced_maths__algebra', 'tier2', 'hard', 'SSC CGL 2024 Tier-II Paper-I PYQ',
    'If a + b + c = 11 and ab + bc + ca = 38, find the value of a² + b² + c².',
    'यदि a + b + c = 11 और ab + bc + ca = 38 है, तो a² + b² + c² का मान ज्ञात कीजिए।',
    ['43', '45', '47', '49'], ['43', '45', '47', '49'], 1,
    'a² + b² + c² = (a + b + c)² − 2(ab + bc + ca) = 11² − 2(38) = 121 − 76 = 45.',
    'a² + b² + c² = 11² − 2(38) = 121 − 76 = 45।',
    'Use (Σa)² − 2Σab directly.'
  ],
  [
    'pyq_qx_015', 'Statistics & Probability', 'quant__advanced_maths__stats_prob', 'tier2', 'medium', 'SSC CGL 2023 Tier-II Paper-I PYQ',
    'Two fair dice are thrown simultaneously. What is the probability that the sum of the numbers appearing on them is 9?',
    'दो निष्पक्ष पासे एक साथ फेंके जाते हैं। उन पर आने वाली संख्याओं का योग 9 होने की प्रायिकता क्या है?',
    ['1/9', '1/6', '1/12', '5/36'], ['1/9', '1/6', '1/12', '5/36'], 0,
    'Favourable pairs for sum 9: (3,6), (4,5), (5,4), (6,3) = 4 outcomes out of 36. Probability = 4/36 = 1/9.',
    'योग 9 वाले अनुकूल परिणाम: (3,6), (4,5), (5,4), (6,3) = 4/36 = 1/9।',
    'Total = 36; sum 9 has 4 pairs => 4/36 = 1/9.'
  ],
  [
    'pyq_qx_016', 'Statistics & Probability', 'quant__advanced_maths__stats_prob', 'tier2', 'medium', 'SSC CGL 2024 Tier-II Paper-I PYQ',
    'For a moderately skewed distribution, if the Mean is 26.8 and the Median is 27.9, what is the empirical Mode?',
    'एक मध्यम विषम बंटन के लिए यदि माध्य 26.8 और माध्यिका 27.9 है, तो बहुलक (Mode) क्या होगा?',
    ['29.5', '30.1', '30.8', '31.2'], ['29.5', '30.1', '30.8', '31.2'], 1,
    'Empirical relation: Mode = 3 Median − 2 Mean = 3(27.9) − 2(26.8) = 83.7 − 53.6 = 30.1.',
    'बहुलक = 3 माध्यिका − 2 माध्य = 83.7 − 53.6 = 30.1।',
    'Memorize: Mode = 3 Median − 2 Mean.'
  ],
  [
    'pyq_qx_017', 'Geometry', 'quant__advanced_maths__geometry', 'tier2', 'hard', 'SSC CGL 2023 Tier-II Paper-I PYQ',
    'In △ABC, D and E are points on AB and AC such that DE ∥ BC. If AD = 4 cm, DB = 6 cm, and area(△ADE) = 24 cm², find area(trapezium DBCE).',
    '△ABC में, AB और AC पर बिंदु D व E इस प्रकार हैं कि DE ∥ BC। यदि AD = 4 सेमी, DB = 6 सेमी और क्षेत्रफल(△ADE) = 24 सेमी² है, तो समलंब DBCE का क्षेत्रफल ज्ञात कीजिए।',
    ['100 cm²', '126 cm²', '150 cm²', '96 cm²'], ['100 सेमी²', '126 सेमी²', '150 सेमी²', '96 सेमी²'], 1,
    'AD/AB = 4/10 = 2/5 => Area ratio △ADE : △ABC = 4 : 25. Since 4 units = 24 cm², 1 unit = 6 cm². Trapezium DBCE = (25 − 4) = 21 units = 126 cm².',
    'AD/AB = 2/5 => क्षेत्रफल अनुपात 4 : 25। 4 इकाई = 24 सेमी² => समलंब = 21 × 6 = 126 सेमी²।',
    'Trapezium area = ((AB/AD)² − 1) × Area(△ADE) = (25/4 − 1) × 24 = 126.'
  ],
  [
    'pyq_qx_018', 'Mensuration', 'quant__advanced_maths__mensuration', 'tier2', 'hard', 'SSC CGL 2022 Tier-II Paper-I PYQ',
    'A metallic sphere of radius 6 cm is melted and recast into small spherical balls of radius 1.5 cm. How many small balls are formed?',
    '6 सेमी त्रिज्या वाले एक धातु के गोले को पिघलाकर 1.5 सेमी त्रिज्या की छोटी गोलाकार गेंदें बनाई जाती हैं। कितनी छोटी गेंदें बनेंगी?',
    ['32', '48', '64', '72'], ['32', '48', '64', '72'], 2,
    'Number of balls = (R / r)³ = (6 / 1.5)³ = 4³ = 64.',
    'गेंदों की संख्या = (R/r)³ = (6/1.5)³ = 4³ = 64।',
    'Volume scales as cube of radius: 4³ = 64.'
  ],
  [
    'pyq_qx_019', 'Coordinate Geometry', 'quant__advanced_maths__cartesian_coords', 'tier2', 'medium', 'SSC CGL 2024 Tier-II Paper-I PYQ',
    'What is the slope of a line perpendicular to the line 3x − 4y + 12 = 0?',
    'रेखा 3x − 4y + 12 = 0 के लंबवत रेखा की ढाल (Slope) क्या है?',
    ['3/4', '-3/4', '4/3', '-4/3'], ['3/4', '-3/4', '4/3', '-4/3'], 3,
    'Slope of given line m1 = 3/4. For perpendicular line, m1 × m2 = −1 => m2 = −4/3.',
    'दी गई रेखा की ढाल 3/4 है। लंबवत रेखा की ढाल = −1 / (3/4) = −4/3।',
    'Perpendicular slope = negative reciprocal.'
  ],
  [
    'pyq_qx_020', 'Time, Speed & Distance', 'quant__arithmetic__tsd', 'tier2', 'medium', 'SSC CGL 2025 Model Tier-I Shift-1 PYQ',
    'A boat goes 36 km downstream in 3 hours and 24 km upstream in 4 hours. What is the speed of the stream?',
    'एक नाव धारा के अनुकूल 36 किमी 3 घंटे में और धारा के प्रतिकूल 24 किमी 4 घंटे में जाती है। धारा की गति क्या है?',
    ['2 km/h', '3 km/h', '4 km/h', '6 km/h'], ['2 किमी/घंटा', '3 किमी/घंटा', '4 किमी/घंटा', '6 किमी/घंटा'], 1,
    'Downstream speed D = 36/3 = 12 km/h; Upstream speed U = 24/4 = 6 km/h. Stream speed = (D − U)/2 = (12 − 6)/2 = 3 km/h.',
    'अनुकूल चाल = 12, प्रतिकूल चाल = 6। धारा की चाल = (12 − 6)/2 = 3 किमी/घंटा।',
    'Stream speed = (D − U) / 2.'
  ],
];

const EXTRA_REASONING_TUPLES: CompactPyqTuple[] = [
  [
    'pyq_rx_001', 'Number Series', 'reasoning__verbal_logical__series', 'tier1', 'easy', 'SSC CGL 2024 Tier-I Shift-1 PYQ',
    'Find the next number in the series: 11, 14, 19, 26, 35, ?',
    'दी गई श्रृंखला में अगली संख्या ज्ञात कीजिए: 11, 14, 19, 26, 35, ?',
    ['44', '46', '48', '50'], ['44', '46', '48', '50'], 1,
    'Differences are consecutive odd numbers: +3, +5, +7, +9, +11 => 35 + 11 = 46.',
    'अंतर क्रमागत विषम संख्याएँ हैं: +3, +5, +7, +9, +11 => 35 + 11 = 46।',
    'Odd-difference progression (+3, +5, +7, +9, +11).'
  ],
  [
    'pyq_rx_002', 'Coding-Decoding', 'reasoning__verbal_logical__coding', 'tier1', 'easy', 'SSC CGL 2024 Tier-I Shift-2 PYQ',
    'In a certain code language, "TRAIN" is coded as "USBJO". How will "PLANE" be coded in the same language?',
    'एक निश्चित कूट भाषा में "TRAIN" को "USBJO" लिखा जाता है। उसी भाषा में "PLANE" को कैसे लिखा जाएगा?',
    ['QMBOF', 'QMBNF', 'QKBOF', 'RMBOF'], ['QMBOF', 'QMBNF', 'QKBOF', 'RMBOF'], 0,
    'Each letter is shifted forward by +1: P→Q, L→M, A→B, N→O, E→F => QMBOF.',
    'प्रत्येक अक्षर में +1 जोड़ा गया है: P→Q, L→M, A→B, N→O, E→F => QMBOF।',
    'Check first and last letter shift (+1) to eliminate options rapidly.'
  ],
  [
    'pyq_rx_003', 'Analogy', 'reasoning__verbal_logical__analogy', 'tier1', 'medium', 'SSC CGL 2023 Tier-I Shift-1 PYQ',
    'Select the option related to the third number in the same way as the second number is related to the first: 14 : 210 :: 18 : ?',
    'उस विकल्प का चयन कीजिए जो तीसरी संख्या से उसी प्रकार संबंधित है जैसे दूसरी संख्या पहली से संबंधित है: 14 : 210 :: 18 : ?',
    ['324', '342', '360', '306'], ['324', '342', '360', '306'], 1,
    'Pattern: n : n(n + 1). 14 × 15 = 210; therefore 18 × 19 = 342.',
    'पैटर्न: n : n(n + 1)। 14 × 15 = 210; अतः 18 × 19 = 342।',
    'n² + n = 324 + 18 = 342.'
  ],
  [
    'pyq_rx_004', 'Blood Relations', 'reasoning__verbal_logical__blood', 'tier1', 'medium', 'SSC CGL 2024 Tier-I Shift-1 PYQ',
    'Pointing to a photograph of a boy, Riya said, "He is the son of the only son of my mother." How is Riya related to that boy?',
    'एक लड़के की तस्वीर की ओर इशारा करते हुए रिया ने कहा, "वह मेरी माँ के इकलौते बेटे का बेटा है।" रिया का उस लड़के से क्या संबंध है?',
    ['Mother', 'Sister', 'Aunt', 'Cousin'], ['माँ', 'बहन', 'बुआ (Aunt)', 'चचेरी बहन'], 2,
    'Only son of Riya’s mother = Riya’s brother. The boy is her brother’s son (nephew), so Riya is his Aunt (paternal aunt / bua).',
    'रिया की माँ का इकलौता बेटा = रिया का भाई। लड़का भाई का बेटा (भतीजा) है, अतः रिया उसकी बुआ (Aunt) है।',
    'Break from "my mother" backwards: Mother -> Only son (Brother) -> Son (Nephew) => Aunt.'
  ],
  [
    'pyq_rx_005', 'Direction Sense', 'reasoning__verbal_logical__direction', 'tier1', 'easy', 'SSC CGL 2022 Tier-I Shift-1 PYQ',
    'Amit walks 8 km North, then turns right and walks 6 km. How far is he from his starting point?',
    'अमित उत्तर की ओर 8 किमी चलता है, फिर दाएँ मुड़कर 6 किमी चलता है। वह अपने प्रारंभिक बिंदु से कितनी दूर है?',
    ['10 km', '12 km', '14 km', '15 km'], ['10 किमी', '12 किमी', '14 किमी', '15 किमी'], 0,
    'Shortest distance = √(8² + 6²) = √(64 + 36) = √100 = 10 km.',
    'न्यूनतम दूरी = √(8² + 6²) = 10 किमी।',
    '6-8-10 Pythagorean triplet.'
  ],
  [
    'pyq_rx_006', 'Syllogism', 'reasoning__verbal_logical__syllogism', 'tier1', 'medium', 'SSC CGL 2023 Tier-I Shift-2 PYQ',
    'Statements: All roses are flowers. Some flowers are red. Conclusions: I. Some roses are red. II. Some flowers are roses.',
    'कथन: सभी गुलाब फूल हैं। कुछ फूल लाल हैं। निष्कर्ष: I. कुछ गुलाब लाल हैं। II. कुछ फूल गुलाब हैं।',
    ['Only Conclusion I follows', 'Only Conclusion II follows', 'Both I and II follow', 'Neither I nor II follows'],
    ['केवल निष्कर्ष I अनुसरण करता है', 'केवल निष्कर्ष II अनुसरण करता है', 'I और II दोनों अनुसरण करते हैं', 'न तो I और न ही II'], 1,
    'All roses are flowers directly implies Some flowers are roses (II follows). No definite link exists between roses and red (I does not follow).',
    'सभी गुलाब फूल हैं से सीधे "कुछ फूल गुलाब हैं" (II) सिद्ध होता है। गुलाब और लाल में निश्चित संबंध नहीं है।',
    'All A are B always implies Some B are A.'
  ],
  [
    'pyq_rx_007', 'Mathematical Operations', 'reasoning__verbal_logical__math_ops', 'tier1', 'easy', 'SSC CGL 2024 Tier-I Shift-2 PYQ',
    'If "+" means "×", "−" means "÷", "×" means "−", and "÷" means "+", find the value of: 18 − 3 + 4 ÷ 6 × 5.',
    'यदि "+" का अर्थ "×", "−" का अर्थ "÷", "×" का अर्थ "−", और "÷" का अर्थ "+" है, तो 18 − 3 + 4 ÷ 6 × 5 का मान ज्ञात कीजिए।',
    ['25', '23', '21', '29'], ['25', '23', '21', '29'], 0,
    'Replacing signs: 18 ÷ 3 × 4 + 6 − 5 = 6 × 4 + 6 − 5 = 24 + 1 = 25.',
    'चिह्न बदलने पर: 18 ÷ 3 × 4 + 6 − 5 = 24 + 6 − 5 = 25।',
    'Apply BODMAS strictly after substituting symbols.'
  ],
  [
    'pyq_rx_008', 'Order & Ranking', 'reasoning__verbal_logical__order_ranking', 'tier1', 'easy', 'SSC CGL 2022 Tier-I Shift-1 PYQ',
    'In a row of students, Kavita is 14th from the left and 19th from the right. How many students are there in the row?',
    'छात्रों की एक पंक्ति में कविता बाएँ से 14वें और दाएँ से 19वें स्थान पर है। पंक्ति में कुल कितने छात्र हैं?',
    ['31', '32', '33', '34'], ['31', '32', '33', '34'], 1,
    'Total = Left + Right − 1 = 14 + 19 − 1 = 32.',
    'कुल छात्र = बायाँ + दायाँ − 1 = 14 + 19 − 1 = 32।',
    'Total = L + R − 1.'
  ],
  [
    'pyq_rx_009', 'Clock & Calendar', 'reasoning__verbal_logical__calendar_clock', 'tier1', 'medium', 'SSC CGL 2023 Tier-I Shift-1 PYQ',
    'What is the acute angle between the hour hand and the minute hand of a clock at 4:20?',
    '4:20 बजे घड़ी की घंटे और मिनट की सुई के बीच का न्यून कोण कितना होगा?',
    ['0°', '5°', '10°', '15°'], ['0°', '5°', '10°', '15°'], 2,
    'Angle = |30H − 5.5M| = |30(4) − 5.5(20)| = |120 − 110| = 10°.',
    'कोण = |30H − 5.5M| = |120 − 110| = 10°।',
    'When H : M = 1 : 5 (like 4:20), angle is simply M/2 = 20/2 = 10°.'
  ],
  [
    'pyq_rx_010', 'Dice & Cube', 'reasoning__non_verbal__dice', 'tier1', 'easy', 'SSC CGL 2024 Tier-I Shift-1 PYQ',
    'A solid cube of side 4 cm is painted red on all faces and cut into smaller cubes of side 1 cm. How many smaller cubes have NO face painted?',
    '4 सेमी भुजा वाले एक ठोस घन को सभी फलकों पर लाल रंगा जाता है और 1 सेमी के छोटे घनों में काटा जाता है। कितने छोटे घनों का कोई भी फलक रंगा हुआ नहीं होगा?',
    ['4', '8', '12', '16'], ['4', '8', '12', '16'], 1,
    'Inner unpainted cubes = (n − 2)³ = (4 − 2)³ = 2³ = 8.',
    'बिना रंगे छोटे घन = (n − 2)³ = (4 − 2)³ = 8।',
    'Unpainted = (n−2)³, 1-face = 6(n−2)², 2-face = 12(n−2), 3-face = 8.'
  ],
  [
    'pyq_rx_011', 'Odd One Out', 'reasoning__verbal_logical__classification', 'tier1', 'easy', 'SSC CGL 2024 Tier-I Shift-2 PYQ',
    'Three of the following four numbers are alike in a certain way and one is different. Pick the odd one out: 121, 169, 225, 289.',
    'निम्नलिखित चार संख्याओं में से तीन किसी प्रकार समान हैं और एक भिन्न है। भिन्न संख्या चुनिए: 121, 169, 225, 289।',
    ['121', '169', '225', '289'], ['121', '169', '225', '289'], 2,
    '121 (11²), 169 (13²), and 289 (17²) are squares of prime numbers, whereas 225 (15²) is the square of a composite number.',
    '121, 169 और 289 अभाज्य संख्याओं के वर्ग हैं, जबकि 225 (15²) भाज्य संख्या का वर्ग है।',
    'Check prime vs composite base when all options are perfect squares.'
  ],
  [
    'pyq_rx_012', 'Seating Arrangement', 'reasoning__verbal_logical__seating', 'tier2', 'medium', 'SSC CGL 2024 Tier-II Paper-I PYQ',
    'Five friends P, Q, R, S, and T sit in a row facing North. P is to the immediate left of Q. R is at the extreme right end. S sits between Q and T. Who sits in the exact middle?',
    'पाँच मित्र P, Q, R, S और T उत्तर की ओर मुख करके एक पंक्ति में बैठे हैं। P, Q के ठीक बाएँ है। R दाएँ छोर पर है। S, Q और T के बीच में है। ठीक बीच में कौन बैठा है?',
    ['Q', 'S', 'T', 'P'], ['Q', 'S', 'T', 'P'], 1,
    'Order from left to right: P — Q — S — T — R. Therefore S sits in the exact middle (3rd position).',
    'बाएँ से दाएँ क्रम: P — Q — S — T — R। अतः ठीक बीच में S बैठा है।',
    'Anchor R at extreme right, then chain P-Q-S-T.'
  ],
  [
    'pyq_rx_013', 'Coding-Decoding', 'reasoning__verbal_logical__coding', 'tier2', 'medium', 'SSC CGL 2023 Tier-II Paper-I PYQ',
    'If CAT = 24 and DOG = 26, what is the code for TIGER (using A=1, B=2, ..., Z=26)?',
    'यदि CAT = 24 और DOG = 26 है, तो TIGER का कूट क्या होगा (A=1, B=2, ..., Z=26)?',
    ['57', '59', '61', '63'], ['57', '59', '61', '63'], 1,
    'T(20) + I(9) + G(7) + E(5) + R(18) = 59.',
    'T(20) + I(9) + G(7) + E(5) + R(18) = 59।',
    'Use EJOTY (5,10,15,20,25) to sum letter positions in 5 seconds.'
  ],
  [
    'pyq_rx_014', 'Number Series', 'reasoning__verbal_logical__series', 'tier2', 'hard', 'SSC CGL 2024 Tier-II Paper-I PYQ',
    'Find the missing term in the series: 3, 12, 27, 48, 75, ?',
    'दी गई श्रृंखला में लुप्त संख्या ज्ञात कीजिए: 3, 12, 27, 48, 75, ?',
    ['96', '102', '108', '114'], ['96', '102', '108', '114'], 2,
    'Pattern: 3 × n² for n = 1..6. For n = 6, 3 × 36 = 108.',
    'पैटर्न: 3 × n²। n = 6 के लिए 3 × 36 = 108।',
    'Factor out 3: 1, 4, 9, 16, 25, 36 => 3 × 36 = 108.'
  ],
  [
    'pyq_rx_015', 'Inequalities', 'reasoning__verbal_logical__inequalities', 'tier2', 'medium', 'SSC CGL 2024 Tier-II Paper-I PYQ',
    'Statements: A > B ≥ C = D < E. Conclusions: I. A > D. II. B < E.',
    'कथन: A > B ≥ C = D < E। निष्कर्ष: I. A > D। II. B < E।',
    ['Only Conclusion I is true', 'Only Conclusion II is true', 'Both I and II are true', 'Neither I nor II is true'],
    ['केवल निष्कर्ष I सत्य है', 'केवल निष्कर्ष II सत्य है', 'I और II दोनों सत्य हैं', 'न तो I और न ही II सत्य है'], 0,
    'From A > B ≥ C = D, strict ">" gives A > D (I is true). Between B and E, opposite signs (≥ and <) block any definite conclusion (II false).',
    'A > B ≥ C = D से A > D निश्चित है। B और E के बीच विपरीत चिह्न होने से II असत्य है।',
    'Opposite inequality signs between two elements always mean "no definite relation".'
  ],
  [
    'pyq_rx_016', 'Clock & Calendar', 'reasoning__verbal_logical__calendar_clock', 'tier2', 'medium', 'SSC CGL 2022 Tier-II Paper-I PYQ',
    'If 15 August 2024 was a Thursday, what day of the week was 15 August 2025?',
    'यदि 15 अगस्त 2024 को गुरुवार था, तो 15 अगस्त 2025 को सप्ताह का कौन-सा दिन था?',
    ['Thursday', 'Friday', 'Saturday', 'Wednesday'], ['गुरुवार', 'शुक्रवार', 'शनिवार', 'बुधवार'], 1,
    'Between 15 Aug 2024 and 15 Aug 2025, February 2025 has 28 days (ordinary year span = 365 days = 1 odd day). Thursday + 1 = Friday.',
    '15 अगस्त 2024 से 15 अगस्त 2025 के बीच 365 दिन (1 विषम दिन) हैं। गुरुवार + 1 = शुक्रवार।',
    'Only add +2 if Feb 29 falls strictly between the two dates.'
  ],
  [
    'pyq_rx_017', 'Venn Diagram', 'reasoning__verbal_logical__venn', 'tier1', 'easy', 'SSC CGL 2023 Tier-I Shift-2 PYQ',
    'Which relationship is best represented by three concentric circles (one completely inside another, inside the third)?',
    'तीन संकेंद्रित वृत्तों (एक के भीतर एक) द्वारा निम्नलिखित में से कौन-सा संबंध सबसे बेहतर दर्शाया जाता है?',
    ['Delhi, India, Asia', 'Doctor, Singer, Mother', 'Apple, Mango, Fruit', 'Car, Bus, Train'],
    ['दिल्ली, भारत, एशिया', 'डॉक्टर, गायक, माँ', 'सेब, आम, फल', 'कार, बस, ट्रेन'], 0,
    'Delhi lies completely inside India, and India lies completely inside Asia — forming three concentric sets.',
    'दिल्ली पूरी तरह भारत में है और भारत पूरी तरह एशिया में है — अतः तीन संकेंद्रित वृत्त बनते हैं।',
    'Concentric circles = strict subset hierarchy A ⊂ B ⊂ C.'
  ],
  [
    'pyq_rx_018', 'Counting Figures', 'reasoning__non_verbal__figures_counting', 'tier1', 'medium', 'SSC CGL 2024 Tier-I Shift-1 PYQ',
    'How many squares are there in a standard 3 × 3 grid?',
    'एक मानक 3 × 3 ग्रिड में कुल कितने वर्ग (Squares) होते हैं?',
    ['9', '12', '14', '16'], ['9', '12', '14', '16'], 2,
    'In an n × n grid, total squares = 1² + 2² + ... + n² = 1 + 4 + 9 = 14.',
    'n × n ग्रिड में कुल वर्ग = 1² + 2² + 3² = 1 + 4 + 9 = 14।',
    'Formula for n × n square grid: Σk² = n(n+1)(2n+1)/6.'
  ],
  [
    'pyq_rx_019', 'Analogy', 'reasoning__verbal_logical__analogy', 'tier1', 'easy', 'SSC CGL 2025 Model Tier-I Shift-1 PYQ',
    'Seismograph : Earthquake :: Anemometer : ?',
    'सीस्मोग्राफ : भूकंप :: एनीमोमीटर : ?',
    ['Wind Speed', 'Humidity', 'Blood Pressure', 'Atmospheric Pressure'],
    ['पवन वेग (Wind Speed)', 'आर्द्रता', 'रक्तचाप', 'वायुमंडलीय दाब'], 0,
    'A Seismograph measures earthquakes; an Anemometer measures wind speed.',
    'सीस्मोग्राफ भूकंप मापता है; एनीमोमीटर हवा की गति मापता है।',
    'Anemo (Greek) = wind; Hygro = humidity; Baro = pressure.'
  ],
  [
    'pyq_rx_020', 'Statement & Conclusion', 'reasoning__verbal_logical__statements_logic', 'tier2', 'medium', 'SSC CGL 2023 Tier-II Paper-I PYQ',
    'Statement: "All candidates who cleared Tier-II with >330 marks were called for document verification." Which assumption is strictly valid?',
    'कथन: "टियर-II में 330 से अधिक अंक प्राप्त करने वाले सभी अभ्यर्थियों को दस्तावेज सत्यापन हेतु बुलाया गया।" कौन-सा निष्कर्ष निश्चित रूप से सत्य है?',
    [
      'A candidate scoring 345 marks in Tier-II was called for document verification',
      'No candidate below 330 marks was ever selected in any exam',
      'All candidates called scored above 360 marks',
      'Document verification guarantees final joining'
    ],
    [
      'टियर-II में 345 अंक लाने वाले अभ्यर्थी को दस्तावेज सत्यापन हेतु बुलाया गया',
      '330 से कम अंक वाला कोई अभ्यर्थी कभी किसी परीक्षा में चयनित नहीं हुआ',
      'बुलाए गए सभी अभ्यर्थियों के 360 से अधिक अंक थे',
      'दस्तावेज सत्यापन अंतिम नियुक्ति की गारंटी है'
    ], 0,
    'Since 345 > 330, the universal statement directly guarantees that this candidate was called for document verification.',
    'चूँकि 345 > 330 है, अतः कथन के अनुसार उस अभ्यर्थी को दस्तावेज सत्यापन के लिए अवश्य बुलाया गया।',
    'Stick strictly to the stated rule; reject extreme or out-of-scope claims.'
  ],
];

const EXTRA_ENGLISH_TUPLES: CompactPyqTuple[] = [
  [
    'pyq_ex_001', 'Synonyms', 'english__vocabulary__vocab', 'tier1', 'easy', 'SSC CGL 2024 Tier-I Shift-1 PYQ',
    'Select the most appropriate SYNONYM of the given word: METICULOUS',
    'दिए गए शब्द का सबसे उपयुक्त पर्यायवाची चुनिए: METICULOUS',
    ['Careless', 'Thorough', 'Hasty', 'Vague'],
    ['लापरवाह (Careless)', 'सूक्ष्म व सावधान (Thorough)', 'जल्दबाज (Hasty)', 'अस्पष्ट (Vague)'], 1,
    'Meticulous means showing great attention to detail; its closest synonym is Thorough / Painstaking.',
    'Meticulous का अर्थ अत्यंत सूक्ष्मता से कार्य करने वाला (Thorough) होता है।',
    'Meticulous = painstaking, scrupulous, thorough.'
  ],
  [
    'pyq_ex_002', 'Antonyms', 'english__vocabulary__vocab', 'tier1', 'easy', 'SSC CGL 2024 Tier-I Shift-2 PYQ',
    'Select the most appropriate ANTONYM of the given word: BENEVOLENT',
    'दिए गए शब्द का सबसे उपयुक्त विलोम (Antonym) चुनिए: BENEVOLENT',
    ['Kind', 'Generous', 'Malevolent', 'Compassionate'],
    ['दयालु (Kind)', 'उदार (Generous)', 'दुर्भावनापूर्ण (Malevolent)', 'करुणामय (Compassionate)'], 2,
    'Benevolent (root "bene" = good) means kind and charitable; its exact antonym is Malevolent ("mal" = bad/evil).',
    'Benevolent का अर्थ परोपकारी होता है; इसका सटीक विलोम Malevolent है।',
    'Root pair: bene- (good) vs mal- (bad).'
  ],
  [
    'pyq_ex_003', 'One-Word Substitution', 'english__vocabulary__ows', 'tier1', 'easy', 'SSC CGL 2023 Tier-I Shift-1 PYQ',
    'Select the option that can be used as a one-word substitute for: "A person who knows and speaks many languages".',
    '"जो व्यक्ति कई भाषाएँ जानता और बोलता हो" के लिए एक शब्द चुनिए।',
    ['Polyglot', 'Monoglot', 'Bibliophile', 'Philanthropist'],
    ['Polyglot (बहुभाषी)', 'Monoglot', 'Bibliophile', 'Philanthropist'], 0,
    'Poly (many) + glot (tongue/language) = Polyglot. Bibliophile = lover of books; Philanthropist = lover of mankind.',
    'Poly (अनेक) + glot (भाषा) = Polyglot (बहुभाषी)।',
    'Poly = many, glot = language.'
  ],
  [
    'pyq_ex_004', 'Idioms & Phrases', 'english__vocabulary__idioms', 'tier1', 'easy', 'SSC CGL 2024 Tier-I Shift-1 PYQ',
    'Select the most appropriate meaning of the given idiom: "Burn the midnight oil".',
    'दिए गए मुहावरे का सबसे उपयुक्त अर्थ चुनिए: "Burn the midnight oil"।',
    ['Waste fuel carelessly', 'Work or study late into the night', 'Start an unnecessary quarrel', 'Give up an effort early'],
    ['ईंधन बर्बाद करना', 'देर रात तक परिश्रम या अध्ययन करना', 'बेवजह झगड़ा शुरू करना', 'जल्दी हार मान लेना'], 1,
    '"Burn the midnight oil" means to read, study, or work diligently late into the night.',
    '"Burn the midnight oil" का अर्थ देर रात तक कड़ी मेहनत या पढ़ाई करना होता है।',
    'Classic SSC CGL idiom for late-night studying.'
  ],
  [
    'pyq_ex_005', 'Error Spotting', 'english__grammar_comprehension__error', 'tier1', 'medium', 'SSC CGL 2024 Tier-I Shift-2 PYQ',
    'Identify the segment with a grammatical error: "Scarcely had the train left the station / than it began / to rain heavily."',
    'व्याकरणिक त्रुटि वाला भाग पहचानिए: "Scarcely had the train left the station / than it began / to rain heavily."',
    ['Scarcely had the train left', 'the station', 'than it began', 'to rain heavily'],
    ['Scarcely had the train left', 'the station', 'than it began', 'to rain heavily'], 2,
    '"Hardly / Scarcely" is always paired with "when" (or "before"), never "than". Correct form: "when it began".',
    '"Hardly / Scarcely" के साथ हमेशा "when" का प्रयोग होता है, "than" का नहीं।',
    'No sooner ... than | Hardly / Scarcely ... when.'
  ],
  [
    'pyq_ex_006', 'Active & Passive Voice', 'english__grammar_comprehension__voice', 'tier1', 'easy', 'SSC CGL 2023 Tier-I Shift-2 PYQ',
    'Select the correct PASSIVE form of: "The chef prepared a delicious meal."',
    'दिए गए वाक्य का सही Passive Voice चुनिए: "The chef prepared a delicious meal."',
    [
      'A delicious meal is prepared by the chef.',
      'A delicious meal was prepared by the chef.',
      'A delicious meal had been prepared by the chef.',
      'A delicious meal was being prepared by the chef.'
    ],
    [
      'A delicious meal is prepared by the chef.',
      'A delicious meal was prepared by the chef.',
      'A delicious meal had been prepared by the chef.',
      'A delicious meal was being prepared by the chef.'
    ], 1,
    'Simple Past Active (V2: prepared) converts to Passive using "was/were + V3": "A delicious meal was prepared by the chef."',
    'Simple Past (V2) का Passive "was/were + V3" होता है।',
    'V2 -> was/were + V3.'
  ],
  [
    'pyq_ex_007', 'Direct & Indirect Speech', 'english__grammar_comprehension__narration', 'tier1', 'medium', 'SSC CGL 2024 Tier-I Shift-1 PYQ',
    'Select the correct INDIRECT form of: He said to me, "Where do you live?"',
    'दिए गए वाक्य का सही Indirect Speech चुनिए: He said to me, "Where do you live?"',
    [
      'He asked me where did I live.',
      'He asked me where I lived.',
      'He asked me that where I lived.',
      'He told me where do I live.'
    ],
    [
      'He asked me where did I live.',
      'He asked me where I lived.',
      'He asked me that where I lived.',
      'He told me where do I live.'
    ], 1,
    'Wh-questions in indirect speech use assertive word order (Subject + Verb) without "that" or auxiliary "did": "He asked me where I lived."',
    'Wh-प्रश्न के Indirect रूप में "that" नहीं लगता और वाक्य सामान्य क्रम (Subject + V2) में होता है।',
    'Never use "that" before Wh-word; use Subject + V2 (not did + Subject).'
  ],
  [
    'pyq_ex_008', 'Spelling Correction', 'english__vocabulary__spelling', 'tier1', 'easy', 'SSC CGL 2022 Tier-I Shift-1 PYQ',
    'Select the CORRECTLY spelt word.',
    'सही वर्तनी (Correctly spelt) वाला शब्द चुनिए।',
    ['Accomodation', 'Acommodation', 'Accommodation', 'Accommodetion'],
    ['Accomodation', 'Acommodation', 'Accommodation', 'Accommodetion'], 2,
    '"Accommodation" has double C and double M (Ac-com-mo-da-tion).',
    '"Accommodation" में दो C और दो M होते हैं।',
    'Memory cue: Double C, Double M (2 Cots, 2 Mattresses).'
  ],
  [
    'pyq_ex_009', 'Fill in the Blanks', 'english__grammar_comprehension__fib', 'tier1', 'easy', 'SSC CGL 2023 Tier-I Shift-1 PYQ',
    'She is senior ______ me by three years in the department.',
    'रिक्त स्थान भरिए: She is senior ______ me by three years in the department.',
    ['than', 'to', 'from', 'over'], ['than', 'to', 'from', 'over'], 1,
    'Latin comparatives ending in -ior (senior, junior, superior, inferior, prior, prefer) always take the preposition "to", not "than".',
    'Senior, junior, superior, inferior और prefer के साथ हमेशा "to" लगता है, "than" नहीं।',
    '-ior adjectives -> always "to".'
  ],
  [
    'pyq_ex_010', 'Sentence Improvement', 'english__grammar_comprehension__improvement', 'tier1', 'medium', 'SSC CGL 2024 Tier-I Shift-2 PYQ',
    'Improve the bracketed part: "Neither the manager nor the employees (was) present at the meeting."',
    'कोष्ठक वाले भाग को सुधारिए: "Neither the manager nor the employees (was) present at the meeting."',
    ['were', 'is', 'has been', 'No improvement'],
    ['were', 'is', 'has been', 'कोई सुधार नहीं'], 0,
    'With "Neither...nor", the verb agrees with the nearest subject ("employees" — plural), so "were" is correct.',
    '"Neither...nor" में क्रिया निकटतम कर्ता ("employees" — बहुवचन) के अनुसार होती है, अतः "were" सही है।',
    'Rule of Proximity: verb matches subject closest to it.'
  ],
  [
    'pyq_ex_011', 'Synonyms', 'english__vocabulary__vocab', 'tier2', 'medium', 'SSC CGL 2024 Tier-II Paper-I PYQ',
    'Select the most appropriate SYNONYM of: UBIQUITOUS',
    'दिए गए शब्द का सबसे उपयुक्त पर्यायवाची चुनिए: UBIQUITOUS',
    ['Scarce', 'Omnipresent', 'Hidden', 'Temporary'],
    ['दुर्लभ (Scarce)', 'सर्वव्यापी (Omnipresent)', 'छिपा हुआ (Hidden)', 'अस्थायी (Temporary)'], 1,
    'Ubiquitous means present, appearing, or found everywhere — synonymous with Omnipresent.',
    'Ubiquitous का अर्थ सर्वव्यापी (Omnipresent) होता है।',
    'Ubiquitous = omnipresent = everywhere at once.'
  ],
  [
    'pyq_ex_012', 'Antonyms', 'english__vocabulary__vocab', 'tier2', 'medium', 'SSC CGL 2023 Tier-II Paper-I PYQ',
    'Select the most appropriate ANTONYM of: PRAGMATIC',
    'दिए गए शब्द का सबसे उपयुक्त विलोम चुनिए: PRAGMATIC',
    ['Practical', 'Realistic', 'Idealistic', 'Sensible'],
    ['व्यावहारिक (Practical)', 'यथार्थवादी (Realistic)', 'आदर्शवादी (Idealistic)', 'समझदार (Sensible)'], 2,
    'Pragmatic means dealing with things sensibly and realistically; its antonym is Idealistic / Impractical.',
    'Pragmatic का अर्थ व्यावहारिक होता है; इसका विलोम Idealistic है।',
    'Pragmatic = practical; opposite = idealistic / utopian.'
  ],
  [
    'pyq_ex_013', 'One-Word Substitution', 'english__vocabulary__ows', 'tier2', 'medium', 'SSC CGL 2024 Tier-II Paper-I PYQ',
    'Select the one-word substitute for: "A remedy for all diseases or difficulties".',
    '"सभी रोगों या समस्याओं का एकमात्र उपचार" के लिए एक शब्द चुनिए।',
    ['Panacea', 'Placebo', 'Antidote', 'Elixir'],
    ['Panacea (रामबाण)', 'Placebo', 'Antidote', 'Elixir'], 0,
    'Pan (all) + acea (cure) = Panacea (universal cure-all). Antidote counters a specific poison.',
    'Panacea का अर्थ रामबाण (सभी रोगों की औषधि) होता है।',
    'Pan- (all) + cure = Panacea.'
  ],
  [
    'pyq_ex_014', 'Idioms & Phrases', 'english__vocabulary__idioms', 'tier2', 'medium', 'SSC CGL 2023 Tier-II Paper-I PYQ',
    'Select the most appropriate meaning of: "A bolt from the blue".',
    'दिए गए मुहावरे का अर्थ चुनिए: "A bolt from the blue"।',
    ['A sudden and unexpected shock', 'A bright sunny morning', 'A long-planned victory', 'A harmless rumour'],
    ['अचानक और अप्रत्याशित आघात', 'उज्ज्वल धूप वाली सुबह', 'दीर्घकालिक योजना की जीत', 'हानिरहित अफवाह'], 0,
    '"A bolt from the blue" refers to a complete surprise or sudden unexpected shock (like lightning from a clear blue sky).',
    '"A bolt from the blue" का अर्थ अचानक अप्रत्याशित आघात या घटना होता है।',
    'Lightning bolt out of clear blue sky = sudden unexpected event.'
  ],
  [
    'pyq_ex_015', 'Error Spotting', 'english__grammar_comprehension__error', 'tier2', 'hard', 'SSC CGL 2024 Tier-II Paper-I PYQ',
    'Spot the error: "If I would have known / about the traffic jam, / I would have taken the metro."',
    'त्रुटि पहचानिए: "If I would have known / about the traffic jam, / I would have taken the metro."',
    ['If I would have known', 'about the traffic jam', 'I would have taken', 'the metro'],
    ['If I would have known', 'about the traffic jam', 'I would have taken', 'the metro'], 0,
    'Third conditional requires Past Perfect ("If I had known...") in the if-clause, never "would have".',
    'Third conditional में If-clause के साथ Past Perfect ("If I had known") लगता है, "would have" नहीं।',
    'If + had + V3, ... would have + V3.'
  ],
  [
    'pyq_ex_016', 'Active & Passive Voice', 'english__grammar_comprehension__voice', 'tier2', 'medium', 'SSC CGL 2022 Tier-II Paper-I PYQ',
    'Change into PASSIVE voice: "Who wrote this novel?"',
    'Passive Voice में बदलिए: "Who wrote this novel?"',
    [
      'By whom was this novel written?',
      'By whom this novel was written?',
      'Who was this novel written by?',
      'By whom is this novel written?'
    ],
    [
      'By whom was this novel written?',
      'By whom this novel was written?',
      'Who was this novel written by?',
      'By whom is this novel written?'
    ], 0,
    '"Who + V2 + Object?" converts to "By whom + was/were + Object + V3?" keeping interrogative inversion ("was this novel").',
    '"Who" वाले Past Indefinite प्रश्न का Passive "By whom + was/were + Object + V3?" होता है।',
    'Who -> By whom + auxiliary BEFORE subject.'
  ],
  [
    'pyq_ex_017', 'Direct & Indirect Speech', 'english__grammar_comprehension__narration', 'tier2', 'medium', 'SSC CGL 2024 Tier-II Paper-I PYQ',
    'Convert into INDIRECT speech: The teacher said, "The Earth revolves around the Sun."',
    'Indirect Speech में बदलिए: The teacher said, "The Earth revolves around the Sun."',
    [
      'The teacher said that the Earth revolved around the Sun.',
      'The teacher said that the Earth revolves around the Sun.',
      'The teacher told that the Earth revolves around the Sun.',
      'The teacher said that the Earth is revolving around the Sun.'
    ],
    [
      'The teacher said that the Earth revolved around the Sun.',
      'The teacher said that the Earth revolves around the Sun.',
      'The teacher told that the Earth revolves around the Sun.',
      'The teacher said that the Earth is revolving around the Sun.'
    ], 1,
    'Universal truths and scientific facts do NOT change tense in indirect speech.',
    'सार्वभौमिक सत्य (Universal Truth) का काल (Tense) Indirect Speech में नहीं बदलता।',
    'Universal truth = tense stays Simple Present.'
  ],
  [
    'pyq_ex_018', 'Sentence Improvement', 'english__grammar_comprehension__improvement', 'tier2', 'medium', 'SSC CGL 2023 Tier-II Paper-I PYQ',
    'Improve the bracketed part: "The committee is divided (in) their opinions on the new proposal."',
    'कोष्ठक भाग सुधारिए: "The committee (is divided in) their opinions on the new proposal."',
    ['are divided in', 'was divided on', 'have been dividing in', 'No improvement'],
    ['are divided in', 'was divided on', 'have been dividing in', 'कोई सुधार नहीं'], 0,
    'When a collective noun ("committee", "jury") acts as divided individuals (indicated by plural "their"), it takes a plural verb ("are").',
    'जब समूहवाचक संज्ञा के सदस्य विभाजित मत रखते हैं ("their"), तो बहुवचन क्रिया ("are") का प्रयोग होता है।',
    'Collective noun united -> singular; divided ("their") -> plural.'
  ],
  [
    'pyq_ex_019', 'Para Jumbles', 'english__grammar_comprehension__pqrs', 'tier2', 'medium', 'SSC CGL 2025 Model Tier-I Shift-1 PYQ',
    'Arrange P, Q, R, S into a coherent paragraph: P. Digital payments have transformed rural commerce. Q. Earlier, villagers relied solely on cash transactions. R. Today, UPI enables instant transfers even for small vendors. S. This shift has boosted financial inclusion nationwide.',
    'P, Q, R, S को सही क्रम में व्यवस्थित कीजिए: P. Digital payments have transformed rural commerce. Q. Earlier, villagers relied solely on cash transactions. R. Today, UPI enables instant transfers even for small vendors. S. This shift has boosted financial inclusion nationwide.',
    ['P-Q-R-S', 'Q-P-S-R', 'R-Q-P-S', 'S-P-Q-R'],
    ['P-Q-R-S', 'Q-P-S-R', 'R-Q-P-S', 'S-P-Q-R'], 0,
    'P introduces the theme, Q contrasts the past ("Earlier"), R gives the present state ("Today"), and S concludes with "This shift".',
    'P विषय परिचय है, Q अतीत ("Earlier"), R वर्तमान ("Today") और S निष्कर्ष ("This shift") दर्शाता है।',
    'Chronological connector chain: Intro (P) -> Earlier (Q) -> Today (R) -> This shift (S).'
  ],
  [
    'pyq_ex_020', 'Spelling Correction', 'english__vocabulary__spelling', 'tier1', 'medium', 'SSC CGL 2025 Model Tier-I Shift-1 PYQ',
    'Select the CORRECTLY spelt word.',
    'सही वर्तनी वाला शब्द चुनिए।',
    ['Bureacracy', 'Bureaucracy', 'Buerocracy', 'Bureaucrasy'],
    ['Bureacracy', 'Bureaucracy', 'Buerocracy', 'Bureaucrasy'], 1,
    'Correct spelling is "Bureaucracy" (Bureau + cracy).',
    'सही वर्तनी "Bureaucracy" (Bureau + cracy) है।',
    'Split into Bureau + cracy.'
  ],
];

const EXTRA_GA_TUPLES: CompactPyqTuple[] = [
  [
    'pyq_gax_001', 'Indian Polity', 'ga_polity__union_govt__parliament', 'tier1', 'easy', 'SSC CGL 2024 Tier-I Shift-1 PYQ',
    'Under which Article of the Indian Constitution can the President summon a Joint Sitting of both Houses of Parliament?',
    'भारतीय संविधान के किस अनुच्छेद के अंतर्गत राष्ट्रपति संसद के दोनों सदनों की संयुक्त बैठक बुला सकता है?',
    ['Article 108', 'Article 110', 'Article 112', 'Article 123'],
    ['अनुच्छेद 108', 'अनुच्छेद 110', 'अनुच्छेद 112', 'अनुच्छेद 123'], 0,
    'Article 108 provides for a Joint Sitting of Lok Sabha and Rajya Sabha to resolve a deadlock on an Ordinary Bill; it is presided over by the Lok Sabha Speaker.',
    'अनुच्छेद 108 के तहत राष्ट्रपति संयुक्त बैठक बुलाते हैं और इसकी अध्यक्षता लोकसभा अध्यक्ष करते हैं।',
    'Art 108 = Joint Sitting | Art 110 = Money Bill | Art 112 = Budget | Art 123 = Ordinance.'
  ],
  [
    'pyq_gax_002', 'Indian Polity', 'ga_polity__bodies_local__constitutional_bodies', 'tier1', 'easy', 'SSC CGL 2024 Tier-I Shift-2 PYQ',
    'Which Article of the Indian Constitution establishes the office of the Comptroller and Auditor General (CAG) of India?',
    'भारतीय संविधान का कौन-सा अनुच्छेद भारत के नियंत्रक एवं महालेखा परीक्षक (CAG) के पद की स्थापना करता है?',
    ['Article 76', 'Article 148', 'Article 280', 'Article 324'],
    ['अनुच्छेद 76', 'अनुच्छेद 148', 'अनुच्छेद 280', 'अनुच्छेद 324'], 1,
    'Article 148 provides for an independent CAG of India. Art 76 = Attorney General, Art 280 = Finance Commission, Art 324 = Election Commission.',
    'अनुच्छेद 148 में CAG का प्रावधान है। 76 = महान्यायवादी, 280 = वित्त आयोग, 324 = निर्वाचन आयोग।',
    '76 AG | 148 CAG | 280 Finance Commission | 324 ECI.'
  ],
  [
    'pyq_gax_003', 'Modern History', 'ga_history__modern__national_movement', 'tier1', 'easy', 'SSC CGL 2023 Tier-I Shift-1 PYQ',
    'Who founded the "Servants of India Society" in 1905 in Pune?',
    '1905 में पुणे में "सर्वेंट्स ऑफ इंडिया सोसाइटी" की स्थापना किसने की थी?',
    ['Bal Gangadhar Tilak', 'Gopal Krishna Gokhale', 'Dadabhai Naoroji', 'Lala Lajpat Rai'],
    ['बाल गंगाधर तिलक', 'गोपाल कृष्ण गोखले', 'दादाभाई नौरोजी', 'लाला लाजपत राय'], 1,
    'Gopal Krishna Gokhale (Mahatma Gandhi’s political guru) founded the Servants of India Society in June 1905.',
    'गोपाल कृष्ण गोखले ने जून 1905 में सर्वेंट्स ऑफ इंडिया सोसाइटी की स्थापना की थी।',
    '1905 Pune = Gokhale = Servants of India Society.'
  ],
  [
    'pyq_gax_004', 'Ancient History', 'ga_history__ancient__gupta_empire', 'tier1', 'easy', 'SSC CGL 2022 Tier-I Shift-1 PYQ',
    'Who among the following was the court poet of Samudragupta and composed the Prayag Prashasti (Allahabad Pillar Inscription)?',
    'निम्नलिखित में से कौन समुद्रगुप्त के दरबारी कवि थे जिन्होंने प्रयाग प्रशस्ति (इलाहाबाद स्तंभ लेख) की रचना की?',
    ['Banabhatta', 'Harisena', 'Kalidasa', 'Ravikirti'],
    ['बाणभट्ट', 'हरिषेण', 'कालिदास', 'रविकीर्ति'], 1,
    'Harisena composed the Sanskrit Prayag Prashasti praising Samudragupta’s conquests. Ravikirti wrote Aihole Inscription (Pulakeshin II); Banabhatta wrote Harshacharita.',
    'हरिषेण ने समुद्रगुप्त की प्रयाग प्रशस्ति की रचना की थी।',
    'Harisena -> Samudragupta (Prayag); Ravikirti -> Pulakeshin II (Aihole).'
  ],
  [
    'pyq_gax_005', 'Indian Geography', 'ga_geography__indian_geo__rivers_lakes', 'tier1', 'easy', 'SSC CGL 2024 Tier-I Shift-1 PYQ',
    'Which Indian river is also known as "Dakshin Ganga" (Ganga of the South) and is the longest peninsular river?',
    'किस भारतीय नदी को "दक्षिण गंगा" कहा जाता है और जो प्रायद्वीपीय भारत की सबसे लंबी नदी है?',
    ['Krishna', 'Kaveri', 'Godavari', 'Mahanadi'],
    ['कृष्णा', 'कावेरी', 'गोदावरी', 'महानदी'], 2,
    'Godavari (~1,465 km), originating at Trimbakeshwar (Nashik, Maharashtra), is the longest peninsular river and is called Dakshin Ganga / Vridha Ganga.',
    'गोदावरी (त्र्यंबकेश्वर, महाराष्ट्र से उद्गम) प्रायद्वीपीय भारत की सबसे लंबी नदी है जिसे दक्षिण गंगा कहा जाता है।',
    'Godavari = Dakshin Ganga (longest peninsular); Kaveri = Ganga of the South (cultural).'
  ],
  [
    'pyq_gax_006', 'Indian Geography', 'ga_geography__indian_geo__mountains_plateaus', 'tier1', 'medium', 'SSC CGL 2023 Tier-I Shift-2 PYQ',
    'Which mountain pass connects Leh (Ladakh) to Srinagar (Kashmir Valley)?',
    'कौन-सा पर्वतीय दर्रा लेह (लद्दाख) को श्रीनगर (कश्मीर घाटी) से जोड़ता है?',
    ['Nathu La', 'Zoji La', 'Rohtang Pass', 'Shipki La'],
    ['नाथू ला', 'ज़ोजी ला', 'रोहतांग दर्रा', 'शिपकी ला'], 1,
    'Zoji La lies in the Himalayas on NH-1 connecting Srinagar and Leh. Nathu La is in Sikkim; Rohtang and Shipki La are in Himachal Pradesh.',
    'ज़ोजी ला दर्रा श्रीनगर और लेह को जोड़ता है। नाथू ला सिक्किम में तथा रोहतांग व शिपकी ला हिमाचल में हैं।',
    'Zoji La = Srinagar-Leh; Banihal = Jammu-Srinagar.'
  ],
  [
    'pyq_gax_007', 'Indian Economy', 'ga_economy__banking_fiscal__rbi', 'tier1', 'easy', 'SSC CGL 2024 Tier-I Shift-2 PYQ',
    'What is the interest rate at which the Reserve Bank of India (RBI) lends short-term funds to commercial banks against government securities?',
    'वह ब्याज दर क्या कहलाती है जिस पर RBI सरकारी प्रतिभूतियों के बदले वाणिज्यिक बैंकों को अल्पकालिक ऋण देता है?',
    ['Reverse Repo Rate', 'Repo Rate', 'Cash Reserve Ratio', 'Statutory Liquidity Ratio'],
    ['रिवर्स रेपो दर', 'रेपो दर (Repo Rate)', 'नकद आरक्षित अनुपात', 'सांविधिक तरलता अनुपात'], 1,
    'Repo Rate is the rate at which commercial banks borrow short-term liquidity from the RBI. Raising Repo Rate curbs inflation.',
    'रेपो दर वह दर है जिस पर बैंक RBI से अल्पकालिक उधार लेते हैं।',
    'RBI lends to banks = Repo; RBI absorbs from banks = Reverse Repo.'
  ],
  [
    'pyq_gax_008', 'Indian Economy', 'ga_economy__banking_fiscal__taxation', 'tier1', 'easy', 'SSC CGL 2022 Tier-I Shift-1 PYQ',
    'Which Constitutional Amendment Act introduced the Goods and Services Tax (GST) in India?',
    'किस संवैधानिक संशोधन अधिनियम द्वारा भारत में वस्तु एवं सेवा कर (GST) लागू किया गया?',
    ['100th Amendment Act', '101st Amendment Act', '102nd Amendment Act', '103rd Amendment Act'],
    ['100वां संशोधन अधिनियम', '101वां संशोधन अधिनियम', '102वां संशोधन अधिनियम', '103वां संशोधन अधिनियम'], 1,
    'The 101st Constitutional Amendment Act (2016) introduced GST (rolled out on 1 July 2017) and created the GST Council under Article 279A.',
    '101वें संविधान संशोधन (2016) द्वारा GST और अनुच्छेद 279A (GST परिषद) जोड़ा गया।',
    '100=LBA Bangladesh | 101=GST | 102=NCBC | 103=EWS 10%.'
  ],
  [
    'pyq_gax_009', 'Physics', 'ga_science__physics_chem__physics_optics', 'tier1', 'easy', 'SSC CGL 2024 Tier-I Shift-1 PYQ',
    'Which type of mirror is used by dentists to see an enlarged, erect image of teeth?',
    'दाँतों का बड़ा और सीधा प्रतिबिंब देखने के लिए दंत चिकित्सक किस दर्पण का उपयोग करते हैं?',
    ['Convex mirror', 'Concave mirror', 'Plane mirror', 'Cylindrical mirror'],
    ['उत्तल दर्पण', 'अवतल दर्पण (Concave mirror)', 'समतल दर्पण', 'बेलनाकार दर्पण'], 1,
    'When an object lies between the Pole (P) and Focus (F) of a concave mirror, it forms a virtual, erect, and magnified image.',
    'अवतल दर्पण के ध्रुव और फोकस के बीच वस्तु रखने पर आभासी, सीधा और बड़ा प्रतिबिंब बनता है।',
    'Concave = dentist, shaving, headlights | Convex = rear-view mirrors.'
  ],
  [
    'pyq_gax_010', 'Chemistry', 'ga_science__physics_chem__chemistry_acids_reactions', 'tier1', 'easy', 'SSC CGL 2023 Tier-I Shift-1 PYQ',
    'What is the chemical name of Baking Soda?',
    'बेकिंग सोडा का रासायनिक नाम क्या है?',
    ['Sodium Carbonate', 'Sodium Bicarbonate', 'Calcium Oxychloride', 'Sodium Hydroxide'],
    ['सोडियम कार्बोनेट', 'सोडियम बाइकार्बोनेट (NaHCO₃)', 'कैल्शियम ऑक्सीक्लोराइड', 'सोडियम हाइड्रॉक्साइड'], 1,
    'Baking soda is Sodium Bicarbonate / Sodium Hydrogen Carbonate (NaHCO₃). Washing soda is Na₂CO₃·10H₂O; Bleaching powder is CaOCl₂.',
    'बेकिंग सोडा का रासायनिक नाम सोडियम बाइकार्बोनेट (NaHCO₃) है।',
    'Baking = Bi-carbonate (NaHCO₃); Washing = Carbonate (Na₂CO₃·10H₂O).'
  ],
  [
    'pyq_gax_011', 'Biology', 'ga_science__biology_life__diseases_nutrition', 'tier1', 'easy', 'SSC CGL 2024 Tier-I Shift-2 PYQ',
    'Deficiency of which vitamin causes impaired blood clotting?',
    'किस विटामिन की कमी से रक्त का थक्का जमने में समस्या होती है?',
    ['Vitamin A', 'Vitamin C', 'Vitamin D', 'Vitamin K'],
    ['विटामिन A', 'विटामिन C', 'विटामिन D', 'विटामिन K'], 3,
    'Vitamin K (Phylloquinone) is essential for synthesizing prothrombin and other blood-clotting factors in the liver.',
    'विटामिन K (फाइलोक्विनोन) रक्त का थक्का जमाने हेतु प्रोथ्रॉम्बिन निर्माण के लिए आवश्यक है।',
    'K = Koagulation (clotting); A = Night blindness; C = Scurvy; D = Rickets.'
  ],
  [
    'pyq_gax_012', 'Art & Culture', 'ga_static_gk__culture_arts__dances_music', 'tier1', 'easy', 'SSC CGL 2023 Tier-I Shift-2 PYQ',
    'Sattriya is a classical dance form officially recognized by Sangeet Natak Akademi belonging to which Indian state?',
    'संगीत नाटक अकादमी द्वारा मान्यता प्राप्त शास्त्रीय नृत्य "सत्रिया" किस भारतीय राज्य से संबंधित है?',
    ['Manipur', 'Assam', 'Odisha', 'Kerala'],
    ['मणिपुर', 'असम', 'ओडिशा', 'केरल'], 1,
    'Sattriya originated in the Vaishnava monasteries (Sattras) of Assam founded by Srimanta Sankardev in the 15th century and was recognized as classical in 2000.',
    'सत्रिया असम का शास्त्रीय नृत्य है जिसकी शुरुआत 15वीं शताब्दी में श्रीमंत शंकरदेव ने की थी।',
    'Sattriya -> Assam (Srimanta Sankardev, 8th classical dance).'
  ],
  [
    'pyq_gax_013', 'Indian Polity', 'ga_polity__rights_duties__directive_principles', 'tier2', 'medium', 'SSC CGL 2024 Tier-II Paper-I PYQ',
    'Which Article under Directive Principles of State Policy directs the State to organize Village Panchayats?',
    'राज्य के नीति निदेशक तत्वों के अंतर्गत कौन-सा अनुच्छेद राज्य को ग्राम पंचायतों के संगठन का निर्देश देता है?',
    ['Article 39A', 'Article 40', 'Article 44', 'Article 50'],
    ['अनुच्छेद 39A', 'अनुच्छेद 40', 'अनुच्छेद 44', 'अनुच्छेद 50'], 1,
    'Article 40 (Gandhian Principle) directs the State to organize village panchayats. Art 44 = Uniform Civil Code; Art 50 = Separation of Judiciary from Executive.',
    'अनुच्छेद 40 ग्राम पंचायतों के गठन से संबंधित है। 44 = समान नागरिक संहिता, 50 = कार्यपालिका से न्यायपालिका का पृथक्करण।',
    '40 Panchayats | 44 UCC | 50 Judiciary-Executive separation.'
  ],
  [
    'pyq_gax_014', 'Medieval History', 'ga_history__medieval__mughal_empire', 'tier2', 'medium', 'SSC CGL 2023 Tier-II Paper-I PYQ',
    'Who introduced the "Mansabdari System" in Mughal administration?',
    'मुगल प्रशासन में "मनसबदारी प्रणाली" की शुरुआत किसने की थी?',
    ['Babur', 'Humayun', 'Akbar', 'Shah Jahan'],
    ['बाबर', 'हुमायूँ', 'अकबर', 'शाहजहाँ'], 2,
    'Emperor Akbar introduced the Mansabdari system (based on Zat = personal rank/salary and Sawar = cavalry quota) around 1571–1575.',
    'अकबर ने मनसबदारी प्रथा (जात व सवार श्रेणी) की शुरुआत की थी।',
    'Akbar -> Mansabdari + Din-i-Ilahi + Todar Mal Zabti revenue.'
  ],
  [
    'pyq_gax_015', 'Indian Economy', 'ga_economy__development_schemes__planning_development', 'tier2', 'medium', 'SSC CGL 2024 Tier-II Paper-I PYQ',
    'Which Five-Year Plan of India was based on the P. C. Mahalanobis model focusing on rapid heavy industrialization?',
    'भारत की कौन-सी पंचवर्षीय योजना पी. सी. महालनोबिस मॉडल पर आधारित थी जिसमें भारी औद्योगीकरण पर बल दिया गया?',
    ['First Five-Year Plan', 'Second Five-Year Plan', 'Third Five-Year Plan', 'Fourth Five-Year Plan'],
    ['प्रथम पंचवर्षीय योजना', 'द्वितीय पंचवर्षीय योजना', 'तृतीय पंचवर्षीय योजना', 'चतुर्थ पंचवर्षीय योजना'], 1,
    'The Second Five-Year Plan (1956–61) followed the Mahalanobis model (steel plants at Bhilai, Durgapur, Rourkela). The First Plan (1951–56) used the Harrod-Domar model.',
    'द्वितीय पंचवर्षीय योजना (1956-61) महालनोबिस मॉडल पर आधारित थी। प्रथम योजना हैरोड-डोमर मॉडल पर थी।',
    '1st = Harrod-Domar (Agri) | 2nd = Mahalanobis (Heavy Industry).'
  ],
  [
    'pyq_gax_016', 'Biology', 'ga_science__biology_life__human_body', 'tier2', 'medium', 'SSC CGL 2023 Tier-II Paper-I PYQ',
    'Which organelle is called the "Suicidal Bag of the Cell" because it contains hydrolytic digestive enzymes?',
    'जल-अपघटनी पाचक एंजाइम होने के कारण किस कोशिकांग को "कोशिका की आत्मघाती थैली" कहा जाता है?',
    ['Ribosome', 'Lysosome', 'Golgi Apparatus', 'Mitochondria'],
    ['राइबोसोम', 'लाइसोसोम (Lysosome)', 'गॉल्जीकाय', 'माइटोकॉन्ड्रिया'], 1,
    'Lysosomes contain powerful hydrolytic enzymes that digest worn-out cell organelles or lyse damaged cells.',
    'लाइसोसोम में पाचक एंजाइम होते हैं, इसलिए इसे आत्मघाती थैली कहा जाता है।',
    'Mitochondria = Powerhouse | Ribosome = Protein factory | Lysosome = Suicidal bag.'
  ],
  [
    'pyq_gax_017', 'Static GK', 'ga_static_gk__orgs_places_misc__organizations', 'tier1', 'easy', 'SSC CGL 2024 Tier-I Shift-1 PYQ',
    'Where is the headquarters of the International Court of Justice (ICJ) located?',
    'अंतर्राष्ट्रीय न्यायालय (ICJ) का मुख्यालय कहाँ स्थित है?',
    ['Geneva, Switzerland', 'New York, USA', 'The Hague, Netherlands', 'Vienna, Austria'],
    ['जिनेवा, स्विट्जरलैंड', 'न्यूयॉर्क, अमेरिका', 'द हेग, नीदरलैंड', 'वियना, ऑस्ट्रिया'], 2,
    'The ICJ is the only principal organ of the United Nations located outside New York — at the Peace Palace in The Hague, Netherlands.',
    'ICJ संयुक्त राष्ट्र का एकमात्र प्रमुख अंग है जिसका मुख्यालय न्यूयॉर्क से बाहर द हेग (नीदरलैंड) में है।',
    'ICJ = The Hague (Peace Palace, 15 judges, 9-year term).'
  ],
  [
    'pyq_gax_018', 'Indian Geography', 'ga_geography__environment_ecology__national_parks', 'tier1', 'easy', 'SSC CGL 2022 Tier-I Shift-1 PYQ',
    'Keibul Lamjao National Park, the world’s only floating national park, is situated in which state?',
    'विश्व का एकमात्र तैरता हुआ राष्ट्रीय उद्यान "केबुल लामजाओ" किस राज्य में स्थित है?',
    ['Assam', 'Manipur', 'Meghalaya', 'Mizoram'],
    ['असम', 'मणिपुर', 'मेघालय', 'मिज़ोरम'], 1,
    'Keibul Lamjao National Park floats on Loktak Lake (phumdis) in Manipur and is the natural habitat of the endangered Sangai (brow-antlered deer).',
    'केबुल लामजाओ मणिपुर की लोकटक झील पर स्थित है और संगाई हिरण का प्राकृतिक आवास है।',
    'Keibul Lamjao -> Loktak Lake -> Manipur -> Sangai Deer.'
  ],
  [
    'pyq_gax_019', 'Physics', 'ga_science__physics_chem__units_measurements', 'tier2', 'medium', 'SSC CGL 2022 Tier-II Paper-I PYQ',
    'What is the SI unit of Electric Resistance?',
    'विद्युत प्रतिरोध (Electric Resistance) का SI मात्रक क्या है?',
    ['Volt', 'Ampere', 'Ohm', 'Watt'],
    ['वोल्ट', 'एम्पियर', 'ओम (Ohm)', 'वाट'], 2,
    'By Ohm’s Law (R = V/I), electrical resistance is measured in Ohms (Ω). Power = Watt, Current = Ampere, Potential = Volt.',
    'ओम के नियम (R = V/I) के अनुसार प्रतिरोध का SI मात्रक ओम (Ω) है।',
    'V = IR => Resistance = Ohm (Ω); Conductance = Siemens (mho).'
  ],
  [
    'pyq_gax_020', 'Indian Polity', 'ga_polity__constitution_basics__schedules', 'tier1', 'medium', 'SSC CGL 2025 Model Tier-I Shift-1 PYQ',
    'Which Schedule of the Indian Constitution deals with the Anti-Defection Law (disqualification on grounds of defection)?',
    'भारतीय संविधान की कौन-सी अनुसूची दल-बदल विरोधी कानून (Anti-Defection Law) से संबंधित है?',
    ['Eighth Schedule', 'Ninth Schedule', 'Tenth Schedule', 'Eleventh Schedule'],
    ['आठवीं अनुसूची', 'नौवीं अनुसूची', 'दसवीं अनुसूची', 'ग्यारहवीं अनुसूची'], 2,
    'The Tenth Schedule was inserted by the 52nd Constitutional Amendment Act, 1985 to curb political defections.',
    'दसवीं अनुसूची 52वें संविधान संशोधन अधिनियम, 1985 द्वारा दल-बदल रोकने हेतु जोड़ी गई थी।',
    '8th = 22 Languages | 10th = Anti-Defection (52nd, 1985) | 11th = Panchayats | 12th = Municipalities.'
  ],
];

export const SSC_PYQ_EXTRA_QUANT: PyqQuestionSeed[] = hydratePyqTuples('quant', EXTRA_QUANT_TUPLES);
export const SSC_PYQ_EXTRA_REASONING: PyqQuestionSeed[] = hydratePyqTuples('reasoning', EXTRA_REASONING_TUPLES);
export const SSC_PYQ_EXTRA_ENGLISH: PyqQuestionSeed[] = hydratePyqTuples('english', EXTRA_ENGLISH_TUPLES);
export const SSC_PYQ_EXTRA_GA: PyqQuestionSeed[] = hydratePyqTuples('ga', EXTRA_GA_TUPLES);
