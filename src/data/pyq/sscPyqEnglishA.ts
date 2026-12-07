import { hydratePyqTuples, type CompactPyqTuple, type PyqQuestionSeed } from './types';

// Part A: 50 authentic SSC CGL English Vocabulary PYQs (Synonyms, Antonyms, One-Word Substitution, Idioms & Phrases, Spelling Correction)
const ENGLISH_PART_A: CompactPyqTuple[] = [
  // --- SYNONYMS (12) ---
  [
    'pyq_e_001', 'Synonyms', 'english__vocabulary__vocab', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Select the most appropriate SYNONYM of the given word: EPHEMERAL',
    'दिए गए शब्द का सबसे उपयुक्त पर्यायवाची (Synonym) चुनिए: EPHEMERAL',
    ['Transitory', 'Permanent', 'Eternal', 'Stubborn'],
    ['क्षणिक (Transitory)', 'स्थायी (Permanent)', 'शाश्वत (Eternal)', 'जिद्दी (Stubborn)'], 0,
    'Ephemeral means lasting for a very short time; its closest synonym is Transitory (short-lived).',
    'Ephemeral का अर्थ अल्पकालिक या क्षणिक होता है; इसका सटीक पर्यायवाची Transitory है।',
    'Ephemeral = transient / fleeting / short-lived.'
  ],
  [
    'pyq_e_002', 'Synonyms', 'english__vocabulary__vocab', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Select the most appropriate SYNONYM of the given word: LOQUACIOUS',
    'दिए गए शब्द का सबसे उपयुक्त पर्यायवाची चुनिए: LOQUACIOUS',
    ['Talkative', 'Silent', 'Bashful', 'Reticent'],
    ['बातूनी (Talkative)', 'मौन (Silent)', 'शर्मीला (Bashful)', 'अल्पभाषी (Reticent)'], 0,
    'Loquacious (Latin root "loqui" = to speak) means tending to talk a great deal — Talkative / Garrulous.',
    'Loquacious का अर्थ अत्यधिक बोलने वाला (बातूनी / Talkative) होता है।',
    'Root "loq/loc" = speech (eloquent, soliloquy, loquacious).'
  ],
  [
    'pyq_e_003', 'Synonyms', 'english__vocabulary__vocab', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Select the most appropriate SYNONYM of the given word: PRAGMATIC',
    'दिए गए शब्द का सबसे उपयुक्त पर्यायवाची चुनिए: PRAGMATIC',
    ['Theoretical', 'Practical', 'Idealistic', 'Vague'],
    ['सैद्धांतिक (Theoretical)', 'व्यावहारिक (Practical)', 'आदर्शवादी (Idealistic)', 'अस्पष्ट (Vague)'], 1,
    'Pragmatic means dealing with things sensibly and realistically — Practical.',
    'Pragmatic का अर्थ व्यावहारिक या यथार्थवादी (Practical) होता है।',
    'Pragmatic = practical, realistic, matter-of-fact.'
  ],
  [
    'pyq_e_004', 'Synonyms', 'english__vocabulary__vocab', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Select the most appropriate SYNONYM of the given word: METICULOUS',
    'दिए गए शब्द का सबसे उपयुक्त पर्यायवाची चुनिए: METICULOUS',
    ['Careless', 'Painstaking', 'Hasty', 'Reckless'],
    ['लापरवाह (Careless)', 'सूक्ष्म व सावधान (Painstaking)', 'जल्दबाज (Hasty)', 'अविवेकी (Reckless)'], 1,
    'Meticulous means showing great attention to detail; very careful and precise — Painstaking.',
    'Meticulous का अर्थ अत्यंत सूक्ष्म और सावधान (Painstaking / Thorough) होता है।',
    'Three options (Careless, Hasty, Reckless) are antonyms => pick Painstaking.'
  ],
  [
    'pyq_e_005', 'Synonyms', 'english__vocabulary__vocab', 'tier1', 'easy', 'SSC CGL 2022 Tier-I PYQ',
    'Select the most appropriate SYNONYM of the given word: BENEVOLENT',
    'दिए गए शब्द का सबसे उपयुक्त पर्यायवाची चुनिए: BENEVOLENT',
    ['Cruel', 'Generous', 'Selfish', 'Hostile'],
    ['क्रूर (Cruel)', 'दयालु/उदार (Generous)', 'स्वार्थी (Selfish)', 'शत्रुतापूर्ण (Hostile)'], 1,
    'Benevolent (root "bene" = good) means well-meaning, kind, and generous.',
    'Benevolent का अर्थ परोपकारी या उदार (Generous) होता है।',
    'Root "bene" = good/well (benefactor, benign, benevolent).'
  ],
  [
    'pyq_e_006', 'Synonyms', 'english__vocabulary__vocab', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Select the most appropriate SYNONYM of the given word: UBIQUITOUS',
    'दिए गए शब्द का सबसे उपयुक्त पर्यायवाची चुनिए: UBIQUITOUS',
    ['Rare', 'Omnipresent', 'Hidden', 'Scarce'],
    ['दुर्लभ (Rare)', 'सर्वव्यापी (Omnipresent)', 'छिपा हुआ (Hidden)', 'कम (Scarce)'], 1,
    'Ubiquitous means present, appearing, or found everywhere — Omnipresent.',
    'Ubiquitous का अर्थ सर्वव्यापी (हर जगह मौजूद — Omnipresent) होता है।',
    'Ubiquitous = Omnipresent (root "omni" = all).'
  ],
  [
    'pyq_e_007', 'Synonyms', 'english__vocabulary__vocab', 'tier2', 'hard', 'SSC CGL 2023 Tier-II PYQ',
    'Select the most appropriate SYNONYM of the given word: PERNICIOUS',
    'दिए गए शब्द का सबसे उपयुक्त पर्यायवाची चुनिए: PERNICIOUS',
    ['Beneficial', 'Deleterious', 'Harmless', 'Salubrious'],
    ['लाभकारी (Beneficial)', 'अत्यंत हानिकारक (Deleterious)', 'हानिरहित (Harmless)', 'स्वास्थ्यवर्धक (Salubrious)'], 1,
    'Pernicious means having a harmful effect in a gradual or subtle way — Deleterious / Destructive.',
    'Pernicious का अर्थ घातक या अत्यंत हानिकारक (Deleterious) होता है।',
    'Pernicious = Deleterious = Detrimental (all negative).'
  ],
  [
    'pyq_e_008', 'Synonyms', 'english__vocabulary__vocab', 'tier2', 'medium', 'SSC CGL 2024 Tier-II PYQ',
    'Select the most appropriate SYNONYM of the given word: AMELIORATE',
    'दिए गए शब्द का सबसे उपयुक्त पर्यायवाची चुनिए: AMELIORATE',
    ['Worsen', 'Improve', 'Aggravate', 'Neglect'],
    ['बिगाड़ना (Worsen)', 'सुधारना (Improve)', 'भड़काना (Aggravate)', 'उपेक्षा करना (Neglect)'], 1,
    'Ameliorate means to make something bad or unsatisfactory better — Improve / Mitigate.',
    'Ameliorate का अर्थ किसी खराब स्थिति में सुधार करना (Improve) होता है।',
    'Root "melior" = better; opposite is Deteriorate/Aggravate.'
  ],
  [
    'pyq_e_009', 'Synonyms', 'english__vocabulary__vocab', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Select the most appropriate SYNONYM of the given word: CANDID',
    'दिए गए शब्द का सबसे उपयुक्त पर्यायवाची चुनिए: CANDID',
    ['Deceptive', 'Frank', 'Secretive', 'Cunning'],
    ['कपटी (Deceptive)', 'स्पष्टवादी (Frank)', 'गोपनीय (Secretive)', 'चालाक (Cunning)'], 1,
    'Candid means truthful and straightforward — Frank / Outspoken.',
    'Candid का अर्थ निष्कपट व स्पष्टवादी (Frank) होता है।',
    'Candid = Frank / Forthright.'
  ],
  [
    'pyq_e_010', 'Synonyms', 'english__vocabulary__vocab', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Select the most appropriate SYNONYM of the given word: TENACIOUS',
    'दिए गए शब्द का सबसे उपयुक्त पर्यायवाची चुनिए: TENACIOUS',
    ['Yielding', 'Persistent', 'Fragile', 'Timid'],
    ['झुकने वाला (Yielding)', 'दृढ़ निश्चयी (Persistent)', 'नाजुक (Fragile)', 'डरपोक (Timid)'], 1,
    'Tenacious means tending to keep a firm hold; determined and persistent.',
    'Tenacious का अर्थ दृढ़ व अडिग (Persistent) होता है।',
    'Root "ten" = hold (tenacious, retain, tenant).'
  ],

  // --- ANTONYMS (10) ---
  [
    'pyq_e_011', 'Antonyms', 'english__vocabulary__vocab', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Select the most appropriate ANTONYM of the given word: ARROGANT',
    'दिए गए शब्द का सबसे उपयुक्त विलोम (Antonym) चुनिए: ARROGANT',
    ['Haughty', 'Humble', 'Vain', 'Boastful'],
    ['घमंडी (Haughty)', 'विनम्र (Humble)', 'अहंकारी (Vain)', 'डींग मारने वाला (Boastful)'], 1,
    'Arrogant means having an exaggerated sense of self-importance; its exact antonym is Humble / Modest.',
    'Arrogant (अहंकारी) का सटीक विलोम Humble (विनम्र) है।',
    'Haughty, Vain, Boastful are all synonyms of Arrogant -> Humble is the odd antonym.'
  ],
  [
    'pyq_e_012', 'Antonyms', 'english__vocabulary__vocab', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Select the most appropriate ANTONYM of the given word: ALTRUISTIC',
    'दिए गए शब्द का सबसे उपयुक्त विलोम चुनिए: ALTRUISTIC',
    ['Philanthropic', 'Selfish', 'Charitable', 'Unselfish'],
    ['परोपकारी (Philanthropic)', 'स्वार्थी (Selfish)', 'दानी (Charitable)', 'निःस्वार्थ (Unselfish)'], 1,
    'Altruistic means showing selfless concern for the well-being of others; its antonym is Selfish / Egoistic.',
    'Altruistic (परोपकारी) का विलोम Selfish (स्वार्थी) है।',
    'Root "alter" = other; opposite is Egoistic/Selfish.'
  ],
  [
    'pyq_e_013', 'Antonyms', 'english__vocabulary__vocab', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Select the most appropriate ANTONYM of the given word: FRUGAL',
    'दिए गए शब्द का सबसे उपयुक्त विलोम चुनिए: FRUGAL',
    ['Thrifty', 'Extravagant', 'Economical', 'Prudent'],
    ['मितव्ययी (Thrifty)', 'फिजूलखर्च (Extravagant)', 'किफायती (Economical)', 'विवेकी (Prudent)'], 1,
    'Frugal means sparing or economical with money/food; its antonym is Extravagant / Lavish / Prodigal.',
    'Frugal (मितव्ययी) का विलोम Extravagant (फिजूलखर्च) है।',
    'Frugal ↔ Extravagant / Prodigal.'
  ],
  [
    'pyq_e_014', 'Antonyms', 'english__vocabulary__vocab', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Select the most appropriate ANTONYM of the given word: OBSTINATE',
    'दिए गए शब्द का सबसे उपयुक्त विलोम चुनिए: OBSTINATE',
    ['Stubborn', 'Flexible', 'Adamant', 'Rigid'],
    ['जिद्दी (Stubborn)', 'लचीला (Flexible)', 'अटल (Adamant)', 'कठोर (Rigid)'], 1,
    'Obstinate means stubbornly refusing to change one’s opinion; its antonym is Flexible / Compliant.',
    'Obstinate (हठी) का विलोम Flexible (लचीला) है।',
    'Stubborn, Adamant, Rigid are synonyms of Obstinate.'
  ],
  [
    'pyq_e_015', 'Antonyms', 'english__vocabulary__vocab', 'tier1', 'medium', 'SSC CGL 2022 Tier-I PYQ',
    'Select the most appropriate ANTONYM of the given word: TRANSPARENT',
    'दिए गए शब्द का सबसे उपयुक्त विलोम चुनिए: TRANSPARENT',
    ['Clear', 'Lucid', 'Opaque', 'Pellucid'],
    ['स्पष्ट (Clear)', 'सुस्पष्ट (Lucid)', 'अपारदर्शी (Opaque)', 'पारदर्शी (Pellucid)'], 2,
    'Transparent means allowing light/clarity through; its exact antonym is Opaque (not letting light through).',
    'Transparent (पारदर्शी) का विलोम Opaque (अपारदर्शी) है।',
    'Lucid & Pellucid are high-frequency SSC synonyms of Transparent.'
  ],
  [
    'pyq_e_016', 'Antonyms', 'english__vocabulary__vocab', 'tier2', 'hard', 'SSC CGL 2023 Tier-II PYQ',
    'Select the most appropriate ANTONYM of the given word: TACITURN',
    'दिए गए शब्द का सबसे उपयुक्त विलोम चुनिए: TACITURN',
    ['Reserved', 'Garrulous', 'Reticent', 'Quiet'],
    ['संकोची (Reserved)', 'वाचाल/बातूनी (Garrulous)', 'मितभाषी (Reticent)', 'शांत (Quiet)'], 1,
    'Taciturn means habitually silent or uncommunicative; its antonym is Garrulous (excessively talkative).',
    'Taciturn (अल्पभाषी) का विलोम Garrulous (बातूनी) है।',
    'Taciturn/Reticent ↔ Garrulous/Loquacious.'
  ],
  [
    'pyq_e_017', 'Antonyms', 'english__vocabulary__vocab', 'tier2', 'hard', 'SSC CGL 2024 Tier-II PYQ',
    'Select the most appropriate ANTONYM of the given word: MAGNANIMOUS',
    'दिए गए शब्द का सबसे उपयुक्त विलोम चुनिए: MAGNANIMOUS',
    ['Noble', 'Petty', 'Chivalrous', 'Benevolent'],
    ['महान (Noble)', 'संकीर्ण/तुच्छ (Petty)', 'उदारवीर (Chivalrous)', 'दयालु (Benevolent)'], 1,
    'Magnanimous (root "magn" = great + "anim" = soul) means generous and forgiving; its antonym is Petty / Vindictive.',
    'Magnanimous (उदारहृदय) का विलोम Petty (संकीर्ण मानसिकता वाला) है।',
    'Magna = great soul; opposite = petty/mean-spirited.'
  ],
  [
    'pyq_e_018', 'Antonyms', 'english__vocabulary__vocab', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Select the most appropriate ANTONYM of the given word: BARREN',
    'दिए गए शब्द का सबसे उपयुक्त विलोम चुनिए: BARREN',
    ['Sterile', 'Arid', 'Fertile', 'Desolate'],
    ['बंजर (Sterile)', 'शुष्क (Arid)', 'उपजाऊ (Fertile)', 'उजाड़ (Desolate)'], 2,
    'Barren means unable to produce vegetation or crops; its antonym is Fertile / Fecund.',
    'Barren (बंजर) का विलोम Fertile (उपजाऊ) है।',
    'Sterile, Arid, Desolate are synonyms of Barren.'
  ],

  // --- ONE-WORD SUBSTITUTION (12) ---
  [
    'pyq_e_019', 'One-Word Substitution', 'english__vocabulary__ows', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Select the option that can be used as a one-word substitute for: "A person who knows and can speak many languages"',
    'वाक्यांश के लिए एक शब्द चुनिए: "A person who knows and can speak many languages"',
    ['Polyglot', 'Monoglot', 'Pedant', 'Philatelist'],
    ['Polyglot (बहुभाषी)', 'Monoglot', 'Pedant', 'Philatelist'], 0,
    'Polyglot ("poly" = many, "glot" = tongue/language) is someone fluent in several languages.',
    'Polyglot का अर्थ अनेक भाषाएँ जानने व बोलने वाला व्यक्ति होता है।',
    'Poly = many, Glot = language (vs Philatelist = stamp collector).'
  ],
  [
    'pyq_e_020', 'One-Word Substitution', 'english__vocabulary__ows', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'One-word substitute for: "A speech delivered without any previous preparation"',
    'एक शब्द चुनिए: "A speech delivered without any previous preparation"',
    ['Extempore', 'Soliloquy', 'Monologue', 'Epilogue'],
    ['Extempore (तात्कालिक भाषण)', 'Soliloquy', 'Monologue', 'Epilogue'], 0,
    'Extempore (or Impromptu) means spoken or done without prior preparation.',
    'बिना पूर्व तैयारी के दिया गया भाषण Extempore कहलाता है।',
    'Extempore = Impromptu; Soliloquy = speaking thoughts aloud alone.'
  ],
  [
    'pyq_e_021', 'One-Word Substitution', 'english__vocabulary__ows', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'One-word substitute for: "A remedy for all diseases or difficulties"',
    'एक शब्द चुनिए: "A remedy for all diseases or difficulties"',
    ['Panacea', 'Placebo', 'Antidote', 'Antibiotic'],
    ['Panacea (रामबाण औषधि)', 'Placebo', 'Antidote', 'Antibiotic'], 0,
    'Panacea (Greek "pan" = all, "akos" = cure) means a universal cure for all ills.',
    'सभी रोगों या कष्टों का एकमात्र उपचार Panacea (रामबाण) कहलाता है।',
    'Pan (all) + Acea (cure) = Panacea.'
  ],
  [
    'pyq_e_022', 'One-Word Substitution', 'english__vocabulary__ows', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'One-word substitute for: "One who is indifferent to pleasure or pain"',
    'एक शब्द चुनिए: "One who is indifferent to pleasure or pain"',
    ['Stoic', 'Cynic', 'Epicure', 'Ascetic'],
    ['Stoic (सुख-दुख से उदासीन)', 'Cynic', 'Epicure', 'Ascetic'], 0,
    'A Stoic endures pain or hardship without showing feelings or complaining.',
    'सुख और दुख दोनों में समभाव रखने वाला व्यक्ति Stoic कहलाता है।',
    'Stoic = indifferent to pleasure/pain; Epicure = lover of fine food/pleasure.'
  ],
  [
    'pyq_e_023', 'One-Word Substitution', 'english__vocabulary__ows', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'One-word substitute for: "A person who collects or studies postage stamps"',
    'एक शब्द चुनिए: "A person who collects or studies postage stamps"',
    ['Numismatist', 'Philatelist', 'Cartographer', 'Lexicographer'],
    ['Numismatist', 'Philatelist (डाक टिकट संग्राहक)', 'Cartographer', 'Lexicographer'], 1,
    'Philatelist = stamp collector; Numismatist = coin collector; Cartographer = map maker; Lexicographer = dictionary compiler.',
    'डाक टिकट संग्रहकर्ता को Philatelist कहते हैं (Numismatist = सिक्के)।',
    'Philatelist = Stamps; Numismatist = Coins.'
  ],
  [
    'pyq_e_024', 'One-Word Substitution', 'english__vocabulary__ows', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'One-word substitute for: "A person who hates mankind"',
    'एक शब्द चुनिए: "A person who hates mankind"',
    ['Philanthropist', 'Misanthrope', 'Misogynist', 'Misogamist'],
    ['Philanthropist', 'Misanthrope (मानवद्वेषी)', 'Misogynist', 'Misogamist'], 1,
    'Misanthrope ("mis" = hate, "anthropos" = mankind). Misogynist = hater of women; Misogamist = hater of marriage.',
    'मानवजाति से घृणा करने वाला व्यक्ति Misanthrope कहलाता है।',
    'Mis (hate) + Anthrope (human) = Misanthrope.'
  ],
  [
    'pyq_e_025', 'One-Word Substitution', 'english__vocabulary__ows', 'tier1', 'medium', 'SSC CGL 2022 Tier-I PYQ',
    'One-word substitute for: "Government by a few powerful people"',
    'एक शब्द चुनिए: "Government by a few powerful people"',
    ['Plutocracy', 'Oligarchy', 'Autocracy', 'Theocracy'],
    ['Plutocracy', 'Oligarchy (अल्पतंत्र)', 'Autocracy', 'Theocracy'], 1,
    'Oligarchy = rule by a small group; Plutocracy = rule by the wealthy; Autocracy = rule by one; Theocracy = rule by religious leaders.',
    'कुछ शक्तिशाली लोगों का शासन Oligarchy (अल्पतंत्र) कहलाता है।',
    'Oligo (few) + Archy (rule) = Oligarchy.'
  ],
  [
    'pyq_e_026', 'One-Word Substitution', 'english__vocabulary__ows', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'One-word substitute for: "Something that cannot be corrected or reformed"',
    'एक शब्द चुनिए: "Something that cannot be corrected or reformed"',
    ['Incorrigible', 'Infallible', 'Inevitable', 'Indelible'],
    ['Incorrigible (असुधार्य)', 'Infallible', 'Inevitable', 'Indelible'], 0,
    'Incorrigible = incapable of being corrected; Infallible = never making mistakes; Indelible = cannot be erased.',
    'जिसे सुधारा न जा सके उसे Incorrigible कहते हैं।',
    'In + Corrig (correct) + ible = Incorrigible.'
  ],
  [
    'pyq_e_027', 'One-Word Substitution', 'english__vocabulary__ows', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'One-word substitute for: "A person who is able to use both hands with equal skill"',
    'एक शब्द चुनिए: "A person who is able to use both hands with equal skill"',
    ['Ambiguous', 'Ambidextrous', 'Ambivalent', 'Amphibious'],
    ['Ambiguous', 'Ambidextrous (उभयहस्त)', 'Ambivalent', 'Amphibious'], 1,
    'Ambidextrous ("ambi" = both, "dexter" = right/skilful) describes equal skill with both hands.',
    'दोनों हाथों का समान कौशल से उपयोग करने वाला Ambidextrous कहलाता है।',
    'Ambi (both) + Dexter (skilful hand) = Ambidextrous.'
  ],
  [
    'pyq_e_028', 'One-Word Substitution', 'english__vocabulary__ows', 'tier2', 'hard', 'SSC CGL 2024 Tier-II PYQ',
    'One-word substitute for: "The act of killing one’s own brother"',
    'एक शब्द चुनिए: "The act of killing one’s own brother"',
    ['Patricide', 'Matricide', 'Fratricide', 'Regicide'],
    ['Patricide', 'Matricide', 'Fratricide (भ्रातृहत्या)', 'Regicide'], 2,
    'Fratricide = killing one’s brother ("frater" = brother); Patricide = father; Matricide = mother; Regicide = king.',
    'अपने भाई की हत्या को Fratricide कहते हैं।',
    'Frater (brother) + Cide (killing) = Fratricide.'
  ],

  // --- IDIOMS & PHRASES (12) ---
  [
    'pyq_e_029', 'Idioms & Phrases', 'english__vocabulary__idioms', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Select the most appropriate meaning of the idiom: "To burn the midnight oil"',
    'मुहावरे का सही अर्थ चुनिए: "To burn the midnight oil"',
    ['To waste resources carelessly', 'To study or work late into the night', 'To start a sudden quarrel', 'To destroy old records'],
    ['संसाधन बर्बाद करना', 'देर रात तक कठिन परिश्रम या पढ़ाई करना', 'अचानक झगड़ा शुरू करना', 'पुराने रिकॉर्ड नष्ट करना'], 1,
    '"Burn the midnight oil" means working or studying earnestly late into the night.',
    '"Burn the midnight oil" का अर्थ देर रात तक कड़ी मेहनत या अध्ययन करना है।',
    'Origin: keeping an oil lamp lit past midnight to work/study.'
  ],
  [
    'pyq_e_030', 'Idioms & Phrases', 'english__vocabulary__idioms', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Select the meaning of the idiom: "A white elephant"',
    'मुहावरे का सही अर्थ चुनिए: "A white elephant"',
    ['A very rare and lucky gift', 'A costly and troublesome possession useless to its owner', 'An honest public servant', 'A huge architectural marvel'],
    ['अत्यंत दुर्लभ व शुभ उपहार', 'महँगी परंतु अनुपयोगी और बोझिल वस्तु', 'ईमानदार लोक सेवक', 'विशाल स्थापत्य चमत्कार'], 1,
    '"A white elephant" denotes an expensive possession that requires heavy upkeep while yielding little benefit.',
    '"A white elephant" का अर्थ अत्यधिक खर्चीली किंतु अनुपयोगी वस्तु होता है।',
    'High maintenance cost + low utility = White elephant.'
  ],
  [
    'pyq_e_031', 'Idioms & Phrases', 'english__vocabulary__idioms', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Select the meaning of the idiom: "To spill the beans"',
    'मुहावरे का सही अर्थ चुनिए: "To spill the beans"',
    ['To waste food', 'To reveal secret information unintentionally or prematurely', 'To cook hastily', 'To cancel a scheduled plan'],
    ['भोजन बर्बाद करना', 'गुप्त बात या रहस्य उजागर कर देना', 'जल्दबाजी में पकाना', 'योजना रद्द करना'], 1,
    '"Spill the beans" means to disclose a secret.',
    '"Spill the beans" का अर्थ रहस्य खोल देना है।',
    'Spill the beans = Let the cat out of the bag = reveal a secret.'
  ],
  [
    'pyq_e_032', 'Idioms & Phrases', 'english__vocabulary__idioms', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Select the meaning of the idiom: "To beat around the bush"',
    'मुहावरे का सही अर्थ चुनिए: "To beat around the bush"',
    ['To search thoroughly in a forest', 'To avoid getting to the main point', 'To defeat an opponent effortlessly', 'To praise someone excessively'],
    ['जंगल में खोज करना', 'मुख्य मुद्दे से बचकर घुमा-फिराकर बात करना', 'आसानी से हराना', 'अत्यधिक प्रशंसा करना'], 1,
    '"Beat around the bush" means speaking indirectly to avoid addressing the real topic.',
    '"Beat around the bush" का अर्थ सीधी बात न करके घुमा-फिराकर बोलना है।',
    'Opposite of "call a spade a spade" (speak directly).'
  ],
  [
    'pyq_e_033', 'Idioms & Phrases', 'english__vocabulary__idioms', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Select the meaning of the idiom: "Once in a blue moon"',
    'मुहावरे का सही अर्थ चुनिए: "Once in a blue moon"',
    ['Very frequently', 'Very rarely', 'On a full moon night', 'Regularly every year'],
    ['बहुत बार', 'बहुत ही कम / ईद का चाँद होना', 'पूर्णिमा की रात को', 'हर वर्ष नियमित'], 1,
    '"Once in a blue moon" means happening very rarely.',
    '"Once in a blue moon" का अर्थ बहुत ही दुर्लभ अवसर पर होना है।',
    'Blue moon = extremely rare event.'
  ],
  [
    'pyq_e_034', 'Idioms & Phrases', 'english__vocabulary__idioms', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Select the meaning of the idiom: "To bury the hatchet"',
    'मुहावरे का सही अर्थ चुनिए: "To bury the hatchet"',
    ['To hide a crime weapon', 'To end a quarrel and make peace', 'To start a bitter feud', 'To abandon a difficult job'],
    ['अपराध का हथियार छिपाना', 'झगड़ा समाप्त कर शांति स्थापित करना', 'कड़वी दुश्मनी शुरू करना', 'कठिन कार्य छोड़ना'], 1,
    '"Bury the hatchet" means to reconcile and settle past enmity.',
    '"Bury the hatchet" का अर्थ पुरानी दुश्मनी भुलाकर सुलह कर लेना है।',
    'Hatchet (axe) buried in the ground = truce/peace.'
  ],
  [
    'pyq_e_035', 'Idioms & Phrases', 'english__vocabulary__idioms', 'tier1', 'medium', 'SSC CGL 2022 Tier-I PYQ',
    'Select the meaning of the idiom: "To bite the bullet"',
    'मुहावरे का सही अर्थ चुनिए: "To bite the bullet"',
    ['To face a painful or difficult situation with courage', 'To act recklessly in anger', 'To eat hastily before battle', 'To surrender without resistance'],
    ['कठिन या कष्टदायक परिस्थिति का साहसपूर्वक सामना करना', 'क्रोध में लापरवाही से कार्य करना', 'जल्दबाजी में खाना', 'बिना विरोध समर्पण करना'], 0,
    '"Bite the bullet" means accepting an unavoidable, unpleasant task bravely.',
    '"Bite the bullet" का अर्थ कठिन स्थिति को साहसपूर्वक स्वीकार करना है।',
    'Historical origin: wounded soldiers biting a lead bullet during surgery.'
  ],
  [
    'pyq_e_036', 'Idioms & Phrases', 'english__vocabulary__idioms', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Select the meaning of the idiom: "A bone of contention"',
    'मुहावरे का सही अर्थ चुनिए: "A bone of contention"',
    ['A source of constant joy', 'A subject of dispute or disagreement', 'A weak physical point', 'A forgotten ancient custom'],
    ['निरंतर खुशी का स्रोत', 'विवाद या झगड़े का कारण', 'शारीरिक कमजोरी', 'भूली हुई प्राचीन प्रथा'], 1,
    '"A bone of contention" (like "apple of discord") means the cause of a quarrel or dispute.',
    '"A bone of contention" का अर्थ झगड़े या विवाद की जड़ होता है।',
    'Bone of contention = Apple of discord.'
  ],
  [
    'pyq_e_037', 'Idioms & Phrases', 'english__vocabulary__idioms', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'Select the meaning of the idiom: "To throw down the gauntlet"',
    'मुहावरे का सही अर्थ चुनिए: "To throw down the gauntlet"',
    ['To accept defeat gracefully', 'To issue a formal challenge', 'To discard old traditions', 'To offer financial help'],
    ['विनम्रता से हार मानना', 'औपचारिक चुनौती देना', 'पुरानी परंपराएँ त्यागना', 'वित्तीय सहायता देना'], 1,
    'In medieval chivalry, throwing down an armoured glove (gauntlet) signified challenging someone to a duel.',
    '"Throw down the gauntlet" का अर्थ किसी को खुली चुनौती देना है।',
    'Throw down the gauntlet = challenge; pick up the gauntlet = accept the challenge.'
  ],
  [
    'pyq_e_038', 'Idioms & Phrases', 'english__vocabulary__idioms', 'tier2', 'hard', 'SSC CGL 2024 Tier-II PYQ',
    'Select the meaning of the idiom: "To rest on one’s laurels"',
    'मुहावरे का सही अर्थ चुनिए: "To rest on one’s laurels"',
    ['To become complacent due to past achievements', 'To retire permanently due to illness', 'To work even harder after winning', 'To honour a departed leader'],
    ['पिछली सफलताओं से संतुष्ट होकर प्रयास बंद कर देना', 'बीमारी से सेवानिवृत्त होना', 'जीतने के बाद और मेहनत करना', 'दिवंगत नेता का सम्मान करना'], 0,
    '"Rest on one’s laurels" means relying on past glory instead of continuing to strive.',
    'पिछली उपलब्धियों पर ही संतुष्ट होकर आगे प्रयास न करना।',
    'Laurels = victory wreath.'
  ],

  // --- SPELLING CORRECTION (12 -> 50 total) ---
  [
    'pyq_e_039', 'Spelling Correction', 'english__vocabulary__spelling', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Select the CORRECTLY spelt word:',
    'सही वर्तनी (Correctly spelt) वाला शब्द चुनिए:',
    ['Accomodation', 'Acommodation', 'Accommodation', 'Acomodation'],
    ['Accomodation', 'Acommodation', 'Accommodation', 'Acomodation'], 2,
    'Accommodation has DOUBLE "c" and DOUBLE "m": A-c-c-o-m-m-o-d-a-t-i-o-n.',
    'सही वर्तनी Accommodation है (दो c और दो m)।',
    'Trick: Accommodation has room for 2 C’s and 2 M’s!'
  ],
  [
    'pyq_e_040', 'Spelling Correction', 'english__vocabulary__spelling', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Select the CORRECTLY spelt word:',
    'सही वर्तनी वाला शब्द चुनिए:',
    ['Embarass', 'Embarrass', 'Embarras', 'Imbarrass'],
    ['Embarass', 'Embarrass', 'Embarras', 'Imbarrass'], 1,
    'Embarrass has DOUBLE "r" and DOUBLE "s": E-m-b-a-r-r-a-s-s.',
    'सही वर्तनी Embarrass है (दो r और दो s)।',
    '2 R’s (Really Red) + 2 S’s (So Shy) = Embarrass.'
  ],
  [
    'pyq_e_041', 'Spelling Correction', 'english__vocabulary__spelling', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Select the CORRECTLY spelt word:',
    'सही वर्तनी वाला शब्द चुनिए:',
    ['Millenium', 'Milenium', 'Millennium', 'Milennium'],
    ['Millenium', 'Milenium', 'Millennium', 'Milennium'], 2,
    'Millennium has DOUBLE "l" and DOUBLE "n": M-i-l-l-e-n-n-i-u-m.',
    'सही वर्तनी Millennium है (दो l और दो n)।',
    'Mille (1000, double l) + Annus (year, double n) = Millennium.'
  ],
  [
    'pyq_e_042', 'Spelling Correction', 'english__vocabulary__spelling', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Select the CORRECTLY spelt word:',
    'सही वर्तनी वाला शब्द चुनिए:',
    ['Bureucracy', 'Bureaucracy', 'Bureacracy', 'Burocracy'],
    ['Bureucracy', 'Bureaucracy', 'Bureacracy', 'Burocracy'], 1,
    'Bureaucracy = Bureau + cracy (B-u-r-e-a-u-c-r-a-c-y).',
    'सही वर्तनी Bureaucracy है (Bureau + cracy)।',
    'Remember "eau" inside Bureau + cracy.'
  ],
  [
    'pyq_e_043', 'Spelling Correction', 'english__vocabulary__spelling', 'tier1', 'easy', 'SSC CGL 2022 Tier-I PYQ',
    'Select the CORRECTLY spelt word:',
    'सही वर्तनी वाला शब्द चुनिए:',
    ['Maintainance', 'Maintanance', 'Maintenance', 'Maintenence'],
    ['Maintainance', 'Maintanance', 'Maintenance', 'Maintenence'], 2,
    'Even though the verb is "maintain", the noun is spelt M-a-i-n-t-e-n-a-n-c-e (with "ten", not "tain").',
    'सही वर्तनी Maintenance है (main + ten + ance)।',
    'Main + TEN + ance (never "tain"!).'
  ],
  [
    'pyq_e_044', 'Spelling Correction', 'english__vocabulary__spelling', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Select the CORRECTLY spelt word:',
    'सही वर्तनी वाला शब्द चुनिए:',
    ['Conscientious', 'Consientious', 'Conscientous', 'Conscentious'],
    ['Conscientious', 'Consientious', 'Conscientous', 'Conscentious'], 0,
    'Conscientious = Con + science (drop e -> tious) => C-o-n-s-c-i-e-n-t-i-o-u-s.',
    'सही वर्तनी Conscientious है।',
    'Contains "science" stem: Con-scien-tious.'
  ],
  [
    'pyq_e_045', 'Spelling Correction', 'english__vocabulary__spelling', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Select the INCORRECTLY spelt word:',
    'गलत वर्तनी (Incorrectly spelt) वाला शब्द चुनिए:',
    ['Committee', 'Lieutenant', 'Occurence', 'Vacuum'],
    ['Committee', 'Lieutenant', 'Occurence', 'Vacuum'], 2,
    'The correct spelling is "Occurrence" (double "c" and double "r"). Committee, Lieutenant, and Vacuum are correctly spelt.',
    '"Occurence" गलत है; सही वर्तनी Occurrence (दो c, दो r) होती है।',
    'Occur + r + ence = Occurrence.'
  ],
  [
    'pyq_e_046', 'Spelling Correction', 'english__vocabulary__spelling', 'tier2', 'hard', 'SSC CGL 2023 Tier-II PYQ',
    'Select the CORRECTLY spelt word:',
    'सही वर्तनी वाला शब्द चुनिए:',
    ['Mischeivous', 'Mischievous', 'Mischievious', 'Mischevious'],
    ['Mischeivous', 'Mischievous', 'Mischievious', 'Mischevious'], 1,
    'Mischievous has NO "i" after "v" (3 syllables: mis-chie-vous).',
    'सही वर्तनी Mischievous है (v के बाद i नहीं होता)।',
    'Mis-chief -> drop f, add -vous = Mischievous.'
  ],
  [
    'pyq_e_047', 'Homonyms', 'english__vocabulary__homonyms', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'Choose the correct pair of words to fill the blanks: The new policy will _______ urban commuters, and its positive _______ will be visible within months.',
    'रिक्त स्थानों के लिए सही शब्द युग्म चुनिए: The new policy will _______ urban commuters, and its positive _______ will be visible within months.',
    ['affect, effect', 'effect, affect', 'affect, affect', 'effect, effect'],
    ['affect, effect', 'effect, affect', 'affect, affect', 'effect, effect'], 0,
    'Affect is normally a verb (to influence); Effect is normally a noun (result/impact).',
    'Affect क्रिया (प्रभावित करना) है और Effect संज्ञा (प्रभाव/परिणाम) है।',
    'RAVEN trick: Remember Affect Verb, Effect Noun!'
  ],
  [
    'pyq_e_048', 'Homonyms', 'english__vocabulary__homonyms', 'tier2', 'medium', 'SSC CGL 2024 Tier-II PYQ',
    'Choose the correct word: The judge advised the witness to stick to the facts and avoid making any _______ remarks.',
    'सही शब्द चुनिए: The judge advised the witness to stick to the facts and avoid making any _______ remarks.',
    ['illicit', 'elicit', 'allude', 'elude'],
    ['illicit (अवैध)', 'elicit (निकलवाना)', 'allude (संकेत करना)', 'elude (बच निकलना)'], 0,
    'Illicit (adjective) means unlawful/forbidden; Elicit (verb) means to draw out a response. An adjective is needed before "remarks".',
    'Illicit (विशेषण = अवैध/अनुचित) यहाँ "remarks" से पहले उपयुक्त है।',
    'Illicit = illegal (adj); Elicit = extract (verb).'
  ],
  [
    'pyq_e_049', 'Synonyms', 'english__vocabulary__vocab', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Select the most appropriate SYNONYM of the given word: INDOLENT',
    'दिए गए शब्द का सबसे उपयुक्त पर्यायवाची चुनिए: INDOLENT',
    ['Lazy', 'Diligent', 'Energetic', 'Alert'],
    ['आलसी (Lazy)', 'परिश्रमी (Diligent)', 'ऊर्जावान (Energetic)', 'सतर्क (Alert)'], 0,
    'Indolent means wanting to avoid activity or exertion — Lazy / Slothful / Lethargic.',
    'Indolent का अर्थ आलसी या सुस्त (Lazy) होता है।',
    'Diligent, Energetic, Alert are all antonyms -> Lazy.'
  ],
  [
    'pyq_e_050', 'Antonyms', 'english__vocabulary__vocab', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Select the most appropriate ANTONYM of the given word: MITIGATE',
    'दिए गए शब्द का सबसे उपयुक्त विलोम चुनिए: MITIGATE',
    ['Alleviate', 'Aggravate', 'Lessen', 'Assuage'],
    ['कम करना (Alleviate)', 'बढ़ाना/बिगाड़ना (Aggravate)', 'घटाना (Lessen)', 'शांत करना (Assuage)'], 1,
    'Mitigate means to make less severe or painful; its antonym is Aggravate / Intensify.',
    'Mitigate (कम करना) का विलोम Aggravate (और बिगाड़ना) है।',
    'Alleviate, Lessen, Assuage are all synonyms of Mitigate.'
  ],
];

export const SSC_PYQ_ENGLISH_A: PyqQuestionSeed[] = hydratePyqTuples('english', ENGLISH_PART_A);
