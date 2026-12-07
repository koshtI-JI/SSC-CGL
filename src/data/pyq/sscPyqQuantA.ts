import { hydratePyqTuples, type CompactPyqTuple, type PyqQuestionSeed } from './types';

// Part A: 50 authentic, mathematically verified SSC CGL Arithmetic & Number System PYQs (2018-2025)
const QUANT_PART_A: CompactPyqTuple[] = [
  [
    'pyq_q_001', 'Number System', 'quant__arithmetic__number_system', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'If the 8-digit number 789x531y is divisible by 72, what is the value of (5x − 3y)?',
    'यदि 8-अंकीय संख्या 789x531y, 72 से विभाज्य है, तो (5x − 3y) का मान क्या होगा?',
    ['-1', '0', '1', '2'], ['-1', '0', '1', '2'], 0,
    'Divisible by 72 means divisible by 8 and 9. Last 3 digits 31y divisible by 8 => y = 2 (312/8=39). Digit sum 35+x divisible by 9 => x = 1. Thus 5(1) − 3(2) = −1.',
    '72 से विभाज्यता हेतु 8 व 9 से कटना आवश्यक है। 31y, 8 से कटता है => y = 2। अंक योग 35+x, 9 से कटता है => x = 1। अतः 5(1) − 3(2) = −1।',
    '72 = 8 × 9; fix y from last 3 digits first, then x from digital sum.'
  ],
  [
    'pyq_q_002', 'Number System', 'quant__arithmetic__number_system', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'If the 9-digit number 389x6378y is divisible by 72, find the value of √(6x + 7y).',
    'यदि 9-अंकीय संख्या 389x6378y, 72 से विभाज्य है, तो √(6x + 7y) का मान ज्ञात कीजिए।',
    ['6', '8', '√46', '√13'], ['6', '8', '√46', '√13'], 1,
    '78y divisible by 8 => y = 4 (784 = 8×98). Sum of digits = 48+x divisible by 9 => x = 6. Therefore √(36+28) = √64 = 8.',
    '78y, 8 से विभाज्य => y = 4। अंकों का योग 48+x, 9 से विभाज्य => x = 6। अतः √(36 + 28) = 8।',
    'Check last 3 digits for 8, then digit sum mod 9 for x.'
  ],
  [
    'pyq_q_003', 'Number System', 'quant__arithmetic__number_system', 'tier1', 'medium', 'SSC CGL 2022 Tier-I PYQ',
    'If the 7-digit number 56x34y4 is divisible by 72, what is the least possible value of (x + y)?',
    'यदि 7-अंकीय संख्या 56x34y4, 72 से विभाज्य है, तो (x + y) का न्यूनतम संभव मान क्या है?',
    ['5', '8', '12', '14'], ['5', '8', '12', '14'], 0,
    '4y4 divisible by 8 => y = 2 or 6. Digit sum = 22 + x + y divisible by 9 => least x + y = 5 (with y = 2, x = 3).',
    '4y4, 8 से कटता है => y = 2 या 6। अंक योग 22+x+y, 9 से कटता है => न्यूनतम x+y = 5 (y=2, x=3)।',
    'Digit sum = 22 + (x+y) ≡ 0 (mod 9) gives x+y = 5 directly once y=2 works.'
  ],
  [
    'pyq_q_004', 'Number System', 'quant__arithmetic__number_system', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'What is the unit digit of (251)^98 + (21)^29 − (106)^100 + (705)^35 − (16)^4 + 259?',
    '(251)^98 + (21)^29 − (106)^100 + (705)^35 − (16)^4 + 259 का इकाई अंक क्या है?',
    ['1', '4', '5', '6'], ['1', '4', '5', '6'], 1,
    'Digits ending in 1, 5, 6 retain the same unit digit for any positive power: 1 + 1 − 6 + 5 − 6 + 9 = 4.',
    '1, 5, 6 पर किसी भी धनात्मक घात का इकाई अंक वही रहता है: 1 + 1 − 6 + 5 − 6 + 9 = 4।',
    'Unit digits of 0, 1, 5, 6 never change with positive integer powers.'
  ],
  [
    'pyq_q_005', 'Number System', 'quant__arithmetic__number_system', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Find the remainder when (17^23 + 29^23) is divided by 23.',
    'जब (17^23 + 29^23) को 23 से विभाजित किया जाता है, तो शेषफल क्या होगा?',
    ['0', '1', '2', '6'], ['0', '1', '2', '6'], 0,
    'Since 23 is odd, (a^n + b^n) is always divisible by (a + b). Here 17 + 29 = 46 = 2 × 23, so remainder = 0.',
    'चूँकि घात 23 विषम है, (a^n + b^n) सदैव (a + b) से विभाज्य है। 17 + 29 = 46, जो 23 का गुणज है। शेषफल = 0।',
    'For odd n, a^n + b^n is always divisible by (a + b).'
  ],
  [
    'pyq_q_006', 'Number System', 'quant__arithmetic__number_system', 'tier1', 'easy', 'SSC CGL 2022 Tier-I PYQ',
    'When a positive integer N is divided by 114, the remainder is 21. What will be the remainder when N is divided by 19?',
    'जब एक धनात्मक पूर्णांक N को 114 से भाग दिया जाता है, तो शेषफल 21 बचता है। यदि N को 19 से भाग दिया जाए, तो शेषफल क्या होगा?',
    ['1', '2', '3', '5'], ['1', '2', '3', '5'], 1,
    'Since 114 = 19 × 6, divide the remainder 21 by 19 directly: 21 = 19×1 + 2. Remainder = 2.',
    'चूँकि 114 = 19×6, सीधे 21 को 19 से भाग दें: शेषफल = 2।',
    'Divide first remainder directly by the new divisor when old divisor is a multiple.'
  ],
  [
    'pyq_q_007', 'Number System', 'quant__arithmetic__number_system', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'How many total positive factors (divisors) does the number 360 have?',
    'संख्या 360 के कुल कितने धनात्मक गुणनखंड (भाजक) हैं?',
    ['18', '20', '24', '30'], ['18', '20', '24', '30'], 2,
    '360 = 2³ × 3² × 5¹. Total factors = (3+1)(2+1)(1+1) = 4 × 3 × 2 = 24.',
    '360 = 2³ × 3² × 5¹। कुल गुणनखंड = (3+1)(2+1)(1+1) = 24।',
    'Total factors of p^a · q^b · r^c = (a+1)(b+1)(c+1).'
  ],
  [
    'pyq_q_008', 'Number System', 'quant__arithmetic__number_system', 'tier2', 'hard', 'SSC CGL 2023 Tier-II PYQ',
    'How many trailing zeroes are there at the end of 100! (100 factorial)?',
    '100! (100 फैक्टोरियल) के अंत में कितने शून्य होते हैं?',
    ['20', '22', '24', '25'], ['20', '22', '24', '25'], 2,
    'Trailing zeroes = ⌊100/5⌋ + ⌊100/25⌋ = 20 + 4 = 24.',
    'शून्यों की संख्या = ⌊100/5⌋ + ⌊100/25⌋ = 20 + 4 = 24।',
    'Keep dividing by 5 and sum the integer quotients.'
  ],
  [
    'pyq_q_009', 'HCF & LCM', 'quant__arithmetic__hcf_lcm', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'The LCM of two numbers is 48 and their ratio is 2 : 3. What is the sum of the two numbers?',
    'दो संख्याओं का LCM 48 है और उनका अनुपात 2 : 3 है। दोनों संख्याओं का योग क्या है?',
    ['28', '32', '40', '64'], ['28', '32', '40', '64'], 2,
    'Let numbers be 2k and 3k. LCM = 6k = 48 => k = 8. Sum = 5k = 40.',
    'संख्याएँ 2k और 3k हैं। LCM = 6k = 48 => k = 8। योग = 5k = 40।',
    'For coprime ratio a:b, LCM = ab·HCF and Sum = (a+b)·HCF.'
  ],
  [
    'pyq_q_010', 'HCF & LCM', 'quant__arithmetic__hcf_lcm', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Find the least number which when divided by 12, 18, 24, and 30 leaves a remainder of 4 in each case, but is completely divisible by 7.',
    'वह न्यूनतम संख्या ज्ञात कीजिए जिसे 12, 18, 24 और 30 से भाग देने पर प्रत्येक स्थिति में शेषफल 4 बचे, परंतु 7 से पूर्णतः विभाज्य हो।',
    ['364', '366', '724', '184'], ['364', '366', '724', '184'], 0,
    'LCM(12,18,24,30) = 360. For k = 1, 360(1) + 4 = 364, and 364 ÷ 7 = 52 exactly.',
    'LCM = 360। 360(1) + 4 = 364, जो 7 से पूर्णतः विभाज्य है (364/7 = 52)।',
    'Test LCM + 4 = 364 for divisibility by 7 immediately.'
  ],
  [
    'pyq_q_011', 'Simplification', 'quant__arithmetic__simplification', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Evaluate: 1/(1×2) + 1/(2×3) + 1/(3×4) + ... + 1/(99×100).',
    'मान ज्ञात कीजिए: 1/(1×2) + 1/(2×3) + 1/(3×4) + ... + 1/(99×100)।',
    ['99/100', '100/101', '98/99', '1/100'], ['99/100', '100/101', '98/99', '1/100'], 0,
    'Telescoping sum: (1 − 1/2) + (1/2 − 1/3) + ... + (1/99 − 1/100) = 1 − 1/100 = 99/100.',
    '(1 − 1/2) + (1/2 − 1/3) + ... + (1/99 − 1/100) = 1 − 1/100 = 99/100।',
    '(1/diff) × (1/first − 1/last) = 1 − 1/100 = 99/100.'
  ],
  [
    'pyq_q_012', 'Surds & Indices', 'quant__advanced_maths__surds_indices', 'tier1', 'easy', 'SSC CGL 2022 Tier-I PYQ',
    'What is the value of √(12 + √(12 + √(12 + ... ∞)))?',
    '√(12 + √(12 + √(12 + ... ∞))) का मान क्या है?',
    ['3', '4', '6', '12'], ['3', '4', '6', '12'], 1,
    'Let x = √(12 + x) => x² − x − 12 = 0 => (x − 4)(x + 3) = 0 => x = 4.',
    'x = √(12 + x) => x² − x − 12 = 0 => x = 4।',
    '12 = 3 × 4 (consecutive): with "+" pick larger factor (4).'
  ],
  [
    'pyq_q_013', 'Percentage', 'quant__arithmetic__percentage', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'In an election between two candidates, 10% of voters did not vote and 10% of polled votes were invalid. The winner got 54% of valid votes and won by 1,620 votes. Find total enrolled voters.',
    'दो उम्मीदवारों के चुनाव में 10% मतदाताओं ने वोट नहीं दिया और डाले गए 10% वोट अवैध हो गए। विजेता को वैध वोटों का 54% मिला और वह 1,620 वोटों से जीता। कुल मतदाता ज्ञात कीजिए।',
    ['20,000', '25,000', '30,000', '22,500'], ['20,000', '25,000', '30,000', '22,500'], 1,
    'V × 0.9 × 0.9 × (0.54 − 0.46) = 1620 => 0.0648V = 1620 => V = 25,000.',
    'V × 0.9 × 0.9 × 0.08 = 1620 => V = 25,000।',
    'Chain equation: V × (9/10) × (9/10) × (8/100) = 1620 => V = 25,000.'
  ],
  [
    'pyq_q_014', 'Percentage', 'quant__arithmetic__percentage', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'A student scored 32% marks and failed by 12 marks. Another scored 42% and got 28 marks above passing marks. Find the maximum marks.',
    'एक छात्र ने 32% अंक प्राप्त किए और 12 अंकों से फेल हो गया। दूसरे ने 42% अंक पाए जो उत्तीर्णांक से 28 अधिक थे। अधिकतम अंक ज्ञात कीजिए।',
    ['350', '400', '450', '500'], ['350', '400', '450', '500'], 1,
    '10% = 12 + 28 = 40 marks => 100% = 400 marks.',
    '10% = 12 + 28 = 40 अंक => 100% = 400 अंक।',
    'Difference of % = sum of fail & excess marks: 10% = 40 => 400.'
  ],
  [
    'pyq_q_015', 'Percentage', 'quant__arithmetic__percentage', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'The price of sugar drops by 20%, enabling a buyer to get 500 g more for ₹36. What was the original price per kg?',
    'चीनी का मूल्य 20% घटने से एक खरीदार ₹36 में 500 ग्राम अधिक चीनी खरीद पाता है। चीनी का प्रारंभिक मूल्य प्रति किग्रा क्या था?',
    ['₹14.40', '₹18.00', '₹15.60', '₹16.50'], ['₹14.40', '₹18.00', '₹15.60', '₹16.50'], 1,
    'Price ratio 5:4 => Qty ratio 4:5. 1 unit = 0.5 kg => original qty = 2 kg => Original price = 36/2 = ₹18/kg.',
    'मूल्य अनुपात 5:4 => मात्रा अनुपात 4:5। 1 इकाई = 0.5 किग्रा => प्रारंभिक मात्रा = 2 किग्रा => 36/2 = ₹18/किग्रा।',
    'Original qty = 4 × 0.5 = 2 kg => ₹36/2 = ₹18/kg.'
  ],
  [
    'pyq_q_016', 'Percentage', 'quant__arithmetic__percentage', 'tier1', 'easy', 'SSC CGL 2022 Tier-I PYQ',
    'If the radius of a cylinder increases by 20% and its height decreases by 25%, find the percentage change in its volume.',
    'यदि एक बेलन की त्रिज्या 20% बढ़ाई जाती है और ऊँचाई 25% घटाई जाती है, तो आयतन में प्रतिशत परिवर्तन ज्ञात कीजिए।',
    ['8% increase', '8% decrease', '10% increase', '5% decrease'],
    ['8% वृद्धि', '8% कमी', '10% वृद्धि', '5% कमी'], 0,
    'Volume ∝ r²h. Multiplier = (1.2)² × 0.75 = 1.44 × 0.75 = 1.08 => +8% increase.',
    'आयतन ∝ r²h। गुणक = 1.44 × 0.75 = 1.08 => 8% वृद्धि।',
    '(6/5)² × (3/4) = 108/100 => +8%.'
  ],
  [
    'pyq_q_017', 'Percentage', 'quant__arithmetic__percentage', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'In an exam, 65% passed in Maths, 48% passed in Physics, and 30% passed in both. What percentage failed in both?',
    'एक परीक्षा में 65% गणित में, 48% भौतिकी में और 30% दोनों में उत्तीर्ण हुए। दोनों में अनुत्तीर्ण प्रतिशत क्या है?',
    ['17%', '23%', '27%', '13%'], ['17%', '23%', '27%', '13%'], 0,
    'Passed in at least one = 65 + 48 − 30 = 83%. Failed in both = 100 − 83 = 17%.',
    'कम से कम एक में उत्तीर्ण = 65 + 48 − 30 = 83%। दोनों में अनुत्तीर्ण = 17%।',
    'Failed both = 100 − (A + B − Both) = 17%.'
  ],
  [
    'pyq_q_018', 'Percentage', 'quant__arithmetic__percentage', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'A man spends 75% of his income. If his income rises by 20% and expenditure rises by 10%, by what percentage do his savings increase?',
    'एक व्यक्ति अपनी आय का 75% खर्च करता है। यदि आय 20% और खर्च 10% बढ़े, तो उसकी बचत कितने प्रतिशत बढ़ेगी?',
    ['40%', '50%', '35%', '25%'], ['40%', '50%', '35%', '25%'], 1,
    'Income 100 -> 120, Exp 75 -> 82.5, Savings 25 -> 37.5. Increase = (12.5/25)×100 = 50%.',
    'आय 100 -> 120, खर्च 75 -> 82.5, बचत 25 -> 37.5। वृद्धि = (12.5/25)×100 = 50%।',
    'Exp:Sav = 3:1; weighted avg = 20 => Sav % = 20 + 3×(20−10) = 50%.'
  ],
  [
    'pyq_q_019', 'Percentage', 'quant__arithmetic__percentage', 'tier2', 'medium', 'SSC CGL 2024 Tier-II PYQ',
    'Fresh fruit contains 68% water and dry fruit contains 20% water. How much dry fruit can be obtained from 100 kg of fresh fruit?',
    'ताजे फल में 68% पानी और सूखे फल में 20% पानी होता है। 100 किग्रा ताजे फल से कितना सूखा फल प्राप्त होगा?',
    ['32 kg', '40 kg', '45 kg', '52 kg'], ['32 किग्रा', '40 किग्रा', '45 किग्रा', '52 किग्रा'], 1,
    'Pulp is constant: 32% of 100 = 80% of Dry => Dry = 32 / 0.8 = 40 kg.',
    'गूदा बराबर: 100 × 32% = Dry × 80% => Dry = 40 किग्रा।',
    'Equate dry pulp: 100 × 32 = x × 80 => x = 40 kg.'
  ],
  [
    'pyq_q_020', 'Profit & Loss', 'quant__arithmetic__profit_loss', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'A dishonest dealer claims to sell at cost price but uses an 800 g weight for 1 kg. Find his profit percentage.',
    'एक बेईमान व्यापारी क्रय मूल्य पर बेचने का दावा करता है पर 1 किग्रा की जगह 800 ग्राम तौलता है। उसका लाभ प्रतिशत ज्ञात कीजिए।',
    ['20%', '25%', '16.67%', '30%'], ['20%', '25%', '16.67%', '30%'], 1,
    'Profit% = (200 / 800) × 100 = 25%.',
    'लाभ% = (200 / 800) × 100 = 25%।',
    'False weight profit% = Error / Actual weight given × 100.'
  ],
  [
    'pyq_q_021', 'Discount', 'quant__arithmetic__discount', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'A shopkeeper gives 10% discount on marked price and still gains 17%. What would be his profit percentage if he sold at marked price?',
    'एक दुकानदार अंकित मूल्य पर 10% छूट देकर 17% लाभ कमाता है। यदि वह अंकित मूल्य पर बेचे, तो लाभ प्रतिशत क्या होगा?',
    ['27%', '30%', '28.5%', '32%'], ['27%', '30%', '28.5%', '32%'], 1,
    'CP : MP = (100−10) : (100+17) = 90 : 117 = 10 : 13. Selling at MP gives 3/10 = 30% profit.',
    'CP : MP = 90 : 117 = 10 : 13 => MP पर बेचने पर लाभ = 30%।',
    'CP/MP = (100−D)/(100+P) = 90/117 = 10/13 => +30%.'
  ],
  [
    'pyq_q_022', 'Profit & Loss', 'quant__arithmetic__profit_loss', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'The cost price of 20 articles equals the selling price of 16 articles. Find the profit percentage.',
    '20 वस्तुओं का क्रय मूल्य 16 वस्तुओं के विक्रय मूल्य के बराबर है। लाभ प्रतिशत ज्ञात कीजिए।',
    ['20%', '25%', '16%', '30%'], ['20%', '25%', '16%', '30%'], 1,
    '20 CP = 16 SP => SP/CP = 5/4 => Profit% = 25%.',
    '20 CP = 16 SP => SP/CP = 5/4 => लाभ = 25%।',
    '(20 − 16)/16 × 100 = 25%.'
  ],
  [
    'pyq_q_023', 'Profit & Loss', 'quant__arithmetic__profit_loss', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Two articles are sold for ₹9,900 each, one at 10% profit and the other at 10% loss. What is the overall profit or loss percentage?',
    'दो वस्तुओं को ₹9,900 प्रति वस्तु की दर से बेचा जाता है—एक पर 10% लाभ और दूसरी पर 10% हानि। कुल लाभ या हानि प्रतिशत क्या है?',
    ['1% loss', '1% profit', 'No profit no loss', '2% loss'],
    ['1% हानि', '1% लाभ', 'न लाभ न हानि', '2% हानि'], 0,
    'Equal SP with +10% and −10% always yields a loss of x²/100 = 100/100 = 1% loss.',
    'समान विक्रय मूल्य पर +x% व −x% से सदैव x²/100 = 1% की हानि होती है।',
    'Same SP + same x% => always x²/100 % loss.'
  ],
  [
    'pyq_q_024', 'Discount', 'quant__arithmetic__discount', 'tier1', 'easy', 'SSC CGL 2022 Tier-I PYQ',
    'Find the single equivalent discount for successive discounts of 10%, 20%, and 25%.',
    '10%, 20% और 25% की क्रमिक छूटों के समतुल्य एकल छूट ज्ञात कीजिए।',
    ['46%', '55%', '48%', '44%'], ['46%', '55%', '48%', '44%'], 0,
    'Net paid = 0.9 × 0.8 × 0.75 = 0.54 => Discount = 46%.',
    'भुगतान = 0.9 × 0.8 × 0.75 = 0.54 => छूट = 46%।',
    '(9/10)(4/5)(3/4) = 27/50 = 54% paid => 46% discount.'
  ],
  [
    'pyq_q_025', 'Profit & Loss', 'quant__arithmetic__profit_loss', 'tier2', 'hard', 'SSC CGL 2023 Tier-II PYQ',
    'A person sold an article at 12% profit. Had he bought it for 10% less and sold it for ₹5.75 more, he would have gained 30%. Find the original cost price.',
    'एक व्यक्ति ने वस्तु 12% लाभ पर बेची। यदि वह 10% कम में खरीदकर ₹5.75 अधिक में बेचता, तो 30% लाभ होता। क्रय मूल्य ज्ञात कीजिए।',
    ['₹115', '₹120', '₹125', '₹130'], ['₹115', '₹120', '₹125', '₹130'], 0,
    'CP=100 => SP1=112. New CP=90 => New SP = 90×1.3 = 117. Diff 5 units = ₹5.75 => 100 units = ₹115.',
    'CP=100, SP1=112; नया CP=90, नया SP=117। अंतर 5 इकाई = ₹5.75 => CP = ₹115।',
    '117 − 112 = 5 units = ₹5.75 => 1 unit = ₹1.15 => CP = ₹115.'
  ],
  [
    'pyq_q_026', 'Discount', 'quant__arithmetic__discount', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Under the offer "Buy 5 Get 3 Free", what is the effective discount percentage?',
    '"5 खरीदें 3 मुफ्त पाएं" ऑफर में प्रभावी छूट प्रतिशत क्या है?',
    ['37.5%', '60%', '40%', '33.33%'], ['37.5%', '60%', '40%', '33.33%'], 0,
    'Discount% = Free / Total = 3 / (5 + 3) × 100 = 37.5%.',
    'छूट% = 3 / (5 + 3) × 100 = 37.5%।',
    'Free / (Paid + Free) = 3/8 = 37.5%.'
  ],
  [
    'pyq_q_027', 'Profit & Loss', 'quant__arithmetic__profit_loss', 'tier2', 'medium', 'SSC CGL 2024 Tier-II PYQ',
    'By selling 33 m of cloth, a trader loses the selling price of 11 m. Find his loss percentage.',
    '33 मीटर कपड़ा बेचने पर व्यापारी को 11 मीटर के विक्रय मूल्य के बराबर हानि होती है। हानि प्रतिशत ज्ञात कीजिए।',
    ['25%', '33.33%', '20%', '30%'], ['25%', '33.33%', '20%', '30%'], 0,
    '11 SP = 33 CP − 33 SP => 44 SP = 33 CP => Loss% = 11/44 × 100 = 25%.',
    '44 SP = 33 CP => हानि% = (11/44) × 100 = 25%।',
    'Loss% = y / (x + y) × 100 = 11/44 = 25%.'
  ],
  [
    'pyq_q_028', 'Compound Interest', 'quant__arithmetic__si_ci', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'The difference between CI and SI on a sum at 10% p.a. for 3 years is ₹93. Find the sum.',
    'एक राशि पर 10% वार्षिक दर से 3 वर्षों के CI और SI का अंतर ₹93 है। मूलधन ज्ञात कीजिए।',
    ['₹2,500', '₹3,000', '₹3,100', '₹2,800'], ['₹2,500', '₹3,000', '₹3,100', '₹2,800'], 1,
    'At 10% for 3 yrs: CI = 33.1%, SI = 30%, Diff = 3.1% = ₹93 => Principal = ₹3,000.',
    '3 वर्ष में 10% पर अंतर = 3.1% = ₹93 => मूलधन = ₹3,000।',
    '10% 3-year CI−SI diff is always 3.1% of P.'
  ],
  [
    'pyq_q_029', 'Compound Interest', 'quant__arithmetic__si_ci', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'A sum becomes 3 times itself in 4 years at compound interest. In how many years will it become 27 times itself?',
    'एक राशि चक्रवृद्धि ब्याज पर 4 वर्षों में 3 गुनी हो जाती है। कितने वर्षों में यह 27 गुनी हो जाएगी?',
    ['8 years', '12 years', '16 years', '9 years'], ['8 वर्ष', '12 वर्ष', '16 वर्ष', '9 वर्ष'], 1,
    '3^1 in 4 years => 27 = 3^3 in 4 × 3 = 12 years.',
    '4 वर्ष में 3^1 गुनी => 3^3 = 27 गुनी होने में 4 × 3 = 12 वर्ष।',
    '3^k times takes k × t years.'
  ],
  [
    'pyq_q_030', 'Simple Interest', 'quant__arithmetic__si_ci', 'tier1', 'easy', 'SSC CGL 2022 Tier-I PYQ',
    'At what annual rate of simple interest will a sum double itself in 8 years?',
    'साधारण ब्याज की किस वार्षिक दर से कोई धनराशि 8 वर्षों में दोगुनी हो जाएगी?',
    ['10%', '12.5%', '15%', '11.25%'], ['10%', '12.5%', '15%', '11.25%'], 1,
    'R × T = 100 => R = 100 / 8 = 12.5%.',
    'R = 100 / 8 = 12.5%।',
    'Doubling in SI: R = 100 / T.'
  ],
  [
    'pyq_q_031', 'Compound Interest', 'quant__arithmetic__si_ci', 'tier2', 'hard', 'SSC CGL 2023 Tier-II PYQ',
    'A loan of ₹2,550 is repaid in two equal annual installments at 4% p.a. compound interest. Find each installment.',
    '₹2,550 का ऋण 4% वार्षिक चक्रवृद्धि ब्याज पर दो समान वार्षिक किस्तों में चुकाया जाता है। प्रत्येक किस्त ज्ञात कीजिए।',
    ['₹1,352', '₹1,325', '₹1,375', '₹1,275'], ['₹1,352', '₹1,325', '₹1,375', '₹1,275'], 0,
    '4% = 1/25. Principal units = 25×26 + 25² = 1275 = ₹2,550 => 1 unit = ₹2. Installment = 26² × 2 = ₹1,352.',
    'मूलधन इकाइयाँ = 650 + 625 = 1275 = ₹2,550 => 1 इकाई = ₹2। किस्त = 676 × 2 = ₹1,352।',
    'Installment must be a multiple of 26² = 676; only ₹1,352 qualifies!'
  ],
  [
    'pyq_q_032', 'Compound Interest', 'quant__arithmetic__si_ci', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Find the compound interest on ₹16,000 at 20% p.a. for 9 months, compounded quarterly.',
    '₹16,000 पर 20% वार्षिक दर से 9 महीनों का तिमाही संयोजित चक्रवृद्धि ब्याज ज्ञात कीजिए।',
    ['₹2,422', '₹2,522', '₹2,512', '₹2,400'], ['₹2,422', '₹2,522', '₹2,512', '₹2,400'], 1,
    'Quarterly rate = 5% for 3 quarters. Amount = 16000 × (21/20)³ = ₹18,522 => CI = ₹2,522.',
    'तिमाही दर = 5%, अवधि = 3। मिश्रधन = 16000 × (21/20)³ = ₹18,522 => CI = ₹2,522।',
    '8000 -> 9261 at 5% for 3 periods => diff 1261 × 2 = ₹2,522.'
  ],
  [
    'pyq_q_033', 'Ratio & Proportion', 'quant__arithmetic__ratio', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Find the fourth proportional to 12, 18, and 24.',
    '12, 18 और 24 का चतुर्थानुपाती ज्ञात कीजिए।',
    ['32', '36', '42', '48'], ['32', '36', '42', '48'], 1,
    '12 : 18 :: 24 : x => x = (18 × 24) / 12 = 36.',
    'x = (18 × 24) / 12 = 36।',
    'Fourth proportional = bc / a.'
  ],
  [
    'pyq_q_034', 'Ratio & Proportion', 'quant__arithmetic__ratio', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'The incomes of A and B are in the ratio 5 : 4 and expenditures in the ratio 3 : 2. If each saves ₹1,600, find A’s income.',
    'A और B की आय 5 : 4 और व्यय 3 : 2 के अनुपात में है। यदि प्रत्येक ₹1,600 बचाता है, तो A की आय ज्ञात कीजिए।',
    ['₹3,200', '₹4,000', '₹4,500', '₹5,000'], ['₹3,200', '₹4,000', '₹4,500', '₹5,000'], 1,
    'Savings gap is 5−3 = 2 and 4−2 = 2 units = ₹1,600 => 1 unit = ₹800 => A = 5 × 800 = ₹4,000.',
    '2 इकाई = ₹1,600 => 1 इकाई = ₹800 => A = ₹4,000।',
    'Equal ratio gaps give 2 units = 1600 immediately.'
  ],
  [
    'pyq_q_035', 'Mixture & Alligation', 'quant__arithmetic__mixture_alligation', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'A vessel has 40 litres of pure milk. 4 litres is removed and replaced with water; this is repeated two more times. How much milk remains?',
    'एक बर्तन में 40 लीटर शुद्ध दूध है। 4 लीटर निकालकर पानी मिलाया जाता है और यह प्रक्रिया दो बार और दोहराई जाती है। कितना दूध शेष है?',
    ['29.16 litres', '28.80 litres', '30.24 litres', '32.40 litres'],
    ['29.16 लीटर', '28.80 लीटर', '30.24 लीटर', '32.40 लीटर'], 0,
    'Remaining milk = 40 × (1 − 4/40)³ = 40 × 0.729 = 29.16 litres.',
    'शेष दूध = 40 × (9/10)³ = 29.16 लीटर।',
    '"Two more times" means n = 3 total replacements!'
  ],
  [
    'pyq_q_036', 'Mixture & Alligation', 'quant__arithmetic__mixture_alligation', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'In what ratio must tea at ₹60/kg be mixed with tea at ₹65/kg so selling at ₹68.20/kg yields 10% profit?',
    '₹60/किग्रा व ₹65/किग्रा वाली चाय को किस अनुपात में मिलाएँ कि ₹68.20/किग्रा पर बेचने से 10% लाभ हो?',
    ['3 : 2', '2 : 3', '4 : 3', '3 : 4'], ['3 : 2', '2 : 3', '4 : 3', '3 : 4'], 0,
    'CP = 68.20 / 1.1 = ₹62/kg. Alligation ratio = (65−62) : (62−60) = 3 : 2.',
    'मिश्रण का क्रय मूल्य = ₹62/किग्रा। अनुपात = (65−62) : (62−60) = 3 : 2।',
    'Convert SP to CP before Alligation.'
  ],
  [
    'pyq_q_037', 'Partnership', 'quant__arithmetic__partnership', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'A starts a business with ₹35,000. After 5 months B joins him. After 1 year, profit is shared in the ratio 2 : 3. Find B’s investment.',
    'A ₹35,000 से व्यापार शुरू करता है। 5 महीने बाद B जुड़ता है। वर्ष के अंत में लाभ 2 : 3 में बँटता है। B का निवेश ज्ञात कीजिए।',
    ['₹75,000', '₹80,000', '₹85,000', '₹90,000'], ['₹75,000', '₹80,000', '₹85,000', '₹90,000'], 3,
    '(35000 × 12) / (B × 7) = 2/3 => 60000 / B = 2/3 => B = ₹90,000.',
    '(35000 × 12) / (B × 7) = 2/3 => B = ₹90,000।',
    'B invests for 12 − 5 = 7 months.'
  ],
  [
    'pyq_q_038', 'Average', 'quant__arithmetic__average', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'A batsman scores 90 runs in his 12th inning, decreasing his average by 5. What is his new average?',
    'एक बल्लेबाज 12वीं पारी में 90 रन बनाता है जिससे उसका औसत 5 कम हो जाता है। उसका नया औसत क्या है?',
    ['127', '145', '150', '140'], ['127', '145', '150', '140'], 1,
    '11x + 90 = 12(x − 5) => x = 150. New average = 150 − 5 = 145.',
    '11x + 90 = 12(x − 5) => x = 150। नया औसत = 145।',
    'New avg = 90 + 11 × 5 = 145.'
  ],
  [
    'pyq_q_039', 'Average', 'quant__arithmetic__average', 'tier1', 'easy', 'SSC CGL 2022 Tier-I PYQ',
    'The average of 11 numbers is 50. If the first 6 average 49 and the last 6 average 52, find the 6th number.',
    '11 संख्याओं का औसत 50 है। पहली 6 का औसत 49 और अंतिम 6 का औसत 52 है। 6वीं संख्या ज्ञात कीजिए।',
    ['50', '54', '56', '58'], ['50', '54', '56', '58'], 2,
    'Deviation = 6(−1) + 6(+2) = +6. Thus 6th number = 50 + 6 = 56.',
    'विचलन = 6(−1) + 6(+2) = +6 => 6वीं संख्या = 56।',
    '50 + 6(−1 + 2) = 56.'
  ],
  [
    'pyq_q_040', 'Problems on Ages', 'quant__arithmetic__ages', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Present ages of A and B are in the ratio 4 : 5. After 8 years, the ratio becomes 5 : 6. Find the sum of their present ages.',
    'A और B की वर्तमान आयु का अनुपात 4 : 5 है। 8 वर्ष बाद यह 5 : 6 हो जाएगा। वर्तमान आयु का योग ज्ञात कीजिए।',
    ['64 years', '72 years', '80 years', '56 years'], ['64 वर्ष', '72 वर्ष', '80 वर्ष', '56 वर्ष'], 1,
    '+1 unit = 8 years => Sum = (4 + 5) × 8 = 72 years.',
    '1 इकाई = 8 वर्ष => योग = 9 × 8 = 72 वर्ष।',
    'Constant difference (1 unit) => 9 units = 72 years.'
  ],
  [
    'pyq_q_041', 'Time & Work', 'quant__arithmetic__time_work', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'A and B can finish a work in 12 and 18 days respectively. Working on alternate days starting with A, in how many days is the work finished?',
    'A और B एक कार्य क्रमशः 12 व 18 दिन में करते हैं। A से प्रारंभ कर एकांतर दिनों में काम करने पर कार्य कितने दिनों में पूरा होगा?',
    ['14 1/3 days', '14 2/3 days', '15 days', '13 2/3 days'],
    ['14 1/3 दिन', '14 2/3 दिन', '15 दिन', '13 2/3 दिन'], 0,
    'LCM = 36 (A=3, B=2). 2 days = 5 units => 14 days = 35 units. Last 1 unit done by A in 1/3 day => 14 1/3 days.',
    'कुल कार्य 36 (A=3, B=2)। 14 दिन में 35 इकाई; शेष 1 इकाई A करेगा 1/3 दिन में => 14 1/3 दिन।',
    '7 cycles (14 days) = 35/36, remaining 1/3 day by A.'
  ],
  [
    'pyq_q_042', 'Time & Work', 'quant__arithmetic__time_work', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'A, B, C complete a task in 10, 12, 15 days. All start together; A leaves after 2 days and B leaves 3 days before completion. Find total days taken.',
    'A, B, C एक काम 10, 12, 15 दिन में करते हैं। तीनों साथ शुरू करते हैं; A 2 दिन बाद और B काम पूरा होने से 3 दिन पहले छोड़ देता है। कुल दिन ज्ञात कीजिए।',
    ['6 days', '7 days', '8 days', '9 days'], ['6 दिन', '7 दिन', '8 दिन', '9 दिन'], 1,
    'Total = 60 (A=6, B=5, C=4). Remove A’s 2 days (12 -> 48), add B’s 3 days (15 -> 63). B+C = 9/day => 63/9 = 7 days.',
    'कुल 60। A के 2 दिन घटाएँ (48), B के 3 दिन जोड़ें (63)। (B+C)=9 => 63/9 = 7 दिन।',
    'Subtract after-start leaver; ADD before-end leaver!'
  ],
  [
    'pyq_q_043', 'Time & Work', 'quant__arithmetic__time_work', 'tier1', 'easy', 'SSC CGL 2022 Tier-I PYQ',
    'If 12 men or 18 women can reap a field in 14 days, in how many days will 8 men and 16 women reap it?',
    'यदि 12 पुरुष या 18 महिलाएँ एक खेत 14 दिन में काटते हैं, तो 8 पुरुष और 16 महिलाएँ कितने दिन में काटेंगे?',
    ['8 days', '9 days', '10 days', '12 days'], ['8 दिन', '9 दिन', '10 दिन', '12 दिन'], 1,
    'Days = 14 / (8/12 + 16/18) = 14 / (2/3 + 8/9) = 14 / (14/9) = 9 days.',
    'दिन = 14 / (8/12 + 16/18) = 14 / (14/9) = 9 दिन।',
    'OR/AND formula: D / (M2/M1 + W2/W1) = 9.'
  ],
  [
    'pyq_q_044', 'Pipes & Cisterns', 'quant__arithmetic__pipes_cisterns', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'A tap fills a tank in 6 hours, but due to a leak it takes 8 hours. In how many hours will the leak empty a full tank?',
    'एक नल टंकी को 6 घंटे में भरता है पर रिसाव के कारण 8 घंटे लगते हैं। रिसाव भरी टंकी को कितने घंटे में खाली करेगा?',
    ['18 hours', '20 hours', '24 hours', '30 hours'], ['18 घंटे', '20 घंटे', '24 घंटे', '30 घंटे'], 2,
    'Leak time = (6 × 8) / (8 − 6) = 48 / 2 = 24 hours.',
    'समय = (6 × 8) / (8 − 6) = 24 घंटे।',
    'ab / (b − a) = 24 hours.'
  ],
  [
    'pyq_q_045', 'Pipes & Cisterns', 'quant__arithmetic__pipes_cisterns', 'tier2', 'medium', 'SSC CGL 2024 Tier-II PYQ',
    'Pipes A and B fill a tank in 15 h and 20 h while outlet C empties it in 25 h. All three open together; C is closed after 10 h. Find total time to fill the tank.',
    'पाइप A व B टंकी को 15 व 20 घंटे में भरते हैं जबकि निकासी C 25 घंटे में खाली करता है। तीनों एक साथ खुलते हैं और 10 घंटे बाद C बंद होता है। कुल समय ज्ञात कीजिए।',
    ['12 hours', '13 hours', '14 hours', '11.5 hours'], ['12 घंटे', '13 घंटे', '14 घंटे', '11.5 घंटे'], 0,
    'Capacity = 300 (A=20, B=15, C=−12). 10 h fills 230 units; remaining 70 units filled by A+B (35/h) in 2 h. Total = 12 hours.',
    'क्षमता 300। 10 घंटे में 230 भरा; शेष 70 को 35/घंटा से 2 घंटे लगेंगे => कुल 12 घंटे।',
    '230 in 10h + 70/35 = 2h => 12h.'
  ],
  [
    'pyq_q_046', 'Time Speed & Distance', 'quant__arithmetic__tsd', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Walking at 3/4 of his usual speed, a man reaches office 20 minutes late. Find his usual time.',
    'सामान्य चाल के 3/4 से चलने पर एक व्यक्ति 20 मिनट देरी से पहुँचता है। उसका सामान्य समय क्या है?',
    ['45 minutes', '60 minutes', '75 minutes', '80 minutes'], ['45 मिनट', '60 मिनट', '75 मिनट', '80 मिनट'], 1,
    'Time ratio = 3 : 4 => 1 unit = 20 min => Usual time = 3 × 20 = 60 minutes.',
    'समय अनुपात 3:4 => 1 इकाई = 20 मिनट => सामान्य समय = 60 मिनट।',
    'a × delay / |b − a| = 3 × 20 = 60 min.'
  ],
  [
    'pyq_q_047', 'Time Speed & Distance', 'quant__arithmetic__tsd', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Without stoppages a bus averages 54 km/h, and with stoppages 45 km/h. How many minutes per hour does it stop?',
    'बिना रुके बस की चाल 54 किमी/घंटा और ठहराव सहित 45 किमी/घंटा है। बस प्रति घंटे कितने मिनट रुकती है?',
    ['8 minutes', '10 minutes', '12 minutes', '15 minutes'], ['8 मिनट', '10 मिनट', '12 मिनट', '15 मिनट'], 1,
    'Stoppage = ((54 − 45) / 54) × 60 = 10 minutes/hr.',
    'ठहराव = (9/54) × 60 = 10 मिनट/घंटा।',
    '(Diff / Faster speed) × 60 = 10 min.'
  ],
  [
    'pyq_q_048', 'Boats & Trains', 'quant__arithmetic__boats_trains_races', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Two trains of lengths 140 m and 160 m run in opposite directions at 60 km/h and 48 km/h. In how many seconds will they cross each other?',
    '140 मी और 160 मी लंबी दो रेलगाड़ियाँ विपरीत दिशाओं में 60 किमी/घंटा और 48 किमी/घंटा से चल रही हैं। वे एक-दूसरे को कितने सेकंड में पार करेंगी?',
    ['8 seconds', '10 seconds', '12 seconds', '15 seconds'], ['8 सेकंड', '10 सेकंड', '12 सेकंड', '15 सेकंड'], 1,
    'Distance = 300 m, Relative speed = 108 km/h = 30 m/s. Time = 300/30 = 10 seconds.',
    'दूरी 300 मी, सापेक्ष चाल 108 किमी/घंटा = 30 मी/से => समय = 10 सेकंड।',
    '108 km/h = 30 m/s => 300/30 = 10 s.'
  ],
  [
    'pyq_q_049', 'Boats & Trains', 'quant__arithmetic__boats_trains_races', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'A boat goes 30 km upstream and 44 km downstream in 10 hours; in 13 hours it goes 40 km upstream and 55 km downstream. Find boat speed in still water.',
    'एक नाव 10 घंटे में प्रतिकूल 30 किमी व अनुकूल 44 किमी जाती है, और 13 घंटे में प्रतिकूल 40 किमी व अनुकूल 55 किमी। शांत जल में नाव की चाल ज्ञात कीजिए।',
    ['6 km/h', '8 km/h', '9 km/h', '10 km/h'], ['6 किमी/घंटा', '8 किमी/घंटा', '9 किमी/घंटा', '10 किमी/घंटा'], 1,
    'Downstream D = 11 km/h, Upstream U = 5 km/h satisfy both equations. Still water speed = (11 + 5)/2 = 8 km/h.',
    'D = 11 व U = 5 दोनों समीकरण संतुष्ट करते हैं। शांत जल में चाल = (11+5)/2 = 8 किमी/घंटा।',
    'HCF(44, 55) = 11 => D = 11, U = 5 => (11+5)/2 = 8.'
  ],
  [
    'pyq_q_050', 'Boats & Trains', 'quant__arithmetic__boats_trains_races', 'tier2', 'hard', 'SSC CGL 2023 Tier-II PYQ',
    'In a 1,000 m race, A beats B by 100 m and B beats C by 100 m. By how many metres does A beat C?',
    '1,000 मीटर की दौड़ में A, B को 100 मी से और B, C को 100 मी से हराता है। A, C को कितने मीटर से हराता है?',
    ['190 m', '200 m', '180 m', '210 m'], ['190 मीटर', '200 मीटर', '180 मीटर', '210 मीटर'], 0,
    'A:B = 10:9 and B:C = 10:9 => A:C = 100:81. When A runs 1000 m, C runs 810 m => margin = 190 m.',
    'A:C = 100:81 => जब A 1000 मी दौड़ता है तो C 810 मी => अंतर 190 मीटर।',
    'Never add 100+100! 1000 × (1 − 0.9²) = 190 m.'
  ],
];

export const SSC_PYQ_QUANT_A: PyqQuestionSeed[] = hydratePyqTuples('quant', QUANT_PART_A);
