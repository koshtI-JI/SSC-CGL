import { hydratePyqTuples, type CompactPyqTuple, type PyqQuestionSeed } from './types';

// Brand-New SSC CGL 2025 New-Pattern Practice Bank (80 fresh bilingual questions)
// Modeled directly on the 12 Sep 2025 Tier-I (Shifts 1, 2, 3) Eduquity/SSC CGL exam blueprint:
// 20 Reasoning + 20 General Awareness + 20 Quantitative Aptitude + 20 English Comprehension

const PRACTICE2025_REASONING_TUPLES: CompactPyqTuple[] = [
  [
    'pyq_p25_r01', 'Address & Roll Matching', 'reasoning__non_verbal__roll_address_matching', 'tier1', 'easy', 'SSC CGL 2025 New-Pattern Practice',
    'Which two of the following four addresses are exactly identical? (1) Priya Deshmukh, Flat 408, Baner Road, Pune, 411045 (2) Priya Deshmukh, Flat-408, Baner Road, Pune, 411045 (3) Priya Deshmukh, Flat-408, Baner Road, Pune, 411054 (4) Priya Deshmukh, Flat-408, Baner Road, Pune, 411045',
    'निम्नलिखित चार पतों में से कौन-से दो बिल्कुल समान हैं? (1) Priya Deshmukh, Flat 408, Baner Road, Pune, 411045 (2) Priya Deshmukh, Flat-408, Baner Road, Pune, 411045 (3) Priya Deshmukh, Flat-408, Baner Road, Pune, 411054 (4) Priya Deshmukh, Flat-408, Baner Road, Pune, 411045',
    ['1 and 2', '2 and 4', '1 and 4', '3 and 4'],
    ['1 और 2', '2 और 4', '1 और 4', '3 और 4'],
    1,
    'Address (1) omits the hyphen in Flat-408 and (3) transposes the PIN to 411054. Addresses (2) and (4) match character-for-character.',
    'पता (1) में हाइफ़न नहीं है और (3) में पिन 411054 है। पते (2) और (4) अक्षरशः समान हैं।',
    'Check punctuation (Flat-408) and last two PIN digits (45 vs 54).'
  ],
  [
    'pyq_p25_r02', 'Address & Roll Matching', 'reasoning__non_verbal__roll_address_matching', 'tier1', 'easy', 'SSC CGL 2025 New-Pattern Practice',
    'Select the option that is exactly identical to: "Karan Mehta, 14B, Indiranagar, Bengaluru - 560038"',
    'उस विकल्प का चयन कीजिए जो दिए गए पते के बिल्कुल समान है: "Karan Mehta, 14B, Indiranagar, Bengaluru - 560038"',
    [
      'Karan Mehta, 14B, Indiranagar, Bengaluru - 560083',
      'Karan Mehra, 14B, Indiranagar, Bengaluru - 560038',
      'Karan Mehta, 14B, Indiranagar, Bengaluru - 560038',
      'Karan Mehta, 14D, Indiranagar, Bengaluru - 560038'
    ],
    [
      'Karan Mehta, 14B, Indiranagar, Bengaluru - 560083',
      'Karan Mehra, 14B, Indiranagar, Bengaluru - 560038',
      'Karan Mehta, 14B, Indiranagar, Bengaluru - 560038',
      'Karan Mehta, 14D, Indiranagar, Bengaluru - 560038'
    ],
    2,
    'Option (a) swaps PIN to 560083, (b) changes Mehta to Mehra, and (d) changes 14B to 14D. Option (c) is identical.',
    'विकल्प (a) में पिन, (b) में उपनाम (Mehra) और (d) में 14D की त्रुटि है। विकल्प (c) बिल्कुल समान है।',
    'Scan surname, house code (14B), and PIN code (560038).'
  ],
  [
    'pyq_p25_r03', 'Word Formation & Order', 'reasoning__verbal_logical__calendar_clock', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'If the letters of the word HISTORY are arranged in alphabetical order from left to right, how many letters will remain in their original positions?',
    'यदि शब्द HISTORY के अक्षरों को बाएँ से दाएँ वर्णमाला क्रम में व्यवस्थित किया जाए, तो कितने अक्षर अपने मूल स्थान पर बने रहेंगे?',
    ['One', 'Two', 'Three', 'Zero'],
    ['एक', 'दो', 'तीन', 'शून्य'],
    2,
    'Original: H-I-S-T-O-R-Y. Alphabetical: H-I-O-R-S-T-Y. Positions 1 (H), 2 (I), and 7 (Y) stay unchanged -> 3 letters.',
    'मूल: H-I-S-T-O-R-Y; वर्णमाला क्रम: H-I-O-R-S-T-Y। स्थान 1 (H), 2 (I) और 7 (Y) अपरिवर्तित हैं -> कुल 3 अक्षर।',
    'Align letters one-to-one: H, I, and Y stay fixed.'
  ],
  [
    'pyq_p25_r04', 'Word Formation & Order', 'reasoning__verbal_logical__calendar_clock', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'When the letters of the word GOVERNMENT are arranged alphabetically from left to right, how many letters lie between the 2nd letter from the left and the 3rd letter from the right in the rearranged word?',
    'यदि शब्द GOVERNMENT के अक्षरों को बाएँ से दाएँ वर्णमाला क्रम में व्यवस्थित किया जाए, तो नए क्रम में बाएँ से दूसरे और दाएँ से तीसरे अक्षर के बीच कितने अक्षर होंगे?',
    ['4', '5', '6', '3'],
    ['4', '5', '6', '3'],
    1,
    'GOVERNMENT has 10 letters (E-E-G-M-N-N-O-R-T-V). 2nd from left = pos 2; 3rd from right = pos 8. Letters between pos 2 and pos 8 = 8 − 2 − 1 = 5.',
    'GOVERNMENT में 10 अक्षर हैं। बाएँ से 2रे (स्थान 2) और दाएँ से 3रे (स्थान 8) के बीच 8 − 2 − 1 = 5 अक्षर होंगे।',
    'In a 10-letter string: between pos 2 and pos (10−3+1 = 8) is 8 − 2 − 1 = 5.'
  ],
  [
    'pyq_p25_r05', 'Word Formation & Order', 'reasoning__verbal_logical__calendar_clock', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'How many meaningful 4-letter English words can be formed using the 2nd, 3rd, 4th, and 5th letters of the word STEAM without repeating any letter?',
    'शब्द STEAM के दूसरे, तीसरे, चौथे और पाँचवें अक्षरों का उपयोग करके (बिना पुनरावृत्ति के) कितने सार्थक 4-अक्षरीय अंग्रेज़ी शब्द बनाए जा सकते हैं?',
    ['Two', 'Three', 'Four', 'One'],
    ['दो', 'तीन', 'चार', 'एक'],
    2,
    'The 2nd, 3rd, 4th, and 5th letters of STEAM are T, E, A, M. They form four standard English words: TEAM, MEAT, MATE, and TAME.',
    'STEAM के 2रे, 3रे, 4थे और 5वें अक्षर T, E, A, M हैं, जिनसे चार सार्थक शब्द TEAM, MEAT, MATE और TAME बनते हैं।',
    'Classic SSC anagram set {A,E,M,T} -> TEAM, MEAT, MATE, TAME (4 words).'
  ],
  [
    'pyq_p25_r06', 'Mathematical Operations', 'reasoning__verbal_logical__math_ops', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'In a custom operator puzzle, if 5 # 3 = 19 and 6 # 2 = 28, then find the value of 7 # 4.',
    'एक विशेष संक्रिया में यदि 5 # 3 = 19 और 6 # 2 = 28 है, तो 7 # 4 का मान ज्ञात कीजिए।',
    ['33', '37', '41', '35'],
    ['33', '37', '41', '35'],
    1,
    'Rule: a # b = a² + b² − ab. Check: 5²+3²−15 = 19; 6²+2²−12 = 28. Hence 7 # 4 = 49 + 16 − 28 = 37.',
    'नियम: a² + b² − ab। जाँच: 25+9−15=19; 36+4−12=28। अतः 7 # 4 = 49 + 16 − 28 = 37।',
    'Recognize quadratic pattern a² − ab + b².'
  ],
  [
    'pyq_p25_r07', 'Mathematical Operations', 'reasoning__verbal_logical__math_ops', 'tier1', 'easy', 'SSC CGL 2025 New-Pattern Practice',
    'If 4 ⊗ 5 = 23 and 7 ⊗ 2 = 20, then what is the value of 9 ⊗ 6?',
    'यदि 4 ⊗ 5 = 23 और 7 ⊗ 2 = 20 है, तो 9 ⊗ 6 का मान क्या होगा?',
    ['32', '34', '36', '38'],
    ['32', '34', '36', '38'],
    2,
    'Rule: a ⊗ b = 2a + 3b. Check: 2(4)+3(5)=23; 2(7)+3(2)=20. Therefore 9 ⊗ 6 = 2(9) + 3(6) = 18 + 18 = 36.',
    'नियम: 2a + 3b। जाँच: 8+15=23; 14+6=20। अतः 9 ⊗ 6 = 18 + 18 = 36।',
    'Test linear combination pa + qb -> p=2, q=3.'
  ],
  [
    'pyq_p25_r08', 'Mathematical Operations', 'reasoning__verbal_logical__math_ops', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'If a Δ b = a² − b² and a Δ b = 45, which pair (a, b) satisfies the equation?',
    'यदि a Δ b = a² − b² और a Δ b = 45 है, तो कौन-सा युग्म (a, b) इसे संतुष्ट करता है?',
    ['8, 5', '7, 2', '9, 7', '6, 3'],
    ['8, 5', '7, 2', '9, 7', '6, 3'],
    1,
    'Check: 8²−5²=39; 7²−2² = 49 − 4 = 45; 9²−7²=32; 6²−3²=27. Only (7, 2) gives 45.',
    'विकल्प जाँचने पर 7² − 2² = 49 − 4 = 45। अतः सही युग्म (7, 2) है।',
    'Use (a−b)(a+b) = 5 × 9 = 45 -> a=7, b=2.'
  ],
  [
    'pyq_p25_r09', 'Statements & Assumptions', 'reasoning__verbal_logical__statements_logic', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Statement: Municipal bodies should offer property-tax rebates for new buildings installing rooftop rainwater harvesting systems. Assumptions: I. Rainwater harvesting helps recharge depleting groundwater levels. II. All existing buildings without harvesting systems will be demolished. Which assumption(s) are implicit?',
    'कथन: नगर निकायों को रूफटॉप वर्षा जल संचयन प्रणाली लगाने वाले नए भवनों को संपत्ति-कर में छूट देनी चाहिए। पूर्वधारणाएँ: I. वर्षा जल संचयन घटते भूजल स्तर को पुनर्जीवित करने में सहायक है। II. बिना संचयन प्रणाली वाले सभी पुराने भवन गिरा दिए जाएंगे। कौन-सी पूर्वधारणा अंतर्निहित है?',
    ['Only I is implicit', 'Only II is implicit', 'Both I and II are implicit', 'Neither I nor II is implicit'],
    ['केवल I अंतर्निहित है', 'केवल II अंतर्निहित है', 'I और II दोनों अंतर्निहित हैं', 'न तो I और न ही II अंतर्निहित है'],
    0,
    'Incentivizing rainwater harvesting rests on the assumption that it benefits water conservation (I is implicit). Demolishing existing structures is extreme and unsupported (II is not implicit).',
    'प्रोत्साहन देने के पीछे वर्षा जल संचयन से भूजल लाभ की धारणा निहित है (I सही), जबकि पुराने भवन गिराने की बात निराधार है (II गलत)।',
    'Always eliminate extreme unstated consequences like "demolished".'
  ],
  [
    'pyq_p25_r10', 'Statements & Conclusions', 'reasoning__verbal_logical__statements_logic', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Statement: Every train departing from Platform 4 today has been delayed by at least 30 minutes due to signal maintenance. Conclusions: I. A train scheduled at 10:00 AM on Platform 4 will not depart before 10:30 AM. II. Trains on Platform 2 are also delayed by 30 minutes. Which conclusion(s) follow?',
    'कथन: सिग्नल रखरखाव के कारण आज प्लेटफॉर्म 4 से प्रस्थान करने वाली प्रत्येक ट्रेन कम से कम 30 मिनट देरी से चल रही है। निष्कर्ष: I. प्लेटफॉर्म 4 से सुबह 10:00 बजे निर्धारित ट्रेन 10:30 बजे से पहले नहीं छूटेगी। II. प्लेटफॉर्म 2 की ट्रेनें भी 30 मिनट देर से हैं। कौन-सा निष्कर्ष अनुसरण करता है?',
    ['Only I follows', 'Only II follows', 'Both I and II follow', 'Neither I nor II follows'],
    ['केवल I अनुसरण करता है', 'केवल II अनुसरण करता है', 'I और II दोनों अनुसरण करते हैं', 'न तो I और न ही II अनुसरण करता है'],
    0,
    'Since every train on Platform 4 is delayed by >= 30 minutes, a 10:00 AM departure cannot occur before 10:30 AM (I follows). Nothing is stated about Platform 2 (II does not follow).',
    'प्लेटफॉर्म 4 की हर ट्रेन कम से कम 30 मिनट देर है, अतः 10:00 की ट्रेन 10:30 से पूर्व नहीं जाएगी (I सही)। प्लेटफॉर्म 2 का कोई उल्लेख नहीं है (II गलत)।',
    'Stick strictly to the stated scope (Platform 4 only).'
  ],
  [
    'pyq_p25_r11', 'Classification', 'reasoning__verbal_logical__classification', 'tier1', 'easy', 'SSC CGL 2025 New-Pattern Practice',
    'Identify the alphanumeric triad that does NOT follow the same pattern as the other three:',
    'उस अक्षरांकीय त्रिक की पहचान कीजिए जो अन्य तीन के पैटर्न का पालन नहीं करता है:',
    ['B2 : E5 : H8', 'D4 : G7 : J10', 'F6 : I9 : L12', 'H8 : K11 : N15'],
    ['B2 : E5 : H8', 'D4 : G7 : J10', 'F6 : I9 : L12', 'H8 : K11 : N15'],
    3,
    'Each letter is paired with its exact English alphabetical position advancing by +3. In H8 : K11 : N15, N is the 14th letter (not 15th).',
    'प्रत्येक अक्षर के साथ उसका सटीक वर्णमाला क्रम (+3 अंतराल) है। विकल्प (d) में N का क्रम 14 होना चाहिए, न कि 15।',
    'Verify EJOTY anchors: N = 14 (just before O = 15).'
  ],
  [
    'pyq_p25_r12', 'Seating Arrangement', 'reasoning__verbal_logical__seating', 'tier1', 'hard', 'SSC CGL 2025 New-Pattern Practice',
    'Eight friends A, B, C, D, E, F, G, H sit around a circular table facing the center. C is 2nd to the right of A. E is opposite C. B is immediate left of E. D is 3rd to the right of A. F is immediate left of B. G is opposite D. Who sits to the immediate right of A?',
    'आठ मित्र A, B, C, D, E, F, G, H केंद्र की ओर मुख करके वृत्ताकार मेज के चारों ओर बैठे हैं। C, A के दाएँ दूसरा है। E, C के विपरीत है। B, E के ठीक बाएँ है। D, A के दाएँ तीसरा है। F, B के ठीक बाएँ है। G, D के विपरीत है। A के ठीक दाएँ कौन बैठा है?',
    ['C', 'G', 'H', 'F'],
    ['C', 'G', 'H', 'F'],
    2,
    'Going anti-clockwise (rightward facing center) from 1 to 8: A(1), H(2), C(3), D(4), F(5), B(6), E(7), G(8). Hence H sits immediately to the right of A.',
    'वामावर्त क्रम (1 से 8): A(1), H(2), C(3), D(4), F(5), B(6), E(7), G(8)। अतः A के ठीक दाएँ H बैठा है।',
    'Seats filled: 1=A, 3=C, 4=D, 7=E, 6=B, 5=F, 8=G -> lone empty seat 2 is H.'
  ],
  [
    'pyq_p25_r13', 'Order & Ranking', 'reasoning__verbal_logical__order_ranking', 'tier1', 'easy', 'SSC CGL 2025 New-Pattern Practice',
    'In a row of 54 students, Rohan is 19th from the left end and Meera is 22nd from the right end. How many students sit between Rohan and Meera?',
    '54 छात्रों की एक पंक्ति में रोहन बाएँ छोर से 19वें स्थान पर और मीरा दाएँ छोर से 22वें स्थान पर है। रोहन और मीरा के बीच कितने छात्र बैठे हैं?',
    ['11', '12', '13', '15'],
    ['11', '12', '13', '15'],
    2,
    'Since 19 + 22 = 41 < 54 (non-overlapping), students between them = 54 − 41 = 13.',
    'चूँकि 19 + 22 = 41 < 54, उनके बीच छात्रों की संख्या = 54 − 41 = 13।',
    'Non-overlapping formula: Between = Total − (Left + Right).'
  ],
  [
    'pyq_p25_r14', 'Blood Relations', 'reasoning__verbal_logical__blood', 'tier1', 'easy', 'SSC CGL 2025 New-Pattern Practice',
    'Pointing to a girl in a photograph, Ravi says, "She is the only daughter of my paternal grandfather’s only son." How is the girl related to Ravi?',
    'एक तस्वीर में लड़की की ओर इशारा करते हुए रवि ने कहा, "वह मेरे दादा के इकलौते पुत्र की इकलौती पुत्री है।" वह लड़की रवि से किस प्रकार संबंधित है?',
    ['Cousin', 'Niece', 'Sister', 'Aunt'],
    ['चचेरी बहन', 'भतीजी', 'बहन', 'बुआ'],
    2,
    'Ravi’s paternal grandfather’s only son is Ravi’s father. His father’s only daughter is Ravi’s sister.',
    'रवि के दादा के इकलौते पुत्र रवि के पिता हैं, और उनकी इकलौती पुत्री रवि की बहन होगी।',
    'Grandfather’s only son = Father -> Father’s only daughter = Sister.'
  ],
  [
    'pyq_p25_r15', 'Letter Series', 'reasoning__verbal_logical__series', 'tier1', 'easy', 'SSC CGL 2025 New-Pattern Practice',
    'Select the letter-cluster that replaces (?) in the series: BFL, EIO, HLR, KOU, ?',
    'श्रृंखला में प्रश्नवाचक चिह्न (?) के स्थान पर कौन-सा अक्षर-समूह आएगा: BFL, EIO, HLR, KOU, ?',
    ['NRX', 'NQX', 'MRW', 'NSY'],
    ['NRX', 'NQX', 'MRW', 'NSY'],
    0,
    'Each letter advances by +3 in every step: K+3 = N, O+3 = R, U+3 = X -> NRX.',
    'प्रत्येक स्थान का अक्षर +3 बढ़ता है: K+3=N, O+3=R, U+3=X -> NRX।',
    'Uniform +3 progression across all three columns.'
  ],
  [
    'pyq_p25_r16', 'Number Series', 'reasoning__verbal_logical__series', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Find the missing term in the series: 14, 29, 50, 77, 110, ?',
    'दी गई संख्या श्रृंखला में लुप्त पद ज्ञात कीजिए: 14, 29, 50, 77, 110, ?',
    ['143', '149', '151', '147'],
    ['143', '149', '151', '147'],
    1,
    'Differences are +15, +21, +27, +33 (each increasing by +6). Next difference = 33 + 6 = +39. Hence 110 + 39 = 149.',
    'क्रमागत अंतर +15, +21, +27, +33 (+6 की वृद्धि) हैं। अगला अंतर = +39 -> 110 + 39 = 149।',
    'Constant second difference (+6) -> 110 + 39 = 149.'
  ],
  [
    'pyq_p25_r17', 'Analogy', 'reasoning__verbal_logical__analogy', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Select the option related to the third word in the same way as the second is related to the first: MIND : OLRI :: WORK : ?',
    'उस विकल्प का चयन कीजिए जो तीसरे शब्द से उसी प्रकार संबंधित है जैसे दूसरा पहले से: MIND : OLRI :: WORK : ?',
    ['YRVP', 'YQVP', 'YRVQ', 'ZSVP'],
    ['YRVP', 'YQVP', 'YRVQ', 'ZSVP'],
    0,
    'Offsets in MIND -> OLRI are +2, +3, +4, +5 (M+2=O, I+3=L, N+4=R, D+5=I). Applying +2, +3, +4, +5 to WORK gives W+2=Y, O+3=R, R+4=V, K+5=P -> YRVP.',
    'MIND से OLRI में +2, +3, +4, +5 का क्रम है। WORK पर लगाने से Y-R-V-P प्राप्त होता है।',
    'Incremental shift pattern: +2, +3, +4, +5.'
  ],
  [
    'pyq_p25_r18', 'Coding-Decoding', 'reasoning__verbal_logical__coding', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'In a code language, "sky is bright blue" is coded as "zo mi ta ku", "ocean is deep blue" is coded as "mi ku re pa", and "bright sun shines" is coded as "ta ve no". How is "bright" coded?',
    'एक कूट भाषा में "sky is bright blue" को "zo mi ta ku", "ocean is deep blue" को "mi ku re pa" और "bright sun shines" को "ta ve no" लिखा जाता है। "bright" का कूट क्या होगा?',
    ['zo', 'mi', 'ta', 'ku'],
    ['zo', 'mi', 'ta', 'ku'],
    2,
    'Comparing the 1st and 3rd statements, the only common word is "bright" and the only common code token is "ta".',
    'पहले और तीसरे वाक्य में एकमात्र उभयनिष्ठ शब्द "bright" है और एकमात्र उभयनिष्ठ कूट "ta" है।',
    'Direct intersection of statements 1 and 3 gives "bright" = ta immediately.'
  ],
  [
    'pyq_p25_r19', 'Classification', 'reasoning__verbal_logical__classification', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Find the odd number triad out:',
    'दिए गए विकल्पों में से विषम संख्या त्रिक चुनिए:',
    ['3 : 9 : 27', '4 : 16 : 64', '6 : 36 : 216', '7 : 49 : 341'],
    ['3 : 9 : 27', '4 : 16 : 64', '6 : 36 : 216', '7 : 49 : 341'],
    3,
    'First three follow n : n² : n³ (3:9:27, 4:16:64, 6:36:216). For n = 7, 7³ = 343 (not 341).',
    'पहले तीन त्रिक n : n² : n³ का पालन करते हैं, जबकि 7³ = 343 होता है (341 नहीं)।',
    'Check cubes up to 10³: 7³ = 343.'
  ],
  [
    'pyq_p25_r20', 'Mathematical Operations', 'reasoning__verbal_logical__math_ops', 'tier1', 'easy', 'SSC CGL 2025 New-Pattern Practice',
    'If P means ÷, Q means ×, R means +, and S means −, then evaluate: 36 P 4 Q 3 R 15 S 8',
    'यदि P का अर्थ ÷, Q का अर्थ ×, R का अर्थ + और S का अर्थ − है, तो मान ज्ञात कीजिए: 36 P 4 Q 3 R 15 S 8',
    ['30', '34', '36', '42'],
    ['30', '34', '36', '42'],
    1,
    'Substitute symbols: 36 ÷ 4 × 3 + 15 − 8 = 9 × 3 + 15 − 8 = 27 + 15 − 8 = 34.',
    'चिह्न रखने पर: 36 ÷ 4 × 3 + 15 − 8 = 27 + 15 − 8 = 34।',
    'BODMAS left-to-right for ÷ and ×: (36÷4)×3 = 27 -> +15 − 8 = 34.'
  ],
];

