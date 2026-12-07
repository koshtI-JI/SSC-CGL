export type CurrentAffairsCategory =
  | 'budget_economy'
  | 'schemes'
  | 'sports'
  | 'awards'
  | 'appointments_defence'
  | 'indexes_summits';

export interface CurrentAffairsCapsuleItem {
  id: string;
  monthLabel: string;
  category: CurrentAffairsCategory;
  titleEn: string;
  titleHi: string;
  summaryEn: string;
  summaryHi: string;
  examPointer: string;
  highYield: boolean;
}

export interface CurrentAffairsMcqItem {
  id: string;
  category: CurrentAffairsCategory;
  monthLabel: string;
  questionEn: string;
  questionHi: string;
  optionsEn: [string, string, string, string];
  optionsHi: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanationEn: string;
  explanationHi: string;
}

export const CURRENT_AFFAIRS_CATEGORIES: Array<{
  id: CurrentAffairsCategory;
  label: string;
  labelHi: string;
}> = [
  { id: 'budget_economy', label: 'Budget & Economy', labelHi: 'बजट व अर्थव्यवस्था' },
  { id: 'schemes', label: 'Govt Schemes', labelHi: 'सरकारी योजनाएँ' },
  { id: 'sports', label: 'Sports', labelHi: 'खेल-कूद' },
  { id: 'awards', label: 'Awards & Honours', labelHi: 'पुरस्कार व सम्मान' },
  { id: 'appointments_defence', label: 'ISRO, Defence & Polity', labelHi: 'इसरो, रक्षा व नियुक्तियाँ' },
  { id: 'indexes_summits', label: 'Indexes & Summits', labelHi: 'सूचकांक व शिखर सम्मेलन' },
];

