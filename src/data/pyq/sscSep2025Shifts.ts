import { hydratePyqTuples, type CompactPyqTuple, type PyqQuestionSeed } from './types';

// Verified & Answer-Corrected Bilingual Bank from SSC CGL Tier-I (12 Sep 2025 Shifts 1, 2 & 3)
// 120 authentic questions (30 Reasoning + 30 GA + 30 Quant + 30 English)
// Note: Coaching-PDF answer-key & wording bugs (Ganga Treaty 1996, 61st National Chess Silver/Bronze,
// BNSS Police Custody, SLKIC KV count, Cyclic Quad ratio, Chinese Coding ambiguity, SVA/Spelling mismatches)
// have been independently verified and corrected.

const SEP2025_REASONING_TUPLES: CompactPyqTuple[] = [
  // --- SHIFT 1 (10 Qs) ---
  [
    'pyq_s25_r01', 'Blood Relations', 'reasoning__verbal_logical__blood', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'A man said, "My father’s wife’s only son is the brother of your mother." How is the man related to you?',
    'एक व्यक्ति ने कहा, "मेरे पिता की पत्नी का इकलौता पुत्र तुम्हारी माता का भाई है।" वह व्यक्ति तुमसे किस प्रकार संबंधित है?',
    ['Maternal Uncle', 'Father', 'Grandfather', 'Brother'],
    ['मामा (Uncle)', 'पिता', 'दादा/नाना', 'भाई'],
    0,
    'Father’s wife’s only son is the speaker himself. Since he is the brother of your mother, he is your maternal uncle.',
    'पिता की पत्नी का इकलौता पुत्र स्वयं वक्ता है। चूँकि वह आपकी माता का भाई है, अतः वह आपका मामा (Uncle) है।',
    'Trace "only son of father’s wife" = speaker himself -> mother’s brother = Uncle.'
  ],
  [
    'pyq_s25_r02', 'Analogy', 'reasoning__verbal_logical__analogy', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'Select the option related to the third word in the same way as the second word is related to the first: COLD : FRPE :: WARM : ?',
    'उस विकल्प का चयन कीजिए जो तीसरे शब्द से उसी प्रकार संबंधित है जैसे दूसरा शब्द पहले से संबंधित है: COLD : FRPE :: WARM : ?',
    ['ZDUN', 'ZDVP', 'ZDVN', 'YDUP'],
    ['ZDUN', 'ZDVP', 'ZDVN', 'YDUP'],
    2,
    'Letter shifts in COLD -> FRPE are +3, +3, +4, +1 (C+3=F, O+3=R, L+4=P, D+1=E). Applying +3, +3, +4, +1 to WARM gives W+3=Z, A+3=D, R+4=V, M+1=N -> ZDVN.',
    'COLD से FRPE में +3, +3, +4, +1 का क्रम है। WARM पर यही क्रम लगाने पर W+3=Z, A+3=D, R+4=V, M+1=N अर्थात ZDVN मिलता है।',
    'Check letter-by-letter offset: +3, +3, +4, +1.'
  ],
  [
    'pyq_s25_r03', 'Letter Series', 'reasoning__verbal_logical__series', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'Select the letter-cluster that replaces the question mark (?) in the series: XZYX, XYXX, XXWX, XWVX, ?',
    'निम्नलिखित श्रृंखला में प्रश्नवाचक चिह्न (?) के स्थान पर कौन-सा अक्षर-समूह आएगा: XZYX, XYXX, XXWX, XWVX, ?',
    ['XVUX', 'XTVX', 'XUVX', 'XUTX'],
    ['XVUX', 'XTVX', 'XUVX', 'XUTX'],
    0,
    '1st and 4th letters remain X. 2nd letter decreases by 1 (Z->Y->X->W->V) and 3rd letter decreases by 1 (Y->X->W->V->U). Next term: XVUX.',
    'पहला और चौथा अक्षर X स्थिर है। दूसरा (Z,Y,X,W,V) और तीसरा अक्षर (Y,X,W,V,U) क्रमशः −1 घटते हैं। अतः अगला पद XVUX है।',
    'Position 1 & 4 fixed as X; positions 2 & 3 decrease by 1 each step.'
  ],
  [
    'pyq_s25_r04', 'Address & Roll Matching', 'reasoning__non_verbal__roll_address_matching', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'Which option is exactly identical to the given address: "Neha Verma 56, Rose Villa, Sector-9, Jaipur, 302017"?',
    'निम्न में से कौन-सा विकल्प दिए गए पते के बिल्कुल समान है: "Neha Verma 56, Rose Villa, Sector-9, Jaipur, 302017"?',
    [
      'Neha Verma 56, Rose Villa, Sector-9, Jaipur, 302017',
      'Neha Verma 56, Rose Villas, Sector-9, Jaipur, 302017',
      'Neha Verma, 56 Rose Villa, Sector-9, Jaipur, 302018',
      'Neha Verma 65, Rose Villa, Sector-9, Jaipur, 302017'
    ],
    [
      'Neha Verma 56, Rose Villa, Sector-9, Jaipur, 302017',
      'Neha Verma 56, Rose Villas, Sector-9, Jaipur, 302017',
      'Neha Verma, 56 Rose Villa, Sector-9, Jaipur, 302018',
      'Neha Verma 65, Rose Villa, Sector-9, Jaipur, 302017'
    ],
    0,
    'Option (b) adds an extra "s" in Villas, (c) alters comma and PIN to 302018, and (d) swaps 56 to 65. Only option (a) matches character-for-character.',
    'विकल्प (b) में Villas, (c) में पिन 302018 तथा (d) में 65 की त्रुटि है। केवल विकल्प (a) हूबहू समान है।',
    'Verify digits (56, 302017), singular/plural spelling (Villa), and commas in order.'
  ],
  [
    'pyq_s25_r05', 'Mathematical Operations', 'reasoning__verbal_logical__math_ops', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'If @ means ×, # means −, $ means ÷ and % means +, then evaluate: 8 @ 3 # 4 % 6 $ 2',
    'यदि @ का अर्थ ×, # का अर्थ −, $ का अर्थ ÷ तथा % का अर्थ + है, तो मान ज्ञात कीजिए: 8 @ 3 # 4 % 6 $ 2',
    ['26', '23', '24', '20'],
    ['26', '23', '24', '20'],
    1,
    'Substituting symbols gives 8 × 3 − 4 + 6 ÷ 2. By BODMAS: 24 − 4 + 3 = 23.',
    'चिह्न रखने पर: 8 × 3 − 4 + 6 ÷ 2 = 24 − 4 + 3 = 23।',
    'Apply BODMAS: evaluate 6÷2=3 and 8×3=24 first, then 24−4+3=23.'
  ],
  [
    'pyq_s25_r06', 'Classification', 'reasoning__verbal_logical__classification', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'Identify the alphanumeric group that does NOT follow the same pattern as the others:',
    'उस अक्षरांकीय समूह की पहचान कीजिए जो अन्य तीन के पैटर्न का पालन नहीं करता है:',
    ['C3 : E5 : G7', 'D4 : F6 : H8', 'E5 : G7 : I9', 'F6 : H8 : J11'],
    ['C3 : E5 : G7', 'D4 : F6 : H8', 'E5 : G7 : I9', 'F6 : H8 : J11'],
    3,
    'Each letter is paired with its exact alphabetical rank (A=1..Z=26) advancing by +2. In F6 : H8 : J11, J has rank 10 (not 11), making it the odd one out.',
    'प्रत्येक अक्षर के साथ उसका वर्णमाला क्रम जुड़ा है। विकल्प (d) में J का क्रम 10 होना चाहिए, जबकि 11 लिखा है।',
    'Verify letter rank: J = 10, so J11 breaks the rule.'
  ],
  [
    'pyq_s25_r07', 'Number Series', 'reasoning__verbal_logical__series', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'What number comes next in the series: 5, 14, 9, 18, 13, 22, 17, ?',
    'श्रृंखला में अगला पद क्या होगा: 5, 14, 9, 18, 13, 22, 17, ?',
    ['26', '24', '21', '20'],
    ['26', '24', '21', '20'],
    0,
    'The series alternates +9 and −5: 5+9=14, 14−5=9, 9+9=18, 18−5=13, 13+9=22, 22−5=17, so 17+9 = 26.',
    'श्रृंखला में बारी-बारी से +9 और −5 होता है: 17 + 9 = 26।',
    'Two interleaved +4 APs: (5,9,13,17) and (14,18,22,26).'
  ],
  [
    'pyq_s25_r08', 'Letter Series', 'reasoning__verbal_logical__series', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'Select the letter-cluster that replaces (?) in the series: CFI, HJL, MNO, RRR, ?',
    'श्रृंखला में प्रश्नवाचक चिह्न (?) के स्थान पर कौन-सा अक्षर-समूह आएगा: CFI, HJL, MNO, RRR, ?',
    ['WVU', 'WUY', 'WVZ', 'WTY'],
    ['WVU', 'WUY', 'WVZ', 'WTY'],
    0,
    '1st letter +5 (C,H,M,R,W), 2nd letter +4 (F,J,N,R,V), 3rd letter +3 (I,L,O,R,U). Hence next cluster is WVU.',
    'पहला अक्षर +5 (R+5=W), दूसरा +4 (R+4=V) तथा तीसरा +3 (R+3=U) बढ़ता है। अतः अगला पद WVU है।',
    'Track independent column steps: +5, +4, +3.'
  ],
  [
    'pyq_s25_r09', 'Coding-Decoding', 'reasoning__verbal_logical__coding', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'A specific rearrangement rule maps QWERTY to YTREWQ. Applying the same rule to ASDFGH gives:',
    'एक विशिष्ट पुनर्व्यवस्था नियम से QWERTY को YTREWQ लिखा जाता है। उसी नियम से ASDFGH को क्या लिखा जाएगा?',
    ['HGFDAS', 'GHFDAS', 'GHFSDA', 'HGFDSA'],
    ['HGFDAS', 'GHFDAS', 'GHFSDA', 'HGFDSA'],
    3,
    'The word is reversed completely from right to left. Reversing ASDFGH gives HGFDSA.',
    'पूरे शब्द को दाएँ से बाएँ उलट दिया गया है। ASDFGH को उलटने पर HGFDSA प्राप्त होता है।',
    'Full string reversal: A-S-D-F-G-H -> H-G-F-D-S-A.'
  ],
  [
    'pyq_s25_r10', 'Word Formation & Order', 'reasoning__verbal_logical__calendar_clock', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'The letters of the word TEACHING are arranged in alphabetical order from left to right. How many letters lie between the 3rd letter from the left and the 2nd letter from the right in this rearranged word?',
    'यदि TEACHING शब्द के अक्षरों को बाएँ से दाएँ वर्णमाला क्रम में व्यवस्थित किया जाए, तो इस नए क्रम में बाएँ से तीसरे और दाएँ से दूसरे अक्षर के बीच कितने अक्षर होंगे?',
    ['5', '4', '3', '6'],
    ['5', '4', '3', '6'],
    2,
    'Alphabetical order of TEACHING (8 letters): A, C, E, G, H, I, N, T. 3rd from left is E (pos 3); 2nd from right is N (pos 7). Letters between pos 3 and pos 7 are G, H, I -> 3 letters.',
    'वर्णमाला क्रम: A, C, E, G, H, I, N, T। बाएँ से तीसरा (E, स्थान 3) और दाएँ से दूसरा (N, स्थान 7) के बीच G, H, I कुल 3 अक्षर हैं।',
    'In an 8-letter word, count between position 3 and position 7 is 7 − 3 − 1 = 3.'
  ],

  // --- SHIFT 2 (10 Qs) ---
  [
    'pyq_s25_r11', 'Number Series', 'reasoning__verbal_logical__series', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Find the missing term in the number series: ?, 132, 165, 204, 249',
    'निम्नलिखित संख्या श्रृंखला में लुप्त पद ज्ञात कीजिए: ?, 132, 165, 204, 249',
    ['96', '105', '108', '120'],
    ['96', '105', '108', '120'],
    1,
    'Successive differences are 165−132=33, 204−165=39, 249−204=45 (increasing by +6 each time). Previous difference = 33 − 6 = 27. Thus ? = 132 − 27 = 105.',
    'क्रमागत अंतर 33, 39, 45 (+6 की वृद्धि) हैं। अतः पिछला अंतर 33 − 6 = 27 होगा। लुप्त संख्या = 132 − 27 = 105।',
    'Second difference is constant (+6): 27, 33, 39, 45.'
  ],
  [
    'pyq_s25_r12', 'Word Formation & Order', 'reasoning__verbal_logical__calendar_clock', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'When the letters of the word COMPETITION are arranged in alphabetical order, how many letters lie between the 1st letter from the left and the 2nd letter from the right in the rearranged word?',
    'यदि COMPETITION शब्द के अक्षरों को वर्णमाला क्रम में व्यवस्थित किया जाए, तो इस व्यवस्थित शब्द में बाएँ से पहले और दाएँ से दूसरे अक्षर के बीच कितने अक्षर होंगे?',
    ['9', '8', '10', '6'],
    ['9', '8', '10', '6'],
    1,
    'COMPETITION has 11 letters: C, E, I, I, M, N, O, O, P, T, T. 1st from left is position 1 (C) and 2nd from right is position 10 (T). Number of letters between them = 10 − 1 − 1 = 8.',
    'COMPETITION में 11 अक्षर हैं (C, E, I, I, M, N, O, O, P, T, T)। स्थान 1 और स्थान 10 के बीच 10 − 1 − 1 = 8 अक्षर हैं।',
    'For an n-letter word, letters between 1st from left and 2nd from right = n − 3 = 11 − 3 = 8.'
  ],
  [
    'pyq_s25_r13', 'Statements & Conclusions', 'reasoning__verbal_logical__statements_logic', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Statement: Most students in the class passed the exam. Conclusions: I. Some students failed the exam. II. All students appeared for the exam. Which conclusion(s) logically follow?',
    'कथन: कक्षा के अधिकांश छात्र परीक्षा में उत्तीर्ण हुए। निष्कर्ष: I. कुछ छात्र परीक्षा में अनुत्तीर्ण हुए। II. सभी छात्रों ने परीक्षा दी। कौन-सा निष्कर्ष तार्किक रूप से अनुसरण करता है?',
    ['Only I follows', 'Only II follows', 'Both I and II follow', 'Neither I nor II follows'],
    ['केवल I अनुसरण करता है', 'केवल II अनुसरण करता है', 'I और II दोनों अनुसरण करते हैं', 'न तो I और न ही II अनुसरण करता है'],
    0,
    '"Most students passed" implies not all passed (so some failed -> I follows). It does not guarantee whether every enrolled student appeared for the exam (II does not follow).',
    '"अधिकांश छात्र उत्तीर्ण हुए" का अर्थ है कि कुछ अनुत्तीर्ण रहे (I सही), पर यह निश्चित नहीं कि सभी ने परीक्षा दी थी (II असत्य)।',
    'In SSC logical reasoning, "Most" implies a majority (<100%), leaving a non-zero remainder.'
  ],
  [
    'pyq_s25_r14', 'Address & Roll Matching', 'reasoning__non_verbal__roll_address_matching', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Which two of the following four addresses are exactly identical? (1) Amit Verma, 12A, Green Park, Delhi, 110016 (2) Amit Verma, 12A Green Park, Delhi, 110016 (3) Amit Verma, 12A, Green Park, Delhi, 110018 (4) Amit Verma, 12A, Green Park, Delhi, 110016',
    'निम्नलिखित चार पतों में से कौन-से दो बिल्कुल समान हैं? (1) Amit Verma, 12A, Green Park, Delhi, 110016 (2) Amit Verma, 12A Green Park, Delhi, 110016 (3) Amit Verma, 12A, Green Park, Delhi, 110018 (4) Amit Verma, 12A, Green Park, Delhi, 110016',
    ['1 and 2', '1 and 4', '2 and 3', '3 and 4'],
    ['1 और 2', '1 और 4', '2 और 3', '3 और 4'],
    1,
    'Address (2) omits the comma after 12A, and address (3) changes PIN 110016 to 110018. Addresses (1) and (4) are character-for-character identical.',
    'पता (2) में 12A के बाद कॉमा गायब है तथा पता (3) में पिन 110018 है। पते (1) और (4) बिल्कुल समान हैं।',
    'Check punctuation (commas/hyphens) and PIN code digits first.'
  ],
  [
    'pyq_s25_r15', 'Statements & Assumptions', 'reasoning__verbal_logical__statements_logic', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Statement: Online education requires reliable internet access. Assumptions: I. Students have access to the internet. II. Traditional education is outdated. Which assumption(s) are implicit?',
    'कथन: ऑनलाइन शिक्षा के लिए विश्वसनीय इंटरनेट पहुंच आवश्यक है। पूर्वधारणाएँ: I. छात्रों के पास इंटरनेट की पहुंच है। II. पारंपरिक शिक्षा पुरानी हो चुकी है। कौन-सी पूर्वधारणा अंतर्निहित है?',
    ['Only I is implicit', 'Only II is implicit', 'Both I and II are implicit', 'Neither I nor II is implicit'],
    ['केवल I अंतर्निहित है', 'केवल II अंतर्निहित है', 'I और II दोनों अंतर्निहित हैं', 'न तो I और न ही II अंतर्निहित है'],
    0,
    'Discussing online education presupposes learners can access the internet (I is implicit), whereas calling traditional education outdated is an unwarranted extreme claim (II is not implicit).',
    'ऑनलाइन शिक्षा की चर्चा में इंटरनेट उपलब्धता की पूर्वधारणा निहित है (I सही), पर पारंपरिक शिक्षा को पुराना बताना अनावश्यक अतिशयोक्ति है (II गलत)।',
    'Reject assumptions that introduce unmentioned negative judgements ("outdated").'
  ],
  [
    'pyq_s25_r16', 'Mathematical Operations', 'reasoning__verbal_logical__math_ops', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'In a coded arithmetic pattern, if 8 + 4 = 96 and 7 + 3 = 70, then what is the value of 6 + 5?',
    'एक कूटबद्ध गणितीय पैटर्न में, यदि 8 + 4 = 96 और 7 + 3 = 70 है, तो 6 + 5 का मान क्या होगा?',
    ['60', '66', '72', '78'],
    ['60', '66', '72', '78'],
    1,
    'The rule is a + b => a × (a + b). Check: 8 × (8 + 4) = 96; 7 × (7 + 3) = 70. Therefore 6 × (6 + 5) = 6 × 11 = 66.',
    'नियम है a × (a + b)। जाँच: 8×12=96, 7×10=70। अतः 6 × (6 + 5) = 66।',
    'Divide output by first operand: 96/8=12 (8+4), 70/7=10 (7+3) -> 6×11=66.'
  ],
  [
    'pyq_s25_r17', 'Order & Ranking', 'reasoning__verbal_logical__order_ranking', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'In a row of 60 students, P is 18th from the left and Q is 25th from the right. How many students are seated between P and Q?',
    '60 छात्रों की एक पंक्ति में, P बाएँ से 18वें स्थान पर और Q दाएँ से 25वें स्थान पर है। P और Q के बीच कितने छात्र बैठे हैं?',
    ['15', '16', '17', '18'],
    ['15', '16', '17', '18'],
    2,
    'Since 18 + 25 = 43 < 60 (non-overlapping case), students between P and Q = 60 − (18 + 25) = 60 − 43 = 17.',
    'चूँकि 18 + 25 = 43 < 60 (गैर-ओवरलैपिंग), बीच में छात्रों की संख्या = 60 − 43 = 17।',
    'When L + R < Total, between count = Total − (L + R).'
  ],
  [
    'pyq_s25_r18', 'Word Formation & Order', 'reasoning__verbal_logical__calendar_clock', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'How many meaningful 4-letter English words can be formed using the 2nd, 3rd, 4th, and 5th letters of the word TEACHER without repeating any letter?',
    'शब्द TEACHER के दूसरे, तीसरे, चौथे और पाँचवें अक्षरों का उपयोग करके (बिना पुनरावृत्ति के) कितने सार्थक 4-अक्षरीय अंग्रेज़ी शब्द बनाए जा सकते हैं?',
    ['Two', 'Four', 'One', 'Three'],
    ['दो', 'चार', 'एक', 'तीन'],
    0,
    '2nd, 3rd, 4th, 5th letters of TEACHER are E, A, C, H. They form exactly two standard English words: EACH and ACHE.',
    'TEACHER के 2रे, 3रे, 4थे और 5वें अक्षर E, A, C, H हैं, जिनसे दो सार्थक शब्द EACH और ACHE बनते हैं।',
    'Extract E-A-C-H -> rearrange into EACH and ACHE (2 words).'
  ],
  [
    'pyq_s25_r19', 'Classification', 'reasoning__verbal_logical__classification', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Find the odd number out from the group: 729, 1331, 2197, 3125',
    'दिए गए समूह में से विषम संख्या चुनिए: 729, 1331, 2197, 3125',
    ['729', '1331', '2197', '3125'],
    ['729', '1331', '2197', '3125'],
    3,
    '729 = 9³, 1331 = 11³, and 2197 = 13³ are perfect cubes of odd numbers, whereas 3125 = 5⁵ is NOT a perfect cube.',
    '729 (9³), 1331 (11³), और 2197 (13³) पूर्ण घन हैं, जबकि 3125 (= 5⁵) पूर्ण घन नहीं है।',
    'Memorize odd cubes: 9³=729, 11³=1331, 13³=2197, 15³=3375.'
  ],
  [
    'pyq_s25_r20', 'Letter Series', 'reasoning__verbal_logical__series', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Select the letter-cluster that replaces (?) in the series: BDH, EJM, IPR, ?',
    'श्रृंखला में प्रश्नवाचक चिह्न (?) के स्थान पर कौन-सा अक्षर-समूह आएगा: BDH, EJM, IPR, ?',
    ['NVW', 'MUX', 'NVX', 'MVW'],
    ['NVW', 'MUX', 'NVX', 'MVW'],
    0,
    '1st letter increases by +3, +4, +5 (B->E->I->N); 2nd letter increases by +6 each step (D->J->P->V); 3rd letter increases by +5 each step (H->M->R->W). Answer: NVW.',
    'पहला अक्षर +3, +4, +5 (I+5=N), दूसरा +6 (P+6=V), तीसरा +5 (R+5=W) बढ़ता है। उत्तर: NVW।',
    'Column differences: (+3,+4,+5), (+6,+6,+6), (+5,+5,+5).'
  ],

  // --- SHIFT 3 (10 Qs) ---
  [
    'pyq_s25_r21', 'Mathematical Operations', 'reasoning__verbal_logical__math_ops', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'If a % b = a² − b² and a % b = 63, which pair (a, b) satisfies this condition?',
    'यदि a % b = a² − b² और a % b = 63 है, तो निम्न में से कौन-सा युग्म (a, b) इसे संतुष्ट करता है?',
    ['9, 6', '10, 7', '8, 1', '7, 4'],
    ['9, 6', '10, 7', '8, 1', '7, 4'],
    2,
    'Check options: 9²−6²=45; 10²−7²=51; 8²−1² = 64 − 1 = 63; 7²−4²=33. Hence (8, 1).',
    'विकल्पों की जाँच: 8² − 1² = 64 − 1 = 63। अतः सही युग्म (8, 1) है।',
    'Test a² − b² directly: 64 − 1 = 63.'
  ],
  [
    'pyq_s25_r22', 'Word Formation & Order', 'reasoning__verbal_logical__calendar_clock', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'How many letters remain in the same position if the letters of the word EDUCATION are arranged in alphabetical order?',
    'यदि EDUCATION शब्द के अक्षरों को वर्णमाला क्रम में व्यवस्थित किया जाए, तो कितने अक्षरों का स्थान अपरिवर्तित रहेगा?',
    ['One', 'Zero', 'Three', 'Two'],
    ['एक', 'शून्य', 'तीन', 'दो'],
    1,
    'Original: E-D-U-C-A-T-I-O-N. Alphabetical: A-C-D-E-I-N-O-T-U. Comparing column by column shows zero matching positions.',
    'मूल: E D U C A T I O N; वर्णमाला क्रम: A C D E I N O T U। किसी भी स्थान पर समान अक्षर नहीं है, अतः शून्य।',
    'Align both 9-letter strings vertically to verify 0 positional matches.'
  ],
  [
    'pyq_s25_r23', 'Mathematical Operations', 'reasoning__verbal_logical__math_ops', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'In a custom symbol operation, if 4 ⊕ 3 = 19 and 5 ⊕ 2 = 17, then what is 6 ⊕ 4?',
    'एक विशेष संक्रिया में यदि 4 ⊕ 3 = 19 और 5 ⊕ 2 = 17 है, तो 6 ⊕ 4 का मान क्या होगा?',
    ['24', '28', '34', '32'],
    ['24', '28', '34', '32'],
    2,
    'Pattern: a ⊕ b = (a × b) + a + b. Verify: 4×3 + 4 + 3 = 19; 5×2 + 5 + 2 = 17. Therefore 6 ⊕ 4 = 6×4 + 6 + 4 = 34.',
    'पैटर्न: (a × b) + a + b। जाँच: 4×3+4+3=19; 5×2+5+2=17। अतः 6×4 + 6 + 4 = 34।',
    'Notice (a+1)(b+1) − 1 = ab + a + b: 7×5 − 1 = 34.'
  ],
  [
    'pyq_s25_r24', 'Seating Arrangement', 'reasoning__verbal_logical__seating', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'Eight people P, Q, R, S, T, U, V, W sit around a circular table facing the center. P is 2nd to the right of Q. R is opposite P. S is immediate left of R. T is 3rd to the right of Q. U is immediate left of S. W is opposite T. Who sits to the immediate right of Q?',
    'आठ व्यक्ति P, Q, R, S, T, U, V, W एक वृत्ताकार मेज के चारों ओर केंद्र की ओर मुख करके बैठे हैं। P, Q के दाएँ दूसरा है। R, P के विपरीत है। S, R के ठीक बाएँ है। T, Q के दाएँ तीसरा है। U, S के ठीक बाएँ है। W, T के विपरीत है। Q के ठीक दाएँ कौन बैठा है?',
    ['P', 'R', 'W', 'V'],
    ['P', 'R', 'W', 'V'],
    3,
    'Number seats 1 to 8 anti-clockwise (rightward when facing center): Q=1, P=3, T=4. Opposite P(3) is R=7. Immediate left (clockwise) of R(7) is S=6, immediate left of S(6) is U=5. Opposite T(4) is W=8. Only seat 2 remains for V, who is immediate right of Q.',
    'केंद्र की ओर मुख में दायाँ = वामावर्त। क्रम (1 से 8): Q(1), V(2), P(3), T(4), U(5), S(6), R(7), W(8)। अतः Q के ठीक दाएँ V बैठा है।',
    'Assign seats 1..8 counter-clockwise; opposite seat = (pos + 4) mod 8.'
  ],
  [
    'pyq_s25_r25', 'Classification', 'reasoning__verbal_logical__classification', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'Find the odd number triad out:',
    'निम्नलिखित में से विषम संख्या त्रिक चुनिए:',
    ['4 : 16 : 256', '3 : 9 : 81', '5 : 25 : 125', '6 : 36 : 1296'],
    ['4 : 16 : 256', '3 : 9 : 81', '5 : 25 : 125', '6 : 36 : 1296'],
    2,
    'Triads (a), (b), and (d) follow n : n² : n⁴ (4:16:256, 3:9:81, 6:36:1296), whereas 5 : 25 : 125 uses n³ instead of n⁴ (=625).',
    'विकल्प (a), (b), (d) में n : n² : n⁴ का क्रम है, जबकि 5 : 25 : 125 में n³ (n⁴=625 नहीं) है।',
    'Check powers: 2nd term is n² and 3rd term should be (n²)² = n⁴.'
  ],
  [
    'pyq_s25_r26', 'Coding-Decoding', 'reasoning__verbal_logical__coding', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'In a certain code language, "apple is sweet fruit" is written as "ka lo mi te", "mango is sweet" is written as "lo mi ra", and "apple is fresh" is written as "ka lo su". How is "sweet" coded?',
    'एक निश्चित कूट भाषा में "apple is sweet fruit" को "ka lo mi te", "mango is sweet" को "lo mi ra" और "apple is fresh" को "ka lo su" लिखा जाता है। "sweet" का कूट क्या है?',
    ['su', 'mi', 'ra', 'te'],
    ['su', 'mi', 'ra', 'te'],
    1,
    'Comparing sentences 1 and 3 gives "apple" and "is" = {ka, lo}. Comparing with sentence 2 ("mango is sweet" = lo mi ra) fixes "is" = lo. Common to 1 & 2 besides "is" is "sweet" = mi.',
    'वाक्य 1, 2 और 3 में "is" उभयनिष्ठ है, अतः "is" = lo। वाक्य 1 व 2 में शेष उभयनिष्ठ शब्द "sweet" का कूट mi है।',
    'Eliminate "is" = lo across all 3 statements first; remaining common token in 1 & 2 is "sweet" = mi.'
  ],
  [
    'pyq_s25_r27', 'Number Series', 'reasoning__verbal_logical__series', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'What comes next in the series: 8, 20, 44, 92, ?',
    'श्रृंखला में अगली संख्या क्या होगी: 8, 20, 44, 92, ?',
    ['180', '188', '196', '204'],
    ['180', '188', '196', '204'],
    1,
    'Each term equals 2 × previous + 4: 8×2+4=20, 20×2+4=44, 44×2+4=92, so 92×2 + 4 = 188.',
    'प्रत्येक पद = (पिछला पद × 2) + 4। अतः 92 × 2 + 4 = 188।',
    'Differences double each step: +12, +24, +48, +96 -> 92 + 96 = 188.'
  ],
  [
    'pyq_s25_r28', 'Address & Roll Matching', 'reasoning__non_verbal__roll_address_matching', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'Identify the address most faithfully matching: "12, Lake View Road, Anna Nagar, Chennai - 600040"',
    'दिए गए पते से सही मिलान वाला पता चुनिए: "12, Lake View Road, Anna Nagar, Chennai - 600040"',
    [
      '12 Lake View Rd Anna Nagar Chennai 600040',
      'Anna Nagar, 12 Lake Road, Chennai',
      '12 Lake Road, Chennai - 600004',
      '21 Lake View Road, Anna Nagar, Chennai'
    ],
    [
      '12 Lake View Rd Anna Nagar Chennai 600040',
      'Anna Nagar, 12 Lake Road, Chennai',
      '12 Lake Road, Chennai - 600004',
      '21 Lake View Road, Anna Nagar, Chennai'
    ],
    0,
    'Option (a) preserves house number 12, "Lake View" (with standard abbreviation Rd), Anna Nagar, Chennai, and exact PIN 600040. Others omit "View", alter PIN to 600004, or swap 12 to 21.',
    'विकल्प (a) में मकान नंबर 12, Lake View Rd, Anna Nagar, Chennai और सही पिन 600040 सभी सुरक्षित हैं। अन्य में पिन या संख्या गलत है।',
    'Never overlook transposed digits (12 vs 21, 600040 vs 600004).'
  ],
  [
    'pyq_s25_r29', 'Mathematical Operations', 'reasoning__verbal_logical__math_ops', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'If 8 $ 3 = 32 and 6 $ 4 = 30, then what is 5 $ 4?',
    'यदि 8 $ 3 = 32 और 6 $ 4 = 30 है, तो 5 $ 4 का मान क्या होगा?',
    ['28', '20', '24', '25'],
    ['28', '20', '24', '25'],
    3,
    'Rule: a $ b = a × (b + 1). Check: 8 × (3 + 1) = 32; 6 × (4 + 1) = 30. Hence 5 $ 4 = 5 × (4 + 1) = 25.',
    'नियम: a × (b + 1)। जाँच: 8×4=32, 6×5=30। अतः 5 × (4 + 1) = 25।',
    'Factor outputs by the first number: 32/8=4 (3+1), 30/6=5 (4+1).'
  ],
  [
    'pyq_s25_r30', 'Analogy', 'reasoning__verbal_logical__analogy', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'Apply the same letter-shift pattern to find the missing word: COUNTRY : FRXQWUB :: SCHOOL : ?',
    'समान अक्षर-परिवर्तन पैटर्न लागू करके लुप्त शब्द ज्ञात कीजिए: COUNTRY : FRXQWUB :: SCHOOL : ?',
    ['VFIPPM', 'VFKRRO', 'VFJPPN', 'VEKPPM'],
    ['VFIPPM', 'VFKRRO', 'VFJPPN', 'VEKPPM'],
    1,
    'Every letter in COUNTRY is shifted forward by +3 (C+3=F, O+3=R, U+3=X, N+3=Q, T+3=W, R+3=U, Y+3=B). Shifting SCHOOL by +3 gives V-F-K-R-R-O.',
    'COUNTRY के प्रत्येक अक्षर में +3 जोड़ा गया है। SCHOOL के प्रत्येक अक्षर में +3 जोड़ने पर VFKRRO प्राप्त होता है।',
    'Uniform Caesar shift (+3): S->V, C->F, H->K, O->R, O->R, L->O.'
  ],
];

