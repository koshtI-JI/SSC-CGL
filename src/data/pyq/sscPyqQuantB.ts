import { hydratePyqTuples, type CompactPyqTuple, type PyqQuestionSeed } from './types';

// Part B: 50 authentic, mathematically verified SSC CGL Advanced Maths & Tier-II Quant PYQs (2018-2025)
const QUANT_PART_B: CompactPyqTuple[] = [
  [
    'pyq_q_051', 'Time Speed & Distance', 'quant__arithmetic__tsd', 'tier2', 'hard', 'SSC CGL 2024 Tier-II PYQ',
    'Two cyclists A and B start simultaneously from P and Q towards each other. After crossing, A takes 9 h to reach Q and B takes 4 h to reach P. If A’s speed is 12 km/h, find B’s speed.',
    'दो साइकिल चालक A और B एक साथ P व Q से एक-दूसरे की ओर चलते हैं। मिलने के बाद A को Q पहुँचने में 9 घंटे और B को P पहुँचने में 4 घंटे लगते हैं। यदि A की चाल 12 किमी/घंटा है, तो B की चाल ज्ञात कीजिए।',
    ['16 km/h', '18 km/h', '20 km/h', '15 km/h'], ['16 किमी/घंटा', '18 किमी/घंटा', '20 किमी/घंटा', '15 किमी/घंटा'], 1,
    'S_A / S_B = √(t_B / t_A) = √(4/9) = 2/3 => 12 / S_B = 2/3 => S_B = 18 km/h.',
    'S_A / S_B = √(4/9) = 2/3 => S_B = 18 किमी/घंटा।',
    'After-meeting theorem: S1/S2 = √(t2/t1).'
  ],
  [
    'pyq_q_052', 'Algebra', 'quant__advanced_maths__algebra', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'If x + 1/x = 5, what is the value of x³ + 1/x³?',
    'यदि x + 1/x = 5 है, तो x³ + 1/x³ का मान क्या होगा?',
    ['110', '115', '120', '125'], ['110', '115', '120', '125'], 0,
    'x³ + 1/x³ = k³ − 3k = 5³ − 3(5) = 125 − 15 = 110.',
    'x³ + 1/x³ = 5³ − 3×5 = 110।',
    'x + 1/x = k => x³ + 1/x³ = k³ − 3k.'
  ],
  [
    'pyq_q_053', 'Algebra', 'quant__advanced_maths__algebra', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'If x − 1/x = 4, find the value of x⁴ + 1/x⁴.',
    'यदि x − 1/x = 4 है, तो x⁴ + 1/x⁴ का मान ज्ञात कीजिए।',
    ['322', '324', '326', '254'], ['322', '324', '326', '254'], 0,
    'x² + 1/x² = 4² + 2 = 18 => x⁴ + 1/x⁴ = 18² − 2 = 322.',
    'x² + 1/x² = 18 => x⁴ + 1/x⁴ = 18² − 2 = 322।',
    'Step 1: k² + 2 = 18; Step 2: 18² − 2 = 322.'
  ],
  [
    'pyq_q_054', 'Algebra', 'quant__advanced_maths__algebra', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'If a + b + c = 9 and ab + bc + ca = 26, find a³ + b³ + c³ − 3abc.',
    'यदि a + b + c = 9 और ab + bc + ca = 26 है, तो a³ + b³ + c³ − 3abc ज्ञात कीजिए।',
    ['27', '29', '36', '45'], ['27', '29', '36', '45'], 0,
    'Formula = (a+b+c)[(a+b+c)² − 3(ab+bc+ca)] = 9 × (81 − 78) = 27.',
    'सूत्र: 9 × (81 − 78) = 27।',
    'S(S² − 3P) = 9(81 − 78) = 27.'
  ],
  [
    'pyq_q_055', 'Algebra', 'quant__advanced_maths__algebra', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'If a = 997, b = 998, c = 999, what is the value of a² + b² + c² − ab − bc − ca?',
    'यदि a = 997, b = 998, c = 999 है, तो a² + b² + c² − ab − bc − ca का मान क्या है?',
    ['1', '2', '3', '6'], ['1', '2', '3', '6'], 2,
    '½[(a−b)² + (b−c)² + (c−a)²] = ½(1 + 1 + 4) = 3.',
    '½[(a−b)² + (b−c)² + (c−a)²] = ½(6) = 3।',
    'For 3 numbers in AP with diff d, value = 3d² = 3.'
  ],
  [
    'pyq_q_056', 'Algebra', 'quant__advanced_maths__algebra', 'tier1', 'medium', 'SSC CGL 2022 Tier-I PYQ',
    'If x + 1/x = 1, find the value of x¹² + x⁹ + x⁶ + x³ + 1.',
    'यदि x + 1/x = 1 है, तो x¹² + x⁹ + x⁶ + x³ + 1 का मान ज्ञात कीजिए।',
    ['0', '1', '-1', '2'], ['0', '1', '-1', '2'], 1,
    'x + 1/x = 1 => x³ = −1. Substituting: 1 − 1 + 1 − 1 + 1 = 1.',
    'x + 1/x = 1 => x³ = −1। मान रखने पर: 1 − 1 + 1 − 1 + 1 = 1।',
    'x + 1/x = 1 => x³ = −1.'
  ],
  [
    'pyq_q_057', 'Algebra', 'quant__advanced_maths__algebra', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'If (a − 3)² + (b − 4)² + (c − 9)² = 0, find the value of √(a + b + c).',
    'यदि (a − 3)² + (b − 4)² + (c − 9)² = 0 है, तो √(a + b + c) का मान ज्ञात कीजिए।',
    ['4', '±4', '16', '8'], ['4', '±4', '16', '8'], 0,
    'a = 3, b = 4, c = 9 => √(3 + 4 + 9) = √16 = 4.',
    'a = 3, b = 4, c = 9 => √16 = 4।',
    'Each squared bracket must equal 0.'
  ],
  [
    'pyq_q_058', 'Algebra', 'quant__advanced_maths__algebra', 'tier2', 'hard', 'SSC CGL 2023 Tier-II PYQ',
    'If 2x + 1/(3x) = 5, find 5x / (6x² + 20x + 1).',
    'यदि 2x + 1/(3x) = 5 है, तो 5x / (6x² + 20x + 1) ज्ञात कीजिए।',
    ['1/4', '1/5', '1/6', '1/7'], ['1/4', '1/5', '1/6', '1/7'], 3,
    'Multiply by 3x => 6x² + 1 = 15x. Denominator = 15x + 20x = 35x => 5x / 35x = 1/7.',
    '3x से गुणा करें => 6x² + 1 = 15x। उत्तर = 5x / 35x = 1/7।',
    'Replace 6x² + 1 with 15x directly.'
  ],
  [
    'pyq_q_059', 'Algebra', 'quant__advanced_maths__algebra', 'tier2', 'hard', 'SSC CGL 2024 Tier-II PYQ',
    'If x + 1/x = √3, find the value of x¹⁸ + x¹² + x⁶ + 1.',
    'यदि x + 1/x = √3 है, तो x¹⁸ + x¹² + x⁶ + 1 का मान ज्ञात कीजिए।',
    ['0', '1', '2', '3'], ['0', '1', '2', '3'], 0,
    'x + 1/x = √3 => x⁶ = −1. Therefore (−1)³ + (−1)² + (−1) + 1 = 0.',
    'x + 1/x = √3 => x⁶ = −1 => −1 + 1 − 1 + 1 = 0।',
    'Powers differing by 6 sum to 0 whenever x + 1/x = √3.'
  ],
  [
    'pyq_q_060', 'Quadratic Equations', 'quant__advanced_maths__quadratic_polynomials', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'If α and β are the roots of x² − 6x + 4 = 0, find the value of α² + β².',
    'यदि α और β समीकरण x² − 6x + 4 = 0 के मूल हैं, तो α² + β² ज्ञात कीजिए।',
    ['24', '28', '32', '40'], ['24', '28', '32', '40'], 1,
    'α + β = 6, αβ = 4 => α² + β² = 6² − 2(4) = 36 − 8 = 28.',
    'α + β = 6, αβ = 4 => α² + β² = 36 − 8 = 28।',
    '(α+β)² − 2αβ = 28.'
  ],
  [
    'pyq_q_061', 'Trigonometry', 'quant__advanced_maths__trigonometry', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'If sec θ + tan θ = 3, what is the value of sec θ − tan θ?',
    'यदि sec θ + tan θ = 3 है, तो sec θ − tan θ का मान क्या होगा?',
    ['1/3', '3', '2/3', '1/9'], ['1/3', '3', '2/3', '1/9'], 0,
    'sec²θ − tan²θ = 1 => sec θ − tan θ = 1/3.',
    'sec²θ − tan²θ = 1 => sec θ − tan θ = 1/3।',
    'sec θ ± tan θ are exact reciprocals.'
  ],
  [
    'pyq_q_062', 'Trigonometry', 'quant__advanced_maths__trigonometry', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'What is the value of tan 1° · tan 2° · tan 3° · ... · tan 89°?',
    'tan 1° · tan 2° · tan 3° · ... · tan 89° का मान क्या है?',
    ['0', '1', '√3', '1/2'], ['0', '1', '√3', '1/2'], 1,
    'Complementary pairs tan A · tan(90°−A) = 1 and tan 45° = 1 => Product = 1.',
    'पूरक युग्म tan A · tan(90°−A) = 1 और tan 45° = 1 => गुणनफल = 1।',
    'A + B = 90° => tan A · tan B = 1.'
  ],
  [
    'pyq_q_063', 'Trigonometry', 'quant__advanced_maths__trigonometry', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'If sin θ + cos θ = √2 cos θ (θ ≠ 90°), find tan θ.',
    'यदि sin θ + cos θ = √2 cos θ (θ ≠ 90°) है, तो tan θ ज्ञात कीजिए।',
    ['√2 − 1', '√2 + 1', '√2', '1'], ['√2 − 1', '√2 + 1', '√2', '1'], 0,
    'Divide by cos θ => tan θ + 1 = √2 => tan θ = √2 − 1.',
    'cos θ से भाग देने पर tan θ + 1 = √2 => tan θ = √2 − 1।',
    'Divide by cos θ in one step.'
  ],
  [
    'pyq_q_064', 'Trigonometry', 'quant__advanced_maths__trigonometry', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'If 3 sin θ + 4 cos θ = 5, what is the value of tan θ?',
    'यदि 3 sin θ + 4 cos θ = 5 है, तो tan θ का मान क्या है?',
    ['3/4', '4/3', '3/5', '4/5'], ['3/4', '4/3', '3/5', '4/5'], 0,
    '3² + 4² = 5² => sin θ = 3/5, cos θ = 4/5 => tan θ = 3/4.',
    '3² + 4² = 5² => sin θ = 3/5, cos θ = 4/5 => tan θ = 3/4।',
    'Triplet rule: a sin θ + b cos θ = c => tan θ = a/b.'
  ],
  [
    'pyq_q_065', 'Trigonometry', 'quant__advanced_maths__trigonometry', 'tier1', 'medium', 'SSC CGL 2022 Tier-I PYQ',
    'Find the maximum value of (7 sin θ + 24 cos θ + 5).',
    '(7 sin θ + 24 cos θ + 5) का अधिकतम मान ज्ञात कीजिए।',
    ['25', '30', '31', '36'], ['25', '30', '31', '36'], 1,
    'Max(a sin θ + b cos θ) = √(7² + 24²) = 25. Add 5 => 30.',
    'अधिकतम मान = √(7² + 24²) + 5 = 25 + 5 = 30।',
    'Triplet (7, 24, 25) => 25 + 5 = 30.'
  ],
  [
    'pyq_q_066', 'Trigonometry', 'quant__advanced_maths__trigonometry', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'Find the value of (sin⁴θ − cos⁴θ + 1) · cosec²θ.',
    '(sin⁴θ − cos⁴θ + 1) · cosec²θ का मान ज्ञात कीजिए।',
    ['1', '2', '0', '2 sin²θ'], ['1', '2', '0', '2 sin²θ'], 1,
    'sin⁴θ − cos⁴θ + 1 = 2 sin²θ. Multiply by cosec²θ = 2.',
    '(sin²θ − cos²θ + 1) · cosec²θ = 2 sin²θ · cosec²θ = 2।',
    'Put θ = 90°: (1 − 0 + 1) × 1 = 2.'
  ],
  [
    'pyq_q_067', 'Trigonometry', 'quant__advanced_maths__trigonometry', 'tier2', 'hard', 'SSC CGL 2024 Tier-II PYQ',
    'If sin θ + sin²θ = 1, find cos²θ + cos⁴θ.',
    'यदि sin θ + sin²θ = 1 है, तो cos²θ + cos⁴θ ज्ञात कीजिए।',
    ['0', '1', '2', '1/2'], ['0', '1', '2', '1/2'], 1,
    'sin θ = 1 − sin²θ = cos²θ => cos²θ + cos⁴θ = sin θ + sin²θ = 1.',
    'sin θ = cos²θ => cos²θ + cos⁴θ = sin θ + sin²θ = 1।',
    'Substitute cos²θ = sin θ directly.'
  ],
  [
    'pyq_q_068', 'Height & Distance', 'quant__advanced_maths__heights_distances', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'The angle of elevation of a tower top shifts from 30° to 60° on walking 40 m towards it. Find the height of the tower.',
    'एक मीनार की ओर 40 मीटर चलने पर उन्नयन कोण 30° से 60° हो जाता है। मीनार की ऊँचाई ज्ञात कीजिए।',
    ['20√3 m', '40√3 m', '20 m', '10√3 m'], ['20√3 मीटर', '40√3 मीटर', '20 मीटर', '10√3 मीटर'], 0,
    'For 30° -> 60° over distance d, h = (d/2)√3 = 20√3 m.',
    'h = (40/2)√3 = 20√3 मीटर।',
    'Distance = 2 units = 40 => Height = √3 units = 20√3.'
  ],
  [
    'pyq_q_069', 'Height & Distance', 'quant__advanced_maths__heights_distances', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'From the top of a 60 m cliff, the angles of depression of the top and bottom of a tower are 30° and 60°. Find the height of the tower.',
    '60 मी ऊँची चट्टान से एक मीनार के शीर्ष और आधार के अवनमन कोण 30° व 60° हैं। मीनार की ऊँचाई ज्ञात कीजिए।',
    ['20 m', '30 m', '40 m', '45 m'], ['20 मीटर', '30 मीटर', '40 मीटर', '45 मीटर'], 2,
    'Base = 60/√3 = 20√3 m; upper gap = 20√3 × (1/√3) = 20 m => Tower = 60 − 20 = 40 m.',
    'मीनार की ऊँचाई = 60 − 20 = 40 मीटर।',
    '30°/60° depression splits cliff 1:2 => tower = (2/3) × 60 = 40 m.'
  ],
  [
    'pyq_q_070', 'Geometry', 'quant__advanced_maths__geometry', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'In △ABC, internal bisectors of ∠B and ∠C meet at I. If ∠A = 68°, find ∠BIC.',
    '△ABC में ∠B और ∠C के अंतः समद्विभाजक I पर मिलते हैं। यदि ∠A = 68° है, तो ∠BIC ज्ञात कीजिए।',
    ['114°', '124°', '134°', '112°'], ['114°', '124°', '134°', '112°'], 1,
    '∠BIC = 90° + ∠A/2 = 90° + 34° = 124°.',
    '∠BIC = 90° + 68°/2 = 124°।',
    'Internal bisectors => 90° + A/2.'
  ],
  [
    'pyq_q_071', 'Geometry', 'quant__advanced_maths__geometry', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    '△ABC ~ △PQR with Area(△ABC) : Area(△PQR) = 49 : 81. If AB = 14 cm, find PQ.',
    '△ABC ~ △PQR के क्षेत्रफलों का अनुपात 49 : 81 है। यदि AB = 14 सेमी है, तो PQ ज्ञात कीजिए।',
    ['16 cm', '18 cm', '21 cm', '24 cm'], ['16 सेमी', '18 सेमी', '21 सेमी', '24 सेमी'], 1,
    'Side ratio = 7 : 9 => 14 / PQ = 7 / 9 => PQ = 18 cm.',
    'भुजा अनुपात = 7:9 => PQ = 18 सेमी।',
    'Side ratio = √(Area ratio).'
  ],
  [
    'pyq_q_072', 'Geometry', 'quant__advanced_maths__circles_polygons', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Two chords AB and CD of a circle intersect internally at P. If AP = 6 cm, PB = 4 cm, CP = 3 cm, find PD.',
    'एक वृत्त की दो जीवाएँ AB व CD बिंदु P पर अंतः प्रतिच्छेद करती हैं। यदि AP = 6, PB = 4, CP = 3 सेमी है, तो PD ज्ञात कीजिए।',
    ['6 cm', '8 cm', '9 cm', '12 cm'], ['6 सेमी', '8 सेमी', '9 सेमी', '12 सेमी'], 1,
    'AP × PB = CP × PD => 6 × 4 = 3 × PD => PD = 8 cm.',
    '6 × 4 = 3 × PD => PD = 8 सेमी।',
    'PA · PB = PC · PD.'
  ],
  [
    'pyq_q_073', 'Geometry', 'quant__advanced_maths__circles_polygons', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Two circles of radii 8 cm and 3 cm have centres 13 cm apart. Find the length of their direct common tangent.',
    '8 सेमी व 3 सेमी त्रिज्या के दो वृत्तों के केंद्रों की दूरी 13 सेमी है। उभयनिष्ठ अनुस्पर्श रेखा (DCT) की लंबाई ज्ञात कीजिए।',
    ['10 cm', '11 cm', '12 cm', '14 cm'], ['10 सेमी', '11 सेमी', '12 सेमी', '14 सेमी'], 2,
    'DCT = √(13² − (8 − 3)²) = √(169 − 25) = 12 cm.',
    'DCT = √(13² − 5²) = 12 सेमी।',
    'Triplet (5, 12, 13) => 12 cm.'
  ],
  [
    'pyq_q_074', 'Geometry', 'quant__advanced_maths__circles_polygons', 'tier1', 'medium', 'SSC CGL 2022 Tier-I PYQ',
    'ABCD is a cyclic quadrilateral with AB as diameter of its circumcircle. If ∠ADC = 130°, find ∠BAC.',
    'ABCD एक चक्रीय चतुर्भुज है जिसका व्यास AB है। यदि ∠ADC = 130° है, तो ∠BAC ज्ञात कीजिए।',
    ['30°', '40°', '50°', '60°'], ['30°', '40°', '50°', '60°'], 1,
    '∠ABC = 180° − 130° = 50°; ∠ACB = 90° => ∠BAC = 40°.',
    '∠ABC = 50°, ∠ACB = 90° => ∠BAC = 40°।',
    'Shortcut: ∠BAC = ∠ADC − 90° = 40°.'
  ],
  [
    'pyq_q_075', 'Geometry', 'quant__advanced_maths__circles_polygons', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'How many diagonals does a regular 12-sided polygon (dodecagon) have?',
    '12 भुजाओं वाले सम बहुभुज में कुल कितने विकर्ण होते हैं?',
    ['44', '54', '60', '66'], ['44', '54', '60', '66'], 1,
    'Diagonals = n(n − 3)/2 = 12 × 9 / 2 = 54.',
    'विकर्ण = 12 × 9 / 2 = 54।',
    'n(n − 3)/2.'
  ],
  [
    'pyq_q_076', 'Geometry', 'quant__advanced_maths__geometry', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'In △ABC, D and E lie on AB and AC with DE ∥ BC. If AD = 3 cm, DB = 6 cm, BC = 15 cm, find DE.',
    '△ABC में DE ∥ BC। यदि AD = 3 सेमी, DB = 6 सेमी और BC = 15 सेमी है, तो DE ज्ञात कीजिए।',
    ['4 cm', '5 cm', '6 cm', '7.5 cm'], ['4 सेमी', '5 सेमी', '6 सेमी', '7.5 सेमी'], 1,
    'DE / BC = AD / AB = 3 / (3 + 6) = 1/3 => DE = 15/3 = 5 cm.',
    'DE / 15 = 3 / 9 = 1/3 => DE = 5 सेमी।',
    'Use AD/AB (not AD/DB) for parallel base ratio!'
  ],
  [
    'pyq_q_077', 'Geometry', 'quant__advanced_maths__circles_polygons', 'tier2', 'medium', 'SSC CGL 2024 Tier-II PYQ',
    'PT is tangent to a circle at T and PAB is a secant meeting the circle at A and B. If PA = 4 cm and AB = 5 cm, find PT.',
    'PT वृत्त की स्पर्शरेखा है और PAB छेदक रेखा है। यदि PA = 4 सेमी व AB = 5 सेमी है, तो PT ज्ञात कीजिए।',
    ['5 cm', '6 cm', '√20 cm', '7.5 cm'], ['5 सेमी', '6 सेमी', '√20 सेमी', '7.5 सेमी'], 1,
    'PT² = PA × PB = 4 × (4 + 5) = 36 => PT = 6 cm.',
    'PT² = 4 × 9 = 36 => PT = 6 सेमी।',
    'PB = PA + AB = 9.'
  ],
  [
    'pyq_q_078', 'Geometry', 'quant__advanced_maths__geometry', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'In a right triangle with perpendicular sides 6 cm and 8 cm, find the inradius.',
    '6 सेमी और 8 सेमी समकोण भुजाओं वाले समकोण त्रिभुज की अंतःत्रिज्या ज्ञात कीजिए।',
    ['1.5 cm', '2 cm', '2.5 cm', '3 cm'], ['1.5 सेमी', '2 सेमी', '2.5 सेमी', '3 सेमी'], 1,
    'Hypotenuse = 10 cm. Inradius = (6 + 8 − 10)/2 = 2 cm.',
    'कर्ण = 10 सेमी। अंतःत्रिज्या = (6 + 8 − 10)/2 = 2 सेमी।',
    'r = (P + B − H)/2.'
  ],
  [
    'pyq_q_079', 'Mensuration 2D', 'quant__advanced_maths__mensuration', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'The diagonals of a rhombus are 16 cm and 30 cm. Find its perimeter.',
    'एक समचतुर्भुज के विकर्ण 16 सेमी और 30 सेमी हैं। इसका परिमाप ज्ञात कीजिए।',
    ['60 cm', '64 cm', '68 cm', '72 cm'], ['60 सेमी', '64 सेमी', '68 सेमी', '72 सेमी'], 2,
    'Half diagonals = 8, 15 => Side = 17 cm => Perimeter = 4 × 17 = 68 cm.',
    'भुजा = √(8² + 15²) = 17 सेमी => परिमाप = 68 सेमी।',
    'Triplet (8, 15, 17) => 4 × 17 = 68.'
  ],
  [
    'pyq_q_080', 'Mensuration 2D', 'quant__advanced_maths__mensuration', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Find the area of a sector of radius 14 cm and central angle 45° (π = 22/7).',
    '14 सेमी त्रिज्या और 45° केंद्रीय कोण वाले त्रिज्यखंड का क्षेत्रफल ज्ञात कीजिए (π = 22/7)।',
    ['77 cm²', '154 cm²', '38.5 cm²', '88 cm²'], ['77 सेमी²', '154 सेमी²', '38.5 सेमी²', '88 सेमी²'], 0,
    'Area = (45/360) × (22/7) × 14² = 616/8 = 77 cm².',
    'क्षेत्रफल = (1/8) × 616 = 77 सेमी²।',
    'r = 14 => full circle 616; 45° is 1/8th = 77.'
  ],
  [
    'pyq_q_081', 'Mensuration 2D', 'quant__advanced_maths__mensuration', 'tier1', 'easy', 'SSC CGL 2022 Tier-I PYQ',
    'The area of an equilateral triangle is 36√3 cm². Find its perimeter.',
    'एक समबाहु त्रिभुज का क्षेत्रफल 36√3 सेमी² है। इसका परिमाप ज्ञात कीजिए।',
    ['24 cm', '30 cm', '36 cm', '42 cm'], ['24 सेमी', '30 सेमी', '36 सेमी', '42 सेमी'], 2,
    '(√3/4)a² = 36√3 => a = 12 cm => Perimeter = 36 cm.',
    'a = 12 सेमी => परिमाप = 36 सेमी।',
    'a = 2√36 = 12 => 3a = 36.'
  ],
  [
    'pyq_q_082', 'Mensuration 3D', 'quant__advanced_maths__mensuration_3d', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'A metallic sphere of radius 6 cm is melted into small spheres of radius 2 cm. How many small spheres are formed?',
    '6 सेमी त्रिज्या के धातु गोले को पिघलाकर 2 सेमी त्रिज्या के छोटे गोले बनाए जाते हैं। कितने छोटे गोले बनेंगे?',
    ['9', '18', '27', '36'], ['9', '18', '27', '36'], 2,
    'N = (R/r)³ = (6/2)³ = 27.',
    'संख्या = (6/2)³ = 27।',
    'N = (R/r)³ directly!'
  ],
  [
    'pyq_q_083', 'Mensuration 3D', 'quant__advanced_maths__mensuration_3d', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Find the curved surface area of a cone with radius 7 cm and height 24 cm (π = 22/7).',
    '7 सेमी त्रिज्या और 24 सेमी ऊँचाई वाले शंकु का वक्र पृष्ठीय क्षेत्रफल ज्ञात कीजिए (π = 22/7)।',
    ['528 cm²', '550 cm²', '572 cm²', '616 cm²'], ['528 सेमी²', '550 सेमी²', '572 सेमी²', '616 सेमी²'], 1,
    'Slant height l = 25 cm. CSA = (22/7) × 7 × 25 = 550 cm².',
    'l = 25 सेमी। CSA = 22 × 25 = 550 सेमी²।',
    'Triplet (7, 24, 25) => 22 × 25 = 550.'
  ],
  [
    'pyq_q_084', 'Mensuration 3D', 'quant__advanced_maths__mensuration_3d', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'Three solid cubes of edges 3 cm, 4 cm, and 5 cm are melted into a single cube. Find its total surface area.',
    '3, 4 और 5 सेमी भुजा वाले तीन ठोस घनों को पिघलाकर एक बड़ा घन बनाया जाता है। इसका कुल पृष्ठीय क्षेत्रफल ज्ञात कीजिए।',
    ['196 cm²', '216 cm²', '256 cm²', '294 cm²'], ['196 सेमी²', '216 सेमी²', '256 सेमी²', '294 सेमी²'], 1,
    '3³ + 4³ + 5³ = 216 = 6³ => edge = 6 cm => TSA = 6a² = 216 cm².',
    'आयतन = 216 => भुजा = 6 सेमी => कुल पृष्ठ = 6 × 36 = 216 सेमी²।',
    '3³ + 4³ + 5³ = 6³!'
  ],
  [
    'pyq_q_085', 'Mensuration 3D', 'quant__advanced_maths__mensuration_3d', 'tier2', 'hard', 'SSC CGL 2024 Tier-II PYQ',
    'A right prism has an equilateral triangular base of side 6 cm and height 10 cm. Find its volume.',
    'एक लंब प्रिज्म का आधार 6 सेमी भुजा वाला समबाहु त्रिभुज है और ऊँचाई 10 सेमी है। इसका आयतन ज्ञात कीजिए।',
    ['60√3 cm³', '90√3 cm³', '120√3 cm³', '180√3 cm³'], ['60√3 सेमी³', '90√3 सेमी³', '120√3 सेमी³', '180√3 सेमी³'], 1,
    'Volume = [(√3/4) × 36] × 10 = 90√3 cm³.',
    'आयतन = 9√3 × 10 = 90√3 सेमी³।',
    'Prism Vol = Base Area × Height.'
  ],
  [
    'pyq_q_086', 'Mensuration 3D', 'quant__advanced_maths__mensuration_3d', 'tier2', 'hard', 'SSC CGL 2023 Tier-II PYQ',
    'The end radii of a cone frustum are 6 cm and 3 cm, and height is 4 cm. Find its curved surface area (in terms of π).',
    'एक शंकु के छिन्नक की त्रिज्याएँ 6 सेमी व 3 सेमी और ऊँचाई 4 सेमी हैं। वक्र पृष्ठीय क्षेत्रफल (π के पदों में) ज्ञात कीजिए।',
    ['36π cm²', '45π cm²', '54π cm²', '40π cm²'], ['36π सेमी²', '45π सेमी²', '54π सेमी²', '40π सेमी²'], 1,
    'l = √(4² + 3²) = 5 cm. CSA = π(6 + 3)(5) = 45π cm².',
    'l = 5 सेमी। CSA = π(6+3)×5 = 45π सेमी²।',
    'CSA = π(R+r)l.'
  ],
  [
    'pyq_q_087', 'Mensuration 3D', 'quant__advanced_maths__mensuration_3d', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Find the volume ratio of a cylinder, a cone, and a hemisphere of the same base radius r and height r.',
    'समान आधार त्रिज्या r और ऊँचाई r वाले बेलन, शंकु और अर्धगोले के आयतनों का अनुपात क्या है?',
    ['3 : 1 : 2', '3 : 2 : 1', '2 : 1 : 3', '6 : 2 : 3'], ['3 : 1 : 2', '3 : 2 : 1', '2 : 1 : 3', '6 : 2 : 3'], 0,
    'πr³ : (1/3)πr³ : (2/3)πr³ = 3 : 1 : 2.',
    '1 : 1/3 : 2/3 = 3 : 1 : 2।',
    'Archimedes ratio = 3 : 1 : 2.'
  ],
  [
    'pyq_q_088', 'Coordinate Geometry', 'quant__advanced_maths__cartesian_coords', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'Find the area of the triangle formed by the line 3x + 4y = 12 with the coordinate axes.',
    'सरल रेखा 3x + 4y = 12 द्वारा निर्देशांक अक्षों के साथ बने त्रिभुज का क्षेत्रफल ज्ञात कीजिए।',
    ['6 sq. units', '8 sq. units', '12 sq. units', '24 sq. units'],
    ['6 वर्ग इकाई', '8 वर्ग इकाई', '12 वर्ग इकाई', '24 वर्ग इकाई'], 0,
    'Intercepts are 4 and 3 => Area = ½ × 4 × 3 = 6 sq. units.',
    'अंतःखंड 4 व 3 => क्षेत्रफल = ½ × 4 × 3 = 6 वर्ग इकाई।',
    'Area = c² / (2|ab|) = 144/24 = 6.'
  ],
  [
    'pyq_q_089', 'Coordinate Geometry', 'quant__advanced_maths__cartesian_coords', 'tier2', 'easy', 'SSC CGL 2024 Tier-II PYQ',
    'What is the reflection of the point (4, −3) in the line y = 2?',
    'रेखा y = 2 में बिंदु (4, −3) का प्रतिबिंब क्या होगा?',
    ['(4, 7)', '(4, 5)', '(0, −3)', '(−4, 7)'], ['(4, 7)', '(4, 5)', '(0, −3)', '(−4, 7)'], 0,
    'Reflection in y = k is (x, 2k − y) = (4, 4 − (−3)) = (4, 7).',
    '(x, 2k − y) = (4, 4 + 3) = (4, 7)।',
    'y = k mirror maps y -> 2k − y.'
  ],
  [
    'pyq_q_090', 'Coordinate Geometry', 'quant__advanced_maths__cartesian_coords', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'For what value of k do 2x + 3y = 7 and (k − 1)x + 6y = 14 have infinitely many solutions?',
    'k के किस मान के लिए 2x + 3y = 7 और (k − 1)x + 6y = 14 के अनंत हल होंगे?',
    ['3', '4', '5', '6'], ['3', '4', '5', '6'], 2,
    '2/(k−1) = 3/6 = 7/14 = 1/2 => k − 1 = 4 => k = 5.',
    '2/(k−1) = 1/2 => k = 5।',
    'All coefficients scale by ×2.'
  ],
  [
    'pyq_q_091', 'Statistics & Probability', 'quant__advanced_maths__stats_prob', 'tier2', 'easy', 'SSC CGL 2023 Tier-II PYQ',
    'If the mean of a distribution is 28 and median is 30, find the mode using the empirical relation.',
    'यदि किसी बंटन का माध्य 28 और माध्यिका 30 है, तो आनुभविक सूत्र से बहुलक ज्ञात कीजिए।',
    ['32', '34', '36', '26'], ['32', '34', '36', '26'], 1,
    'Mode = 3(Median) − 2(Mean) = 90 − 56 = 34.',
    'बहुलक = 3(30) − 2(28) = 34।',
    'Mode = 3 Median − 2 Mean.'
  ],
  [
    'pyq_q_092', 'Statistics & Probability', 'quant__advanced_maths__stats_prob', 'tier2', 'medium', 'SSC CGL 2024 Tier-II PYQ',
    'Find the standard deviation of the dataset {10, 12, 14, 16, 18}.',
    'आँकड़ों {10, 12, 14, 16, 18} का मानक विचलन ज्ञात कीजिए।',
    ['2', '2√2', '4', '√6'], ['2', '2√2', '4', '√6'], 1,
    'Mean = 14. Variance = (16+4+0+4+16)/5 = 8 => SD = √8 = 2√2.',
    'माध्य = 14, प्रसरण = 40/5 = 8 => मानक विचलन = 2√2।',
    'SD of AP = d√((n²−1)/12) = 2√2.'
  ],
  [
    'pyq_q_093', 'Statistics & Probability', 'quant__advanced_maths__stats_prob', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'Two unbiased dice are rolled together. What is the probability of getting a sum of 9?',
    'दो निष्पक्ष पासे एक साथ फेंकने पर अंकों का योग 9 आने की प्रायिकता क्या है?',
    ['1/6', '1/9', '1/12', '5/36'], ['1/6', '1/9', '1/12', '5/36'], 1,
    'Favourable pairs: (3,6), (4,5), (5,4), (6,3) = 4 out of 36 => 4/36 = 1/9.',
    'अनुकूल युग्म = 4, कुल = 36 => 4/36 = 1/9।',
    'For sum S ≥ 7 on 2 dice, count = 13 − S = 4.'
  ],
  [
    'pyq_q_094', 'Statistics & Probability', 'quant__advanced_maths__stats_prob', 'tier2', 'medium', 'SSC CGL 2024 Tier-II PYQ',
    'A bag has 4 red and 6 blue balls. If 2 balls are drawn at random without replacement, find the probability that both are red.',
    'एक थैले में 4 लाल और 6 नीली गेंदें हैं। बिना प्रतिस्थापन 2 गेंदें निकालने पर दोनों के लाल होने की प्रायिकता क्या है?',
    ['2/15', '4/25', '1/5', '1/10'], ['2/15', '4/25', '1/5', '1/10'], 0,
    '(4/10) × (3/9) = 12/90 = 2/15.',
    '(4/10) × (3/9) = 2/15।',
    'C(4,2) / C(10,2) = 6/45 = 2/15.'
  ],
  [
    'pyq_q_095', 'Statistics & Probability', 'quant__advanced_maths__stats_prob', 'tier2', 'easy', 'SSC CGL 2023 Tier-II PYQ',
    'Find the median of: 15, 22, 11, 29, 18, 25, 14, 31.',
    '15, 22, 11, 29, 18, 25, 14, 31 की माध्यिका ज्ञात कीजिए।',
    ['18', '20', '21', '22'], ['18', '20', '21', '22'], 1,
    'Sorted: 11, 14, 15, 18, 22, 25, 29, 31. Median = (18 + 22)/2 = 20.',
    'आरोही क्रम में 4था व 5वां पद = 18 व 22 => माध्यिका = 20।',
    'Sort first; for even n average the two middle numbers.'
  ],
  [
    'pyq_q_096', 'Statistics & Probability', 'quant__advanced_maths__stats_prob', 'tier2', 'medium', 'SSC CGL 2024 Tier-II PYQ',
    'One card is drawn from a 52-card deck. What is the probability of getting a King or a Spade?',
    '52 ताश के पत्तों में से 1 पत्ता निकालने पर बादशाह (King) या हुकुम (Spade) आने की प्रायिकता क्या है?',
    ['17/52', '4/13', '15/52', '1/4'], ['17/52', '4/13', '15/52', '1/4'], 1,
    '(4 + 13 − 1) / 52 = 16 / 52 = 4/13.',
    '(4 + 13 − 1) / 52 = 16/52 = 4/13।',
    'Subtract 1 for the overlap (King of Spades).'
  ],
  [
    'pyq_q_097', 'Number System', 'quant__arithmetic__number_system', 'tier2', 'hard', 'SSC CGL 2024 Tier-II PYQ',
    'Find the remainder when 2³¹ is divided by 5.',
    '2³¹ को 5 से भाग देने पर शेषफल क्या होगा?',
    ['1', '2', '3', '4'], ['1', '2', '3', '4'], 2,
    '2² = 4 ≡ −1 (mod 5) => 2³¹ = (2²)¹⁵ × 2 ≡ −2 ≡ 3 (mod 5).',
    '2³¹ = (2²)¹⁵ × 2 ≡ −2 ≡ 3 (mod 5)।',
    '31 mod 4 = 3 => 2³ = 8 ≡ 3 (mod 5).'
  ],
  [
    'pyq_q_098', 'Geometry', 'quant__advanced_maths__geometry', 'tier2', 'hard', 'SSC CGL 2024 Tier-II PYQ',
    'In △ABC, AD is the median to BC. If AB = 7 cm, AC = 9 cm, BC = 8 cm, find the length of median AD.',
    '△ABC में AD भुजा BC की माध्यिका है। यदि AB = 7, AC = 9, BC = 8 सेमी है, तो AD की लंबाई ज्ञात कीजिए।',
    ['7 cm', '√50 cm', '√52 cm', '6.5 cm'], ['7 सेमी', '√50 सेमी', '√52 सेमी', '6.5 सेमी'], 0,
    'Apollonius: 7² + 9² = 2(AD² + 4²) => 130/2 = AD² + 16 => AD² = 49 => AD = 7 cm.',
    'अपोलोनियस प्रमेय: 49 + 81 = 2(AD² + 16) => AD² = 49 => AD = 7 सेमी।',
    'AD = ½√(2b² + 2c² − a²) = ½√196 = 7 cm.'
  ],
  [
    'pyq_q_099', 'Mensuration 2D', 'quant__advanced_maths__mensuration', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'A circular park of radius 21 m has a uniform 7 m wide outer path. Find the area of the path (π = 22/7).',
    '21 मी त्रिज्या वाले वृत्ताकार पार्क के बाहर 7 मी चौड़ा पथ है। पथ का क्षेत्रफल ज्ञात कीजिए (π = 22/7)।',
    ['1,078 m²', '1,056 m²', '1,122 m²', '980 m²'], ['1,078 मी²', '1,056 मी²', '1,122 मी²', '980 मी²'], 0,
    'Area = (22/7)(28 − 21)(28 + 21) = 22 × 49 = 1,078 m².',
    'क्षेत्रफल = (22/7) × 7 × 49 = 1,078 वर्ग मीटर।',
    'Use (R−r)(R+r) = 7 × 49 to cancel 7 cleanly!'
  ],
  [
    'pyq_q_100', 'Data Interpretation', 'quant__advanced_maths__di', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'In a pie chart of a ₹72,000 monthly budget, Education is 60° and Rent is 90°. How much more is spent on Rent than Education?',
    '₹72,000 के मासिक बजट के पाई चार्ट में शिक्षा 60° और किराया 90° है। शिक्षा से किराए पर कितना अधिक खर्च होता है?',
    ['₹4,000', '₹5,000', '₹6,000', '₹7,200'], ['₹4,000', '₹5,000', '₹6,000', '₹7,200'], 2,
    '(90° − 60°)/360° × 72,000 = (1/12) × 72,000 = ₹6,000.',
    '(30/360) × 72,000 = ₹6,000।',
    '1° = ₹200 => 30° = ₹6,000.'
  ],
];

export const SSC_PYQ_QUANT_B: PyqQuestionSeed[] = hydratePyqTuples('quant', QUANT_PART_B);