const PRACTICE2025_GA_TUPLES: CompactPyqTuple[] = [
  [
    'pyq_p25_g01', 'New Criminal Laws (2023)', 'ga_polity__judiciary_states__landmark_judgements_articles', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Consider the following pairs of India’s new criminal laws (effective 1 July 2024) and the colonial Acts they replaced: 1. Bharatiya Nyaya Sanhita (BNS) — Indian Penal Code, 1860. 2. Bharatiya Nagarik Suraksha Sanhita (BNSS) — Code of Criminal Procedure, 1973. 3. Bharatiya Sakshya Adhiniyam (BSA) — Indian Evidence Act, 1872. How many pairs are correctly matched?',
    'भारत के नए आपराधिक कानूनों (1 जुलाई 2024 से प्रभावी) और उनके द्वारा प्रतिस्थापित पुराने अधिनियमों के युग्मों पर विचार कीजिए: 1. भारतीय न्याय संहिता (BNS) — IPC, 1860। 2. भारतीय नागरिक सुरक्षा संहिता (BNSS) — CrPC, 1973। 3. भारतीय साक्ष्य अधिनियम (BSA) — भारतीय साक्ष्य अधिनियम, 1872। कितने युग्म सही सुमेलित हैं?',
    ['Only one pair', 'Only two pairs', 'All three pairs', 'None of the pairs'],
    ['केवल एक युग्म', 'केवल दो युग्म', 'तीनों युग्म', 'कोई भी युग्म नहीं'],
    2,
    'All three mappings are exact: BNS replaced IPC (1860), BNSS replaced CrPC (1973), and BSA replaced the Indian Evidence Act (1872), effective 1 July 2024.',
    'तीनों युग्म पूर्णतः सही हैं: BNS ने IPC (1860), BNSS ने CrPC (1973) और BSA ने भारतीय साक्ष्य अधिनियम (1872) को प्रतिस्थापित किया।',
    'Mnemonic: Nyaya=IPC, Suraksha=CrPC, Sakshya=Evidence (effective 1 Jul 2024).'
  ],
  [
    'pyq_p25_g02', 'Space Missions — ISRO', 'ga_static_gk__orgs_places_misc__defence_space_missions', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Assertion (A): ISRO’s LVM3 (formerly GSLV Mk-III) has been human-rated as HLVM3 for the Gaganyaan crewed mission. Reason (R): It uses a cryogenic upper stage (C25) powered by liquid oxygen and liquid hydrogen to lift heavy payloads into Low Earth Orbit. Choose the correct option:',
    'अभिकथन (A): इसरो के LVM3 (पूर्व GSLV Mk-III) को गगनयान मानवयुक्त मिशन के लिए HLVM3 के रूप में मानव-रेटेड किया गया है। कारण (R): यह लो अर्थ ऑर्बिट में भारी पेलोड ले जाने हेतु द्रव ऑक्सीजन और द्रव हाइड्रोजन आधारित क्रायोजेनिक ऊपरी चरण (C25) का उपयोग करता है। सही विकल्प चुनिए:',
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
    'HLVM3 is the human-rated version of ISRO’s heaviest operational rocket LVM3, whose high-thrust solid/liquid stages and C25 LOX+LH₂ cryogenic stage provide the heavy-lift capacity (~8 tonnes to LEO) required for the Gaganyaan crew module.',
    'HLVM3, इसरो के सबसे भारी रॉकेट LVM3 का मानव-रेटेड संस्करण है, जिसका क्रायोजेनिक चरण (LOX+LH₂) गगनयान क्रू मॉड्यूल हेतु आवश्यक भारी लिफ्ट क्षमता प्रदान करता है।',
    'Gaganyaan launcher = HLVM3 (Human-rated LVM3 with C25 cryogenic stage).'
  ],
  [
    'pyq_p25_g03', 'Polity — Finance Commission', 'ga_polity__bodies_local__constitutional_bodies', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Evaluate the statements regarding the Finance Commission of India: 1. It is a quasi-judicial constitutional body constituted every five years by the President under Article 280. 2. Its recommendations on Centre-State tax devolution are legally binding on the Union Government. Which statement(s) is/are correct?',
    'भारत के वित्त आयोग के बारे में कथनों का मूल्यांकन कीजिए: 1. यह अनुच्छेद 280 के अंतर्गत राष्ट्रपति द्वारा प्रत्येक पाँच वर्ष में गठित एक अर्ध-न्यायिक संवैधानिक निकाय है। 2. केंद्र-राज्य कर हस्तांतरण पर इसकी सिफारिशें केंद्र सरकार के लिए कानूनी रूप से बाध्यकारी हैं। कौन-सा/से कथन सही है/हैं?',
    ['Only 1', 'Only 2', 'Both 1 and 2', 'Neither 1 nor 2'],
    ['केवल 1', 'केवल 2', '1 और 2 दोनों', 'न तो 1 और न ही 2'],
    0,
    'Statement 1 is correct (Article 280; 16th FC chaired by Dr. Arvind Panagariya). Statement 2 is FALSE: Finance Commission recommendations are strictly advisory, not legally binding.',
    'कथन 1 सही है (अनुच्छेद 280)। कथन 2 असत्य है क्योंकि वित्त आयोग की सिफारिशें केवल सलाहकारी (advisory) होती हैं, बाध्यकारी नहीं।',
    'Finance Commission (Art 280) = Constitutional + Advisory (NOT binding).'
  ],
  [
    'pyq_p25_g04', 'Indian Geography — Monsoon', 'ga_geography__indian_geo__climate_monsoon', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Assertion (A): The leeward (eastern) side of the Western Ghats, including parts of the Deccan Plateau, receives significantly lower rainfall than the windward Konkan–Malabar coast. Reason (R): Moisture-laden Southwest Monsoon winds ascend the western slopes, cool adiabatically to cause heavy orographic rainfall, and descend dry on the eastern side. Select the right option:',
    'अभिकथन (A): पश्चिमी घाट के पवनाभिमुख कोंकण-मालाबार तट की तुलना में पूर्वी (पवनविमुख) दक्कन पठार क्षेत्र में काफी कम वर्षा होती है। कारण (R): नमी युक्त दक्षिण-पश्चिम मानसून पवनें पश्चिमी ढलान पर चढ़कर पर्वतीय वर्षा करती हैं और पूर्वी ढलान पर शुष्क होकर उतरती हैं। सही विकल्प चुनिए:',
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
    'The rain-shadow effect of the Western Ghats explains why windward coastal stations (e.g., Mangalore, Mumbai) receive >200 cm rain while leeward Pune/interior Deccan receives far less.',
    'पश्चिमी घाट का वृष्टि-छाया (rain-shadow) प्रभाव दक्कन के आंतरिक भागों में कम वर्षा की सटीक वैज्ञानिक व्याख्या करता है।',
    'Windward = heavy orographic rain; Leeward = dry rain-shadow zone.'
  ],
  [
    'pyq_p25_g05', 'Government Schemes', 'ga_economy__development_schemes__govt_schemes', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Consider the statements about PM Surya Ghar: Muft Bijli Yojana (2024): 1. It aims to provide up to 300 units of free electricity per month to 1 crore households via rooftop solar installations. 2. It provides direct central financial subsidy up to ₹78,000 for 3 kW or larger residential rooftop systems. Which is/are correct?',
    'पीएम सूर्य घर: मुफ्त बिजली योजना (2024) के संदर्भ में कथनों पर विचार कीजिए: 1. इसका लक्ष्य रूफटॉप सोलर द्वारा 1 करोड़ परिवारों को प्रति माह 300 यूनिट तक मुफ्त बिजली प्रदान करना है। 2. यह 3 kW या अधिक की आवासीय प्रणाली हेतु ₹78,000 तक की सीधी केंद्रीय सब्सिडी देती है। कौन-सा/से सही है/हैं?',
    ['Only 1', 'Only 2', 'Both 1 and 2', 'Neither 1 nor 2'],
    ['केवल 1', 'केवल 2', '1 और 2 दोनों', 'न तो 1 और न ही 2'],
    2,
    'Both statements are accurate: PM Surya Ghar targets 1 crore households with up to 300 free units/month and offers subsidy of ₹30,000 (1 kW), ₹60,000 (2 kW), and ₹78,000 (3 kW+).',
    'दोनों कथन सत्य हैं: 1 करोड़ घरों को 300 यूनिट तक मुफ्त बिजली तथा 1 kW पर ₹30,000, 2 kW पर ₹60,000 और 3 kW+ पर ₹78,000 सब्सिडी।',
    'PM Surya Ghar = 1 crore homes, 300 free units/month, max ₹78,000 subsidy.'
  ],
  [
    'pyq_p25_g06', 'Temple Architecture', 'ga_history__art_culture__indian_architecture', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Which architectural feature distinctly differentiates South Indian Dravida temple architecture from North Indian Nagara temples?',
    'कौन-सी वास्तुशिल्प विशेषता दक्षिण भारतीय द्रविड़ मंदिर शैली को उत्तर भारतीय नागर मंदिर शैली से स्पष्ट रूप से अलग करती है?',
    [
      'Presence of a sanctum sanctorum (Garbhagriha)',
      'Stepped pyramidal Vimana and towering gateway Gopurams enclosing a compound wall',
      'Curvilinear beehive-shaped Shikhara crowned by an Amalaka',
      'Absence of water tanks within temple premises'
    ],
    [
      'गर्भगृह (Garbhagriha) की उपस्थिति',
      'सीढ़ीदार पिरामिडनुमा विमान (Vimana), चारदीवारी और भव्य गोपुरम प्रवेशद्वार',
      'आमलक से सुसज्जित वक्ररेखीय मधुमक्खी-छत्ते जैसा शिखर',
      'मंदिर परिसर में जलकुंड (कल्याणी) का अभाव'
    ],
    1,
    'Dravida temples (e.g., Brihadisvara, Meenakshi) are enclosed within boundary walls with monumental Gopuram gateways, stepped pyramidal Vimanas, and temple tanks (Kalyani), whereas Nagara temples have curvilinear Shikharas with Amalaka.',
    'द्रविड़ शैली के मंदिरों में चारदीवारी, भव्य गोपुरम प्रवेशद्वार, सीढ़ीदार पिरामिडनुमा विमान और जलकुंड होते हैं, जबकि नागर शैली में वक्र शिखर व आमलक होता है।',
    'Nagara = Curvilinear Shikhara + Amalaka | Dravida = Pyramidal Vimana + Gopuram.'
  ],
  [
    'pyq_p25_g07', 'Indian Classical Music', 'ga_static_gk__culture_arts__dances_music', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'In Hindustani classical music, "Jhaptaal" consists of 10 matras divided asymmetrically into four vibhags (2-3-2-3). On which matra does the Khali fall?',
    'हिंदुस्तानी शास्त्रीय संगीत में "झपताल" की 10 मात्राएँ चार विभागों (2-3-2-3) में बँटी होती हैं। इसमें "खाली" किस मात्रा पर आती है?',
    ['3rd matra', '6th matra', '8th matra', '9th matra'],
    ['3री मात्रा', '6ठी मात्रा', '8वीं मात्रा', '9वीं मात्रा'],
    1,
    'Jhaptaal (10 matras, 2-3-2-3): Sam on 1st, Tali on 3rd and 8th, and Khali on the 6th matra (start of the 3rd vibhag).',
    'झपताल (10 मात्रा, 2-3-2-3) में सम 1ली, ताली 3री व 8वीं तथा खाली 6ठी मात्रा पर पड़ती है।',
    'Jhaptaal divisions: 1-2 | 3-4-5 | 6(Khali)-7 | 8-9-10.'
  ],
  [
    'pyq_p25_g08', 'Classical Dances of India', 'ga_history__art_culture__classical_dances', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Which classical dance form of India originated in the 15th-century Vaishnava monasteries (Sattras) of Assam under the saint-reformer Srimanta Sankardeva?',
    'भारत का कौन-सा शास्त्रीय नृत्य 15वीं शताब्दी में असम के वैष्णव मठों (सत्रों) में संत श्रीमंत शंकरदेव के मार्गदर्शन में विकसित हुआ?',
    ['Manipuri', 'Odissi', 'Sattriya', 'Kathakali'],
    ['मणिपुरी', 'ओडिसी', 'सत्रिया (Sattriya)', 'कथकली'],
    2,
    'Sattriya was introduced by 15th-century Vaishnava saint Srimanta Sankardeva in Assam’s Sattras and recognized as India’s 8th classical dance by Sangeet Natak Akademi in 2000.',
    'सत्रिया नृत्य का विकास असम के सत्रों में संत श्रीमंत शंकरदेव ने किया था; वर्ष 2000 में इसे शास्त्रीय नृत्य की मान्यता मिली।',
    'Sattriya = Assam + Srimanta Sankardeva + Sangeet Natak Akademi (2000).'
  ],
  [
    'pyq_p25_g09', 'Physics — Space & Gravitation', 'ga_science__physics_chem__physics', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'What is the approximate escape velocity required for an object to break free from Earth’s gravitational pull without further propulsion, and does it depend on the object’s mass?',
    'पृथ्वी के गुरुत्वाकर्षण से बिना अतिरिक्त प्रणोदन के बाहर निकलने के लिए आवश्यक पलायन वेग (escape velocity) लगभग कितना है, और क्या यह पिंड के द्रव्यमान पर निर्भर करता है?',
    [
      '7.9 km/s; depends on the object’s mass',
      '11.2 km/s; independent of the object’s mass',
      '11.2 km/s; proportional to the object’s mass',
      '9.8 km/s; independent of the object’s mass'
    ],
    [
      '7.9 किमी/से; पिंड के द्रव्यमान पर निर्भर',
      '11.2 किमी/से; पिंड के द्रव्यमान से स्वतंत्र',
      '11.2 किमी/से; पिंड के द्रव्यमान के समानुपाती',
      '9.8 किमी/से; पिंड के द्रव्यमान से स्वतंत्र'
    ],
    1,
    'Escape velocity v_e = √(2GM/R) = √(2gR) ≈ 11.2 km/s on Earth. Because mass m of the launched object cancels out, v_e is independent of the object’s mass.',
    'पृथ्वी का पलायन वेग v_e = √(2gR) ≈ 11.2 किमी/सेकंड होता है और यह प्रक्षेपित वस्तु के द्रव्यमान पर निर्भर नहीं करता।',
    'Orbital velocity (LEO) ≈ 7.9 km/s; Escape velocity = √2 × 7.9 ≈ 11.2 km/s.'
  ],
  [
    'pyq_p25_g10', 'Biology — Cell Organelles', 'ga_science__biology_life__biology', 'tier1', 'easy', 'SSC CGL 2025 New-Pattern Practice',
    'Which pair of cell organelles possesses its own circular DNA and ribosomes, enabling semi-autonomous protein synthesis?',
    'कोशिकांगों के किस युग्म में स्वयं का वृत्ताकार डीएनए (DNA) और राइबोसोम पाए जाते हैं, जिससे वे अर्ध-स्वायत्त होते हैं?',
    ['Lysosomes and Golgi apparatus', 'Mitochondria and Plastids (Chloroplasts)', 'Vacuoles and Centrosomes', 'Peroxisomes and Endoplasmic Reticulum'],
    ['लाइसोसोम और गॉल्जीकाय', 'माइटोकॉन्ड्रिया और लवक (क्लोरोप्लास्ट)', 'रिक्तिका और सेंट्रोसोम', 'पेरॉक्सिसोम और अंतःप्रद्रव्यी जालिका'],
    1,
    'Mitochondria (in animal & plant cells) and Plastids/Chloroplasts (in plant cells) contain their own DNA and 70S ribosomes (endosymbiotic origin).',
    'माइटोकॉन्ड्रिया और क्लोरोप्लास्ट (लवक) दोनों में स्वयं का DNA और 70S राइबोसोम होते हैं, इसलिए इन्हें अर्ध-स्वायत्त कोशिकांग कहा जाता है।',
    'Semi-autonomous organelles with own DNA = Mitochondria + Plastids.'
  ],
  [
    'pyq_p25_g11', 'Environment — Ramsar & Wetlands', 'ga_geography__environment_ecology__environmental_acts_climate_bodies', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Evaluate the statements on the Ramsar Convention (1971): 1. It is an intergovernmental treaty adopted in Ramsar, Iran, for the conservation and wise use of wetlands. 2. The Montreux Record is a register of Ramsar sites where ecological changes have occurred or are occurring due to human interference. Which is/are correct?',
    'रामसर कन्वेंशन (1971) पर कथनों का मूल्यांकन कीजिए: 1. यह आर्द्रभूमियों के संरक्षण और विवेकपूर्ण उपयोग हेतु ईरान के रामसर में अपनाई गई अंतर-सरकारी संधि है। 2. मॉन्ट्रेक्स रिकॉर्ड उन रामसर स्थलों की सूची है जहाँ मानवीय हस्तक्षेप से पारिस्थितिक परिवर्तन हुए हैं। कौन-सा/से सही है/हैं?',
    ['Only 1', 'Only 2', 'Both 1 and 2', 'Neither 1 nor 2'],
    ['केवल 1', 'केवल 2', '1 और 2 दोनों', 'न तो 1 और न ही 2'],
    2,
    'Both statements are true. India has two sites currently on the Montreux Record: Keoladeo National Park (Rajasthan) and Loktak Lake (Manipur) (Chilika Lake was removed after successful restoration).',
    'दोनों कथन सत्य हैं। भारत के केवलादेव राष्ट्रीय उद्यान (राजस्थान) और लोकटक झील (मणिपुर) मॉन्ट्रेक्स रिकॉर्ड में शामिल हैं।',
    'Montreux Record = threatened Ramsar sites (India: Keoladeo & Loktak).'
  ],
  [
    'pyq_p25_g12', 'Polity — Emergency Provisions', 'ga_polity__union_govt__emergency_provisions', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Which Constitutional Amendment replaced the ground of "internal disturbance" with "armed rebellion" for proclaiming a National Emergency under Article 352?',
    'किस संविधान संशोधन द्वारा अनुच्छेद 352 के तहत राष्ट्रीय आपातकाल की उद्घोषणा में "आंतरिक अशांति" के स्थान पर "सशस्त्र विद्रोह" शब्द जोड़ा गया?',
    ['42nd Amendment Act, 1976', '44th Amendment Act, 1978', '52nd Amendment Act, 1985', '86th Amendment Act, 2002'],
    ['42वाँ संशोधन अधिनियम, 1976', '44वाँ संशोधन अधिनियम, 1978', '52वाँ संशोधन अधिनियम, 1985', '86वाँ संशोधन अधिनियम, 2002'],
    1,
    'The 44th Constitutional Amendment Act (1978) replaced "internal disturbance" with "armed rebellion", mandated written Cabinet advice, and reduced parliamentary approval window from 2 months to 1 month.',
    '44वें संविधान संशोधन (1978) ने "आंतरिक अशांति" को "सशस्त्र विद्रोह" से बदला तथा मंत्रिमंडल की लिखित सिफारिश व 1 माह में संसदीय स्वीकृति अनिवार्य की।',
    '44th Amendment (1978) = Armed rebellion + 1-month approval + Art 20 & 21 never suspended.'
  ],
  [
    'pyq_p25_g13', 'Economy — Industrial Classification', 'ga_geography__indian_geo__minerals_industries', 'tier1', 'easy', 'SSC CGL 2025 New-Pattern Practice',
    'Assertion (A): The software, semiconductor assembly, and watchmaking sectors are classified as "footloose industries". Reason (R): Footloose industries depend strictly on proximity to bulky, weight-losing raw materials like iron ore and coal. Choose the right option:',
    'अभिकथन (A): सॉफ्टवेयर, सेमीकंडक्टर असेंबली और घड़ी निर्माण क्षेत्र "फुटलूज़ उद्योग" (footloose industries) कहलाते हैं। कारण (R): फुटलूज़ उद्योग पूरी तरह लौह अयस्क व कोयले जैसे भारी कच्चे माल की निकटता पर निर्भर होते हैं। सही विकल्प चुनिए:',
    [
      'Both A and R are true, and R explains A',
      'Both A and R are true, but R does not explain A',
      'A is true, but R is false',
      'A is false, but R is true'
    ],
    [
      'A और R दोनों सत्य हैं, और R, A की व्याख्या करता है',
      'A और R दोनों सत्य हैं, परंतु R, A की व्याख्या नहीं करता',
      'A सत्य है, परंतु R असत्य है',
      'A असत्य है, परंतु R सत्य है'
    ],
    2,
    'Assertion A is true, but Reason R is FALSE: footloose industries are NOT tied to bulky raw materials — they use lightweight/component inputs and can locate anywhere with good connectivity and skilled labour.',
    'अभिकथन A सत्य है परंतु कारण R असत्य है, क्योंकि फुटलूज़ उद्योग भारी कच्चे माल से बंधे नहीं होते और अच्छी कनेक्टिविटी वाले किसी भी स्थान पर स्थापित हो सकते हैं।',
    'Footloose = location-flexible, non-bulky inputs (opposite of heavy/weight-losing industries).'
  ],
  [
    'pyq_p25_g14', 'Current Affairs — Space & Science', 'ga_static_gk__orgs_places_misc__defence_space_missions', 'tier1', 'easy', 'SSC CGL 2025 New-Pattern Practice',
    'ISRO’s solar observatory mission Aditya-L1 orbits around the Sun–Earth Lagrange Point 1 (L1), located at approximately what distance from Earth?',
    'इसरो का सौर वेधशाला मिशन आदित्य-L1 सूर्य-पृथ्वी लैग्रेंज बिंदु 1 (L1) के चारों ओर परिक्रमा करता है, जो पृथ्वी से लगभग कितनी दूरी पर स्थित है?',
    ['3.84 lakh km', '1.5 million km', '15 million km', '150 million km'],
    ['3.84 लाख किमी', '15 लाख किमी (1.5 मिलियन किमी)', '1.5 करोड़ किमी', '15 करोड़ किमी'],
    1,
    'Lagrange Point L1 lies roughly 1.5 million km (15 lakh km — about 1% of the Earth–Sun distance) from Earth, offering an uninterrupted, eclipse-free view of the Sun.',
    'लैग्रेंज बिंदु L1 पृथ्वी से लगभग 15 लाख किमी (1.5 मिलियन किमी) दूर स्थित है, जहाँ से सूर्य का बिना ग्रहण के निरंतर अवलोकन संभव होता है।',
    'Earth–Moon ≈ 3.84 lakh km | Earth–L1 ≈ 1.5 million km | Earth–Sun ≈ 150 million km.'
  ],
  [
    'pyq_p25_g15', 'Modern History — Acts & Reforms', 'ga_history__modern__constitutional_developments', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Which Charter Act ended the East India Company’s commercial activities altogether, making it a purely administrative body and designating the Governor-General of Bengal as the Governor-General of India?',
    'किस चार्टर अधिनियम ने ईस्ट इंडिया कंपनी की वाणिज्यिक गतिविधियों को पूरी तरह समाप्त कर इसे विशुद्ध प्रशासनिक निकाय बना दिया तथा बंगाल के गवर्नर-जनरल को भारत का गवर्नर-जनरल बनाया?',
    ['Charter Act of 1813', 'Charter Act of 1833', 'Charter Act of 1853', 'Government of India Act, 1858'],
    ['चार्टर अधिनियम, 1813', 'चार्टर अधिनियम, 1833', 'चार्टर अधिनियम, 1853', 'भारत सरकार अधिनियम, 1858'],
    1,
    'The Charter Act of 1833 ended the Company’s remaining tea/China trade monopoly and made Lord William Bentinck the first Governor-General of India.',
    '1833 के चार्टर अधिनियम ने कंपनी का व्यापारिक एकाधिकार पूर्णतः समाप्त किया और लॉर्ड विलियम बेंटिंक को भारत का पहला गवर्नर-जनरल बनाया।',
    '1813 = ended trade except tea/China | 1833 = ended ALL trade + GG of India (Bentinck).'
  ],
  [
    'pyq_p25_g16', 'Indian Geography — Plateaus & Rivers', 'ga_geography__indian_geo__mountains_plateaus', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Assertion (A): The Chotanagpur Plateau is often termed the "Ruhr of India". Reason (R): It is richly endowed with coal, iron ore, and mica deposits and is drained by the Damodar, Subarnarekha, and Barakar rivers. Select the right option:',
    'अभिकथन (A): छोटानागपुर पठार को प्रायः "भारत का रूर (Ruhr of India)" कहा जाता है। कारण (R): यह कोयला, लौह अयस्क व अभ्रक से समृद्ध है और दामोदर, सुवर्णरेखा व बराकर नदियों द्वारा अपवाहित होता है। सही विकल्प चुनिए:',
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
    'Like Germany’s industrial Ruhr valley, the Chotanagpur Plateau (Jharkhand and adjoining belts) holds dense coalfields (Jharia, Bokaro), iron ore, and river basins (Damodar, Subarnarekha), making it India’s mineral heartland.',
    'जर्मनी की रूर घाटी की भाँति छोटानागपुर पठार कोयला (झरिया, बोकारो), लौह अयस्क और दामोदर-सुवर्णरेखा नदी बेसिन के कारण भारत का खनिज हृदय कहलाता है।',
    'Chotanagpur rivers = Damodar, Subarnarekha, Barakar (NOT Chambal/Betwa).'
  ],
  [
    'pyq_p25_g17', 'Chemistry — Everyday Science', 'ga_science__physics_chem__chemistry_acids_reactions', 'tier1', 'easy', 'SSC CGL 2025 New-Pattern Practice',
    'Acid rain occurs when rainwater pH drops below 5.6 primarily due to atmospheric reaction of water vapour with oxides of which two elements?',
    'अम्लीय वर्षा तब होती है जब वर्षा जल का pH 5.6 से नीचे गिर जाता है; यह मुख्यतः किन दो तत्वों के ऑक्साइड की जलवाष्प से अभिक्रिया के कारण होती है?',
    ['Carbon and Helium', 'Sulphur and Nitrogen', 'Sodium and Potassium', 'Calcium and Magnesium'],
    ['कार्बन और हीलियम', 'सल्फर और नाइट्रोजन', 'सोडियम और पोटेशियम', 'कैल्शियम और मैग्नीशियम'],
    1,
    'Emissions of sulphur dioxide (SO₂) and nitrogen oxides (NOₓ) react with atmospheric moisture to form sulphuric acid (H₂SO₄) and nitric acid (HNO₃), lowering rain pH below 5.6.',
    'वायुमंडल में सल्फर डाइऑक्साइड (SO₂) और नाइट्रोजन ऑक्साइड (NOₓ) जलवाष्प से क्रिया कर सल्फ्यूरिक व नाइट्रिक अम्ल बनाते हैं।',
    'Acid rain culprits = SO₂ + NOₓ -> H₂SO₄ + HNO₃ (pH < 5.6).'
  ],
  [
    'pyq_p25_g18', 'Polity — Seventh Schedule', 'ga_polity__constitution_basics__schedules', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Under the 42nd Constitutional Amendment Act (1976), which group of subjects was transferred from the State List to the Concurrent List in the Seventh Schedule?',
    '42वें संविधान संशोधन अधिनियम (1976) द्वारा सातवीं अनुसूची के अंतर्गत किन विषयों को राज्य सूची से समवर्ती सूची में स्थानांतरित किया गया?',
    [
      'Police, Public Health, and Agriculture',
      'Education, Forests, Weights & Measures, Protection of Wild Animals & Birds, and Administration of Justice',
      'Defence, Railways, and Atomic Energy',
      'Betting, Gambling, and Local Government'
    ],
    [
      'पुलिस, लोक स्वास्थ्य और कृषि',
      'शिक्षा, वन, माप-तौल, वन्यजीव एवं पक्षी संरक्षण तथा न्याय प्रशासन',
      'रक्षा, रेलवे और परमाणु ऊर्जा',
      'जुआ, सट्टा और स्थानीय स्वशासन'
    ],
    1,
    'The 42nd Amendment moved five subjects from State List to Concurrent List: Education, Forests, Weights & Measures, Protection of Wild Animals & Birds, and Administration of Justice (constitution of courts except SC/HCs).',
    '42वें संशोधन (1976) ने 5 विषयों — शिक्षा, वन, माप-तौल, वन्यजीव व पक्षी संरक्षण तथा न्याय प्रशासन — को राज्य सूची से समवर्ती सूची में स्थानांतरित किया।',
    '5 subjects shifted by 42nd Amendment: Education, Forests, Wildlife, Weights/Measures, Justice.'
  ],
  [
    'pyq_p25_g19', 'Economy — Digital Payments', 'ga_economy__banking_fiscal__money_banking', 'tier1', 'easy', 'SSC CGL 2025 New-Pattern Practice',
    'Which organization operates India’s Unified Payments Interface (UPI) and leads its international rollout across countries such as France, UAE, Singapore, and Sri Lanka?',
    'भारत के यूनिफाइड पेमेंट्स इंटरफेस (UPI) का संचालन तथा फ्रांस, यूएई, सिंगापुर और श्रीलंका जैसे देशों में इसका अंतर्राष्ट्रीय विस्तार कौन-सी संस्था करती है?',
    ['SEBI', 'NPCI (via NPCI International Payments Limited)', 'NABARD', 'SIDBI'],
    ['SEBI', 'NPCI (NPCI इंटरनेशनल पेमेंट्स लिमिटेड के माध्यम से)', 'NABARD', 'SIDBI'],
    1,
    'The National Payments Corporation of India (NPCI) built and operates UPI, while its subsidiary NPCI International Payments Limited (NIPL) drives global UPI & RuPay acceptance.',
    'भारतीय राष्ट्रीय भुगतान निगम (NPCI) UPI का संचालन करता है और इसकी सहायक कंपनी NIPL विदेशों में UPI व RuPay का विस्तार करती है।',
    'UPI / RuPay / IMPS / FASTag operator = NPCI (global arm = NIPL).'
  ],
  [
    'pyq_p25_g20', 'Tribal & Folk Festivals', 'ga_static_gk__culture_arts__festivals', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Which harvest festival of Nagaland is celebrated annually from 1 to 10 December at Kisama Heritage Village to showcase the unity of all Naga tribes?',
    'नागालैंड का कौन-सा प्रसिद्ध उत्सव सभी नागा जनजातियों की एकता और संस्कृति को प्रदर्शित करने हेतु प्रतिवर्ष 1 से 10 दिसंबर तक किसामा हेरिटेज विलेज में मनाया जाता है?',
    ['Chapchar Kut', 'Hornbill Festival', 'Wangala Festival', 'Losar Festival'],
    ['चापचर कुट', 'हॉर्नबिल उत्सव (Hornbill Festival)', 'वांगला उत्सव', 'लोसार उत्सव'],
    1,
    'Known as the "Festival of Festivals", the Hornbill Festival is celebrated every year (Dec 1–10) at Kisama near Kohima, Nagaland (Chapchar Kut = Mizoram, Wangala = Meghalaya, Losar = Ladakh/Arunachal).',
    '"उत्सवों का उत्सव" कहलाने वाला हॉर्नबिल महोत्सव प्रतिवर्ष 1–10 दिसंबर को नागालैंड के किसामा (कोहिमा) में मनाया जाता है।',
    'Hornbill = Nagaland | Chapchar Kut = Mizoram | Wangala = Meghalaya (Garo).'
  ],
];

