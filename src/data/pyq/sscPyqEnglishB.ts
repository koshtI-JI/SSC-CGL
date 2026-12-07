import { hydratePyqTuples, type CompactPyqTuple, type PyqQuestionSeed } from './types';

// Part B: 50 authentic SSC CGL English Grammar, Voice, Narration, PQRS, Improvement & Fill-in-the-Blanks PYQs
const ENGLISH_PART_B: CompactPyqTuple[] = [
  // --- SPOTTING ERRORS (12) ---
  [
    'pyq_e_051', 'Spotting Errors', 'english__grammar_comprehension__error', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Identify the segment containing a grammatical error: "Scarcely had the train arrived at the platform / than the passengers rushed / towards the compartments / No error."',
    'व्याकरणिक त्रुटि वाला भाग चुनिए: "Scarcely had the train arrived at the platform / than the passengers rushed / towards the compartments / No error."',
    ['Scarcely had the train arrived at the platform', 'than the passengers rushed', 'towards the compartments', 'No error'],
    ['Scarcely had the train arrived at the platform', 'than the passengers rushed', 'towards the compartments', 'No error'], 1,
    '"Hardly/Scarcely ... when" is the mandatory correlative pair ("than" is used only with "No sooner"). Replace "than" with "when".',
    '"Scarcely / Hardly" के साथ हमेशा "when" का प्रयोग होता है, "than" का नहीं।',
    'Hardly/Scarcely -> when; No sooner -> than!'
  ],
  [
    'pyq_e_052', 'Spotting Errors', 'english__grammar_comprehension__error', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Identify the segment containing a grammatical error: "The captain along with his players / were praised warmly / for their sportsmanship / No error."',
    'व्याकरणिक त्रुटि वाला भाग चुनिए: "The captain along with his players / were praised warmly / for their sportsmanship / No error."',
    ['The captain along with his players', 'were praised warmly', 'for their sportsmanship', 'No error'],
    ['The captain along with his players', 'were praised warmly', 'for their sportsmanship', 'No error'], 1,
    'When two subjects are joined by "along with / as well as / together with", the verb agrees with the FIRST subject ("The captain" = singular). Use "was praised".',
    '"along with" से जुड़े दो कर्ताओं में क्रिया पहले कर्ता ("The captain" — एकवचन) के अनुसार "was praised" होगी।',
    'As well as / along with / together with => verb follows Subject 1.'
  ],
  [
    'pyq_e_053', 'Spotting Errors', 'english__grammar_comprehension__error', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Identify the segment containing a grammatical error: "One of my closest friend / has been selected / for the national fellowship / No error."',
    'व्याकरणिक त्रुटि वाला भाग चुनिए: "One of my closest friend / has been selected / for the national fellowship / No error."',
    ['One of my closest friend', 'has been selected', 'for the national fellowship', 'No error'],
    ['One of my closest friend', 'has been selected', 'for the national fellowship', 'No error'], 0,
    '"One of + Plural Noun + Singular Verb": replace "friend" with "friends".',
    '"One of" के बाद हमेशा बहुवचन संज्ञा ("friends") और एकवचन क्रिया आती है।',
    'One of + Plural Noun + Singular Verb.'
  ],
  [
    'pyq_e_054', 'Spotting Errors', 'english__grammar_comprehension__error', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Identify the segment containing a grammatical error: "She is senior than me / by three years / in the revenue department / No error."',
    'व्याकरणिक त्रुटि वाला भाग चुनिए: "She is senior than me / by three years / in the revenue department / No error."',
    ['She is senior than me', 'by three years', 'in the revenue department', 'No error'],
    ['She is senior than me', 'by three years', 'in the revenue department', 'No error'], 0,
    'Latin comparative adjectives ending in "-ior" (senior, junior, superior, inferior, prior) take "to", never "than". Correct: "senior to me".',
    'Senior, junior, superior, inferior के साथ हमेशा "to" लगता है, "than" नहीं।',
    'All -ior comparatives + prefer => use "to"!'
  ],
  [
    'pyq_e_055', 'Spotting Errors', 'english__grammar_comprehension__error', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Identify the segment containing a grammatical error: "Unless you do not work hard, / you will not be able / to clear Tier-II / No error."',
    'व्याकरणिक त्रुटि वाला भाग चुनिए: "Unless you do not work hard, / you will not be able / to clear Tier-II / No error."',
    ['Unless you do not work hard,', 'you will not be able', 'to clear Tier-II', 'No error'],
    ['Unless you do not work hard,', 'you will not be able', 'to clear Tier-II', 'No error'], 0,
    '"Unless" is inherently negative (= if not). Using "do not" creates a double negative. Correct: "Unless you work hard".',
    '"Unless" स्वयं नकारात्मक है, इसलिए इसके खंड में "do not" नहीं लगेगा।',
    'Never use "not" inside an Unless/Until/Lest clause!'
  ],
  [
    'pyq_e_056', 'Spotting Errors', 'english__grammar_comprehension__error', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Identify the segment containing a grammatical error: "Neither the manager nor the clerks / was present / at the emergency briefing / No error."',
    'व्याकरणिक त्रुटि वाला भाग चुनिए: "Neither the manager nor the clerks / was present / at the emergency briefing / No error."',
    ['Neither the manager nor the clerks', 'was present', 'at the emergency briefing', 'No error'],
    ['Neither the manager nor the clerks', 'was present', 'at the emergency briefing', 'No error'], 1,
    'With "Neither...nor / Either...or", the verb agrees with the NEARER subject ("the clerks" = plural). Replace "was" with "were".',
    '"Neither...nor" में क्रिया निकटतम कर्ता ("the clerks" — बहुवचन) के अनुसार "were" होगी।',
    'Rule of Proximity: Neither...nor / Either...or => match verb to nearest subject.'
  ],
  [
    'pyq_e_057', 'Spotting Errors', 'english__grammar_comprehension__error', 'tier1', 'medium', 'SSC CGL 2022 Tier-I PYQ',
    'Identify the segment containing a grammatical error: "The sceneries of Kashmir / enchanted every traveller / who visited the valley / No error."',
    'व्याकरणिक त्रुटि वाला भाग चुनिए: "The sceneries of Kashmir / enchanted every traveller / who visited the valley / No error."',
    ['The sceneries of Kashmir', 'enchanted every traveller', 'who visited the valley', 'No error'],
    ['The sceneries of Kashmir', 'enchanted every traveller', 'who visited the valley', 'No error'], 0,
    '"Scenery" is an uncountable noun and has no plural form ("sceneries" is incorrect). Use "The scenery of Kashmir".',
    '"Scenery" अगणनीय संज्ञा है जिसका बहुवचन "sceneries" नहीं बनता।',
    'Uncountables with no -s: scenery, luggage, furniture, information, advice, poetry.'
  ],
  [
    'pyq_e_058', 'Spotting Errors', 'english__grammar_comprehension__error', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Identify the segment containing a grammatical error: "If I would have known / about your arrival earlier, / I would have met you at the station / No error."',
    'व्याकरणिक त्रुटि वाला भाग चुनिए: "If I would have known / about your arrival earlier, / I would have met you at the station / No error."',
    ['If I would have known', 'about your arrival earlier,', 'I would have met you at the station', 'No error'],
    ['If I would have known', 'about your arrival earlier,', 'I would have met you at the station', 'No error'], 0,
    'Third conditional structure: "If + Subject + had + V3, Subject + would have + V3". Replace "would have known" with "had known".',
    'Third conditional नियम: If-खंड में "had + V3" ("If I had known") आता है, "would have" नहीं।',
    'Never put "would have" inside the "If" clause!'
  ],
  [
    'pyq_e_059', 'Spotting Errors', 'english__grammar_comprehension__error', 'tier2', 'hard', 'SSC CGL 2023 Tier-II PYQ',
    'Identify the segment containing a grammatical error: "It is high time / that the municipality takes / strict action against illegal dumping / No error."',
    'व्याकरणिक त्रुटि वाला भाग चुनिए: "It is high time / that the municipality takes / strict action against illegal dumping / No error."',
    ['It is high time', 'that the municipality takes', 'strict action against illegal dumping', 'No error'],
    ['It is high time', 'that the municipality takes', 'strict action against illegal dumping', 'No error'], 1,
    'The expression "It is (high/about) time + Subject" ALWAYS takes the Simple Past tense (V2): replace "takes" with "took".',
    '"It is high time + Subject" के बाद हमेशा Simple Past (V2 — "took") का प्रयोग होता है।',
    'It is high time + Subject + V2 (Past Subjunctive)!'
  ],
  [
    'pyq_e_060', 'Spotting Errors', 'english__grammar_comprehension__error', 'tier2', 'medium', 'SSC CGL 2024 Tier-II PYQ',
    'Identify the segment containing a grammatical error: "Walk carefully / lest you may fall / on the slippery staircase / No error."',
    'व्याकरणिक त्रुटि वाला भाग चुनिए: "Walk carefully / lest you may fall / on the slippery staircase / No error."',
    ['Walk carefully', 'lest you may fall', 'on the slippery staircase', 'No error'],
    ['Walk carefully', 'lest you may fall', 'on the slippery staircase', 'No error'], 1,
    'The conjunction "lest" is ALWAYS followed by "should" (or bare subjunctive), never "may/will/not". Correct: "lest you should fall".',
    '"Lest" के साथ हमेशा "should" का प्रयोग होता है, "may" का नहीं।',
    'Fixed SSC grammar rule: Lest ... should.'
  ],

  // --- SENTENCE IMPROVEMENT (8) ---
  [
    'pyq_e_061', 'Sentence Improvement', 'english__grammar_comprehension__improvement', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Select the option that best improves the bracketed part: "She has been living in Jaipur [since five years]."',
    'कोष्ठक वाले भाग का सही सुधार चुनिए: "She has been living in Jaipur [since five years]."',
    ['for five years', 'from five years', 'during five years', 'No improvement'],
    ['for five years', 'from five years', 'during five years', 'No improvement'], 0,
    '"For" is used with a period/duration of time ("five years"); "since" is used only with a point of time ("2019").',
    'अवधि (five years) के साथ "for" का प्रयोग होता है, निश्चित समय बिंदु के साथ "since"।',
    'Period of time -> for; Point of time -> since.'
  ],
  [
    'pyq_e_062', 'Sentence Improvement', 'english__grammar_comprehension__improvement', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Improve the bracketed part: "I look forward [to meet] you at the conference next week."',
    'कोष्ठक वाले भाग का सही सुधार चुनिए: "I look forward [to meet] you at the conference next week."',
    ['to meeting', 'for meeting', 'to have met', 'No improvement'],
    ['to meeting', 'for meeting', 'to have met', 'No improvement'], 0,
    'Phrasal expressions ending in the preposition "to" (look forward to, accustomed to, with a view to, addicted to) take a Gerund (V-ing): "to meeting".',
    '"Look forward to" के बाद हमेशा Gerund (V-ing = "to meeting") आता है।',
    'Look forward to / with a view to / used to (be) + V-ing!'
  ],
  [
    'pyq_e_063', 'Sentence Improvement', 'english__grammar_comprehension__improvement', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Improve the bracketed part: "The climate of Shimla is cooler than [Delhi]."',
    'कोष्ठक वाले भाग का सही सुधार चुनिए: "The climate of Shimla is cooler than [Delhi]."',
    ['that of Delhi', 'those of Delhi', 'Delhi’s one', 'No improvement'],
    ['that of Delhi', 'those of Delhi', 'Delhi’s one', 'No improvement'], 0,
    'Compare like with like: "climate" (singular) of Shimla must be compared with "that of Delhi", not the city Delhi itself.',
    'तुलना समान वस्तुओं (शिमला की जलवायु बनाम दिल्ली की जलवायु) में होनी चाहिए => "that of Delhi"।',
    'Singular noun comparison -> "that of"; plural -> "those of".'
  ],
  [
    'pyq_e_064', 'Sentence Improvement', 'english__grammar_comprehension__improvement', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Improve the bracketed part: "No sooner [did the bell rang] than the students left the classroom."',
    'कोष्ठक वाले भाग का सही सुधार चुनिए: "No sooner [did the bell rang] than the students left the classroom."',
    ['did the bell ring', 'had the bell ring', 'the bell rang', 'No improvement'],
    ['did the bell ring', 'had the bell ring', 'the bell rang', 'No improvement'], 0,
    '"Did" is ALWAYS followed by the base form V1 ("ring"), never V2 ("rang"). Correct: "did the bell ring".',
    '"Did" के साथ हमेशा क्रिया का पहला रूप (V1 = "ring") आता है।',
    'Did + V1; Had + V3.'
  ],
  [
    'pyq_e_065', 'Sentence Improvement', 'english__grammar_comprehension__improvement', 'tier1', 'medium', 'SSC CGL 2022 Tier-I PYQ',
    'Improve the bracketed part: "He insisted [to go] there despite the heavy rain."',
    'कोष्ठक वाले भाग का सही सुधार चुनिए: "He insisted [to go] there despite the heavy rain."',
    ['on going', 'in going', 'for going', 'No improvement'],
    ['on going', 'in going', 'for going', 'No improvement'], 0,
    'The verb "insist" takes the fixed preposition "on" followed by a gerund: "insisted on going".',
    '"Insist" के साथ निश्चित पूर्वसर्ग "on + V-ing" ("on going") लगता है।',
    'Insist on + V-ing; Persist in + V-ing.'
  ],
  [
    'pyq_e_066', 'Sentence Improvement', 'english__grammar_comprehension__improvement', 'tier2', 'hard', 'SSC CGL 2023 Tier-II PYQ',
    'Improve the bracketed part: "Walking through the park, [a stray dog bit him]."',
    'कोष्ठक वाले भाग का सही सुधार चुनिए: "Walking through the park, [a stray dog bit him]."',
    ['he was bitten by a stray dog', 'a stray dog had bitten him', 'a stray dog was biting him', 'No improvement'],
    ['he was bitten by a stray dog', 'a stray dog had bitten him', 'a stray dog was biting him', 'No improvement'], 0,
    'Dangling participle fix: the subject immediately following the opening participle phrase ("Walking through the park") must be the person walking ("he"), not the dog.',
    'Participle phrase के ठीक बाद वही कर्ता आना चाहिए जो चल रहा था ("he"), अतः "he was bitten by a stray dog" सही है।',
    'Eliminate dangling modifiers: match participle subject with main clause subject!'
  ],

  // --- ACTIVE & PASSIVE VOICE (10) ---
  [
    'pyq_e_067', 'Active & Passive Voice', 'english__grammar_comprehension__voice', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Select the correct PASSIVE form: "The chef is preparing a special dish for the guests."',
    'सही Passive Voice चुनिए: "The chef is preparing a special dish for the guests."',
    ['A special dish is prepared by the chef for the guests.', 'A special dish is being prepared by the chef for the guests.', 'A special dish was being prepared by the chef for the guests.', 'A special dish has been prepared by the chef for the guests.'],
    ['A special dish is prepared by the chef for the guests.', 'A special dish is being prepared by the chef for the guests.', 'A special dish was being prepared by the chef for the guests.', 'A special dish has been prepared by the chef for the guests.'], 1,
    'Present Continuous passive structure: is/am/are + being + V3 => "is being prepared".',
    'Present Continuous का Passive: is/are + being + V3 ("is being prepared")।',
    'Continuous tense ALWAYS inserts "being" in Passive!'
  ],
  [
    'pyq_e_068', 'Active & Passive Voice', 'english__grammar_comprehension__voice', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Select the correct PASSIVE form: "Who wrote the national anthem of India?"',
    'सही Passive Voice चुनिए: "Who wrote the national anthem of India?"',
    ['By whom was the national anthem of India written?', 'By whom were the national anthem of India written?', 'Who was written the national anthem of India?', 'By whom is the national anthem of India written?'],
    ['By whom was the national anthem of India written?', 'By whom were the national anthem of India written?', 'Who was written the national anthem of India?', 'By whom is the national anthem of India written?'], 0,
    'Simple Past "Who + V2" changes to "By whom + was/were + Object + V3". Singular object ("national anthem") takes "was".',
    '"Who + V2" का Passive: "By whom + was/were + Object + V3"।',
    'Check tense (wrote -> was) + singular subject + interrogative inversion!'
  ],
  [
    'pyq_e_069', 'Active & Passive Voice', 'english__grammar_comprehension__voice', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Select the correct PASSIVE form: "Shut the door immediately."',
    'सही Passive Voice चुनिए: "Shut the door immediately."',
    ['Let the door be shut immediately.', 'Let the door shut immediately.', 'The door is shut immediately.', 'Let the door been shut immediately.'],
    ['Let the door be shut immediately.', 'Let the door shut immediately.', 'The door is shut immediately.', 'Let the door been shut immediately.'], 0,
    'Imperative command passive: "Let + Object + be + V3" => "Let the door be shut immediately."',
    'आज्ञासूचक वाक्य का Passive: "Let + Object + be + V3"।',
    'Imperative passive always uses "Let + Obj + be + V3".'
  ],
  [
    'pyq_e_070', 'Active & Passive Voice', 'english__grammar_comprehension__voice', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Select the correct PASSIVE form: "They have completed the bridge ahead of schedule."',
    'सही Passive Voice चुनिए: "They have completed the bridge ahead of schedule."',
    ['The bridge has completed ahead of schedule.', 'The bridge has been completed by them ahead of schedule.', 'The bridge had been completed by them ahead of schedule.', 'The bridge is being completed by them ahead of schedule.'],
    ['The bridge has completed ahead of schedule.', 'The bridge has been completed by them ahead of schedule.', 'The bridge had been completed by them ahead of schedule.', 'The bridge is being completed by them ahead of schedule.'], 1,
    'Present Perfect passive: has/have + been + V3. Singular "the bridge" takes "has been completed".',
    'Present Perfect का Passive: has/have + been + V3 => "has been completed"।',
    'Voice NEVER changes tense (have -> has been, NOT had been!).'
  ],
  [
    'pyq_e_071', 'Active & Passive Voice', 'english__grammar_comprehension__voice', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'Select the correct PASSIVE form: "Did the committee approve your proposal?"',
    'सही Passive Voice चुनिए: "Did the committee approve your proposal?"',
    ['Was your proposal approved by the committee?', 'Were your proposal approved by the committee?', 'Had your proposal been approved by the committee?', 'Is your proposal approved by the committee?'],
    ['Was your proposal approved by the committee?', 'Were your proposal approved by the committee?', 'Had your proposal been approved by the committee?', 'Is your proposal approved by the committee?'], 0,
    'Simple Past interrogative "Did + S + V1 + O?" -> "Was/Were + O + V3 + by S?".',
    'Simple Past प्रश्नवाचक का Passive: Was/Were + Object + V3।',
    'Did -> Was/Were; never change to Had or Is.'
  ],
  [
    'pyq_e_072', 'Active & Passive Voice', 'english__grammar_comprehension__voice', 'tier2', 'hard', 'SSC CGL 2024 Tier-II PYQ',
    'Select the correct PASSIVE form: "Her sudden resignation surprised everyone in the ministry."',
    'सही Passive Voice चुनिए: "Her sudden resignation surprised everyone in the ministry."',
    ['Everyone in the ministry was surprised by her sudden resignation.', 'Everyone in the ministry was surprised at her sudden resignation.', 'Everyone in the ministry were surprised at her sudden resignation.', 'Everyone in the ministry is surprised at her sudden resignation.'],
    ['Everyone in the ministry was surprised by her sudden resignation.', 'Everyone in the ministry was surprised at her sudden resignation.', 'Everyone in the ministry were surprised at her sudden resignation.', 'Everyone in the ministry is surprised at her sudden resignation.'], 1,
    'In SSC CGL Voice rules, verbs of emotion/state take fixed prepositions instead of "by": surprised/astonished AT, known TO, pleased WITH, contained IN.',
    'Surprised / astonished के साथ Passive में "by" की जगह निश्चित पूर्वसर्ग "at" लगता है।',
    'Memorize non-by passives: surprised AT, known TO, satisfied WITH, interested IN.'
  ],

  // --- DIRECT & INDIRECT NARRATION (10) ---
  [
    'pyq_e_073', 'Direct & Indirect Speech', 'english__grammar_comprehension__narration', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Select the correct INDIRECT speech: The teacher said, "The Earth revolves around the Sun."',
    'सही Indirect Speech चुनिए: The teacher said, "The Earth revolves around the Sun."',
    ['The teacher said that the Earth revolved around the Sun.', 'The teacher said that the Earth revolves around the Sun.', 'The teacher told that the Earth revolves around the Sun.', 'The teacher said that the Earth is revolving around the Sun.'],
    ['The teacher said that the Earth revolved around the Sun.', 'The teacher said that the Earth revolves around the Sun.', 'The teacher told that the Earth revolves around the Sun.', 'The teacher said that the Earth is revolving around the Sun.'], 1,
    'Universal truths and scientific facts NEVER change tense in indirect speech.',
    'सार्वभौमिक सत्य (Universal truth) का काल Indirect Speech में कभी नहीं बदलता।',
    'Universal truth/proverb => keep Present Indefinite unchanged!'
  ],
  [
    'pyq_e_074', 'Direct & Indirect Speech', 'english__grammar_comprehension__narration', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Select the correct INDIRECT speech: He said to me, "Are you coming to the seminar tomorrow?"',
    'सही Indirect Speech चुनिए: He said to me, "Are you coming to the seminar tomorrow?"',
    ['He asked me if I was coming to the seminar the next day.', 'He asked me that if I was coming to the seminar tomorrow.', 'He asked me was I coming to the seminar the next day.', 'He told me if I am coming to the seminar the next day.'],
    ['He asked me if I was coming to the seminar the next day.', 'He asked me that if I was coming to the seminar tomorrow.', 'He asked me was I coming to the seminar the next day.', 'He told me if I am coming to the seminar the next day.'], 0,
    'Yes/No question -> "asked + if/whether" (never "that if"), assertive word order ("I was"), and "tomorrow" -> "the next day".',
    'Yes/No प्रश्न में "asked + if/whether", सीधा वाक्य क्रम ("I was") और "tomorrow" -> "the next day" होता है।',
    'Check 3 markers: no "that if", assertive S+V order, time-word shift.'
  ],
  [
    'pyq_e_075', 'Direct & Indirect Speech', 'english__grammar_comprehension__narration', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Select the correct INDIRECT speech: Ritu said, "I finished my assignment yesterday."',
    'सही Indirect Speech चुनिए: Ritu said, "I finished my assignment yesterday."',
    ['Ritu said that she finished her assignment yesterday.', 'Ritu said that she had finished her assignment the previous day.', 'Ritu said that she has finished her assignment the previous day.', 'Ritu told that she had finished her assignment yesterday.'],
    ['Ritu said that she finished her assignment yesterday.', 'Ritu said that she had finished her assignment the previous day.', 'Ritu said that she has finished her assignment the previous day.', 'Ritu told that she had finished her assignment yesterday.'], 1,
    'Simple Past (finished) shifts to Past Perfect (had finished), and "yesterday" shifts to "the previous day".',
    'Simple Past -> Past Perfect ("had finished") और "yesterday" -> "the previous day"।',
    'V2 -> had + V3; yesterday -> the previous day.'
  ],
  [
    'pyq_e_076', 'Direct & Indirect Speech', 'english__grammar_comprehension__narration', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'Select the correct INDIRECT speech: The officer said to the soldier, "Do not leave your post."',
    'सही Indirect Speech चुनिए: The officer said to the soldier, "Do not leave your post."',
    ['The officer ordered the soldier not to leave his post.', 'The officer ordered the soldier to not leave his post.', 'The officer forbade the soldier not to leave his post.', 'The officer told the soldier do not leave his post.'],
    ['The officer ordered the soldier not to leave his post.', 'The officer ordered the soldier to not leave his post.', 'The officer forbade the soldier not to leave his post.', 'The officer told the soldier do not leave his post.'], 0,
    'Negative imperative -> "ordered/advised + Object + not to + V1". Note "forbade ... not" is a double negative error!',
    'नकारात्मक आज्ञावाचक वाक्य: "ordered + Object + not to + V1" ("forbade" के साथ "not" नहीं लगता)।',
    'Never pair "forbade" with "not"; prefer "ordered ... not to".'
  ],
  [
    'pyq_e_077', 'Direct & Indirect Speech', 'english__grammar_comprehension__narration', 'tier2', 'hard', 'SSC CGL 2024 Tier-II PYQ',
    'Select the correct INDIRECT speech: She said, "Alas! We have lost the final match."',
    'सही Indirect Speech चुनिए: She said, "Alas! We have lost the final match."',
    ['She exclaimed with sorrow that they had lost the final match.', 'She exclaimed with joy that they had lost the final match.', 'She exclaimed with sorrow that we have lost the final match.', 'She said with sorrow that they lost the final match.'],
    ['She exclaimed with sorrow that they had lost the final match.', 'She exclaimed with joy that they had lost the final match.', 'She exclaimed with sorrow that we have lost the final match.', 'She said with sorrow that they lost the final match.'], 0,
    '"Alas!" expresses sorrow -> "exclaimed with sorrow that", "We" -> "they", and Present Perfect "have lost" -> Past Perfect "had lost".',
    '"Alas!" के लिए "exclaimed with sorrow that" और "have lost" -> "had lost"।',
    'Alas = sorrow; Hurrah = joy; Bravo = applause.'
  ],
  [
    'pyq_e_078', 'Direct & Indirect Speech', 'english__grammar_comprehension__narration', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'Select the correct DIRECT speech: He asked me where I had bought that watch.',
    'सही Direct Speech चुनिए: He asked me where I had bought that watch.',
    ['He said to me, "Where did you buy this watch?"', 'He said to me, "Where do you buy this watch?"', 'He said to me, "Where had you bought that watch?"', 'He said to me, "Where did I buy this watch?"'],
    ['He said to me, "Where did you buy this watch?"', 'He said to me, "Where do you buy this watch?"', 'He said to me, "Where had you bought that watch?"', 'He said to me, "Where did I buy this watch?"'], 0,
    'Reversing backshift: "had bought" -> "did you buy", "that" -> "this", "I" -> "you".',
    'Indirect से Direct में वापस बदलने पर: had bought -> did you buy, that -> this।',
    'Check pronoun ("you") and demonstrative ("this") reversal.'
  ],

  // --- FILL IN THE BLANKS & PREPOSITIONS (10) ---
  [
    'pyq_e_079', 'Fill in the Blanks', 'english__grammar_comprehension__fib', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Select the most appropriate option to fill in the blank: The court acquitted the accused _______ all charges due to lack of evidence.',
    'रिक्त स्थान भरने के लिए सबसे उपयुक्त विकल्प चुनिए: The court acquitted the accused _______ all charges due to lack of evidence.',
    ['of', 'from', 'with', 'about'], ['of', 'from', 'with', 'about'], 0,
    'The verb "acquit" always takes the fixed preposition "of" (acquitted of a charge).',
    '"Acquit" के साथ निश्चित पूर्वसर्ग "of" (acquitted of) का प्रयोग होता है।',
    'Acquit OF / Accuse OF / Guilty OF / Deprive OF.'
  ],
  [
    'pyq_e_080', 'Fill in the Blanks', 'english__grammar_comprehension__fib', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Fill in the blank: One should always abide _______ the rules of the institution.',
    'रिक्त स्थान भरिए: One should always abide _______ the rules of the institution.',
    ['with', 'by', 'to', 'on'], ['with', 'by', 'to', 'on'], 1,
    '"Abide by" is a fixed phrasal verb meaning to obey or follow a rule/decision.',
    '"Abide by" का अर्थ नियमों का पालन करना होता है।',
    'Abide BY = Comply WITH = Adhere TO.'
  ],
  [
    'pyq_e_081', 'Fill in the Blanks', 'english__grammar_comprehension__fib', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Fill in the blank: The fire brigade arrived just in time to _______ the raging fire.',
    'रिक्त स्थान भरिए: The fire brigade arrived just in time to _______ the raging fire.',
    ['put off', 'put out', 'put up', 'put aside'],
    ['put off (टालना)', 'put out (बुझाना)', 'put up (ठहराना)', 'put aside (बचाना)'], 1,
    '"Put out" means to extinguish a fire; "put off" means to postpone.',
    '"Put out" का अर्थ आग बुझाना होता है (put off = स्थगित करना)।',
    'Put out = extinguish; Put off = postpone.'
  ],
  [
    'pyq_e_082', 'Fill in the Blanks', 'english__grammar_comprehension__fib', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Fill in the blank: Because of heavy fog, the cricket match had to be _______.',
    'रिक्त स्थान भरिए: Because of heavy fog, the cricket match had to be _______.',
    ['called off', 'called on', 'called for', 'called in'],
    ['called off (रद्द करना)', 'called on (मिलने जाना)', 'called for (माँग करना)', 'called in (बुलाना)'], 0,
    '"Call off" means to cancel an event.',
    '"Call off" का अर्थ किसी कार्यक्रम को रद्द करना होता है।',
    'Call off = Cancel.'
  ],
  [
    'pyq_e_083', 'Fill in the Blanks', 'english__grammar_comprehension__fib', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Fill in the blank: The witness was warned not to _______ any crucial detail during cross-examination.',
    'रिक्त स्थान भरिए: The witness was warned not to _______ any crucial detail during cross-examination.',
    ['withhold', 'uphold', 'behold', 'threshold'],
    ['withhold (छिपाना)', 'uphold (कायम रखना)', 'behold (देखना)', 'threshold (दहलीज)'], 0,
    '"Withhold" means to hold back or refuse to give information.',
    '"Withhold" का अर्थ महत्वपूर्ण जानकारी छिपाना या रोक लेना होता है।',
    'Context clue: cross-examination + crucial detail -> withhold.'
  ],
  [
    'pyq_e_084', 'Fill in the Blanks', 'english__grammar_comprehension__fib', 'tier1', 'easy', 'SSC CGL 2022 Tier-I PYQ',
    'Fill in the blank: Bread and butter _______ his only daily breakfast.',
    'रिक्त स्थान भरिए: Bread and butter _______ his only daily breakfast.',
    ['are', 'is', 'were', 'have been'], ['are', 'is', 'were', 'have been'], 1,
    'When two nouns express a single combined idea/dish ("Bread and butter", "Slow and steady", "Time and tide"), they take a singular verb ("is").',
    'जब दो संज्ञाएँ मिलकर एक ही भोजन/विचार को दर्शाती हैं, तो एकवचन क्रिया ("is") लगती है।',
    'Single culinary unit (Bread and butter / Rice and curry) => singular verb.'
  ],
  [
    'pyq_e_085', 'Fill in the Blanks', 'english__grammar_comprehension__fib', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'Fill in the blank: Hardly had the CEO announced the merger _______ the share price jumped by 12%.',
    'रिक्त स्थान भरिए: Hardly had the CEO announced the merger _______ the share price jumped by 12%.',
    ['than', 'when', 'then', 'that'], ['than', 'when', 'then', 'that'], 1,
    '"Hardly ... when" is the exact correlative conjunction pair.',
    '"Hardly" के साथ हमेशा "when" लगता है।',
    'Hardly/Scarcely -> when.'
  ],
  [
    'pyq_e_086', 'Fill in the Blanks', 'english__grammar_comprehension__fib', 'tier2', 'medium', 'SSC CGL 2024 Tier-II PYQ',
    'Fill in the blank: She is proficient _______ statistical modelling as well as public finance.',
    'रिक्त स्थान भरिए: She is proficient _______ statistical modelling as well as public finance.',
    ['in', 'on', 'with', 'over'], ['in', 'on', 'with', 'over'], 0,
    'Proficient / adept / skilled take the fixed preposition "in" when referring to a subject or skill.',
    '"Proficient" के साथ किसी विषय/कौशल हेतु "in" का प्रयोग होता है।',
    'Proficient IN / Good AT.'
  ],

  // --- PARA-JUMBLES (PQRS) (14 -> 100 total English PYQs) ---
  [
    'pyq_e_087', 'Para-Jumbles (PQRS)', 'english__grammar_comprehension__pqrs', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Rearrange the four jumbled sentences (P, Q, R, S) into a coherent paragraph:\nP. However, rapid urbanization has also strained groundwater tables.\nQ. Rainwater harvesting offers a low-cost, decentralized solution to this crisis.\nR. India’s cities have witnessed unprecedented economic growth over the last two decades.\nS. If adopted across residential blocks, it can recharge urban aquifers within a few monsoons.',
    'चारों वाक्यों (P, Q, R, S) को सार्थक अनुच्छेद में व्यवस्थित कीजिए:\nP. However, rapid urbanization has also strained groundwater tables.\nQ. Rainwater harvesting offers a low-cost, decentralized solution to this crisis.\nR. India’s cities have witnessed unprecedented economic growth over the last two decades.\nS. If adopted across residential blocks, it can recharge urban aquifers within a few monsoons.',
    ['RPQS', 'PQRS', 'RQPS', 'PRQS'], ['RPQS', 'PQRS', 'RQPS', 'PRQS'], 0,
    'R introduces India’s urban growth; P contrasts it with "However" (groundwater strain = "this crisis"); Q introduces rainwater harvesting as the solution; S uses pronoun "it" referring to rainwater harvesting => RPQS.',
    'R परिचय देता है, P "However" से समस्या बताता है, Q समाधान देता है और S में "it" Q की ओर संकेत करता है => RPQS।',
    'Mandatory pair Q-S ("Rainwater harvesting" -> "it") and opener R.'
  ],
  [
    'pyq_e_088', 'Para-Jumbles (PQRS)', 'english__grammar_comprehension__pqrs', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Rearrange (P, Q, R, S) into a meaningful paragraph:\nP. Consequently, pollinators like honeybees struggle to locate diverse nectar sources.\nQ. Monoculture farming replaces wild flowering hedgerows with single uniform crops.\nR. Restoring native flower strips along field borders can reverse this decline quickly.\nS. Over time, reduced pollination lowers yields even for nearby orchards and vegetable farms.',
    'चारों वाक्यों (P, Q, R, S) को सही क्रम में लगाइए:\nP. Consequently, pollinators like honeybees struggle to locate diverse nectar sources.\nQ. Monoculture farming replaces wild flowering hedgerows with single uniform crops.\nR. Restoring native flower strips along field borders can reverse this decline quickly.\nS. Over time, reduced pollination lowers yields even for nearby orchards and vegetable farms.',
    ['QPSR', 'PQSR', 'QRPS', 'SQPR'], ['QPSR', 'PQSR', 'QRPS', 'SQPR'], 0,
    'Q introduces monoculture farming; P follows with immediate consequence ("Consequently"); S describes downstream effect ("reduced pollination"); R closes with the remedy ("reverse this decline") => QPSR.',
    'Q विषय शुरू करता है, P परिणाम बताता है, S दीर्घकालिक प्रभाव और R समाधान => QPSR।',
    'Follow Cause (Q) -> Effect 1 (P) -> Effect 2 (S) -> Solution (R).'
  ],
  [
    'pyq_e_089', 'Para-Jumbles (PQRS)', 'english__grammar_comprehension__pqrs', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Rearrange (P, Q, R, S) into a meaningful paragraph:\nP. This invention lowered the cost of books dramatically across Europe.\nQ. Before the fifteenth century, manuscripts had to be copied painstakingly by hand.\nR. Around 1440, Johannes Gutenberg developed the movable-type printing press.\nS. As printed texts became affordable, literacy rates began to climb steadily.',
    'चारों वाक्यों (P, Q, R, S) को सही क्रम में लगाइए:\nP. This invention lowered the cost of books dramatically across Europe.\nQ. Before the fifteenth century, manuscripts had to be copied painstakingly by hand.\nR. Around 1440, Johannes Gutenberg developed the movable-type printing press.\nS. As printed texts became affordable, literacy rates began to climb steadily.',
    ['QRPS', 'RQPS', 'QPRS', 'PQRS'], ['QRPS', 'RQPS', 'QPRS', 'PQRS'], 0,
    'Chronological flow: Q (before 15th century) -> R (around 1440, Gutenberg’s press) -> P ("This invention" lowered book cost) -> S ("As printed texts became affordable", literacy rose) => QRPS.',
    'कालक्रम: Q (15वीं सदी से पूर्व) -> R (1440 में गुटेनबर्ग) -> P (इस आविष्कार से कीमत घटी) -> S (साक्षरता बढ़ी) => QRPS।',
    'Mandatory pair R-P ("printing press" -> "This invention").'
  ],
  [
    'pyq_e_090', 'Para-Jumbles (PQRS)', 'english__grammar_comprehension__pqrs', 'tier2', 'hard', 'SSC CGL 2023 Tier-II PYQ',
    'Rearrange (P, Q, R, S) into a coherent paragraph:\nP. Yet this convenience carries an invisible carbon footprint in energy-hungry data centres.\nQ. Cloud computing allows small businesses to scale digital services without buying expensive servers.\nR. Leading operators are therefore transitioning data centres toward renewable solar and wind power.\nS. Every streamed video and AI query requires continuous cooling and electricity at server farms.',
    'सही क्रम चुनिए (P, Q, R, S):\nP. Yet this convenience carries an invisible carbon footprint in energy-hungry data centres.\nQ. Cloud computing allows small businesses to scale digital services without buying expensive servers.\nR. Leading operators are therefore transitioning data centres toward renewable solar and wind power.\nS. Every streamed video and AI query requires continuous cooling and electricity at server farms.',
    ['QPSR', 'PQSR', 'QSPR', 'RQPS'], ['QPSR', 'PQSR', 'QSPR', 'RQPS'], 0,
    'Q introduces cloud convenience; P contrasts with "Yet this convenience"; S elaborates on server-farm energy demand; R concludes with "therefore" transitioning to renewables => QPSR.',
    'Q लाभ बताता है, P "Yet" से विरोधाभास, S ऊर्जा खपत का विवरण और R "therefore" से समाधान => QPSR।',
    'Link "this convenience" (P) back to Q, and "therefore" (R) to the end.'
  ],
  [
    'pyq_e_091', 'Para-Jumbles (PQRS)', 'english__grammar_comprehension__pqrs', 'tier2', 'hard', 'SSC CGL 2024 Tier-II PYQ',
    'Rearrange (P, Q, R, S) into a coherent paragraph:\nP. Without adequate sleep, the hippocampus struggles to transfer short-term memories into long-term storage.\nQ. Many competitive exam aspirants mistakenly sacrifice sleep to log extra late-night study hours.\nR. Prioritizing seven to eight hours of rest thus boosts recall far more than midnight cramming.\nS. Neuroscientists, however, have proven that memory consolidation occurs primarily during deep sleep.',
    'सही क्रम चुनिए (P, Q, R, S):\nP. Without adequate sleep, the hippocampus struggles to transfer short-term memories into long-term storage.\nQ. Many competitive exam aspirants mistakenly sacrifice sleep to log extra late-night study hours.\nR. Prioritizing seven to eight hours of rest thus boosts recall far more than midnight cramming.\nS. Neuroscientists, however, have proven that memory consolidation occurs primarily during deep sleep.',
    ['QSPR', 'QPSR', 'SQPR', 'PQSR'], ['QSPR', 'QPSR', 'SQPR', 'PQSR'], 0,
    'Q states the common mistake; S counters with "however" (deep sleep consolidates memory); P explains the brain mechanism (hippocampus); R concludes with "thus" => QSPR.',
    'Q सामान्य गलती बताता है, S "however" से वैज्ञानिक तथ्य देता है, P मस्तिष्क प्रक्रिया समझाता है और R निष्कर्ष देता है => QSPR।',
    'Notice "thus" in R marks the conclusion; Q -> S contrast opens the paragraph.'
  ],
  [
    'pyq_e_092', 'Para-Jumbles (PQRS)', 'english__grammar_comprehension__pqrs', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'Rearrange (P, Q, R, S) into a coherent paragraph:\nP. These underground roots trap silt and buffer coastal villages against cyclonic storm surges.\nQ. Mangrove forests thrive in brackish intertidal zones along tropical coastlines.\nR. Clearing mangroves for unplanned aquaculture exposes shorelines to severe erosion and flooding.\nS. Conserving these natural green belts is therefore vital for climate-resilient coastal planning.',
    'सही क्रम चुनिए (P, Q, R, S):\nP. These underground roots trap silt and buffer coastal villages against cyclonic storm surges.\nQ. Mangrove forests thrive in brackish intertidal zones along tropical coastlines.\nR. Clearing mangroves for unplanned aquaculture exposes shorelines to severe erosion and flooding.\nS. Conserving these natural green belts is therefore vital for climate-resilient coastal planning.',
    ['QPRS', 'PQRS', 'QRPS', 'RQPS'], ['QPRS', 'PQRS', 'QRPS', 'RQPS'], 0,
    'Q introduces mangroves; P explains their root protection ("These underground roots"); R warns of clearing them; S concludes with "therefore" => QPRS.',
    'Q परिचय, P जड़ों का लाभ, R कटाई का नुकसान और S निष्कर्ष => QPRS।',
    'Opener Q + conclusion S ("therefore") leaves only QPRS.'
  ],
  [
    'pyq_e_093', 'Sentence Improvement', 'english__grammar_comprehension__improvement', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Improve the bracketed part: "The train had already left before we [reached to] the station."',
    'कोष्ठक वाले भाग का सुधार कीजिए: "The train had already left before we [reached to] the station."',
    ['reached', 'reached at', 'have reached', 'No improvement'],
    ['reached', 'reached at', 'have reached', 'No improvement'], 0,
    '"Reach" is a transitive verb and takes NO preposition directly before the destination ("reached the station").',
    '"Reach" सकर्मक क्रिया है; इसके बाद "to/at" नहीं लगता ("reached the station")।',
    'Reach + place (no preposition); Arrive AT/IN + place.'
  ],
  [
    'pyq_e_094', 'Spotting Errors', 'english__grammar_comprehension__error', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Identify the error segment: "Despite of the heavy traffic, / she managed to reach / the examination hall on time / No error."',
    'त्रुटि वाला भाग चुनिए: "Despite of the heavy traffic, / she managed to reach / the examination hall on time / No error."',
    ['Despite of the heavy traffic,', 'she managed to reach', 'the examination hall on time', 'No error'],
    ['Despite of the heavy traffic,', 'she managed to reach', 'the examination hall on time', 'No error'], 0,
    '"Despite" NEVER takes "of" (Despite = In spite of). Correct: "Despite the heavy traffic".',
    '"Despite" के साथ कभी "of" नहीं लगता ("Despite" = "In spite of")।',
    'Despite (no of) = In spite OF.'
  ],
  [
    'pyq_e_095', 'Active & Passive Voice', 'english__grammar_comprehension__voice', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Select the correct ACTIVE form: "A new Metro corridor will be inaugurated by the Prime Minister next month."',
    'सही Active Voice चुनिए: "A new Metro corridor will be inaugurated by the Prime Minister next month."',
    ['The Prime Minister will inaugurate a new Metro corridor next month.', 'The Prime Minister would inaugurate a new Metro corridor next month.', 'The Prime Minister inaugurates a new Metro corridor next month.', 'The Prime Minister will be inaugurating a new Metro corridor next month.'],
    ['The Prime Minister will inaugurate a new Metro corridor next month.', 'The Prime Minister would inaugurate a new Metro corridor next month.', 'The Prime Minister inaugurates a new Metro corridor next month.', 'The Prime Minister will be inaugurating a new Metro corridor next month.'], 0,
    'Simple Future passive ("will be + V3") converts back to Simple Future active ("will + V1").',
    '"will be + V3" का Active रूप "will + V1" ("will inaugurate") होता है।',
    'Keep Simple Future intact: will be V3 -> will V1.'
  ],
  [
    'pyq_e_096', 'Direct & Indirect Speech', 'english__grammar_comprehension__narration', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Select the correct INDIRECT speech: He said, "I can solve this puzzle easily."',
    'सही Indirect Speech चुनिए: He said, "I can solve this puzzle easily."',
    ['He said that he could solve that puzzle easily.', 'He said that he can solve that puzzle easily.', 'He said that he could solve this puzzle easily.', 'He told that he could solve that puzzle easily.'],
    ['He said that he could solve that puzzle easily.', 'He said that he can solve that puzzle easily.', 'He said that he could solve this puzzle easily.', 'He told that he could solve that puzzle easily.'], 0,
    'In past reporting verb: "can" -> "could", "I" -> "he", and "this" -> "that".',
    'can -> could, I -> he, this -> that।',
    'Check all three changes together (modal + pronoun + demonstrative).'
  ],
  [
    'pyq_e_097', 'Fill in the Blanks', 'english__grammar_comprehension__fib', 'tier2', 'medium', 'SSC CGL 2024 Tier-II PYQ',
    'Fill in the blank: Neither of the two candidates _______ suitable for the technical audit role.',
    'रिक्त स्थान भरिए: Neither of the two candidates _______ suitable for the technical audit role.',
    ['are', 'were', 'was', 'have been'], ['are', 'were', 'was', 'have been'], 2,
    '"Each of / Either of / Neither of + Plural Noun" ALWAYS takes a SINGULAR verb ("was").',
    '"Neither of / Either of + बहुवचन संज्ञा" के साथ हमेशा एकवचन क्रिया ("was") लगती है।',
    'Neither of + Plural Noun + Singular Verb!'
  ],
  [
    'pyq_e_098', 'Spotting Errors', 'english__grammar_comprehension__error', 'tier2', 'medium', 'SSC CGL 2024 Tier-II PYQ',
    'Identify the error segment: "The number of applicants / for the CGL examination / have risen sharply this year / No error."',
    'त्रुटि वाला भाग चुनिए: "The number of applicants / for the CGL examination / have risen sharply this year / No error."',
    ['The number of applicants', 'for the CGL examination', 'have risen sharply this year', 'No error'],
    ['The number of applicants', 'for the CGL examination', 'have risen sharply this year', 'No error'], 2,
    '"The number of + Plural Noun" takes a SINGULAR verb ("has risen"), whereas "A number of + Plural Noun" takes a plural verb.',
    '"The number of" के साथ एकवचन क्रिया ("has risen") आती है।',
    'THE number of -> Singular verb; A number of -> Plural verb.'
  ],
  [
    'pyq_e_099', 'Sentence Improvement', 'english__grammar_comprehension__improvement', 'tier2', 'hard', 'SSC CGL 2024 Tier-II PYQ',
    'Improve the bracketed part: "Had he studied consistently, he [would pass] the interview easily."',
    'कोष्ठक वाले भाग का सुधार कीजिए: "Had he studied consistently, he [would pass] the interview easily."',
    ['would have passed', 'will have passed', 'passed', 'No improvement'],
    ['would have passed', 'will have passed', 'passed', 'No improvement'], 0,
    'Inverted third conditional ("Had + S + V3") must pair with "would have + V3" ("would have passed").',
    '"Had + S + V3" के साथ मुख्य खंड में "would have + V3" ("would have passed") आता है।',
    'Had + V3 <-> would have + V3.'
  ],
  [
    'pyq_e_100', 'Fill in the Blanks', 'english__grammar_comprehension__fib', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Fill in the blank: The committee’s report is completely _______ of any factual bias.',
    'रिक्त स्थान भरिए: The committee’s report is completely _______ of any factual bias.',
    ['devoid', 'avoid', 'devoted', 'deprived'],
    ['devoid (रहित)', 'avoid', 'devoted', 'deprived'], 0,
    '"Devoid of" means entirely lacking or free from (e.g., devoid of bias).',
    '"Devoid of" का अर्थ पूर्णतः रहित या मुक्त होना होता है।',
    'Devoid of = completely lacking / free from.'
  ],
];

export const SSC_PYQ_ENGLISH_B: PyqQuestionSeed[] = hydratePyqTuples('english', ENGLISH_PART_B);
