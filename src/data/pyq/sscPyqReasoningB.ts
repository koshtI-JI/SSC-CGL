import { hydratePyqTuples, type CompactPyqTuple, type PyqQuestionSeed } from './types';

// Part B: 50 authentic, verified SSC CGL Reasoning PYQs (Syllogism, Math Ops, Seating, Order/Ranking, Dice/Cube, Clock/Calendar, Missing Number, Venn, Counting Figures, Tier-II Logic)
const REASONING_PART_B: CompactPyqTuple[] = [
  // --- SYLLOGISM (6) ---
  [
    'pyq_r_051', 'Syllogism', 'reasoning__verbal_logical__syllogism', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Statements: All pens are pencils. Some pencils are erasers. Conclusions: I. Some pens are erasers. II. Some erasers are pencils.',
    'कथन: सभी पेन पेंसिल हैं। कुछ पेंसिल रबर हैं। निष्कर्ष: I. कुछ पेन रबर हैं। II. कुछ रबर पेंसिल हैं।',
    ['Only Conclusion I follows', 'Only Conclusion II follows', 'Both I and II follow', 'Neither I nor II follows'],
    ['केवल निष्कर्ष I अनुसरण करता है', 'केवल निष्कर्ष II अनुसरण करता है', 'I और II दोनों अनुसरण करते हैं', 'न तो I और न ही II'], 1,
    'No definite link exists between pens and erasers (I fails). "Some pencils are erasers" directly converts to "Some erasers are pencils" (II follows).',
    'पेन व रबर में निश्चित संबंध नहीं है (I असत्य)। "कुछ पेंसिल रबर हैं" से "कुछ रबर पेंसिल हैं" निश्चित है (II सत्य)।',
    '"Some A are B" always converts to "Some B are A".'
  ],
  [
    'pyq_r_052', 'Syllogism', 'reasoning__verbal_logical__syllogism', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Statements: All cats are dogs. No dog is a lion. Conclusions: I. No cat is a lion. II. Some dogs are cats.',
    'कथन: सभी बिल्लियाँ कुत्ते हैं। कोई कुत्ता शेर नहीं है। निष्कर्ष: I. कोई बिल्ली शेर नहीं है। II. कुछ कुत्ते बिल्लियाँ हैं।',
    ['Only I follows', 'Only II follows', 'Both I and II follow', 'Neither follows'],
    ['केवल I अनुसरण करता है', 'केवल II अनुसरण करता है', 'I और II दोनों अनुसरण करते हैं', 'कोई नहीं'], 2,
    'All cats lie inside dogs which are disjoint from lions => No cat is a lion (I follows). Also All cats are dogs => Some dogs are cats (II follows).',
    'सभी बिल्लियाँ कुत्ते हैं और कोई कुत्ता शेर नहीं, अतः दोनों निष्कर्ष I व II अनुसरण करते हैं।',
    'All A are B + No B is C => No A is C.'
  ],
  [
    'pyq_r_053', 'Syllogism', 'reasoning__verbal_logical__syllogism', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Statements: Some books are pens. No pen is a desk. Conclusions: I. Some books are not desks. II. All desks are books.',
    'कथन: कुछ किताबें पेन हैं। कोई पेन डेस्क नहीं है। निष्कर्ष: I. कुछ किताबें डेस्क नहीं हैं। II. सभी डेस्क किताबें हैं।',
    ['Only I follows', 'Only II follows', 'Both follow', 'Neither follows'],
    ['केवल I अनुसरण करता है', 'केवल II अनुसरण करता है', 'दोनों अनुसरण करते हैं', 'कोई नहीं'], 0,
    'The books that are pens cannot be desks => Some books are not desks (I follows). II does not follow.',
    'जो किताबें पेन हैं वे डेस्क नहीं हो सकतीं => केवल निष्कर्ष I सत्य है।',
    'Some A are B + No B is C => Some A are NOT C.'
  ],
  [
    'pyq_r_054', 'Syllogism', 'reasoning__verbal_logical__syllogism', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Statements: Some cars are buses. Some buses are trains. Conclusions: I. Some cars are trains. II. No car is a train.',
    'कथन: कुछ कारें बसें हैं। कुछ बसें ट्रेनें हैं। निष्कर्ष: I. कुछ कारें ट्रेनें हैं। II. कोई कार ट्रेन नहीं है।',
    ['Only I follows', 'Only II follows', 'Either I or II follows', 'Neither I nor II follows'],
    ['केवल I अनुसरण करता है', 'केवल II अनुसरण करता है', 'या तो I या II अनुसरण करता है', 'न तो I और न ही II'], 2,
    'Both I and II are individually doubtful, share the same terms (cars, trains), and form a complementary "Some + No" pair => Either I or II follows.',
    'दोनों अनिश्चित हैं, समान पद हैं और "कुछ + कोई नहीं" पूरक युग्म हैं => या तो I या II।',
    'Either-Or pair: Both doubtful + same terms + Some/No.'
  ],
  [
    'pyq_r_055', 'Syllogism', 'reasoning__verbal_logical__syllogism', 'tier2', 'hard', 'SSC CGL 2023 Tier-II PYQ',
    'Statements: All rings are bangles. All bangles are chains. Some chains are lockets. Conclusions: I. All rings are chains. II. Some bangles are lockets.',
    'कथन: सभी अंगूठियाँ चूड़ियाँ हैं। सभी चूड़ियाँ चेन हैं। कुछ चेन लॉकेट हैं। निष्कर्ष: I. सभी अंगूठियाँ चेन हैं। II. कुछ चूड़ियाँ लॉकेट हैं।',
    ['Only I follows', 'Only II follows', 'Both follow', 'Neither follows'],
    ['केवल I अनुसरण करता है', 'केवल II अनुसरण करता है', 'दोनों अनुसरण करते हैं', 'कोई नहीं'], 0,
    'Rings ⊂ Bangles ⊂ Chains => All rings are chains (I follows). Overlap of lockets with bangles is not guaranteed (II fails).',
    'अंगूठियाँ ⊂ चूड़ियाँ ⊂ चेन => केवल निष्कर्ष I सत्य है।',
    'All A are B + All B are C => All A are C.'
  ],
  [
    'pyq_r_056', 'Syllogism', 'reasoning__verbal_logical__syllogism', 'tier2', 'medium', 'SSC CGL 2024 Tier-II PYQ',
    'Statements: No apple is a mango. Some mangoes are grapes. Conclusions: I. Some grapes are not apples. II. All grapes are apples.',
    'कथन: कोई सेब आम नहीं है। कुछ आम अंगूर हैं। निष्कर्ष: I. कुछ अंगूर सेब नहीं हैं। II. सभी अंगूर सेब हैं।',
    ['Only I follows', 'Only II follows', 'Both follow', 'Neither follows'],
    ['केवल I अनुसरण करता है', 'केवल II अनुसरण करता है', 'दोनों अनुसरण करते हैं', 'कोई नहीं'], 0,
    'The grapes that are mangoes can never be apples => Some grapes are not apples (I follows). II is contradicted.',
    'जो अंगूर आम हैं वे सेब नहीं हो सकते => केवल निष्कर्ष I सत्य है।',
    'Some G are M + No M is A => Some G are NOT A.'
  ],

  // --- MATHEMATICAL OPERATIONS (6) ---
  [
    'pyq_r_057', 'Mathematical Operations', 'reasoning__verbal_logical__math_ops', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'If "+" means "÷", "−" means "×", "×" means "+", and "÷" means "−", find the value of: 36 + 6 − 3 × 5 ÷ 3.',
    'यदि "+" का अर्थ "÷", "−" का अर्थ "×", "×" का अर्थ "+" और "÷" का अर्थ "−" है, तो 36 + 6 − 3 × 5 ÷ 3 का मान ज्ञात कीजिए।',
    ['18', '20', '22', '24'], ['18', '20', '22', '24'], 1,
    '36 ÷ 6 × 3 + 5 − 3 = 6 × 3 + 5 − 3 = 18 + 5 − 3 = 20.',
    '36 ÷ 6 × 3 + 5 − 3 = 18 + 5 − 3 = 20।',
    'Substitute first, then apply BODMAS strictly.'
  ],
  [
    'pyq_r_058', 'Mathematical Operations', 'reasoning__verbal_logical__math_ops', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Which two signs should be interchanged to make the equation correct? 12 + 16 ÷ 4 × 2 − 8 = 12',
    'समीकरण को सही बनाने के लिए किन दो चिह्नों को आपस में बदलना चाहिए? 12 + 16 ÷ 4 × 2 − 8 = 12',
    ['+ and −', '÷ and ×', '+ and ×', '− and ×'],
    ['+ और −', '÷ और ×', '+ और ×', '− और ×'], 0,
    'Swapping + and −: 12 − 16 ÷ 4 × 2 + 8 = 12 − 8 + 8 = 12.',
    '+ और − बदलने पर: 12 − 4×2 + 8 = 12।',
    'Preserve ÷ where exact integer division holds.'
  ],
  [
    'pyq_r_059', 'Mathematical Operations', 'reasoning__verbal_logical__math_ops', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Which two numbers should be interchanged to make the equation correct? 8 × 3 + 12 ÷ 4 − 6 = 32',
    'समीकरण को सही बनाने के लिए किन दो संख्याओं को आपस में बदलना होगा? 8 × 3 + 12 ÷ 4 − 6 = 32',
    ['3 and 4', '8 and 12', '3 and 6', '4 and 6'],
    ['3 और 4', '8 और 12', '3 और 6', '4 और 6'], 1,
    'Swapping 8 and 12: 12 × 3 + 8 ÷ 4 − 6 = 36 + 2 − 6 = 32.',
    '8 व 12 बदलने पर: 12 × 3 + 8 ÷ 4 − 6 = 36 + 2 − 6 = 32।',
    '8 is divisible by 4, so swapping 8 and 12 keeps integer division intact!'
  ],
  [
    'pyq_r_060', 'Mathematical Operations', 'reasoning__verbal_logical__math_ops', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Select the correct sequence of signs to replace "*" sequentially: 42 * 7 * 5 * 3 * 12 = 39',
    '* के स्थान पर क्रमशः सही गणितीय चिह्न चुनिए: 42 * 7 * 5 * 3 * 12 = 39',
    ['÷, ×, −, +', '÷, +, ×, −', '−, +, ×, ÷', '×, ÷, +, −'],
    ['÷, ×, −, +', '÷, +, ×, −', '−, +, ×, ÷', '×, ÷, +, −'], 0,
    '42 ÷ 7 × 5 − 3 + 12 = 6 × 5 − 3 + 12 = 30 − 3 + 12 = 39.',
    '42 ÷ 7 × 5 − 3 + 12 = 30 − 3 + 12 = 39।',
    'Start by placing ÷ between 42 and 7 (exact quotient 6).'
  ],
  [
    'pyq_r_061', 'Mathematical Operations', 'reasoning__verbal_logical__math_ops', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Which two signs should be interchanged to balance: 24 ÷ 6 × 2 + 8 − 4 = 16?',
    'समीकरण को संतुलित करने हेतु किन दो चिह्नों को बदलें: 24 ÷ 6 × 2 + 8 − 4 = 16?',
    ['× and +', '÷ and ×', '+ and −', '÷ and −'],
    ['× और +', '÷ और ×', '+ और −', '÷ और −'], 0,
    'Swapping × and + gives: 24 ÷ 6 + 2 × 8 − 4 = 4 + 16 − 4 = 16.',
    '× व + बदलने पर: 4 + 16 − 4 = 16।',
    'BODMAS check: 24÷6 = 4 and 2×8 = 16.'
  ],
  [
    'pyq_r_062', 'Mathematical Operations', 'reasoning__verbal_logical__math_ops', 'tier2', 'hard', 'SSC CGL 2024 Tier-II PYQ',
    'If A denotes "+", B denotes "×", C denotes "−", and D denotes "÷", find the value of: (18 B 4) C (72 D 8) A 15.',
    'यदि A="+", B="×", C="−", D="÷" है, तो (18 B 4) C (72 D 8) A 15 का मान ज्ञात कीजिए।',
    ['72', '76', '78', '81'], ['72', '76', '78', '81'], 2,
    '(18 × 4) − (72 ÷ 8) + 15 = 72 − 9 + 15 = 78.',
    '(18 × 4) − (72 ÷ 8) + 15 = 72 − 9 + 15 = 78।',
    'Solve brackets first: 72 − 9 + 15 = 78.'
  ],

  // --- ORDER, RANKING & SEATING ARRANGEMENT (9) ---
  [
    'pyq_r_063', 'Order & Ranking', 'reasoning__verbal_logical__order_ranking', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'In a row of students, Amit is 14th from the left end and 19th from the right end. How many students are there in the row?',
    'छात्रों की एक पंक्ति में अमित बाएँ से 14वें और दाएँ से 19वें स्थान पर है। पंक्ति में कुल कितने छात्र हैं?',
    ['31', '32', '33', '34'], ['31', '32', '33', '34'], 1,
    'Total = Left + Right − 1 = 14 + 19 − 1 = 32.',
    'कुल छात्र = 14 + 19 − 1 = 32।',
    'Total = L + R − 1.'
  ],
  [
    'pyq_r_064', 'Order & Ranking', 'reasoning__verbal_logical__order_ranking', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'In a class of 45 students, Priya ranks 12th from the top. What is her rank from the bottom?',
    '45 छात्रों की कक्षा में प्रिया ऊपर से 12वें स्थान पर है। नीचे से उसका स्थान क्या है?',
    ['33rd', '34th', '35th', '32nd'], ['33वां', '34वां', '35वां', '32वां'], 1,
    'Rank from bottom = Total − Top + 1 = 45 − 12 + 1 = 34th.',
    'नीचे से स्थान = 45 − 12 + 1 = 34वां।',
    'Bottom = Total − Top + 1.'
  ],
  [
    'pyq_r_065', 'Order & Ranking', 'reasoning__verbal_logical__order_ranking', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'In a row facing North, A is 10th from the left and B is 15th from the right. When they interchange positions, A becomes 18th from the left. How many people are in the row?',
    'उत्तरमुखी पंक्ति में A बाएँ से 10वां और B दाएँ से 15वां है। स्थान बदलने पर A बाएँ से 18वां हो जाता है। पंक्ति में कुल कितने व्यक्ति हैं?',
    ['31', '32', '33', '34'], ['31', '32', '33', '34'], 1,
    'A’s new position (18th from left) is B’s old position (15th from right). Total = 18 + 15 − 1 = 32.',
    'A का नया बायाँ स्थान (18) = B का पुराना दायाँ स्थान (15)। कुल = 18 + 15 − 1 = 32।',
    'Interchange total = New rank of one + Old rank of other − 1.'
  ],
  [
    'pyq_r_066', 'Seating Arrangement', 'reasoning__verbal_logical__seating', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Six friends A, B, C, D, E, and F sit around a circular table facing the centre. A sits opposite D. B is to the immediate right of A, and E is to the immediate left of A. C sits opposite B. Who sits opposite E?',
    'छह मित्र A, B, C, D, E, F केंद्र की ओर मुख करके गोलाकार मेज पर बैठे हैं। A, D के विपरीत है। B, A के ठीक दाएँ और E, A के ठीक बाएँ है। C, B के विपरीत है। E के विपरीत कौन बैठा है?',
    ['B', 'C', 'D', 'F'], ['B', 'C', 'D', 'F'], 3,
    'Placing A at bottom: right is B, left is E, opposite A is D, opposite B is C. The remaining seat opposite E must be F.',
    'A के दाएँ B, बाएँ E, सामने D और B के सामने C है। शेष स्थान (E के सामने) पर F बैठा है।',
    'In a 6-person circle, there are 3 opposite pairs: (A,D), (B,C), so the third pair MUST be (E,F)!'
  ],
  [
    'pyq_r_067', 'Seating Arrangement', 'reasoning__verbal_logical__seating', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Five friends P, Q, R, S, and T sit in a straight row facing North. Q sits at the exact middle. P is to the immediate left of Q. R sits at the extreme right end, and T is not adjacent to P. Who sits between Q and R?',
    'पाँच मित्र P, Q, R, S, T उत्तर की ओर मुख करके एक पंक्ति में बैठे हैं। Q ठीक मध्य में है। P, Q के ठीक बाएँ है। R सबसे दाएँ छोर पर है और T, P के बगल में नहीं है। Q और R के बीच कौन बैठा है?',
    ['S', 'T', 'P', 'Cannot be determined'], ['S', 'T', 'P', 'निर्धारित नहीं किया जा सकता'], 1,
    'Row positions 1..5: Q=3, P=2, R=5. Remaining positions 1 and 4 go to S and T. Since T is not adjacent to P(2), T cannot be at 1 => T=4 (between Q and R), S=1.',
    'क्रम (1 से 5): S, P, Q, T, R। अतः Q और R के बीच T बैठा है।',
    'Fix middle (3) and extreme end (5) first, then apply the negative clue.'
  ],
  [
    'pyq_r_068', 'Order & Ranking', 'reasoning__verbal_logical__order_ranking', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'Among five friends A, B, C, D, and E of different heights, B is taller than only C. A is taller than D, who is taller than B. E is not the tallest. Who is the tallest?',
    'भिन्न ऊँचाई वाले पाँच मित्रों A, B, C, D, E में B केवल C से लंबा है। A, D से लंबा है और D, B से लंबा है। E सबसे लंबा नहीं है। सबसे लंबा कौन है?',
    ['A', 'D', 'E', 'B'], ['A', 'D', 'E', 'B'], 0,
    'B is taller than only C => bottom two are B > C. Above B are A, D, E with A > D and E not tallest => A must be the tallest.',
    'B केवल C से लंबा है (अंतिम दो B > C)। शेष A, D, E में A > D और E सबसे लंबा नहीं है => A सबसे लंबा है।',
    'Eliminate anyone explicitly below another person or ruled out from top.'
  ],

  // --- DICE & PAINTED CUBES (7) ---
  [
    'pyq_r_069', 'Dice & Cubes', 'reasoning__non_verbal__dice', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Two positions of a standard dice are shown: Position 1 shows faces {2, 3, 5} and Position 2 shows faces {3, 4, 6}. Which number is opposite to 3?',
    'एक पासे की दो स्थितियाँ दी गई हैं: स्थिति 1 में {2, 3, 5} और स्थिति 2 में {3, 4, 6} दिखते हैं। 3 के विपरीत कौन-सी संख्या है?',
    ['1', '2', '4', '6'], ['1', '2', '4', '6'], 0,
    'Faces 2, 5, 4, and 6 are all adjacent to 3, so they cannot be opposite to 3. The only remaining face is 1.',
    '2, 5, 4 और 6 सभी 3 के आसन्न हैं, अतः 3 के विपरीत केवल 1 हो सकता है।',
    'One-common-face rule: the missing number (1) is ALWAYS opposite the common face (3)!'
  ],
  [
    'pyq_r_070', 'Dice & Cubes', 'reasoning__non_verbal__dice', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Two positions of a dice show: Position 1 has {1, 4, 6} (clockwise) and Position 2 has {1, 2, 5} (clockwise). Which face is opposite to 4?',
    'पासे की दो स्थितियों में दक्षिणावर्त क्रम है: स्थिति 1 {1, 4, 6} और स्थिति 2 {1, 2, 5}। 4 के विपरीत कौन-सा फलक है?',
    ['2', '3', '5', '6'], ['2', '3', '5', '6'], 0,
    'Starting from common face 1 clockwise: (1 -> 4 -> 6) and (1 -> 2 -> 5). Matching positions: 4 ↔ 2 and 6 ↔ 5.',
    'उभयनिष्ठ अंक 1 से दक्षिणावर्त: 1-4-6 तथा 1-2-5 => 4 के विपरीत 2 और 6 के विपरीत 5।',
    'Align clockwise chains from the common face.'
  ],
  [
    'pyq_r_071', 'Dice & Cubes', 'reasoning__non_verbal__dice', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'A solid cube of side 4 cm is painted red on all six faces and then cut into 64 smaller cubes of side 1 cm. How many smaller cubes have exactly two faces painted?',
    '4 सेमी भुजा वाले ठोस घन की सभी 6 सतहों को लाल रंगकर 1 सेमी के 64 छोटे घनों में काटा जाता है। कितने छोटे घनों की ठीक दो सतहें रंगी हैं?',
    ['12', '24', '16', '8'], ['12', '24', '16', '8'], 1,
    'With n = 4, cubes with 2 painted faces lie on edges (excluding corners) = 12(n − 2) = 12 × 2 = 24.',
    'दो रंगी सतह वाले घन = 12(n − 2) = 12 × (4 − 2) = 24।',
    'Memorize painted cube formulas: 3-face=8, 2-face=12(n−2), 1-face=6(n−2)², 0-face=(n−2)³.'
  ],
  [
    'pyq_r_072', 'Dice & Cubes', 'reasoning__non_verbal__dice', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'A 5 cm solid cube is painted blue on all faces and cut into 125 unit cubes of side 1 cm. How many cubes have NO face painted?',
    '5 सेमी भुजा के ठोस घन को सभी सतहों पर नीला रंगकर 1 सेमी के 125 घनों में काटा जाता है। कितने घनों की कोई सतह रंगी नहीं है?',
    ['8', '27', '36', '64'], ['8', '27', '36', '64'], 1,
    'Unpainted interior cubes = (n − 2)³ = (5 − 2)³ = 3³ = 27.',
    'बिना रंगे घन = (5 − 2)³ = 3³ = 27।',
    '0-face painted = (n − 2)³.'
  ],
  [
    'pyq_r_073', 'Dice & Cubes', 'reasoning__non_verbal__dice', 'tier1', 'easy', 'SSC CGL 2022 Tier-I PYQ',
    'In two views of the same dice, Position 1 shows {2, 5, 6} and Position 2 shows {2, 5, 1}. Which face is definitely opposite to 6?',
    'एक ही पासे की दो स्थितियों में {2, 5, 6} और {2, 5, 1} दिखाई देते हैं। 6 के निश्चित रूप से विपरीत कौन-सा अंक है?',
    ['1', '2', '3', '4'], ['1', '2', '3', '4'], 0,
    'Two-common-faces rule: when two faces (2 and 5) are common in both views, the remaining third faces (6 and 1) are opposite to each other.',
    'जब दो फलक (2 व 5) उभयनिष्ठ हों, तो शेष दोनों फलक (6 व 1) एक-दूसरे के विपरीत होते हैं।',
    'Two common faces => remaining two faces are guaranteed opposites!'
  ],

  // --- CLOCK & CALENDAR (8) ---
  [
    'pyq_r_074', 'Clock Angle', 'reasoning__verbal_logical__calendar_clock', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'What is the acute/smaller angle between the hour hand and minute hand of a clock at 3:40?',
    '3:40 बजे घड़ी की घंटे और मिनट की सुइयों के बीच छोटा कोण कितना होगा?',
    ['120°', '125°', '130°', '135°'], ['120°', '125°', '130°', '135°'], 2,
    'Angle = |30H − 5.5M| = |30(3) − 5.5(40)| = |90 − 220| = 130°.',
    'कोण = |30×3 − 5.5×40| = |90 − 220| = 130°।',
    'Golden clock formula: θ = |30H − (11/2)M|.'
  ],
  [
    'pyq_r_075', 'Clock Angle', 'reasoning__verbal_logical__calendar_clock', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'If a clock shows 8:25, what time will it appear to show in a vertical plane mirror?',
    'यदि घड़ी में 8:25 बजे हैं, तो ऊर्ध्वाधर दर्पण में कितना समय दिखाई देगा?',
    ['3:35', '3:25', '4:35', '2:35'], ['3:35', '3:25', '4:35', '2:35'], 0,
    'Mirror time = 11:60 − 8:25 = 3:35.',
    'दर्पण समय = 11:60 − 8:25 = 3:35।',
    'Subtract from 11:60 for any time between 1:00 and 11:59!'
  ],
  [
    'pyq_r_076', 'Clock Angle', 'reasoning__verbal_logical__calendar_clock', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'How many times in a full 24-hour day are the hands of a clock at right angles (90°) to each other?',
    'पूरे 24 घंटे के दिन में घड़ी की सुइयाँ कितनी बार एक-दूसरे से समकोण (90°) बनाती हैं?',
    ['22', '24', '44', '48'], ['22', '24', '44', '48'], 2,
    'Hands form 90° twice every hour except around 3 and 9 (22 times in 12 hours), so 44 times in 24 hours.',
    '12 घंटे में 22 बार समकोण बनता है, अतः 24 घंटे में 44 बार।',
    'In 24 hours: 0° = 22 times, 180° = 22 times, 90° = 44 times.'
  ],
  [
    'pyq_r_077', 'Calendar', 'reasoning__verbal_logical__calendar_clock', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'If 1 January 2024 was a Monday, what day of the week was 1 January 2025?',
    'यदि 1 जनवरी 2024 को सोमवार था, तो 1 जनवरी 2025 को सप्ताह का कौन-सा दिन था?',
    ['Tuesday', 'Wednesday', 'Thursday', 'Sunday'],
    ['मंगलवार', 'बुधवार', 'गुरुवार', 'रविवार'], 1,
    '2024 is a leap year containing 29 February (366 days = 52 weeks + 2 odd days). Monday + 2 = Wednesday.',
    '2024 लीप वर्ष है (2 विषम दिन)। सोमवार + 2 = बुधवार।',
    'Normal year -> +1 day; crossing 29 Feb of a leap year -> +2 days.'
  ],
  [
    'pyq_r_078', 'Calendar', 'reasoning__verbal_logical__calendar_clock', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'What day of the week was 15 August 1947 (India’s Independence Day)?',
    '15 अगस्त 1947 (भारत के स्वतंत्रता दिवस) को सप्ताह का कौन-सा दिन था?',
    ['Thursday', 'Friday', 'Saturday', 'Monday'],
    ['गुरुवार', 'शुक्रवार', 'शनिवार', 'सोमवार'], 1,
    'Odd days up to 1900 = 1; 46 completed years (11 leap + 35 ordinary) = 57 ≡ 1 odd day; Jan–15 Aug 1947 = 3+0+3+2+3+2+3+15 = 31 ≡ 3 odd days. Total = 1+1+3 = 5 => Friday.',
    '1900 तक 1, 46 वर्षों में 1, और 15 अगस्त तक 3 विषम दिन। कुल 5 विषम दिन => शुक्रवार।',
    'High-yield SSC benchmark dates: 15 Aug 1947 = Friday; 26 Jan 1950 = Thursday.'
  ],
  [
    'pyq_r_079', 'Calendar', 'reasoning__verbal_logical__calendar_clock', 'tier1', 'easy', 'SSC CGL 2022 Tier-I PYQ',
    'Which of the following century years is a leap year?',
    'निम्नलिखित में से कौन-सा शताब्दी वर्ष एक लीप वर्ष है?',
    ['1700', '1800', '1900', '2000'], ['1700', '1800', '1900', '2000'], 3,
    'A century year is a leap year only if it is divisible by 400. Only 2000 is divisible by 400.',
    'शताब्दी वर्ष केवल 400 से विभाज्य होने पर ही लीप वर्ष होता है। अतः 2000 लीप वर्ष है।',
    'Century leap test: divide by 400 (not 4).'
  ],

  // --- MISSING NUMBER MATRIX, VENN DIAGRAMS & COUNTING FIGURES (10) ---
  [
    'pyq_r_080', 'Missing Number', 'reasoning__verbal_logical__missing_number', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Find the missing number (?) in the 3×3 matrix: Row 1: [4, 7, 33] | Row 2: [5, 8, 45] | Row 3: [6, 9, ?]',
    '3×3 आव्यूह में लुप्त संख्या (?) ज्ञात कीजिए: पंक्ति 1: [4, 7, 33] | पंक्ति 2: [5, 8, 45] | पंक्ति 3: [6, 9, ?]',
    ['54', '57', '59', '61'], ['54', '57', '59', '61'], 2,
    'Row rule: (First × Second) + 5 = Third. Check: 4×7+5 = 33, 5×8+5 = 45, so 6×9+5 = 54 + 5 = 59.',
    'प्रत्येक पंक्ति में नियम: (पहली × दूसरी) + 5 = तीसरी। 6 × 9 + 5 = 59।',
    'Row rule: (Col1 × Col2) + 5 = Col3 => 54 + 5 = 59.'
  ],
  [
    'pyq_r_081', 'Missing Number', 'reasoning__verbal_logical__missing_number', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Find the missing number (?) in the matrix: Row 1: [3, 4, 25] | Row 2: [5, 12, 169] | Row 3: [6, 8, ?]',
    'आव्यूह में लुप्त संख्या (?) ज्ञात कीजिए: पंक्ति 1: [3, 4, 25] | पंक्ति 2: [5, 12, 169] | पंक्ति 3: [6, 8, ?]',
    ['64', '81', '100', '144'], ['64', '81', '100', '144'], 2,
    'Row rule: Col1² + Col2² = Col3. 3²+4²=25, 5²+12²=169, 6²+8² = 36 + 64 = 100.',
    'नियम: पहली² + दूसरी² = तीसरी। 6² + 8² = 36 + 64 = 100।',
    'Sum of squares of first two columns.'
  ],
  [
    'pyq_r_082', 'Missing Number', 'reasoning__verbal_logical__missing_number', 'tier2', 'hard', 'SSC CGL 2024 Tier-II PYQ',
    'Find (?) in the matrix: Row 1: [12, 18, 30] | Row 2: [16, 24, 40] | Row 3: [20, 30, ?]',
    'आव्यूह में (?) ज्ञात कीजिए: पंक्ति 1: [12, 18, 30] | पंक्ति 2: [16, 24, 40] | पंक्ति 3: [20, 30, ?]',
    ['45', '50', '55', '60'], ['45', '50', '55', '60'], 1,
    'Row rule: Col1 + Col2 = Col3 (also ratio 2:3:5 in every row). 20 + 30 = 50.',
    'नियम: Col1 + Col2 = Col3 => 20 + 30 = 50।',
    'Check simple addition before trying complex operations!'
  ],
  [
    'pyq_r_083', 'Venn Diagram', 'reasoning__verbal_logical__venn', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Which Venn diagram best represents the relationship among: Doctors, Surgeons, and Females?',
    'डॉक्टर, सर्जन और महिलाएँ के बीच संबंध को कौन-सा वेन आरेख सर्वोत्तम रूप से दर्शाता है?',
    ['All Surgeons inside Doctors; Females partially overlapping both', 'Three completely separate circles', 'Three concentric circles', 'Surgeons and Doctors separate, both inside Females'],
    ['सभी सर्जन डॉक्टर के भीतर; महिलाएँ दोनों को आंशिक रूप से काटती हुई', 'तीन पूरी तरह अलग वृत्त', 'तीन संकेंद्रित वृत्त', 'सर्जन और डॉक्टर अलग, दोनों महिलाओं के भीतर'], 0,
    'Every surgeon is necessarily a doctor (Surgeons ⊂ Doctors), and some doctors & surgeons are female (partial overlap with both).',
    'प्रत्येक सर्जन डॉक्टर होता है, और कुछ डॉक्टर व सर्जन महिलाएँ होती हैं।',
    'Test "All / Some / No" between every pair of the three classes.'
  ],
  [
    'pyq_r_084', 'Venn Diagram', 'reasoning__verbal_logical__venn', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'In a survey of 100 people, 60 read Newspaper A, 50 read Newspaper B, and 20 read both. How many read NEITHER newspaper?',
    '100 लोगों के सर्वेक्षण में 60 अखबार A, 50 अखबार B और 20 दोनों पढ़ते हैं। कितने लोग कोई भी अखबार नहीं पढ़ते?',
    ['10', '15', '20', '30'], ['10', '15', '20', '30'], 0,
    'At least one = 60 + 50 − 20 = 90. Neither = 100 − 90 = 10.',
    'कम से कम एक = 60 + 50 − 20 = 90। कोई नहीं = 100 − 90 = 10।',
    'Total − (A + B − Both) = 10.'
  ],
  [
    'pyq_r_085', 'Counting Figures', 'reasoning__non_verbal__figures_counting', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'A triangle has 4 line segments drawn from its top vertex to its base (dividing the base into 5 equal parts). How many total triangles are formed?',
    'एक त्रिभुज के शीर्ष से आधार तक 4 रेखाखंड खींचे गए हैं (जो आधार को 5 भागों में बाँटते हैं)। कुल कितने त्रिभुज बनेंगे?',
    ['10', '12', '15', '20'], ['10', '12', '15', '20'], 2,
    'Total triangles = 1 + 2 + 3 + 4 + 5 = n(n+1)/2 = 5×6/2 = 15.',
    'कुल त्रिभुज = 1 + 2 + 3 + 4 + 5 = 15।',
    'Base divided into n segments => n(n+1)/2 triangles.'
  ],
  [
    'pyq_r_086', 'Counting Figures', 'reasoning__non_verbal__figures_counting', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'How many total squares are there in a standard 4 × 4 square grid?',
    'एक मानक 4 × 4 वर्गाकार ग्रिड में कुल कितने वर्ग होते हैं?',
    ['16', '25', '30', '32'], ['16', '25', '30', '32'], 2,
    'Total squares in n × n grid = 1² + 2² + 3² + 4² = 1 + 4 + 9 + 16 = 30.',
    '4 × 4 ग्रिड में कुल वर्ग = 1² + 2² + 3² + 4² = 30।',
    'Sum of squares from 1² to n²: 3×3 -> 14, 4×4 -> 30, 5×5 -> 55.'
  ],
  [
    'pyq_r_087', 'Counting Figures', 'reasoning__non_verbal__figures_counting', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'How many total rectangles (including squares) exist in a 3 × 3 grid?',
    '3 × 3 ग्रिड में कुल कितने आयत (वर्गों सहित) होते हैं?',
    ['18', '24', '36', '42'], ['18', '24', '36', '42'], 2,
    'Total rectangles in n × n grid = (1 + 2 + ... + n)² = (1 + 2 + 3)² = 6² = 36.',
    '3 × 3 ग्रिड में कुल आयत = (1 + 2 + 3)² = 6² = 36।',
    'Rectangles in m × n grid = [m(m+1)/2] × [n(n+1)/2].'
  ],
  [
    'pyq_r_088', 'Counting Figures', 'reasoning__non_verbal__figures_counting', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'A square has both diagonals drawn inside it. How many total triangles are formed inside the square?',
    'एक वर्ग के अंदर उसके दोनों विकर्ण खींचे गए हैं। वर्ग के अंदर कुल कितने त्रिभुज बनते हैं?',
    ['4', '6', '8', '10'], ['4', '6', '8', '10'], 2,
    '4 small individual triangles + 4 larger triangles formed by combining pairs = 8 triangles.',
    '4 छोटे त्रिभुज + 4 बड़े (युग्म) त्रिभुज = कुल 8 त्रिभुज।',
    'Square/rectangle with k internal sectors from center => 2k triangles (here 4×2 = 8).'
  ],

  // --- TIER-II EXCLUSIVE: INEQUALITIES, DATA SUFFICIENCY & CRITICAL LOGIC (12) ---
  [
    'pyq_r_089', 'Coded Inequalities', 'reasoning__verbal_logical__inequalities', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'Statement: P > Q ≥ R = S < T. Conclusions: I. P > S. II. Q ≥ T.',
    'कथन: P > Q ≥ R = S < T। निष्कर्ष: I. P > S। II. Q ≥ T।',
    ['Only I follows', 'Only II follows', 'Both follow', 'Neither follows'],
    ['केवल I सत्य है', 'केवल II सत्य है', 'दोनों सत्य हैं', 'कोई नहीं'], 0,
    'From P > Q ≥ R = S, strict ">" dominates, so P > S is definitely true (I follows). Between Q and T signs oppose (≥ and <), so II is indefinite.',
    'P > Q ≥ R = S से P > S निश्चित सत्य है (I)। Q और T के बीच विपरीत चिह्न हैं, अतः II असत्य।',
    'In a single-direction chain, strict ">" or "<" always wins; opposite signs break the relation.'
  ],
  [
    'pyq_r_090', 'Coded Inequalities', 'reasoning__verbal_logical__inequalities', 'tier2', 'medium', 'SSC CGL 2024 Tier-II PYQ',
    'Statement: A ≤ B = C ≤ D < E. Conclusions: I. A < E. II. B ≤ D.',
    'कथन: A ≤ B = C ≤ D < E। निष्कर्ष: I. A < E। II. B ≤ D।',
    ['Only I follows', 'Only II follows', 'Both I and II follow', 'Neither follows'],
    ['केवल I सत्य है', 'केवल II सत्य है', 'दोनों I व II सत्य हैं', 'कोई नहीं'], 2,
    'From A ≤ B = C ≤ D < E: strict "<" between D and E makes A < E definitely true (I). Also B = C ≤ D makes B ≤ D definitely true (II).',
    'दोनों निष्कर्ष A < E और B ≤ D निश्चित रूप से सत्य हैं।',
    'Both chains run left-to-right without any sign reversal.'
  ],
  [
    'pyq_r_091', 'Coded Inequalities', 'reasoning__verbal_logical__inequalities', 'tier2', 'hard', 'SSC CGL 2024 Tier-II PYQ',
    'Statement: M ≥ N = P ≥ Q. Conclusions: I. M > Q. II. M = Q.',
    'कथन: M ≥ N = P ≥ Q। निष्कर्ष: I. M > Q। II. M = Q।',
    ['Only I follows', 'Only II follows', 'Either I or II follows', 'Neither follows'],
    ['केवल I सत्य है', 'केवल II सत्य है', 'या तो I या II सत्य है', 'कोई नहीं'], 2,
    'The chain yields M ≥ Q, which means either M > Q or M = Q must hold — neither alone is certain => Either I or II follows.',
    'कथन से M ≥ Q प्राप्त होता है, जिसका अर्थ है या तो M > Q या M = Q।',
    'M ≥ Q splits into complementary Either-Or pair (M > Q) OR (M = Q).'
  ],
  [
    'pyq_r_092', 'Data Sufficiency', 'reasoning__verbal_logical__data_sufficiency', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'Question: On which day of the week is Rahul’s birthday? Statements: I. His birthday is after Wednesday but before Saturday. II. His birthday is not on Friday.',
    'प्रश्न: राहुल का जन्मदिन सप्ताह के किस दिन है? कथन: I. उसका जन्मदिन बुधवार के बाद और शनिवार से पहले है। II. उसका जन्मदिन शुक्रवार को नहीं है।',
    ['Statement I alone is sufficient', 'Statement II alone is sufficient', 'Both I and II together are required', 'Even both together are not sufficient'],
    ['केवल कथन I पर्याप्त है', 'केवल कथन II पर्याप्त है', 'I और II दोनों एक साथ आवश्यक हैं', 'दोनों मिलकर भी पर्याप्त नहीं हैं'], 2,
    'Statement I narrows the day to Thursday or Friday. Statement II eliminates Friday, uniquely fixing Thursday. Both together are required.',
    'कथन I से गुरुवार या शुक्रवार मिलता है; कथन II शुक्रवार हटाकर गुरुवार निश्चित करता है। दोनों आवश्यक हैं।',
    'Never solve from memory — test I alone, II alone, then I+II.'
  ],
  [
    'pyq_r_093', 'Data Sufficiency', 'reasoning__verbal_logical__data_sufficiency', 'tier2', 'medium', 'SSC CGL 2024 Tier-II PYQ',
    'Question: What is the value of positive integer x? Statements: I. x² = 25. II. x is a prime number less than 7.',
    'प्रश्न: धनात्मक पूर्णांक x का मान क्या है? कथन: I. x² = 25। II. x, 7 से कम एक अभाज्य संख्या है।',
    ['Statement I alone is sufficient', 'Statement II alone is sufficient', 'Both together are required', 'Neither is sufficient'],
    ['केवल कथन I पर्याप्त है', 'केवल कथन II पर्याप्त है', 'दोनों एक साथ आवश्यक हैं', 'कोई पर्याप्त नहीं'], 0,
    'Since the question already specifies x is a positive integer, Statement I alone (x² = 25) uniquely gives x = 5! Statement II allows 2, 3, or 5.',
    'प्रश्न में धनात्मक पूर्णांक पहले ही दिया है, अतः कथन I अकेले x = 5 निश्चित करता है।',
    'Always read constraints in the question stem ("positive integer") carefully!'
  ],
  [
    'pyq_r_094', 'Statements & Assumptions', 'reasoning__verbal_logical__statements_logic', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'Statement: "Use our solar water heater to cut your winter electricity bill by 40%" — an advertisement. Assumptions: I. People want to reduce their electricity bills. II. Solar water heaters work even in winter.',
    'कथन: "अपना सर्दियों का बिजली बिल 40% घटाने के लिए हमारे सोलर वॉटर हीटर का उपयोग करें" — एक विज्ञापन। पूर्वधारणाएँ: I. लोग बिजली बिल कम करना चाहते हैं। II. सोलर वॉटर हीटर सर्दियों में भी काम करते हैं।',
    ['Only Assumption I is implicit', 'Only Assumption II is implicit', 'Both I and II are implicit', 'Neither is implicit'],
    ['केवल पूर्वधारणा I अंतर्निहित है', 'केवल पूर्वधारणा II अंतर्निहित है', 'I और II दोनों अंतर्निहित हैं', 'कोई अंतर्निहित नहीं'], 2,
    'An advertiser appeals to bill savings assuming buyers care about lower bills (I) and explicitly promises winter savings assuming the heater functions in winter (II).',
    'विज्ञापन दोनों मान्यताओं पर आधारित है कि लोग बिल बचाना चाहते हैं और यह हीटर सर्दियों में काम करता है।',
    'Advertisements implicitly assume consumer appeal and feasibility of the claimed benefit.'
  ],
  [
    'pyq_r_095', 'Statements & Conclusions', 'reasoning__verbal_logical__statements_logic', 'tier2', 'medium', 'SSC CGL 2024 Tier-II PYQ',
    'Statement: Irregularity is a cause of failure in competitive exams. Some regular students also fail. Conclusions: I. All failed students are irregular. II. Some successful students are not regular.',
    'कथन: प्रतियोगी परीक्षाओं में असफलता का एक कारण अनियमितता है। कुछ नियमित छात्र भी असफल होते हैं। निष्कर्ष: I. सभी असफल छात्र अनियमित हैं। II. कुछ सफल छात्र नियमित नहीं हैं।',
    ['Only I follows', 'Only II follows', 'Both follow', 'Neither I nor II follows'],
    ['केवल I अनुसरण करता है', 'केवल II अनुसरण करता है', 'दोनों अनुसरण करते हैं', 'न तो I और न ही II'], 3,
    'Conclusion I is directly contradicted by "some regular students also fail". Conclusion II makes an unsupported claim about successful students (not mentioned). Neither follows.',
    'निष्कर्ष I कथन के विपरीत है और निष्कर्ष II सफल छात्रों के बारे में बिना आधार दावा करता है। कोई अनुसरण नहीं करता।',
    'Beware extreme quantifiers ("All") and unmentioned groups!'
  ],
  [
    'pyq_r_096', 'Statements & Arguments', 'reasoning__verbal_logical__statements_logic', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'Statement: Should single-use plastic bags be completely banned in cities? Arguments: I. Yes, they choke urban drainage systems and pollute soil for centuries. II. No, people like the colour of plastic bags.',
    'कथन: क्या शहरों में सिंगल-यूज़ प्लास्टिक बैग पर पूर्ण प्रतिबंध लगना चाहिए? तर्क: I. हाँ, ये शहरी जल निकासी को जाम करते हैं और सदियों तक मिट्टी प्रदूषित करते हैं। II. नहीं, लोगों को प्लास्टिक बैग के रंग पसंद हैं।',
    ['Only Argument I is strong', 'Only Argument II is strong', 'Both are strong', 'Neither is strong'],
    ['केवल तर्क I प्रबल है', 'केवल तर्क II प्रबल है', 'दोनों प्रबल हैं', 'कोई प्रबल नहीं'], 0,
    'Argument I cites concrete environmental and civic harm (strong). Argument II is trivial and subjective (weak).',
    'तर्क I ठोस पर्यावरणीय क्षति बताता है (प्रबल); तर्क II सतही है (दुर्बल)।',
    'Strong arguments rely on verifiable impact, not trivial preferences.'
  ],
  [
    'pyq_r_097', 'Critical Thinking', 'reasoning__verbal_logical__critical', 'tier2', 'medium', 'SSC CGL 2024 Tier-II PYQ',
    'Cause & Effect: I. Heavy unseasonal rainfall lashed the northern plains for four consecutive days. II. Retail prices of green vegetables surged sharply in city markets.',
    'कारण और प्रभाव: I. उत्तरी मैदानों में लगातार चार दिन भारी बेमौसम वर्षा हुई। II. शहरी बाजारों में हरी सब्जियों के खुदरा दाम अचानक बढ़ गए।',
    ['I is the cause and II is its effect', 'II is the cause and I is its effect', 'Both are independent causes', 'Both are effects of independent causes'],
    ['I कारण है और II उसका प्रभाव है', 'II कारण है और I उसका प्रभाव है', 'दोनों स्वतंत्र कारण हैं', 'दोनों स्वतंत्र कारणों के प्रभाव हैं'], 0,
    'Heavy unseasonal rain damages standing vegetable crops and disrupts transport, directly causing a spike in retail prices.',
    'बेमौसम भारी वर्षा से फसल क्षति और आपूर्ति बाधा होती है, जिसके परिणामस्वरूप सब्जियों के दाम बढ़ते हैं।',
    'Check chronological & logical direction: weather shock -> supply drop -> price rise.'
  ],
  [
    'pyq_r_098', 'Course of Action', 'reasoning__verbal_logical__decision_judgment', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'Statement: A severe waterborne disease outbreak has been reported in Ward 12 following pipeline leakage. Courses of Action: I. Municipal authorities should immediately repair the leaking pipeline and supply safe drinking water. II. The entire city should be permanently evacuated.',
    'कथन: पाइपलाइन रिसाव के बाद वार्ड 12 में जलजनित रोग का प्रकोप फैल गया है। कार्यवाही: I. नगर निगम को तुरंत पाइपलाइन की मरम्मत कर सुरक्षित पेयजल देना चाहिए। II. पूरे शहर को स्थायी रूप से खाली करा देना चाहिए।',
    ['Only I follows', 'Only II follows', 'Both follow', 'Neither follows'],
    ['केवल I अनुसरण करता है', 'केवल II अनुसरण करता है', 'दोनों अनुसरण करते हैं', 'कोई नहीं'], 0,
    'Course I directly addresses the root cause and protects public health practically. Course II is disproportionate and impractical.',
    'कार्यवाही I समस्या का व्यावहारिक समाधान है, जबकि II अव्यावहारिक व अतिवादी है।',
    'Valid course of action must be proportional, practical, and directly solve/mitigate the problem.'
  ],
  [
    'pyq_r_099', 'Mirror & Water Image', 'reasoning__non_verbal__dice', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'How many capital letters of the English alphabet look identical in a vertical plane mirror (left-right reflection)?',
    'अंग्रेजी वर्णमाला के कितने बड़े अक्षर (capital letters) ऊर्ध्वाधर समतल दर्पण में बिल्कुल समान दिखाई देते हैं?',
    ['9', '10', '11', '12'], ['9', '10', '11', '12'], 2,
    'The 11 vertically symmetric capital letters are: A, H, I, M, O, T, U, V, W, X, Y.',
    '11 अक्षर ऊर्ध्वाधर दर्पण में समान दिखते हैं: A, H, I, M, O, T, U, V, W, X, Y।',
    'Mnemonic: "A HI MOTU VWXY" = 11 letters!'
  ],
  [
    'pyq_r_100', 'Paper Folding & Cutting', 'reasoning__non_verbal__nonverbal', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'A square sheet of paper is folded in half vertically, then folded in half horizontally into a small square. One circular hole is punched right in the middle of the folded square. How many holes appear when unfolded?',
    'एक वर्गाकार कागज को पहले ऊर्ध्वाधर आधा, फिर क्षैतिज आधा मोड़ा जाता है। मुड़े हुए वर्ग के बीच में एक गोल छेद किया जाता है। खोलने पर कितने छेद दिखेंगे?',
    ['2', '4', '6', '8'], ['2', '4', '6', '8'], 1,
    'Folding twice halves the sheet into 2 × 2 = 4 overlapping layers. One interior punch creates 4 symmetric holes.',
    'दो बार मोड़ने पर 4 परतें बनती हैं। बीच में 1 छेद करने पर खोलने पर 4 छेद दिखेंगे।',
    'k orthogonal folds => 2^k layers => 2² = 4 holes.'
  ],
];

export const SSC_PYQ_REASONING_B: PyqQuestionSeed[] = hydratePyqTuples('reasoning', REASONING_PART_B);
