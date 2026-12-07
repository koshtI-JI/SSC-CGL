import { hydratePyqTuples, type CompactPyqTuple, type PyqQuestionSeed } from './types';

// Part A: 60 authentic, factually verified SSC CGL GA PYQs (Indian Polity + History & Art/Culture + Geography)
const GA_PART_A: CompactPyqTuple[] = [
  // --- INDIAN POLITY (25) ---
  [
    'pyq_ga_001', 'Indian Polity', 'ga_polity__rights_duties__fundamental_rights', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Which Article of the Indian Constitution did Dr. B. R. Ambedkar describe as the "Heart and Soul of the Constitution"?',
    'डॉ. बी. आर. अंबेडकर ने भारतीय संविधान के किस अनुच्छेद को "संविधान का हृदय और आत्मा" कहा था?',
    ['Article 14', 'Article 19', 'Article 21', 'Article 32'],
    ['अनुच्छेद 14', 'अनुच्छेद 19', 'अनुच्छेद 21', 'अनुच्छेद 32'], 3,
    'Article 32 (Right to Constitutional Remedies) empowers citizens to move the Supreme Court directly via writs for enforcement of Fundamental Rights.',
    'अनुच्छेद 32 (संवैधानिक उपचारों का अधिकार) नागरिकों को मौलिक अधिकारों के हनन पर सीधे सर्वोच्च न्यायालय जाने का अधिकार देता है।',
    'Art 32 = SC writs (5 writs); Art 226 = HC writs.'
  ],
  [
    'pyq_ga_002', 'Indian Polity', 'ga_polity__constitution_basics__constitutional_amendments', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Which Constitutional Amendment Act is popularly known as the "Mini Constitution" and added the words Socialist, Secular, and Integrity to the Preamble?',
    'किस संवैधानिक संशोधन अधिनियम को "लघु संविधान (Mini Constitution)" कहा जाता है और जिसने प्रस्तावना में समाजवादी, पंथनिरपेक्ष व अखंडता शब्द जोड़े?',
    ['42nd Amendment Act, 1976', '44th Amendment Act, 1978', '52nd Amendment Act, 1985', '86th Amendment Act, 2002'],
    ['42वां संशोधन अधिनियम, 1976', '44वां संशोधन अधिनियम, 1978', '52वां संशोधन अधिनियम, 1985', '86वां संशोधन अधिनियम, 2002'], 0,
    'The 42nd Amendment Act (1976), based on the Swaran Singh Committee, amended the Preamble for the only time and added Fundamental Duties (Part IVA).',
    '42वें संविधान संशोधन (1976) ने प्रस्तावना में तीन शब्द जोड़े और भाग IV-A (मौलिक कर्तव्य) को शामिल किया।',
    '42nd (1976) = Mini Constitution + Fundamental Duties; 44th (1978) = Right to Property moved to Art 300A.'
  ],
  [
    'pyq_ga_003', 'Indian Polity', 'ga_polity__rights_duties__fundamental_duties', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Fundamental Duties in the Indian Constitution (Article 51A) were borrowed from the Constitution of which country?',
    'भारतीय संविधान में मौलिक कर्तव्य (अनुच्छेद 51A) किस देश के संविधान से लिए गए हैं?',
    ['USA', 'Ireland', 'USSR (Russia)', 'Canada'],
    ['अमेरिका', 'आयरलैंड', 'सोवियत संघ (रूस)', 'कनाडा'], 2,
    'Fundamental Duties were inspired by the USSR Constitution and added via the 42nd Amendment (1976) on Swaran Singh Committee recommendations.',
    'मौलिक कर्तव्य सोवियत संघ (USSR) के संविधान से प्रेरित हैं और 42वें संशोधन (1976) से जोड़े गए।',
    'FR = USA, DPSP = Ireland, Fundamental Duties = USSR, Federalism with strong Centre = Canada.'
  ],
  [
    'pyq_ga_004', 'Indian Polity', 'ga_polity__union_govt__parliament', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Who presides over a Joint Sitting of both Houses of the Indian Parliament under Article 108?',
    'अनुच्छेद 108 के अंतर्गत भारतीय संसद के दोनों सदनों की संयुक्त बैठक की अध्यक्षता कौन करता है?',
    ['President of India', 'Vice-President of India', 'Speaker of the Lok Sabha', 'Prime Minister'],
    ['भारत के राष्ट्रपति', 'भारत के उपराष्ट्रपति', 'लोकसभा अध्यक्ष', 'प्रधानमंत्री'], 2,
    'The President SUMMONS a joint sitting under Article 108, while the Speaker of the Lok Sabha PRESIDES over it under Article 118(4).',
    'संयुक्त बैठक राष्ट्रपति बुलाते हैं (अनुच्छेद 108), लेकिन इसकी अध्यक्षता लोकसभा अध्यक्ष करते हैं (अनुच्छेद 118)।',
    'Summons = President; Presides = Lok Sabha Speaker (never Chairman of Rajya Sabha!).'
  ],
  [
    'pyq_ga_005', 'Indian Polity', 'ga_polity__union_govt__parliament', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Under Article 110 of the Indian Constitution, who has the final authority to certify whether a Bill is a Money Bill or not?',
    'भारतीय संविधान के अनुच्छेद 110 के तहत यह प्रमाणित करने का अंतिम अधिकार किसके पास है कि कोई विधेयक धन विधेयक (Money Bill) है या नहीं?',
    ['Finance Minister', 'President of India', 'Speaker of the Lok Sabha', 'Attorney General of India'],
    ['वित्त मंत्री', 'भारत के राष्ट्रपति', 'लोकसभा अध्यक्ष', 'भारत के महान्यायवादी'], 2,
    'The decision of the Speaker of the Lok Sabha on whether a bill is a Money Bill is final under Article 110(3). Rajya Sabha can detain it for at most 14 days.',
    'अनुच्छेद 110(3) के अनुसार धन विधेयक पर लोकसभा अध्यक्ष का निर्णय अंतिम होता है। राज्यसभा इसे अधिकतम 14 दिन रोक सकती है।',
    'Art 110 = Money Bill; certified ONLY by Lok Sabha Speaker; RS max delay = 14 days.'
  ],
  [
    'pyq_ga_006', 'Indian Polity', 'ga_polity__constitution_basics__constitutional_amendments', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Which Constitutional Amendment introduced the Right to Free and Compulsory Education (Article 21A) for children aged 6 to 14 years?',
    'किस संविधान संशोधन ने 6 से 14 वर्ष के बच्चों के लिए निःशुल्क एवं अनिवार्य शिक्षा का अधिकार (अनुच्छेद 21A) जोड़ा?',
    ['73rd Amendment, 1992', '86th Amendment, 2002', '91st Amendment, 2003', '101st Amendment, 2016'],
    ['73वां संशोधन, 1992', '86वां संशोधन, 2002', '91वां संशोधन, 2003', '101वां संशोधन, 2016'], 1,
    'The 86th Constitutional Amendment Act (2002) inserted Article 21A, amended Article 45, and added the 11th Fundamental Duty under Article 51A(k).',
    '86वें संविधान संशोधन (2002) ने अनुच्छेद 21A जोड़ा और 11वां मौलिक कर्तव्य 51A(k) शामिल किया।',
    '86th (2002) = Art 21A + 11th Fundamental Duty.'
  ],
  [
    'pyq_ga_007', 'Indian Polity', 'ga_polity__bodies_local__constitutional_bodies', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Which Article of the Constitution of India provides for the Election Commission of India?',
    'भारतीय संविधान का कौन-सा अनुच्छेद भारत के निर्वाचन आयोग (Election Commission) का प्रावधान करता है?',
    ['Article 280', 'Article 315', 'Article 324', 'Article 148'],
    ['अनुच्छेद 280', 'अनुच्छेद 315', 'अनुच्छेद 324', 'अनुच्छेद 148'], 2,
    'Article 324 establishes the Election Commission of India. (Art 148 = CAG, Art 280 = Finance Commission, Art 315 = UPSC).',
    'अनुच्छेद 324 निर्वाचन आयोग से संबंधित है। (148 = CAG, 280 = वित्त आयोग, 315 = UPSC)।',
    '148 CAG | 280 FC | 315 UPSC | 324 ECI.'
  ],
  [
    'pyq_ga_008', 'Indian Polity', 'ga_polity__rights_duties__directive_principles', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Which Article under Directive Principles of State Policy (DPSP) directs the State to organize Village Panchayats?',
    'राज्य के नीति निर्देशक तत्वों (DPSP) के अंतर्गत कौन-सा अनुच्छेद राज्य को ग्राम पंचायतों के संगठन का निर्देश देता है?',
    ['Article 39A', 'Article 40', 'Article 44', 'Article 50'],
    ['अनुच्छेद 39A', 'अनुच्छेद 40', 'अनुच्छेद 44', 'अनुच्छेद 50'], 1,
    'Article 40 (Gandhian principle) directs the State to organize Village Panchayats. (Art 44 = Uniform Civil Code, Art 50 = Separation of Judiciary from Executive).',
    'अनुच्छेद 40 ग्राम पंचायतों के गठन से संबंधित है। (44 = समान नागरिक संहिता, 50 = न्यायपालिका-कार्यपालिका पृथक्करण)।',
    '40 = Panchayats | 44 = Uniform Civil Code | 50 = 50-50 separation of judiciary & executive.'
  ],
  [
    'pyq_ga_009', 'Indian Polity', 'ga_polity__union_govt__union_government', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Who is the highest law officer of the Government of India appointed under Article 76?',
    'अनुच्छेद 76 के अंतर्गत नियुक्त भारत सरकार का सर्वोच्च विधि अधिकारी कौन होता है?',
    ['Chief Justice of India', 'Solicitor General of India', 'Attorney General of India', 'Advocate General'],
    ['भारत के मुख्य न्यायाधीश', 'भारत के सॉलिसिटर जनरल', 'भारत के महान्यायवादी (Attorney General)', 'महाधिवक्ता'], 2,
    'The Attorney General of India (Article 76) is the highest law officer of the Union and can participate in Parliamentary proceedings without voting rights (Article 88).',
    'भारत के महान्यायवादी (अनुच्छेद 76) देश के सर्वोच्च विधि अधिकारी हैं। राज्य स्तर पर अनुच्छेद 165 में महाधिवक्ता होते हैं।',
    'Art 76 = Attorney General (Union); Art 165 = Advocate General (State).'
  ],
  [
    'pyq_ga_010', 'Indian Polity', 'ga_polity__union_govt__emergency_provisions', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Which two Fundamental Rights can NEVER be suspended even during a National Emergency under Article 352?',
    'अनुच्छेद 352 के तहत राष्ट्रीय आपातकाल के दौरान भी कौन-से दो मौलिक अधिकार कभी निलंबित नहीं किए जा सकते?',
    ['Articles 14 and 15', 'Articles 19 and 20', 'Articles 20 and 21', 'Articles 21 and 22'],
    ['अनुच्छेद 14 और 15', 'अनुच्छेद 19 और 20', 'अनुच्छेद 20 और 21', 'अनुच्छेद 21 और 22'], 2,
    'After the 44th Amendment (1978), Articles 20 (protection in respect of conviction) and 21 (life and personal liberty) can never be suspended under Article 359.',
    '44वें संशोधन (1978) के बाद अनुच्छेद 20 व 21 को राष्ट्रीय आपातकाल में भी निलंबित नहीं किया जा सकता।',
    '44th Amendment locked Art 20 & 21 permanently!'
  ],
  [
    'pyq_ga_011', 'Indian Polity', 'ga_polity__bodies_local__panchayati_raj', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Which committee recommended the three-tier Panchayati Raj system in India in 1957?',
    '1957 में भारत में त्रि-स्तरीय पंचायती राज व्यवस्था की सिफारिश किस समिति ने की थी?',
    ['Ashok Mehta Committee', 'Balwant Rai Mehta Committee', 'Sarkaria Commission', 'Swaran Singh Committee'],
    ['अशोक मेहता समिति', 'बलवंत राय मेहता समिति', 'सरकारिया आयोग', 'स्वर्ण सिंह समिति'], 1,
    'Balwant Rai Mehta Committee (1957) recommended the 3-tier system (Gram, Block, Zila); Rajasthan (Nagaur, 2 Oct 1959) was the first state to adopt it.',
    'बलवंत राय मेहता समिति (1957) ने 3-स्तरीय व्यवस्था की सिफारिश की; राजस्थान (नागौर, 1959) पहला राज्य बना।',
    'Balwant Rai Mehta (3 words) = 3-tier; Ashok Mehta (2 words) = 2-tier!'
  ],
  [
    'pyq_ga_012', 'Indian Polity', 'ga_polity__constitution_basics__schedules', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Which Schedule of the Indian Constitution lists the 22 officially recognized languages of India?',
    'भारतीय संविधान की किस अनुसूची में भारत की 22 आधिकारिक रूप से मान्यता प्राप्त भाषाओं का उल्लेख है?',
    ['Seventh Schedule', 'Eighth Schedule', 'Ninth Schedule', 'Tenth Schedule'],
    ['सातवीं अनुसूची', 'आठवीं अनुसूची', 'नौवीं अनुसूची', 'दसवीं अनुसूची'], 1,
    'The Eighth Schedule originally had 14 languages; Sindhi (21st), Konkani/Manipuri/Nepali (71st), and Bodo/Dogri/Maithili/Santhali (92nd) brought it to 22.',
    'आठवीं अनुसूची में 22 भाषाएँ हैं (मूलतः 14 थीं; 21वें, 71वें और 92वें संशोधन से 8 और जुड़ीं)।',
    '21 + 71 = 92 (easy memory hook for the 3 language amendments!).'
  ],
  [
    'pyq_ga_013', 'Indian Polity', 'ga_polity__rights_duties__fundamental_rights', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Which writ literally means "by what authority" and is issued to prevent illegal usurpation of a public office?',
    'किस रिट का शाब्दिक अर्थ "किस अधिकार से" होता है और जिसे सार्वजनिक पद पर अवैध कब्जे को रोकने के लिए जारी किया जाता है?',
    ['Habeas Corpus', 'Mandamus', 'Certiorari', 'Quo Warranto'],
    ['बंदी प्रत्यक्षीकरण (Habeas Corpus)', 'परमादेश (Mandamus)', 'उत्प्रेषण (Certiorari)', 'अधिकार पृच्छा (Quo Warranto)'], 3,
    'Quo Warranto ("by what authority") checks the legality of a person’s claim to a public office. Habeas Corpus = "to have the body", Mandamus = "we command".',
    'अधिकार पृच्छा (Quo Warranto) किसी व्यक्ति के सार्वजनिक पद पर दावे की वैधता की जाँच करता है।',
    'Quo Warranto = By what warrant/authority.'
  ],
  [
    'pyq_ga_014', 'Indian Polity', 'ga_polity__union_govt__president_vp', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Under which Article does the President of India possess the power to promulgate Ordinances when Parliament is not in session?',
    'संसद का सत्र न चलने पर भारत के राष्ट्रपति किस अनुच्छेद के अंतर्गत अध्यादेश (Ordinance) जारी कर सकते हैं?',
    ['Article 72', 'Article 112', 'Article 123', 'Article 213'],
    ['अनुच्छेद 72', 'अनुच्छेद 112', 'अनुच्छेद 123', 'अनुच्छेद 213'], 2,
    'Article 123 empowers the President to issue Ordinances (Governor has analogous power under Article 213). Art 72 = Pardoning power; Art 112 = Annual Financial Statement (Budget).',
    'अनुच्छेद 123 राष्ट्रपति को और अनुच्छेद 213 राज्यपाल को अध्यादेश जारी करने की शक्ति देता है।',
    '123 = President Ordinance; reverse digits 213 = Governor Ordinance!'
  ],
  [
    'pyq_ga_015', 'Indian Polity', 'ga_polity__judiciary_states__landmark_judgements_articles', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'In which landmark 1973 judgment did the Supreme Court of India propound the "Basic Structure Doctrine" of the Constitution?',
    'किस ऐतिहासिक 1973 के निर्णय में सर्वोच्च न्यायालय ने संविधान के "मूल संरचना सिद्धांत (Basic Structure Doctrine)" का प्रतिपादन किया?',
    ['Golaknath Case', 'Kesavananda Bharati Case', 'Minerva Mills Case', 'Maneka Gandhi Case'],
    ['गोलकनाथ वाद', 'केशवानंद भारती वाद', 'मिनर्वा मिल्स वाद', 'मेनका गांधी वाद'], 1,
    'In Kesavananda Bharati v. State of Kerala (24 April 1973), a 13-judge bench (7:6) held that Parliament can amend the Constitution under Article 368 but cannot alter its Basic Structure.',
    'केशवानंद भारती बनाम केरल राज्य (1973) में 13 न्यायाधीशों की पीठ ने मूल ढाँचे का सिद्धांत दिया।',
    'Kesavananda Bharati (1973) = Largest ever 13-judge SC bench = Basic Structure.'
  ],
  [
    'pyq_ga_016', 'Indian Polity', 'ga_polity__bodies_local__constitutional_bodies', 'tier2', 'medium', 'SSC CGL 2024 Tier-II PYQ',
    'The Finance Commission of India is constituted by the President every five years under which Article?',
    'भारत के राष्ट्रपति द्वारा प्रत्येक पाँच वर्ष में वित्त आयोग का गठन किस अनुच्छेद के अंतर्गत किया जाता है?',
    ['Article 263', 'Article 279A', 'Article 280', 'Article 300A'],
    ['अनुच्छेद 263', 'अनुच्छेद 279A', 'अनुच्छेद 280', 'अनुच्छेद 300A'], 2,
    'Article 280 provides for the Finance Commission (16th FC chaired by Dr. Arvind Panagariya). Art 279A = GST Council; Art 263 = Inter-State Council.',
    'अनुच्छेद 280 वित्त आयोग से संबंधित है। (अनुच्छेद 279A = GST परिषद)।',
    '279A = GST Council | 280 = Finance Commission.'
  ],
  [
    'pyq_ga_017', 'Indian Polity', 'ga_polity__union_govt__pm_council', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'By which Constitutional Amendment was the size of the Council of Ministers capped at 15% of the total strength of the Lok Sabha?',
    'किस संविधान संशोधन द्वारा मंत्रिपरिषद का आकार लोकसभा की कुल सदस्य संख्या के 15% तक सीमित किया गया?',
    ['86th Amendment, 2002', '91st Amendment, 2003', '97th Amendment, 2011', '100th Amendment, 2015'],
    ['86वां संशोधन, 2002', '91वां संशोधन, 2003', '97वां संशोधन, 2011', '100वां संशोधन, 2015'], 1,
    'The 91st Constitutional Amendment Act (2003) amended Articles 75 and 164 to cap the Council of Ministers (including PM/CM) at 15% of the Lower House.',
    '91वें संविधान संशोधन (2003) द्वारा प्रधानमंत्री/मुख्यमंत्री सहित मंत्रिपरिषद की सीमा 15% तय की गई।',
    '91st (2003) = 15% cap on Council of Ministers.'
  ],
  [
    'pyq_ga_018', 'Indian Polity', 'ga_polity__constitution_basics__constitution', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'The Constituent Assembly of India adopted the Constitution of India on which date?',
    'भारत की संविधान सभा ने भारतीय संविधान को किस तिथि को अंगीकृत (adopt) किया था?',
    ['15 August 1947', '26 November 1949', '26 January 1950', '9 December 1946'],
    ['15 अगस्त 1947', '26 नवंबर 1949', '26 जनवरी 1950', '9 दिसंबर 1946'], 1,
    'Adopted on 26 November 1949 (celebrated as Constitution Day / Samvidhan Diwas) and enforced fully on 26 January 1950.',
    'संविधान 26 नवंबर 1949 को अंगीकृत हुआ और 26 जनवरी 1950 को पूर्णतः लागू हुआ।',
    'Adopted = 26 Nov 1949; Enforced = 26 Jan 1950.'
  ],
  [
    'pyq_ga_019', 'Indian Polity', 'ga_polity__union_govt__parliament', 'tier1', 'easy', 'SSC CGL 2022 Tier-I PYQ',
    'What is the minimum age required to become a member of the Rajya Sabha?',
    'राज्यसभा का सदस्य बनने के लिए न्यूनतम आयु कितनी होनी चाहिए?',
    ['21 years', '25 years', '30 years', '35 years'],
    ['21 वर्ष', '25 वर्ष', '30 वर्ष', '35 वर्ष'], 2,
    'Minimum ages: Panchayat = 21 yrs; Lok Sabha / Vidhan Sabha = 25 yrs; Rajya Sabha / Vidhan Parishad = 30 yrs; President / Vice-President / Governor = 35 yrs.',
    'न्यूनतम आयु: पंचायत 21, लोकसभा 25, राज्यसभा 30, राष्ट्रपति/राज्यपाल 35 वर्ष।',
    'Age ladder: 21 (Panchayat) -> 25 (LS) -> 30 (RS) -> 35 (President).'
  ],
  [
    'pyq_ga_020', 'Indian Polity', 'ga_polity__constitution_basics__schedules', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Which Schedule of the Indian Constitution deals with the allocation of seats in the Rajya Sabha to States and Union Territories?',
    'भारतीय संविधान की कौन-सी अनुसूची राज्यों और केंद्रशासित प्रदेशों को राज्यसभा में सीटों के आवंटन से संबंधित है?',
    ['Third Schedule', 'Fourth Schedule', 'Fifth Schedule', 'Sixth Schedule'],
    ['तीसरी अनुसूची', 'चौथी अनुसूची', 'पाँचवीं अनुसूची', 'छठी अनुसूची'], 1,
    'Fourth Schedule allocates Rajya Sabha seats. (3rd = Oaths, 5th = Scheduled Areas, 6th = Tribal Areas of Assam, Meghalaya, Tripura, Mizoram).',
    'चौथी अनुसूची राज्यसभा सीटों का आवंटन करती है। (6वीं = AMTM जनजातीय क्षेत्र)।',
    'TEARS OF OLD PM mnemonic: R (4th) = Rajya Sabha seats.'
  ],
  [
    'pyq_ga_021', 'Indian Polity', 'ga_polity__constitution_basics__official_languages', 'tier2', 'medium', 'SSC CGL 2024 Tier-II PYQ',
    'Which language was the FIRST to be granted "Classical Language" status by the Government of India in 2004?',
    '2004 में भारत सरकार द्वारा "शास्त्रीय भाषा (Classical Language)" का दर्जा पाने वाली पहली भाषा कौन-सी थी?',
    ['Sanskrit', 'Tamil', 'Kannada', 'Telugu'],
    ['संस्कृत', 'तमिल', 'कन्नड़', 'तेलुगु'], 1,
    'Tamil (2004) was the first Classical Language of India, followed by Sanskrit (2005), Kannada & Telugu (2008), Malayalam (2013), Odia (2014), and later additions in 2024.',
    'तमिल (2004) भारत की पहली शास्त्रीय भाषा थी, जिसके बाद संस्कृत (2005) को दर्जा मिला।',
    'Order: Tamil (2004) -> Sanskrit (2005) -> Kannada/Telugu (2008).'
  ],
  [
    'pyq_ga_022', 'Indian Polity', 'ga_polity__bodies_local__constitutional_bodies', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Who is regarded as the "Guardian of the Public Purse" in India under Article 148?',
    'अनुच्छेद 148 के अंतर्गत भारत में "सार्वजनिक धन का संरक्षक (Guardian of Public Purse)" किसे कहा जाता है?',
    ['Finance Minister', 'RBI Governor', 'Comptroller and Auditor General (CAG)', 'Chairman of Public Accounts Committee'],
    ['वित्त मंत्री', 'RBI गवर्नर', 'नियंत्रक एवं महालेखा परीक्षक (CAG)', 'लोक लेखा समिति के अध्यक्ष'], 2,
    'The CAG (Article 148) audits all receipts and expenditures of the Union and State governments, earning Dr. Ambedkar’s description as the most important officer under the Constitution.',
    'नियंत्रक एवं महालेखा परीक्षक (CAG, अनुच्छेद 148) को सार्वजनिक धन का संरक्षक कहा जाता है।',
    'Art 148 = CAG (6 years or age 65, whichever is earlier).'
  ],
  [
    'pyq_ga_023', 'Indian Polity', 'ga_polity__constitution_basics__union_territory_citizenship', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Indian Constitution provides for Single Citizenship, a feature borrowed from the Constitution of which country?',
    'भारतीय संविधान में एकल नागरिकता (Single Citizenship) का प्रावधान किस देश के संविधान से लिया गया है?',
    ['USA', 'United Kingdom (Britain)', 'Australia', 'France'],
    ['अमेरिका', 'ब्रिटेन (UK)', 'ऑस्ट्रेलिया', 'फ्रांस'], 1,
    'Single Citizenship, Parliamentary System, Rule of Law, and Bicameralism are borrowed from the British Constitution.',
    'एकल नागरिकता, संसदीय प्रणाली और विधि का शासन ब्रिटेन (UK) के संविधान से लिए गए हैं।',
    'UK gave Single Citizenship + Parliamentary system + Writs.'
  ],
  [
    'pyq_ga_024', 'Indian Polity', 'ga_polity__union_govt__parliament', 'tier2', 'hard', 'SSC CGL 2023 Tier-II PYQ',
    'How many members are there in the Public Accounts Committee (PAC) of the Indian Parliament?',
    'भारतीय संसद की लोक लेखा समिति (Public Accounts Committee) में कुल कितने सदस्य होते हैं?',
    ['15 (all from Lok Sabha)', '22 (15 Lok Sabha + 7 Rajya Sabha)', '30 (all from Lok Sabha)', '22 (11 Lok Sabha + 11 Rajya Sabha)'],
    ['15 (सभी लोकसभा से)', '22 (15 लोकसभा + 7 राज्यसभा)', '30 (सभी लोकसभा से)', '22 (11 लोकसभा + 11 राज्यसभा)'], 1,
    'PAC has 22 members (15 from Lok Sabha + 7 from Rajya Sabha), no minister can be a member, and since 1967 its Chairperson is conventionally from the Opposition. (Estimates Committee has 30 members, all from Lok Sabha).',
    'लोक लेखा समिति में 22 सदस्य (15 लोकसभा + 7 राज्यसभा) होते हैं। प्राक्कलन समिति में 30 सदस्य (सभी लोकसभा से) होते हैं।',
    'PAC = 22 (15+7); Estimates Committee = 30 (all LS).'
  ],
  [
    'pyq_ga_025', 'Indian Polity', 'ga_polity__constitution_basics__constitutional_amendments', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'The Goods and Services Tax (GST) was introduced in India through which Constitutional Amendment Act?',
    'भारत में वस्तु एवं सेवा कर (GST) किस संवैधानिक संशोधन अधिनियम द्वारा लागू किया गया?',
    ['99th Amendment Act', '100th Amendment Act', '101st Amendment Act', '102nd Amendment Act'],
    ['99वां संशोधन अधिनियम', '100वां संशोधन अधिनियम', '101वां संशोधन अधिनियम', '102वां संशोधन अधिनियम'], 2,
    'The 101st Constitutional Amendment Act (2016) introduced GST (enforced 1 July 2017) and created the GST Council under Article 279A.',
    '101वें संविधान संशोधन अधिनियम (2016) द्वारा GST लागू किया गया (1 जुलाई 2017 से प्रभावी)।',
    '101st = GST | 102nd = NCBC | 103rd = 10% EWS | 106th = Women’s Reservation.'
  ],

  // --- HISTORY & ART/CULTURE (25) ---
  [
    'pyq_ga_026', 'Ancient History', 'ga_history__ancient__indus_valley', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Which Indus Valley Civilization site in Gujarat is famous for the world’s earliest known artificial dockyard?',
    'गुजरात का कौन-सा सिंधु घाटी सभ्यता स्थल विश्व की सबसे प्राचीन कृत्रिम गोदीवाड़ा (Dockyard) के लिए प्रसिद्ध है?',
    ['Kalibangan', 'Lothal', 'Banawali', 'Rakhigarhi'],
    ['कालीबंगन', 'लोथल', 'बनावली', 'राखीगढ़ी'], 1,
    'Lothal (on the Bhogava river, Gujarat), excavated by S. R. Rao, featured a brick dockyard, bead factory, and evidence of rice cultivation.',
    'लोथल (भोगवा नदी, गुजरात) गोदीवाड़ा (बंदरगाह) और मनका कारखाने के लिए प्रसिद्ध है।',
    'Lothal = Dockyard (Gujarat); Kalibangan = Ploughed field (Rajasthan); Dholavira = Water harvesting & UNESCO site.'
  ],
  [
    'pyq_ga_027', 'Ancient History', 'ga_history__ancient__buddhism', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Where did Gautam Buddha deliver his first sermon, known as "Dharmachakrapravartana"?',
    'गौतम बुद्ध ने अपना पहला उपदेश ("धर्मचक्रप्रवर्तन") कहाँ दिया था?',
    ['Lumbini', 'Bodh Gaya', 'Sarnath', 'Kushinagar'],
    ['लुंबिनी', 'बोधगया', 'सारनाथ', 'कुशीनगर'], 2,
    'Buddha’s four key sites: Birth = Lumbini, Enlightenment = Bodh Gaya, First Sermon = Sarnath (Deer Park), Mahaparinirvana = Kushinagar.',
    'बुद्ध के चार प्रमुख स्थल: जन्म-लुंबिनी, ज्ञान-बोधगया, प्रथम उपदेश-सारनाथ, महापरिनिर्वाण-कुशीनगर।',
    'Lumbini -> Bodh Gaya -> Sarnath -> Kushinagar.'
  ],
  [
    'pyq_ga_028', 'Ancient History', 'ga_history__ancient__mauryan_empire', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Who was the Greek ambassador sent by Seleucus Nicator to the court of Chandragupta Maurya and author of "Indica"?',
    'सेल्यूकस निकेटर द्वारा चंद्रगुप्त मौर्य के दरबार में भेजा गया यूनानी राजदूत और "इंडिका" का लेखक कौन था?',
    ['Fa-Hien', 'Megasthenes', 'Hiuen Tsang', 'Deimachus'],
    ['फाहियान', 'मेगस्थनीज', 'ह्वेन त्सांग', 'डायमेकस'], 1,
    'Megasthenes resided at Pataliputra and authored Indica. (Fa-Hien visited Chandragupta II; Hiuen Tsang visited Harshavardhana).',
    'मेगस्थनीज चंद्रगुप्त मौर्य के दरबार में आया था और उसने "इंडिका" लिखी।',
    'Megasthenes -> Chandragupta Maurya | Fa-Hien -> Chandragupta II | Hiuen Tsang -> Harsha.'
  ],
  [
    'pyq_ga_029', 'Ancient History', 'ga_history__ancient__mauryan_empire', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Who was the first scholar to decipher the Brahmi script of Emperor Ashoka’s inscriptions in 1837?',
    '1837 में सम्राट अशोक के अभिलेखों की ब्राह्मी लिपि को सबसे पहले किस विद्वान ने पढ़ा था?',
    ['Alexander Cunningham', 'James Prinsep', 'John Marshall', 'Max Mueller'],
    ['अलेक्जेंडर कनिंघम', 'जेम्स प्रिंसेप', 'जॉन मार्शल', 'मैक्स मूलर'], 1,
    'James Prinsep deciphered Ashokan Brahmi and Kharosthi scripts in 1837, identifying "Devanampiya Piyadassi" with Ashoka.',
    'जेम्स प्रिंसेप ने 1837 में सर्वप्रथम अशोक के ब्राह्मी अभिलेखों को पढ़ा था।',
    'James Prinsep (1837) = Deciphered Ashokan Brahmi; Cunningham = Father of Indian Archaeology.'
  ],
  [
    'pyq_ga_030', 'Ancient History', 'ga_history__ancient__gupta_empire', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Which Gupta emperor was famously titled the "Napoleon of India" by historian V. A. Smith and praised in the Allahabad Pillar Inscription (Prayag Prashasti)?',
    'किस गुप्त सम्राट को इतिहासकार वी. ए. स्मिथ ने "भारत का नेपोलियन" कहा और जिनकी प्रशंसा प्रयाग प्रशस्ति में है?',
    ['Chandragupta I', 'Samudragupta', 'Chandragupta II', 'Skandagupta'],
    ['चंद्रगुप्त प्रथम', 'समुद्रगुप्त', 'चंद्रगुप्त द्वितीय', 'स्कंदगुप्त'], 1,
    'Samudragupta’s conquests are immortalized in the Prayag Prashasti composed by his court poet Harishena; he is also depicted playing the Veena on gold coins.',
    'समुद्रगुप्त के दरबारी कवि हरिषेण ने प्रयाग प्रशस्ति लिखी थी। सिक्कों पर उन्हें वीणा बजाते दर्शाया गया है।',
    'Samudragupta = Napoleon of India + Prayag Prashasti (Harishena) + Veena coins.'
  ],
  [
    'pyq_ga_031', 'Ancient History', 'ga_history__ancient__vedic_period', 'tier1', 'easy', 'SSC CGL 2022 Tier-I PYQ',
    'The national motto of India, "Satyameva Jayate", is taken from which ancient Upanishad?',
    'भारत का राष्ट्रीय आदर्श वाक्य "सत्यमेव जयते" किस प्राचीन उपनिषद से लिया गया है?',
    ['Katha Upanishad', 'Mundaka Upanishad', 'Chandogya Upanishad', 'Brihadaranyaka Upanishad'],
    ['कठोपनिषद', 'मुंडकोपनिषद', 'छांदोग्य उपनिषद', 'बृहदारण्यक उपनिषद'], 1,
    '"Satyameva Jayate" (Truth Alone Triumphs) appears in the Mundaka Upanishad (3.1.6), inscribed in Devanagari below the Lion Capital of Ashoka.',
    '"सत्यमेव जयते" मुंडकोपनिषद से लिया गया है।',
    'Mundaka Upanishad = Satyameva Jayate (never confuse with Mandukya!).'
  ],
  [
    'pyq_ga_032', 'Medieval History', 'ga_history__medieval__delhi_sultanate', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Which Delhi Sultan introduced the "Iqta" system, "Turkan-i-Chahalgani" (Corps of Forty), and silver Tanka & copper Jital coins?',
    'किस दिल्ली सुल्तान ने "इक्ता प्रणाली", "तुर्कान-ए-चहलगानी" और चाँदी का टंका व ताँबे का जीतल चलाया?',
    ['Qutb-ud-din Aibak', 'Iltutmish', 'Ghiyas-ud-din Balban', 'Alauddin Khilji'],
    ['कुतुबुद्दीन ऐबक', 'इल्तुतमिश', 'गयासुद्दीन बलबन', 'अलाउद्दीन खिलजी'], 1,
    'Shams-ud-din Iltutmish (1211–1236) consolidated the Delhi Sultanate, completed the Qutb Minar, and instituted Iqta, Chahalgani, Tanka & Jital.',
    'इल्तुतमिश ने इक्ता प्रणाली, चालीसा दल, टंका व जीतल शुरू किए और कुतुब मीनार का निर्माण पूरा कराया।',
    'Iltutmish = Iqta + Chahalgani + Tanka/Jital; Balban abolished Chahalgani & started Sijda/Paibos.'
  ],
  [
    'pyq_ga_033', 'Medieval History', 'ga_history__medieval__delhi_sultanate', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Who introduced the market control policy ("Diwan-i-Riyasat" and "Shahna-i-Mandi"), "Dagh" (branding of horses), and "Chehra" (descriptive roll of soldiers)?',
    'बाजार नियंत्रण प्रणाली, घोड़े दागने ("दाग") और सैनिकों के हुलिया ("चेहरा") की प्रथा किसने शुरू की थी?',
    ['Alauddin Khilji', 'Muhammad bin Tughlaq', 'Firoz Shah Tughlaq', 'Sikandar Lodi'],
    ['अलाउद्दीन खिलजी', 'मुहम्मद बिन तुगलक', 'फिरोज शाह तुगलक', 'सिकंदर लोदी'], 0,
    'Alauddin Khilji established strict price controls, paid soldiers in cash, and introduced Dagh & Chehra to maintain a large standing army.',
    'अलाउद्दीन खिलजी ने बाजार नियंत्रण, नकद वेतन, दाग और चेहरा प्रणाली प्रारंभ की।',
    'Alauddin Khilji = Market Reforms + Dagh & Chehra + Alai Darwaza.'
  ],
  [
    'pyq_ga_034', 'Medieval History', 'ga_history__medieval__vijayanagara_maratha', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Who founded the Vijayanagara Empire in 1336 CE on the banks of the Tungabhadra river?',
    '1336 ई. में तुंगभद्रा नदी के तट पर विजयनगर साम्राज्य की स्थापना किसने की थी?',
    ['Krishnadevaraya', 'Harihara and Bukka', 'Deva Raya II', 'Narasimha Saluva'],
    ['कृष्णदेवराय', 'हरिहर और बुक्का', 'देवराय द्वितीय', 'नरसिंह सालुव'], 1,
    'Harihara I and Bukka Raya I of the Sangama dynasty founded Vijayanagara in 1336 CE with the guidance of sage Vidyaranya.',
    'संगम वंश के हरिहर प्रथम और बुक्का प्रथम ने 1336 में विजयनगर साम्राज्य की स्थापना की।',
    '4 Vijayanagara dynasties in order: Sangama -> Saluva -> Tuluva (Krishnadevaraya) -> Aravidu.'
  ],
  [
    'pyq_ga_035', 'Medieval History', 'ga_history__medieval__mughal_empire', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'The First Battle of Panipat (1526), which laid the foundation of the Mughal Empire in India, was fought between Babur and whom?',
    'पानीपत का प्रथम युद्ध (1526), जिसने भारत में मुगल साम्राज्य की नींव रखी, बाबर और किसके बीच लड़ा गया था?',
    ['Rana Sanga', 'Ibrahim Lodi', 'Hemu', 'Sher Shah Suri'],
    ['राणा साँगा', 'इब्राहिम लोदी', 'हेमू', 'शेर शाह सूरी'], 1,
    'On 21 April 1526, Babur defeated Ibrahim Lodi using Tulughma tactics and artillery. (2nd Panipat 1556: Akbar vs Hemu; 3rd Panipat 1761: Ahmad Shah Abdali vs Marathas).',
    '21 अप्रैल 1526 को बाबर ने इब्राहिम लोदी को हराकर मुगल वंश की स्थापना की।',
    'Panipat trio: 1526 (Babur-Lodi), 1556 (Akbar-Hemu), 1761 (Abdali-Marathas).'
  ],
  [
    'pyq_ga_036', 'Medieval History', 'ga_history__medieval__mughal_empire', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Who was the revenue minister of Emperor Akbar who introduced the "Dahsala" (Zabti) land revenue system?',
    'सम्राट अकबर के किस राजस्व मंत्री ने "दहसाला" (जब्ती) भू-राजस्व प्रणाली शुरू की थी?',
    ['Birbal', 'Abul Fazl', 'Raja Todar Mal', 'Raja Man Singh'],
    ['बीरबल', 'अबुल फजल', 'राजा टोडरमल', 'राजा मानसिंह'], 2,
    'Raja Todar Mal formulated the Ain-i-Dahsala system (1580), averaging produce and prices over ten years for fair land revenue assessment.',
    'राजा टोडरमल ने 1580 में दहसाला (जब्ती) प्रणाली लागू की थी।',
    'Todar Mal = Revenue (Dahsala); Abul Fazl = Ain-i-Akbari / Akbarnama.'
  ],
  [
    'pyq_ga_037', 'Medieval History', 'ga_history__medieval__travellers_battles_treaties', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'The Moroccan traveller Ibn Battuta, author of "Rihla", visited India during the reign of which ruler?',
    'मोरक्को का यात्री इब्न बतूता, जिसने "रेहला" लिखी, किस शासक के शासनकाल में भारत आया था?',
    ['Alauddin Khilji', 'Muhammad bin Tughlaq', 'Akbar', 'Jahangir'],
    ['अलाउद्दीन खिलजी', 'मुहम्मद बिन तुगलक', 'अकबर', 'जहाँगीर'], 1,
    'Ibn Battuta arrived in 1333 CE during Muhammad bin Tughlaq’s reign and served as Qazi of Delhi for several years.',
    'इब्न बतूता 1333 ई. में मुहम्मद बिन तुगलक के शासनकाल में भारत आया और दिल्ली का काजी बना।',
    'Ibn Battuta (Morocco) -> Rihla -> Muhammad bin Tughlaq.'
  ],
  [
    'pyq_ga_038', 'Modern History', 'ga_history__modern__revolt_1857', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Who led the Revolt of 1857 in Bihar (Jagdishpur / Arrah)?',
    'बिहार (जगदीशपुर / आरा) में 1857 के विद्रोह का नेतृत्व किसने किया था?',
    ['Nana Saheb', 'Begum Hazrat Mahal', 'Kunwar Singh', 'Tantia Tope'],
    ['नाना साहेब', 'बेगम हजरत महल', 'कुँवर सिंह', 'तात्या टोपे'], 2,
    '80-year-old Rajput zamindar Veer Kunwar Singh led the 1857 uprising in Bihar. (Kanpur = Nana Saheb/Tantia Tope, Lucknow = Begum Hazrat Mahal, Jhansi = Rani Lakshmibai).',
    'जगदीशपुर (बिहार) में 1857 की क्रांति का नेतृत्व वीर कुँवर सिंह ने किया था।',
    'Bihar = Kunwar Singh | Lucknow = Begum Hazrat Mahal | Kanpur = Nana Saheb.'
  ],
  [
    'pyq_ga_039', 'Modern History', 'ga_history__modern__social_reforms_viceroys', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Who founded the "Brahmo Samaj" in 1828 and championed the abolition of Sati in 1829?',
    '1828 में "ब्रह्म समाज" की स्थापना किसने की और 1829 में सती प्रथा उन्मूलन में प्रमुख भूमिका निभाई?',
    ['Swami Dayananda Saraswati', 'Raja Ram Mohan Roy', 'Jyotirao Phule', 'Ishwar Chandra Vidyasagar'],
    ['स्वामी दयानंद सरस्वती', 'राजा राममोहन राय', 'ज्योतिराव फुले', 'ईश्वरचंद्र विद्यासागर'], 1,
    'Raja Ram Mohan Roy founded Brahmo Samaj (1828) and worked with Lord William Bentinck to enact the Bengal Sati Regulation (1829).',
    'राजा राममोहन राय ने 1828 में ब्रह्म समाज की स्थापना की और लॉर्ड विलियम बेंटिंक के साथ सती प्रथा समाप्त करवाई।',
    'Brahmo Samaj (1828) = Raja Ram Mohan Roy; Satyashodhak Samaj (1873) = Jyotirao Phule; Arya Samaj (1875) = Dayananda Saraswati.'
  ],
  [
    'pyq_ga_040', 'Modern History', 'ga_history__modern__social_reforms_viceroys', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Which Viceroy of India introduced the Permanent Settlement (Zamindari System) in Bengal in 1793? (Governor-General of Bengal)',
    '1793 में बंगाल में स्थायी बंदोबस्त (जमींदारी प्रथा) किस गवर्नर-जनरल ने लागू किया था?',
    ['Warren Hastings', 'Lord Cornwallis', 'Lord Wellesley', 'Lord Dalhousie'],
    ['वारेन हेस्टिंग्स', 'लॉर्ड कॉर्नवालिस', 'लॉर्ड वेलेजली', 'लॉर्ड डलहौजी'], 1,
    'Lord Cornwallis introduced the Permanent Settlement (1793) and is called the Father of Civil Services in India. (Wellesley = Subsidiary Alliance; Dalhousie = Doctrine of Lapse).',
    'लॉर्ड कॉर्नवालिस ने 1793 में स्थायी बंदोबस्त लागू किया और उन्हें भारतीय सिविल सेवा का जनक कहा जाता है।',
    'Cornwallis = Permanent Settlement (1793) | Munro = Ryotwari | Holt Mackenzie = Mahalwari.'
  ],
  [
    'pyq_ga_041', 'Modern History', 'ga_history__modern__inc_sessions', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Who was the FIRST Indian woman President of the Indian National Congress (Kanpur Session, 1925)?',
    'भारतीय राष्ट्रीय कांग्रेस की प्रथम भारतीय महिला अध्यक्ष (कानपुर अधिवेशन, 1925) कौन थीं?',
    ['Annie Besant', 'Sarojini Naidu', 'Nellie Sengupta', 'Sucheta Kripalani'],
    ['एनी बेसेंट', 'सरोजिनी नायडू', 'नेली सेनगुप्ता', 'सुचेता कृपलानी'], 1,
    'Annie Besant was the first WOMAN President (Calcutta, 1917), whereas Sarojini Naidu was the first INDIAN woman President (Kanpur, 1925).',
    'एनी बेसेंट पहली महिला अध्यक्ष (1917) थीं, जबकि सरोजिनी नायडू पहली भारतीय महिला अध्यक्ष (कानपुर, 1925) थीं।',
    'Watch the word "Indian": First woman = Annie Besant (1917); First INDIAN woman = Sarojini Naidu (1925).'
  ],
  [
    'pyq_ga_042', 'Modern History', 'ga_history__modern__gandhian_movements', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'In which year did Mahatma Gandhi launch the Champaran Satyagraha — his first Satyagraha in India against the Tinkathia indigo system?',
    'महात्मा गांधी ने तिनकठिया नील प्रणाली के विरुद्ध भारत में अपना पहला सत्याग्रह "चंपारण सत्याग्रह" किस वर्ष शुरू किया था?',
    ['1915', '1917', '1918', '1920'], ['1915', '1917', '1918', '1920'], 1,
    'Champaran Satyagraha took place in Bihar in 1917 at Raj Kumar Shukla’s invitation, followed by Ahmedabad Mill Strike & Kheda Satyagraha in 1918.',
    'राजकुमार शुक्ल के निमंत्रण पर गांधीजी ने 1917 में बिहार के चंपारण से भारत में प्रथम सत्याग्रह शुरू किया।',
    'CAKE chronology: Champaran (1917) -> Ahmedabad (1918) -> Kheda (1918).'
  ],
  [
    'pyq_ga_043', 'Modern History', 'ga_history__modern__gandhian_movements', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'From which date did Mahatma Gandhi begin the historic Dandi March (Salt Satyagraha) from Sabarmati Ashram?',
    'महात्मा गांधी ने साबरमती आश्रम से ऐतिहासिक दांडी मार्च (नमक सत्याग्रह) किस तिथि को प्रारंभ किया था?',
    ['26 January 1930', '12 March 1930', '6 April 1930', '8 August 1942'],
    ['26 जनवरी 1930', '12 मार्च 1930', '6 अप्रैल 1930', '8 अगस्त 1942'], 1,
    'Gandhi marched 240 miles with 78 followers from 12 March 1930 to 6 April 1930 (24 days), breaking the salt law at Dandi to launch the Civil Disobedience Movement.',
    'गांधीजी ने 78 अनुयायियों के साथ 12 मार्च 1930 को यात्रा शुरू कर 6 अप्रैल 1930 को दांडी में नमक कानून तोड़ा।',
    'Start = 12 March 1930; Broke salt law = 6 April 1930 (24 days, 240 miles).'
  ],
  [
    'pyq_ga_044', 'Modern History', 'ga_history__modern__national_movement', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'The "Poona Pact" of September 1932 was signed between Mahatma Gandhi and which leader?',
    'सितंबर 1932 का "पूना पैक्ट" महात्मा गांधी और किस नेता के बीच हुआ था?',
    ['Muhammad Ali Jinnah', 'Dr. B. R. Ambedkar', 'Subhas Chandra Bose', 'Lord Irwin'],
    ['मुहम्मद अली जिन्ना', 'डॉ. बी. आर. अंबेडकर', 'सुभाष चंद्र बोस', 'लॉर्ड इरविन'], 1,
    'Signed in Yerwada Central Jail (Pune) in September 1932 between Mahatma Gandhi (signed by Madan Mohan Malaviya on his behalf) and Dr. B. R. Ambedkar, replacing separate electorates with reserved seats for Depressed Classes.',
    'सितंबर 1932 में यरवदा जेल में पूना पैक्ट गांधीजी और डॉ. अंबेडकर के बीच हुआ था।',
    '1931 = Gandhi-Irwin Pact; 1932 = Poona Pact (Gandhi-Ambedkar).'
  ],
  [
    'pyq_ga_045', 'Modern History', 'ga_history__modern__constitutional_developments', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'Which British Act introduced "Dyarchy" (dual government) in the Indian provinces for the first time?',
    'किस ब्रिटिश अधिनियम ने पहली बार भारतीय प्रांतों में "द्वैध शासन (Dyarchy)" लागू किया?',
    ['Indian Councils Act, 1909', 'Government of India Act, 1919', 'Government of India Act, 1935', 'Indian Independence Act, 1947'],
    ['भारतीय परिषद अधिनियम, 1909', 'भारत सरकार अधिनियम, 1919', 'भारत सरकार अधिनियम, 1935', 'भारतीय स्वतंत्रता अधिनियम, 1947'], 1,
    'The Government of India Act, 1919 (Montagu-Chelmsford Reforms) introduced provincial dyarchy; the GoI Act 1935 abolished provincial dyarchy and proposed it at the Centre.',
    'भारत सरकार अधिनियम 1919 (मोंटेग्यू-चेम्सफोर्ड सुधार) ने प्रांतों में द्वैध शासन लागू किया और 1935 के अधिनियम ने इसे प्रांतों से हटाया।',
    '1909 = Separate electorates | 1919 = Provincial Dyarchy | 1935 = Provincial Autonomy + RBI.'
  ],
  [
    'pyq_ga_046', 'Modern History', 'ga_history__modern__social_reforms_viceroys', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Who was the Viceroy of India when the Partition of Bengal was announced in 1905?',
    '1905 में बंगाल विभाजन की घोषणा के समय भारत का वायसराय कौन था?',
    ['Lord Ripon', 'Lord Curzon', 'Lord Hardinge II', 'Lord Minto II'],
    ['लॉर्ड रिपन', 'लॉर्ड कर्जन', 'लॉर्ड हार्डिंग द्वितीय', 'लॉर्ड मिंटो द्वितीय'], 1,
    'Lord Curzon partitioned Bengal on 16 October 1905, sparking the Swadeshi Movement. Lord Hardinge II annulled it in 1911 and shifted the capital from Calcutta to Delhi.',
    'लॉर्ड कर्जन ने 1905 में बंगाल विभाजन किया था जिसे 1911 में लॉर्ड हार्डिंग द्वितीय ने रद्द किया।',
    '1905 Partition = Curzon; 1911 Annulment + Delhi Capital = Hardinge II.'
  ],
  [
    'pyq_ga_047', 'Art & Culture', 'ga_history__art_culture__indian_architecture', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'The Brihadeeswarar Temple at Thanjavur (Tamil Nadu), a UNESCO World Heritage Site, was built by which Chola ruler?',
    'तंजौर (तमिलनाडु) का बृहदीश्वर मंदिर (यूनेस्को विश्व धरोहर स्थल) किस चोल शासक ने बनवाया था?',
    ['Rajendra Chola I', 'Rajaraja Chola I', 'Vijayalaya Chola', 'Kulottunga I'],
    ['राजेंद्र चोल प्रथम', 'राजराज चोल प्रथम', 'विजयालय चोल', 'कुलोत्तुंग प्रथम'], 1,
    'Built around 1010 CE in Dravidian style by Rajaraja Chola I. His son Rajendra Chola I built Gangaikonda Cholapuram.',
    'बृहदीश्वर मंदिर का निर्माण राजराज चोल प्रथम ने लगभग 1010 ई. में द्रविड़ शैली में करवाया था।',
    'Thanjavur Brihadeeswarar = Rajaraja I; Gangaikonda Cholapuram = Rajendra I.'
  ],
  [
    'pyq_ga_048', 'Art & Culture', 'ga_history__art_culture__indian_architecture', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'The Sun Temple at Konark (Odisha), also called the "Black Pagoda", was built in the 13th century by which ruler of the Eastern Ganga dynasty?',
    'कोणार्क (ओडिशा) का सूर्य मंदिर, जिसे "ब्लैक पैगोडा" भी कहा जाता है, 13वीं शताब्दी में पूर्वी गंग वंश के किस शासक ने बनवाया था?',
    ['Anantavarman Chodaganga', 'Narasimhadeva I', 'Kharavela', 'Kapilendra Deva'],
    ['अनंतवर्मन चोडगंग', 'नरसिंहदेव प्रथम', 'खारवेल', 'कपिलेंद्र देव'], 1,
    'King Narasimhadeva I (c. 1250 CE) built Konark Sun Temple in Kalinga style, depicted on India’s ₹10 currency note.',
    'राजा नरसिंहदेव प्रथम ने लगभग 1250 ई. में कोणार्क सूर्य मंदिर बनवाया था।',
    'Konark = Narasimhadeva I (₹10 note); Jagannath Puri = Anantavarman Chodaganga.'
  ],
  [
    'pyq_ga_049', 'Art & Culture', 'ga_history__art_culture__classical_dances', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Which classical dance form of India is traditionally associated with Kerala alongside Kathakali?',
    'कथकली के साथ भारत का कौन-सा अन्य शास्त्रीय नृत्य पारंपरिक रूप से केरल से संबंधित है?',
    ['Kuchipudi', 'Mohiniyattam', 'Odissi', 'Sattriya'],
    ['कुचिपुड़ी', 'मोहिनीअट्टम', 'ओडिसी', 'सत्त्रिया'], 1,
    'Kerala has two classical dances: Kathakali and Mohiniyattam. (Kuchipudi = Andhra Pradesh, Odissi = Odisha, Sattriya = Assam).',
    'केरल के दो शास्त्रीय नृत्य हैं: कथकली और मोहिनीअट्टम।',
    '8 Classical Dances: Bharatanatyam (TN), Kathak (UP/North), Kathakali & Mohiniyattam (KL), Kuchipudi (AP), Odissi (OD), Manipuri (MN), Sattriya (AS).'
  ],
  [
    'pyq_ga_050', 'Modern History', 'ga_history__modern__newspapers_slogans_post_ind', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Who founded the Marathi newspaper "Kesari" and English newspaper "Mahratta" and gave the slogan "Swaraj is my birthright and I shall have it"?',
    'मराठी समाचार पत्र "केसरी" और अंग्रेजी पत्र "मराठा" के संपादक तथा "स्वराज मेरा जन्मसिद्ध अधिकार है" का नारा किसने दिया था?',
    ['Gopal Krishna Gokhale', 'Bal Gangadhar Tilak', 'Lala Lajpat Rai', 'Bipin Chandra Pal'],
    ['गोपाल कृष्ण गोखले', 'बाल गंगाधर तिलक', 'लाला लाजपत राय', 'बिपिन चंद्र पाल'], 1,
    'Lokmanya Bal Gangadhar Tilak published Kesari (Marathi) and Mahratta (English) and authored "Gita Rahasya" in Mandalay Jail.',
    'लोकमान्य बाल गंगाधर तिलक ने केसरी (मराठी) व मराठा (अंग्रेजी) निकाला और स्वराज का नारा दिया।',
    'Remember language swap trap: Kesari = Marathi; Mahratta = English!'
  ],

  // --- GEOGRAPHY PART 1 (10 -> 60 total in Part A) ---
  [
    'pyq_ga_051', 'Indian Geography', 'ga_geography__indian_geo__indian_geography', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Through how many Indian states does the Tropic of Cancer (23°30′ N) pass?',
    'कर्क रेखा (23°30′ उत्तरी अक्षांश) भारत के कितने राज्यों से होकर गुजरती है?',
    ['6', '7', '8', '9'], ['6', '7', '8', '9'], 2,
    'The Tropic of Cancer passes through 8 states from West to East: Gujarat, Rajasthan, Madhya Pradesh, Chhattisgarh, Jharkhand, West Bengal, Tripura, and Mizoram.',
    'कर्क रेखा 8 राज्यों (गुजरात, राजस्थान, मध्य प्रदेश, छत्तीसगढ़, झारखंड, पश्चिम बंगाल, त्रिपुरा, मिजोरम) से गुजरती है।',
    'Hindi mnemonic: "मित्र पर गमछा झार" (8 states).'
  ],
  [
    'pyq_ga_052', 'Indian Geography', 'ga_geography__indian_geo__indian_geography', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'With which neighbouring country does India share its LONGEST international land border?',
    'भारत अपनी सबसे लंबी अंतर्राष्ट्रीय स्थलीय सीमा किस पड़ोसी देश के साथ साझा करता है?',
    ['China', 'Pakistan', 'Bangladesh', 'Nepal'],
    ['चीन', 'पाकिस्तान', 'बांग्लादेश', 'नेपाल'], 2,
    'India’s land borders descending order: Bangladesh (4,096.7 km) > China (3,488 km) > Pakistan (3,323 km) > Nepal (1,751 km) > Myanmar > Bhutan > Afghanistan (106 km).',
    'भारत की सबसे लंबी स्थलीय सीमा बांग्लादेश (4,096.7 किमी) और सबसे छोटी अफगानिस्तान (106 किमी) से लगती है।',
    'Mnemonic "BCPN MBA": Bangladesh > China > Pakistan > Nepal > Myanmar > Bhutan > Afghanistan.'
  ],
  [
    'pyq_ga_053', 'Indian Geography', 'ga_geography__indian_geo__rivers_lakes', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Which two major Peninsular rivers of India flow WESTWARD through rift valleys into the Arabian Sea?',
    'प्रायद्वीपीय भारत की कौन-सी दो प्रमुख नदियाँ भ्रंश घाटी (rift valley) से होकर पश्चिम की ओर अरब सागर में गिरती हैं?',
    ['Godavari and Krishna', 'Narmada and Tapi', 'Mahanadi and Kaveri', 'Chambal and Betwa'],
    ['गोदावरी और कृष्णा', 'नर्मदा और तापी', 'महानदी और कावेरी', 'चंबल और बेतवा'], 1,
    'Narmada (origin: Amarkantak) and Tapi (origin: Multai, Betul) flow west through rift valleys and form estuaries (not deltas).',
    'नर्मदा और तापी भ्रंश घाटियों से पश्चिम की ओर बहकर अरब सागर में एश्चुअरी बनाती हैं।',
    'West-flowing rift rivers = Narmada & Tapi (form estuaries, not deltas).'
  ],
  [
    'pyq_ga_054', 'Indian Geography', 'ga_geography__indian_geo__mountains_plateaus', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Which is the highest mountain peak located in the Western Ghats (and all of Peninsular India)?',
    'पश्चिमी घाट (और पूरे प्रायद्वीपीय भारत) की सबसे ऊँची पर्वत चोटी कौन-सी है?',
    ['Doda Betta', 'Anamudi', 'Mahendragiri', 'Guru Shikhar'],
    ['डोडाबेट्टा', 'अनामुडी', 'महेंद्रगिरि', 'गुरु शिखर'], 1,
    'Anamudi (2,695 m) in Kerala’s Anaimalai Hills is the highest peak of South India; Doda Betta (2,637 m) is the highest in the Nilgiris; Guru Shikhar (1,722 m) is the highest in Aravallis.',
    'अनामुडी (2,695 मी, केरल) दक्षिण भारत की सबसे ऊँची चोटी है। (डोडाबेट्टा = नीलगिरि; गुरु शिखर = अरावली)।',
    'Anamudi (2695m) > Doda Betta (2637m).'
  ],
  [
    'pyq_ga_055', 'Indian Geography', 'ga_geography__indian_geo__indian_geography', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Which latitude channel separates the Andaman Islands from the Nicobar Islands?',
    'कौन-सा अक्षांश चैनल अंडमान द्वीप समूह को निकोबार द्वीप समूह से अलग करता है?',
    ['Eight Degree Channel', 'Nine Degree Channel', 'Ten Degree Channel', 'Duncan Passage'],
    ['8 डिग्री चैनल', '9 डिग्री चैनल', '10 डिग्री चैनल', 'डंकन पास'], 2,
    'Ten Degree Channel separates Little Andaman from Car Nicobar. (8° = Minicoy & Maldives; 9° = Minicoy & Lakshadweep; Duncan Passage = South & Little Andaman).',
    '10 डिग्री चैनल अंडमान और निकोबार को अलग करता है। (8° मालदीव-मिनिकॉय; 9° मिनिकॉय-लक्षद्वीप)।',
    '8° Maldives-Minicoy | 9° Minicoy-Lakshadweep | 10° Andaman-Nicobar.'
  ],
  [
    'pyq_ga_056', 'Indian Geography', 'ga_geography__indian_geo__rivers_lakes', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Chilika Lake, India’s largest brackish water lagoon and first Ramsar Wetland site, is located in which state?',
    'भारत की सबसे बड़ी खारे पानी की लैगून झील और प्रथम रामसर स्थल "चिल्का झील" किस राज्य में स्थित है?',
    ['Andhra Pradesh', 'Odisha', 'Tamil Nadu', 'West Bengal'],
    ['आंध्र प्रदेश', 'ओडिशा', 'तमिलनाडु', 'पश्चिम बंगाल'], 1,
    'Chilika Lake in Odisha (along with Keoladeo National Park, Rajasthan) became India’s first Ramsar site in 1981.',
    'चिल्का झील ओडिशा में स्थित है और 1981 में भारत का पहला रामसर स्थल बनी थी।',
    'Chilika (Odisha) = Largest brackish lagoon; Wular (J&K) = Largest freshwater lake; Vembanad (Kerala) = Longest lake.'
  ],
  [
    'pyq_ga_057', 'Indian Geography', 'ga_geography__indian_geo__mountains_plateaus', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Nathu La and Jelep La mountain passes are located in which Indian state?',
    'नाथू ला और जेलेप ला पर्वतीय दर्रे भारत के किस राज्य में स्थित हैं?',
    ['Himachal Pradesh', 'Uttarakhand', 'Sikkim', 'Arunachal Pradesh'],
    ['हिमाचल प्रदेश', 'उत्तराखंड', 'सिक्किम', 'अरुणाचल प्रदेश'], 2,
    'Nathu La and Jelep La are in Sikkim (connecting to Tibet). (Shipki La, Rohtang, Baralacha La = HP; Lipulekh, Mana, Niti = Uttarakhand; Bomdi La, Diphu = Arunachal).',
    'नाथू ला और जेलेप ला दर्रे सिक्किम में स्थित हैं।',
    'Sikkim = Nathu La + Jelep La.'
  ],
  [
    'pyq_ga_058', 'Indian Geography', 'ga_geography__indian_geo__soils', 'tier1', 'easy', 'SSC CGL 2022 Tier-I PYQ',
    'Which soil type covers the largest geographical area (approx. 40%) of India, especially the Northern Plains?',
    'भारत के सर्वाधिक भौगोलिक क्षेत्रफल (लगभग 40%) पर, विशेषतः उत्तरी मैदानों में कौन-सी मिट्टी पाई जाती है?',
    ['Black (Regur) Soil', 'Alluvial Soil', 'Red Soil', 'Laterite Soil'],
    ['काली (रेगुर) मिट्टी', 'जलोढ़ मिट्टी (Alluvial)', 'लाल मिट्टी', 'लैटेराइट मिट्टी'], 1,
    'Alluvial soil (Bhangar = old alluvium, Khadar = new fertile alluvium) covers ~40% of India’s land area.',
    'जलोढ़ मिट्टी (खादर = नई, बांगर = पुरानी) भारत के लगभग 40% क्षेत्र में फैली है।',
    'Khadar = New fertile alluvium; Bhangar = Old alluvium.'
  ],
  [
    'pyq_ga_059', 'Indian Geography', 'ga_geography__indian_geo__indian_geography', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'The Indian Standard Time (IST) meridian (82°30′ E) passes through Mirzapur near Prayagraj and crosses how many Indian states?',
    'भारतीय मानक समय (IST) याम्योत्तर (82°30′ पूर्व) भारत के कितने राज्यों से होकर गुजरती है?',
    ['4', '5', '6', '8'], ['4', '5', '6', '8'], 1,
    'IST (82°30′ E, GMT+5:30) passes through 5 states: Uttar Pradesh, Madhya Pradesh, Chhattisgarh, Odisha, and Andhra Pradesh.',
    'IST (82°30′ E) 5 राज्यों (UP, MP, छत्तीसगढ़, ओडिशा, आंध्र प्रदेश) से होकर गुजरती है।',
    'Mnemonic "UMCOA": UP, MP, Chhattisgarh, Odisha, Andhra Pradesh (5 states).'
  ],
  [
    'pyq_ga_060', 'Indian Geography', 'ga_geography__environment_ecology__national_parks', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Which was the FIRST National Park established in India (originally Hailey National Park in 1936)?',
    'भारत में स्थापित प्रथम राष्ट्रीय उद्यान (मूलतः 1936 में हैली नेशनल पार्क) कौन-सा था?',
    ['Kanha National Park', 'Jim Corbett National Park', 'Kaziranga National Park', 'Gir National Park'],
    ['कान्हा राष्ट्रीय उद्यान', 'जिम कॉर्बेट राष्ट्रीय उद्यान', 'काजीरंगा राष्ट्रीय उद्यान', 'गिर राष्ट्रीय उद्यान'], 1,
    'Jim Corbett National Park (Uttarakhand), established in 1936 as Hailey National Park, was also the launch site of Project Tiger in 1973.',
    'जिम कॉर्बेट राष्ट्रीय उद्यान (उत्तराखंड, 1936) भारत का प्रथम राष्ट्रीय उद्यान था और यहीं से 1973 में प्रोजेक्ट टाइगर शुरू हुआ।',
    'First NP = Jim Corbett (1936); Project Tiger = 1973.'
  ],
];

export const SSC_PYQ_GA_A: PyqQuestionSeed[] = hydratePyqTuples('ga', GA_PART_A);
