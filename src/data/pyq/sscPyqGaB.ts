import { hydratePyqTuples, type CompactPyqTuple, type PyqQuestionSeed } from './types';

// Part B: 60 authentic, factually verified SSC CGL GA PYQs (Geography/Env, Indian Economy, General Science, Static GK)
const GA_PART_B: CompactPyqTuple[] = [
  // --- GEOGRAPHY & ENVIRONMENT PART 2 (10) ---
  [
    'pyq_ga_061', 'World Geography', 'ga_geography__physical_world__solar_system_earth', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Which planet of our Solar System is known as "Earth’s Twin" and is also the hottest planet due to its dense CO₂ atmosphere?',
    'हमारे सौरमंडल का कौन-सा ग्रह "पृथ्वी की जुड़वाँ बहन" कहलाता है और घने CO₂ वायुमंडल के कारण सबसे गर्म ग्रह है?',
    ['Mercury', 'Venus', 'Mars', 'Jupiter'],
    ['बुध (Mercury)', 'शुक्र (Venus)', 'मंगल (Mars)', 'बृहस्पति (Jupiter)'], 1,
    'Venus is called Earth’s Twin (similar size/mass), Morning/Evening Star, rotates East-to-West (retrograde), and is the hottest planet due to runaway greenhouse effect.',
    'शुक्र (Venus) पृथ्वी की जुड़वाँ बहन, भोर/साँझ का तारा और सौरमंडल का सबसे गर्म ग्रह है।',
    'Hottest = Venus (NOT Mercury!). Rotates East->West: Venus & Uranus.'
  ],
  [
    'pyq_ga_062', 'Indian Geography', 'ga_geography__indian_geo__climate_monsoon', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Which Indian state receives the bulk of its annual rainfall from the Retreating (North-East) Monsoon during October–December?',
    'भारत का कौन-सा राज्य अक्टूबर-दिसंबर के दौरान लौटते हुए (उत्तर-पूर्वी) मानसून से अपनी अधिकांश वार्षिक वर्षा प्राप्त करता है?',
    ['Kerala', 'Tamil Nadu', 'Maharashtra', 'Gujarat'],
    ['केरल', 'तमिलनाडु', 'महाराष्ट्र', 'गुजरात'], 1,
    'The Coromandel Coast of Tamil Nadu lies in the rain shadow of the Western Ghats during SW monsoon and receives most rainfall from the NE (retreating) monsoon.',
    'तमिलनाडु (कोरोमंडल तट) दक्षिण-पश्चिम मानसून के वृष्टि-छाया क्षेत्र में आता है और उत्तर-पूर्वी मानसून से सर्वाधिक वर्षा पाता है।',
    'SW Monsoon hits Kerala first (~1 June); NE Retreating Monsoon rains heavily on Tamil Nadu.'
  ],
  [
    'pyq_ga_063', 'Indian Geography', 'ga_geography__environment_ecology__national_parks', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Which was the FIRST Biosphere Reserve established in India in 1986?',
    '1986 में भारत में स्थापित प्रथम बायोस्फीयर रिजर्व (जैवमंडल आरक्षित क्षेत्र) कौन-सा था?',
    ['Nanda Devi', 'Nilgiri', 'Sundarbans', 'Gulf of Mannar'],
    ['नंदा देवी', 'नीलगिरि', 'सुंदरबन', 'मन्नार की खाड़ी'], 1,
    'Nilgiri Biosphere Reserve (spanning Tamil Nadu, Kerala, and Karnataka) was established in 1986 as India’s first Biosphere Reserve.',
    'नीलगिरि बायोस्फीयर रिजर्व (तमिलनाडु, केरल, कर्नाटक) 1986 में भारत का पहला बायोस्फीयर रिजर्व बना।',
    'First NP = Jim Corbett (1936); First Biosphere Reserve = Nilgiri (1986).'
  ],
  [
    'pyq_ga_064', 'Indian Geography', 'ga_geography__indian_geo__rivers_lakes', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Majuli, the world’s largest inhabited river island, is formed by which river in Assam?',
    'विश्व का सबसे बड़ा आबाद नदी द्वीप "माजुली" असम में किस नदी द्वारा निर्मित है?',
    ['Ganga', 'Brahmaputra', 'Barak', 'Subansiri'],
    ['गंगा', 'ब्रह्मपुत्र', 'बराक', 'सुबनसिरी'], 1,
    'Majuli Island sits in the Brahmaputra river in Assam and is India’s first island district.',
    'माजुली द्वीप असम में ब्रह्मपुत्र नदी पर स्थित विश्व का सबसे बड़ा नदी द्वीप है।',
    'Brahmaputra names: Tsangpo (Tibet) -> Dihang (Arunachal) -> Brahmaputra (Assam) -> Jamuna (Bangladesh).'
  ],
  [
    'pyq_ga_065', 'Environment & Ecology', 'ga_geography__environment_ecology__environment_ecology', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'The Montreal Protocol (1987) is an international environmental treaty signed to protect which part of the Earth’s system?',
    'मॉन्ट्रियल प्रोटोकॉल (1987) पृथ्वी की किस प्रणाली की सुरक्षा हेतु हस्ताक्षरित अंतर्राष्ट्रीय संधि है?',
    ['Tropical Rainforests', 'Stratospheric Ozone Layer', 'Coral Reefs', 'Wetland Ecosystems'],
    ['उष्णकटिबंधीय वर्षावन', 'समतापमंडलीय ओजोन परत', 'प्रवाल भित्तियाँ', 'आर्द्रभूमि पारिस्थितिकी'], 1,
    'Montreal Protocol (16 Sept 1987 — World Ozone Day) phases out ozone-depleting substances like CFCs. (Ramsar 1971 = Wetlands; Kyoto 1997 = Greenhouse gases).',
    'मॉन्ट्रियल प्रोटोकॉल (16 सितंबर 1987) CFC जैसे ओजोन-क्षरणकारी पदार्थों को समाप्त करने हेतु है।',
    '1971 Ramsar (Wetlands) | 1987 Montreal (Ozone) | 1997 Kyoto (GHGs) | 2015 Paris (Climate).'
  ],
  [
    'pyq_ga_066', 'Indian Geography', 'ga_geography__indian_geo__minerals_industries', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'The Khetri mines in Rajasthan are historically famous for the production of which mineral?',
    'राजस्थान की खेतड़ी खदानें ऐतिहासिक रूप से किस खनिज के उत्पादन के लिए प्रसिद्ध हैं?',
    ['Iron Ore', 'Copper', 'Bauxite', 'Mica'],
    ['लौह अयस्क', 'ताँबा (Copper)', 'बॉक्साइट', 'अभ्रक (Mica)'], 1,
    'Khetri (Jhunjhunu, Rajasthan) is famous for copper. (Panna = Diamond; Kolar = Gold; Jaduguda = Uranium; Digboi = First Oil Refinery).',
    'खेतड़ी (राजस्थान) ताँबे (Copper) के लिए प्रसिद्ध है। (जादूगोड़ा = यूरेनियम; पन्ना = हीरा)।',
    'Khetri = Copper | Jaduguda = Uranium | Digboi = Petroleum.'
  ],
  [
    'pyq_ga_067', 'Indian Geography', 'ga_geography__indian_geo__agriculture', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Who is revered as the "Father of the Green Revolution in India" (awarded Bharat Ratna posthumously in 2024)?',
    '"भारत में हरित क्रांति के जनक" के रूप में किसे जाना जाता है (जिन्हें 2024 में मरणोपरांत भारत रत्न मिला)?',
    ['Verghese Kurien', 'M. S. Swaminathan', 'Norman Borlaug', 'Sam Pitroda'],
    ['वर्गीज कुरियन', 'एम. एस. स्वामीनाथन', 'नॉर्मन बोरलॉग', 'सैम पित्रोदा'], 1,
    'Dr. M. S. Swaminathan led India’s Green Revolution (HYV wheat/rice). Norman Borlaug = Father of Global Green Revolution; Verghese Kurien = White Revolution (Operation Flood).',
    'डॉ. एम. एस. स्वामीनाथन भारत में हरित क्रांति के जनक हैं। (वर्गीज कुरियन = श्वेत क्रांति)।',
    'Swaminathan = India Green Rev | Borlaug = World Green Rev | Kurien = White Rev (Milk).'
  ],
  [
    'pyq_ga_068', 'World Geography', 'ga_geography__physical_world__world_geography', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Which strait separates India (Tamil Nadu) from Sri Lanka?',
    'कौन-सी जलसंधि भारत (तमिलनाडु) को श्रीलंका से अलग करती है?',
    ['Malacca Strait', 'Palk Strait', 'Hormuz Strait', 'Bering Strait'],
    ['मलक्का जलसंधि', 'पाक जलसंधि (Palk Strait)', 'होर्मुज जलसंधि', 'बेरिंग जलसंधि'], 1,
    'Palk Strait and the Gulf of Mannar separate Tamil Nadu (India) from Northern Sri Lanka.',
    'पाक जलसंधि (Palk Strait) और मन्नार की खाड़ी भारत को श्रीलंका से अलग करती हैं।',
    'Palk Strait = India–Sri Lanka; Malacca = Malaysia–Indonesia (Sumatra).'
  ],
  [
    'pyq_ga_069', 'Indian Geography', 'ga_geography__indian_geo__rivers_lakes', 'tier2', 'medium', 'SSC CGL 2024 Tier-II PYQ',
    'Hirakud Dam, the longest earthen dam in India, is built across which river in Odisha?',
    'भारत का सबसे लंबा मिट्टी का बाँध "हीराकुंड बाँध" ओडिशा में किस नदी पर बना है?',
    ['Godavari', 'Mahanadi', 'Krishna', 'Narmada'],
    ['गोदावरी', 'महानदी', 'कृष्णा', 'नर्मदा'], 1,
    'Hirakud Dam is on the Mahanadi (Odisha). (Tehri = Bhagirathi, highest dam; Bhakra Nangal = Sutlej; Nagarjuna Sagar = Krishna; Sardar Sarovar = Narmada).',
    'हीराकुंड बाँध ओडिशा में महानदी पर स्थित है। (टिहरी = भागीरथी, सबसे ऊँचा बाँध)।',
    'Longest = Hirakud (Mahanadi); Highest = Tehri (Bhagirathi).'
  ],
  [
    'pyq_ga_070', 'World Geography', 'ga_geography__physical_world__climatology_oceanography', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'In which layer of the Earth’s atmosphere do virtually all weather phenomena (clouds, rain, thunderstorms) occur?',
    'पृथ्वी के वायुमंडल की किस परत में लगभग सभी मौसमी घटनाएँ (बादल, वर्षा, आँधी) घटित होती हैं?',
    ['Troposphere', 'Stratosphere', 'Mesosphere', 'Thermosphere'],
    ['क्षोभमंडल (Troposphere)', 'समतापमंडल (Stratosphere)', 'मध्यमंडल (Mesosphere)', 'तापमंडल (Thermosphere)'], 0,
    'Troposphere (lowest layer) hosts weather; Stratosphere contains the ozone layer and jet flight paths; Mesosphere burns meteors; Ionosphere reflects radio waves.',
    'क्षोभमंडल (Troposphere) सबसे निचली परत है जहाँ सभी मौसमी घटनाएँ होती हैं।',
    'Order bottom-up: Troposphere (Weather) -> Stratosphere (Ozone) -> Mesosphere (Meteors) -> Thermosphere/Ionosphere (Radio).'
  ],

  // --- INDIAN ECONOMY (16) ---
  [
    'pyq_ga_071', 'Indian Economy', 'ga_economy__banking_fiscal__rbi', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'The Reserve Bank of India (RBI) was established on 1 April 1935 on the recommendation of which commission?',
    'भारतीय रिजर्व बैंक (RBI) की स्थापना 1 अप्रैल 1935 को किस आयोग की सिफारिश पर की गई थी?',
    ['Simon Commission', 'Hilton Young Commission', 'Narasimham Committee', 'Kelkar Committee'],
    ['साइमन कमीशन', 'हिल्टन यंग कमीशन', 'नरसिम्हम समिति', 'केलकर समिति'], 1,
    'Hilton Young Commission (Royal Commission on Indian Currency and Finance, 1926) recommended setting up RBI under the RBI Act, 1934; it was nationalized on 1 Jan 1949.',
    'हिल्टन यंग आयोग की सिफारिश पर 1 अप्रैल 1935 को RBI की स्थापना हुई और 1 जनवरी 1949 को इसका राष्ट्रीयकरण हुआ।',
    'RBI: Hilton Young Commission -> Est. 1 Apr 1935 -> Nationalized 1 Jan 1949.'
  ],
  [
    'pyq_ga_072', 'Indian Economy', 'ga_economy__development_schemes__planning_development', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'India’s Second Five-Year Plan (1956–1961), focused on rapid heavy industrialization, was based on which economic model?',
    'तीव्र भारी औद्योगीकरण पर केंद्रित भारत की द्वितीय पंचवर्षीय योजना (1956–1961) किस आर्थिक मॉडल पर आधारित थी?',
    ['Harrod-Domar Model', 'P. C. Mahalanobis Model', 'Gadgil Formula', 'Rao-Manmohan Model'],
    ['हैरोड-डोमर मॉडल', 'पी. सी. महालनोबिस मॉडल', 'गाडगिल फॉर्मूला', 'राव-मनमोहन मॉडल'], 1,
    '1st FYP (1951–56) = Harrod-Domar Model (Agriculture); 2nd FYP (1956–61) = P. C. Mahalanobis Model (Heavy Industries — Bhilai, Durgapur, Rourkela steel plants).',
    'प्रथम पंचवर्षीय योजना हैरोड-डोमर मॉडल (कृषि) और द्वितीय योजना पी. सी. महालनोबिस मॉडल (भारी उद्योग) पर आधारित थी।',
    '1st FYP = Harrod-Domar; 2nd FYP = Mahalanobis; 5th FYP = Garibi Hatao.'
  ],
  [
    'pyq_ga_073', 'Indian Economy', 'ga_economy__banking_fiscal__monetary_policy', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'What is the Cash Reserve Ratio (CRR) mandated by the Reserve Bank of India?',
    'भारतीय रिजर्व बैंक द्वारा निर्धारित नकद आरक्षित अनुपात (CRR) क्या है?',
    ['Minimum cash percentage banks must keep with RBI without earning interest', 'Rate at which RBI lends overnight to banks', 'Percentage of deposits banks invest in gold and government securities', 'Maximum interest rate banks can charge farmers'],
    ['न्यूनतम नकद प्रतिशत जो बैंकों को बिना ब्याज RBI के पास रखना होता है', 'वह दर जिस पर RBI बैंकों को ऋण देता है', 'सोने व सरकारी प्रतिभूतियों में निवेश प्रतिशत', 'किसानों हेतु अधिकतम ब्याज दर'], 0,
    'CRR is the share of Net Demand and Time Liabilities (NDTL) commercial banks must hold in CASH with RBI; SLR is kept by banks themselves in liquid assets (cash/gold/G-Secs).',
    'CRR वह नकद अनुपात है जो बैंक RBI के पास रखते हैं, जबकि SLR बैंक स्वयं अपने पास नकद/सोना/सरकारी बॉन्ड में रखते हैं।',
    'CRR = Cash with RBI; SLR = Liquid assets with Bank itself.'
  ],
  [
    'pyq_ga_074', 'Indian Economy', 'ga_economy__macro_basics__gdp_gnp', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'How is Net National Product (NNP) calculated from Gross National Product (GNP)?',
    'सकल राष्ट्रीय उत्पाद (GNP) से शुद्ध राष्ट्रीय उत्पाद (NNP) की गणना कैसे की जाती है?',
    ['GNP + Indirect Taxes', 'GNP − Depreciation', 'GNP − Net Factor Income from Abroad', 'GNP + Subsidies'],
    ['GNP + अप्रत्यक्ष कर', 'GNP − मूल्यह्रास (Depreciation)', 'GNP − विदेशों से शुद्ध कारक आय', 'GNP + सब्सिडी'], 1,
    'Gross − Depreciation = Net (so NNP = GNP − Depreciation). Note: National Income is officially NNP at Factor Cost (NNP_FC).',
    'सकल (Gross) से मूल्यह्रास (Depreciation) घटाने पर शुद्ध (Net) प्राप्त होता है: NNP = GNP − Depreciation।',
    'Gross -> Net = subtract Depreciation; Domestic -> National = add NFIA.'
  ],
  [
    'pyq_ga_075', 'Indian Economy', 'ga_economy__banking_fiscal__fiscal_policy', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'What is the formula for calculating "Primary Deficit" in the Union Budget?',
    'केंद्रीय बजट में "प्राथमिक घाटा (Primary Deficit)" की गणना का सूत्र क्या है?',
    ['Revenue Expenditure − Revenue Receipts', 'Fiscal Deficit − Interest Payments', 'Total Expenditure − Total Receipts', 'Fiscal Deficit − Revenue Deficit'],
    ['राजस्व व्यय − राजस्व प्राप्तियाँ', 'राजकोषीय घाटा − ब्याज भुगतान', 'कुल व्यय − कुल प्राप्तियाँ', 'राजकोषीय घाटा − राजस्व घाटा'], 1,
    'Primary Deficit = Fiscal Deficit − Interest Payments on previous borrowings. It shows borrowing needed strictly for current-year expenses excluding past debt interest.',
    'प्राथमिक घाटा = राजकोषीय घाटा − ब्याज भुगतान।',
    'Primary Deficit = Fiscal Deficit − Interest Payments (most-asked Budget formula!).'
  ],
  [
    'pyq_ga_076', 'Indian Economy', 'ga_economy__development_schemes__planning_development', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'NITI Aayog (National Institution for Transforming India) replaced the Planning Commission on which date?',
    'नीति आयोग (NITI Aayog) ने किस तिथि को योजना आयोग का स्थान लिया था?',
    ['1 January 2014', '1 January 2015', '1 April 2015', '15 August 2014'],
    ['1 जनवरी 2014', '1 जनवरी 2015', '1 अप्रैल 2015', '15 अगस्त 2014'], 1,
    'NITI Aayog was formed on 1 January 2015 as an executive non-constitutional think tank with the Prime Minister as its ex-officio Chairperson.',
    'नीति आयोग की स्थापना 1 जनवरी 2015 को हुई; प्रधानमंत्री इसके पदेन अध्यक्ष होते हैं।',
    '1 Jan 2015 = NITI Aayog; non-constitutional & non-statutory body.'
  ],
  [
    'pyq_ga_077', 'Indian Economy', 'ga_economy__banking_fiscal__capital_money_markets', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'NABARD (National Bank for Agriculture and Rural Development) was established on 12 July 1982 on the recommendation of which committee?',
    'नाबार्ड (NABARD) की स्थापना 12 जुलाई 1982 को किस समिति की सिफारिश पर हुई थी?',
    ['B. Sivaraman Committee', 'Tendulkar Committee', 'Rangarajan Committee', 'Chakravarty Committee'],
    ['बी. शिवरामन समिति', 'तेंदुलकर समिति', 'रंगराजन समिति', 'चक्रवर्ती समिति'], 0,
    'NABARD (HQ: Mumbai) was set up in 1982 during the 6th Five-Year Plan based on the B. Sivaraman Committee (CRAFICARD) recommendations.',
    'नाबार्ड (मुख्यालय: मुंबई) की स्थापना 1982 में बी. शिवरामन समिति की सिफारिश पर 6वीं पंचवर्षीय योजना में हुई।',
    'NABARD = 1982 + Sivaraman Committee + 6th FYP.'
  ],
  [
    'pyq_ga_078', 'Indian Economy', 'ga_economy__macro_basics__inflation', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'What economic condition is described by "Stagflation"?',
    '"स्टैगफ्लेशन (Stagflation)" किस आर्थिक स्थिति को दर्शाता है?',
    ['High growth with falling prices', 'High inflation coupled with stagnant growth and high unemployment', 'Zero inflation with full employment', 'Deflation caused by excess agricultural output'],
    ['उच्च विकास और घटती कीमतें', 'उच्च मुद्रास्फीति के साथ धीमी विकास दर व उच्च बेरोजगारी', 'शून्य मुद्रास्फीति व पूर्ण रोजगार', 'अधिक कृषि उत्पादन से अपस्फीति'], 1,
    'Stagflation combines economic Stagnation (slow GDP + high unemployment) with persistent high Inflation.',
    'स्टैगफ्लेशन = आर्थिक मंदी/बेरोजगारी + उच्च मुद्रास्फीति (दोनों एक साथ)।',
    'Stag (Stagnation) + Flation (Inflation).'
  ],
  [
    'pyq_ga_079', 'Indian Economy', 'ga_economy__macro_basics__basic_economics', 'tier2', 'medium', 'SSC CGL 2024 Tier-II PYQ',
    'According to the Phillips Curve in macroeconomics, what is the short-run relationship between inflation and unemployment?',
    'समष्टि अर्थशास्त्र में फिलिप्स वक्र (Phillips Curve) के अनुसार अल्पकाल में मुद्रास्फीति और बेरोजगारी के बीच क्या संबंध होता है?',
    ['Direct (positive) relationship', 'Inverse (negative) relationship', 'No relationship', 'Exponential growth'],
    ['प्रत्यक्ष (धनात्मक) संबंध', 'विपरीत (ऋणात्मक) संबंध', 'कोई संबंध नहीं', 'चरघातांकी वृद्धि'], 1,
    'The Phillips Curve shows an inverse trade-off in the short run: lower unemployment tends to accompany higher inflation, and vice versa.',
    'फिलिप्स वक्र मुद्रास्फीति और बेरोजगारी के बीच विपरीत (Inverse) संबंध दर्शाता है।',
    'Phillips Curve = Inflation vs Unemployment (Inverse); Lorenz/Gini = Inequality; Laffer Curve = Tax Rate vs Tax Revenue.'
  ],
  [
    'pyq_ga_080', 'Indian Economy', 'ga_economy__banking_fiscal__money_banking', 'tier2', 'hard', 'SSC CGL 2023 Tier-II PYQ',
    'In RBI’s monetary aggregates, which measure is officially termed "Broad Money" (the most widely tracked money supply measure in India)?',
    'RBI के मौद्रिक समुच्चयों में किसे आधिकारिक रूप से "व्यापक मुद्रा (Broad Money)" कहा जाता है?',
    ['M0', 'M1', 'M2', 'M3'], ['M0', 'M1', 'M2', 'M3'], 3,
    'M1 = Narrow Money (most liquid); M3 = M1 + Net Time Deposits of Commercial Banks = Broad Money; M0 = Reserve Money / High-Powered Money.',
    'M1 को संकीर्ण मुद्रा (Narrow Money) और M3 को व्यापक मुद्रा (Broad Money) कहा जाता है।',
    'M0 = Reserve Money | M1 = Narrow Money | M3 = Broad Money.'
  ],
  [
    'pyq_ga_081', 'Indian Economy', 'ga_economy__development_schemes__poverty_employment', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'When more workers are employed on a farm than are actually required, so the marginal productivity of extra workers is zero, this unemployment is called:',
    'जब किसी खेत में आवश्यकता से अधिक श्रमिक लगे हों और अतिरिक्त श्रमिकों की सीमांत उत्पादकता शून्य हो, तो इसे कौन-सी बेरोजगारी कहते हैं?',
    ['Frictional Unemployment', 'Disguised Unemployment', 'Cyclical Unemployment', 'Structural Unemployment'],
    ['घर्षणात्मक बेरोजगारी', 'प्रच्छन्न (छिपी) बेरोजगारी (Disguised)', 'चक्रीय बेरोजगारी', 'संरचनात्मक बेरोजगारी'], 1,
    'Disguised unemployment occurs widely in Indian agriculture where removing surplus workers does not reduce total output (Marginal Product = 0).',
    'कृषि क्षेत्र में अतिरिक्त श्रमिकों की सीमांत उत्पादकता शून्य होने की स्थिति प्रच्छन्न बेरोजगारी कहलाती है।',
    'Marginal Productivity = 0 => Disguised Unemployment.'
  ],
  [
    'pyq_ga_082', 'Indian Economy', 'ga_economy__banking_fiscal__capital_money_markets', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Which statutory body regulates India’s stock exchanges and capital markets (granted statutory status in 1992)?',
    'भारत के शेयर बाजारों और पूँजी बाजार का विनियामक वैधानिक निकाय (1992 में वैधानिक दर्जा प्राप्त) कौन-सा है?',
    ['RBI', 'SEBI', 'IRDAI', 'PFRDA'], ['RBI', 'SEBI', 'IRDAI', 'PFRDA'], 1,
    'SEBI (Securities and Exchange Board of India, HQ: Mumbai) was set up in 1988 and given statutory powers via the SEBI Act, 1992.',
    'SEBI (भारतीय प्रतिभूति और विनिमय बोर्ड) पूँजी बाजार का विनियामक है (1992 अधिनियम)।',
    'SEBI = Capital market | IRDAI = Insurance | PFRDA = Pension | TRAI = Telecom.'
  ],

  // --- GENERAL SCIENCE: PHYSICS, CHEMISTRY, BIOLOGY (22) ---
  [
    'pyq_ga_083', 'Physics', 'ga_science__physics_chem__units_measurements', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'What is the SI unit of Power of a Lens?',
    'लेंस की क्षमता (Power of a Lens) का SI मात्रक क्या है?',
    ['Watt', 'Dioptre', 'Candela', 'Lumen'],
    ['वाट', 'डायोप्टर (Dioptre)', 'कैंडेला', 'ल्यूमेन'], 1,
    'Power of a lens P = 1 / f (in metres), measured in Dioptre (D). Convex lens has positive power (+D), concave lens has negative power (−D).',
    'लेंस की क्षमता P = 1/f (मीटर में) का SI मात्रक डायोप्टर (Dioptre) है।',
    'Lens Power = Dioptre; Luminous Intensity = Candela; Magnetic Flux = Weber.'
  ],
  [
    'pyq_ga_084', 'Physics', 'ga_science__physics_chem__physics', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Which optical phenomenon explains the sparkling of a diamond and the working of optical fibre cables?',
    'हीरे की चमक और ऑप्टिकल फाइबर केबल की कार्यप्रणाली किस प्रकाशीय घटना पर आधारित है?',
    ['Dispersion of Light', 'Total Internal Reflection', 'Diffraction of Light', 'Polarization'],
    ['प्रकाश का वर्ण-विक्षेपण', 'पूर्ण आंतरिक परावर्तन (Total Internal Reflection)', 'विवर्तन', 'ध्रुवण'], 1,
    'Total Internal Reflection (TIR) occurs when light travels from a denser to a rarer medium at an angle exceeding the critical angle — explaining mirage, diamond brilliance, and optical fibres.',
    'पूर्ण आंतरिक परावर्तन (TIR) के कारण हीरा चमकता है, मरीचिका बनती है और ऑप्टिकल फाइबर कार्य करता है।',
    'TIR examples: Optical fibre, Mirage, Sparkling Diamond, Endoscope.'
  ],
  [
    'pyq_ga_085', 'Physics', 'ga_science__physics_chem__physics', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Which type of mirror is used by dentists to see an enlarged image of teeth and in vehicle headlights as reflectors?',
    'दंत चिकित्सक दाँतों का बड़ा प्रतिबिंब देखने और वाहनों की हेडलाइट में परावर्तक के रूप में किस दर्पण का उपयोग करते हैं?',
    ['Convex Mirror', 'Concave Mirror', 'Plane Mirror', 'Cylindrical Mirror'],
    ['उत्तल दर्पण', 'अवतल दर्पण (Concave Mirror)', 'समतल दर्पण', 'बेलनाकार दर्पण'], 1,
    'Concave mirrors magnify close objects (dentist/shaving mirror) and focus parallel beams (headlights, solar furnaces). Convex mirrors are used as rear-view side mirrors.',
    'अवतल दर्पण दंत चिकित्सा, शेविंग दर्पण व हेडलाइट में; उत्तल दर्पण वाहनों के साइड/रियर-व्यू मिरर में प्रयुक्त होता है।',
    'Concave = Dentist, Shaving, Headlight; Convex = Rear-view mirror (wider field).'
  ],
  [
    'pyq_ga_086', 'Physics', 'ga_science__physics_chem__physics', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Which defect of human vision (Myopia / near-sightedness) is corrected using a Concave lens?',
    'निकट दृष्टि दोष (Myopia) के निवारण हेतु किस लेंस का उपयोग किया जाता है?',
    ['Convex lens', 'Concave lens', 'Bifocal lens', 'Cylindrical lens'],
    ['उत्तल लेंस', 'अवतल लेंस (Concave lens)', 'द्विफोकसी लेंस', 'बेलनाकार लेंस'], 1,
    'Myopia (short-sightedness: image forms in front of retina) -> Concave lens. Hypermetropia (far-sightedness) -> Convex lens. Astigmatism -> Cylindrical lens.',
    'निकट दृष्टि दोष (Myopia) -> अवतल लेंस; दूर दृष्टि दोष (Hypermetropia) -> उत्तल लेंस।',
    'Myopia = Concave; Hypermetropia = Convex; Presbyopia = Bifocal.'
  ],
  [
    'pyq_ga_087', 'Physics', 'ga_science__physics_chem__physics_heat_sound', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Sound waves cannot travel through which of the following media?',
    'ध्वनि तरंगें निम्नलिखित में से किस माध्यम में संचरण नहीं कर सकतीं?',
    ['Steel', 'Water', 'Air', 'Vacuum'],
    ['इस्पात', 'जल', 'वायु', 'निर्वात (Vacuum)'], 3,
    'Sound is a mechanical longitudinal wave requiring a material medium; speed of sound is fastest in solids (steel) > liquids (water) > gases (air), and ZERO in vacuum.',
    'ध्वनि यांत्रिक अनुदैर्ध्य तरंग है जो निर्वात (Vacuum) में नहीं चल सकती। इसकी चाल ठोस में सर्वाधिक होती है।',
    'Sound speed: Solid > Liquid > Gas > Vacuum (0).'
  ],
  [
    'pyq_ga_088', 'Physics', 'ga_science__physics_chem__scientific_instruments', 'tier1', 'easy', 'SSC CGL 2022 Tier-I PYQ',
    'Which device is used to convert Alternating Current (AC) into Direct Current (DC)?',
    'प्रत्यावर्ती धारा (AC) को दिष्ट धारा (DC) में बदलने के लिए किस उपकरण का उपयोग किया जाता है?',
    ['Inverter', 'Rectifier', 'Transformer', 'Galvanometer'],
    ['इन्वर्टर', 'रेक्टिफायर (दिष्टकारी)', 'ट्रांसफॉर्मर', 'गैल्वेनोमीटर'], 1,
    'Rectifier converts AC -> DC; Inverter converts DC -> AC; Transformer steps AC voltage up or down (does not work on DC).',
    'रेक्टिफायर AC को DC में और इन्वर्टर DC को AC में बदलता है।',
    'AC -> DC = Rectifier; DC -> AC = Inverter.'
  ],
  [
    'pyq_ga_089', 'Chemistry', 'ga_science__physics_chem__chemistry_acids_reactions', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'What is the chemical formula of Washing Soda (Sodium Carbonate Decahydrate)?',
    'धोने के सोडे (Washing Soda — सोडियम कार्बोनेट डेकाहाइड्रेट) का रासायनिक सूत्र क्या है?',
    ['NaHCO₃', 'Na₂CO₃·10H₂O', 'CaOCl₂', 'CaSO₄·½H₂O'],
    ['NaHCO₃', 'Na₂CO₃·10H₂O', 'CaOCl₂', 'CaSO₄·½H₂O'], 1,
    'Washing Soda = Na₂CO₃·10H₂O; Baking Soda = NaHCO₃; Bleaching Powder = CaOCl₂; Plaster of Paris = CaSO₄·½H₂O.',
    'धावन सोडा = Na₂CO₃·10H₂O (10 जल अणु); बेकिंग सोडा = NaHCO₃; विरंजक चूर्ण = CaOCl₂।',
    'Washing = 10 H₂O (needs lots of water to wash!).'
  ],
  [
    'pyq_ga_090', 'Chemistry', 'ga_science__physics_chem__chemistry_acids_reactions', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Aqua Regia ("Royal Water"), capable of dissolving gold and platinum, is a freshly prepared 3 : 1 mixture of which concentrated acids?',
    'सोने और प्लैटिनम को घोलने वाला "एक्वा रेजिया (अम्लराज)" किन सांद्र अम्लों का 3 : 1 मिश्रण है?',
    ['3 parts HCl + 1 part HNO₃', '3 parts HNO₃ + 1 part HCl', '3 parts H₂SO₄ + 1 part HCl', '3 parts HCl + 1 part H₂SO₄'],
    ['3 भाग HCl + 1 भाग HNO₃', '3 भाग HNO₃ + 1 भाग HCl', '3 भाग H₂SO₄ + 1 भाग HCl', '3 भाग HCl + 1 भाग H₂SO₄'], 0,
    'Aqua Regia consists of 3 parts concentrated Hydrochloric acid (HCl) and 1 part concentrated Nitric acid (HNO₃).',
    'एक्वा रेजिया में 3 भाग सांद्र हाइड्रोक्लोरिक अम्ल (HCl) और 1 भाग सांद्र नाइट्रिक अम्ल (HNO₃) होता है।',
    'HCl has 3 letters -> 3 parts HCl : 1 part HNO₃!'
  ],
  [
    'pyq_ga_091', 'Chemistry', 'ga_science__physics_chem__chemistry_metals_alloys', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Bronze, widely used since the Harappan era for statues and medals, is an alloy of which two metals?',
    'हड़प्पा काल से मूर्तियों व पदकों में प्रयुक्त "काँसा (Bronze)" किन दो धातुओं की मिश्रधातु है?',
    ['Copper and Zinc', 'Copper and Tin', 'Lead and Tin', 'Copper and Nickel'],
    ['ताँबा और जस्ता', 'ताँबा और टिन (Cu + Sn)', 'सीसा और टिन', 'ताँबा और निकेल'], 1,
    'Bronze = Copper + Tin (Cu + Sn); Brass = Copper + Zinc (Cu + Zn); Solder = Lead + Tin (Pb + Sn).',
    'काँसा (Bronze) = ताँबा + टिन; पीतल (Brass) = ताँबा + जस्ता; सोल्डर = सीसा + टिन।',
    'Trick: BronZe has Z so NO Zinc (Cu+Sn); BraSS has NO Z so YES Zinc (Cu+Zn)!'
  ],
  [
    'pyq_ga_092', 'Chemistry', 'ga_science__physics_chem__chemistry', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Which gas is commonly known as "Laughing Gas" and used as a mild dental anaesthetic?',
    'किस गैस को सामान्यतः "हास्य गैस (Laughing Gas)" कहा जाता है?',
    ['Nitric Oxide (NO)', 'Nitrous Oxide (N₂O)', 'Nitrogen Dioxide (NO₂)', 'Ammonia (NH₃)'],
    ['नाइट्रिक ऑक्साइड (NO)', 'नाइट्रस ऑक्साइड (N₂O)', 'नाइट्रोजन डाइऑक्साइड (NO₂)', 'अमोनिया (NH₃)'], 1,
    'Nitrous Oxide (N₂O) is Laughing Gas. Note: Dry Ice = Solid CO₂; Marsh Gas = Methane (CH₄).',
    'नाइट्रस ऑक्साइड (N₂O) को लाफिंग गैस कहा जाता है।',
    'N₂O = Laughing Gas (never confuse with NO or NO₂!).'
  ],
  [
    'pyq_ga_093', 'Chemistry', 'ga_science__physics_chem__chemistry_acids_reactions', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Which organic acid is injected into the skin during an ant bite or nettle leaf sting?',
    'चींटी के काटने या नेटल पत्ती के डंक से त्वचा में कौन-सा कार्बनिक अम्ल प्रवेश करता है?',
    ['Acetic Acid', 'Formic (Methanoic) Acid', 'Tartaric Acid', 'Oxalic Acid'],
    ['एसिटिक अम्ल', 'फॉर्मिक (मेथेनोइक) अम्ल', 'टार्टरिक अम्ल', 'ऑक्सालिक अम्ल'], 1,
    'Ant stings inject Formic / Methanoic acid (HCOOH). (Vinegar = Acetic; Tamarind = Tartaric; Tomato/Spinach = Oxalic; Curd = Lactic).',
    'चींटी के डंक में फॉर्मिक (मेथेनोइक) अम्ल होता है। (सिरका = एसिटिक; इमली = टार्टरिक; टमाटर = ऑक्सालिक)।',
    'Latin "formica" = ant => Formic (Methanoic) acid.'
  ],
  [
    'pyq_ga_094', 'Chemistry', 'ga_science__physics_chem__chemistry', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'Who formulated the Modern Periodic Law stating that properties of elements are a periodic function of their Atomic Numbers?',
    'आधुनिक आवर्त नियम (तत्वों के गुण उनके परमाणु क्रमांक के आवर्ती फलन होते हैं) का प्रतिपादन किसने किया?',
    ['Dmitri Mendeleev', 'Henry Moseley', 'John Newlands', 'Johann Dobereiner'],
    ['दिमित्री मेंडलीफ', 'हेनरी मोजले (Henry Moseley)', 'जॉन न्यूलैंड्स', 'जोहान डोबेराइनर'], 1,
    'Henry Moseley (1913) arranged the Modern Periodic Table by Atomic Number (Z), correcting Mendeleev’s atomic-mass-based table.',
    'हेनरी मोजले (1913) ने परमाणु क्रमांक के आधार पर आधुनिक आवर्त सारणी दी।',
    'Mendeleev = Atomic Mass; Moseley = Modern Table (Atomic Number).'
  ],
  [
    'pyq_ga_095', 'Biology', 'ga_science__biology_life__diseases_nutrition', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Which set of vitamins is WATER-SOLUBLE and cannot be stored in large amounts in the human body?',
    'विटामिनों का कौन-सा समूह जल में घुलनशील (Water-soluble) है?',
    ['Vitamins A and D', 'Vitamins B-complex and C', 'Vitamins E and K', 'Vitamins A, D, E, and K'],
    ['विटामिन A और D', 'विटामिन B-कॉम्प्लेक्स और C', 'विटामिन E और K', 'विटामिन A, D, E और K'], 1,
    'Water-soluble = Vitamins B and C. Fat-soluble (stored in liver/adipose tissue) = Vitamins A, D, E, and K.',
    'जल में घुलनशील = विटामिन B और C; वसा में घुलनशील = विटामिन A, D, E, K।',
    'Mnemonic: "KEDA" (K, E, D, A) dissolves in Fat; B & C dissolve in Water!'
  ],
  [
    'pyq_ga_096', 'Biology', 'ga_science__biology_life__diseases_nutrition', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Deficiency of Vitamin B1 (Thiamine) causes which human disease?',
    'विटामिन B1 (थायमीन) की कमी से कौन-सा रोग होता है?',
    ['Scurvy', 'Rickets', 'Beriberi', 'Pellagra'],
    ['स्कर्वी', 'रिकेट्स', 'बेरीबेरी', 'पेलाग्रा'], 2,
    'B1 (Thiamine) -> Beriberi; B3 (Niacin) -> Pellagra; C (Ascorbic acid) -> Scurvy; D (Calciferol) -> Rickets; A (Retinol) -> Night Blindness.',
    'विटामिन B1 की कमी से बेरीबेरी, B3 से पेलाग्रा, C से स्कर्वी और D से रिकेट्स होता है।',
    'B1 = Beriberi | B3 = Pellagra | B12 = Pernicious Anaemia (contains Cobalt!).'
  ],
  [
    'pyq_ga_097', 'Biology', 'ga_science__biology_life__human_body', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Which gland in the human body is known as the "Master Gland" because it regulates other endocrine glands?',
    'मानव शरीर की किस ग्रंथि को "मास्टर ग्रंथि (Master Gland)" कहा जाता है?',
    ['Thyroid Gland', 'Pituitary Gland', 'Adrenal Gland', 'Pancreas'],
    ['थायरॉइड ग्रंथि', 'पीयूष ग्रंथि (Pituitary Gland)', 'अधिवृक्क ग्रंथि', 'अग्न्याशय'], 1,
    'The Pituitary gland (at the base of the brain) secretes growth & tropic hormones regulating other glands; the Hypothalamus regulates the Pituitary ("Master of Master Gland").',
    'पीयूष ग्रंथि (Pituitary) को मास्टर ग्रंथि कहते हैं, जबकि हाइपोथैलेमस इसे नियंत्रित करता है।',
    'Pituitary = Master Gland; Pancreas = Mixed gland (both exocrine & endocrine — secretes Insulin).'
  ],
  [
    'pyq_ga_098', 'Biology', 'ga_science__biology_life__biology', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Which cell organelle is popularly known as the "Suicidal Bag" of the cell due to its digestive hydrolytic enzymes?',
    'पाचक एंजाइमों के कारण किस कोशिकांग को कोशिका की "आत्मघाती थैली (Suicidal Bag)" कहा जाता है?',
    ['Ribosome', 'Lysosome', 'Golgi Apparatus', 'Endoplasmic Reticulum'],
    ['राइबोसोम', 'लाइसोसोम (Lysosome)', 'गॉल्जीकाय', 'अंतःप्रद्रव्यी जालिका'], 1,
    'Lysosomes (discovered by Christian de Duve) contain hydrolytic enzymes to digest worn-out organelles or damaged cells. Ribosomes = Protein factories; Mitochondria = Powerhouse.',
    'लाइसोसोम को आत्मघाती थैली, राइबोसोम को प्रोटीन फैक्ट्री और माइटोकॉन्ड्रिया को ऊर्जागृह कहते हैं।',
    'Lysosome = Suicidal bag; Ribosome = Protein factory; Mitochondria = Powerhouse.'
  ],
  [
    'pyq_ga_099', 'Biology', 'ga_science__biology_life__human_body', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Which blood vessel is the ONLY artery in the human body that carries deoxygenated blood (from the right ventricle to the lungs)?',
    'मानव शरीर की एकमात्र धमनी कौन-सी है जो अशुद्ध (ऑक्सीजन रहित) रक्त को हृदय से फेफड़ों तक ले जाती है?',
    ['Aorta', 'Pulmonary Artery', 'Carotid Artery', 'Renal Artery'],
    ['महाधमनी (Aorta)', 'फुफ्फुसीय धमनी (Pulmonary Artery)', 'कैरोटिड धमनी', 'वृक्क धमनी'], 1,
    'Pulmonary Artery carries deoxygenated blood to the lungs; Pulmonary Vein is the only vein carrying oxygenated blood back to the left atrium.',
    'फुफ्फुसीय धमनी अशुद्ध रक्त ले जाती है और फुफ्फुसीय शिरा शुद्ध रक्त हृदय में लाती है।',
    '"Pulmonary" flips the normal artery/vein oxygen rule!'
  ],
  [
    'pyq_ga_100', 'Biology', 'ga_science__biology_life__biology_microbes_immunity', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Malaria is caused by the protozoan parasite "Plasmodium", which is transmitted to humans by the bite of which mosquito?',
    'मलेरिया "प्लाज्मोडियम" प्रोटोजोआ से होता है, जो किस मच्छर के काटने से मनुष्य में फैलता है?',
    ['Female Aedes aegypti', 'Female Anopheles', 'Male Culex', 'Male Anopheles'],
    ['मादा एडीज इजिप्टी', 'मादा एनोफिलीज (Female Anopheles)', 'नर क्यूलेक्स', 'नर एनोफिलीज'], 1,
    'Female Anopheles spreads Malaria (protozoan); Female Aedes aegypti spreads Dengue, Chikungunya, and Zika (viruses).',
    'मादा एनोफिलीज मलेरिया (प्रोटोजोआ) और मादा एडीज इजिप्टी डेंगू (वायरस) फैलाती है।',
    'Anopheles = Malaria (Protozoa); Aedes = Dengue (Virus).'
  ],
  [
    'pyq_ga_101', 'Biology', 'ga_science__biology_life__human_body', 'tier1', 'easy', 'SSC CGL 2022 Tier-I PYQ',
    'Which is the largest internal organ and largest gland in the human body, responsible for producing bile?',
    'मानव शरीर का सबसे बड़ा आंतरिक अंग और सबसे बड़ी ग्रंथि कौन-सी है जो पित्त (Bile) का निर्माण करती है?',
    ['Pancreas', 'Liver', 'Spleen', 'Kidney'],
    ['अग्न्याशय', 'यकृत (Liver)', 'प्लीहा', 'वृक्क'], 1,
    'The Liver produces bile (stored in the Gallbladder) to emulsify fats, detoxifies blood, and stores glycogen.',
    'यकृत (Liver) शरीर की सबसे बड़ी ग्रंथि है जो पित्त का निर्माण करती है (पित्ताशय में संग्रहित होता है)।',
    'Produced by Liver, Stored in Gallbladder (classic SSC trap!).'
  ],
  [
    'pyq_ga_102', 'Biology', 'ga_science__biology_life__plants_animals', 'tier2', 'medium', 'SSC CGL 2024 Tier-II PYQ',
    'Which vascular tissue in plants transports water and dissolved minerals upward from the roots to the leaves?',
    'पौधों में कौन-सा संवहनी ऊतक जड़ों से पत्तियों तक जल और खनिज लवणों का संवहन करता है?',
    ['Phloem', 'Xylem', 'Parenchyma', 'Collenchyma'],
    ['फ्लोएम', 'जाइलम (Xylem)', 'पैरेन्काइमा', 'कोलेन्काइमा'], 1,
    'Xylem transports water & minerals unidirectionally (roots -> leaves); Phloem transports food (sucrose) bidirectionally from leaves to all plant parts.',
    'जाइलम (Xylem) जल का और फ्लोएम (Phloem) भोजन (Food) का संवहन करता है।',
    'Phloem = Phood (Food); Xylem = Water (Jal -> Ja-ylam).'
  ],
  [
    'pyq_ga_103', 'Biology', 'ga_science__biology_life__biology_genetics_biotech', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'How many pairs of chromosomes are present in a normal human somatic (body) cell?',
    'एक सामान्य मानव कायिक (somatic) कोशिका में गुणसूत्रों के कितने जोड़े होते हैं?',
    ['22 pairs', '23 pairs', '24 pairs', '46 pairs'],
    ['22 जोड़े', '23 जोड़े', '24 जोड़े', '46 जोड़े'], 1,
    'Normal human cells have 46 chromosomes = 23 pairs (22 pairs of autosomes + 1 pair of sex chromosomes XX/XY).',
    'मानव कोशिका में कुल 46 गुणसूत्र अर्थात् 23 जोड़े (22 ऑटोसोम + 1 लिंग गुणसूत्र) होते हैं।',
    'Read carefully: 46 chromosomes = 23 PAIRS!'
  ],
  [
    'pyq_ga_104', 'Chemistry', 'ga_science__physics_chem__chemistry_organic_everyday', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'What is the main combustible constituent of Liquefied Petroleum Gas (LPG) cylinders used in Indian kitchens?',
    'घरेलू रसोई गैस (LPG) सिलेंडर का मुख्य दहनशील घटक क्या होता है?',
    ['Methane and Ethane', 'Butane and Propane', 'Carbon Monoxide and Hydrogen', 'Ethylene and Acetylene'],
    ['मीथेन और ईथेन', 'ब्यूटेन और प्रोपेन', 'कार्बन मोनोऑक्साइड और हाइड्रोजन', 'एथिलीन और एसिटिलीन'], 1,
    'LPG is primarily Butane + Propane (with Ethyl Mercaptan added for leak-odour detection). CNG and Biogas are primarily Methane (CH₄).',
    'LPG में मुख्यतः ब्यूटेन और प्रोपेन (गंध हेतु एथिल मर्कैप्टन) होता है; CNG में मुख्यतः मीथेन होती है।',
    'LPG = Butane + Propane (+ Ethyl Mercaptan smell); CNG = Methane.'
  ],

  // --- STATIC GK, CULTURE, MUSIC, AWARDS, CENSUS 2011 (16 -> 120 total GA PYQs) ---
  [
    'pyq_ga_105', 'Static GK', 'ga_static_gk__culture_arts__dances_music', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Bharat Ratna Ustad Bismillah Khan was an internationally acclaimed maestro of which Indian musical instrument?',
    'भारत रत्न उस्ताद बिस्मिल्लाह खान किस भारतीय वाद्ययंत्र के विश्व प्रसिद्ध वादक थे?',
    ['Tabla', 'Sitar', 'Shehnai', 'Flute'],
    ['तबला', 'सितार', 'शहनाई', 'बाँसुरी'], 2,
    'Ustad Bismillah Khan (Bharat Ratna 2001) popularized the Shehnai globally and played at the Red Fort on 15 August 1947.',
    'उस्ताद बिस्मिल्लाह खान (भारत रत्न 2001) महान शहनाई वादक थे।',
    'Bismillah Khan = Shehnai | Ravi Shankar = Sitar | Zakir Hussain = Tabla | Hariprasad Chaurasia = Flute.'
  ],
  [
    'pyq_ga_106', 'Static GK', 'ga_static_gk__culture_arts__dances_music', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'Pandit Shivkumar Sharma and Pandit Bhajan Sopori were legendary maestros of which musical instrument?',
    'पंडित शिवकुमार शर्मा और पंडित भजन सोपोरी किस वाद्ययंत्र के महान वादक थे?',
    ['Sarod', 'Santoor', 'Sarangi', 'Veena'],
    ['सरोद', 'संतूर', 'सारंगी', 'वीणा'], 1,
    'Pandit Shivkumar Sharma (Jammu) and Bhajan Sopori brought the Kashmiri Santoor onto the Hindustani classical stage. (Amjad Ali Khan = Sarod).',
    'पंडित शिवकुमार शर्मा और भजन सोपोरी संतूर वादक थे। (अमजद अली खान = सरोद)।',
    'Shivkumar Sharma = Santoor; Amjad Ali Khan = Sarod.'
  ],
  [
    'pyq_ga_107', 'Static GK', 'ga_static_gk__culture_arts__dances_music', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Kelucharan Mohapatra, a Padma Vibhushan recipient, is celebrated for reviving which Indian classical dance form?',
    'पद्म विभूषण से सम्मानित केलुचरण महापात्र किस भारतीय शास्त्रीय नृत्य के पुनरुद्धार हेतु प्रसिद्ध हैं?',
    ['Kathak', 'Odissi', 'Manipuri', 'Kuchipudi'],
    ['कथक', 'ओडिसी', 'मणिपुरी', 'कुचिपुड़ी'], 1,
    'Guru Kelucharan Mohapatra revived Odissi in the 20th century. (Birju Maharaj = Kathak; Rukmini Devi Arundale = Bharatanatyam; Vempati Chinna Satyam = Kuchipudi).',
    'गुरु केलुचरण महापात्र ओडिसी नृत्य के महान गुरु थे।',
    'Kelucharan Mohapatra = Odissi; Jhaveri Sisters = Manipuri; Srimanta Sankardev = Sattriya.'
  ],
  [
    'pyq_ga_108', 'Static GK', 'ga_static_gk__culture_arts__festivals', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'The "Losar" festival, marking the Tibetan New Year, is prominently celebrated in which region of India?',
    'तिब्बती नववर्ष के रूप में मनाया जाने वाला "लोसर" उत्सव भारत के किस क्षेत्र में प्रमुखता से मनाया जाता है?',
    ['Ladakh and Sikkim', 'Kerala', 'Goa', 'Gujarat'],
    ['लद्दाख और सिक्किम', 'केरल', 'गोवा', 'गुजरात'], 0,
    'Losar is celebrated in Ladakh, Sikkim, and Arunachal Pradesh (Monpa tribe). (Wangala = Meghalaya; Nongkrem = Meghalaya; Chapchar Kut = Mizoram).',
    'लोसर उत्सव लद्दाख, सिक्किम और अरुणाचल प्रदेश में मनाया जाता है।',
    'Losar = Ladakh/Sikkim/Arunachal; Hornbill = Nagaland; Chapchar Kut = Mizoram.'
  ],
  [
    'pyq_ga_109', 'Static GK', 'ga_static_gk__orgs_places_misc__census_demographics', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'According to Census 2011, which Indian state recorded the HIGHEST sex ratio (1,084 females per 1,000 males)?',
    'जनगणना 2011 के अनुसार किस भारतीय राज्य में सर्वाधिक लिंगानुपात (1,084 महिलाएँ प्रति 1,000 पुरुष) दर्ज किया गया?',
    ['Tamil Nadu', 'Kerala', 'Andhra Pradesh', 'Manipur'],
    ['तमिलनाडु', 'केरल', 'आंध्र प्रदेश', 'मणिपुर'], 1,
    'Census 2011: India overall sex ratio = 943. Highest state = Kerala (1,084); Lowest state = Haryana (879). Highest literacy = Kerala (94.0%); Lowest = Bihar (61.8%).',
    'जनगणना 2011: भारत का लिंगानुपात 943; सर्वाधिक केरल (1,084) और न्यूनतम हरियाणा (879)।',
    'Census 2011 top SSC facts: Literacy 74.04% | Sex ratio 943 | Density 382/km² (Highest Bihar 1106, Lowest Arunachal 17).'
  ],
  [
    'pyq_ga_110', 'Static GK', 'ga_static_gk__orgs_places_misc__census_demographics', 'tier1', 'medium', 'SSC CGL 2023 Tier-I PYQ',
    'As per Census 2011, which Indian state had the HIGHEST population density (1,106 persons per sq. km)?',
    'जनगणना 2011 के अनुसार किस भारतीय राज्य का जनसंख्या घनत्व सर्वाधिक (1,106 व्यक्ति प्रति वर्ग किमी) था?',
    ['Uttar Pradesh', 'West Bengal', 'Bihar', 'Kerala'],
    ['उत्तर प्रदेश', 'पश्चिम बंगाल', 'बिहार', 'केरल'], 2,
    'Bihar (1,106/km²) > West Bengal (1,028/km²) > Kerala (860/km²). Lowest state density = Arunachal Pradesh (17/km²). National average = 382/km².',
    'सर्वाधिक जनसंख्या घनत्व बिहार (1,106), दूसरा पश्चिम बंगाल (1,028) और न्यूनतम अरुणाचल प्रदेश (17) है।',
    'Density (State): Max Bihar (1106), Min Arunachal (17); Total Population: Max UP, Min Sikkim.'
  ],
  [
    'pyq_ga_111', 'Static GK', 'ga_static_gk__orgs_places_misc__organizations', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Where is the headquarters of the International Court of Justice (ICJ) located?',
    'अंतर्राष्ट्रीय न्यायालय (ICJ) का मुख्यालय कहाँ स्थित है?',
    ['Geneva, Switzerland', 'New York, USA', 'The Hague, Netherlands', 'Vienna, Austria'],
    ['जिनेवा, स्विट्जरलैंड', 'न्यूयॉर्क, अमेरिका', 'द हेग, नीदरलैंड्स', 'वियना, ऑस्ट्रिया'], 2,
    'ICJ is the only principal UN organ located outside New York — at the Peace Palace in The Hague, Netherlands. (WHO/WTO/ILO = Geneva; UNESCO = Paris; FAO = Rome).',
    'अंतर्राष्ट्रीय न्यायालय (ICJ) का मुख्यालय द हेग (नीदरलैंड्स) में स्थित है।',
    'ICJ = The Hague | WHO/WTO/ILO = Geneva | UNESCO = Paris | FAO = Rome.'
  ],
  [
    'pyq_ga_112', 'Static GK', 'ga_static_gk__awards_sports_days__sports', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'The "Thomas Cup" and "Uber Cup" are prestigious international team championships associated with which sport?',
    '"थॉमस कप" और "उबेर कप" किस खेल की प्रतिष्ठित अंतर्राष्ट्रीय टीम प्रतियोगिताएँ हैं?',
    ['Lawn Tennis', 'Badminton', 'Table Tennis', 'Hockey'],
    ['लॉन टेनिस', 'बैडमिंटन', 'टेबल टेनिस', 'हॉकी'], 1,
    'Thomas Cup = Men’s World Team Badminton (India won its maiden title in 2022!); Uber Cup = Women’s World Team Badminton.',
    'थॉमस कप (पुरुष) और उबेर कप (महिला) बैडमिंटन से संबंधित हैं। भारत ने 2022 में पहली बार थॉमस कप जीता।',
    'Thomas/Uber/Sudirman = Badminton; Davis/Billie Jean King = Tennis; Santosh/Durand = Football.'
  ],
  [
    'pyq_ga_113', 'Books & Authors', 'ga_static_gk__culture_arts__books_authors', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    '"Playing It My Way" is the autobiography of which legendary Indian sportsperson?',
    '"प्लेइंग इट माई वे (Playing It My Way)" किस महान भारतीय खिलाड़ी की आत्मकथा है?',
    ['Kapil Dev', 'Sachin Tendulkar', 'Sourav Ganguly', 'Yuvraj Singh'],
    ['कपिल देव', 'सचिन तेंदुलकर', 'सौरव गांगुली', 'युवराज सिंह'], 1,
    'Sachin Tendulkar = Playing It My Way; Sourav Ganguly = A Century Is Not Enough; Yuvraj Singh = The Test of My Life; Kapil Dev = Straight from the Heart.',
    'सचिन तेंदुलकर की आत्मकथा "प्लेइंग इट माई वे" है।',
    'Sachin = Playing It My Way; Milkha = Race of My Life; Mary Kom = Unbreakable; Sania = Ace Against Odds.'
  ],
  [
    'pyq_ga_114', 'Static GK', 'ga_static_gk__orgs_places_misc__defence_space_missions', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Chandrayaan-3’s Vikram lander made a historic soft landing near the Moon’s South Pole on 23 August 2023 — now celebrated in India as:',
    '23 अगस्त 2023 को चंद्रयान-3 के विक्रम लैंडर की चंद्रमा के दक्षिणी ध्रुव पर ऐतिहासिक सॉफ्ट लैंडिंग के उपलक्ष्य में भारत में कौन-सा दिवस मनाया जाता है?',
    ['National Science Day', 'National Space Day', 'National Technology Day', 'ISRO Foundation Day'],
    ['राष्ट्रीय विज्ञान दिवस', 'राष्ट्रीय अंतरिक्ष दिवस (National Space Day)', 'राष्ट्रीय प्रौद्योगिकी दिवस', 'ISRO स्थापना दिवस'], 1,
    'India celebrates 23 August as National Space Day; the Chandrayaan-3 landing spot was named "Shiv Shakti Point". (28 Feb = National Science Day; 11 May = National Technology Day).',
    '23 अगस्त को राष्ट्रीय अंतरिक्ष दिवस मनाया जाता है और लैंडिंग स्थल का नाम "शिव शक्ति पॉइंट" रखा गया।',
    '23 Aug = National Space Day (Shiv Shakti Point) | 28 Feb = Science Day | 11 May = Tech Day.'
  ],
  [
    'pyq_ga_115', 'Static GK', 'ga_static_gk__orgs_places_misc__unesco_sites', 'tier1', 'medium', 'SSC CGL 2024 Tier-I PYQ',
    'Which historical site in Assam was inscribed as India’s 43rd UNESCO World Heritage Site in July 2024?',
    'जुलाई 2024 में असम के किस ऐतिहासिक स्थल को भारत का 43वां यूनेस्को विश्व धरोहर स्थल घोषित किया गया?',
    ['Majuli Island', 'Moidams – the Mound-Burial System of the Ahom Dynasty', 'Kamakhya Temple', 'Sivasagar Sivadol'],
    ['माजुली द्वीप', 'मोइदम – अहोम राजवंश की टीला-दफन प्रणाली', 'कामाख्या मंदिर', 'शिवसागर शिवडोल'], 1,
    'The Charaideo Moidams of the Ahom Dynasty (Assam) became India’s 43rd UNESCO World Heritage Site in July 2024. (41st = Santiniketan; 42nd = Hoysala Temples).',
    'अहोम राजवंश के चराईदेव मोइदम (असम) को जुलाई 2024 में भारत का 43वां यूनेस्को विश्व धरोहर स्थल चुना गया।',
    'Recent UNESCO sites: 40th Dholavira | 41st Santiniketan | 42nd Hoysala | 43rd Charaideo Moidams.'
  ],
  [
    'pyq_ga_116', 'Static GK & Awards', 'ga_static_gk__awards_sports_days__awards_honours', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'Who was the FIRST Indian citizen to receive the Nobel Prize (in Literature, 1913, for "Gitanjali")?',
    'नोबेल पुरस्कार (1913 में साहित्य हेतु "गीतांजलि" के लिए) पाने वाले प्रथम भारतीय नागरिक कौन थे?',
    ['C. V. Raman', 'Rabindranath Tagore', 'Mother Teresa', 'Amartya Sen'],
    ['सी. वी. रमन', 'रवींद्रनाथ टैगोर', 'मदर टेरेसा', 'अमर्त्य सेन'], 1,
    'Rabindranath Tagore won the 1913 Nobel Prize in Literature (also Asia’s first Nobel Laureate). C. V. Raman won Physics in 1930; Amartya Sen won Economics in 1998.',
    'रवींद्रनाथ टैगोर 1913 में गीतांजलि के लिए नोबेल पाने वाले पहले भारतीय और पहले एशियाई बने।',
    'Tagore (1913 Lit) -> C. V. Raman (1930 Physics) -> Mother Teresa (1979 Peace) -> Amartya Sen (1998 Econ).'
  ],
  [
    'pyq_ga_117', 'Static GK', 'ga_static_gk__awards_sports_days__important_days', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'World Environment Day is observed globally every year on which date?',
    'विश्व पर्यावरण दिवस प्रतिवर्ष किस तिथि को मनाया जाता है?',
    ['22 April', '5 June', '16 September', '2 February'],
    ['22 अप्रैल', '5 जून', '16 सितंबर', '2 फरवरी'], 1,
    '5 June = World Environment Day (1972 Stockholm Conference). (2 Feb = Wetlands Day; 22 Mar = Water Day; 22 Apr = Earth Day; 22 May = Biodiversity Day; 16 Sep = Ozone Day).',
    '5 जून को विश्व पर्यावरण दिवस मनाया जाता है। (22 मार्च जल, 22 अप्रैल पृथ्वी, 22 मई जैव विविधता, 16 सितंबर ओजोन)।',
    '22-series: 22 Mar Water -> 22 Apr Earth -> 22 May Biodiversity; 5 Jun Environment.'
  ],
  [
    'pyq_ga_118', 'Indian Economy', 'ga_economy__development_schemes__govt_schemes', 'tier1', 'easy', 'SSC CGL 2024 Tier-I PYQ',
    'Pradhan Mantri Jan Dhan Yojana (PMJDY), the world’s largest financial inclusion drive, was launched on which date?',
    'विश्व की सबसे बड़ी वित्तीय समावेशन योजना "प्रधानमंत्री जन धन योजना (PMJDY)" किस तिथि को शुरू की गई थी?',
    ['15 August 2014', '28 August 2014', '2 October 2014', '25 September 2014'],
    ['15 अगस्त 2014', '28 अगस्त 2014', '2 अक्टूबर 2014', '25 सितंबर 2014'], 1,
    'Announced on 15 Aug 2014 and officially launched on 28 August 2014 with the motto "Mera Khata – Bhagya Vidhata". (25 Sep 2014 = Make in India; 2 Oct 2014 = Swachh Bharat).',
    'PMJDY की आधिकारिक शुरुआत 28 अगस्त 2014 को हुई थी। (25 सितंबर = मेक इन इंडिया; 2 अक्टूबर = स्वच्छ भारत)।',
    '28 Aug 2014 = PMJDY | 25 Sep 2014 = Make in India | 2 Oct 2014 = Swachh Bharat.'
  ],
  [
    'pyq_ga_119', 'Indian Economy', 'ga_economy__banking_fiscal__bop_trade_reforms', 'tier2', 'medium', 'SSC CGL 2023 Tier-II PYQ',
    'India’s historic LPG (Liberalization, Privatization, Globalization) economic reforms of 1991 were introduced when who served as Prime Minister and Finance Minister?',
    'भारत के ऐतिहासिक 1991 के LPG आर्थिक सुधारों के समय प्रधानमंत्री और वित्त मंत्री क्रमशः कौन थे?',
    ['Rajiv Gandhi & Pranab Mukherjee', 'P. V. Narasimha Rao & Dr. Manmohan Singh', 'Atal Bihari Vajpayee & Yashwant Sinha', 'V. P. Singh & Madhu Dandavate'],
    ['राजीव गांधी एवं प्रणब मुखर्जी', 'पी. वी. नरसिम्हा राव एवं डॉ. मनमोहन सिंह', 'अटल बिहारी वाजपेयी एवं यशवंत सिन्हा', 'वी. पी. सिंह एवं मधु दंडवते'], 1,
    'PM P. V. Narasimha Rao and Finance Minister Dr. Manmohan Singh unveiled the New Economic Policy on 24 July 1991 to resolve the Balance of Payments crisis.',
    'प्रधानमंत्री पी. वी. नरसिम्हा राव और वित्त मंत्री डॉ. मनमोहन सिंह ने जुलाई 1991 में नई आर्थिक नीति (LPG) लागू की।',
    '1991 Reforms = Rao-Manmohan Model.'
  ],
  [
    'pyq_ga_120', 'Static GK', 'ga_static_gk__orgs_places_misc__national_symbols', 'tier1', 'easy', 'SSC CGL 2023 Tier-I PYQ',
    'What is the official width-to-length ratio of the National Flag of India (Tiranga) as per the Flag Code of India?',
    'भारतीय ध्वज संहिता के अनुसार भारत के राष्ट्रीय ध्वज (तिरंगा) की चौड़ाई और लंबाई का आधिकारिक अनुपात क्या है?',
    ['1 : 2', '2 : 3', '3 : 4', '3 : 5'], ['1 : 2', '2 : 3', '3 : 4', '3 : 5'], 1,
    'The National Flag (designed by Pingali Venkayya, adopted on 22 July 1947) has a width-to-length ratio of 2 : 3 with a 24-spoke navy-blue Ashoka Chakra.',
    'तिरंगे (डिजाइनर: पिंगली वेंकैया, अपनाया गया: 22 जुलाई 1947) की चौड़ाई : लंबाई का अनुपात 2 : 3 है।',
    'Width : Length = 2 : 3; Adopted on 22 July 1947.'
  ],
];

export const SSC_PYQ_GA_B: PyqQuestionSeed[] = hydratePyqTuples('ga', GA_PART_B);