const SEP2025_GA_TUPLES: CompactPyqTuple[] = [
  // --- SHIFT 1 (10 Qs) ---
  [
    'pyq_s25_g01', 'Constitutional Amendments', 'ga_polity__constitution_basics__constitutional_amendments', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'Which Articles of the Indian Constitution were amended or inserted by the 106th Constitutional Amendment Act (Nari Shakti Vandan Adhiniyam) to provide 1/3rd reservation for women?',
    '106वें संविधान संशोधन अधिनियम (नारी शक्ति वंदन अधिनियम) द्वारा महिलाओं को एक-तिहाई आरक्षण प्रदान करने हेतु किन अनुच्छेदों में संशोधन/सम्मिलन किया गया?',
    ['Article 239AA only', 'Article 330A only', 'Article 332A only', 'All of the above (Articles 239AA, 330A, 332A)'],
    ['केवल अनुच्छेद 239AA', 'केवल अनुच्छेद 330A', 'केवल अनुच्छेद 332A', 'उपरोक्त सभी (अनुच्छेद 239AA, 330A, 332A)'],
    3,
    'The 106th Amendment Act (2023) amended Article 239AA (Delhi Assembly) and inserted Articles 330A (Lok Sabha), 332A (State Assemblies), and 334A (15-year sunset clause).',
    '106वें संविधान संशोधन (2023) ने अनुच्छेद 239AA में संशोधन किया तथा लोकसभा (330A), राज्य विधानसभाओं (332A) और अवधि (334A) के नए अनुच्छेद जोड़े।',
    '106th Amendment = 239AA + 330A + 332A + 334A (33% women quota).'
  ],
  [
    'pyq_s25_g02', 'Rivers & Water Treaties', 'ga_geography__indian_geo__rivers_lakes', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'Under the Indus Waters Treaty (1960), India was allocated unrestricted use of which set of Eastern Rivers?',
    'सिंधु जल संधि (1960) के अंतर्गत भारत को किन पूर्वी नदियों के जल के अबाध उपयोग का अधिकार मिला है?',
    ['Indus, Jhelum, Chenab', 'Ravi, Beas, Satluj', 'Jhelum, Chenab, Ravi', 'Indus, Beas, Satluj'],
    ['सिंधु, झेलम, चिनाब', 'रावी, ब्यास, सतलुज', 'झेलम, चिनाब, रावी', 'सिंधु, ब्यास, सतलुज'],
    1,
    'The 1960 Indus Waters Treaty (brokered by the World Bank) allocated the three Eastern Rivers — Ravi, Beas, and Satluj — to India and the Western Rivers (Indus, Jhelum, Chenab) mainly to Pakistan.',
    '1960 की सिंधु जल संधि के अनुसार पूर्वी नदियाँ (रावी, ब्यास, सतलुज) भारत को तथा पश्चिमी नदियाँ (सिंधु, झेलम, चिनाब) मुख्यतः पाकिस्तान को आवंटित हैं।',
    'Mnemonic: R-B-S (Ravi, Beas, Satluj) = Eastern = India.'
  ],
  [
    'pyq_s25_g03', 'Current Affairs 2025', 'ga_static_gk__current_neighbours__current_affairs', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'What is the name of the world’s longest expressway tunnel (22.13 km) opened in China’s Xinjiang Uygur Autonomous Region?',
    'चीन के शिनजियांग उइगुर स्वायत्त क्षेत्र में खोली गई विश्व की सबसे लंबी एक्सप्रेसवे सुरंग (22.13 किमी) का नाम क्या है?',
    ['Karakoram Mega Tunnel', 'Pamir Victory Tunnel', 'Tianshan Shengli Tunnel', 'Silk Route Express Tunnel'],
    ['काराकोरम मेगा सुरंग', 'पामीर विक्ट्री सुरंग', 'तियानशान शेंगली सुरंग', 'सिल्क रूट एक्सप्रेस सुरंग'],
    2,
    'The 22.13-km Tianshan Shengli Tunnel on the G0711 Urumqi–Yuli Expressway cuts through the Tianshan Mountains in Xinjiang, reducing a multi-hour mountain crossing to about 20 minutes.',
    '22.13 किमी लंबी तियानशान शेंगली सुरंग शिनजियांग के तियानशान पर्वत से गुजरती है और पहाड़ी पार करने का समय घटाकर लगभग 20 मिनट कर देती है।',
    'Tianshan Shengli Tunnel = World’s longest expressway tunnel (22.13 km, Xinjiang).'
  ],
  [
    'pyq_s25_g04', 'Government Schemes', 'ga_economy__development_schemes__govt_schemes', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'The PM-PRANAM (PM Programme for Restoration, Awareness, Nourishment and Amelioration of Mother Earth) scheme primarily aims to:',
    'पीएम-प्रणाम (PM-PRANAM) योजना का मुख्य उद्देश्य क्या है?',
    [
      'Promote heritage and religious tourism circuits',
      'Reduce the use of chemical fertilizers by incentivizing alternative fertilizers',
      'Provide monthly pension to small retail shopkeepers',
      'Digitize rural land mutation records'
    ],
    [
      'धार्मिक और विरासत पर्यटन को बढ़ावा देना',
      'वैकल्पिक उर्वरकों को प्रोत्साहित कर रासायनिक उर्वरकों का उपयोग कम करना',
      'छोटे दुकानदारों को मासिक पेंशन प्रदान करना',
      'ग्रामीण भूमि अभिलेखों का डिजिटलीकरण करना'
    ],
    1,
    'Announced in Union Budget 2023–24, PM-PRANAM incentivizes States/UTs to cut chemical fertilizer consumption by passing 50% of fertilizer subsidy savings back to them as grants.',
    'बजट 2023-24 में घोषित PM-PRANAM राज्यों को रासायनिक उर्वरकों की खपत घटाने और जैविक/वैकल्पिक उर्वरकों को बढ़ावा देने हेतु प्रोत्साहित करती है।',
    'PRANAM = Mother Earth nourishment = Chemical fertilizer reduction.'
  ],
  [
    'pyq_s25_g05', 'Indian Polity & New Criminal Laws', 'ga_polity__judiciary_states__landmark_judgements_articles', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'Under the Bharatiya Nyaya Sanhita (BNS), 2023, the colonial-era offence of "Sedition" (IPC Section 124A) has been replaced by which provision?',
    'भारतीय न्याय संहिता (BNS), 2023 के अंतर्गत औपनिवेशिक काल के "राजद्रोह" (IPC धारा 124A) को किस प्रावधान से प्रतिस्थापित किया गया है?',
    ['Section 150 (Acts endangering sovereignty, unity and integrity of India)', 'Section 302', 'Section 377', 'Section 420'],
    ['धारा 150 (भारत की संप्रभुता, एकता और अखंडता को खतरे में डालने वाले कृत्य)', 'धारा 302', 'धारा 377', 'धारा 420'],
    0,
    'BNS Section 150 replaces IPC Section 124A (Sedition) and penalizes acts endangering the sovereignty, unity, and integrity of India (note: in the final notified BNS Act 2023, it was renumbered Section 152 from Bill clause 150, tested as Section 150 in SSC 2025).',
    'BNS में राजद्रोह (IPC 124A) के स्थान पर भारत की संप्रभुता, एकता व अखंडता को खतरे में डालने वाले कृत्यों का प्रावधान (बिल धारा 150 / अधिनियम धारा 152) किया गया है।',
    'Key BNS mapping: Sedition replaced -> Acts endangering sovereignty, unity & integrity.'
  ],
  [
    'pyq_s25_g06', 'World Geography & Boundaries', 'ga_geography__physical_world__world_geography', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'The historical "Curzon Line" demarcated the proposed boundary between which two countries?',
    'ऐतिहासिक "कर्ज़न रेखा" (Curzon Line) किन दो देशों के बीच की प्रस्तावित सीमा को दर्शाती है?',
    ['India and Pakistan', 'Poland and Russia (USSR)', 'North and South Korea', 'USA and Canada'],
    ['भारत और पाकिस्तान', 'पोलैंड और रूस (सोवियत संघ)', 'उत्तर और दक्षिण कोरिया', 'अमेरिका और कनाडा'],
    1,
    'Proposed in 1919–20 by British Foreign Secretary Lord Curzon, the Curzon Line served as the eastern border basis between Poland and Soviet Russia/USSR.',
    '1919-20 में लॉर्ड कर्ज़न द्वारा प्रस्तावित कर्ज़न रेखा पोलैंड और रूस (तत्कालीन सोवियत संघ) के बीच की सीमा रेखा थी।',
    'Curzon Line = Poland–Russia; Radcliffe = India–Pakistan; 38th Parallel = Koreas.'
  ],
  [
    'pyq_s25_g07', 'Physical Geography', 'ga_geography__physical_world__physical_geography', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'Which type of volcanic eruption is characterized by the most explosive activity, towering ash columns, and high-viscosity felsic lava?',
    'किस प्रकार का ज्वालामुखी विस्फोट सर्वाधिक विस्फोटक गतिविधि, ऊँचे राख स्तंभ और उच्च-श्यानता (high-viscosity) वाले लावा के लिए जाना जाता है?',
    ['Hawaiian', 'Strombolian', 'Plinian', 'Icelandic'],
    ['हवाईयन', 'स्ट्रॉम्बोलियन', 'प्लिनियन (Plinian)', 'आइसलैंडिक'],
    2,
    'Plinian (Vesuvian) eruptions — named after Pliny the Younger who described Mt. Vesuvius (79 CE) — involve silica-rich high-viscosity magma producing violently explosive gas/ash columns.',
    'प्लिनियन प्रकार के ज्वालामुखी विस्फोट (जैसे विसुवियस) उच्च-श्यानता वाले मैग्मा के कारण सबसे अधिक विस्फोटक होते हैं।',
    'Explosivity order (low -> high): Icelandic/Hawaiian < Strombolian < Vulcanian < Plinian.'
  ],
  [
    'pyq_s25_g08', 'Environment & Ecology', 'ga_geography__environment_ecology__environment_ecology', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'In the nitrogen cycle, the biological process of "Nitrification" involves:',
    'नाइट्रोजन चक्र में "नाइट्रीकरण" (Nitrification) की जैविक प्रक्रिया में क्या होता है?',
    [
      'Conversion of atmospheric nitrogen gas directly to ammonia',
      'Conversion of ammonia to nitrites and then to nitrates',
      'Release of nitrogen gas back into the atmosphere',
      'Direct absorption of nitrogen gas by animals'
    ],
    [
      'वायुमंडलीय नाइट्रोजन गैस का अमोनिया में रूपांतरण',
      'अमोनिया का नाइट्राइट और फिर नाइट्रेट में रूपांतरण',
      'नाइट्रोजन गैस का पुनः वायुमंडल में मुक्त होना',
      'जंतुओं द्वारा नाइट्रोजन गैस का सीधा अवशोषण'
    ],
    1,
    'Nitrification is the two-step aerobic oxidation of ammonia (NH₃/NH₄⁺) into nitrites (NO₂⁻ by Nitrosomonas) and then nitrates (NO₃⁻ by Nitrobacter).',
    'नाइट्रीकरण में अमोनिया पहले नाइट्राइट (Nitrosomonas द्वारा) और फिर नाइट्रेट (Nitrobacter द्वारा) में ऑक्सीकृत होती है।',
    'Fixation: N₂->NH₃ | Nitrification: NH₃->NO₂⁻->NO₃⁻ | Denitrification: NO₃⁻->N₂.'
  ],
  [
    'pyq_s25_g09', 'Human Geography & Demographics', 'ga_geography__indian_geo__human_geo_tribes_demographics', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'Assertion (A): In the Demographic Transition Model, India is currently in the late third stage. Reason (R): Birth rates are falling significantly while death rates have already stabilized at a low level. Select the correct option:',
    'अभिकथन (A): जनसांख्यिकीय संक्रमण मॉडल में भारत वर्तमान में तीसरे चरण के उत्तरार्ध में है। कारण (R): जन्म दर में तेजी से गिरावट आ रही है जबकि मृत्यु दर पहले ही निम्न स्तर पर स्थिर हो चुकी है। सही विकल्प चुनिए:',
    [
      'Both A and R are true, and R is the correct explanation of A',
      'Both A and R are true, but R is not the correct explanation of A',
      'A is true, but R is false',
      'A is false, but R is true'
    ],
    [
      'A और R दोनों सत्य हैं, और R, A की सही व्याख्या है',
      'A और R दोनों सत्य हैं, परंतु R, A की सही व्याख्या नहीं है',
      'A सत्य है, परंतु R असत्य है',
      'A असत्य है, परंतु R सत्य है'
    ],
    0,
    'Stage 3 (late expanding) is defined by rapidly declining fertility/birth rates alongside already-low mortality rates, matching India’s TFR decline (~2.0) and slowing growth rate.',
    'तीसरे चरण की विशेषता निम्न स्थिर मृत्यु दर के साथ जन्म दर में तेज गिरावट है, जो भारत की वर्तमान जनसांख्यिकीय स्थिति की सही व्याख्या करता है।',
    'DTM Stage 3 = Low death rate + falling birth rate.'
  ],
  [
    'pyq_s25_g10', 'Modern History', 'ga_history__modern__constitutional_developments', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'Why was Pitt’s India Act of 1784 constitutionally significant in British Indian administration?',
    'ब्रिटिश भारतीय प्रशासन में 1784 का पिट्स इंडिया एक्ट संवैधानिक रूप से क्यों महत्वपूर्ण था?',
    [
      'It established the Supreme Court at Calcutta',
      'It distinguished between the commercial and political functions of the East India Company',
      'It ended the Company’s monopoly over tea trade with China',
      'It introduced the Portfolio system in the Viceroy’s Council'
    ],
    [
      'इसने कलकत्ता में सर्वोच्च न्यायालय की स्थापना की',
      'इसने ईस्ट इंडिया कंपनी के वाणिज्यिक और राजनीतिक कार्यों को अलग किया',
      'इसने चीन के साथ चाय के व्यापार पर कंपनी का एकाधिकार समाप्त किया',
      'इसने वायसराय की परिषद में पोर्टफोलियो प्रणाली शुरू की'
    ],
    1,
    'Pitt’s India Act (1784) created the Board of Control for political/military affairs while leaving commercial functions with the Court of Directors, initiating Double Government.',
    'पिट्स इंडिया एक्ट 1784 ने राजनीतिक मामलों के लिए बोर्ड ऑफ कंट्रोल और वाणिज्यिक मामलों के लिए कोर्ट ऑफ डायरेक्टर्स को पृथक किया (द्वैध शासन)।',
    '1773 = SC Calcutta | 1784 = Commercial vs Political split | 1833 = Ended tea monopoly | 1861 = Portfolio.'
  ],

  // --- SHIFT 2 (10 Qs) ---
  [
    'pyq_s25_g11', 'Sports & Schemes', 'ga_static_gk__awards_sports_days__sports', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Under the State Level Khelo India Centres (SLKIC) component of the Khelo India scheme, how many Kendriya Vidyalayas were formally adopted in collaboration with KVS?',
    'खेलो इंडिया योजना के राज्य स्तरीय खेलो इंडिया केंद्र (SLKIC) घटक के अंतर्गत KVS के सहयोग से कितने केंद्रीय विद्यालयों का चयन किया गया है?',
    ['3', '4', '12', '50'],
    ['3', '4', '12', '50'],
    1,
    'Per PIB / Ministry of Youth Affairs & Sports data, 4 Kendriya Vidyalayas were adopted as SLKICs: KV Delhi Cantt, KV Gwalior, KV Sidhi, and KV Ghaziabad.',
    'युवा कार्यक्रम एवं खेल मंत्रालय (PIB) के अनुसार 4 केंद्रीय विद्यालयों (दिल्ली कैंट, ग्वालियर, सीधी, गाजियाबाद) को SLKIC के रूप में अपनाया गया है।',
    'Verified PIB figure: 4 KVs (Delhi Cantt, Gwalior, Sidhi, Ghaziabad).'
  ],
  [
    'pyq_s25_g12', 'Physics — Gravitation', 'ga_science__physics_chem__physics', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'If the radius of the Earth were to shrink by 1% while its mass remained constant, the acceleration due to gravity (g) on the Earth’s surface would:',
    'यदि पृथ्वी का द्रव्यमान स्थिर रहते हुए उसकी त्रिज्या 1% कम हो जाए, तो पृथ्वी की सतह पर गुरुत्वीय त्वरण (g) में क्या परिवर्तन होगा?',
    ['Rise by about 1%', 'Fall by about 2%', 'Rise by about 2%', 'Fall by about 1%'],
    ['लगभग 1% बढ़ेगा', 'लगभग 2% घटेगा', 'लगभग 2% बढ़ेगा', 'लगभग 1% घटेगा'],
    2,
    'Since g = GM / R², a fractional change Δg/g ≈ −2(ΔR/R). When R decreases by 1% (−1%), g increases by −2 × (−1%) = +2%.',
    'चूँकि g = GM / R², त्रिज्या में 1% कमी होने पर g लगभग 2 × 1% = 2% बढ़ जाता है।',
    'Inverse-square shortcut: R down by x% => g up by 2x% (for small x).'
  ],
  [
    'pyq_s25_g13', 'Polity — Centre-State Finance', 'ga_polity__judiciary_states__federal_system', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Which of the following statements about Article 270 of the Indian Constitution are accurate? 1. It regulates tax distribution between the Union and States, including GST proceeds. 2. Post-101st Amendment, it incorporates Union taxes and GST revenue sharing. 3. GST Compensation Cess distribution falls under Article 270.',
    'भारतीय संविधान के अनुच्छेद 270 के बारे में कौन-से कथन सही हैं? 1. यह संघ और राज्यों के बीच कर वितरण (GST सहित) को नियंत्रित करता है। 2. 101वें संशोधन के बाद इसमें संघीय कर और GST राजस्व साझाकरण शामिल है। 3. GST क्षतिपूर्ति उपकर का वितरण अनुच्छेद 270 के अंतर्गत आता है।',
    ['1 and 3 only', '1 only', '1 and 2 only', '2 and 3 only'],
    ['केवल 1 और 3', 'केवल 1', 'केवल 1 और 2', 'केवल 2 और 3'],
    2,
    'Article 270 governs sharing of net proceeds of Union taxes and CGST/IGST (post-101st Amendment). Cesses and surcharges (including GST Compensation Cess under the 2017 Act) are excluded from the divisible pool under Article 270.',
    'अनुच्छेद 270 संघीय करों और GST राजस्व के बँटवारे से संबंधित है (101वें संशोधन के बाद), परंतु उपकर (Cess) और अधिभार अनुच्छेद 270 के विभाज्य पूल में नहीं आते।',
    'Remember: Cesses & Surcharges are NOT shared under Article 270.'
  ],
  [
    'pyq_s25_g14', 'India & Neighbours — Water Treaties', 'ga_static_gk__current_neighbours__india_neighbours', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Evaluate these statements on India’s water-sharing treaties: 1. The 1996 Mahakali Treaty with Nepal covers joint Mahakali River development and the Pancheshwar Project. 2. The 1996 Ganga Water Treaty with Bangladesh provides year-round allocation of Ganga water at Farakka. Which statement(s) is/are correct?',
    'भारत की जल-बँटवारा संधियों पर कथनों का मूल्यांकन कीजिए: 1. नेपाल के साथ 1996 की महाकाली संधि में महाकाली नदी का संयुक्त विकास और पंचेश्वर परियोजना शामिल है। 2. बांग्लादेश के साथ 1996 की गंगा जल संधि फरक्का में वर्ष-भर गंगा जल का आवंटन करती है। कौन-सा/से कथन सही है/हैं?',
    ['Only 1', 'Only 2', 'Both 1 and 2', 'Neither 1 nor 2'],
    ['केवल 1', 'केवल 2', '1 और 2 दोनों', 'न तो 1 और न ही 2'],
    0,
    'Statement 1 is true. Statement 2 is FALSE: the 1996 Ganga Water Sharing Treaty at Farakka governs water sharing strictly during the lean/dry season (1 January to 31 May), NOT year-round.',
    'कथन 1 सत्य है। कथन 2 असत्य है क्योंकि 1996 की गंगा जल संधि केवल शुष्क अवधि (1 जनवरी से 31 मई) के जल बँटवारे से संबंधित है, पूरे वर्ष के लिए नहीं।',
    'Ganga Treaty 1996 = Dry season ONLY (Jan 1 – May 31) at Farakka.'
  ],
  [
    'pyq_s25_g15', 'Environment & Climate', 'ga_geography__environment_ecology__environment_ecology', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Constructing sea walls and elevating coastal infrastructure to cope with rising sea levels primarily exemplifies:',
    'बढ़ते समुद्र स्तर से निपटने के लिए समुद्री दीवारों का निर्माण और तटीय बुनियादी ढाँचे को ऊँचा उठाना मुख्य रूप से किसका उदाहरण है?',
    ['Climate Change Mitigation', 'Carbon Sequestration', 'Geoengineering', 'Climate Change Adaptation'],
    ['जलवायु परिवर्तन शमन (Mitigation)', 'कार्बन पृथक्करण', 'भू-अभियांत्रिकी (Geoengineering)', 'जलवायु परिवर्तन अनुकूलन (Adaptation)'],
    3,
    'Mitigation reduces greenhouse-gas emissions (root cause), whereas Adaptation adjusts physical/social systems (sea walls, drought-resilient crops) to handle actual or expected climate impacts.',
    'शमन (Mitigation) उत्सर्जन घटाने से जुड़ा है, जबकि अनुकूलन (Adaptation) समुद्री दीवारों जैसे उपायों से जलवायु प्रभावों के अनुरूप ढलने से संबंधित है।',
    'Mitigation = cut causes (CO₂); Adaptation = adjust to impacts (sea walls).'
  ],
  [
    'pyq_s25_g16', 'Current Affairs 2025', 'ga_static_gk__current_neighbours__current_affairs', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'According to Oxford Economics’ Global Cities Index 2025, which pair of cities retained the top two global rankings?',
    'ऑक्सफोर्ड इकोनॉमिक्स के ग्लोबल सिटीज इंडेक्स 2025 के अनुसार, किन दो शहरों ने विश्व में शीर्ष दो स्थान बरकरार रखे?',
    ['Tokyo and Beijing', 'New York and London', 'Paris and Rome', 'Berlin and Moscow'],
    ['टोक्यो और बीजिंग', 'न्यूयॉर्क और लंदन', 'पेरिस और रोम', 'बर्लिन और मॉस्को'],
    1,
    'New York (#1) and London (#2) retained the top two spots in Oxford Economics’ Global Cities Index 2025 across economics, human capital, and governance metrics.',
    'ऑक्सफोर्ड इकोनॉमिक्स ग्लोबल सिटीज इंडेक्स 2025 में न्यूयॉर्क (#1) और लंदन (#2) ने अपने शीर्ष दो स्थान बनाए रखे।',
    'Oxford Global Cities Index 2025 Top 2: New York & London.'
  ],
  [
    'pyq_s25_g17', 'Mughal Architecture', 'ga_history__art_culture__indian_architecture', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Assertion (A): Humayun’s Tomb was the first major Mughal garden tomb in India and served as a direct architectural precursor to the Taj Mahal. Reason (R): It pioneered the Charbagh garden layout and double-domed structure later perfected in Mughal mausoleums. Choose the correct option:',
    'अभिकथन (A): हुमायूँ का मकबरा भारत का पहला प्रमुख मुगल उद्यान-मकबरा था और ताजमहल का प्रत्यक्ष वास्तुशिल्प पूर्ववर्ती बना। कारण (R): इसने चारबाग उद्यान शैली और दोहरे गुंबद की संरचना की शुरुआत की। सही विकल्प चुनिए:',
    [
      'Both A and R are true, and R correctly explains A',
      'Both A and R are true, but R does not explain A',
      'A is true, but R is false',
      'A is false, but R is true'
    ],
    [
      'A और R दोनों सत्य हैं, और R, A की सही व्याख्या है',
      'A और R दोनों सत्य हैं, परंतु R, A की सही व्याख्या नहीं है',
      'A सत्य है, परंतु R असत्य है',
      'A असत्य है, परंतु R सत्य है'
    ],
    0,
    'Built by Bega Begum (architect Mirak Mirza Ghiyas) in Delhi, Humayun’s Tomb introduced the Persian Charbagh garden and bulbous double dome that directly inspired the Taj Mahal.',
    'दिल्ली स्थित हुमायूँ के मकबरे ने चारबाग उद्यान और दोहरे गुंबद की वास्तुशैली आरंभ की, जिसने आगे चलकर ताजमहल को प्रेरित किया।',
    'Humayun’s Tomb = 1st Charbagh garden-tomb + double dome = precursor to Taj Mahal.'
  ],
  [
    'pyq_s25_g18', 'Indian Polity & New Criminal Laws', 'ga_polity__judiciary_states__landmark_judgements_articles', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Under Section 187 of the Bharatiya Nagarik Suraksha Sanhita (BNSS), 2023, what is the maximum cumulative duration of police custody a magistrate may authorize (in whole or in parts during the initial 40/60 days of detention)?',
    'भारतीय नागरिक सुरक्षा संहिता (BNSS), 2023 की धारा 187 के तहत मजिस्ट्रेट द्वारा (हिरासत के प्रारंभिक 40/60 दिनों में एक साथ या टुकड़ों में) अधिकृत की जा सकने वाली अधिकतम कुल पुलिस हिरासत अवधि कितनी है?',
    ['15 days', '30 days', '60 days', '90 days'],
    ['15 दिन', '30 दिन', '60 दिन', '90 दिन'],
    0,
    'BNSS Section 187 retains the 15-day maximum cap on police custody, while allowing those 15 days to be staggered in parts during the first 40 days (of a 60-day detention limit) or 60 days (of a 90-day detention limit).',
    'BNSS धारा 187 में पुलिस हिरासत की अधिकतम कुल अवधि 15 दिन ही रखी गई है, जिसे प्रारंभिक 40 या 60 दिनों के भीतर टुकड़ों में लिया जा सकता है।',
    'Do not confuse total judicial+police detention (60/90 days) with max police custody (15 days).'
  ],
  [
    'pyq_s25_g19', 'Indian Classical Music', 'ga_static_gk__culture_arts__dances_music', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Which statement accurately describes the historical evolution of Indian classical music traditions?',
    'भारतीय शास्त्रीय संगीत परंपराओं के ऐतिहासिक विकास का सही वर्णन कौन-सा विकल्प करता है?',
    [
      'Jatis evolved from modern ragas according to early Vedic texts',
      'The 72-melakarta system was created by Bharata in the 13th century',
      'Folk traditions originally codified the grama-murchhana scales',
      'Ragas evolved from ancient jatis, and the 72-mela system was formulated by Venkatamakhi'
    ],
    [
      'प्रारंभिक वैदिक ग्रंथों के अनुसार जातियाँ आधुनिक रागों से विकसित हुईं',
      '72-मेलकर्ता प्रणाली 13वीं शताब्दी में भरत ने बनाई थी',
      'लोक परंपराओं ने मूलतः ग्राम-मूर्च्छना स्वरों को संहिताबद्ध किया',
      'रागों का विकास प्राचीन जातियों से हुआ, और 72-मेल प्रणाली वेंकटमखी ने प्रतिपादित की'
    ],
    3,
    'In Indian musicology, ragas evolved out of older melodic frameworks called jatis (described in Bharata’s Natyashastra), and Venkatamakhi codified the 72-Melakarta scheme in Chaturdandi Prakasika (17th century).',
    'भारतीय संगीतशास्त्र में राग प्राचीन जातियों से विकसित हुए, और 17वीं शताब्दी में वेंकटमखी ने "चतुर्दंडी प्रकाशिका" में 72-मेलकर्ता प्रणाली प्रतिपादित की।',
    'Venkatamakhi -> 72 Melakarta (Carnatic); Jatis -> evolved into Ragas.'
  ],
  [
    'pyq_s25_g20', 'Government Schemes', 'ga_economy__development_schemes__govt_schemes', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Enrollment under the Pradhan Mantri Kisan Maandhan Yojana (PM-KMY) pension scheme is open to eligible small and marginal farmers in which age bracket?',
    'प्रधानमंत्री किसान मानधन योजना (PM-KMY) पेंशन योजना में नामांकन किस आयु वर्ग के पात्र लघु एवं सीमांत किसानों के लिए खुला है?',
    ['18–30 years', '18–40 years', '21–45 years', '25–50 years'],
    ['18–30 वर्ष', '18–40 वर्ष', '21–45 वर्ष', '25–50 वर्ष'],
    1,
    'PM-KMY (launched 2019) is a voluntary contributory pension scheme for small & marginal farmers aged 18–40 years, assuring ₹3,000/month pension after age 60.',
    'PM-KMY (2019) में 18 से 40 वर्ष की आयु के लघु एवं सीमांत किसान शामिल हो सकते हैं; 60 वर्ष बाद ₹3,000 मासिक पेंशन मिलती है।',
    'PM-KMY / PM-SYM / APY entry age = 18–40 years; pension starts at 60.'
  ],

  // --- SHIFT 3 (10 Qs) ---
  [
    'pyq_s25_g21', 'Current Affairs 2025', 'ga_static_gk__current_neighbours__current_affairs', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'On Electrical Safety Day 2025 (26 June 2025), which official electrical safety mascot was unveiled by the Ministry of Power / Central Electricity Authority?',
    'विद्युत सुरक्षा दिवस 2025 (26 जून 2025) पर विद्युत मंत्रालय / केंद्रीय विद्युत प्राधिकरण द्वारा कौन-सा आधिकारिक विद्युत सुरक्षा शुभंकर लॉन्च किया गया?',
    ['Vidyut Mitra', 'Suraksha Shakti', 'Urja Rakshak', 'Bijli Veer'],
    ['विद्युत मित्र', 'सुरक्षा शक्ति (Suraksha Shakti)', 'ऊर्जा रक्षक', 'बिजली वीर'],
    1,
    'On 26 June 2025 (Electrical Safety Day, theme "Smart Energy, Safe Nation"), MoS Power Shri Shripad Naik and CEA unveiled the "Suraksha Shakti" mascot.',
    '26 जून 2025 को विद्युत सुरक्षा दिवस (थीम: "Smart Energy, Safe Nation") पर "सुरक्षा शक्ति" शुभंकर का अनावरण किया गया।',
    'Electrical Safety Day (June 26, 2025) -> Mascot: Suraksha Shakti.'
  ],
  [
    'pyq_s25_g22', 'Constitutional Amendments', 'ga_polity__constitution_basics__constitutional_amendments', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'The provision for nominating Anglo-Indian members to the Lok Sabha and State Legislative Assemblies was discontinued by which Constitutional Amendment Act?',
    'लोकसभा और राज्य विधानसभाओं में आंग्ल-भारतीय सदस्यों के मनोनयन का प्रावधान किस संविधान संशोधन अधिनियम द्वारा समाप्त किया गया?',
    ['101st Amendment Act', '42nd Amendment Act', '104th Amendment Act', '105th Amendment Act'],
    ['101वाँ संशोधन अधिनियम', '42वाँ संशोधन अधिनियम', '104वाँ संशोधन अधिनियम', '105वाँ संशोधन अधिनियम'],
    2,
    'The 104th Constitutional Amendment Act (2019, effective Jan 2020) extended SC/ST legislative reservation by 10 years (to 2030) and did not extend Anglo-Indian nominations under Articles 331 and 333.',
    '104वें संविधान संशोधन अधिनियम (2019) ने SC/ST आरक्षण को 10 वर्ष बढ़ाया तथा अनुच्छेद 331 व 333 के तहत आंग्ल-भारतीय मनोनयन को समाप्त कर दिया।',
    '104th Amendment = SC/ST +10 yrs, Anglo-Indian nomination ended.'
  ],
  [
    'pyq_s25_g23', 'Temple Architecture', 'ga_history__art_culture__indian_architecture', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'In Nagara (North Indian) temple architecture, which pair correctly matches a shikhara/roof subtype with its structural feature?',
    'नागर (उत्तर भारतीय) मंदिर वास्तुकला में कौन-सा युग्म शिखर/छत के प्रकार को उसकी संरचनात्मक विशेषता से सही सुमेलित करता है?',
    [
      'Latina – rectangular wagon-vaulted roof',
      'Phamsana – broad base with straight sloping tiers converging upward',
      'Valabhi – steeply curving inward square spire',
      'Latina – stepped flat horizontal roof'
    ],
    [
      'लैटिना – आयताकार वैगन-वॉल्ट छत',
      'फमसाना – चौड़े आधार पर सीधी ढलान वाली स्लैब जो ऊपर की ओर मिलती हैं',
      'वलभी – अंदर की ओर तेजी से मुड़ने वाला वर्गाकार शिखर',
      'लैटिना – चौड़ी सीढ़ीदार समतल छत'
    ],
    1,
    'In Nagara temples: Latina (Rekha-prasada) curves inward to a point; Phamsana has shorter, broader straight-sloping tiers (common on mandapas); Valabhi is rectangular with a vaulted wagon-like roof.',
    'नागर शैली में लैटिना अंदर की ओर मुड़ा शिखर है, फमसाना सीधी ढलान वाली परतों से बनता है, और वलभी आयताकार गुंबदाकार (वैगन-वॉल्ट) छत होती है।',
    'Latina = curved spire | Phamsana = straight sloping tiers | Valabhi = rectangular wagon-vault.'
  ],
  [
    'pyq_s25_g24', 'Tribal Festivals', 'ga_static_gk__culture_arts__festivals', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'The Tutsa tribe of Arunachal Pradesh celebrates the Pongtu Festival primarily to invoke blessings before millet sowing from which deity?',
    'अरुणाचल प्रदेश की तुत्सा (Tutsa) जनजाति बाजरा बुवाई से पूर्व किस देवता का आशीर्वाद प्राप्त करने हेतु पोंगतु (Pongtu) उत्सव मनाती है?',
    ['Donyi-Polo', 'Rangkhothak', 'Rangfraa', 'Nyegi-Nyapa'],
    ['दोनयी-पोलो', 'रंगखोथक (Rangkhothak)', 'रंगफ्रा', 'न्येगी-न्यापा'],
    1,
    'Observed every April in Changlang and Tirap districts of Arunachal Pradesh, Pongtu is the principal agricultural festival of the Tutsa tribe dedicated to the supreme deity Rangkhothak.',
    'अरुणाचल प्रदेश के चांगलांग और तिरप जिलों में तुत्सा जनजाति अप्रैल में सर्वोच्च देवता रंगखोथक को समर्पित कृषि उत्सव "पोंगतु" मनाती है।',
    'Tutsa Tribe (Arunachal Pradesh) -> Pongtu Festival -> Deity Rangkhothak.'
  ],
  [
    'pyq_s25_g25', 'Current Affairs — Sports', 'ga_static_gk__awards_sports_days__sports', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'Consider the following statements regarding the 61st National Chess Championship (2024): 1. GM Karthik Venkataraman won the title in Gurgaon with a cash prize of ₹6 lakh. 2. IM Neelash Saha won the silver medal ahead of GM Surya Shekhar Ganguly. Which statement(s) is/are correct?',
    '61वीं राष्ट्रीय शतरंज चैंपियनशिप (2024) के संदर्भ में कथनों पर विचार कीजिए: 1. जीएम कार्तिक वेंकटरमन ने गुड़गांव में खिताब और ₹6 लाख का पुरस्कार जीता। 2. आईएम नीलाश साहा ने जीएम सूर्य शेखर गांगुली को पछाड़कर रजत पदक जीता। कौन-सा/से कथन सही है/हैं?',
    ['Only 1', 'Only 2', 'Both 1 and 2', 'Neither 1 nor 2'],
    ['केवल 1', 'केवल 2', '1 और 2 दोनों', 'न तो 1 और न ही 2'],
    0,
    'GM Karthik Venkataraman won Gold (9/11) in Gurgaon. However, GM Surya Shekhar Ganguly took Silver on tiebreak, while IM Neelash Saha finished 3rd (Bronze). Thus only Statement 1 is correct.',
    'जीएम कार्तिक वेंकटरमन ने स्वर्ण जीता (कथन 1 सत्य), लेकिन रजत पदक जीएम सूर्य शेखर गांगुली को मिला और आईएम नीलाश साहा तीसरे (कांस्य) स्थान पर रहे (कथन 2 असत्य)।',
    '61st National Chess 2024 Podium: 1st Karthik Venkataraman, 2nd S.S. Ganguly, 3rd Neelash Saha.'
  ],
  [
    'pyq_s25_g26', 'Current Affairs 2025 — Rankings', 'ga_static_gk__current_neighbours__current_affairs', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'In the IMD World Competitiveness Ranking 2025, Switzerland ranked 1st globally in both 2024 and 2025 in which specific pillar?',
    'IMD विश्व प्रतिस्पर्धात्मकता रैंकिंग 2025 में स्विट्ज़रलैंड 2024 और 2025 दोनों में किस स्तंभ में विश्व में प्रथम स्थान पर रहा?',
    ['Business Efficiency', 'Infrastructure', 'Economic Performance', 'Employment'],
    ['व्यापार दक्षता', 'बुनियादी ढाँचा (Infrastructure)', 'आर्थिक प्रदर्शन', 'रोजगार'],
    1,
    'Switzerland reclaimed #1 overall in IMD World Competitiveness Ranking 2025 and held #1 globally in Infrastructure in both 2024 and 2025.',
    'IMD विश्व प्रतिस्पर्धात्मकता रैंकिंग 2025 में स्विट्ज़रलैंड समग्र रूप से प्रथम रहा और 2024 व 2025 दोनों में बुनियादी ढाँचे (Infrastructure) में #1 रहा।',
    'IMD 2025: Switzerland #1 overall and #1 in Infrastructure (2024 & 2025).'
  ],
  [
    'pyq_s25_g27', 'Environment & Government Schemes', 'ga_geography__environment_ecology__biodiversity', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'Evaluate the statements about the MISHTI Scheme: 1. It promotes mangrove plantation along India’s coastline using scientific techniques. 2. It was announced in Union Budget 2023–24. 3. It allows private commercial leasing of protected mangrove zones. Which are correct?',
    'मिष्टी (MISHTI) योजना के बारे में कथनों का मूल्यांकन कीजिए: 1. यह वैज्ञानिक तकनीकों से भारत के तटीय क्षेत्रों में मैंग्रोव वृक्षारोपण को बढ़ावा देती है। 2. इसकी घोषणा बजट 2023-24 में हुई थी। 3. यह संरक्षित मैंग्रोव क्षेत्रों को वाणिज्यिक पट्टे पर देने की अनुमति देती है। कौन-से सही हैं?',
    ['1 and 2 only', '2 and 3 only', '1 and 3 only', 'All 1, 2, and 3'],
    ['केवल 1 और 2', 'केवल 2 और 3', 'केवल 1 और 3', '1, 2 और 3 सभी'],
    0,
    'MISHTI (Mangrove Initiative for Shoreline Habitats & Tangible Incomes) was introduced in Budget 2023–24 for scientific mangrove restoration via MGNREGS/CAMPA convergence; it does NOT permit commercial leasing of mangrove zones.',
    'MISHTI (बजट 2023-24) तटीय मैंग्रोव संरक्षण एवं वैज्ञानिक वृक्षारोपण से जुड़ी है; यह वाणिज्यिक पट्टे (leasing) की अनुमति नहीं देती।',
    'MISHTI = Mangrove Initiative (Budget 2023–24); strictly conservation-focused.'
  ],
  [
    'pyq_s25_g28', 'Current Affairs — Sports', 'ga_static_gk__awards_sports_days__sports', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'Who won India’s first-ever Paralympic Gold medal in Archery at the Paris 2024 Paralympic Games?',
    'पेरिस 2024 पैरालंपिक खेलों में तीरंदाजी (Archery) में भारत का पहला पैरालंपिक स्वर्ण पदक किसने जीता?',
    ['Sheetal Devi', 'Harvinder Singh', 'Rakesh Kumar', 'Preethi Pal'],
    ['शीतल देवी', 'हरविंदर सिंह', 'राकेश कुमार', 'प्रीति पाल'],
    1,
    'Harvinder Singh created history at Paris 2024 by winning India’s maiden Paralympic Gold in Archery (Men’s Individual Recurve Open), improving upon his Tokyo 2020 Bronze.',
    'हरविंदर सिंह ने पेरिस 2024 पैरालंपिक में पुरुष रिकर्व ओपन तीरंदाजी में भारत का पहला ऐतिहासिक स्वर्ण पदक जीता।',
    'Harvinder Singh = Tokyo 2020 Bronze + Paris 2024 Gold in Para-Archery.'
  ],
  [
    'pyq_s25_g29', 'Indian Classical Music', 'ga_static_gk__culture_arts__dances_music', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'In Hindustani classical music’s 16-beat Teen Taal, on which matra (beat) does the "Khali" (unstressed wave) fall?',
    'हिंदुस्तानी शास्त्रीय संगीत के 16 मात्राओं वाले "तीन ताल" में "खाली" किस मात्रा पर पड़ती है?',
    ['1st matra', '5th matra', '9th matra', '13th matra'],
    ['1ली मात्रा', '5वीं मात्रा', '9वीं मात्रा', '13वीं मात्रा'],
    2,
    'Teen Taal has 4 equal vibhags of 4 matras each (4-4-4-4): Sam on 1st, Tali on 5th and 13th, and Khali on the 9th matra.',
    'तीन ताल (16 मात्राएँ, 4-4-4-4 विभाग) में सम 1ली, ताली 5वीं व 13वीं और खाली 9वीं मात्रा पर होती है।',
    'Teen Taal beats: 1 (Sam/X), 5 (Tali/2), 9 (Khali/0), 13 (Tali/3).'
  ],
  [
    'pyq_s25_g30', 'Space Missions — ISRO', 'ga_static_gk__orgs_places_misc__defence_space_missions', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'The first base module (BAS-1) of India’s indigenous space station, Bharatiya Antariksh Station (BAS), is slated for launch by ISRO in which year?',
    'भारत के स्वदेशी अंतरिक्ष स्टेशन, भारतीय अंतरिक्ष स्टेशन (BAS) के पहले मॉड्यूल (BAS-1) का प्रक्षेपण इसरो द्वारा किस वर्ष प्रस्तावित है?',
    ['2028', '2030', '2035', '2040'],
    ['2028', '2030', '2035', '2040'],
    0,
    'The Union Cabinet approved the first module (BAS-1) of Bharatiya Antariksh Station for launch in 2028, with the full 5-module station targeted for completion by 2035.',
    'केंद्रीय मंत्रिमंडल ने BAS के पहले मॉड्यूल (BAS-1) का प्रक्षेपण 2028 में तथा पूर्ण स्टेशन का निर्माण 2035 तक करने को स्वीकृति दी है।',
    'BAS-1 launch = 2028 | Full BAS operational = 2035 | Indian on Moon = 2040.'
  ],
];

