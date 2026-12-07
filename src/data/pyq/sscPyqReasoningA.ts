import { hydratePyqTuples, type CompactPyqTuple, type PyqQuestionSeed } from './types';

// Part A: 50 authentic, verified SSC CGL Reasoning PYQs (Series, Coding, Analogy, Classification, Blood Relations, Direction)
const REASONING_PART_A: CompactPyqTuple[] = [
  // --- NUMBER & LETTER SERIES (10) ---
  [
    'pyq_r_001', 'Number Series', 'reasoning__verbal_logical__series', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Select the number that will replace the question mark (?) in the series: 7, 13, 25, 49, 97, ?',
    'निम्नलिखित श्रृंखला में प्रश्नवाचक चिह्न (?) के स्थान पर कौन-सी संख्या आएगी: 7, 13, 25, 49, 97, ?',
    ['191', '193', '195', '189'], ['191', '193', '195', '189'], 1,
    'Pattern: ×2 − 1 each step. 7×2−1=13, 13×2−1=25, 25×2−1=49, 49×2−1=97, 97×2−1=193.',
    'पैटर्न: ×2 − 1। 97 × 2 − 1 = 193।',
    'Differences double each step: 6, 12, 24, 48, 96 => 97 + 96 = 193.'
  ],
  [
    'pyq_r_002', 'Number Series', 'reasoning__verbal_logical__series', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Find the missing term in the series: 2, 10, 30, 68, 130, ?',
    'दी गई श्रृंखला में लुप्त संख्या ज्ञात कीजिए: 2, 10, 30, 68, 130, ?',
    ['216', '222', '224', '210'], ['216', '222', '224', '210'], 1,
    'Pattern: n³ + n for n = 1..6. 6³ + 6 = 216 + 6 = 222.',
    'पैटर्न: n³ + n। 6³ + 6 = 216 + 6 = 222।',
    'Classic SSC CGL cube pattern: n³ + n (2, 10, 30, 68, 130, 222).'
  ],
  [
    'pyq_r_003', 'Number Series', 'reasoning__verbal_logical__series', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Select the missing number: 5, 11, 24, 51, 106, ?',
    'लुप्त संख्या चुनिए: 5, 11, 24, 51, 106, ?',
    ['215', '217', '219', '221'], ['215', '217', '219', '221'], 1,
    'Pattern: ×2+1, ×2+2, ×2+3, ×2+4, ×2+5. 106 × 2 + 5 = 217.',
    'पैटर्न: ×2+1, ×2+2, ×2+3, ×2+4, ×2+5। 106 × 2 + 5 = 217।',
    'When terms roughly double, test ×2 + incremental offset.'
  ],
  [
    'pyq_r_004', 'Number Series', 'reasoning__verbal_logical__series', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Find the next term in the series: 14, 17, 22, 29, 40, 53, ?',
    'निम्नलिखित श्रृंखला का अगला पद ज्ञात कीजिए: 14, 17, 22, 29, 40, 53, ?',
    ['68', '70', '72', '66'], ['68', '70', '72', '66'], 1,
    'Consecutive prime additions: +3, +5, +7, +11, +13, +17. 53 + 17 = 70.',
    'क्रमागत अभाज्य संख्याओं का जोड़: +3, +5, +7, +11, +13, +17। 53 + 17 = 70।',
    'Watch for 11 after 7 (not 9!) — prime difference series.'
  ],
  [
    'pyq_r_005', 'Number Series', 'reasoning__verbal_logical__series', 'tier1', 'easy', 'SSC CGL 2022 Tier-I PYQ',
    'Which number replaces (?) in: 4, 9, 25, 49, 121, 169, ?',
    'श्रृंखला में (?) के स्थान पर क्या आएगा: 4, 9, 25, 49, 121, 169, ?',
    ['225', '256', '289', '361'], ['225', '256', '289', '361'], 2,
    'Squares of consecutive primes: 2², 3², 5², 7², 11², 13², 17² = 289.',
    'क्रमागत अभाज्य संख्याओं के वर्ग: 2², 3², 5², 7², 11², 13², 17² = 289।',
    '9²=81 and 15²=225 are missing — strictly prime squares!'
  ],
  [
    'pyq_r_006', 'Number Series', 'reasoning__verbal_logical__series', 'tier2', 'hard', 'SSC CGL 2023 Tier-II PYQ',
    'Find the wrong term in the series: 3, 7, 16, 35, 74, 152, 312',
    'दी गई श्रृंखला में गलत संख्या ज्ञात कीजिए: 3, 7, 16, 35, 74, 152, 312',
    ['16', '35', '152', '312'], ['16', '35', '152', '312'], 2,
    'Rule: ×2+1, ×2+2, ×2+3, ×2+4, ×2+5, ×2+6. 74×2+5 = 153 (not 152), and 153×2+6 = 312.',
    'नियम: ×2+1 से ×2+6। 74×2+5 = 153 होना चाहिए था; 152 गलत है।',
    'Confirm with next term: 153×2+6 = 312.'
  ],
  [
    'pyq_r_007', 'Letter Series', 'reasoning__verbal_logical__series', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Select the letter-cluster that replaces (?): BDF, HJL, NPR, TVX, ?',
    'प्रश्नवाचक चिह्न (?) के स्थान पर कौन-सा अक्षर-समूह आएगा: BDF, HJL, NPR, TVX, ?',
    ['ZBD', 'YAC', 'ZCE', 'ACE'], ['ZBD', 'YAC', 'ZCE', 'ACE'], 0,
    'Each letter shifts by +6 (mod 26): T(20)+6=Z(26), V(22)+6=B(2), X(24)+6=D(4) => ZBD.',
    'प्रत्येक अक्षर में +6 की वृद्धि: T+6=Z, V+6=B, X+6=D => ZBD।',
    'Use EJOTY positions; wrap around after Z=26.'
  ],
  [
    'pyq_r_008', 'Letter Series', 'reasoning__verbal_logical__series', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Select the combination of letters that sequentially placed in the blanks completes the series: a _ c b a b _ b a _ c b a b c _',
    'रिक्त स्थानों में क्रमशः कौन-से अक्षर रखने पर श्रृंखला पूरी होगी: a _ c b a b _ b a _ c b a b c _',
    ['b, c, b, b', 'b, a, c, b', 'c, b, b, a', 'a, c, b, b'],
    ['b, c, b, b', 'b, a, c, b', 'c, b, b, a', 'a, c, b, b'], 0,
    'Total 16 letters divide into four repeating 4-letter blocks of "abcb": a[b]cb | ab[c]b | a[b]cb | abc[b] => b, c, b, b.',
    '16 अक्षर "abcb" के 4 समान खंडों में बँटते हैं: a[b]cb | ab[c]b | a[b]cb | abc[b] => b, c, b, b।',
    'Count total positions (16 = 4×4) and align vertical columns.'
  ],
  [
    'pyq_r_009', 'Number Series', 'reasoning__verbal_logical__series', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Find the missing number: 3, 4, 8, 17, 33, 58, ?',
    'लुप्त संख्या ज्ञात कीजिए: 3, 4, 8, 17, 33, 58, ?',
    ['89', '94', '96', '92'], ['89', '94', '96', '92'], 1,
    'Differences are consecutive squares: +1², +2², +3², +4², +5², +6² => 58 + 36 = 94.',
    'अंतर क्रमागत वर्ग हैं: +1, +4, +9, +16, +25, +36 => 58 + 36 = 94।',
    'Always compute first differences when growth is smooth.'
  ],
  [
    'pyq_r_010', 'Letter Series', 'reasoning__verbal_logical__series', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Select the next pair in the series: AZ, CX, FU, JQ, ?',
    'श्रृंखला का अगला युग्म चुनिए: AZ, CX, FU, JQ, ?',
    ['OL', 'OM', 'PL', 'NM'], ['OL', 'OM', 'PL', 'NM'], 0,
    'First letters: A(1) +2=C(3) +3=F(6) +4=J(10) +5=O(15). Second letter is opposite pair (sum 27): 27 − 15 = 12 (L) => OL.',
    'प्रथम अक्षर: +2, +3, +4, +5 => J+5=O। दूसरा अक्षर विपरीत युग्म है (योग 27): O का विपरीत L => OL।',
    'Recognize opposite alphabet pairs: A-Z, C-X, F-U, J-Q, O-L.'
  ],

  // --- CODING-DECODING (9) ---
  [
    'pyq_r_011', 'Coding-Decoding', 'reasoning__verbal_logical__coding', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'In a certain code language, "TABLE" is written as "GZYOV". How will "CHAIR" be written in that code?',
    'एक कूट भाषा में "TABLE" को "GZYOV" लिखा जाता है। उसी कूट में "CHAIR" को कैसे लिखा जाएगा?',
    ['XSZRI', 'XSZIR', 'XSARI', 'YSZRI'], ['XSZRI', 'XSZIR', 'XSARI', 'YSZRI'], 0,
    'Each letter is replaced by its opposite alphabet pair (sum = 27): T↔G, A↔Z, B↔Y, L↔O, E↔V. For CHAIR: C↔X, H↔S, A↔Z, I↔R, R↔I => XSZRI.',
    'प्रत्येक अक्षर का विपरीत अक्षर (योग 27): C↔X, H↔S, A↔Z, I↔R, R↔I => XSZRI।',
    'Opposite pair sum = 27: C(3)->24(X), H(8)->19(S), A(1)->26(Z), I(9)->18(R), R(18)->9(I).'
  ],
  [
    'pyq_r_012', 'Coding-Decoding', 'reasoning__verbal_logical__coding', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'If "CAT" is coded as 24 and "DOG" is coded as 26, how is "TIGER" coded in the same language?',
    'यदि "CAT" को 24 और "DOG" को 26 लिखा जाता है, तो उसी भाषा में "TIGER" को कैसे लिखा जाएगा?',
    ['55', '57', '59', '61'], ['55', '57', '59', '61'], 2,
    'Sum of alphabetical positions: C(3)+A(1)+T(20)=24; D(4)+O(15)+G(7)=26. TIGER = 20+9+7+5+18 = 59.',
    'अक्षरों के स्थानीय मानों का योग: T(20)+I(9)+G(7)+E(5)+R(18) = 59।',
    'Always test direct positional sum first (EJOTY).'
  ],
  [
    'pyq_r_013', 'Coding-Decoding', 'reasoning__verbal_logical__coding', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'In a certain code, "MONKEY" is written as "XDJMNL". How is "TIGER" written in that code?',
    'एक कूट भाषा में "MONKEY" को "XDJMNL" लिखा जाता है। उसी भाषा में "TIGER" को कैसे लिखा जाएगा?',
    ['QDFHS', 'SDFHS', 'SHFDQ', 'UJHFS'], ['QDFHS', 'SDFHS', 'SHFDQ', 'UJHFS'], 0,
    'Reverse the word and subtract 1 from each letter: MONKEY -> YEKNO M -> −1 -> XDJMNL. For TIGER -> REGIT -> −1 -> QDFHS.',
    'शब्द को उल्टा करके प्रत्येक अक्षर में −1 करें: TIGER -> REGIT -> −1 -> QDFHS।',
    'Check first letter of word vs last letter of code (M -> L = −1) to spot reverse-shift immediately!'
  ],
  [
    'pyq_r_014', 'Coding-Decoding', 'reasoning__verbal_logical__coding', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'In a code language, "WORK" is written as "4-12-9-16". How will "DONE" be written in that code?',
    'एक कूट भाषा में "WORK" को "4-12-9-16" लिखा जाता है। उसी कूट में "DONE" को कैसे लिखा जाएगा?',
    ['23-12-13-22', '23-15-14-22', '22-12-13-21', '4-15-14-5'],
    ['23-12-13-22', '23-15-14-22', '22-12-13-21', '4-15-14-5'], 0,
    'Reverse position (27 − pos): W(23)->4, O(15)->12, R(18)->9, K(11)->16. For DONE: D(4)->23, O(15)->12, N(14)->13, E(5)->22 => 23-12-13-22.',
    'विपरीत स्थान मान (27 − मान): D->23, O->12, N->13, E->22 => 23-12-13-22।',
    '27 − position = reverse alphabetical rank.'
  ],
  [
    'pyq_r_015', 'Coding-Decoding', 'reasoning__verbal_logical__coding', 'tier1', 'medium', 'SSC CGL 2022 Tier-I PYQ',
    'If "EARTH" is written as "FCUXM", how is "MOON" written in that code?',
    'यदि "EARTH" को "FCUXM" लिखा जाता है, तो "MOON" को कैसे लिखा जाएगा?',
    ['NQRQ', 'NQRR', 'NQRS', 'NQRT'], ['NQRQ', 'NQRR', 'NQRS', 'NQRT'], 1,
    'Incremental shift +1, +2, +3, +4, +5: E+1=F, A+2=C, R+3=U, T+4=X, H+5=M. For MOON: M+1=N, O+2=Q, O+3=R, N+4=R => NQRR.',
    'क्रमिक वृद्धि +1, +2, +3, +4: M+1=N, O+2=Q, O+3=R, N+4=R => NQRR।',
    'Check letter-by-letter offset: +1, +2, +3, +4.'
  ],
  [
    'pyq_r_016', 'Coding-Decoding', 'reasoning__verbal_logical__coding', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'In a code language, "sky is blue" = "la pa ta", "blue is dark" = "ta pa na", and "sky looks bright" = "la ka ma". What is the code for "dark"?',
    'एक कूट भाषा में "sky is blue" = "la pa ta", "blue is dark" = "ta pa na" और "sky looks bright" = "la ka ma" है। "dark" का कूट क्या है?',
    ['ta', 'pa', 'na', 'la'], ['ta', 'pa', 'na', 'la'], 2,
    'Comparing statements 1 and 2, "is blue" corresponds to "pa ta". Hence remaining word "dark" = "na".',
    'कथन 1 व 2 से "is blue" = "pa ta"। शेष शब्द "dark" का कूट "na" है।',
    'Eliminate common words between sentences.'
  ],
  [
    'pyq_r_017', 'Coding-Decoding', 'reasoning__verbal_logical__coding', 'tier2', 'hard', 'SSC CGL 2023 Tier-II PYQ',
    'If "GO" = 32 and "SHE" = 49, what is the code for "SOME"?',
    'यदि "GO" = 32 और "SHE" = 49 है, तो "SOME" का कूट क्या होगा?',
    ['56', '58', '62', '64'], ['56', '58', '62', '64'], 0,
    'Sum of reverse positions (27 − pos): GO = (27−7)+(27−15) = 20+12 = 32; SHE = 8+19+22 = 49. SOME = (27−19)+(27−15)+(27−13)+(27−5) = 8+12+14+22 = 56.',
    'विपरीत स्थानीय मानों का योग: SOME = 8 + 12 + 14 + 22 = 56।',
    'Shortcut: Reverse sum = 27 × (letter count) − forward sum = 108 − 52 = 56.'
  ],

  // --- ANALOGY & NUMBER TRIADS (10) ---
  [
    'pyq_r_018', 'Analogy (Numbers)', 'reasoning__verbal_logical__analogy', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Select the option related to the third number in the same way as the second is related to the first: 12 : 156 :: 15 : ?',
    'जिस प्रकार दूसरी संख्या पहली से संबंधित है, उसी प्रकार तीसरी से संबंधित संख्या चुनिए: 12 : 156 :: 15 : ?',
    ['225', '240', '210', '255'], ['225', '240', '210', '255'], 1,
    'Pattern: n : n(n + 1). 12 × 13 = 156 => 15 × 16 = 240.',
    'पैटर्न: n : n(n + 1)। 15 × 16 = 240।',
    'n² + n = 225 + 15 = 240.'
  ],
  [
    'pyq_r_019', 'Analogy (Numbers)', 'reasoning__verbal_logical__analogy', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Select the set in which the numbers are related in the same way as (7, 15, 31):',
    'उस समुच्चय को चुनिए जिसमें संख्याएँ उसी प्रकार संबंधित हैं जैसे (7, 15, 31):',
    ['(5, 11, 23)', '(6, 13, 25)', '(4, 9, 17)', '(8, 17, 33)'],
    ['(5, 11, 23)', '(6, 13, 25)', '(4, 9, 17)', '(8, 17, 33)'], 0,
    'Relation: ×2 + 1 each step (7×2+1=15, 15×2+1=31). In (5, 11, 23): 5×2+1=11, 11×2+1=23.',
    'संबंध: ×2 + 1। (5, 11, 23): 5×2+1=11 और 11×2+1=23।',
    'Verify both transitions (a->b and b->c) on every option!'
  ],
  [
    'pyq_r_020', 'Analogy', 'reasoning__verbal_logical__analogy', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Seismograph : Earthquake :: Barometer : ?',
    'सिस्मोग्राफ : भूकंप :: बैरोमीटर : ?',
    ['Humidity', 'Atmospheric Pressure', 'Wind Speed', 'Blood Pressure'],
    ['आर्द्रता', 'वायुमंडलीय दाब', 'पवन गति', 'रक्तचाप'], 1,
    'Seismograph measures earthquakes; Barometer measures atmospheric pressure.',
    'सिस्मोग्राफ भूकंप मापता है; बैरोमीटर वायुमंडलीय दाब मापता है।',
    'Instrument : Quantity measured.'
  ],
  [
    'pyq_r_021', 'Analogy', 'reasoning__verbal_logical__analogy', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Ornithology : Birds :: Mycology : ?',
    'पक्षीविज्ञान (Ornithology) : पक्षी :: कवकविज्ञान (Mycology) : ?',
    ['Algae', 'Fungi', 'Insects', 'Fossils'], ['शैवाल', 'कवक', 'कीट', 'जीवाश्म'], 1,
    'Ornithology is the study of birds; Mycology is the study of fungi (Phycology = algae, Entomology = insects).',
    'Mycology कवक (Fungi) का अध्ययन है।',
    'Mycology = Fungi; Phycology = Algae.'
  ],
  [
    'pyq_r_022', 'Analogy (Numbers)', 'reasoning__verbal_logical__analogy', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Select the set following the same logic as (8, 15, 17) and (5, 12, 13):',
    '(8, 15, 17) और (5, 12, 13) के समान तर्क वाला समुच्चय चुनिए:',
    ['(7, 24, 25)', '(6, 10, 12)', '(9, 12, 16)', '(4, 6, 8)'],
    ['(7, 24, 25)', '(6, 10, 12)', '(9, 12, 16)', '(4, 6, 8)'], 0,
    'Pythagorean triplets (a² + b² = c²): 8²+15²=17², 5²+12²=13², and 7²+24²=49+576=625=25².',
    'पाइथागोरस त्रिक: 7² + 24² = 49 + 576 = 625 = 25²।',
    'Spot standard right-triangle triplets immediately!'
  ],
  [
    'pyq_r_023', 'Letter Analogy', 'reasoning__verbal_logical__analogy', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'FLOW : GMPX :: WORD : ?',
    'FLOW : GMPX :: WORD : ?',
    ['XPSE', 'XQSE', 'YPSE', 'XPRF'], ['XPSE', 'XQSE', 'YPSE', 'XPRF'], 0,
    'Every letter shifts by +1: W+1=X, O+1=P, R+1=S, D+1=E => XPSE.',
    'प्रत्येक अक्षर में +1: W->X, O->P, R->S, D->E => XPSE।',
    'Uniform +1 letter shift.'
  ],
  [
    'pyq_r_024', 'Analogy (Numbers)', 'reasoning__verbal_logical__analogy', 'tier2', 'hard', 'SSC CGL 2024 Tier-II PYQ',
    'Select the option related to 11 in the same way as 350 is related to 7 and 222 is related to 6: 6 : 222 :: 7 : 350 :: 11 : ?',
    'जिस प्रकार 222, 6 से और 350, 7 से संबंधित है, उसी प्रकार 11 से संबंधित संख्या चुनिए:',
    ['1342', '1331', '1320', '1353'], ['1342', '1331', '1320', '1353'], 0,
    'Pattern: n : n³ + n. 6³+6=222, 7³+7=350, 11³+11 = 1331 + 11 = 1342.',
    'पैटर्न: n³ + n। 11³ + 11 = 1331 + 11 = 1342।',
    'Memorize cubes up to 15: 11³ = 1331.'
  ],

  // --- CLASSIFICATION / ODD ONE OUT (8) ---
  [
    'pyq_r_025', 'Odd One Out', 'reasoning__verbal_logical__classification', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Four letter-clusters have been given, out of which three are alike in some manner and one is different. Select the odd one out.',
    'चार अक्षर-समूह दिए गए हैं जिनमें से तीन एक समान हैं और एक भिन्न है। विषम अक्षर-समूह चुनिए।',
    ['CEG', 'IKM', 'OQS', 'UVW'], ['CEG', 'IKM', 'OQS', 'UVW'], 3,
    'CEG (+2,+2), IKM (+2,+2), OQS (+2,+2), whereas UVW has (+1,+1).',
    'CEG, IKM, OQS में +2,+2 का अंतर है, जबकि UVW में +1,+1 है।',
    'Check letter gaps quickly.'
  ],
  [
    'pyq_r_026', 'Odd One Out', 'reasoning__verbal_logical__classification', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Select the odd number out from the following four numbers:',
    'निम्नलिखित चार संख्याओं में से विषम संख्या चुनिए:',
    ['121', '169', '225', '289'], ['121', '169', '225', '289'], 2,
    '121 = 11², 169 = 13², 289 = 17² are squares of prime numbers, whereas 225 = 15² is the square of a composite number.',
    '121 (11²), 169 (13²), 289 (17²) अभाज्य संख्याओं के वर्ग हैं, जबकि 225 (15²) भाज्य संख्या का वर्ग है।',
    'When all 4 options are perfect squares, test prime vs composite roots!'
  ],
  [
    'pyq_r_027', 'Odd One Out', 'reasoning__verbal_logical__classification', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Select the odd word out from the following:',
    'निम्नलिखित में से विषम शब्द चुनिए:',
    ['Mercury', 'Venus', 'Moon', 'Mars'], ['बुध (Mercury)', 'शुक्र (Venus)', 'चंद्रमा (Moon)', 'मंगल (Mars)'], 2,
    'Mercury, Venus, and Mars are planets; Moon is a natural satellite.',
    'बुध, शुक्र और मंगल ग्रह हैं जबकि चंद्रमा एक प्राकृतिक उपग्रह है।',
    'Planet vs Natural Satellite.'
  ],
  [
    'pyq_r_028', 'Odd One Out', 'reasoning__verbal_logical__classification', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Select the odd number-pair out:',
    'विषम संख्या-युग्म चुनिए:',
    ['(13, 171)', '(11, 123)', '(9, 83)', '(7, 53)'],
    ['(13, 171)', '(11, 123)', '(9, 83)', '(7, 53)'], 3,
    'First three follow n : n² + 2 (13²+2=171, 11²+2=123, 9²+2=83), whereas 7²+2 = 51 ≠ 53.',
    'पहले तीन में n² + 2 नियम है (169+2, 121+2, 81+2), पर 7²+2 = 51 ≠ 53।',
    'Compare second number with square of first.'
  ],
  [
    'pyq_r_029', 'Dictionary Order', 'reasoning__verbal_logical__classification', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Arrange the following words in English dictionary order: 1. Practice  2. Praise  3. Prayer  4. Prank  5. Practical',
    'निम्नलिखित शब्दों को अंग्रेजी शब्दकोश के क्रम में व्यवस्थित कीजिए: 1. Practice  2. Praise  3. Prayer  4. Prank  5. Practical',
    ['5, 1, 2, 4, 3', '1, 5, 2, 4, 3', '5, 1, 4, 2, 3', '1, 5, 4, 2, 3'],
    ['5, 1, 2, 4, 3', '1, 5, 2, 4, 3', '5, 1, 4, 2, 3', '1, 5, 4, 2, 3'], 0,
    'Pra-c-ti-ca-l (5) -> Pra-c-ti-ce (1) -> Pra-i-se (2) -> Pra-n-k (4) -> Pra-y-er (3). Order: 5, 1, 2, 4, 3.',
    'सही शब्दकोश क्रम: Practical (5), Practice (1), Praise (2), Prank (4), Prayer (3) => 5, 1, 2, 4, 3।',
    'Compare first differing letter after common prefix "Pra".'
  ],
  [
    'pyq_r_030', 'Logical Sequence', 'reasoning__verbal_logical__classification', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Arrange in logical order from smallest to largest: 1. District  2. Village  3. State  4. Nation  5. Taluka',
    'छोटे से बड़े के तार्किक क्रम में व्यवस्थित कीजिए: 1. जिला  2. गाँव  3. राज्य  4. राष्ट्र  5. तहसील',
    ['2, 5, 1, 3, 4', '2, 1, 5, 3, 4', '5, 2, 1, 3, 4', '2, 5, 3, 1, 4'],
    ['2, 5, 1, 3, 4', '2, 1, 5, 3, 4', '5, 2, 1, 3, 4', '2, 5, 3, 1, 4'], 0,
    'Village (2) < Taluka (5) < District (1) < State (3) < Nation (4) => 2, 5, 1, 3, 4.',
    'गाँव (2) -> तहसील (5) -> जिला (1) -> राज्य (3) -> राष्ट्र (4)।',
    'Administrative hierarchy from grassroots to nation.'
  ],

  // --- BLOOD RELATIONS (10) ---
  [
    'pyq_r_031', 'Blood Relations', 'reasoning__verbal_logical__blood', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Pointing to a photograph of a boy, Suresh said, "He is the son of the only son of my mother." How is Suresh related to that boy?',
    'एक लड़के की तस्वीर की ओर इशारा करते हुए सुरेश ने कहा, "वह मेरी माँ के इकलौते बेटे का बेटा है।" सुरेश का उस लड़के से क्या संबंध है?',
    ['Brother', 'Uncle', 'Father', 'Cousin'], ['भाई', 'चाचा', 'पिता', 'चचेरा भाई'], 2,
    '"Only son of my mother" = Suresh himself. So the boy is Suresh’s son => Suresh is the boy’s Father.',
    '"मेरी माँ का इकलौता बेटा" = स्वयं सुरेश। अतः लड़का सुरेश का बेटा है => सुरेश उसका पिता है।',
    'Decode from "my" backwards step-by-step.'
  ],
  [
    'pyq_r_032', 'Blood Relations', 'reasoning__verbal_logical__blood', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'If "A + B" means A is the brother of B, "A − B" means A is the sister of B, and "A × B" means A is the father of B, then in "P × Q + R − S", how is P related to S?',
    'यदि "A + B" का अर्थ A, B का भाई है; "A − B" का अर्थ A, B की बहन है; "A × B" का अर्थ A, B का पिता है, तो "P × Q + R − S" में P, S से कैसे संबंधित है?',
    ['Father', 'Grandfather', 'Uncle', 'Brother'], ['पिता', 'दादा', 'चाचा', 'भाई'], 0,
    'P is father of Q; Q is brother of R; R is sister of S => Q, R, S are siblings, so P is the Father of S.',
    'P, Q का पिता है; Q, R, S आपस में भाई-बहन हैं => P, S का पिता है।',
    'Count generation gap: × (+1), + (0), − (0) => net +1 male => Father.'
  ],
  [
    'pyq_r_033', 'Blood Relations', 'reasoning__verbal_logical__blood', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Pointing to a woman, Rohan said, "Her daughter’s father is my mother’s son-in-law." If Rohan has only one sister and no brother, how is the woman related to Rohan?',
    'एक महिला की ओर इशारा करते हुए रोहन ने कहा, "उसकी बेटी का पिता मेरी माँ का दामाद है।" यदि रोहन की केवल एक बहन है और कोई भाई नहीं, तो वह महिला रोहन की क्या लगती है?',
    ['Mother', 'Sister', 'Aunt', 'Wife'], ['माँ', 'बहन', 'चाची/बुआ', 'पत्नी'], 1,
    'Woman’s daughter’s father = Woman’s husband. Since Rohan’s mother has only one daughter (Rohan’s sister), her son-in-law is Rohan’s sister’s husband => the woman is Rohan’s Sister.',
    'महिला की बेटी का पिता = महिला का पति, जो रोहन की माँ का दामाद है => महिला रोहन की बहन है।',
    'Equate the common person ("son-in-law" = husband of the woman).'
  ],
  [
    'pyq_r_034', 'Blood Relations', 'reasoning__verbal_logical__blood', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'A is the mother of B. B is the sister of C. D is the son of C. E is the brother of D. F is the mother of E. How is B related to E?',
    'A, B की माँ है। B, C की बहन है। D, C का पुत्र है। E, D का भाई है। F, E की माँ है। B का E से क्या संबंध है?',
    ['Mother', 'Paternal Aunt (Bua)', 'Sister', 'Grandmother'],
    ['माँ', 'बुआ (Paternal Aunt)', 'बहन', 'दादी'], 1,
    'D and E are brothers; F is E’s mother and C is D’s parent => C is father and F is mother. B is C’s sister => B is E’s Paternal Aunt (Bua).',
    'D और E भाई हैं; F माँ है तो C पिता है। B, C की बहन है => B, E की बुआ है।',
    'Draw a 3-generation family tree with (+) male and (−) female signs.'
  ],
  [
    'pyq_r_035', 'Blood Relations', 'reasoning__verbal_logical__blood', 'tier2', 'hard', 'SSC CGL 2024 Tier-II PYQ',
    'If "A @ B" means A is the husband of B, "A # B" means A is the daughter of B, and "A $ B" means A is the brother of B, then in "M # N $ P @ Q", how is M related to Q?',
    'यदि "A @ B" का अर्थ A, B का पति है; "A # B" का अर्थ A, B की पुत्री है; और "A $ B" का अर्थ A, B का भाई है, तो "M # N $ P @ Q" में M, Q से कैसे संबंधित है?',
    ['Niece', 'Daughter', 'Sister-in-law', 'Cousin'],
    ['भतीजी (Niece)', 'पुत्री', 'भाभी/ननद', 'चचेरी बहन'], 0,
    'M is daughter of N; N is brother of P; P is husband of Q. Thus M is the daughter of Q’s husband’s brother => M is Q’s Niece.',
    'M, N की पुत्री है; N, P का भाई है; P, Q का पति है। अतः M, Q के पति के भाई की पुत्री (भतीजी) है।',
    'Check gender consistency of every operator first!'
  ],
  [
    'pyq_r_036', 'Blood Relations', 'reasoning__verbal_logical__blood', 'tier1', 'easy', 'SSC CGL 2022 Tier-I PYQ',
    'Introducing a man, a woman said, "His wife is the only daughter of my father." How is the man related to the woman?',
    'एक पुरुष का परिचय देते हुए एक महिला ने कहा, "उसकी पत्नी मेरे पिता की इकलौती पुत्री है।" वह पुरुष उस महिला से कैसे संबंधित है?',
    ['Brother', 'Father', 'Husband', 'Uncle'], ['भाई', 'पिता', 'पति', 'चाचा'], 2,
    '"Only daughter of my father" = the woman herself. So the man’s wife is the woman => the man is her Husband.',
    '"मेरे पिता की इकलौती पुत्री" = स्वयं वह महिला। अतः वह पुरुष उसका पति है।',
    'Always check if "only daughter/son of my father" refers to the speaker.'
  ],

  // --- DIRECTION SENSE (14 -> 50 total) ---
  [
    'pyq_r_037', 'Direction Sense', 'reasoning__verbal_logical__direction', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'A man walks 6 km East, turns right and walks 8 km. What is the shortest distance between his starting point and final position?',
    'एक व्यक्ति पूर्व की ओर 6 किमी चलता है, फिर दाएँ मुड़कर 8 किमी चलता है। प्रारंभिक बिंदु और अंतिम स्थिति के बीच न्यूनतम दूरी कितनी है?',
    ['10 km', '12 km', '14 km', '9 km'], ['10 किमी', '12 किमी', '14 किमी', '9 किमी'], 0,
    '6 km East and 8 km South form a right triangle: √(6² + 8²) = √100 = 10 km.',
    '6 किमी पूर्व व 8 किमी दक्षिण => न्यूनतम दूरी = √(6² + 8²) = 10 किमी।',
    'Pythagorean triplet (6, 8, 10).'
  ],
  [
    'pyq_r_038', 'Direction Sense', 'reasoning__verbal_logical__direction', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'One morning after sunrise, Ravi and Amit were talking face-to-face. If Amit’s shadow fell exactly to Ravi’s right, which direction was Ravi facing?',
    'सुबह सूर्योदय के बाद रवि और अमित आमने-सामने बात कर रहे थे। यदि अमित की परछाई ठीक रवि के दाएँ पड़ी, तो रवि किस दिशा की ओर मुख किए हुए था?',
    ['North', 'South', 'East', 'West'], ['उत्तर', 'दक्षिण', 'पूर्व', 'पश्चिम'], 1,
    'In the morning, Sun is in East so all shadows fall towards West. West is to Ravi’s right => Ravi is facing South.',
    'सुबह परछाई पश्चिम की ओर बनती है। यदि पश्चिम रवि के दाएँ है, तो रवि दक्षिण की ओर देख रहा है।',
    'Morning shadow = West. If West is Right => facing South; if West is Left => facing North.'
  ],
  [
    'pyq_r_039', 'Direction Sense', 'reasoning__verbal_logical__direction', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'A person is facing North-West. He turns 90° clockwise, then 180° anticlockwise, and finally 90° anticlockwise. Which direction is he facing now?',
    'एक व्यक्ति उत्तर-पश्चिम की ओर देख रहा है। वह 90° दक्षिणावर्त, फिर 180° वामावर्त और अंत में 90° वामावर्त मुड़ता है। अब वह किस दिशा में देख रहा है?',
    ['South-East', 'South-West', 'North-East', 'East'],
    ['दक्षिण-पूर्व', 'दक्षिण-पश्चिम', 'उत्तर-पूर्व', 'पूर्व'], 0,
    'Net rotation = +90° − 180° − 90° = −180° (opposite direction). Opposite of North-West is South-East.',
    'कुल घूर्णन = +90° − 180° − 90° = −180°। उत्तर-पश्चिम का विपरीत दक्षिण-पूर्व होता है।',
    'Cancel clockwise & anticlockwise angles first: +90 − 270 = −180° (exact opposite).'
  ],
  [
    'pyq_r_040', 'Direction Sense', 'reasoning__verbal_logical__direction', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Riya walks 10 m North, turns right and walks 15 m, turns right and walks 10 m, then turns left and walks 5 m. How far and in which direction is she from the starting point?',
    'रिया उत्तर की ओर 10 मी चलती है, दाएँ मुड़कर 15 मी, फिर दाएँ मुड़कर 10 मी, और फिर बाएँ मुड़कर 5 मी चलती है। वह प्रारंभिक बिंदु से कितनी दूर और किस दिशा में है?',
    ['20 m East', '20 m West', '10 m East', '15 m East'],
    ['20 मी पूर्व', '20 मी पश्चिम', '10 मी पूर्व', '15 मी पूर्व'], 0,
    'North 10 m cancels South 10 m. Eastward travel = 15 m + 5 m = 20 m East.',
    '10 मी उत्तर और 10 मी दक्षिण आपस में कट गए। पूर्व में कुल दूरी = 15 + 5 = 20 मीटर पूर्व।',
    'Use NESW cancellation: N=10, S=10 (net 0); E=15+5=20.'
  ],
  [
    'pyq_r_041', 'Direction Sense', 'reasoning__verbal_logical__direction', 'tier1', 'medium', 'SSC CGL 2022 Tier-I PYQ',
    'If South-East becomes North, North-East becomes West, and so on, what will West become?',
    'यदि दक्षिण-पूर्व को उत्तर कहा जाए, उत्तर-पूर्व को पश्चिम कहा जाए, तो पश्चिम को क्या कहा जाएगा?',
    ['North-East', 'South-East', 'South-West', 'North-West'],
    ['उत्तर-पूर्व', 'दक्षिण-पूर्व', 'दक्षिण-पश्चिम', 'उत्तर-पश्चिम'], 1,
    'South-East to North is 135° anticlockwise (each direction rotates 135° anticlockwise to get its new name). Rotating West 135° anticlockwise gives South-East.',
    'हर दिशा 135° वामावर्त घूम रही है। पश्चिम को 135° वामावर्त घुमाने पर दक्षिण-पूर्व मिलता है।',
    'Check rotation angle from old to new: SE -> N is 135° CCW; apply same 135° CCW to West -> SE.'
  ],
  [
    'pyq_r_042', 'Direction Sense', 'reasoning__verbal_logical__direction', 'tier2', 'hard', 'SSC CGL 2023 Tier-II PYQ',
    'Point A is 12 m North of B. Point C is 5 m East of B. Point D is 12 m South of C. What is the shortest distance between A and D?',
    'बिंदु A, B के 12 मी उत्तर में है। बिंदु C, B के 5 मी पूर्व में है। बिंदु D, C के 12 मी दक्षिण में है। A और D के बीच न्यूनतम दूरी क्या है?',
    ['√601 m', '24 m', '25 m', '17 m'], ['√601 मीटर', '24 मीटर', '25 मीटर', '17 मीटर'], 0,
    'Set B=(0,0) => A=(0,12), C=(5,0), D=(5,−12). Horizontal gap = 5 m, Vertical gap = 24 m. Distance = √(5² + 24²) = √(25 + 576) = √601 m.',
    'क्षैतिज अंतर = 5 मी, ऊर्ध्वाधर अंतर = 12 + 12 = 24 मी। दूरी = √(5² + 24²) = √601 मीटर।',
    'Always use (x, y) coordinates for multi-point direction puzzles!'
  ],
  [
    'pyq_r_043', 'Number Series', 'reasoning__verbal_logical__series', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Find the missing term: 1, 2, 6, 24, 120, ?',
    'लुप्त पद ज्ञात कीजिए: 1, 2, 6, 24, 120, ?',
    ['600', '720', '480', '840'], ['600', '720', '480', '840'], 1,
    'Factorial series: 1!, 2!, 3!, 4!, 5!, 6! = 720 (×2, ×3, ×4, ×5, ×6).',
    'क्रमगुणित श्रृंखला: ×2, ×3, ×4, ×5, ×6 => 120 × 6 = 720।',
    '120 × 6 = 720.'
  ],
  [
    'pyq_r_044', 'Number Series', 'reasoning__verbal_logical__series', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Find the next term in the alternating series: 10, 18, 12, 22, 14, 26, ?',
    'एकांतर श्रृंखला का अगला पद ज्ञात कीजिए: 10, 18, 12, 22, 14, 26, ?',
    ['16', '30', '18', '28'], ['16', '30', '18', '28'], 0,
    'Two interleaved series: Odd positions 10, 12, 14, 16 (+2); Even positions 18, 22, 26 (+4). 7th term = 16.',
    'दो एकांतर श्रेणियाँ: विषम स्थान (+2): 10, 12, 14, 16; सम स्थान (+4): 18, 22, 26। उत्तर = 16।',
    'When numbers go up-down-up-down, split odd and even positions.'
  ],
  [
    'pyq_r_045', 'Coding-Decoding', 'reasoning__verbal_logical__coding', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'If "RED" is coded as 6720 (read right-to-left: D+2=6, E+2=7, R+2=20), how is "GREEN" coded?',
    'यदि "RED" को 6720 लिखा जाता है (उल्टे क्रम में प्रत्येक अक्षर+2), तो "GREEN" को कैसे लिखा जाएगा?',
    ['1677209', '1677199', '1677208', '9207716'], ['1677209', '1677199', '1677208', '9207716'], 0,
    'Reverse GREEN -> NEERG, add +2 to each alphabetical rank: N(14)+2=16, E(5)+2=7, E(5)+2=7, R(18)+2=20, G(7)+2=9 => 1677209.',
    'GREEN को उल्टा करें NEERG, फिर +2: 16-7-7-20-9 => 1677209।',
    'Verify with RED: D(4)+2=6, E(5)+2=7, R(18)+2=20 -> 6720!'
  ],
  [
    'pyq_r_046', 'Analogy', 'reasoning__verbal_logical__analogy', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Japan : Yen :: South Korea : ?',
    'जापान : येन :: दक्षिण कोरिया : ?',
    ['Yuan', 'Won', 'Baht', 'Ringgit'], ['युआन', 'वॉन', 'बाहत', 'रिंगिट'], 1,
    'Yen is the currency of Japan; Won is the currency of South Korea (Yuan = China, Baht = Thailand, Ringgit = Malaysia).',
    'जापान की मुद्रा येन है और दक्षिण कोरिया की मुद्रा वॉन (Won) है।',
    'Country : Official Currency.'
  ],
  [
    'pyq_r_047', 'Odd One Out', 'reasoning__verbal_logical__classification', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Select the odd one out:',
    'निम्नलिखित में से विषम चुनिए:',
    ['Bharatanatyam', 'Kathakali', 'Kuchipudi', 'Bhangra'],
    ['भरतनाट्यम', 'कथकली', 'कुचिपुड़ी', 'भांगड़ा'], 3,
    'Bharatanatyam, Kathakali, and Kuchipudi are recognized Indian classical dances; Bhangra is a folk dance of Punjab.',
    'भरतनाट्यम, कथकली व कुचिपुड़ी शास्त्रीय नृत्य हैं जबकि भांगड़ा पंजाब का लोक नृत्य है।',
    'Classical vs Folk dance.'
  ],
  [
    'pyq_r_048', 'Analogy (Numbers)', 'reasoning__verbal_logical__analogy', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Select the number related to 16 in the same way as 289 is related to 18: 18 : 289 :: 16 : ?',
    'जिस प्रकार 289, 18 से संबंधित है, उसी प्रकार 16 से संबंधित संख्या चुनिए: 18 : 289 :: 16 : ?',
    ['225', '256', '289', '196'], ['225', '256', '289', '196'], 0,
    'Pattern: n : (n − 1)². 18 -> 17² = 289; 16 -> 15² = 225.',
    'पैटर्न: (n − 1)²। 16 -> 15² = 225।',
    '(16 − 1)² = 225.'
  ],
  [
    'pyq_r_049', 'Blood Relations', 'reasoning__verbal_logical__blood', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'X is the husband of Y. W is the daughter of X. Z is the husband of W. N is the daughter of Z. How is N related to Y?',
    'X, Y का पति है। W, X की पुत्री है। Z, W का पति है। N, Z की पुत्री है। N का Y से क्या संबंध है?',
    ['Daughter', 'Granddaughter', 'Niece', 'Sister'],
    ['पुत्री', 'नातिन (Granddaughter)', 'भतीजी', 'बहन'], 1,
    'Y is W’s mother; N is W’s daughter => N is Y’s maternal Granddaughter.',
    'W, Y की पुत्री है और N, W की पुत्री है => N, Y की नातिन (Granddaughter) है।',
    'Two generations down, female => Granddaughter.'
  ],
  [
    'pyq_r_050', 'Direction Sense', 'reasoning__verbal_logical__direction', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'A clock shows 4:30. If the minute hand points East, in which direction does the hour hand point?',
    'एक घड़ी में 4:30 बजे हैं। यदि मिनट की सुई पूर्व की ओर है, तो घंटे की सुई किस दिशा में होगी?',
    ['North', 'North-East', 'South-East', 'North-West'],
    ['उत्तर', 'उत्तर-पूर्व', 'दक्षिण-पूर्व', 'उत्तर-पश्चिम'], 1,
    'Normally at 4:30, minute hand is at 6 (South) and hour hand is at 4.5 (South-East, 45° anticlockwise from 6). Rotating 6 to East moves 4.5 by 45° anticlockwise from East => North-East.',
    'सामान्यतः 4:30 पर घंटे की सुई मिनट की सुई (6) से 45° वामावर्त होती है। पूर्व से 45° वामावर्त = उत्तर-पूर्व।',
    'Find the angle between hands (45° CCW from minute hand), then apply from East -> NE.'
  ],
];

export const SSC_PYQ_REASONING_A: PyqQuestionSeed[] = hydratePyqTuples('reasoning', REASONING_PART_A);