const PRACTICE2025_QUANT_TUPLES: CompactPyqTuple[] = [
  [
    'pyq_p25_q01', 'Simplification — Continued Fractions', 'quant__arithmetic__simplification', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Evaluate the continued fraction: x = 2 + 1 / (3 + 1 / (4 + 1/2))',
    'सतत भिन्न का मान ज्ञात कीजिए: x = 2 + 1 / (3 + 1 / (4 + 1/2))',
    ['67/29', '59/26', '71/31', '65/28'],
    ['67/29', '59/26', '71/31', '65/28'],
    0,
    'Bottom-up: 4 + 1/2 = 9/2 -> 3 + 2/9 = 29/9 -> 2 + 9/29 = (58 + 9)/29 = 67/29.',
    'नीचे से ऊपर हल करने पर: 4 + 1/2 = 9/2 -> 3 + 2/9 = 29/9 -> 2 + 9/29 = 67/29।',
    'Invert bottom-up: 9/2 -> 29/9 -> 67/29.'
  ],
  [
    'pyq_p25_q02', 'Surds & Indices', 'quant__advanced_maths__surds_indices', 'tier1', 'easy', 'SSC CGL 2025 New-Pattern Practice',
    'Let p = √6 + √8 and q = √11 + √3. Which of the following is true?',
    'यदि p = √6 + √8 और q = √11 + √3 है, तो निम्नलिखित में से क्या सत्य है?',
    ['p = q', 'p > q', 'p < q', 'p = 2q'],
    ['p = q', 'p > q', 'p < q', 'p = 2q'],
    1,
    'Both sums under the roots equal 14 (6+8 = 11+3 = 14). Squaring: p² = 14 + 2√48, q² = 14 + 2√33. Since 48 > 33, p > q.',
    'वर्ग करने पर p² = 14 + 2√48 और q² = 14 + 2√33। चूँकि 48 > 33, अतः p > q।',
    'When a+b is equal, the pair with larger product ab has the larger √a + √b.'
  ],
  [
    'pyq_p25_q03', 'Surds & Indices', 'quant__advanced_maths__surds_indices', 'tier1', 'hard', 'SSC CGL 2025 New-Pattern Practice',
    'If x = √((4 + √15) / (4 − √15)), what is the value of x² − 8x + 5?',
    'यदि x = √((4 + √15) / (4 − √15)) है, तो x² − 8x + 5 का मान क्या होगा?',
    ['2', '4', '6', '8'],
    ['2', '4', '6', '8'],
    1,
    'Since 4² − (√15)² = 16 − 15 = 1, rationalizing gives x = 4 + √15 => x − 4 = √15. Squaring: x² − 8x + 16 = 15 => x² − 8x = −1. Therefore x² − 8x + 5 = −1 + 5 = 4.',
    'परिमेयकरण से x = 4 + √15 => (x − 4)² = 15 => x² − 8x = −1। अतः x² − 8x + 5 = −1 + 5 = 4।',
    'Isolate the surd (x − 4 = √15) and square once to avoid heavy algebra!'
  ],
  [
    'pyq_p25_q04', 'Trigonometry — Radians & Sectors', 'quant__advanced_maths__trigonometry', 'tier1', 'easy', 'SSC CGL 2025 New-Pattern Practice',
    'Find the arc length of a circular sector of radius 15 cm subtending a central angle of 4π/5 radians.',
    '15 सेमी त्रिज्या वाले वृत्त में 4π/5 रेडियन केंद्रीय कोण बनाने वाले त्रिज्यखंड के चाप की लंबाई ज्ञात कीजिए।',
    ['10π cm', '12π cm', '14π cm', '16π cm'],
    ['10π सेमी', '12π सेमी', '14π सेमी', '16π सेमी'],
    1,
    'Arc length l = r × θ = 15 × (4π / 5) = 3 × 4π = 12π cm.',
    'चाप की लंबाई l = r × θ = 15 × (4π / 5) = 12π सेमी।',
    'Direct radian formula: l = rθ.'
  ],
  [
    'pyq_p25_q05', 'Trigonometry — Radians & Sectors', 'quant__advanced_maths__trigonometry', 'tier1', 'easy', 'SSC CGL 2025 New-Pattern Practice',
    'Two sectors of the same circle (radius 12 cm) have central angles of 120° and π/2 radians respectively. What is the ratio of the area of the first sector to that of the second?',
    'समान वृत्त (त्रिज्या 12 सेमी) के दो त्रिज्यखंडों के केंद्रीय कोण क्रमशः 120° और π/2 रेडियन हैं। पहले त्रिज्यखंड के क्षेत्रफल का दूसरे से अनुपात क्या है?',
    ['3 : 2', '4 : 3', '5 : 4', '2 : 1'],
    ['3 : 2', '4 : 3', '5 : 4', '2 : 1'],
    1,
    'Convert π/2 radians = 90°. For the same radius, area ratio equals angle ratio = 120° : 90° = 4 : 3.',
    'π/2 रेडियन = 90°। समान त्रिज्या हेतु क्षेत्रफलों का अनुपात = कोणों का अनुपात = 120° : 90° = 4 : 3।',
    'Same circle => Area ratio = θ₁ : θ₂ = 120 : 90 = 4 : 3.'
  ],
  [
    'pyq_p25_q06', 'Mensuration 2D', 'quant__advanced_maths__mensuration', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'A circular park of radius 15 m is surrounded by a uniform 5 m wide jogging track. What is the ratio of the area of the jogging track to the total area enclosed by the outer boundary?',
    '15 मीटर त्रिज्या वाले वृत्ताकार पार्क के चारों ओर 5 मीटर चौड़ा जॉगिंग ट्रैक बना है। जॉगिंग ट्रैक के क्षेत्रफल का बाहरी सीमा द्वारा घेरे गए कुल क्षेत्रफल से अनुपात क्या है?',
    ['5 : 16', '7 : 16', '9 : 16', '7 : 12'],
    ['5 : 16', '7 : 16', '9 : 16', '7 : 12'],
    1,
    'Inner radius r = 15 m, outer radius R = 15 + 5 = 20 m. Ratio = (R² − r²)/R² = (400 − 225)/400 = 175/400 = 7/16 (7 : 16).',
    'आंतरिक त्रिज्या 15 मी, बाहरी त्रिज्या 20 मी। अनुपात = (20² − 15²)/20² = 175/400 = 7 : 16।',
    'Ratio = 1 − (r/R)² = 1 − (3/4)² = 1 − 9/16 = 7/16.'
  ],
  [
    'pyq_p25_q07', 'Races & Circular Track', 'quant__arithmetic__boats_trains_races', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'On a 1.8 km circular track, a cyclist starts from point A at 15 m/s while a runner starts simultaneously from a point 360 m ahead of A in the same direction at 6 m/s. How much distance will the cyclist cover when overtaking the runner for the first time?',
    '1.8 किमी के वृत्ताकार ट्रैक पर एक साइकिल चालक बिंदु A से 15 मी/से की गति से तथा एक धावक उसी दिशा में A से 360 मी आगे से 6 मी/से की गति से चलता है। पहली बार धावक को पार करने तक साइकिल चालक कितनी दूरी तय करेगा?',
    ['540 m', '600 m', '720 m', '660 m'],
    ['540 मी', '600 मी', '720 मी', '660 मी'],
    1,
    'Relative speed = 15 − 6 = 9 m/s. Time to close 360 m gap = 360 / 9 = 40 seconds. Cyclist’s distance = 15 × 40 = 600 m.',
    'सापेक्ष चाल = 15 − 6 = 9 मी/से। समय = 360/9 = 40 सेकंड। साइकिल चालक की दूरी = 15 × 40 = 600 मीटर।',
    'Distance = Speed_fast × (Head_start / Relative_speed) = 15 × (360/9) = 600 m.'
  ],
  [
    'pyq_p25_q08', 'Partnership', 'quant__arithmetic__partnership', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'A and B invest in a startup in the ratio 3 : 5 and earn a total profit of ₹64,000. A is a working partner and receives 20% of the total profit as salary, while the remaining profit is divided in their investment ratio. What is A’s total share?',
    'A और B एक व्यवसाय में 3 : 5 के अनुपात में निवेश करते हैं और ₹64,000 लाभ कमाते हैं। सक्रिय साझेदार A को कुल लाभ का 20% वेतन मिलता है और शेष लाभ निवेश अनुपात में बँटता है। A का कुल हिस्सा कितना है?',
    ['₹28,000', '₹30,400', '₹32,000', '₹34,200'],
    ['₹28,000', '₹30,400', '₹32,000', '₹34,200'],
    2,
    'A’s salary = 20% of 64,000 = ₹12,800. Remaining profit = ₹51,200. A’s investment share = (3/8) × 51,200 = ₹19,200. Total for A = 12,800 + 19,200 = ₹32,000.',
    'A का वेतन = ₹12,800। शेष ₹51,200 का 3/8 = ₹19,200। A का कुल हिस्सा = 12,800 + 19,200 = ₹32,000।',
    'A’s fraction = 20% + (3/8)×80% = 20% + 30% = 50% of 64,000 = ₹32,000!'
  ],
  [
    'pyq_p25_q09', 'Partnership & Grazing Units', 'quant__arithmetic__partnership', 'tier1', 'hard', 'SSC CGL 2025 New-Pattern Practice',
    'Two farmers P and Q rent a pasture. P grazes 10 cows for 6 months, while Q grazes 15 goats for 8 months and 12 sheep for 5 months. If 1 cow eats as much as 3 goats and 2 goats eat as much as 3 sheep, what fraction of the total rent should P pay?',
    'दो किसान P और Q एक चरागाह किराए पर लेते हैं। P, 10 गायें 6 माह के लिए तथा Q, 15 बकरियाँ 8 माह व 12 भेड़ें 5 माह के लिए चराता है। यदि 1 गाय = 3 बकरियाँ और 2 बकरियाँ = 3 भेड़ें हों, तो P कुल किराए का कितना भाग देगा?',
    ['7/17', '8/17', '9/17', '10/17'],
    ['7/17', '8/17', '9/17', '10/17'],
    2,
    'Convert to goat-months (1 cow = 3 goats, 1 sheep = 2/3 goat): P = 10×3×6 = 180; Q = 15×8 + 12×(2/3)×5 = 120 + 40 = 160. Total = 340. P’s share = 180 / 340 = 9/17.',
    'बकरी-माह में बदलने पर: P = 10×3×6 = 180; Q = 120 + 40 = 160; कुल = 340। P का हिस्सा = 180/340 = 9/17।',
    'Reduce 180 : 160 -> 9 : 8 -> P pays 9 / (9+8) = 9/17.'
  ],
  [
    'pyq_p25_q10', 'Compound Interest', 'quant__arithmetic__si_ci', 'tier1', 'hard', 'SSC CGL 2025 New-Pattern Practice',
    'Calculate the compound interest on ₹15,000 at 10% per annum for 2 years 6 months, compounded annually.',
    '₹15,000 पर 10% वार्षिक दर से 2 वर्ष 6 महीने का वार्षिक संयोजित चक्रवृद्धि ब्याज ज्ञात कीजिए।',
    ['₹3,950.50', '₹4,057.50', '₹4,125.00', '₹4,205.50'],
    ['₹3,950.50', '₹4,057.50', '₹4,125.00', '₹4,205.50'],
    1,
    'Rate for final 6 months (1/2 year) = 5%. Amount = 15,000 × 1.1 × 1.1 × 1.05 = 15,000 × 1.2705 = ₹19,057.50. CI = 19,057.50 − 15,000 = ₹4,057.50.',
    'अंतिम 6 माह की दर = 5%। मिश्रधन = 15,000 × 1.21 × 1.05 = ₹19,057.50। चक्रवृद्धि ब्याज = ₹4,057.50।',
    'Successive multiplier: 1.21 × 1.05 = 1.2705 -> 27.05% of 15,000 = ₹4,057.50.'
  ],
  [
    'pyq_p25_q11', 'Mixture & Alligation', 'quant__arithmetic__mixture_alligation', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'A 60-litre vessel holds milk and water in the ratio 5 : 1. How many litres of the mixture must be drawn off and replaced with pure milk so that the final ratio of milk to water becomes 9 : 1?',
    '60 लीटर के बर्तन में दूध और पानी का अनुपात 5 : 1 है। मिश्रण का कितना भाग निकालकर उतना ही शुद्ध दूध मिलाया जाए कि नया अनुपात 9 : 1 हो जाए?',
    ['18 litres', '20 litres', '24 litres', '30 litres'],
    ['18 लीटर', '20 लीटर', '24 लीटर', '30 लीटर'],
    2,
    'Track water fraction (untouched by addition): initial = 1/6, final = 1/10. Thus (1/6)(1 − x/60) = 1/10 => 1 − x/60 = 3/5 => x/60 = 2/5 => x = 24 litres.',
    'पानी का अंश 1/6 से 1/10 हुआ: (1/6)(1 − x/60) = 1/10 => x/60 = 2/5 => x = 24 लीटर।',
    'Fraction replaced = 1 − (Final_water / Initial_water) = 1 − (6/10) = 2/5 of 60 = 24 L.'
  ],
  [
    'pyq_p25_q12', 'Ratio & Proportion', 'quant__arithmetic__ratio', 'tier1', 'hard', 'SSC CGL 2025 New-Pattern Practice',
    'An office ordered 10 deluxe chairs and some regular chairs, where each deluxe chair costs 5 times a regular chair. By mistake, the quantities were interchanged at billing, increasing the total bill by 80%. What was the original ratio of deluxe chairs to regular chairs?',
    'एक कार्यालय ने 10 डीलक्स कुर्सियाँ और कुछ सामान्य कुर्सियाँ मँगवाईं, जहाँ डीलक्स कुर्सी की कीमत सामान्य से 5 गुना है। गलती से संख्याएँ आपस में बदल जाने से बिल 80% बढ़ गया। मूल ऑर्डर में डीलक्स और सामान्य कुर्सियों का अनुपात क्या था?',
    ['1 : 3', '2 : 5', '3 : 7', '1 : 2'],
    ['1 : 3', '2 : 5', '3 : 7', '1 : 2'],
    1,
    'Let regular chairs = x, unit price = 1, deluxe = 5. Original bill = 50 + x; Interchanged bill = 5x + 10. With +80% (= 9/5): (5x + 10)/(50 + x) = 9/5 => 25x + 50 = 450 + 9x => 16x = 400 => x = 25. Ratio = 10 : 25 = 2 : 5.',
    'मूल बिल = 50 + x, नया बिल = 5x + 10। (5x+10)/(50+x) = 9/5 => 16x = 400 => x = 25। अनुपात = 10 : 25 = 2 : 5।',
    '80% increase => New/Old = 9/5 -> cross-multiply directly.'
  ],
  [
    'pyq_p25_q13', 'Mixture & Profit', 'quant__arithmetic__mixture_alligation', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'A grocer mixes three varieties of pulses costing ₹60/kg, ₹80/kg, and ₹100/kg in the ratio 2 : 3 : 5 and sells the entire blend at ₹107.50/kg. What is his exact profit percentage?',
    'एक किराना व्यापारी ₹60/किग्रा, ₹80/किग्रा और ₹100/किग्रा वाली तीन दालों को 2 : 3 : 5 के अनुपात में मिलाकर पूरा मिश्रण ₹107.50/किग्रा पर बेचता है। उसका सटीक लाभ प्रतिशत क्या है?',
    ['20%', '22.5%', '25%', '28%'],
    ['20%', '22.5%', '25%', '28%'],
    2,
    'Weighted mean CP = (2×60 + 3×80 + 5×100) / (2+3+5) = (120 + 240 + 500) / 10 = ₹86/kg. Profit = 107.50 − 86 = ₹21.50. Profit% = (21.50 / 86) × 100 = 25%.',
    'औसत क्रय मूल्य = (120+240+500)/10 = ₹86/किग्रा। लाभ = ₹21.50 -> लाभ% = (21.50/86) × 100 = 25%।',
    'Notice 21.50 is exactly 1/4 of 86 -> 25% profit.'
  ],
  [
    'pyq_p25_q14', 'Profit & Loss — Dishonest Shopkeeper', 'quant__arithmetic__profit_loss', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'A trader claims to sell sugar at a 10% discount on cost price, but uses a faulty weight of 800 g instead of 1 kg. What is his net profit percentage?',
    'एक व्यापारी क्रय मूल्य पर 10% छूट पर चीनी बेचने का दावा करता है, परंतु 1 किग्रा के स्थान पर 800 ग्राम का दोषपूर्ण बाट उपयोग करता है। उसका शुद्ध लाभ प्रतिशत क्या है?',
    ['10%', '12.5%', '15%', '18%'],
    ['10%', '12.5%', '15%', '18%'],
    1,
    'Effective SP/CP = 0.90 / 0.80 = 9/8 = 1.125 -> Net profit = (1/8) × 100 = 12.5%.',
    'प्रभावी अनुपात = 900 / 800 = 9/8। लाभ% = (1/8) × 100 = 12.5%।',
    'Charges for 900 g while giving 800 g -> +100/800 = +12.5%.'
  ],
  [
    'pyq_p25_q15', 'Circles & Cyclic Quadrilaterals', 'quant__advanced_maths__circles_polygons', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'The consecutive angles of a cyclic quadrilateral are in the ratio 2 : 3 : 7 : 6. What is the difference between the largest and the smallest angle?',
    'एक चक्रीय चतुर्भुज के क्रमागत कोणों का अनुपात 2 : 3 : 7 : 6 है। सबसे बड़े और सबसे छोटे कोण का अंतर कितना है?',
    ['80°', '90°', '100°', '110°'],
    ['80°', '90°', '100°', '110°'],
    2,
    'Opposite ratio sums are equal (2+7 = 3+6 = 9 -> valid cyclic quad). Total = 18 parts = 360° => 1 part = 20°. Difference = (7 − 2) × 20° = 100°.',
    'कुल 18 भाग = 360° => 1 भाग = 20°। सबसे बड़े और सबसे छोटे कोण का अंतर = (7 − 2) × 20° = 100°।',
    'Scale 360° / 18 = 20° per part -> 5 parts = 100°.'
  ],
  [
    'pyq_p25_q16', 'Coordinate Geometry', 'quant__advanced_maths__cartesian_coords', 'tier1', 'easy', 'SSC CGL 2025 New-Pattern Practice',
    'The straight line 4x + 3y = 24 intersects the x-axis at A and the y-axis at B. What is the area of triangle OAB, where O is the origin?',
    'सरल रेखा 4x + 3y = 24, x-अक्ष को बिंदु A और y-अक्ष को बिंदु B पर काटती है। त्रिभुज OAB का क्षेत्रफल क्या होगा (जहाँ O मूल बिंदु है)?',
    ['18 sq units', '24 sq units', '30 sq units', '48 sq units'],
    ['18 वर्ग इकाई', '24 वर्ग इकाई', '30 वर्ग इकाई', '48 वर्ग इकाई'],
    1,
    'Set y = 0 => x-intercept OA = 24/4 = 6. Set x = 0 => y-intercept OB = 24/3 = 8. Area of right triangle OAB = (1/2) × 6 × 8 = 24 sq units.',
    'x-अंतःखंड = 24/4 = 6 और y-अंतःखंड = 24/3 = 8। समकोण त्रिभुज का क्षेत्रफल = (1/2) × 6 × 8 = 24 वर्ग इकाई।',
    'Area with axes for ax + by = c is always c² / (2|ab|) = 576 / 24 = 24.'
  ],
  [
    'pyq_p25_q17', 'Pipes & Cisterns', 'quant__arithmetic__pipes_cisterns', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Pipes A, B, and C can fill a tank in 6 hours, 8 hours, and 12 hours respectively. All three are opened together for 2 hours, after which pipe C is closed. In how much more time will A and B fill the remaining tank?',
    'पाइप A, B और C एक टंकी को क्रमशः 6, 8 और 12 घंटों में भर सकते हैं। तीनों को 2 घंटे साथ चलाने के बाद पाइप C बंद कर दिया जाता है। शेष टंकी को A और B कितने अतिरिक्त समय में भरेंगे?',
    ['5/7 hours', '6/7 hours', '1 hour', '8/9 hours'],
    ['5/7 घंटे', '6/7 घंटे', '1 घंटा', '8/9 घंटे'],
    1,
    'LCM(6, 8, 12) = 24 units. Rates: A=4, B=3, C=2 -> Total = 9 units/hr. In 2 hrs = 18 units filled. Remaining = 6 units. A+B rate = 7 units/hr -> Time = 6/7 hours.',
    'कुल क्षमता = 24 इकाई। दरें: 4, 3, 2 (योग 9)। 2 घंटे में 18 इकाई भरी। शेष 6 इकाई को A+B (7/घंटा) 6/7 घंटे में भरेंगे।',
    'LCM 24 makes every step single-digit mental math.'
  ],
  [
    'pyq_p25_q18', 'Time & Work', 'quant__arithmetic__time_work', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'P, Q, and R can finish a project in 15, 30, and 60 days respectively. P works every day, while Q and R assist P on every third day. In how many days will the project be completed?',
    'P, Q और R एक परियोजना को क्रमशः 15, 30 और 60 दिनों में पूरा कर सकते हैं। P प्रतिदिन कार्य करता है, जबकि Q और R हर तीसरे दिन उसकी सहायता करते हैं। परियोजना कितने दिनों में पूरी होगी?',
    ['10 days', '11 days', '12 days', '14 days'],
    ['10 दिन', '11 दिन', '12 दिन', '14 दिन'],
    2,
    'LCM(15, 30, 60) = 60 units. Rates: P=4, Q=2, R=1. One 3-day cycle produces 4 + 4 + (4+2+1) = 15 units. Total cycles = 60 / 15 = 4 cycles => 4 × 3 = 12 days.',
    'कुल कार्य = 60 इकाई। 3 दिनों के चक्र में कार्य = 4 + 4 + 7 = 15 इकाई। 60/15 = 4 चक्र => 4 × 3 = 12 दिन।',
    '3-day block output = 15 units -> 4 exact blocks = 12 days.'
  ],
  [
    'pyq_p25_q19', 'Percentage — Weighted Change', 'quant__arithmetic__percentage', 'tier1', 'easy', 'SSC CGL 2025 New-Pattern Practice',
    'A household divides its monthly income among Housing, Food, and Savings in the ratio 5 : 3 : 2. If Housing rises by 6%, Food rises by 10%, and Savings rises by 15%, what is the overall percentage increase in monthly income?',
    'एक परिवार अपनी मासिक आय को आवास, भोजन और बचत में 5 : 3 : 2 के अनुपात में बाँटता है। यदि आवास 6%, भोजन 10% और बचत 15% बढ़ जाए, तो कुल मासिक आय में कितने प्रतिशत वृद्धि होगी?',
    ['8%', '8.5%', '9%', '10%'],
    ['8%', '8.5%', '9%', '10%'],
    2,
    'Weighted % increase = (5×6 + 3×10 + 2×15) / (5 + 3 + 2) = (30 + 30 + 30) / 10 = 90 / 10 = 9%.',
    'भारित वृद्धि = (30 + 30 + 30) / 10 = 9%।',
    'Weighted average of % rises directly gives 90 / 10 = 9%.'
  ],
  [
    'pyq_p25_q20', 'Average', 'quant__arithmetic__average', 'tier1', 'easy', 'SSC CGL 2025 New-Pattern Practice',
    'What is the average of all integers between 100 and 400 that are exactly divisible by 17?',
    '100 और 400 के बीच स्थित उन सभी पूर्णांकों का औसत क्या है जो 17 से पूर्णतः विभाज्य हैं?',
    ['245', '246.5', '250', '255'],
    ['245', '246.5', '250', '255'],
    1,
    'Smallest multiple of 17 above 100 is 17 × 6 = 102; largest below 400 is 17 × 23 = 391. Average = (102 + 391) / 2 = 493 / 2 = 246.5.',
    'पहला गुणज = 102 (17×6), अंतिम गुणज = 391 (17×23)। औसत = (102 + 391)/2 = 246.5।',
    'AP mean = (First + Last) / 2 = 493 / 2 = 246.5.'
  ],
];