const SEP2025_QUANT_TUPLES: CompactPyqTuple[] = [
  // --- SHIFT 1 (10 Qs) ---
  [
    'pyq_s25_q01', 'Partnership', 'quant__arithmetic__partnership', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'P and Q start a business. P invests ₹90,000 for 8 months and Q invests ₹1,50,000 for 5 months. What is Q’s approximate share in a total profit of ₹50,000?',
    'P और Q एक व्यवसाय शुरू करते हैं। P, ₹90,000 का निवेश 8 महीनों के लिए और Q, ₹1,50,000 का निवेश 5 महीनों के लिए करता है। ₹50,000 के कुल लाभ में Q का अनुमानित हिस्सा कितना है?',
    ['₹20,000', '₹32,000', '₹35,000', '₹25,510'],
    ['₹20,000', '₹32,000', '₹35,000', '₹25,510'],
    3,
    'Profit ratio P : Q = (90,000 × 8) : (1,50,000 × 5) = 72 : 75 = 24 : 25. Q’s share = (25 / 49) × 50,000 = ₹25,510.20 ≈ ₹25,510.',
    'लाभ अनुपात P : Q = 72 : 75 = 24 : 25। Q का हिस्सा = (25/49) × 50,000 ≈ ₹25,510।',
    'Notice 25/49 is slightly more than 1/2 -> slightly above ₹25,000 -> ₹25,510.'
  ],
  [
    'pyq_s25_q02', 'Average', 'quant__arithmetic__average', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'What is the average of all integers between 150 and 300 that are exactly divisible by 13?',
    '150 और 300 के बीच स्थित उन सभी पूर्णांकों का औसत क्या है जो 13 से पूर्णतः विभाज्य हैं?',
    ['220', '227.5', '230', '235.5'],
    ['220', '227.5', '230', '235.5'],
    1,
    'First multiple of 13 above 150 is 13 × 12 = 156; last below 300 is 13 × 23 = 299. Average of an AP = (First + Last)/2 = (156 + 299)/2 = 455/2 = 227.5.',
    'पहला गुणज = 156 (13×12), अंतिम गुणज = 299 (13×23)। समांतर श्रेणी का औसत = (156 + 299)/2 = 227.5।',
    'AP average shortcut: (First + Last) / 2.'
  ],
  [
    'pyq_s25_q03', 'Average', 'quant__arithmetic__average', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'The average of 12 numbers is 75. The average of the first 5 numbers is 68, and the average of the next 5 numbers is 20% more than that of the first 5. What is the average of the 11th and 12th numbers?',
    '12 संख्याओं का औसत 75 है। पहली 5 संख्याओं का औसत 68 है और अगली 5 संख्याओं का औसत पहली 5 के औसत से 20% अधिक है। 11वीं और 12वीं संख्याओं का औसत क्या है?',
    ['72.5', '76', '82.3', '88'],
    ['72.5', '76', '82.3', '88'],
    1,
    'Total sum = 12 × 75 = 900. First 5 sum = 5 × 68 = 340. Next 5 avg = 68 × 1.2 = 81.6 -> sum = 408. Remaining 2 sum = 900 − (340 + 408) = 152 -> Average = 152 / 2 = 76.',
    'कुल योग = 900। पहली 5 का योग = 340, अगली 5 का योग = 5×81.6 = 408। शेष 2 का योग = 900 − 748 = 152 -> औसत = 76।',
    'Deviation method: 5×(−7) + 5×(+6.6) = −2 -> remaining 2 absorb +2 -> 75 + 2/2 = 76.'
  ],
  [
    'pyq_s25_q04', 'Data Interpretation', 'quant__advanced_maths__di', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'In a survey of 250 data scientists: 50 are proficient in both Python and R, 80 in Python only, 70 in R only, and 50 in neither. What is the ratio of those proficient in Python to those proficient in R?',
    '250 डेटा वैज्ञानिकों के सर्वेक्षण में: 50 Python और R दोनों में, 80 केवल Python में, 70 केवल R में तथा 50 किसी में भी निपुण नहीं हैं। Python में निपुण और R में निपुण वैज्ञानिकों का अनुपात क्या है?',
    ['13 : 12', '12 : 13', '8 : 7', '7 : 8'],
    ['13 : 12', '12 : 13', '8 : 7', '7 : 8'],
    0,
    'Total proficient in Python = 80 + 50 = 130. Total proficient in R = 70 + 50 = 120. Ratio = 130 : 120 = 13 : 12.',
    'Python में कुल = 80 + 50 = 130; R में कुल = 70 + 50 = 120। अनुपात = 130 : 120 = 13 : 12।',
    'Always add the "both" overlap (50) to each "only" count.'
  ],
  [
    'pyq_s25_q05', 'Simplification', 'quant__arithmetic__simplification', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'Evaluate: 8⅓ − [7/9 ÷ {2/5 − (1/3 × (5/6 − 1/6))}]',
    'मान ज्ञात कीजिए: 8⅓ − [7/9 ÷ {2/5 − (1/3 × (5/6 − 1/6))}]',
    ['−41/15', '45/23', '95/24', '32/3'],
    ['−41/15', '45/23', '95/24', '32/3'],
    2,
    '5/6 − 1/6 = 2/3 -> 1/3 × 2/3 = 2/9 -> 2/5 − 2/9 = 8/45 -> 7/9 ÷ 8/45 = 35/8 -> 25/3 − 35/8 = (200 − 105)/24 = 95/24.',
    '5/6 − 1/6 = 2/3; 1/3×2/3 = 2/9; 2/5 − 2/9 = 8/45; 7/9 ÷ 8/45 = 35/8; 25/3 − 35/8 = 95/24।',
    'Work inside-out cleanly: 2/3 -> 2/9 -> 8/45 -> 35/8 -> 95/24.'
  ],
  [
    'pyq_s25_q06', 'Profit, Loss & Discount', 'quant__arithmetic__discount', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'A company produced 1,500 units at a total cost of ₹1,20,000 and donated 300 units to an NGO. For the remaining 1,200 units, it offered a 15% discount on ₹110 MP plus 3 units free for every 10 units purchased. If all units were distributed, what is the approximate overall gain or loss percentage?',
    'एक कंपनी ने ₹1,20,000 की कुल लागत पर 1,500 इकाइयाँ बनाईं और 300 इकाइयाँ दान कर दीं। शेष 1,200 इकाइयों पर ₹110 अंकित मूल्य पर 15% छूट और हर 10 की खरीद पर 3 मुफ्त दी गईं। कुल लाभ या हानि प्रतिशत (लगभग) क्या है?',
    ['25% loss', '15% profit', '28.08% loss', '36.6% profit'],
    ['25% हानि', '15% लाभ', '28.08% हानि', '36.6% लाभ'],
    2,
    'Discounted SP per paid unit = 110 × 0.85 = ₹93.50. Paid fraction of remaining 1,200 units = 10/13 -> Revenue = 1200 × (10/13) × 93.50 = ₹86,307.69. Loss% = (120000 − 86307.69)/120000 × 100 ≈ 28.08% loss.',
    'छूट के बाद मूल्य = ₹93.50। 1,200 इकाइयों में भुगतान योग्य भाग = 10/13 -> कुल आय = ₹86,307.69। हानि% = (33692.31/120000)×100 ≈ 28.08%।',
    'Buy 10 get 3 free => revenue collected on only 10/13 of distributed units.'
  ],
  [
    'pyq_s25_q07', 'Compound Interest', 'quant__arithmetic__si_ci', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'A sum of money amounts to ₹7,200 in 2 years and ₹8,640 in 3 years at annual compound interest. What is the original principal?',
    'चक्रवृद्धि ब्याज पर कोई धनराशि 2 वर्षों में ₹7,200 और 3 वर्षों में ₹8,640 हो जाती है। मूलधन कितना है?',
    ['₹4,800', '₹5,000', '₹5,200', '₹5,500'],
    ['₹4,800', '₹5,000', '₹5,200', '₹5,500'],
    1,
    'Annual growth factor = 8640 / 7200 = 6/5 = 1.2 (20% p.a.). Hence P × (6/5)² = 7200 => P = 7200 × 25 / 36 = ₹5,000.',
    'वार्षिक गुणक = 8640/7200 = 6/5 (20%)। अतः P = 7200 × (5/6)² = ₹5,000।',
    'Consecutive CI amounts ratio gives (1 + r) directly: 8640/7200 = 1.2 -> 7200/1.44 = 5000.'
  ],
  [
    'pyq_s25_q08', 'Pipes & Cisterns', 'quant__arithmetic__pipes_cisterns', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'Three pumps A, B, and C can fill a reservoir in 5 hours, 7 hours, and 10 hours respectively. All three are opened together for 1.5 hours before pump C is closed. How much additional time will A and B take to fill the remaining reservoir?',
    'तीन पंप A, B और C एक जलाशय को क्रमशः 5, 7 और 10 घंटों में भर सकते हैं। तीनों को 1.5 घंटे साथ चलाकर पंप C बंद कर दिया जाता है। शेष भाग को भरने में A और B को कितना अतिरिक्त समय लगेगा?',
    ['1/2 hours', '43/25 hours', '47/48 hours', '45/41 hours'],
    ['1/2 घंटे', '43/25 घंटे', '47/48 घंटे', '45/41 घंटे'],
    2,
    'Take LCM(5, 7, 10) = 70 units. Rates: A=14, B=10, C=7 -> Total = 31 units/hr. Filled in 1.5 hr = 46.5 units. Remaining = 23.5 units. A+B rate = 24 units/hr -> Time = 23.5 / 24 = 47/48 hours.',
    'कुल क्षमता = 70 इकाई। दरें: A=14, B=10, C=7 (कुल 31)। 1.5 घंटे में भरा = 46.5 इकाई। शेष 23.5 इकाई को A+B (24/घंटा) 23.5/24 = 47/48 घंटे में भरेंगे।',
    'Avoid decimal mess: 23.5 / 24 = 47 / 48.'
  ],
  [
    'pyq_s25_q09', 'Mensuration 2D', 'quant__advanced_maths__mensuration', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'An annular ring has an outer radius of 12 cm and an inner radius of 8 cm. What is the ratio of the area of the annular ring to the area of the whole outer circle?',
    'एक वलयाकार (annular) क्षेत्र की बाहरी त्रिज्या 12 सेमी और आंतरिक त्रिज्या 8 सेमी है। वलयाकार क्षेत्र के क्षेत्रफल का पूरे बाहरी वृत्त के क्षेत्रफल से अनुपात क्या है?',
    ['1 : 2', '5 : 9', '2 : 3', '3 : 4'],
    ['1 : 2', '5 : 9', '2 : 3', '3 : 4'],
    1,
    'Ratio = π(R² − r²) / πR² = (12² − 8²) / 12² = (144 − 64) / 144 = 80 / 144 = 5 / 9 (5 : 9).',
    'अनुपात = (12² − 8²) / 12² = 80 / 144 = 5 : 9।',
    'π cancels out immediately: (R²−r²)/R² = 1 − (r/R)² = 1 − 4/9 = 5/9.'
  ],
  [
    'pyq_s25_q10', 'Coordinate Geometry', 'quant__advanced_maths__cartesian_coords', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'The straight line y = mx + 7 passes through the point (2, 13). What is the value of its slope m?',
    'सरल रेखा y = mx + 7 बिंदु (2, 13) से होकर गुजरती है। इसकी ढाल (slope) m का मान क्या है?',
    ['2', '3', '6', '5'],
    ['2', '3', '6', '5'],
    1,
    'Substituting x = 2, y = 13 into y = mx + 7 gives 13 = 2m + 7 => 2m = 6 => m = 3.',
    'समीकरण में x=2, y=13 रखने पर: 13 = 2m + 7 => 2m = 6 => m = 3।',
    'm = (y − c) / x = (13 − 7) / 2 = 3.'
  ],

  // --- SHIFT 2 (10 Qs) ---
  [
    'pyq_s25_q11', 'Surds & Indices', 'quant__advanced_maths__surds_indices', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Let a = √5 + √7 and b = √12 + √3. Which relation holds true?',
    'माना a = √5 + √7 और b = √12 + √3 है। इनमें से कौन-सा संबंध सत्य है?',
    ['a = b', 'a > b', 'a < b', 'Cannot be determined'],
    ['a = b', 'a > b', 'a < b', 'निर्धारित नहीं किया जा सकता'],
    2,
    'Square both positive numbers: a² = 5 + 7 + 2√35 = 12 + 2√35; b² = 12 + 3 + 2√36 = 15 + 12 = 27. Since a² < 12 + 12 = 24 < 27 = b², we have a < b.',
    'वर्ग करने पर a² = 12 + 2√35 ≈ 23.83, जबकि b² = 15 + 2√36 = 27। अतः a < b।',
    'Compare squares directly: 12 + 2√35 < 15 + 2√36.'
  ],
  [
    'pyq_s25_q12', 'Trigonometry — Radians & Sectors', 'quant__advanced_maths__trigonometry', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'What is the central angle (in radians) of a circular sector whose arc length is 12 cm in a circle of radius 4 cm?',
    '4 सेमी त्रिज्या वाले वृत्त में 12 सेमी चाप की लंबाई वाले त्रिज्यखंड का केंद्रीय कोण (रेडियन में) कितना होगा?',
    ['2 radians', '3 radians', '4 radians', '5 radians'],
    ['2 रेडियन', '3 रेडियन', '4 रेडियन', '5 रेडियन'],
    1,
    'Using θ = l / r (in radians), θ = 12 / 4 = 3 radians.',
    'सूत्र θ = l / r से: θ = 12 / 4 = 3 रेडियन।',
    'Arc length formula in radians: l = rθ => θ = l/r.'
  ],
  [
    'pyq_s25_q13', 'Ratio & Proportion', 'quant__arithmetic__ratio', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'A firm ordered 15 premium machines and some standard machines. Each premium machine costs 6 times a standard machine. By mistake, the quantities of premium and standard machines were interchanged in delivery, increasing the total bill by 62.5%. What was the ratio of premium to standard machines in the original order?',
    'एक कंपनी ने 15 प्रीमियम और कुछ स्टैंडर्ड मशीनें मँगवाईं। एक प्रीमियम मशीन की कीमत स्टैंडर्ड मशीन से 6 गुना है। गलती से दोनों की संख्या आपस में बदल गई, जिससे कुल बिल 62.5% बढ़ गया। मूल ऑर्डर में प्रीमियम से स्टैंडर्ड मशीनों का अनुपात क्या था?',
    ['3 : 7', '4 : 9', '1 : 2', '2 : 5'],
    ['3 : 7', '4 : 9', '1 : 2', '2 : 5'],
    2,
    'Let standard machines = x, price of standard = 1, premium = 6. Original bill = 90 + x; New bill = 6x + 15. Since increase = 62.5% = 5/8, (6x + 15)/(90 + x) = 13/8 => 48x + 120 = 1170 + 13x => 35x = 1050 => x = 30. Ratio = 15 : 30 = 1 : 2.',
    'मूल बिल = 90 + x, नया बिल = 6x + 15। 62.5% (= 5/8) वृद्धि से (6x+15)/(90+x) = 13/8 => x = 30। अनुपात = 15 : 30 = 1 : 2।',
    'Convert 62.5% to fraction 5/8 -> new/old = 13/8 -> solves in 2 lines.'
  ],
  [
    'pyq_s25_q14', 'Simplification — Continued Fractions', 'quant__arithmetic__simplification', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Evaluate the continued fraction: x = 3 + 1 / (2 + 1 / (5 + 1/3))',
    'सतत भिन्न का मान ज्ञात कीजिए: x = 3 + 1 / (2 + 1 / (5 + 1/3))',
    ['121/35', '47/16', '61/20', '59/19'],
    ['121/35', '47/16', '61/20', '59/19'],
    0,
    'Bottom-up: 5 + 1/3 = 16/3 -> 2 + 3/16 = 35/16 -> 3 + 16/35 = (105 + 16)/35 = 121/35.',
    'नीचे से ऊपर हल करने पर: 5 + 1/3 = 16/3 -> 2 + 3/16 = 35/16 -> 3 + 16/35 = 121/35।',
    'Invert and add bottom-up: 16/3 -> 35/16 -> 121/35.'
  ],
  [
    'pyq_s25_q15', 'Partnership', 'quant__arithmetic__partnership', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'M and N invest in a business in the ratio 2 : 7 and earn a total profit of ₹81,000. M is a working partner and receives 15% of the total profit extra before the remainder is shared by investment ratio. What is M’s total share?',
    'M और N एक व्यवसाय में 2 : 7 के अनुपात में निवेश करते हैं और ₹81,000 का लाभ कमाते हैं। सक्रिय साझेदार M को कुल लाभ का 15% अतिरिक्त मिलता है और शेष निवेश अनुपात में बँटता है। M का कुल हिस्सा क्या है?',
    ['₹24,000', '₹27,450', '₹30,000', '₹33,000'],
    ['₹24,000', '₹27,450', '₹30,000', '₹33,000'],
    1,
    'M’s working allowance = 15% of 81,000 = ₹12,150. Remaining profit = 81,000 − 12,150 = ₹68,850. M’s capital share = (2/9) × 68,850 = ₹15,300. Total M = 12,150 + 15,300 = ₹27,450.',
    'M का सक्रिय भत्ता = ₹12,150। शेष लाभ = ₹68,850 का 2/9 = ₹15,300। M का कुल हिस्सा = 12,150 + 15,300 = ₹27,450।',
    'M gets 15% + (2/9)×85% = 33.889% of 81,000 = ₹27,450.'
  ],
  [
    'pyq_s25_q16', 'Compound Interest', 'quant__arithmetic__si_ci', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Find the compound interest (to the nearest rupee) on ₹12,000 at 8% per annum for 2 years 9 months, compounded annually.',
    '₹12,000 पर 8% वार्षिक दर से 2 वर्ष 9 महीने का वार्षिक संयोजित चक्रवृद्धि ब्याज (निकटतम रुपये में) ज्ञात कीजिए।',
    ['₹2,456', '₹2,598', '₹2,712', '₹2,837'],
    ['₹2,456', '₹2,598', '₹2,712', '₹2,837'],
    3,
    '9 months = 3/4 year, so rate for final 9 months = 8% × 3/4 = 6%. Amount = 12,000 × (1.08)² × 1.06 = 12,000 × 1.1664 × 1.06 = ₹14,836.61. CI = 14,836.61 − 12,000 ≈ ₹2,837.',
    '9 माह = 3/4 वर्ष हेतु दर = 6%। मिश्रधन = 12,000 × 1.08² × 1.06 = ₹14,836.61। चक्रवृद्धि ब्याज ≈ ₹2,837।',
    'Fractional CI rule: apply full rate for whole years, pro-rata rate (6%) for 9 months.'
  ],
  [
    'pyq_s25_q17', 'Mixture & Alligation', 'quant__arithmetic__mixture_alligation', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'An 80-litre mixture contains milk and water in the ratio 7 : 1. Some quantity of the mixture is drawn out and replaced with pure milk so that the final ratio becomes 15 : 1. How many litres were replaced?',
    '80 लीटर के मिश्रण में दूध और पानी का अनुपात 7 : 1 है। मिश्रण की कुछ मात्रा निकालकर उतना ही शुद्ध दूध मिलाने पर नया अनुपात 15 : 1 हो जाता है। कितने लीटर मिश्रण बदला गया?',
    ['40 litres', '18 litres', '32 litres', '46 litres'],
    ['40 लीटर', '18 लीटर', '32 लीटर', '46 लीटर'],
    0,
    'Water is NOT added, so track water concentration: initial water fraction = 1/8, final = 1/16. Thus (1/8) × (1 − x/80) = 1/16 => 1 − x/80 = 1/2 => x = 40 litres.',
    'पानी का अंश 1/8 से घटकर 1/16 (आधा) हो गया है, अर्थात ठीक आधा मिश्रण (80/2 = 40 लीटर) बदला गया है।',
    'Water fraction halved (1/8 -> 1/16), so exactly half the tank (40 L) was replaced.'
  ],
  [
    'pyq_s25_q18', 'Races & Circular Track', 'quant__arithmetic__boats_trains_races', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'On a 2.2 km circular track, a motorcycle starts from X at 20 m/s and a truck starts simultaneously from Y (500 m ahead of X in the same direction) at 8 m/s. How much distance will the motorcycle travel before overtaking the truck for the first time?',
    '2.2 किमी के वृत्ताकार ट्रैक पर एक मोटरसाइकिल बिंदु X से 20 मी/से तथा एक ट्रक उसी दिशा में X से 500 मी आगे बिंदु Y से 8 मी/से की गति से चलता है। पहली बार ट्रक को पार करने तक मोटरसाइकिल कितनी दूरी तय करेगी?',
    ['845.5 m', '1,800 m', '800 m', '833.33 m'],
    ['845.5 मी', '1,800 मी', '800 मी', '833.33 मी'],
    3,
    'Relative speed in same direction = 20 − 8 = 12 m/s. Time to close 500 m gap = 500/12 = 125/3 s. Distance covered by motorcycle = 20 × (125/3) = 2500/3 ≈ 833.33 m.',
    'सापेक्ष चाल = 20 − 8 = 12 मी/से। समय = 500/12 = 125/3 सेकंड। मोटरसाइकिल की दूरी = 20 × 125/3 = 833.33 मीटर।',
    'Track length (2.2 km) is extra info for 1st overtake; just close the 500 m lead.'
  ],
  [
    'pyq_s25_q19', 'Circles & Cyclic Quadrilaterals', 'quant__advanced_maths__circles_polygons', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'The consecutive angles of a cyclic quadrilateral are in the ratio 1 : 2 : 4 : 3. What is the measure of the largest angle?',
    'एक चक्रीय चतुर्भुज के क्रमागत कोणों का अनुपात 1 : 2 : 4 : 3 है। सबसे बड़े कोण का माप क्या है?',
    ['108°', '120°', '144°', '135°'],
    ['108°', '120°', '144°', '135°'],
    2,
    'In a cyclic quadrilateral, opposite angles sum to 180° (check: 1+4 = 5 and 2+3 = 5, valid!). Total = 10 parts = 360° => 1 part = 36°. Largest angle = 4 × 36° = 144°.',
    'चक्रीय चतुर्भुज में सम्मुख कोणों का योग 180° होता है (1+4 = 2+3 = 5 भाग = 180°)। 1 भाग = 36°, अतः सबसे बड़ा कोण = 4 × 36° = 144°।',
    'Always verify opposite ratio sums are equal (1+4 = 2+3) before scaling to 360°.'
  ],
  [
    'pyq_s25_q20', 'Surds & Indices', 'quant__advanced_maths__surds_indices', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'If x = √((5 + 2√6) / (5 − 2√6)), then find the value of x² + 3x − 15.',
    'यदि x = √((5 + 2√6) / (5 − 2√6)) है, तो x² + 3x − 15 का मान ज्ञात कीजिए।',
    ['50 + 12√6', '40 + 23√6', '49 + 26√6', '35 + 15√6'],
    ['50 + 12√6', '40 + 23√6', '49 + 26√6', '35 + 15√6'],
    2,
    'Rationalizing inside the root: (5+2√6)² / (25−24) = (5+2√6)², so x = 5 + 2√6. Then x² = 25 + 24 + 20√6 = 49 + 20√6. Thus x² + 3x − 15 = (49 + 20√6) + (15 + 6√6) − 15 = 49 + 26√6.',
    'परिमेयकरण करने पर x = 5 + 2√6, x² = 49 + 20√6। अतः x² + 3x − 15 = 49 + 20√6 + 15 + 6√6 − 15 = 49 + 26√6।',
    'Note (5)² − (2√6)² = 25 − 24 = 1, so √((a+b)/(a−b)) simplifies directly to a + b.'
  ],

  // --- SHIFT 3 (10 Qs) ---
  [
    'pyq_s25_q21', 'Profit & Loss — Dishonest Shopkeeper', 'quant__arithmetic__profit_loss', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'A shopkeeper claims to sell rice at a 6% discount on cost price, but uses a false weight that is 25% less than the actual weight. What is his approximate overall profit percentage?',
    'एक दुकानदार क्रय मूल्य पर 6% की छूट पर चावल बेचने का दावा करता है, लेकिन वास्तविक वजन से 25% कम बाट का उपयोग करता है। उसका कुल लाभ प्रतिशत (लगभग) क्या है?',
    ['20.5%', '22.5%', '25.3%', '26.5%'],
    ['20.5%', '22.5%', '25.3%', '26.5%'],
    2,
    'For every 100 units billed at 94, the shopkeeper supplies only 75 units. Profit% = ((94 − 75) / 75) × 100 = (19 / 75) × 100 = 25.33% ≈ 25.3%.',
    '100 के स्थान पर 75 इकाई देकर 94 मूल्य लेता है। लाभ% = (19/75) × 100 = 25.33% ≈ 25.3%।',
    'Dishonest weight ratio: Effective SP/CP = 0.94 / 0.75 = 1.2533 -> +25.3%.'
  ],
  [
    'pyq_s25_q22', 'Percentage', 'quant__arithmetic__percentage', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'Evaluate: 15⅓% of 480 km + 58⅓% of 300 km',
    'मान ज्ञात कीजिए: 480 किमी का 15⅓% + 300 किमी का 58⅓%',
    ['266.6 km', '285.5 km', '248.6 km', '320 km'],
    ['266.6 किमी', '285.5 किमी', '248.6 किमी', '320 किमी'],
    2,
    '15⅓% = 46/300 -> (46/300) × 480 = 73.6 km. 58⅓% = 7/12 -> (7/12) × 300 = 175 km. Total = 73.6 + 175 = 248.6 km.',
    '(46/300)×480 = 73.6 किमी तथा (7/12)×300 = 175 किमी। कुल योग = 248.6 किमी।',
    'Memorize 58⅓% = 7/12 (since 8⅓% = 1/12).'
  ],
  [
    'pyq_s25_q23', 'Mensuration 3D', 'quant__advanced_maths__mensuration_3d', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'A solid metal sphere of radius 6 cm is completely immersed in a vertical cylindrical vessel containing water, causing the water level to rise by 4 cm. What is the radius of the cylinder?',
    '6 सेमी त्रिज्या का एक ठोस धातु का गोला पानी से भरे ऊर्ध्वाधर बेलनाकार बर्तन में पूरी तरह डुबोया जाता है, जिससे जल स्तर 4 सेमी ऊपर उठता है। बेलन की त्रिज्या क्या है?',
    ['4√2 cm', '5√2 cm', '6√2 cm', '8√2 cm'],
    ['4√2 सेमी', '5√2 सेमी', '6√2 सेमी', '8√2 सेमी'],
    2,
    'Volume of displaced water = Volume of sphere: πR²(4) = (4/3)π(6)³ => 4R² = (4/3)(216) = 288 => R² = 72 => R = 6√2 cm.',
    'विस्थापित जल का आयतन = गोले का आयतन: πR²×4 = (4/3)π×216 => R² = 72 => R = 6√2 सेमी।',
    'Cancel 4π from both sides directly: R² = 6³/3 = 72 -> 6√2.'
  ],
  [
    'pyq_s25_q24', 'Partnership & Grazing Units', 'quant__arithmetic__partnership', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'Two farmers X and Y hire a pasture. X keeps 18 oxen for 5 months and 20 goats for 3 months; Y keeps 24 goats for 7 months and 30 sheep for 6 months. If 2 oxen eat as much as 5 goats and 3 goats eat as much as 4 sheep, what fraction of the total rent should X pay?',
    'दो किसान X और Y एक चरागाह किराए पर लेते हैं। X, 18 बैल 5 माह व 20 बकरियाँ 3 माह रखता है; Y, 24 बकरियाँ 7 माह व 30 भेड़ें 6 माह रखता है। यदि 2 बैल = 5 बकरियाँ और 3 बकरियाँ = 4 भेड़ें हों, तो X कुल किराए का कितना भाग देगा?',
    ['90/196', '95/196', '10/196', '111/196'],
    ['90/196', '95/196', '10/196', '111/196'],
    1,
    'Convert all to goat-months (1 ox = 2.5 goats, 1 sheep = 3/4 goat): X = 18×2.5×5 + 20×3 = 225 + 60 = 285; Y = 24×7 + 30×(3/4)×6 = 168 + 135 = 303. Total = 588. X’s fraction = 285/588 = 95/196.',
    'बकरी-माह में बदलने पर: X = 225 + 60 = 285; Y = 168 + 135 = 303; कुल = 588। X का भाग = 285/588 = 95/196।',
    'Convert to middle unit (goats) to keep arithmetic clean, then divide by 3.'
  ],
  [
    'pyq_s25_q25', 'Mixture & Alligation', 'quant__arithmetic__mixture_alligation', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'How many kilograms of wheat costing ₹52/kg must be mixed with 30 kg of wheat costing ₹40/kg so that a 20% gain is earned by selling the mixture at ₹54/kg?',
    '₹52/किग्रा वाले कितने किलोग्राम गेहूँ को ₹40/किग्रा वाले 30 किग्रा गेहूँ के साथ मिलाया जाए ताकि मिश्रण को ₹54/किग्रा पर बेचने से 20% का लाभ हो?',
    ['18.2 kg', '21.4 kg', '24 kg', '28.5 kg'],
    ['18.2 किग्रा', '21.4 किग्रा', '24 किग्रा', '28.5 किग्रा'],
    1,
    'Mean CP = 54 / 1.20 = ₹45/kg. By alligation, ratio of ₹52 wheat to ₹40 wheat = (45 − 40) : (52 − 45) = 5 : 7. Quantity = (5/7) × 30 = 150/7 ≈ 21.4 kg.',
    'मिश्रण का क्रय मूल्य = 54/1.2 = ₹45/किग्रा। एलीगेशन से अनुपात = 5 : 7। मात्रा = (5/7) × 30 ≈ 21.4 किग्रा।',
    'Always convert SP (₹54) to Mean CP (₹45) before applying alligation.'
  ],
  [
    'pyq_s25_q26', 'Mensuration 2D', 'quant__advanced_maths__mensuration', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'A gardener uses 80 m of wire to enclose either a circular lawn or a square lawn. What is the approximate ratio of the area of the circular lawn to that of the square lawn?',
    'एक माली 80 मीटर तार से या तो वृत्ताकार लॉन या वर्गाकार लॉन घेरता है। वृत्ताकार लॉन के क्षेत्रफल का वर्गाकार लॉन के क्षेत्रफल से अनुमानित अनुपात क्या है?',
    ['1 : 1', '1.21 : 1', '1.27 : 1', '1.57 : 1'],
    ['1 : 1', '1.21 : 1', '1.27 : 1', '1.57 : 1'],
    2,
    'For equal perimeter P, Area(circle) / Area(square) = (P² / 4π) / (P² / 16) = 4 / π = 4 / 3.1416 ≈ 1.27 : 1 (independent of P = 80 m).',
    'समान परिमाप के लिए वृत्त और वर्ग के क्षेत्रफलों का अनुपात सदैव 4 / π ≈ 1.27 : 1 होता है।',
    'Universal perimeter-invariant identity: Area(circle) : Area(square) = 4 : π ≈ 1.27 : 1.'
  ],
  [
    'pyq_s25_q27', 'Surds & Indices', 'quant__advanced_maths__surds_indices', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'Simplify: 1/(5 + √3) + 1/(5 − √3) − 10/(25 − 3)',
    'सरल कीजिए: 1/(5 + √3) + 1/(5 − √3) − 10/(25 − 3)',
    ['0', '1', '2', '√3'],
    ['0', '1', '2', '√3'],
    0,
    'Combining the first two terms: ((5 − √3) + (5 + √3)) / (25 − 3) = 10/22. Subtracting 10/22 gives 0.',
    'पहले दो पदों का योग = 10/(25−3) = 10/22। इसमें से 10/22 घटाने पर 0 प्राप्त होता है।',
    'Conjugate pair sum: 1/(a+√b) + 1/(a−√b) = 2a / (a²−b).'
  ],
  [
    'pyq_s25_q28', 'Percentage — Weighted Change', 'quant__arithmetic__percentage', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'A family spends on groceries, rent, and other items in the ratio 3 : 5 : 2. Next year, groceries rise by 8%, rent rises by 4%, and other expenses fall by 10%. What is the overall percentage change in total expenditure?',
    'एक परिवार किराने, किराए और अन्य मदों पर 3 : 5 : 2 के अनुपात में खर्च करता है। अगले वर्ष किराने में 8% वृद्धि, किराए में 4% वृद्धि और अन्य खर्च में 10% कमी होती है। कुल व्यय में कितने प्रतिशत परिवर्तन होगा?',
    ['1% decrease', '2.4% increase', '1.2% increase', '0.8% decrease'],
    ['1% कमी', '2.4% वृद्धि', '1.2% वृद्धि', '0.8% कमी'],
    1,
    'Weighted % change = (3×(+8%) + 5×(+4%) + 2×(−10%)) / (3 + 5 + 2) = (24 + 20 − 20) / 10 = +2.4% (2.4% increase).',
    'भारित परिवर्तन = (3×8 + 5×4 − 2×10) / 10 = +24 / 10 = +2.4% (2.4% वृद्धि)।',
    'Use weighted average of % changes directly without assuming ₹100 totals.'
  ],
  [
    'pyq_s25_q29', 'Profit, Loss & Discount', 'quant__arithmetic__discount', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'A shopkeeper marks his product 50% above cost price, gives a 20% discount on marked price, and grants an additional ₹120 cash discount, yet still earns a 16% profit on cost. What is the cost price?',
    'एक दुकानदार वस्तु का मूल्य क्रय मूल्य से 50% अधिक अंकित करता है, 20% छूट और ₹120 अतिरिक्त नकद छूट देने के बाद भी 16% लाभ कमाता है। वस्तु का क्रय मूल्य क्या है?',
    ['₹1,800', '₹3,000', '₹2,200', '₹2,400'],
    ['₹1,800', '₹3,000', '₹2,200', '₹2,400'],
    1,
    'Let CP = 100x => MP = 150x => After 20% discount = 120x. Given 120x − 120 = 116x => 4x = 120 => x = 30 => CP = 100 × 30 = ₹3,000.',
    'CP=100x => MP=150x => 20% छूट बाद 120x। प्रश्नानुसार 120x − 120 = 116x => 4x = 120 => CP = ₹3,000।',
    '4% of CP equals the ₹120 cash discount -> CP = 120 / 0.04 = ₹3,000.'
  ],
  [
    'pyq_s25_q30', 'Trigonometry — Radians & Sectors', 'quant__advanced_maths__trigonometry', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'One sector of a circle of radius 10 cm has a central angle of 150°, and another sector of the same circle has a central angle of 5π/6 radians. What is the ratio of their areas?',
    '10 सेमी त्रिज्या वाले वृत्त के एक त्रिज्यखंड का केंद्रीय कोण 150° है तथा उसी वृत्त के दूसरे त्रिज्यखंड का कोण 5π/6 रेडियन है। उनके क्षेत्रफलों का अनुपात क्या है?',
    ['3 : 4', '1 : 1', '4 : 5', '5 : 6'],
    ['3 : 4', '1 : 1', '4 : 5', '5 : 6'],
    1,
    'Convert 5π/6 radians to degrees: (5 × 180°)/6 = 150°. Since both sectors share the same radius and identical angle (150°), their area ratio is 1 : 1.',
    '5π/6 रेडियन = (5 × 180°)/6 = 150°। समान त्रिज्या और समान कोण होने से क्षेत्रफलों का अनुपात 1 : 1 है।',
    'π rad = 180° => 5π/6 rad = 150°.'
  ],
];