export const CURRENT_AFFAIRS_CAPSULES: CurrentAffairsCapsuleItem[] = [
  {
    id: 'ca_01',
    monthLabel: 'Q1 2025–26',
    category: 'budget_economy',
    titleEn: 'Union Budget 2025–26: Zero Income Tax up to ₹12 Lakh (New Regime)',
    titleHi: 'केंद्रीय बजट 2025–26: नई कर व्यवस्था में ₹12 लाख तक शून्य आयकर',
    summaryEn:
      'Under the revised New Tax Regime, Section 87A rebate was raised so resident individuals earning up to ₹12 lakh (₹12.75 lakh for salaried with ₹75,000 standard deduction) pay zero income tax.',
    summaryHi:
      'संशोधित नई कर व्यवस्था के तहत धारा 87A की छूट बढ़ाकर ₹12 लाख (वेतनभोगियों के लिए ₹75,000 मानक कटौती सहित ₹12.75 लाख) तक आयकर शून्य किया गया।',
    examPointer: 'Standard deduction = ₹75,000; Fiscal Deficit target FY26 = 4.4% of GDP.',
    highYield: true,
  },
  {
    id: 'ca_02',
    monthLabel: 'Q1 2025–26',
    category: 'budget_economy',
    titleEn: '16th Finance Commission Chaired by Dr. Arvind Panagariya',
    titleHi: 'डॉ. अरविंद पनगढ़िया की अध्यक्षता में 16वाँ वित्त आयोग',
    summaryEn:
      'Constituted under Article 280 of the Constitution, the 16th Finance Commission makes tax-devolution recommendations for the five-year award period starting 1 April 2026.',
    summaryHi:
      'अनुच्छेद 280 के तहत गठित 16वाँ वित्त आयोग 1 अप्रैल 2026 से शुरू होने वाली पाँच-वर्षीय अवधि के लिए कर हस्तांतरण की सिफारिशें देता है।',
    examPointer: 'Art 280 · Chairman: Dr. Arvind Panagariya · Secretary: Ritvik Ranjanam Pandey.',
    highYield: true,
  },
  {
    id: 'ca_03',
    monthLabel: 'Q4 2024–25',
    category: 'budget_economy',
    titleEn: '26th Governor of RBI: Sanjay Malhotra Takes Charge',
    titleHi: 'संजय मल्होत्रा ने RBI के 26वें गवर्नर के रूप में कार्यभार संभाला',
    summaryEn:
      'Former Revenue Secretary Sanjay Malhotra succeeded Shaktikanta Das as the 26th Governor of the Reserve Bank of India in December 2024 for a three-year term.',
    summaryHi:
      'पूर्व राजस्व सचिव संजय मल्होत्रा ने दिसंबर 2024 में शक्तिकांत दास के स्थान पर RBI के 26वें गवर्नर का पदभार संभाला।',
    examPointer: 'RBI HQ: Mumbai · Established: 1 April 1935 (Hilton Young Commission).',
    highYield: true,
  },
  {
    id: 'ca_04',
    monthLabel: 'Q1 2025–26',
    category: 'budget_economy',
    titleEn: 'Makhana Board in Bihar & Kisan Credit Card Limit Raised to ₹5 Lakh',
    titleHi: 'बिहार में मखाना बोर्ड तथा किसान क्रेडिट कार्ड सीमा ₹5 लाख',
    summaryEn:
      'Union Budget 2025–26 announced a dedicated Makhana Board in Bihar to boost processing and exports, and raised the Modified Interest Subvention Scheme KCC loan limit from ₹3 lakh to ₹5 lakh.',
    summaryHi:
      'बजट 2025–26 में बिहार में मखाना बोर्ड की स्थापना और KCC ऋण सीमा ₹3 लाख से बढ़ाकर ₹5 लाख करने की घोषणा की गई।',
    examPointer: 'Mithila Makhana already holds a GI Tag from Bihar.',
    highYield: false,
  },
  {
    id: 'ca_05',
    monthLabel: 'Q1 2025–26',
    category: 'schemes',
    titleEn: 'PM Surya Ghar: Muft Bijli Yojana (300 Free Units/Month)',
    titleHi: 'पीएम सूर्य घर: मुफ्त बिजली योजना (300 यूनिट मुफ्त बिजली)',
    summaryEn:
      'Targets rooftop solar installations on 1 crore households with central financial subsidy up to ₹78,000 (for 3 kW+ systems) and up to 300 units of free electricity monthly.',
    summaryHi:
      '1 करोड़ घरों पर रूफटॉप सोलर लगाने का लक्ष्य, 3 kW तक के सिस्टम पर ₹78,000 तक सब्सिडी व प्रतिमाह 300 यूनिट मुफ्त बिजली।',
    examPointer: 'Ministry of New & Renewable Energy (MNRE) · Outlay ₹75,021 crore.',
    highYield: true,
  },
  {
    id: 'ca_06',
    monthLabel: 'Q4 2024–25',
    category: 'schemes',
    titleEn: 'Ayushman Bharat Expanded to All Senior Citizens Aged 70+ Years',
    titleHi: 'आयुष्मान भारत का विस्तार 70+ वर्ष के सभी वरिष्ठ नागरिकों तक',
    summaryEn:
      'Under Ayushman Vaya Vandana Card, all citizens aged 70 years and above receive ₹5 lakh annual free health insurance cover irrespective of family income.',
    summaryHi:
      'आयुष्मान वय वंदना कार्ड के तहत आय की परवाह किए बिना 70+ वर्ष के सभी नागरिकों को ₹5 लाख का वार्षिक मुफ्त स्वास्थ्य बीमा।',
    examPointer: 'AB-PMJAY launched 23 Sept 2018 (Ranchi, Jharkhand) · Implemented by NHA.',
    highYield: true,
  },
  {
    id: 'ca_07',
    monthLabel: 'Q1 2025–26',
    category: 'schemes',
    titleEn: 'Prime Minister Dhan-Dhaanya Krishi Yojana (100 Low-Productivity Districts)',
    titleHi: 'प्रधानमंत्री धन-धान्य कृषि योजना (100 कम उत्पादकता वाले जिले)',
    summaryEn:
      'Modeled on the Aspirational Districts Programme, this scheme targets 100 districts with low crop productivity and moderate credit to benefit ~1.7 crore farmers via irrigation and storage.',
    summaryHi:
      'आकांक्षी जिला कार्यक्रम की तर्ज पर 100 जिलों में फसल उत्पादकता, सिंचाई व भंडारण सुधार हेतु 1.7 करोड़ किसानों को लाभ।',
    examPointer: 'Announced in Union Budget 2025–26 along with 6-year Mission for Aatmanirbharta in Pulses.',
    highYield: false,
  },
  {
    id: 'ca_08',
    monthLabel: 'Q4 2024–25',
    category: 'schemes',
    titleEn: 'Unified Pension Scheme (UPS) for Central Government Employees',
    titleHi: 'केंद्र सरकार के कर्मचारियों के लिए एकीकृत पेंशन योजना (UPS)',
    summaryEn:
      'Effective from 1 April 2025, UPS offers assured pension of 50% of average basic pay drawn over the last 12 months before superannuation (for 25+ years of qualifying service) plus minimum ₹10,000/month after 10 years.',
    summaryHi:
      '1 अप्रैल 2025 से प्रभावी UPS में 25+ वर्ष सेवा पर अंतिम 12 माह के औसत मूल वेतन की 50% सुनिश्चित पेंशन व 10 वर्ष पर न्यूनतम ₹10,000/माह।',
    examPointer: 'Family pension = 60% of employee pension immediately before demise.',
    highYield: true,
  },
  {
    id: 'ca_09',
    monthLabel: 'Q4 2024–25',
    category: 'sports',
    titleEn: 'D. Gukesh Becomes Youngest-Ever World Chess Champion (Age 18)',
    titleHi: 'डी. गुकेश सबसे कम उम्र (18 वर्ष) के विश्व शतरंज चैंपियन बने',
    summaryEn:
      'Indian Grandmaster Dommaraju Gukesh defeated Ding Liren (7.5–6.5) in Singapore in December 2024 to become the 18th World Chess Champion and youngest in history, breaking Garry Kasparov’s record.',
    summaryHi:
      'भारतीय ग्रैंडमास्टर डी. गुकेश ने दिसंबर 2024 में सिंगापुर में डिंग लिरेन को 7.5–6.5 से हराकर 18वें व इतिहास के सबसे युवा विश्व शतरंज चैंपियन का खिताब जीता।',
    examPointer: '2nd Indian World Chess Champion after Viswanathan Anand · Won Khel Ratna 2024.',
    highYield: true,
  },
  {
    id: 'ca_10',
    monthLabel: 'Q1 2025–26',
    category: 'sports',
    titleEn: 'India Wins ICC Champions Trophy 2025 (Unbeaten Title)',
    titleHi: 'भारत ने ICC चैंपियंस ट्रॉफी 2025 का खिताब अजेय रहकर जीता',
    summaryEn:
      'India defeated New Zealand by 4 wickets in the final in Dubai (March 2025) under Rohit Sharma’s captaincy to clinch a record third ICC Champions Trophy title (2002*, 2013, 2025).',
    summaryHi:
      'रोहित शर्मा की कप्तानी में भारत ने मार्च 2025 में दुबई फाइनल में न्यूजीलैंड को 4 विकेट से हराकर रिकॉर्ड तीसरी बार चैंपियंस ट्रॉफी जीती।',
    examPointer: 'Player of the Tournament: Rachin Ravindra (NZ) · Player of the Final: Rohit Sharma.',
    highYield: true,
  },
  {
    id: 'ca_11',
    monthLabel: 'Q3 2024–25',
    category: 'sports',
    titleEn: 'Paris 2024 Olympics & Paralympics: India’s Historic Medal Tally',
    titleHi: 'पेरिस 2024 ओलंपिक व पैरालंपिक: भारत का ऐतिहासिक पदक प्रदर्शन',
    summaryEn:
      'India won 6 medals at Paris Olympics 2024 (1 Silver: Neeraj Chopra; 5 Bronze including Manu Bhaker’s historic two medals in shooting) and a record 29 medals (7 Gold) at Paris Paralympics 2024.',
    summaryHi:
      'पेरिस ओलंपिक में भारत ने 6 पदक (मनु भाकर ने एक ही ओलंपिक में 2 पदक) और पेरिस पैरालंपिक में रिकॉर्ड 29 पदक (7 स्वर्ण) जीते।',
    examPointer: 'Manu Bhaker = 1st Indian post-independence to win 2 medals in a single Olympics.',
    highYield: true,
  },
  {
    id: 'ca_12',
    monthLabel: 'Q1 2025–26',
    category: 'sports',
    titleEn: '38th National Games 2025 Hosted by Uttarakhand (Mascot: Mauli)',
    titleHi: '38वें राष्ट्रीय खेल 2025 का आयोजन उत्तराखंड में (शुभंकर: मौली)',
    summaryEn:
      'Uttarakhand hosted the 38th National Games (Jan–Feb 2025) with mascot "Mauli" (inspired by the Monal state bird). Services Sports Control Board (SSCB) topped the overall medal table.',
    summaryHi:
      'उत्तराखंड में आयोजित 38वें राष्ट्रीय खेलों का शुभंकर "मौली" (मोनाल पक्षी) था और सर्विसेज (SSCB) पदक तालिका में शीर्ष पर रहा।',
    examPointer: '39th National Games scheduled for Meghalaya.',
    highYield: false,
  },
  {
    id: 'ca_13',
    monthLabel: 'Q1 2025–26',
    category: 'awards',
    titleEn: 'Major Dhyan Chand Khel Ratna Award 2024 (4 Recipients)',
    titleHi: 'मेजर ध्यानचंद खेल रत्न पुरस्कार 2024 (4 विजेता)',
    summaryEn:
      'Awarded to D. Gukesh (Chess), Harmanpreet Singh (Hockey), Praveen Kumar (Para-Athletics High Jump), and Manu Bhaker (Shooting) for outstanding international performances.',
    summaryHi:
      'डी. गुकेश (शतरंज), हरमनप्रीत सिंह (हॉकी), प्रवीण कुमार (पैरा-एथलेटिक्स) और मनु भाकर (निशानेबाजी) को प्रदान किया गया।',
    examPointer: 'Highest sporting honour in India · Cash prize ₹25 lakh · Instituted 1991–92.',
    highYield: true,
  },
  {
    id: 'ca_14',
    monthLabel: 'Q1 2025–26',
    category: 'awards',
    titleEn: 'Padma Awards 2025: 139 Honours (7 Padma Vibhushan)',
    titleHi: 'पद्म पुरस्कार 2025: कुल 139 सम्मान (7 पद्म विभूषण)',
    summaryEn:
      'President of India approved 139 Padma Awards for 2025 — 7 Padma Vibhushan (including M. T. Vasudevan Nair, Osamu Suzuki, Sharda Sinha, Duvvur Nageshwar Reddy), 19 Padma Bhushan, and 113 Padma Shri.',
    summaryHi:
      '2025 के लिए 139 पद्म पुरस्कारों (7 पद्म विभूषण, 19 पद्म भूषण, 113 पद्म श्री) की घोषणा की गई।',
    examPointer: 'Announced annually on Republic Day eve · Instituted in 1954.',
    highYield: true,
  },
  {
    id: 'ca_15',
    monthLabel: 'Q4 2024–25',
    category: 'awards',
    titleEn: '58th Jnanpith Award: Gulzar (Urdu) & Jagadguru Rambhadracharya (Sanskrit)',
    titleHi: '58वाँ ज्ञानपीठ पुरस्कार: गुलज़ार (उर्दू) व जगद्गुरु रामभद्राचार्य (संस्कृत)',
    summaryEn:
      'India’s highest literary honour (instituted 1961, first awarded 1965 to G. Sankara Kurup) recognized Sanskrit scholar Rambhadracharya and renowned Urdu poet-lyricist Gulzar.',
    summaryHi:
      'भारत का सर्वोच्च साहित्यिक सम्मान 58वाँ ज्ञानपीठ पुरस्कार संस्कृत विद्वान रामभद्राचार्य और उर्दू कवि गुलज़ार को दिया गया।',
    examPointer: 'Jnanpith covers 22 Eighth Schedule languages + English.',
    highYield: true,
  },
  {
    id: 'ca_16',
    monthLabel: 'Q4 2024–25',
    category: 'awards',
    titleEn: 'Nobel Peace Prize 2024: Nihon Hidankyo (Japan)',
    titleHi: 'नोबेल शांति पुरस्कार 2024: निहोन हिदांक्यो (जापान)',
    summaryEn:
      'Awarded to Japanese grassroots organization Nihon Hidankyo (Hibakusha survivors of Hiroshima & Nagasaki) for efforts to achieve a nuclear-weapon-free world. Nobel Literature 2024 went to Han Kang (South Korea).',
    summaryHi:
      'परमाणु हथियार मुक्त विश्व के प्रयासों हेतु जापान के निहोन हिदांक्यो को शांति पुरस्कार तथा दक्षिण कोरिया की हान कांग को साहित्य का नोबेल मिला।',
    examPointer: 'Peace Prize is awarded in Oslo (Norway); all other 5 Nobel Prizes in Stockholm (Sweden).',
    highYield: true,
  },
  {
    id: 'ca_17',
    monthLabel: 'Q1 2025–26',
    category: 'appointments_defence',
    titleEn: 'ISRO SpaDeX Mission: India Becomes 4th Nation to Achieve Space Docking',
    titleHi: 'इसरो SpaDeX मिशन: अंतरिक्ष डॉकिंग करने वाला भारत 4वाँ देश बना',
    summaryEn:
      'In January 2025, ISRO successfully docked satellites SDX01 (Chaser) and SDX02 (Target) in orbit via PSLV-C60, joining the USA, Russia, and China as the 4th country to master orbital docking.',
    summaryHi:
      'जनवरी 2025 में PSLV-C60 से प्रक्षेपित SDX01 व SDX02 उपग्रहों की सफल डॉकिंग के साथ भारत अमेरिका, रूस व चीन के बाद चौथा देश बना।',
    examPointer: 'ISRO Chairman (Jan 2025): Dr. V. Narayanan (succeeded Dr. S. Somanath).',
    highYield: true,
  },
  {
    id: 'ca_18',
    monthLabel: 'Q1 2025–26',
    category: 'appointments_defence',
    titleEn: '26th Chief Election Commissioner (CEC) of India: Gyanesh Kumar',
    titleHi: 'ज्ञानेश कुमार बने भारत के 26वें मुख्य निर्वाचन आयुक्त (CEC)',
    summaryEn:
      'Gyanesh Kumar assumed charge as the 26th Chief Election Commissioner of India in February 2025 succeeding Rajiv Kumar, under the Chief Election Commissioner and Other Election Commissioners Act, 2023.',
    summaryHi:
      'फरवरी 2025 में ज्ञानेश कुमार ने राजीव कुमार के स्थान पर भारत के 26वें मुख्य निर्वाचन आयुक्त का पदभार संभाला।',
    examPointer: 'Election Commission of India = Article 324 · National Voters’ Day = 25 January.',
    highYield: true,
  },
  {
    id: 'ca_19',
    monthLabel: 'Q4 2024–25',
    category: 'appointments_defence',
    titleEn: '51st Chief Justice of India: Justice Sanjiv Khanna (followed by Justice B. R. Gavai)',
    titleHi: 'सुप्रीम कोर्ट के मुख्य न्यायाधीश: जस्टिस संजीव खन्ना (51वें) व जस्टिस बी. आर. गवई (52वें)',
    summaryEn:
      'Justice Sanjiv Khanna served as the 51st CJI (Nov 2024 – May 2025), succeeding Justice D. Y. Chandrachud, after which Justice Bhushan Ramkrishna Gavai became the 52nd Chief Justice of India.',
    summaryHi:
      'जस्टिस संजीव खन्ना 51वें CJI बने और मई 2025 में जस्टिस बी. आर. गवई ने भारत के 52वें मुख्य न्यायाधीश के रूप में शपथ ली।',
    examPointer: 'SC establishment: Article 124 · Retirement age of SC Judges = 65 years.',
    highYield: true,
  },
  {
    id: 'ca_20',
    monthLabel: 'Q4 2024–25',
    category: 'appointments_defence',
    titleEn: 'Five New Languages Granted Classical Language Status (Total: 11)',
    titleHi: 'पाँच नई भाषाओं को शास्त्रीय भाषा (Classical Language) का दर्जा (कुल: 11)',
    summaryEn:
      'In October 2024, Union Cabinet approved Classical Language status for Marathi, Pali, Prakrit, Assamese, and Bengali — raising India’s classical languages from 6 (Tamil, Sanskrit, Kannada, Telugu, Malayalam, Odia) to 11.',
    summaryHi:
      'अक्टूबर 2024 में मराठी, पाली, प्राकृत, असमिया व बंगाली को शास्त्रीय भाषा का दर्जा मिलने से कुल शास्त्रीय भाषाएँ 11 हो गईं।',
    examPointer: 'First Classical Language: Tamil (2004); Odia was 6th (2014).',
    highYield: true,
  },
  {
    id: 'ca_21',
    monthLabel: 'Q4 2024–25',
    category: 'indexes_summits',
    titleEn: 'Moidams of Assam Inscribed as India’s 43rd UNESCO World Heritage Site',
    titleHi: 'असम के मोइदम (Moidams) बने भारत के 43वें UNESCO विश्व धरोहर स्थल',
    summaryEn:
      'The mound-burial system of the Ahom Dynasty at Charaideo, Assam ("Moidams") was inscribed in July 2024 during the 46th UNESCO World Heritage Committee session hosted in New Delhi.',
    summaryHi:
      'नई दिल्ली में आयोजित 46वें UNESCO सत्र में अहोम राजवंश के समाधि-टीले "मोइदम" (चराईदेव, असम) को 43वाँ विश्व धरोहर स्थल घोषित किया गया।',
    examPointer: '41st = Santiniketan | 42nd = Sacred Ensembles of Hoysalas | 43rd = Moidams (Assam).',
    highYield: true,
  },
  {
    id: 'ca_22',
    monthLabel: 'Q1 2025–26',
    category: 'indexes_summits',
    titleEn: 'BRICS Expansion & 16th Summit (Kazan) / 17th Summit (Brazil)',
    titleHi: 'BRICS विस्तार तथा 16वाँ शिखर सम्मेलन (कज़ान) / 17वाँ (ब्राजील)',
    summaryEn:
      'BRICS expanded with Egypt, Ethiopia, Iran, UAE (2024) and Indonesia joined as a full member in January 2025. Russia hosted the 16th Summit in Kazan (Oct 2024); Brazil assumed the 2025 presidency.',
    summaryHi:
      'मिस्र, इथियोपिया, ईरान, UAE के बाद जनवरी 2025 में इंडोनेशिया BRICS का पूर्ण सदस्य बना। 16वाँ शिखर सम्मेलन कज़ान (रूस) में हुआ।',
    examPointer: 'New Development Bank (BRICS Bank) HQ: Shanghai, China.',
    highYield: true,
  },
  {
    id: 'ca_23',
    monthLabel: 'Q1 2025–26',
    category: 'indexes_summits',
    titleEn: 'India’s Ramsar Wetlands Cross 85+ Sites (Highest in Asia)',
    titleHi: 'भारत के रामसर आर्द्रभूमि स्थल 85+ के पार (एशिया में सर्वाधिक)',
    summaryEn:
      'With additions including Sakkarakottai & Therthangal (Tamil Nadu), Khecheopalri (Sikkim), and Udhwa Lake (Jharkhand), India maintains the highest number of Ramsar Sites in Asia; Tamil Nadu leads among states.',
    summaryHi:
      'तमिलनाडु, सिक्किम व झारखंड के नए स्थलों के साथ भारत में एशिया के सर्वाधिक रामसर स्थल हैं; राज्यों में तमिलनाडु शीर्ष पर है।',
    examPointer: 'Ramsar Convention signed: 2 Feb 1971 (Iran) · World Wetlands Day = 2 February.',
    highYield: true,
  },
  {
    id: 'ca_24',
    monthLabel: 'Q4 2024–25',
    category: 'indexes_summits',
    titleEn: 'COP29 Climate Summit Held in Baku, Azerbaijan (COP30: Belém, Brazil)',
    titleHi: 'COP29 जलवायु सम्मेलन बाकू (अज़रबैजान) में आयोजित (COP30: बेलेम, ब्राजील)',
    summaryEn:
      'UNFCCC COP29 in Baku agreed on the New Collective Quantified Goal (NCQG) pledging $300 billion per year by 2035 in climate finance for developing countries.',
    summaryHi:
      'बाकू में आयोजित COP29 में विकासशील देशों हेतु 2035 तक प्रतिवर्ष $300 बिलियन जलवायु वित्त (NCQG) पर सहमति बनी।',
    examPointer: 'COP28 = Dubai (UAE) | COP29 = Baku (Azerbaijan) | COP30 = Belém (Brazil).',
    highYield: false,
  },
];