const PRACTICE2025_ENGLISH_TUPLES: CompactPyqTuple[] = [
  [
    'pyq_p25_e01', 'Homonyms', 'english__vocabulary__homonyms', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Select the sentence containing a HOMONYM (different meaning) of "grave" as used in: "The minister warned of grave consequences if fiscal discipline collapsed."',
    'उस वाक्य का चयन कीजिए जिसमें "grave" शब्द का प्रयोग दिए गए वाक्य ("The minister warned of grave consequences...") से भिन्न अर्थ (Homonym) में हुआ है:',
    [
      'The surgeon’s grave expression alarmed the waiting relatives.',
      'They placed fresh lilies beside the soldier’s grave at dawn.',
      'The committee addressed a grave breach of maritime protocol.',
      'Such negligence poses a grave threat to public health.'
    ],
    [
      'The surgeon’s grave expression alarmed the waiting relatives.',
      'They placed fresh lilies beside the soldier’s grave at dawn.',
      'The committee addressed a grave breach of maritime protocol.',
      'Such negligence poses a grave threat to public health.'
    ],
    1,
    'In the prompt and options (a), (c), (d), "grave" is an adjective meaning serious/solemn. In (b), "grave" is a noun meaning a burial site.',
    'मूल वाक्य तथा (a), (c), (d) में "grave" का अर्थ "गंभीर" है, जबकि (b) में इसका अर्थ "कब्र/समाधि" (भिन्नार्थी) है।',
    'Distinguish adjective "grave" (serious) from noun "grave" (tomb).'
  ],
  [
    'pyq_p25_e02', 'Homonyms', 'english__vocabulary__homonyms', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Select the sentence containing a HOMONYM (different meaning) of "tender" as used in: "The municipal board invited sealed tenders for the metro bridge."',
    'उस वाक्य का चयन कीजिए जिसमें "tender" शब्द का प्रयोग दिए गए वाक्य ("The municipal board invited sealed tenders...") से भिन्न अर्थ में हुआ है:',
    [
      'Three infrastructure firms submitted their tenders before the deadline.',
      'The ministry cancelled the highway tender due to procedural flaws.',
      'The chef braised the vegetables until they were crisp yet tender.',
      'An open e-tender was floated for solar streetlights.'
    ],
    [
      'Three infrastructure firms submitted their tenders before the deadline.',
      'The ministry cancelled the highway tender due to procedural flaws.',
      'The chef braised the vegetables until they were crisp yet tender.',
      'An open e-tender was floated for solar streetlights.'
    ],
    2,
    'In the prompt and (a), (b), (d), "tender" denotes a formal bid/contract offer. In (c), "tender" is an adjective meaning soft or delicate.',
    'मूल वाक्य व (a), (b), (d) में "tender" का अर्थ निविदा/बोली है, जबकि (c) में इसका अर्थ "कोमल/मुलायम" है।',
    'Spot the odd domain: 3 procurement/bidding uses vs 1 culinary texture use.'
  ],
  [
    'pyq_p25_e03', 'Spelling Test', 'english__vocabulary__spelling', 'tier1', 'hard', 'SSC CGL 2025 New-Pattern Practice',
    'Spot the correctly spelt medical term for a specialist doctor who treats eye diseases and performs eye surgery:',
    'नेत्र रोगों और नेत्र शल्य-चिकित्सा के विशेषज्ञ चिकित्सक के लिए सही वर्तनी वाला शब्द चुनिए:',
    ['Opthamologist', 'Ophthalmologist', 'Opthalmologist', 'Ophthalmologyst'],
    ['Opthamologist', 'Ophthalmologist', 'Opthalmologist', 'Ophthalmologyst'],
    1,
    '"Ophthalmologist" retains the Greek "ph" followed by "th" (oph-thal-mo-logist).',
    'सही वर्तनी "Ophthalmologist" (oph + thalmo + logist) है।',
    'Never drop the first "h" or the "l": OPH-THAL-MOLOGIST.'
  ],
  [
    'pyq_p25_e04', 'Spelling Test', 'english__vocabulary__spelling', 'tier1', 'hard', 'SSC CGL 2025 New-Pattern Practice',
    'Identify the misspelt word among the four formal English words:',
    'निम्नलिखित चार शब्दों में से गलत वर्तनी वाला शब्द पहचानिए:',
    ['Conscientious', 'Idiosyncrasy', 'Acquiesce', 'Supercede'],
    ['Conscientious', 'Idiosyncrasy', 'Acquiesce', 'Supercede'],
    3,
    'The ONLY English word ending in "-sede" is "Supersede" (not "Supercede"). The other three are spelt correctly.',
    'सही वर्तनी "Supersede" (-sede) होती है; "Supercede" अशुद्ध है।',
    'Golden SSC spelling rule: Supersede is the lone "-sede" word in English.'
  ],
  [
    'pyq_p25_e05', 'Error Spotting', 'english__grammar_comprehension__error', 'tier1', 'hard', 'SSC CGL 2025 New-Pattern Practice',
    'Find the part containing a grammatical error: "The committee’s emphasis on rapid deregulation, despite repeated warnings (1)/ from independent economists and state regulators, (2)/ have sparked widespread debate (3)/ across financial markets. (4)"',
    'वाक्य के किस भाग में व्याकरणिक त्रुटि है: "The committee’s emphasis on rapid deregulation, despite repeated warnings (1)/ from independent economists and state regulators, (2)/ have sparked widespread debate (3)/ across financial markets. (4)"',
    ['(1)', '(2)', '(3)', '(4)'],
    ['भाग (1)', 'भाग (2)', 'भाग (3)', 'भाग (4)'],
    2,
    'The head subject "The committee’s emphasis" is singular, so part (3) requires the singular verb "has sparked" instead of "have sparked".',
    'मुख्य कर्ता "The committee’s emphasis" एकवचन है, अतः भाग (3) में "have sparked" के स्थान पर "has sparked" होगा।',
    'Cross out ", despite repeated warnings...," -> "emphasis ... has sparked".'
  ],
  [
    'pyq_p25_e06', 'Error Spotting', 'english__grammar_comprehension__error', 'tier1', 'hard', 'SSC CGL 2025 New-Pattern Practice',
    'Find the part containing a grammatical error: "Neither the regional director nor the newly appointed auditors (1)/ were willing to endorse a proposal (2)/ that fail to safeguard (3)/ minority shareholder rights. (4)"',
    'वाक्य के किस भाग में व्याकरणिक त्रुटि है: "Neither the regional director nor the newly appointed auditors (1)/ were willing to endorse a proposal (2)/ that fail to safeguard (3)/ minority shareholder rights. (4)"',
    ['(1)', '(2)', '(3)', '(4)'],
    ['भाग (1)', 'भाग (2)', 'भाग (3)', 'भाग (4)'],
    2,
    'In part (3), the relative pronoun "that" refers to the singular antecedent "a proposal", requiring the singular verb "fails" instead of "fail". (Part 2 "were" correctly agrees with nearer plural "auditors".)',
    'भाग (3) में "that" एकवचन संज्ञा "a proposal" के लिए आया है, अतः "fail" के स्थान पर "fails" होना चाहिए।',
    'Check BOTH verbs: Neither..nor agrees with "auditors" (were), while "that" agrees with "a proposal" (fails).'
  ],
  [
    'pyq_p25_e07', 'Error Spotting', 'english__grammar_comprehension__error', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Find the part containing a grammatical error: "The newly ratified treaty stipulates (1)/ that every signatory nation must, without exception, (2)/ submits an audited emissions inventory (3)/ before the end of each fiscal year. (4)"',
    'वाक्य के किस भाग में व्याकरणिक त्रुटि है: "The newly ratified treaty stipulates (1)/ that every signatory nation must, without exception, (2)/ submits an audited emissions inventory (3)/ before the end of each fiscal year. (4)"',
    ['(1)', '(2)', '(3)', '(4)'],
    ['भाग (1)', 'भाग (2)', 'भाग (3)', 'भाग (4)'],
    2,
    'The modal verb "must" in part (2) requires the bare infinitive "submit" (not "submits") in part (3).',
    'सहायक क्रिया "must" के बाद क्रिया का मूल रूप "submit" आता है, न कि "submits" (भाग 3 में त्रुटि)।',
    'Modal (must) + interrupting phrase + V1 (submit).'
  ],
  [
    'pyq_p25_e08', 'Active & Passive Voice', 'english__grammar_comprehension__voice', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Convert from passive voice to active voice: "The archival manuscripts are inspected every quarter by the conservation team."',
    'कर्मवाच्य से कर्तृवाच्य में बदलें: "The archival manuscripts are inspected every quarter by the conservation team."',
    [
      'The conservation team inspected the archival manuscripts every quarter.',
      'The conservation team inspects the archival manuscripts every quarter.',
      'The conservation team is inspecting the archival manuscripts every quarter.',
      'The conservation team has inspected the archival manuscripts every quarter.'
    ],
    [
      'The conservation team inspected the archival manuscripts every quarter.',
      'The conservation team inspects the archival manuscripts every quarter.',
      'The conservation team is inspecting the archival manuscripts every quarter.',
      'The conservation team has inspected the archival manuscripts every quarter.'
    ],
    1,
    'Simple Present Passive ("are inspected") converts to Simple Present Active with singular collective subject "The conservation team inspects".',
    'Simple Present Passive ("are inspected") का Active रूप "The conservation team inspects" होगा।',
    'Preserve tense: are + V3 -> V1/V5 (inspects).'
  ],
  [
    'pyq_p25_e09', 'Active & Passive Voice', 'english__grammar_comprehension__voice', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Convert from active voice to passive voice: "Why did the tribunal reject the revised tariff schedule?"',
    'कर्तृवाच्य से कर्मवाच्य में बदलें: "Why did the tribunal reject the revised tariff schedule?"',
    [
      'Why has the revised tariff schedule been rejected by the tribunal?',
      'Why was the revised tariff schedule rejected by the tribunal?',
      'Why is the revised tariff schedule being rejected by the tribunal?',
      'Why did the revised tariff schedule be rejected by the tribunal?'
    ],
    [
      'Why has the revised tariff schedule been rejected by the tribunal?',
      'Why was the revised tariff schedule rejected by the tribunal?',
      'Why is the revised tariff schedule being rejected by the tribunal?',
      'Why did the revised tariff schedule be rejected by the tribunal?'
    ],
    1,
    'Simple Past interrogative ("Why did + subject + V1") transforms into "Why was/were + object + V3 + by subject".',
    'Simple Past प्रश्नवाचक ("Why did...") का Passive रूप "Why was ... rejected by ..." होता है।',
    'Did + V1 -> Was/Were + V3 (keep "Why" at the front).'
  ],
  [
    'pyq_p25_e10', 'Direct & Indirect Speech', 'english__grammar_comprehension__narration', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Convert into indirect speech: The auditor asked the clerk, "Have you reconciled yesterday’s ledger entries?"',
    'अप्रत्यक्ष कथन (Indirect Speech) में बदलें: The auditor asked the clerk, "Have you reconciled yesterday’s ledger entries?"',
    [
      'The auditor asked the clerk if he had reconciled the previous day’s ledger entries.',
      'The auditor asked the clerk if he has reconciled yesterday’s ledger entries.',
      'The auditor asked the clerk whether did he reconcile the previous day’s ledger entries.',
      'The auditor asked the clerk that he had reconciled the previous day’s ledger entries.'
    ],
    [
      'The auditor asked the clerk if he had reconciled the previous day’s ledger entries.',
      'The auditor asked the clerk if he has reconciled yesterday’s ledger entries.',
      'The auditor asked the clerk whether did he reconcile the previous day’s ledger entries.',
      'The auditor asked the clerk that he had reconciled the previous day’s ledger entries.'
    ],
    0,
    'Yes/No question takes "if/whether" (never "that"), Present Perfect ("have reconciled") backshifts to Past Perfect ("had reconciled"), and "yesterday’s" becomes "the previous day’s".',
    'Present Perfect ("have reconciled") -> Past Perfect ("had reconciled") और "yesterday’s" -> "the previous day’s" में बदलता है।',
    'Check all 3 shifts: if + had reconciled + the previous day’s.'
  ],
  [
    'pyq_p25_e11', 'Para-Jumbles (PQRS)', 'english__grammar_comprehension__pqrs', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Rearrange the four sentences into a coherent paragraph: (1) As a result, urban neighbourhoods experience temperatures several degrees higher than surrounding rural areas. (2) Concrete roads and dark rooftops absorb intense solar radiation throughout the day and release it slowly at night. (3) Rapid urbanization has intensified a phenomenon known as the Urban Heat Island effect. (4) Expanding tree canopy cover and adopting reflective cool roofs are proven ways to curb this warming.',
    'चारों वाक्यों को तार्किक अनुच्छेद में व्यवस्थित कीजिए: (1) As a result, urban neighbourhoods experience temperatures several degrees higher than surrounding rural areas. (2) Concrete roads and dark rooftops absorb intense solar radiation throughout the day and release it slowly at night. (3) Rapid urbanization has intensified a phenomenon known as the Urban Heat Island effect. (4) Expanding tree canopy cover and adopting reflective cool roofs are proven ways to curb this warming.',
    ['3, 2, 1, 4', '2, 3, 1, 4', '3, 1, 2, 4', '1, 2, 3, 4'],
    ['3, 2, 1, 4', '2, 3, 1, 4', '3, 1, 2, 4', '1, 2, 3, 4'],
    0,
    'Sentence (3) introduces the Urban Heat Island effect; (2) explains the physical mechanism; (1) states the direct consequence ("As a result..."); and (4) provides the solution ("curb this warming"). Sequence: 3, 2, 1, 4.',
    'वाक्य (3) विषय प्रस्तुत करता है, (2) कारण बताता है, (1) परिणाम ("As a result") दर्शाता है और (4) समाधान देता है। क्रम: 3, 2, 1, 4।',
    'Follow Phenomenon (3) -> Cause (2) -> Effect (1) -> Remedy (4).'
  ],
  [
    'pyq_p25_e12', 'Synonyms & Antonyms', 'english__vocabulary__vocab', 'tier1', 'hard', 'SSC CGL 2025 New-Pattern Practice',
    'Select the most appropriate SYNONYM of the word: PERSPICACIOUS',
    'दिए गए शब्द PERSPICACIOUS का सबसे उपयुक्त पर्यायवाची चुनिए:',
    ['Obtuse', 'Astute', 'Verbose', 'Indifferent'],
    ['मंदबुद्धि (Obtuse)', 'तीक्ष्णबुद्धि / चतुर (Astute)', 'वाचाल (Verbose)', 'उदासीन (Indifferent)'],
    1,
    'Perspicacious means having keen mental perception and sharp insight — synonymous with "Astute" or "Shrewd".',
    'Perspicacious का अर्थ सूक्ष्मदर्शी व तीव्र समझ वाला होता है; इसका सटीक पर्यायवाची "Astute" है।',
    'Latin "per-spicere" (to see through clearly) -> Astute / insightful.'
  ],
  [
    'pyq_p25_e13', 'Synonyms & Antonyms', 'english__vocabulary__vocab', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Select the most appropriate ANTONYM of the word: EPHEMERAL',
    'दिए गए शब्द EPHEMERAL का सबसे उपयुक्त विलोम शब्द चुनिए:',
    ['Transient', 'Fleeting', 'Enduring', 'Momentary'],
    ['क्षणभंगुर (Transient)', 'अल्पकालिक (Fleeting)', 'चिरस्थायी (Enduring)', 'क्षणिक (Momentary)'],
    2,
    'Ephemeral means lasting for a very short time (synonyms: transient, fleeting, momentary). Its opposite is "Enduring" (long-lasting).',
    'Ephemeral का अर्थ अल्पकालिक/क्षणभंगुर है; इसका सटीक विलोम "Enduring" (चिरस्थायी) है।',
    'Eliminate 3 short-lived synonyms -> Enduring.'
  ],
  [
    'pyq_p25_e14', 'Synonyms & Antonyms', 'english__vocabulary__vocab', 'tier1', 'hard', 'SSC CGL 2025 New-Pattern Practice',
    'Select the most appropriate ANTONYM of the word: RECALCITRANT',
    'दिए गए शब्द RECALCITRANT का सबसे उपयुक्त विलोम शब्द चुनिए:',
    ['Defiant', 'Obstinate', 'Compliant', 'Unruly'],
    ['अवज्ञाकारी (Defiant)', 'हठी (Obstinate)', 'आज्ञाकारी / अनुपालनशील (Compliant)', 'उद्दंड (Unruly)'],
    2,
    'Recalcitrant means stubbornly resisting authority or discipline; its antonym is "Compliant" (obedient, willing to follow rules).',
    'Recalcitrant का अर्थ आदेश न मानने वाला/अड़ियल है; इसका विलोम "Compliant" (आज्ञाकारी) है।',
    'Odd-one-out tone check: 3 rebellious words vs 1 obedient word (Compliant).'
  ],
  [
    'pyq_p25_e15', 'One-Word Substitution', 'english__vocabulary__ows', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Choose the correct one-word substitute for: "A person who challenges or attacks cherished traditional beliefs and institutions."',
    'वाक्यांश के लिए एक शब्द चुनिए: "A person who challenges or attacks cherished traditional beliefs and institutions."',
    ['Philanthropist', 'Iconoclast', 'Altruist', 'Connoisseur'],
    ['परोपकारी (Philanthropist)', 'रूढ़िभंजक (Iconoclast)', 'निस्वार्थ व्यक्ति (Altruist)', 'पारखी (Connoisseur)'],
    1,
    'An "Iconoclast" is someone who attacks or criticizes entrenched traditions, dogmas, or orthodox institutions.',
    '"Iconoclast" (रूढ़िभंजक) वह व्यक्ति है जो स्थापित परंपराओं या रूढ़ियों को चुनौती देता है।',
    'Icon (image/tradition) + clast (breaker) = Iconoclast.'
  ],
  [
    'pyq_p25_e16', 'Idioms & Phrases', 'english__vocabulary__idioms', 'tier1', 'easy', 'SSC CGL 2025 New-Pattern Practice',
    'Choose the correct meaning of the idiom: "Bite the bullet"',
    'मुहावरे "Bite the bullet" का सही अर्थ चुनिए:',
    [
      'To avoid an uncomfortable responsibility',
      'To face a difficult or painful situation with courage and resolve',
      'To lose one’s temper abruptly',
      'To disclose a confidential plan'
    ],
    [
      'असुविधाजनक जिम्मेदारी से बचना',
      'कठिन या कष्टदायक परिस्थिति का साहसपूर्वक सामना करना',
      'अचानक क्रोधित हो जाना',
      'गोपनीय योजना उजागर करना'
    ],
    1,
    '"Bite the bullet" means to accept and endure an unavoidable hardship or tough decision bravely.',
    '"Bite the bullet" का अर्थ किसी कठिन या अपरिहार्य स्थिति का धैर्य और साहस से सामना करना है।',
    'Bite the bullet = endure hardship with courage.'
  ],
  [
    'pyq_p25_e17', 'Sentence Improvement', 'english__grammar_comprehension__improvement', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Choose the most suitable option to replace the bracketed part: "Hardly had the whistle blown [than the runners surged forward]."',
    'कोष्ठक वाले भाग के सुधार हेतु सही विकल्प चुनिए: "Hardly had the whistle blown [than the runners surged forward]."',
    ['when the runners surged forward', 'then the runners surged forward', 'before did the runners surge forward', 'as the runners surging forward'],
    ['when the runners surged forward', 'then the runners surged forward', 'before did the runners surge forward', 'as the runners surging forward'],
    0,
    '"Hardly / Scarcely ... when" is the fixed correlative pair (whereas "No sooner" pairs with "than").',
    '"Hardly/Scarcely" के साथ सदैव "when" आता है ("than" नहीं)। अतः "when the runners surged forward" सही है।',
    'No sooner -> than | Hardly/Scarcely -> when.'
  ],
  [
    'pyq_p25_e18', 'Fill in the Blanks', 'english__grammar_comprehension__fib', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Select the correct option to complete the sentence: "So intricate ________ the cipher that even seasoned cryptanalysts took months to decode it."',
    'वाक्य पूर्ण करने हेतु सही विकल्प चुनिए: "So intricate ________ the cipher that even seasoned cryptanalysts took months to decode it."',
    ['were', 'are', 'was', 'have been'],
    ['were', 'are', 'was', 'have been'],
    2,
    'Fronting "So + adjective" triggers subject-verb inversion. Because the subject "the cipher" is singular and the main clause uses past tense ("took"), the correct verb is "was".',
    '"So intricate" से शुरू होने पर क्रिया कर्ता ("the cipher" — एकवचन) से पहले आती है और भूतकाल ("took") के अनुरूप "was" प्रयुक्त होगा।',
    'Check BOTH number (singular "cipher") and tense (past "took") -> was.'
  ],
  [
    'pyq_p25_e19', 'Reading Comprehension', 'english__grammar_comprehension__rc', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Read the excerpt and answer: "Generative automation accelerates routine drafting, coding, and data synthesis, yet unchecked over-reliance risks eroding foundational reasoning skills. Just as GPS navigation weakens unaided spatial memory when used passively, delegating every analytical step to software can turn active learners into uncritical editors. Productive adoption therefore demands treating automation as a sparring partner that tests human hypotheses rather than a substitute for independent judgement." What core risk of unchecked automation does the passage highlight?',
    'गद्यांश पढ़कर उत्तर दें: "Generative automation accelerates routine drafting, coding, and data synthesis, yet unchecked over-reliance risks eroding foundational reasoning skills. Just as GPS navigation weakens unaided spatial memory when used passively, delegating every analytical step to software can turn active learners into uncritical editors. Productive adoption therefore demands treating automation as a sparring partner that tests human hypotheses rather than a substitute for independent judgement." गद्यांश अनियंत्रित स्वचालन के किस मुख्य जोखिम को उजागर करता है?',
    [
      'Higher electricity bills for small offices',
      'Erosion of foundational reasoning and independent judgement',
      'Slower drafting of routine reports',
      'Complete elimination of GPS technology'
    ],
    [
      'छोटे कार्यालयों में बिजली का बढ़ता खर्च',
      'मौलिक तर्कशक्ति और स्वतंत्र निर्णय क्षमता का क्षरण',
      'नियमित रिपोर्ट लेखन की गति धीमी होना',
      'जीपीएस तकनीक का पूर्ण उन्मूलन'
    ],
    1,
    'The passage warns that passive over-reliance on automation erodes foundational reasoning skills and turns active thinkers into uncritical editors.',
    'गद्यांश स्पष्ट चेतावनी देता है कि स्वचालन पर अंधाधुंध निर्भरता मौलिक तर्कशक्ति और स्वतंत्र निर्णय क्षमता को कमजोर करती है।',
    'Match "unchecked over-reliance risks..." directly in sentence 1.'
  ],
  [
    'pyq_p25_e20', 'Reading Comprehension', 'english__grammar_comprehension__rc', 'tier1', 'medium', 'SSC CGL 2025 New-Pattern Practice',
    'Based on the same excerpt ("Productive adoption therefore demands treating automation as a sparring partner that tests human hypotheses rather than a substitute for independent judgement"), how does the author advise using automation effectively?',
    'उसी गद्यांश ("Productive adoption therefore demands treating automation as a sparring partner that tests human hypotheses rather than a substitute for independent judgement") के आधार पर लेखक स्वचालन के प्रभावी उपयोग की क्या सलाह देता है?',
    [
      'Delegating every analytical decision directly to software',
      'Banning automated drafting tools in academic settings',
      'Using it interactively to challenge and refine human hypotheses',
      'Relying passively on automated outputs without verification'
    ],
    [
      'प्रत्येक विश्लेषणात्मक निर्णय सीधे सॉफ्टवेयर को सौंपना',
      'शैक्षणिक संस्थानों में स्वचालित उपकरणों पर पूर्ण प्रतिबंध',
      'मानव परिकल्पनाओं की जाँच व सुधार के लिए संवादात्मक सहयोगी के रूप में उपयोग करना',
      'बिना सत्यापन स्वचालित परिणामों पर निष्क्रिय निर्भरता'
    ],
    2,
    'The author recommends treating automation as a "sparring partner that tests human hypotheses" rather than replacing human judgement.',
    'लेखक स्वचालन को मानव निर्णय का विकल्प बनाने के बजाय परिकल्पनाओं को परखने वाले सहयोगी (sparring partner) के रूप में उपयोग करने की सलाह देता है।',
    '"Sparring partner that tests human hypotheses" = challenge & refine ideas interactively.'
  ],
];

export const SSC_PYQ_PRACTICE2025_REASONING: PyqQuestionSeed[] = hydratePyqTuples('reasoning', PRACTICE2025_REASONING_TUPLES);
export const SSC_PYQ_PRACTICE2025_GA: PyqQuestionSeed[] = hydratePyqTuples('ga', PRACTICE2025_GA_TUPLES);
export const SSC_PYQ_PRACTICE2025_QUANT: PyqQuestionSeed[] = hydratePyqTuples('quant', PRACTICE2025_QUANT_TUPLES);
export const SSC_PYQ_PRACTICE2025_ENGLISH: PyqQuestionSeed[] = hydratePyqTuples('english', PRACTICE2025_ENGLISH_TUPLES);