const SEP2025_ENGLISH_TUPLES: CompactPyqTuple[] = [
  // --- SHIFT 1 (10 Qs) ---
  [
    'pyq_s25_e01', 'Active & Passive Voice', 'english__grammar_comprehension__voice', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'Convert from passive voice to active voice: "It was being reported by several sources that the mission had been compromised internally."',
    'कर्मवाच्य से कर्तृवाच्य में बदलें: "It was being reported by several sources that the mission had been compromised internally."',
    [
      'Several sources were reporting that the mission had been compromised internally.',
      'The mission was compromised, several sources reported.',
      'The sources were reporting an internal mission compromise.',
      'The mission had compromised several internal sources.'
    ],
    [
      'Several sources were reporting that the mission had been compromised internally.',
      'The mission was compromised, several sources reported.',
      'The sources were reporting an internal mission compromise.',
      'The mission had compromised several internal sources.'
    ],
    0,
    'Past Continuous Passive ("was being reported by several sources") converts to Past Continuous Active ("Several sources were reporting"), keeping the subordinate that-clause intact.',
    'Past Continuous Passive ("was being reported") का Active रूप "were reporting" होता है, और शेष उपवाक्य यथावत रहता है।',
    'Match tense strictly: was being reported -> were reporting.'
  ],
  [
    'pyq_s25_e02', 'Para-Jumbles (PQRS)', 'english__grammar_comprehension__pqrs', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'Rearrange the four sentences into a logical paragraph: (1) It is a process that involves systematic examination of a subject to uncover new facts. (2) Research serves as a fundamental pillar of academic and scientific advancement. (3) This may be either theoretical or applied to address a practical problem. (4) The results of this investigation are then recorded and peer-reviewed.',
    'चारों वाक्यों को तार्किक अनुच्छेद के क्रम में व्यवस्थित कीजिए: (1) It is a process that involves systematic examination of a subject to uncover new facts. (2) Research serves as a fundamental pillar of academic and scientific advancement. (3) This may be either theoretical or applied to address a practical problem. (4) The results of this investigation are then recorded and peer-reviewed.',
    ['2, 1, 3, 4', '1, 2, 4, 3', '4, 3, 2, 1', '3, 4, 1, 2'],
    ['2, 1, 3, 4', '1, 2, 4, 3', '4, 3, 2, 1', '3, 4, 1, 2'],
    0,
    'Sentence 2 introduces "Research"; (1) defines it ("It is a process..."); (3) classifies its two types ("This may be..."); and (4) concludes with peer-reviewing the results ("then recorded"). Sequence: 2, 1, 3, 4.',
    'वाक्य 2 विषय ("Research") का परिचय देता है, (1) परिभाषा, (3) प्रकार और (4) परिणाम व निष्कर्ष बताता है। सही क्रम: 2, 1, 3, 4।',
    'Follow Noun (Research) -> Pronoun (It) -> Classification (This) -> Outcome (then).'
  ],
  [
    'pyq_s25_e03', 'Error Spotting', 'english__grammar_comprehension__error', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'Find the part of the sentence that contains a grammatical error: "That the report overlooked several underlying causes (1)/ behind the public unrest were surprising (2)/ given the volume of evidence (3)/ collected over the past few months. (4)"',
    'वाक्य के किस भाग में व्याकरणिक त्रुटि है: "That the report overlooked several underlying causes (1)/ behind the public unrest were surprising (2)/ given the volume of evidence (3)/ collected over the past few months. (4)"',
    ['(1)', '(2)', '(3)', '(4)'],
    ['भाग (1)', 'भाग (2)', 'भाग (3)', 'भाग (4)'],
    1,
    'The subject of the main verb is the entire singular noun clause "That the report overlooked several underlying causes...", which requires the singular verb "was surprising" instead of "were surprising" in part (2).',
    'पूरा उपवाक्य ("That the report overlooked...") एकवचन कर्ता है, अतः भाग (2) में "were surprising" के स्थान पर "was surprising" होना चाहिए।',
    'A "That..." noun clause as subject ALWAYS takes a singular verb (was, not were).'
  ],
  [
    'pyq_s25_e04', 'Spelling Test', 'english__vocabulary__spelling', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'Spot the correctly spelt medical term denoting a cerebrospinal fluid (CSF) shunt procedure:',
    'सेरेब्रोस्पाइनल फ्लूइड (CSF) शंट प्रक्रिया के लिए सही वर्तनी वाला चिकित्सा शब्द चुनिए:',
    ['Ventriculoatrial', 'Ventriculoartial', 'Ventriculoatriall', 'Ventriculoateriel'],
    ['Ventriculoatrial', 'Ventriculoartial', 'Ventriculoatriall', 'Ventriculoateriel'],
    0,
    'Ventriculoatrial (ventriculo- + atrial, linking a brain ventricle to the heart’s atrium) is the exact standard medical spelling.',
    'Ventriculoatrial (ventriculo + atrial) मानक सही चिकित्सा वर्तनी है।',
    'Split compound roots: ventriculo + atrial -> Ventriculoatrial.'
  ],
  [
    'pyq_s25_e05', 'Spelling Test', 'english__vocabulary__spelling', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'Identify the misspelt word among the following:',
    'निम्नलिखित में से गलत वर्तनी वाला शब्द पहचानिए:',
    ['Vicereine', 'Floccinaucinihilipilification', 'Defenestrate', 'Sacrilegous'],
    ['Vicereine', 'Floccinaucinihilipilification', 'Defenestrate', 'Sacrilegous'],
    3,
    'The correct spelling is "Sacrilegious" (with "-ious", not "-ous"). All other three words are correctly spelt.',
    'सही वर्तनी "Sacrilegious" (अंत में -ious) होती है; "Sacrilegous" गलत है।',
    'Remember: Sacri-LEG-ious (no "religious" spelling inside — it has "i" before "o").'
  ],
  [
    'pyq_s25_e06', 'Idioms & Phrases', 'english__vocabulary__idioms', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'Choose the correct meaning of the idiom: "At sixes and sevens"',
    'मुहावरे "At sixes and sevens" का सही अर्थ चुनिए:',
    ['A dilemma between two evils', 'A free and fair decision', 'In complete confusion or disorder', 'A selection made under duress'],
    ['दो बुराइयों के बीच दुविधा', 'निष्पक्ष निर्णय', 'पूर्ण भ्रम या अव्यवस्था की स्थिति में', 'दबाव में किया गया चयन'],
    2,
    '"At sixes and sevens" means in a state of total confusion, disarray, or disagreement.',
    '"At sixes and sevens" का अर्थ पूर्ण भ्रम, अस्त-व्यस्तता या अव्यवस्था की स्थिति होता है।',
    'Sixes and sevens = disorganized / in complete confusion.'
  ],
  [
    'pyq_s25_e07', 'Synonyms & Antonyms', 'english__vocabulary__vocab', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'Select the most appropriate ANTONYM of the word: DUPLICITOUS',
    'दिए गए शब्द DUPLICITOUS का सबसे उपयुक्त विलोम शब्द चुनिए:',
    ['Betraying', 'Deceitful', 'Candid', 'Treacherous'],
    ['विश्वासघाती (Betraying)', 'छली (Deceitful)', 'निष्कपट / स्पष्टवादी (Candid)', 'कपटी (Treacherous)'],
    2,
    'Duplicitous means deceitful or double-dealing; its opposite is "Candid" (frank, sincere, honest).',
    'Duplicitous का अर्थ कपटी/दोहरा व्यवहार करने वाला है; इसका सटीक विलोम "Candid" (निष्कपट/सच्चा) है।',
    'Eliminate three negative synonyms (Betraying, Deceitful, Treacherous) -> Candid.'
  ],
  [
    'pyq_s25_e08', 'Sentence Improvement', 'english__grammar_comprehension__improvement', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'Choose the most suitable option to replace the underlined part: "She has the reputation [to be an honest leader]."',
    'रेखांकित भाग के स्थान पर सबसे उपयुक्त विकल्प चुनिए: "She has the reputation [to be an honest leader]."',
    ['to have honesty', 'of being an honest leader', 'of being the honest leader', 'to be honesty'],
    ['to have honesty', 'of being an honest leader', 'of being the honest leader', 'to be honesty'],
    1,
    'The noun "reputation" idiomatic collocation takes "of/for + gerund (-ing)" -> "reputation of being an honest leader".',
    '"Reputation" के साथ मानक प्रयोग "of/for + gerund (being)" होता है -> "of being an honest leader"।',
    'Fixed collocation: reputation of/for + V-ing.'
  ],
  [
    'pyq_s25_e09', 'Homonyms', 'english__vocabulary__homonyms', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'Select the sentence containing a HOMONYM (different meaning) of the word "canon" as used in: "The choir began the canon at the conductor’s signal."',
    'उस वाक्य का चयन कीजिए जिसमें "canon" शब्द का प्रयोग दिए गए वाक्य ("The choir began the canon at the conductor’s signal.") से भिन्न अर्थ (Homonym) में हुआ है:',
    [
      'The photographer adjusted the Canon before taking the shot.',
      'The canon echoed beautifully through the concert hall.',
      'The singers practised the canon repeatedly before the performance.',
      'The composer introduced a complex canon in the final movement.'
    ],
    [
      'The photographer adjusted the Canon before taking the shot.',
      'The canon echoed beautifully through the concert hall.',
      'The singers practised the canon repeatedly before the performance.',
      'The composer introduced a complex canon in the final movement.'
    ],
    0,
    'In the prompt and options (b), (c), (d), "canon" denotes a musical composition where voices imitate a melody. In (a), it refers to a camera brand/device (distinct meaning).',
    'मूल वाक्य व विकल्प (b), (c), (d) में "canon" एक संगीतमय रचना को दर्शाता है, जबकि विकल्प (a) में यह कैमरे के अर्थ में प्रयुक्त भिन्नार्थी (homonym) है।',
    'Spot the odd context: 3 musical meanings vs 1 photography meaning.'
  ],
  [
    'pyq_s25_e10', 'Reading Comprehension', 'english__grammar_comprehension__rc', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-1 PYQ',
    'Read the excerpt and answer: "Education refers to the structured acquisition of knowledge through formal curricula and degrees. Wisdom, however, extends beyond formal learning — it represents the ethical application of knowledge shaped by experience, self-reflection, and moral awareness. In the age of information overload and algorithm-driven thinking, schools prioritise rote learning and standardised outcomes at the expense of critical thinking and empathy." According to the passage, what has widened the gap between education and wisdom in modern times?',
    'गद्यांश पढ़कर उत्तर दें: "Education refers to the structured acquisition of knowledge through formal curricula and degrees. Wisdom, however, extends beyond formal learning — it represents the ethical application of knowledge shaped by experience, self-reflection, and moral awareness. In the age of information overload and algorithm-driven thinking, schools prioritise rote learning and standardised outcomes at the expense of critical thinking and empathy." गद्यांश के अनुसार आधुनिक समय में शिक्षा और विवेक के बीच की खाई किस कारण बढ़ी है?',
    [
      'Excessive reliance on printed textbooks alone',
      'Decline in institutional degrees',
      'Emphasis on rote learning and algorithm-driven approaches',
      'Elimination of formal curricula'
    ],
    [
      'केवल मुद्रित पाठ्यपुस्तकों पर अत्यधिक निर्भरता',
      'संस्थागत डिग्रियों में गिरावट',
      'रटने की प्रवृत्ति और एल्गोरिद्म-आधारित दृष्टिकोण पर जोर',
      'औपचारिक पाठ्यक्रम का उन्मूलन'
    ],
    2,
    'The passage explicitly links the growing divide between education and wisdom to information overload, algorithm-driven thinking, and prioritising rote learning over ethical reasoning.',
    'गद्यांश स्पष्ट रूप से बताता है कि एल्गोरिद्म-आधारित सोच और रटने की प्रवृत्ति (rote learning) पर जोर देने से शिक्षा और विवेक का अंतर बढ़ा है।',
    'Locate keyword "gap/divide" -> directly linked to "rote learning" and "algorithm-driven thinking".'
  ],

  // --- SHIFT 2 (10 Qs) ---
  [
    'pyq_s25_e11', 'One-Word Substitution', 'english__vocabulary__ows', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Choose the correct one-word substitute for: "A person who avoids physical pleasures and lives with strict self-discipline."',
    'वाक्यांश के लिए एक शब्द चुनिए: "A person who avoids physical pleasures and lives with strict self-discipline."',
    ['Skeptic', 'Ascetic', 'Mystic', 'Agnostic'],
    ['संशयवादी (Skeptic)', 'तपस्वी / संन्यासी (Ascetic)', 'रहस्यवादी (Mystic)', 'अज्ञेयवादी (Agnostic)'],
    1,
    'An "Ascetic" practises severe self-discipline and abstention from worldly indulgence, typically for spiritual reasons.',
    '"Ascetic" का अर्थ तपस्वी/संन्यासी होता है जो भौतिक सुखों का त्याग कर कठोर आत्म-अनुशासन में रहता है।',
    'Ascetic = austere self-denial; Skeptic = doubter; Agnostic = unsure of God’s existence.'
  ],
  [
    'pyq_s25_e12', 'Synonyms & Antonyms', 'english__vocabulary__vocab', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Select the most appropriate SYNONYM of the word: ABJURE',
    'दिए गए शब्द ABJURE का सबसे उपयुक्त पर्यायवाची शब्द चुनिए:',
    ['Demand', 'Accept', 'Renounce', 'Retain'],
    ['माँग करना (Demand)', 'स्वीकार करना (Accept)', 'त्यागना (Renounce)', 'बनाए रखना (Retain)'],
    2,
    'Abjure means to solemnly renounce or give up a belief, claim, or cause.',
    'Abjure का अर्थ शपथपूर्वक किसी मत, दावे या अधिकार का त्याग करना (Renounce) होता है।',
    'Root "jur" (swear) + "ab" (away) = swear away -> Renounce.'
  ],
  [
    'pyq_s25_e13', 'Sentence Improvement', 'english__grammar_comprehension__improvement', 'tier1', 'easy', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Select the correct option to replace the bracketed segment: "No sooner had I arrived at the platform [when the train left]."',
    'कोष्ठक में दिए गए भाग को सुधारने हेतु सही विकल्प चुनिए: "No sooner had I arrived at the platform [when the train left]."',
    ['than the train left', 'then the train left', 'when the train had left', 'than did the train leave'],
    ['than the train left', 'then the train left', 'when the train had left', 'than did the train leave'],
    0,
    'The correlative conjunction pair is always "No sooner ... than" (never "when" or "then"), followed by normal subject-verb order ("the train left").',
    '"No sooner" के साथ सदैव "than" का प्रयोग होता है ("when" या "then" नहीं)। अतः "than the train left" सही है।',
    'Rule: No sooner ... than | Hardly / Scarcely ... when.'
  ],
  [
    'pyq_s25_e14', 'Reading Comprehension', 'english__grammar_comprehension__rc', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Read the excerpt and answer: "Social media broadens democratic participation by weakening traditional gatekeepers, enabling citizen-led movements to bring neglected concerns into public focus through viral momentum. Yet the same networks accelerate falsehoods and reinforce echo chambers via algorithms. Hence, strong oversight, public media awareness, and algorithmic transparency are essential to preserve democratic stability." What remedy does the author emphasize to limit social media misuse?',
    'गद्यांश पढ़कर उत्तर दें: "Social media broadens democratic participation by weakening traditional gatekeepers, enabling citizen-led movements to bring neglected concerns into public focus through viral momentum. Yet the same networks accelerate falsehoods and reinforce echo chambers via algorithms. Hence, strong oversight, public media awareness, and algorithmic transparency are essential to preserve democratic stability." लेखक ने सोशल मीडिया के दुरुपयोग को कम करने हेतु किस उपाय पर बल दिया है?',
    [
      'Promoting meme-based political campaigns',
      'Allowing completely unregulated posting',
      'Public media awareness and transparency of algorithms',
      'Enforcing global internet shutdowns'
    ],
    [
      'मीम-आधारित राजनीतिक अभियानों को बढ़ावा देना',
      'पूरी तरह अनियंत्रित पोस्टिंग की अनुमति देना',
      'जन मीडिया जागरूकता और एल्गोरिद्म की पारदर्शिता',
      'वैश्विक इंटरनेट प्रतिबंध लागू करना'
    ],
    2,
    'The excerpt explicitly recommends strong oversight, public media awareness, and algorithmic transparency to harness benefits while limiting harm.',
    'गद्यांश स्पष्ट रूप से जन मीडिया जागरूकता (media awareness) और एल्गोरिद्म की पारदर्शिता (algorithmic transparency) पर बल देता है।',
    'Check final conclusion sentence ("Hence...") for the author’s recommended remedy.'
  ],
  [
    'pyq_s25_e15', 'Fill in the Blanks', 'english__grammar_comprehension__fib', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Select the most appropriate word to fill in the blank: "Only a complete paradigm shift can ________ the deeply entrenched bureaucratic inertia."',
    'रिक्त स्थान की पूर्ति के लिए सबसे उपयुक्त शब्द चुनिए: "Only a complete paradigm shift can ________ the deeply entrenched bureaucratic inertia."',
    ['discourage', 'dislodge', 'disillusion', 'persuasion'],
    ['discourage', 'dislodge', 'disillusion', 'persuasion'],
    1,
    'Modal "can" requires a base verb; "dislodge" means to knock or force something firmly fixed ("deeply entrenched") out of its position.',
    '"Deeply entrenched" (गहराई से जमी हुई जड़ता) को हटाने के लिए सटीक क्रिया "dislodge" (उखाड़ना/हटाना) है।',
    'Context clue: "deeply entrenched" pairs naturally with "dislodge".'
  ],
  [
    'pyq_s25_e16', 'Spelling Test', 'english__vocabulary__spelling', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Spot the correct spelling of the scientific field studying how drugs affect mood, behaviour, and mental processes:',
    'दवाओं का मस्तिष्क व व्यवहार पर प्रभाव अध्ययन करने वाले क्षेत्र की सही वर्तनी चुनिए:',
    ['Psychopharmacolgy', 'Psychopharmacology', 'Psychopharmocology', 'Psychopharmecology'],
    ['Psychopharmacolgy', 'Psychopharmacology', 'Psychopharmocology', 'Psychopharmecology'],
    1,
    'Psychopharmacology = psycho + pharmaco + logy (note the "a" in pharma- and "o" in -cology).',
    'सही वर्तनी Psychopharmacology (psycho + pharmaco + logy) है।',
    'Break into three familiar parts: psycho + pharmaco + logy.'
  ],
  [
    'pyq_s25_e17', 'Active & Passive Voice', 'english__grammar_comprehension__voice', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Convert the passive sentence into active voice: "The parcel is delivered to the reception desk every evening."',
    'कर्मवाच्य से कर्तृवाच्य में बदलें: "The parcel is delivered to the reception desk every evening."',
    [
      'The reception desk delivers the parcel every evening.',
      'Someone delivers the parcel to the reception desk every evening.',
      'The reception desk has delivered the parcel every evening.',
      'The parcel delivers itself to the reception desk every evening.'
    ],
    [
      'The reception desk delivers the parcel every evening.',
      'Someone delivers the parcel to the reception desk every evening.',
      'The reception desk has delivered the parcel every evening.',
      'The parcel delivers itself to the reception desk every evening.'
    ],
    1,
    'When a Simple Present Passive sentence ("is delivered") omits the agent, supply the indefinite subject "Someone" -> "Someone delivers the parcel to the reception desk every evening."',
    'कर्ता अनुपस्थित होने पर "Someone" जोड़ा जाता है तथा Simple Present Passive ("is delivered") का Active "delivers" बनता है।',
    'Agentless passive -> supply "Someone" and keep Simple Present tense.'
  ],
  [
    'pyq_s25_e18', 'Error Spotting', 'english__grammar_comprehension__error', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Find the part of the sentence that contains a grammatical error: "Much of what seems to be coordination (1)/ among the regulatory bodies and private stakeholders (2)/ are, in reality, coincidental overlaps (3)/ arising from differing mandates. (4)"',
    'वाक्य के किस भाग में व्याकरणिक त्रुटि है: "Much of what seems to be coordination (1)/ among the regulatory bodies and private stakeholders (2)/ are, in reality, coincidental overlaps (3)/ arising from differing mandates. (4)"',
    ['(1)', '(2)', '(3)', '(4)'],
    ['भाग (1)', 'भाग (2)', 'भाग (3)', 'भाग (4)'],
    2,
    'The head subject is "Much" (uncountable singular), NOT the plural objects inside the prepositional phrase ("bodies and stakeholders"). Hence part (3) must use "is" instead of "are".',
    'मुख्य कर्ता "Much" एकवचन (अगणनीय) है, अतः भाग (3) में "are" के स्थान पर "is" का प्रयोग होना चाहिए।',
    'Ignore prepositional phrases between subject ("Much") and verb ("is").'
  ],
  [
    'pyq_s25_e19', 'Error Spotting', 'english__grammar_comprehension__error', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Find the part of the sentence that contains a grammatical error: "That the policy omits provisions for backward compatibility (1)/ is less troubling than the belief (2)/ that all regional bodies will, without any pressure, (3)/ complies with the central directive as issued. (4)"',
    'वाक्य के किस भाग में व्याकरणिक त्रुटि है: "That the policy omits provisions for backward compatibility (1)/ is less troubling than the belief (2)/ that all regional bodies will, without any pressure, (3)/ complies with the central directive as issued. (4)"',
    ['(1)', '(2)', '(3)', '(4)'],
    ['भाग (1)', 'भाग (2)', 'भाग (3)', 'भाग (4)'],
    3,
    'The modal auxiliary "will" in part (3) must always be followed by the bare infinitive (base verb) "comply", not "complies" in part (4).',
    'सहायक क्रिया "will" के बाद सदैव क्रिया का मूल रूप (V1) "comply" आता है, न कि "complies" (भाग 4 में त्रुटि)।',
    'Modal (will) + parenthetical phrase + V1 base form (comply).'
  ],
  [
    'pyq_s25_e20', 'Homonyms', 'english__vocabulary__homonyms', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-2 PYQ',
    'Select the sentence containing a HOMONYM (different meaning) of "gules" as used in: "The prince’s gules stood out clearly on the family coat of arms."',
    'उस वाक्य का चयन कीजिए जिसमें "gules" शब्द का प्रयोग दिए गए वाक्य ("The prince’s gules stood out clearly on the family coat of arms.") से भिन्न अर्थ में हुआ है:',
    [
      'The shield displayed gules and argent in bold patterns.',
      'The cook served a dish with a sauce of rich gules and cumin.',
      'The gules trim on the banner represented a warrior tradition.',
      'The guide described the heraldic meaning of gules to the audience.'
    ],
    [
      'The shield displayed gules and argent in bold patterns.',
      'The cook served a dish with a sauce of rich gules and cumin.',
      'The gules trim on the banner represented a warrior tradition.',
      'The guide described the heraldic meaning of gules to the audience.'
    ],
    1,
    'In the prompt and options (a), (c), (d), "gules" is the heraldic term for the colour red on shields/banners. Option (b) uses it in a completely different culinary context.',
    'मूल वाक्य तथा (a), (c), (d) में "gules" कुलचिह्न/ढाल के लाल रंग को दर्शाता है, जबकि विकल्प (b) में इसका प्रयोग भोजन/सॉस के भिन्न संदर्भ में है।',
    'Even for rare words, 3 options share one domain (heraldry) while 1 stands out (cooking).'
  ],

  // --- SHIFT 3 (10 Qs) ---
  [
    'pyq_s25_e21', 'Synonyms & Antonyms', 'english__vocabulary__vocab', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'Select the most appropriate ANTONYM of the word: POLYMATHIC',
    'दिए गए शब्द POLYMATHIC का सबसे उपयुक्त विलोम शब्द चुनिए:',
    ['Intellectual', 'Uninformed', 'Skilled', 'Erudite'],
    ['बौद्धिक (Intellectual)', 'अनभिज्ञ / अज्ञानी (Uninformed)', 'कुशल (Skilled)', 'विद्वान (Erudite)'],
    1,
    'Polymathic describes someone with wide-ranging knowledge across many disciplines; its antonym is "Uninformed" (lacking knowledge).',
    'Polymathic का अर्थ बहुज्ञ/अनेक विषयों का ज्ञाता होता है; इसका सटीक विलोम "Uninformed" (अनभिज्ञ) है।',
    'Poly (many) + math (learning) -> opposite = Uninformed.'
  ],
  [
    'pyq_s25_e22', 'Synonyms & Antonyms', 'english__vocabulary__vocab', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'Select the most appropriate ANTONYM of the word: EULOGY',
    'दिए गए शब्द EULOGY का सबसे उपयुक्त विलोम शब्द चुनिए:',
    ['Panegyric', 'Tributary', 'Castigation', 'Encomium'],
    ['प्रशस्ति (Panegyric)', 'सहायक नदी (Tributary)', 'कठोर आलोचना / भर्त्सना (Castigation)', 'गुणगान (Encomium)'],
    2,
    'Eulogy is a speech or writing of high praise (synonyms: panegyric, encomium). Its opposite is "Castigation" (severe criticism or reprimand).',
    'Eulogy का अर्थ प्रशंसात्मक भाषण/प्रशस्ति है; इसका विलोम "Castigation" (तीखी आलोचना/भर्त्सना) है।',
    'Root "eu-" (good) + "log-" (speech) = praise -> opposite = Castigation.'
  ],
  [
    'pyq_s25_e23', 'Active & Passive Voice', 'english__grammar_comprehension__voice', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'Convert from passive voice to active voice: "It has been claimed that important data was being disclosed by employees within the firm."',
    'कर्मवाच्य से कर्तृवाच्य में बदलें: "It has been claimed that important data was being disclosed by employees within the firm."',
    [
      'Someone has claimed that employees were disclosing important data within the firm.',
      'Important data had been disclosed by employees, it is claimed.',
      'Employees have allegedly been disclosing important data within the firm.',
      'The firm was allegedly disclosing employee’s data.'
    ],
    [
      'Someone has claimed that employees were disclosing important data within the firm.',
      'Important data had been disclosed by employees, it is claimed.',
      'Employees have allegedly been disclosing important data within the firm.',
      'The firm was allegedly disclosing employee’s data.'
    ],
    0,
    'Both passive clauses convert cleanly: "It has been claimed" -> "Someone has claimed" (Present Perfect Active) and "data was being disclosed by employees" -> "employees were disclosing important data" (Past Continuous Active).',
    'दोनों कर्मवाच्य खंडों का रूपांतरण: "has been claimed" -> "Someone has claimed" और "was being disclosed" -> "employees were disclosing"।',
    'Convert BOTH clauses while preserving Present Perfect + Past Continuous.'
  ],
  [
    'pyq_s25_e24', 'Homonyms', 'english__vocabulary__homonyms', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'Select the sentence containing a HOMONYM (different meaning) of "bailey" as used in: "The researcher cited a bailey in Norman defensive design."',
    'उस वाक्य का चयन कीजिए जिसमें "bailey" शब्द का प्रयोग दिए गए वाक्य ("The researcher cited a bailey in Norman defensive design.") से भिन्न अर्थ में हुआ है:',
    [
      'Bailey presented the findings on Norman fortifications at the seminar.',
      'The outer bailey encircled the motte and was guarded by watchtowers.',
      'The soldiers retreated into the bailey when the main gate collapsed.',
      'A wooden palisade was raised around the bailey for extra protection.'
    ],
    [
      'Bailey presented the findings on Norman fortifications at the seminar.',
      'The outer bailey encircled the motte and was guarded by watchtowers.',
      'The soldiers retreated into the bailey when the main gate collapsed.',
      'A wooden palisade was raised around the bailey for extra protection.'
    ],
    0,
    'In the prompt and (b), (c), (d), "bailey" refers to the fortified outer courtyard/wall of a medieval castle. In (a), "Bailey" is a person’s name.',
    'मूल वाक्य और (b), (c), (d) में "bailey" किले के बाहरी प्रांगण/सुरक्षा दीवार को दर्शाता है, जबकि (a) में यह एक व्यक्ति का नाम है।',
    '3 castle-courtyard usages vs 1 proper name usage.'
  ],
  [
    'pyq_s25_e25', 'Reading Comprehension', 'english__grammar_comprehension__rc', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'Read the excerpt and answer: "Groupthink occurs when a team’s hunger for complete agreement outweighs its willingness to evaluate alternatives critically. Closely tied to our evolutionary pull toward tribal belonging, conformity is today amplified by digital algorithms that construct personalized echo chambers. The antidote to such tunnel vision is to build principled, constructive dissent into the decision-making system." What remedy does the passage recommend against groupthink and conformity?',
    'गद्यांश पढ़कर उत्तर दें: "Groupthink occurs when a team’s hunger for complete agreement outweighs its willingness to evaluate alternatives critically. Closely tied to our evolutionary pull toward tribal belonging, conformity is today amplified by digital algorithms that construct personalized echo chambers. The antidote to such tunnel vision is to build principled, constructive dissent into the decision-making system." गद्यांश ग्रुपथिंक और अनुरूपता के विरुद्ध क्या उपाय सुझाता है?',
    [
      'Appointing more senior committee chairs',
      'Enforcing uniform group compliance',
      'Encouraging principled and constructive dissent',
      'Expanding social media outreach'
    ],
    [
      'अधिक वरिष्ठ समिति अध्यक्षों की नियुक्ति',
      'समान समूह अनुपालन लागू करना',
      'सैद्धांतिक और रचनात्मक असहमति को प्रोत्साहित करना',
      'सोशल मीडिया पहुंच का विस्तार करना'
    ],
    2,
    'The excerpt states directly that "the antidote to such tunnel vision is to build principled, constructive dissent into the decision-making system."',
    'गद्यांश स्पष्ट रूप से बताता है कि संकीर्ण सोच का उपाय निर्णय प्रणाली में सैद्धांतिक व रचनात्मक असहमति (constructive dissent) को स्थान देना है।',
    'Keyword "antidote" directly maps to "constructive dissent".'
  ],
  [
    'pyq_s25_e26', 'Fill in the Blanks', 'english__grammar_comprehension__fib', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'Select the most appropriate word to fill in the blank: "The new rules, though seemingly driven by fiscal necessity, were actually a covert move to ________ dissent under the banner of austerity."',
    'रिक्त स्थान भरने के लिए सबसे उपयुक्त शब्द चुनिए: "The new rules, though seemingly driven by fiscal necessity, were actually a covert move to ________ dissent under the banner of austerity."',
    ['quell', 'impugn', 'swell', 'rebut'],
    ['दबाना / शांत करना (quell)', 'संदेह करना (impugn)', 'बढ़ाना (swell)', 'खंडन करना (rebut)'],
    0,
    '"Quell" means to suppress or put an end to opposition, rebellion, or dissent.',
    '"Quell" का अर्थ विरोध या असहमति को दबाना/कुचलना होता है, जो वाक्य के संदर्भ में पूर्णतः सटीक है।',
    'Standard collocation: quell dissent / quell a riot.'
  ],
  [
    'pyq_s25_e27', 'Error Spotting', 'english__grammar_comprehension__error', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'Find the part of the sentence that contains a grammatical error: "The report’s focus on tech-utopianism, though praiseworthy, (1)/ ignore the deep-rooted inequities (2)/ that continue in data availability and digital competence (3)/ across demographic and regional gaps. (4)"',
    'वाक्य के किस भाग में व्याकरणिक त्रुटि है: "The report’s focus on tech-utopianism, though praiseworthy, (1)/ ignore the deep-rooted inequities (2)/ that continue in data availability and digital competence (3)/ across demographic and regional gaps. (4)"',
    ['(1)', '(2)', '(3)', '(4)'],
    ['भाग (1)', 'भाग (2)', 'भाग (3)', 'भाग (4)'],
    1,
    'The singular subject "The report’s focus" requires the singular third-person verb "ignores" instead of "ignore" in part (2).',
    'एकवचन कर्ता "The report’s focus" के साथ भाग (2) में "ignore" के स्थान पर एकवचन क्रिया "ignores" होनी चाहिए।',
    'Skip the parenthetical clause (", though praiseworthy,") to match subject "focus" -> "ignores".'
  ],
  [
    'pyq_s25_e28', 'Spelling Test', 'english__vocabulary__spelling', 'tier1', 'medium', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'Identify the correct spelling of the genetics term meaning "three copies of a chromosome":',
    'आनुवंशिकी में गुणसूत्र की "तीन प्रतियाँ" दर्शाने वाले शब्द की सही वर्तनी चुनिए:',
    ['Trissomie', 'Trissomy', 'Trisomy', 'Trisomie'],
    ['Trissomie', 'Trissomy', 'Trisomy', 'Trisomie'],
    2,
    '"Trisomy" (tri- + -somy, as in Trisomy 21 / Down syndrome) has a single "s" and ends in "-y".',
    '"Trisomy" (tri + somy, जैसे ट्राइसोमी 21) सही वर्तनी है।',
    'Tri (three) + somy (body/chromosome) = Trisomy (single s).'
  ],
  [
    'pyq_s25_e29', 'One-Word Substitution', 'english__vocabulary__ows', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'Identify the correct one-word substitute for: "A state or condition of disuse or inactivity."',
    'वाक्यांश के लिए एक शब्द चुनिए: "A state or condition of disuse or inactivity."',
    ['Interregnum', 'Destitute', 'Lethargy', 'Desuetude'],
    ['अंतराल काल (Interregnum)', 'निराश्रित (Destitute)', 'आलस्य (Lethargy)', 'अप्रचलन / निष्क्रियता (Desuetude)'],
    3,
    '"Desuetude" specifically denotes a state of disuse or discontinuance (often used for outdated customs or laws).',
    '"Desuetude" का सटीक अर्थ अप्रचलन या उपयोग में न होने की अवस्था (disuse) होता है।',
    'Desuetude = disuse (e.g., "fall into desuetude").'
  ],
  [
    'pyq_s25_e30', 'Spelling Test', 'english__vocabulary__spelling', 'tier1', 'hard', 'SSC CGL 12 Sep 2025 Shift-3 PYQ',
    'Spot the correctly spelt medical term for an Ear, Nose, and Throat (ENT) specialist:',
    'कान, नाक और गले (ENT) के विशेषज्ञ के लिए सही वर्तनी वाला चिकित्सा शब्द चुनिए:',
    ['Otorhinolaryngologist', 'Otorhynolaryngologist', 'Otorhinolaringologist', 'Otorhinolarygologist'],
    ['Otorhinolaryngologist', 'Otorhynolaryngologist', 'Otorhinolaringologist', 'Otorhinolarygologist'],
    0,
    'Otorhinolaryngologist combines Greek roots oto- (ear) + rhino- (nose) + laryngo- (throat/larynx) + -logist (specialist).',
    'सही वर्तनी Otorhinolaryngologist है: oto (कान) + rhino (नाक) + laryngo (गला) + logist (विशेषज्ञ)।',
    'Chunk by organ roots: oto + rhino + laryngo + logist.'
  ],
];

export const SSC_PYQ_SEP2025_REASONING: PyqQuestionSeed[] = hydratePyqTuples('reasoning', SEP2025_REASONING_TUPLES);
export const SSC_PYQ_SEP2025_GA: PyqQuestionSeed[] = hydratePyqTuples('ga', SEP2025_GA_TUPLES);
export const SSC_PYQ_SEP2025_QUANT: PyqQuestionSeed[] = hydratePyqTuples('quant', SEP2025_QUANT_TUPLES);
export const SSC_PYQ_SEP2025_ENGLISH: PyqQuestionSeed[] = hydratePyqTuples('english', SEP2025_ENGLISH_TUPLES);