export const CURRENT_AFFAIRS_MCQS: CurrentAffairsMcqItem[] = [
  {
    id: 'ca_q_01',
    category: 'budget_economy',
    monthLabel: 'Q1 2025–26',
    questionEn: 'Who is the Chairman of the 16th Finance Commission of India constituted under Article 280?',
    questionHi: 'अनुच्छेद 280 के अंतर्गत गठित भारत के 16वें वित्त आयोग के अध्यक्ष कौन हैं?',
    optionsEn: ['N. K. Singh', 'Dr. Arvind Panagariya', 'Y. V. Reddy', 'Suman Bery'],
    optionsHi: ['एन. के. सिंह', 'डॉ. अरविंद पनगढ़िया', 'वाई. वी. रेड्डी', 'सुमन बेरी'],
    correctIndex: 1,
    explanationEn: 'Dr. Arvind Panagariya (former Vice-Chairman of NITI Aayog) chairs the 16th Finance Commission for the 2026–2031 award cycle.',
    explanationHi: 'डॉ. अरविंद पनगढ़िया 16वें वित्त आयोग (2026–2031) के अध्यक्ष हैं।',
  },
  {
    id: 'ca_q_02',
    category: 'budget_economy',
    monthLabel: 'Q4 2024–25',
    questionEn: 'Who assumed charge as the 26th Governor of the Reserve Bank of India (RBI) in December 2024?',
    questionHi: 'दिसंबर 2024 में भारतीय रिजर्व बैंक (RBI) के 26वें गवर्नर का पदभार किसने संभाला?',
    optionsEn: ['Shaktikanta Das', 'Sanjay Malhotra', 'T. V. Somanathan', 'Ajay Seth'],
    optionsHi: ['शक्तिकांत दास', 'संजय मल्होत्रा', 'टी. वी. सोमनाथन', 'अजय सेठ'],
    correctIndex: 1,
    explanationEn: 'Sanjay Malhotra succeeded Shaktikanta Das as the 26th Governor of RBI in December 2024.',
    explanationHi: 'संजय मल्होत्रा ने शक्तिकांत दास के स्थान पर RBI के 26वें गवर्नर का कार्यभार संभाला।',
  },
  {
    id: 'ca_q_03',
    category: 'budget_economy',
    monthLabel: 'Q1 2025–26',
    questionEn: 'In Union Budget 2025–26, up to what annual income is zero income tax payable under the revised New Tax Regime (excluding standard deduction)?',
    questionHi: 'केंद्रीय बजट 2025–26 में संशोधित नई कर व्यवस्था के तहत कितनी वार्षिक आय (मानक कटौती के बिना) तक आयकर शून्य है?',
    optionsEn: ['₹7 lakh', '₹10 lakh', '₹12 lakh', '₹15 lakh'],
    optionsHi: ['₹7 लाख', '₹10 लाख', '₹12 लाख', '₹15 लाख'],
    correctIndex: 2,
    explanationEn: 'Section 87A rebate was enhanced to make annual income up to ₹12 lakh tax-free (₹12.75 lakh for salaried taxpayers with ₹75,000 standard deduction).',
    explanationHi: 'धारा 87A के तहत ₹12 लाख (वेतनभोगियों के लिए ₹12.75 लाख) तक आयकर शून्य किया गया।',
  },
  {
    id: 'ca_q_04',
    category: 'schemes',
    monthLabel: 'Q1 2025–26',
    questionEn: 'Under PM Surya Ghar: Muft Bijli Yojana, how many units of free electricity per month are targeted per beneficiary household?',
    questionHi: 'पीएम सूर्य घर: मुफ्त बिजली योजना के अंतर्गत प्रति लाभार्थी परिवार प्रतिमाह कितने यूनिट मुफ्त बिजली का लक्ष्य है?',
    optionsEn: ['150 units', '200 units', '300 units', '500 units'],
    optionsHi: ['150 यूनिट', '200 यूनिट', '300 यूनिट', '500 यूनिट'],
    correctIndex: 2,
    explanationEn: 'PM Surya Ghar targets 1 crore rooftop solar households providing up to 300 units of free electricity every month.',
    explanationHi: 'इस योजना में 1 करोड़ घरों को प्रतिमाह 300 यूनिट तक मुफ्त बिजली प्रदान करने का लक्ष्य है।',
  },
  {
    id: 'ca_q_05',
    category: 'schemes',
    monthLabel: 'Q4 2024–25',
    questionEn: 'Under the Unified Pension Scheme (UPS) effective April 2025, what percentage of the last 12 months’ average basic pay is guaranteed as pension after 25 years of service?',
    questionHi: 'अप्रैल 2025 से प्रभावी एकीकृत पेंशन योजना (UPS) में 25 वर्ष सेवा पर अंतिम 12 माह के औसत मूल वेतन का कितना प्रतिशत सुनिश्चित पेंशन है?',
    optionsEn: ['40%', '50%', '60%', '45%'],
    optionsHi: ['40%', '50%', '60%', '45%'],
    correctIndex: 1,
    explanationEn: 'UPS guarantees 50% of the average basic pay drawn over the last 12 months before retirement for employees completing at least 25 years of qualifying service.',
    explanationHi: 'UPS में 25 वर्ष सेवा पूर्ण करने पर अंतिम 12 माह के औसत मूल वेतन की 50% पेंशन सुनिश्चित है।',
  },
  {
    id: 'ca_q_06',
    category: 'sports',
    monthLabel: 'Q4 2024–25',
    questionEn: 'Whom did D. Gukesh defeat in December 2024 to become the youngest World Chess Champion in history?',
    questionHi: 'दिसंबर 2024 में इतिहास के सबसे युवा विश्व शतरंज चैंपियन बनने के लिए डी. गुकेश ने किसे हराया?',
    optionsEn: ['Magnus Carlsen', 'Ian Nepomniachtchi', 'Ding Liren', 'Hikaru Nakamura'],
    optionsHi: ['मैग्नस कार्लसन', 'इयान नेपोमनियाचची', 'डिंग लिरेन', 'हिकारू नाकामुरा'],
    correctIndex: 2,
    explanationEn: '18-year-old D. Gukesh defeated defending champion Ding Liren (China) by 7.5–6.5 in Singapore.',
    explanationHi: '18 वर्षीय डी. गुकेश ने सिंगापुर में चीन के डिंग लिरेन को 7.5–6.5 से पराजित किया।',
  },
  {
    id: 'ca_q_07',
    category: 'sports',
    monthLabel: 'Q1 2025–26',
    questionEn: 'Which team did India defeat in the final to win the ICC Champions Trophy 2025?',
    questionHi: 'ICC चैंपियंस ट्रॉफी 2025 के फाइनल में भारत ने किस टीम को हराया?',
    optionsEn: ['Australia', 'South Africa', 'New Zealand', 'England'],
    optionsHi: ['ऑस्ट्रेलिया', 'दक्षिण अफ्रीका', 'न्यूजीलैंड', 'इंग्लैंड'],
    correctIndex: 2,
    explanationEn: 'India defeated New Zealand by 4 wickets in Dubai (March 2025) to win its third ICC Champions Trophy.',
    explanationHi: 'भारत ने दुबई फाइनल में न्यूजीलैंड को 4 विकेट से हराकर तीसरी बार चैंपियंस ट्रॉफी जीती।',
  },
  {
    id: 'ca_q_08',
    category: 'sports',
    monthLabel: 'Q3 2024–25',
    questionEn: 'Who became the first Indian athlete in independent India to win two medals in a single edition of the Olympic Games (Paris 2024)?',
    questionHi: 'स्वतंत्र भारत में एक ही ओलंपिक खेलों (पेरिस 2024) में दो पदक जीतने वाली पहली भारतीय एथलीट कौन बनीं?',
    optionsEn: ['P. V. Sindhu', 'Manu Bhaker', 'Neeraj Chopra', 'Swapnil Kusale'],
    optionsHi: ['पी. वी. सिंधु', 'मनु भाकर', 'नीरज चोपड़ा', 'स्वप्निल कुसाले'],
    correctIndex: 1,
    explanationEn: 'Shooter Manu Bhaker won Bronze in Women’s 10m Air Pistol and another Bronze in 10m Air Pistol Mixed Team (with Sarabjot Singh).',
    explanationHi: 'निशानेबाज मनु भाकर ने महिलाओं की 10 मी एयर पिस्टल और मिक्स्ड टीम स्पर्धा में दो कांस्य पदक जीते।',
  },
  {
    id: 'ca_q_09',
    category: 'awards',
    monthLabel: 'Q4 2024–25',
    questionEn: 'Which organization won the 2024 Nobel Peace Prize for its activism against nuclear weapons?',
    questionHi: 'परमाणु हथियारों के विरुद्ध सक्रियता के लिए 2024 का नोबेल शांति पुरस्कार किस संगठन ने जीता?',
    optionsEn: ['ICAN', 'Nihon Hidankyo', 'Médecins Sans Frontières', 'World Food Programme'],
    optionsHi: ['ICAN', 'निहोन हिदांक्यो', 'मेडिसिंस सैंस फ्रंटियर्स', 'विश्व खाद्य कार्यक्रम'],
    correctIndex: 1,
    explanationEn: 'Nihon Hidankyo, representing Japanese atomic-bomb survivors (Hibakusha), received the 2024 Nobel Peace Prize.',
    explanationHi: 'हिरोशिमा-नागासाकी के उत्तरजीवियों के संगठन निहोन हिदांक्यो को 2024 का नोबेल शांति पुरस्कार मिला।',
  },
  {
    id: 'ca_q_10',
    category: 'awards',
    monthLabel: 'Q4 2024–25',
    questionEn: 'Who among the following received the 58th Jnanpith Award along with Jagadguru Rambhadracharya?',
    questionHi: 'जगद्गुरु रामभद्राचार्य के साथ 58वाँ ज्ञानपीठ पुरस्कार किसे प्रदान किया गया?',
    optionsEn: ['Damodar Mauzo', 'Gulzar', 'Nilmani Phookan', 'Amitav Ghosh'],
    optionsHi: ['दामोदर मौजो', 'गुलज़ार', 'नीलमणि फूकन', 'अमिताव घोष'],
    correctIndex: 1,
    explanationEn: 'Celebrated Urdu poet and lyricist Gulzar and Sanskrit scholar Jagadguru Rambhadracharya jointly received the 58th Jnanpith Award.',
    explanationHi: 'उर्दू कवि गुलज़ार और संस्कृत विद्वान जगद्गुरु रामभद्राचार्य को 58वाँ ज्ञानपीठ पुरस्कार दिया गया।',
  },
  {
    id: 'ca_q_11',
    category: 'appointments_defence',
    monthLabel: 'Q1 2025–26',
    questionEn: 'With the success of ISRO’s SpaDeX mission in January 2025, India became the ______ country in the world to achieve space docking.',
    questionHi: 'जनवरी 2025 में इसरो के SpaDeX मिशन की सफलता के साथ भारत अंतरिक्ष डॉकिंग करने वाला दुनिया का ______ देश बन गया।',
    optionsEn: ['Third', 'Fourth', 'Fifth', 'Sixth'],
    optionsHi: ['तीसरा', 'चौथा', 'पाँचवाँ', 'छठा'],
    correctIndex: 1,
    explanationEn: 'India became the 4th nation after the USA, Russia, and China to perform autonomous orbital docking of two spacecraft.',
    explanationHi: 'अमेरिका, रूस और चीन के बाद भारत अंतरिक्ष डॉकिंग करने वाला चौथा देश बना।',
  },
  {
    id: 'ca_q_12',
    category: 'appointments_defence',
    monthLabel: 'Q1 2025–26',
    questionEn: 'Who took charge as the 26th Chief Election Commissioner (CEC) of India in February 2025?',
    questionHi: 'फरवरी 2025 में भारत के 26वें मुख्य निर्वाचन आयुक्त (CEC) का पदभार किसने संभाला?',
    optionsEn: ['Rajiv Kumar', 'Gyanesh Kumar', 'Sukhbir Singh Sandhu', 'Vivek Joshi'],
    optionsHi: ['राजीव कुमार', 'ज्ञानेश कुमार', 'सुखबीर सिंह संधू', 'विवेक जोशी'],
    correctIndex: 1,
    explanationEn: 'Gyanesh Kumar became the 26th Chief Election Commissioner of India, succeeding Rajiv Kumar.',
    explanationHi: 'ज्ञानेश कुमार ने राजीव कुमार के स्थान पर 26वें मुख्य निर्वाचन आयुक्त का कार्यभार संभाला।',
  },
  {
    id: 'ca_q_13',
    category: 'appointments_defence',
    monthLabel: 'Q4 2024–25',
    questionEn: 'After adding Marathi, Pali, Prakrit, Assamese, and Bengali in October 2024, how many official Classical Languages does India have?',
    questionHi: 'अक्टूबर 2024 में मराठी, पाली, प्राकृत, असमिया व बंगाली जुड़ने के बाद भारत में कुल कितनी शास्त्रीय भाषाएँ हो गई हैं?',
    optionsEn: ['8', '9', '10', '11'],
    optionsHi: ['8', '9', '10', '11'],
    correctIndex: 3,
    explanationEn: '6 existing (Tamil, Sanskrit, Kannada, Telugu, Malayalam, Odia) + 5 newly added = 11 Classical Languages.',
    explanationHi: 'पहले से 6 भाषाएँ + 5 नई भाषाएँ = कुल 11 शास्त्रीय भाषाएँ।',
  },
  {
    id: 'ca_q_14',
    category: 'indexes_summits',
    monthLabel: 'Q4 2024–25',
    questionEn: 'The "Moidams" (mound-burial system of the Ahom Dynasty), inscribed as India’s 43rd UNESCO World Heritage Site, are located in which state?',
    questionHi: 'भारत के 43वें UNESCO विश्व धरोहर स्थल के रूप में शामिल अहोम राजवंश के "मोइदम" किस राज्य में स्थित हैं?',
    optionsEn: ['Meghalaya', 'Assam', 'Manipur', 'Arunachal Pradesh'],
    optionsHi: ['मेघालय', 'असम', 'मणिपुर', 'अरुणाचल प्रदेश'],
    correctIndex: 1,
    explanationEn: 'The Charaideo Moidams of the Ahom Dynasty are located in eastern Assam.',
    explanationHi: 'अहोम राजवंश के चराईदेव मोइदम असम राज्य में स्थित हैं।',
  },
  {
    id: 'ca_q_15',
    category: 'indexes_summits',
    monthLabel: 'Q1 2025–26',
    questionEn: 'Which Southeast Asian nation joined BRICS as a full member in January 2025?',
    questionHi: 'जनवरी 2025 में कौन-सा दक्षिण-पूर्व एशियाई देश BRICS का पूर्ण सदस्य बना?',
    optionsEn: ['Vietnam', 'Thailand', 'Indonesia', 'Malaysia'],
    optionsHi: ['वियतनाम', 'थाईलैंड', 'इंडोनेशिया', 'मलेशिया'],
    correctIndex: 2,
    explanationEn: 'Brazil announced Indonesia’s formal accession as a full BRICS member in January 2025.',
    explanationHi: 'जनवरी 2025 में इंडोनेशिया BRICS का पूर्ण सदस्य बना।',
  },
  {
    id: 'ca_q_16',
    category: 'indexes_summits',
    monthLabel: 'Q4 2024–25',
    questionEn: 'Where was the UNFCCC COP29 Climate Change Conference held in November 2024?',
    questionHi: 'नवंबर 2024 में UNFCCC COP29 जलवायु परिवर्तन सम्मेलन कहाँ आयोजित किया गया था?',
    optionsEn: ['Dubai, UAE', 'Baku, Azerbaijan', 'Belém, Brazil', 'Sharm el-Sheikh, Egypt'],
    optionsHi: ['दुबई, यूएई', 'बाकू, अज़रबैजान', 'बेलेम, ब्राजील', 'शर्म अल-शेख, मिस्र'],
    correctIndex: 1,
    explanationEn: 'COP29 was hosted in Baku, Azerbaijan in November 2024; COP30 is scheduled in Belém, Brazil.',
    explanationHi: 'COP29 का आयोजन बाकू (अज़रबैजान) में हुआ था; COP30 बेलेम (ब्राजील) में निर्धारित है।',
  },
];
