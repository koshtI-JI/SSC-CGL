import type { SubjectKey } from '../types/exam';
import { MICRO_SYLLABUS_CHAPTERS } from './dreamPostCatalog';

export type SyllabusReviewStatus = 'seed_unverified_editorial' | 'admin_reviewed' | 'custom_admin';

export interface SyllabusProvenance {
  source: string;
  version: string;
  reviewStatus: SyllabusReviewStatus;
  disclaimer: string;
  updatedAtMs: number;
}

export interface SyllabusMicroTopic {
  microTopicId: string;
  subSectionId: string;
  subjectId: string;
  /** Maps back to core exam engine SubjectKey ('quant' | 'reasoning' | 'english' | 'ga') */
  examSubjectKey: SubjectKey;
  titleEn: string;
  titleHi: string;
  descriptionEn?: string;
  descriptionHi?: string;
  aliases: string[];
  /** Optional legacy chapter slug from MICRO_SYLLABUS_CHAPTERS for smooth progress continuity */
  legacySlug?: string;
  sortOrder: number;
  archived: boolean;
}

export interface SyllabusSubSection {
  subSectionId: string;
  subjectId: string;
  examSubjectKey: SubjectKey;
  titleEn: string;
  titleHi: string;
  descriptionEn?: string;
  descriptionHi?: string;
  aliases: string[];
  sortOrder: number;
  archived: boolean;
  microTopics: SyllabusMicroTopic[];
}

export interface SyllabusSubject {
  subjectId: string;
  /** True for the 6 General Awareness domain groups (History, Polity, Geography, Economy, Science, Static GK) */
  isGeneralAwarenessGroup: boolean;
  examSubjectKey: SubjectKey;
  /** Official SSC CGL 2026 exam hierarchy metadata */
  tierApplicability?: 'tier1_and_tier2' | 'tier2_only';
  paperApplicability?: 'paper1_compulsory' | 'paper2_statistics_optional' | 'paper3_finance_optional';
  sectionLabel?: string;
  isOfficialHeading?: boolean;
  isOptionalPaper?: boolean;
  titleEn: string;
  titleHi: string;
  descriptionEn?: string;
  descriptionHi?: string;
  aliases: string[];
  sortOrder: number;
  archived: boolean;
  subSections: SyllabusSubSection[];
}

export interface SyllabusCatalog {
  schemaVersion: number;
  provenance: SyllabusProvenance;
  subjects: SyllabusSubject[];
}

export interface SyllabusNoteDoc {
  noteId: string;
  subjectId: string;
  subSectionId: string;
  microTopicId: string;
  title: string;
  language: 'en' | 'hi' | 'bilingual';
  contentType: 'markdown' | 'text' | 'pdf_url' | 'pdf_data';
  content: string;
  pdfUrl?: string;
  summary?: string;
  version: number;
  uploadedAtMs: number;
  uploadedBy: string;
  verificationStatus: 'admin_verified' | 'pending_review';
  archived: boolean;
}

function makeTopic(
  subjectId: string,
  subSectionId: string,
  examSubjectKey: SubjectKey,
  idSuffix: string,
  titleEn: string,
  titleHi: string,
  aliases: string[],
  sortOrder: number,
  descriptionEn?: string,
  descriptionHi?: string,
  legacySlug?: string
): SyllabusMicroTopic {
  return {
    microTopicId: `${subSectionId}__${idSuffix}`,
    subSectionId,
    subjectId,
    examSubjectKey,
    titleEn,
    titleHi,
    descriptionEn,
    descriptionHi,
    aliases,
    legacySlug,
    sortOrder,
    archived: false,
  };
}

function makeSubSection(
  subjectId: string,
  examSubjectKey: SubjectKey,
  subSuffix: string,
  titleEn: string,
  titleHi: string,
  aliases: string[],
  sortOrder: number,
  topics: Array<{
    id: string;
    en: string;
    hi: string;
    aliases?: string[];
    descEn?: string;
    descHi?: string;
    legacySlug?: string;
  }>
): SyllabusSubSection {
  const subSectionId = `${subjectId}__${subSuffix}`;
  return {
    subSectionId,
    subjectId,
    examSubjectKey,
    titleEn,
    titleHi,
    aliases,
    sortOrder,
    archived: false,
    microTopics: topics.map((t, idx) =>
      makeTopic(
        subjectId,
        subSectionId,
        examSubjectKey,
        t.id,
        t.en,
        t.hi,
        t.aliases ?? [t.en.toLowerCase(), t.hi],
        idx + 1,
        t.descEn,
        t.descHi,
        t.legacySlug
      )
    ),
  };
}

const QUANT_HINDI: Record<string, string> = {
  quant_percentage: 'प्रतिशत',
  quant_profit_loss: 'लाभ एवं हानि',
  quant_ratio: 'अनुपात एवं समानुपात',
  quant_si_ci: 'साधारण एवं चक्रवृद्धि ब्याज',
  quant_time_work: 'समय एवं कार्य',
  quant_tsd: 'समय, चाल एवं दूरी',
  quant_algebra: 'बीजगणित',
  quant_geometry: 'ज्यामिति',
  quant_trigonometry: 'त्रिकोणमिति',
  quant_mensuration: 'क्षेत्रमिति',
  quant_number_system: 'संख्या पद्धति',
  quant_average: 'औसत एवं मिश्रण',
  quant_di: 'आँकड़ा निर्वचन (DI)',
  quant_stats_prob: 'सांख्यिकी एवं प्रायिकता (माध्य, माध्यिका, बहुलक, मानक विचलन)',
};

const REASONING_HINDI: Record<string, string> = {
  reasoning_analogy: 'सादृश्यता',
  reasoning_classification: 'वर्गीकरण (विषम चुनें)',
  reasoning_coding: 'कोडिंग-डिकोडिंग',
  reasoning_series: 'संख्या एवं अक्षर श्रृंखला',
  reasoning_syllogism: 'न्याय निगमन',
  reasoning_blood: 'रक्त संबंध',
  reasoning_direction: 'दिशा ज्ञान परीक्षण',
  reasoning_venn: 'वेन आरेख',
  reasoning_dice: 'पासा एवं दर्पण प्रतिबिम्ब',
  reasoning_seating: 'बैठक व्यवस्था एवं पहेलियाँ',
  reasoning_math_ops: 'गणितीय संक्रियाएँ',
  reasoning_nonverbal: 'अभाषिक एवं कागज मोड़ना',
  reasoning_critical: 'आलोचनात्मक चिंतन, कथन एवं निष्कर्ष',
  reasoning_calendar_clock: 'कैलेंडर, घड़ी एवं शब्द निर्माण',
};

const ENGLISH_HINDI: Record<string, string> = {
  english_idioms: 'मुहावरे एवं लोकोक्तियाँ',
  english_ows: 'अनेक शब्दों के लिए एक शब्द',
  english_vocab: 'पर्यायवाची एवं विलोम',
  english_homonyms: 'समानोच्चारित / भ्रामक शब्द (Homonyms)',
  english_spelling: 'वर्तनी शुद्धि',
  english_error: 'त्रुटि पहचान (Error Spotting)',
  english_improvement: 'वाक्य सुधार',
  english_voice: 'कर्तृवाच्य एवं कर्मवाच्य',
  english_narration: 'प्रत्यक्ष एवं अप्रत्यक्ष कथन',
  english_pqrs: 'वाक्य क्रम व्यवस्था (PQRS)',
  english_cloze: 'क्लोज टेस्ट एवं बोधगम्यता',
  english_rc: 'पठन बोधगम्यता (संपादकीय एवं गद्यांश)',
  english_fib: 'रिक्त स्थान पूर्ति',
};

function buildLegacySubjectFromChapters(
  subjectId: string,
  examSubjectKey: SubjectKey,
  titleEn: string,
  titleHi: string,
  aliases: string[],
  sortOrder: number,
  hindiMap: Record<string, string>,
  groups: Array<{ id: string; en: string; hi: string; slugs: string[] }>
): SyllabusSubject {
  const bySlug = new Map(MICRO_SYLLABUS_CHAPTERS.map((c) => [c.slug, c]));
  return {
    subjectId,
    isGeneralAwarenessGroup: false,
    examSubjectKey,
    titleEn,
    titleHi,
    descriptionEn: `Core SSC CGL ${titleEn} chapters aligned with Tier-I & Tier-II syllabus.`,
    descriptionHi: `SSC CGL टियर-I और टियर-II के लिए ${titleHi} अध्याय।`,
    aliases,
    sortOrder,
    archived: false,
    subSections: groups.map((g, gIdx) => {
      const subSectionId = `${subjectId}__${g.id}`;
      return {
        subSectionId,
        subjectId,
        examSubjectKey,
        titleEn: g.en,
        titleHi: g.hi,
        aliases: [g.en.toLowerCase(), g.hi],
        sortOrder: gIdx + 1,
        archived: false,
        microTopics: g.slugs
          .map((slug, tIdx) => {
            const ch = bySlug.get(slug);
            if (!ch) return null;
            return makeTopic(
              subjectId,
              subSectionId,
              examSubjectKey,
              slug.replace(`${examSubjectKey}_`, ''),
              ch.title,
              hindiMap[slug] || ch.title,
              [...ch.aliases, ch.slug, hindiMap[slug] || ''].filter(Boolean),
              tIdx + 1,
              `SSC CGL ${ch.title} practice and concept mastery.`,
              `SSC CGL ${hindiMap[slug] || ch.title} अभ्यास एवं अवधारणा।`,
              ch.slug
            );
          })
          .filter((x): x is SyllabusMicroTopic => x !== null),
      };
    }),
  };
}

export function createDefaultSyllabusCatalog(): SyllabusCatalog {
  const subjects: SyllabusSubject[] = [
    // 1. HISTORY (GA Group 1)
    {
      subjectId: 'ga_history',
      isGeneralAwarenessGroup: true,
      examSubjectKey: 'ga',
      titleEn: 'History',
      titleHi: 'इतिहास',
      descriptionEn: 'Ancient, Medieval, Modern Indian History and Art & Culture.',
      descriptionHi: 'प्राचीन, मध्यकालीन, आधुनिक भारत का इतिहास तथा कला एवं संस्कृति।',
      aliases: ['history', 'itihaas', 'इतिहास', 'ga history'],
      sortOrder: 1,
      archived: false,
      subSections: [
        makeSubSection('ga_history', 'ga', 'ancient', 'Ancient History', 'प्राचीन इतिहास', ['ancient history', 'प्राचीन इतिहास'], 1, [
          { id: 'indus_valley', en: 'Indus Valley Civilization', hi: 'सिन्धु घाटी सभ्यता', aliases: ['indus valley', 'harappan', 'harappa', 'mohenjodaro', 'सिन्धु घाटी', 'हड़प्पा'] },
          { id: 'vedic_period', en: 'Vedic Period', hi: 'वैदिक काल', aliases: ['vedic', 'rigveda', 'later vedic', 'वैदिक काल'] },
          { id: 'buddhism', en: 'Buddhism', hi: 'बौद्ध धर्म', aliases: ['buddhism', 'gautam buddha', 'buddhist councils', 'बौद्ध धर्म'] },
          { id: 'jainism', en: 'Jainism', hi: 'जैन धर्म', aliases: ['jainism', 'mahavira', 'tirthankara', 'जैन धर्म'] },
          { id: 'mauryan_empire', en: 'Mauryan Empire', hi: 'मौर्य साम्राज्य', aliases: ['maurya', 'mauryan', 'ashoka', 'chandragupta', 'मौर्य साम्राज्य'] },
          { id: 'gupta_empire', en: 'Gupta Empire', hi: 'गुप्त साम्राज्य', aliases: ['gupta', 'samudragupta', 'chandragupta ii', 'गुप्त साम्राज्य'] },
        ]),
        makeSubSection('ga_history', 'ga', 'medieval', 'Medieval History', 'मध्यकालीन इतिहास', ['medieval history', 'मध्यकालीन इतिहास'], 2, [
          { id: 'delhi_sultanate', en: 'Delhi Sultanate', hi: 'दिल्ली सल्तनत', aliases: ['delhi sultanate', 'slave dynasty', 'khilji', 'tughlaq', 'lodhi', 'दिल्ली सल्तनत'] },
          { id: 'mughal_empire', en: 'Mughal Empire', hi: 'मुगल साम्राज्य', aliases: ['mughal', 'babur', 'akbar', 'shah jahan', 'aurangzeb', 'मुगल साम्राज्य'] },
          { id: 'bhakti_sufi', en: 'Bhakti and Sufi Movements', hi: 'भक्ति एवं सूफी आंदोलन', aliases: ['bhakti', 'sufi', 'kabir', 'nanak', 'भक्ति', 'सूफी'] },
        ]),
        makeSubSection('ga_history', 'ga', 'modern', 'Modern History', 'आधुनिक इतिहास', ['modern history', 'आधुनिक इतिहास', 'freedom struggle'], 3, [
          { id: 'revolt_1857', en: 'Revolt of 1857', hi: '1857 का विद्रोह', aliases: ['1857', 'revolt of 1857', 'sepoy mutiny', '1857 का विद्रोह'] },
          { id: 'national_movement', en: 'Indian National Movement', hi: 'भारतीय राष्ट्रीय आंदोलन', aliases: ['national movement', 'freedom struggle', 'राष्ट्रीय आंदोलन'] },
          { id: 'inc_sessions', en: 'INC Sessions', hi: 'कांग्रेस अधिवेशन', aliases: ['inc', 'congress sessions', 'indian national congress', 'कांग्रेस अधिवेशन'] },
          { id: 'gandhian_movements', en: 'Gandhian Movements', hi: 'गांधीवादी आंदोलन', aliases: ['gandhi', 'non cooperation', 'civil disobedience', 'quit india', 'गांधीवादी'] },
          { id: 'constitutional_developments', en: 'Constitutional Developments', hi: 'संवैधानिक विकास', aliases: ['regulating act', 'charter act', 'government of india act', 'संवैधानिक विकास'] },
        ]),
        makeSubSection('ga_history', 'ga', 'art_culture', 'Art & Culture', 'कला एवं संस्कृति', ['art and culture', 'art & culture', 'कला एवं संस्कृति'], 4, [
          { id: 'indian_architecture', en: 'Indian Architecture', hi: 'भारतीय वास्तुकला', aliases: ['architecture', 'temple architecture', 'nagara', 'dravida', 'वास्तुकला'] },
          { id: 'classical_dances', en: 'Classical Dances', hi: 'शास्त्रीय नृत्य', aliases: ['classical dance', 'bharatanatyam', 'kathak', 'odissi', 'शास्त्रीय नृत्य'] },
          { id: 'paintings_literature', en: 'Paintings and Literature', hi: 'चित्रकला एवं साहित्य', aliases: ['paintings', 'literature', 'ajanta', 'mughal painting', 'चित्रकला', 'साहित्य'] },
        ]),
      ],
    },

    // 2. INDIAN POLITY (GA Group 2)
    {
      subjectId: 'ga_polity',
      isGeneralAwarenessGroup: true,
      examSubjectKey: 'ga',
      titleEn: 'Indian Polity',
      titleHi: 'भारतीय राजव्यवस्था',
      descriptionEn: 'Constitution, Fundamental Rights, Union & State Government, Judiciary, Amendments & Bodies.',
      descriptionHi: 'संविधान, मौलिक अधिकार, संघ एवं राज्य सरकार, न्यायपालिका, संशोधन एवं संवैधानिक निकाय।',
      aliases: ['polity', 'indian polity', 'constitution', 'राजव्यवस्था', 'संविधान'],
      sortOrder: 2,
      archived: false,
      subSections: [
        makeSubSection('ga_polity', 'ga', 'constitution_basics', 'Constitution & Preamble', 'संविधान एवं प्रस्तावना', ['constitution', 'preamble', 'संविधान', 'प्रस्तावना'], 1, [
          { id: 'constitution', en: 'Constitution', hi: 'भारतीय संविधान', aliases: ['constituent assembly', 'making of constitution', 'संविधान'] },
          { id: 'preamble', en: 'Preamble', hi: 'प्रस्तावना', aliases: ['preamble', 'sovereign', 'secular', 'प्रस्तावना'] },
          { id: 'schedules', en: 'Schedules', hi: 'अनुसूचियाँ', aliases: ['schedules', '12 schedules', 'अनुसूची'] },
          { id: 'constitutional_amendments', en: 'Constitutional Amendments', hi: 'संविधान संशोधन', aliases: ['amendments', '42nd amendment', '44th amendment', 'article 368', 'संशोधन'] },
        ]),
        makeSubSection('ga_polity', 'ga', 'rights_duties', 'Rights, DPSP & Duties', 'मौलिक अधिकार, नीति निर्देशक तत्व एवं कर्तव्य', ['fundamental rights', 'dpsp', 'duties'], 2, [
          { id: 'fundamental_rights', en: 'Fundamental Rights', hi: 'मौलिक अधिकार', aliases: ['fundamental rights', 'article 12', 'article 14', 'article 21', 'article 32', 'writs', 'मौलिक अधिकार'] },
          { id: 'directive_principles', en: 'Directive Principles', hi: 'राज्य के नीति निर्देशक तत्व (DPSP)', aliases: ['dpsp', 'directive principles', 'part iv', 'नीति निर्देशक'] },
          { id: 'fundamental_duties', en: 'Fundamental Duties', hi: 'मौलिक कर्तव्य', aliases: ['fundamental duties', 'article 51a', 'swaran singh', 'मौलिक कर्तव्य'] },
        ]),
        makeSubSection('ga_polity', 'ga', 'union_govt', 'Union Government & Parliament', 'संघ सरकार एवं संसद', ['union government', 'parliament', 'संसद'], 3, [
          { id: 'union_government', en: 'Union Government', hi: 'संघ सरकार', aliases: ['union executive', 'part v', 'संघ सरकार'] },
          { id: 'parliament', en: 'Parliament', hi: 'संसद', aliases: ['parliament', 'lok sabha', 'rajya sabha', 'money bill', 'संसद'] },
          { id: 'president_vp', en: 'President and Vice-President', hi: 'राष्ट्रपति एवं उपराष्ट्रपति', aliases: ['president', 'vice president', 'impeachment', 'ordinance', 'राष्ट्रपति'] },
          { id: 'pm_council', en: 'Prime Minister and Council of Ministers', hi: 'प्रधानमंत्री एवं मंत्रिपरिषद', aliases: ['prime minister', 'council of ministers', 'cabinet', 'प्रधानमंत्री'] },
        ]),
        makeSubSection('ga_polity', 'ga', 'judiciary_states', 'Judiciary, States & Federal System', 'न्यायपालिका, राज्य एवं संघीय व्यवस्था', ['judiciary', 'state government', 'federal'], 4, [
          { id: 'sc_hc', en: 'Supreme Court and High Courts', hi: 'सर्वोच्च एवं उच्च न्यायालय', aliases: ['supreme court', 'high court', 'judicial review', 'न्यायालय'] },
          { id: 'state_government', en: 'State Government', hi: 'राज्य सरकार', aliases: ['governor', 'chief minister', 'state legislature', 'राज्य सरकार'] },
          { id: 'federal_system', en: 'Federal System', hi: 'संघीय व्यवस्था', aliases: ['federal', 'centre state relations', 'inter state council', 'संघीय'] },
        ]),
        makeSubSection('ga_polity', 'ga', 'bodies_local', 'Constitutional Bodies & Local Government', 'संवैधानिक निकाय एवं स्थानीय स्वशासन', ['constitutional bodies', 'panchayati raj'], 5, [
          { id: 'constitutional_bodies', en: 'Constitutional Bodies', hi: 'संवैधानिक निकाय', aliases: ['election commission', 'cag', 'upsc', 'finance commission', 'attorney general', 'संवैधानिक निकाय'] },
          { id: 'non_constitutional_bodies', en: 'Non-Constitutional Bodies', hi: 'गैर-संवैधानिक निकाय', aliases: ['niti aayog', 'nhrc', 'cvc', 'lokpal', 'गैर-संवैधानिक'] },
          { id: 'panchayati_raj', en: 'Panchayati Raj', hi: 'पंचायती राज', aliases: ['panchayati raj', '73rd amendment', 'balwant rai mehta', 'पंचायती राज'] },
          { id: 'local_government', en: 'Local Government', hi: 'स्थानीय स्वशासन (नगरपालिका)', aliases: ['municipalities', '74th amendment', 'local government', 'स्थानीय स्वशासन'] },
        ]),
      ],
    },

    // 3. GEOGRAPHY & ENVIRONMENT (GA Group 3)
    {
      subjectId: 'ga_geography',
      isGeneralAwarenessGroup: true,
      examSubjectKey: 'ga',
      titleEn: 'Geography & Environment',
      titleHi: 'भूगोल एवं पर्यावरण',
      descriptionEn: 'Physical, Indian & World Geography, Rivers, Monsoon, Soils, Maps & Ecology.',
      descriptionHi: 'भौतिक, भारतीय एवं विश्व भूगोल, नदियाँ, मानसून, मृदा, मानचित्र एवं पारिस्थितिकी।',
      aliases: ['geography', 'environment', 'भूगोल', 'पर्यावरण'],
      sortOrder: 3,
      archived: false,
      subSections: [
        makeSubSection('ga_geography', 'ga', 'physical_world', 'Physical & World Geography', 'भौतिक एवं विश्व भूगोल', ['physical geography', 'world geography'], 1, [
          { id: 'physical_geography', en: 'Physical Geography', hi: 'भौतिक भूगोल', aliases: ['earth', 'atmosphere', 'lithosphere', 'plate tectonics', 'भौतिक भूगोल'] },
          { id: 'world_geography', en: 'World Geography', hi: 'विश्व भूगोल', aliases: ['continents', 'oceans', 'straits', 'deserts', 'विश्व भूगोल'] },
        ]),
        makeSubSection('ga_geography', 'ga', 'indian_geo', 'Indian Geography & Maps', 'भारत का भूगोल एवं मानचित्र', ['indian geography', 'rivers', 'mountains', 'भारत का भूगोल'], 2, [
          { id: 'indian_geography', en: 'Indian Geography', hi: 'भारत का भूगोल (परिचय)', aliases: ['physiography', 'borders', 'states', 'भारत का भूगोल'] },
          { id: 'rivers_lakes', en: 'Rivers and Lakes', hi: 'नदियाँ एवं झीलें', aliases: ['rivers', 'ganga', 'brahmaputra', 'kosi', 'lakes', 'नदियाँ', 'झीलें'] },
          { id: 'mountains_plateaus', en: 'Mountains and Plateaus', hi: 'पर्वत एवं पठार', aliases: ['himalayas', 'western ghats', 'deccan plateau', 'passes', 'पर्वत', 'पठार'] },
          { id: 'climate_monsoon', en: 'Climate and Monsoon', hi: 'जलवायु एवं मानसून', aliases: ['monsoon', 'climate', 'el nino', 'jet stream', 'मानसून'] },
          { id: 'soils', en: 'Soils', hi: 'मृदा (मिट्टियाँ)', aliases: ['alluvial', 'black soil', 'laterite', 'मृदा'] },
          { id: 'agriculture', en: 'Agriculture', hi: 'कृषि एवं फसलें', aliases: ['kharif', 'rabi', 'green revolution', 'कृषि'] },
          { id: 'minerals_industries', en: 'Minerals and Industries', hi: 'खनिज एवं उद्योग', aliases: ['minerals', 'coal', 'iron ore', 'industries', 'खनिज'] },
          { id: 'indian_maps', en: 'Indian Maps', hi: 'भारतीय मानचित्र अध्ययन', aliases: ['tropic of cancer', 'ist', 'coastal states', 'मानचित्र'] },
        ]),
        makeSubSection('ga_geography', 'ga', 'environment_ecology', 'Environment & Biodiversity', 'पर्यावरण एवं जैव विविधता', ['environment', 'ecology', 'biodiversity', 'national parks'], 3, [
          { id: 'environment_ecology', en: 'Environment and Ecology', hi: 'पर्यावरण एवं पारिस्थितिकी', aliases: ['ecosystem', 'food chain', 'pollution', 'पर्यावरण'] },
          { id: 'biodiversity', en: 'Biodiversity', hi: 'जैव विविधता', aliases: ['biodiversity', 'hotspots', 'ramsar', 'iucn', 'जैव विविधता'] },
          { id: 'national_parks', en: 'National Parks and Wildlife Sanctuaries', hi: 'राष्ट्रीय उद्यान एवं वन्यजीव अभयारण्य', aliases: ['national park', 'tiger reserve', 'biosphere', 'राष्ट्रीय उद्यान'] },
        ]),
      ],
    },

    // 4. INDIAN ECONOMY (GA Group 4)
    {
      subjectId: 'ga_economy',
      isGeneralAwarenessGroup: true,
      examSubjectKey: 'ga',
      titleEn: 'Indian Economy',
      titleHi: 'भारतीय अर्थव्यवस्था',
      descriptionEn: 'National Income, Inflation, RBI, Banking, Fiscal Policy, Budget, Schemes & Planning.',
      descriptionHi: 'राष्ट्रीय आय, मुद्रास्फीति, RBI, बैंकिंग, राजकोषीय नीति, बजट, योजनाएँ एवं नियोजन।',
      aliases: ['economy', 'indian economy', 'economics', 'अर्थव्यवस्था'],
      sortOrder: 4,
      archived: false,
      subSections: [
        makeSubSection('ga_economy', 'ga', 'macro_basics', 'Macroeconomics & National Income', 'समष्टि अर्थशास्त्र एवं राष्ट्रीय आय', ['basic economics', 'gdp', 'inflation'], 1, [
          { id: 'basic_economics', en: 'Basic Economics', hi: 'अर्थशास्त्र के मूल सिद्धांत', aliases: ['microeconomics', 'demand', 'supply', 'elasticity', 'मूल अर्थशास्त्र'] },
          { id: 'national_income', en: 'National Income', hi: 'राष्ट्रीय आय', aliases: ['national income', 'nnp', 'per capita', 'राष्ट्रीय आय'] },
          { id: 'gdp_gnp', en: 'GDP and GNP', hi: 'GDP एवं GNP', aliases: ['gdp', 'gnp', 'gva', 'base year'] },
          { id: 'inflation', en: 'Inflation', hi: 'मुद्रास्फीति', aliases: ['inflation', 'cpi', 'wpi', 'deflation', 'stagflation', 'मुद्रास्फीति'] },
        ]),
        makeSubSection('ga_economy', 'ga', 'banking_fiscal', 'Banking, RBI & Fiscal Policy', 'बैंकिंग, RBI एवं राजकोषीय नीति', ['rbi', 'monetary policy', 'fiscal policy', 'budget'], 2, [
          { id: 'money_banking', en: 'Money and Banking', hi: 'मुद्रा एवं बैंकिंग', aliases: ['banking', 'commercial banks', 'npa', 'बैंकिंग'] },
          { id: 'rbi', en: 'RBI', hi: 'भारतीय रिज़र्व बैंक (RBI)', aliases: ['rbi', 'reserve bank of india', 'repo rate', 'crr', 'slr'] },
          { id: 'monetary_policy', en: 'Monetary Policy', hi: 'मौद्रिक नीति', aliases: ['monetary policy', 'mpc', 'open market operations', 'मौद्रिक नीति'] },
          { id: 'fiscal_policy', en: 'Fiscal Policy', hi: 'राजकोषीय नीति', aliases: ['fiscal deficit', 'revenue deficit', 'frbm', 'राजकोषीय नीति'] },
          { id: 'union_budget', en: 'Union Budget', hi: 'केंद्रीय बजट', aliases: ['union budget', 'article 112', 'capital expenditure', 'बजट'] },
          { id: 'taxation', en: 'Taxation', hi: 'कराधान एवं GST', aliases: ['gst', 'direct tax', 'indirect tax', 'taxation', 'कराधान'] },
        ]),
        makeSubSection('ga_economy', 'ga', 'development_schemes', 'Schemes, Sectors & Planning', 'योजनाएँ, क्षेत्रक एवं विकास', ['government schemes', 'five year plans', 'poverty'], 3, [
          { id: 'govt_schemes', en: 'Government Schemes', hi: 'सरकारी योजनाएँ', aliases: ['schemes', 'yojana', 'pmjay', 'mgnrega', 'सरकारी योजनाएँ'] },
          { id: 'economic_sectors', en: 'Economic Sectors', hi: 'अर्थव्यवस्था के क्षेत्रक', aliases: ['primary sector', 'secondary', 'tertiary', 'क्षेत्रक'] },
          { id: 'poverty_employment', en: 'Poverty and Employment', hi: 'गरीबी एवं बेरोजगारी', aliases: ['poverty', 'unemployment', 'gini coefficient', 'गरीबी'] },
          { id: 'planning_development', en: 'Planning and Development', hi: 'आर्थिक नियोजन एवं पंचवर्षीय योजनाएँ', aliases: ['five year plan', 'niti aayog', 'planning', 'पंचवर्षीय योजना'] },
        ]),
      ],
    },

    // 5. GENERAL SCIENCE (GA Group 5)
    {
      subjectId: 'ga_science',
      isGeneralAwarenessGroup: true,
      examSubjectKey: 'ga',
      titleEn: 'General Science',
      titleHi: 'सामान्य विज्ञान',
      descriptionEn: 'Physics, Chemistry, Biology, Human Body, Diseases, Plants/Animals & Units.',
      descriptionHi: 'भौतिकी, रसायन, जीव विज्ञान, मानव शरीर, रोग एवं पोषण, तथा मात्रक।',
      aliases: ['science', 'general science', 'physics', 'chemistry', 'biology', 'सामान्य विज्ञान'],
      sortOrder: 5,
      archived: false,
      subSections: [
        makeSubSection('ga_science', 'ga', 'physics_chem', 'Physics & Chemistry', 'भौतिकी एवं रसायन विज्ञान', ['physics', 'chemistry', 'units'], 1, [
          { id: 'physics', en: 'Physics', hi: 'भौतिक विज्ञान', aliases: ['optics', 'electricity', 'mechanics', 'sound', 'light', 'भौतिक विज्ञान'] },
          { id: 'chemistry', en: 'Chemistry', hi: 'रसायन विज्ञान', aliases: ['periodic table', 'acids bases', 'metals', 'alloys', 'chemical formula', 'रसायन विज्ञान'] },
          { id: 'scientific_instruments', en: 'Scientific Instruments', hi: 'वैज्ञानिक उपकरण', aliases: ['barometer', 'anemometer', 'hygrometer', 'seismograph', 'उपकरण'] },
          { id: 'units_measurements', en: 'Units and Measurements', hi: 'मात्रक एवं मापन', aliases: ['si units', 'measurements', 'scalar', 'vector', 'मात्रक'] },
        ]),
        makeSubSection('ga_science', 'ga', 'biology_life', 'Biology & Life Sciences', 'जीव विज्ञान', ['biology', 'human body', 'diseases', 'vitamins'], 2, [
          { id: 'biology', en: 'Biology', hi: 'जीव विज्ञान (कोशिका एवं आनुवंशिकी)', aliases: ['cell', 'genetics', 'dna', 'mitosis', 'जीव विज्ञान'] },
          { id: 'human_body', en: 'Human Body', hi: 'मानव शरीर तंत्र', aliases: ['digestive', 'circulatory', 'nervous system', 'blood groups', 'मानव शरीर'] },
          { id: 'diseases_nutrition', en: 'Diseases and Nutrition', hi: 'रोग एवं पोषण (विटामिन)', aliases: ['vitamins', 'deficiency diseases', 'bacteria', 'virus', 'रोग', 'पोषण'] },
          { id: 'plants_animals', en: 'Plants and Animals', hi: 'पादप एवं जंतु जगत', aliases: ['photosynthesis', 'xylem', 'phloem', 'taxonomy', 'पादप', 'जंतु'] },
        ]),
      ],
    },

    // 6. STATIC GK (GA Group 6)
    {
      subjectId: 'ga_static_gk',
      isGeneralAwarenessGroup: true,
      examSubjectKey: 'ga',
      titleEn: 'Static GK',
      titleHi: 'स्टैटिक सामान्य ज्ञान',
      descriptionEn: 'Culture, Festivals, Dances, Books, Awards, Sports, Organizations, UNESCO & Symbols.',
      descriptionHi: 'भारतीय संस्कृति, त्योहार, नृत्य एवं संगीत, पुस्तकें, पुरस्कार, खेल, संगठन एवं यूनेस्को।',
      aliases: ['static gk', 'gk', 'स्टैटिक जीके', 'awards', 'festivals'],
      sortOrder: 6,
      archived: false,
      subSections: [
        makeSubSection('ga_static_gk', 'ga', 'culture_arts', 'Culture, Festivals & Arts', 'संस्कृति, त्योहार एवं कला', ['indian culture', 'festivals', 'dances', 'music'], 1, [
          { id: 'indian_culture', en: 'Indian Culture', hi: 'भारतीय संस्कृति', aliases: ['culture', 'heritage', 'tribes', 'भारतीय संस्कृति'] },
          { id: 'festivals', en: 'Festivals', hi: 'प्रमुख त्योहार एवं मेले', aliases: ['festivals', 'hornbill', 'pongal', 'bihu', 'त्योहार'] },
          { id: 'dances_music', en: 'Dances and Music', hi: 'लोक नृत्य एवं संगीत वाद्ययंत्र', aliases: ['folk dance', 'musical instruments', 'birju maharaj', 'gharana', 'नृत्य', 'संगीत'] },
          { id: 'books_authors', en: 'Books and Authors', hi: 'पुस्तकें एवं लेखक', aliases: ['books', 'authors', 'autobiography', 'पुस्तकें'] },
        ]),
        makeSubSection('ga_static_gk', 'ga', 'awards_sports_days', 'Awards, Sports & Important Days', 'पुरस्कार, खेल एवं महत्वपूर्ण दिवस', ['awards', 'sports', 'important days'], 2, [
          { id: 'awards_honours', en: 'Awards and Honours', hi: 'पुरस्कार एवं सम्मान', aliases: ['bharat ratna', 'padma', 'nobel', 'jnanpith', 'पुरस्कार'] },
          { id: 'sports', en: 'Sports', hi: 'खेल एवं ट्रॉफियाँ', aliases: ['sports', 'olympics', 'cups', 'trophies', 'खेल'] },
          { id: 'important_days', en: 'Important Days', hi: 'महत्वपूर्ण राष्ट्रीय एवं अंतर्राष्ट्रीय दिवस', aliases: ['important days', 'dates', 'themes', 'दिवस'] },
        ]),
        makeSubSection('ga_static_gk', 'ga', 'orgs_places_misc', 'Organizations, Places & Heritage', 'संगठन, प्रमुख स्थल एवं धरोहर', ['organizations', 'unesco', 'symbols'], 3, [
          { id: 'organizations', en: 'National and International Organizations', hi: 'राष्ट्रीय एवं अंतर्राष्ट्रीय संगठन', aliases: ['un', 'who', 'imf', 'world bank', 'isro', 'drdo', 'संगठन'] },
          { id: 'important_places', en: 'Important Places', hi: 'प्रमुख स्थान एवं स्मारक', aliases: ['monuments', 'temples', 'dams', 'places', 'प्रमुख स्थल'] },
          { id: 'national_symbols', en: 'National Symbols', hi: 'राष्ट्रीय प्रतीक', aliases: ['national symbols', 'emblem', 'anthem', 'राष्ट्रीय प्रतीक'] },
          { id: 'unesco_sites', en: 'UNESCO Heritage Sites', hi: 'यूनेस्को विश्व धरोहर स्थल', aliases: ['unesco', 'world heritage', 'यूनेस्को'] },
          { id: 'misc_static_gk', en: 'Miscellaneous Static GK', hi: 'विविध स्टैटिक जीके', aliases: ['first in india', 'superlatives', 'census', 'विविध'] },
        ]),
        makeSubSection('ga_static_gk', 'ga', 'current_neighbours', 'Current Events & India’s Neighbours', 'समसामयिकी एवं पड़ोसी देश', ['current affairs', 'india neighbours', 'समसामयिकी'], 4, [
          {
            id: 'current_affairs',
            en: 'Current Affairs & Scientific Research',
            hi: 'समसामयिकी एवं वैज्ञानिक अनुसंधान',
            aliases: ['current affairs', 'current events', 'appointments', 'summits', 'isro', 'defence', 'समसामयिकी'],
            legacySlug: 'ga_current_affairs',
          },
          {
            id: 'india_neighbours',
            en: 'India and Its Neighbouring Countries',
            hi: 'भारत और उसके पड़ोसी देश (संस्कृति, भूगोल, नीति)',
            aliases: ['neighbouring countries', 'saarc', 'bimstec', 'borders', 'पड़ोसी देश'],
          },
        ]),
      ],
    },

    // 7. QUANTITATIVE APTITUDE (Preserved existing chapters + Tier-II Statistics & Probability)
    buildLegacySubjectFromChapters(
      'quant',
      'quant',
      'Quantitative Aptitude',
      'गणित (अभिरुचि)',
      ['quant', 'maths', 'mathematics', 'गणित'],
      7,
      QUANT_HINDI,
      [
        {
          id: 'arithmetic',
          en: 'Arithmetic',
          hi: 'अंकगणित',
          slugs: ['quant_percentage', 'quant_profit_loss', 'quant_ratio', 'quant_si_ci', 'quant_time_work', 'quant_tsd', 'quant_average', 'quant_number_system'],
        },
        {
          id: 'advanced_maths',
          en: 'Advanced Maths, Statistics & DI',
          hi: 'उन्नत गणित, सांख्यिकी एवं आँकड़ा निर्वचन',
          slugs: ['quant_algebra', 'quant_geometry', 'quant_trigonometry', 'quant_mensuration', 'quant_di', 'quant_stats_prob'],
        },
      ]
    ),

    // 8. GENERAL INTELLIGENCE & REASONING (Preserved existing + Critical Thinking & Calendar/Clock)
    buildLegacySubjectFromChapters(
      'reasoning',
      'reasoning',
      'General Intelligence & Reasoning',
      'तर्कशक्ति परीक्षण',
      ['reasoning', 'gi', 'तर्कशक्ति'],
      8,
      REASONING_HINDI,
      [
        {
          id: 'verbal_logical',
          en: 'Verbal & Logical Reasoning',
          hi: 'भाषिक एवं तार्किक तर्कशक्ति',
          slugs: [
            'reasoning_analogy',
            'reasoning_classification',
            'reasoning_coding',
            'reasoning_series',
            'reasoning_syllogism',
            'reasoning_blood',
            'reasoning_direction',
            'reasoning_venn',
            'reasoning_seating',
            'reasoning_math_ops',
            'reasoning_critical',
            'reasoning_calendar_clock',
          ],
        },
        {
          id: 'non_verbal',
          en: 'Non-Verbal & Spatial',
          hi: 'अभाषिक एवं स्थानिक तर्कशक्ति',
          slugs: ['reasoning_dice', 'reasoning_nonverbal'],
        },
      ]
    ),

    // 9. ENGLISH COMPREHENSION (Preserved existing + Homonyms & Editorial RC)
    buildLegacySubjectFromChapters(
      'english',
      'english',
      'English Comprehension',
      'अंग्रेजी बोधगम्यता',
      ['english', 'अंग्रेजी'],
      9,
      ENGLISH_HINDI,
      [
        {
          id: 'vocabulary',
          en: 'Vocabulary',
          hi: 'शब्दावली',
          slugs: ['english_idioms', 'english_ows', 'english_vocab', 'english_homonyms', 'english_spelling'],
        },
        {
          id: 'grammar_comprehension',
          en: 'Grammar & Comprehension',
          hi: 'व्याकरण एवं बोधगम्यता',
          slugs: ['english_error', 'english_improvement', 'english_voice', 'english_narration', 'english_pqrs', 'english_cloze', 'english_rc', 'english_fib'],
        },
      ]
    ),

    // 10. TIER-II PAPER-I SECTION-III: COMPUTER KNOWLEDGE (QUALIFYING — COMPULSORY)
    {
      subjectId: 'tier2_computer',
      isGeneralAwarenessGroup: false,
      examSubjectKey: 'ga',
      tierApplicability: 'tier2_only',
      paperApplicability: 'paper1_compulsory',
      sectionLabel: 'Tier-II Paper-I · Section-III (Qualifying, 20 Qs, 60 Marks, 15 Min)',
      isOfficialHeading: true,
      isOptionalPaper: false,
      titleEn: 'Computer Knowledge (Tier-II Qualifying)',
      titleHi: 'कंप्यूटर ज्ञान (टियर-II अर्हक)',
      descriptionEn: 'Official SSC CGL Tier-II Paper-I Section-III Computer Knowledge Module (20 Qs, 15 min, qualifying).',
      descriptionHi: 'आधिकारिक SSC CGL टियर-II पेपर-I खंड-III कंप्यूटर ज्ञान मॉड्यूल।',
      aliases: ['computer', 'computer knowledge', 'tier 2 computer', 'कंप्यूटर'],
      sortOrder: 10,
      archived: false,
      subSections: [
        makeSubSection('tier2_computer', 'ga', 'basics', 'Computer Basics & Architecture', 'कंप्यूटर मूल बातें एवं संरचना', ['cpu', 'memory', 'hardware'], 1, [
          { id: 'org_cpu', en: 'Organization of a Computer & CPU', hi: 'कंप्यूटर संरचना एवं सीपीयू', aliases: ['cpu', 'alu', 'control unit'] },
          { id: 'input_output_memory', en: 'Input/Output Devices & Memory Hierarchy', hi: 'इनपुट/आउटपुट एवं मेमोरी', aliases: ['ram', 'rom', 'cache', 'memory'] },
          { id: 'ports_backup', en: 'Computer Ports, Backup Devices & Windows Explorer', hi: 'कंप्यूटर पोर्ट्स, बैकअप डिवाइस एवं विंडोज एक्सप्लोरर', aliases: ['ports', 'usb', 'hdmi', 'backup', 'windows explorer'] },
          { id: 'keyboard_shortcuts', en: 'Windows & Keyboard Shortcuts', hi: 'विंडोज एवं कीबोर्ड शॉर्टकट', aliases: ['shortcuts', 'ctrl', 'windows'] },
        ]),
        makeSubSection('tier2_computer', 'ga', 'software', 'Operating Systems & MS Office', 'ऑपरेटिंग सिस्टम एवं एमएस ऑफिस', ['ms word', 'excel', 'powerpoint', 'os'], 2, [
          { id: 'windows_os', en: 'Windows Operating System & File Management', hi: 'विंडोज ऑपरेटिंग सिस्टम', aliases: ['windows', 'os', 'file system'] },
          { id: 'ms_office', en: 'MS Word, Excel & PowerPoint', hi: 'एमएस वर्ड, एक्सेल एवं पावरपॉइंट', aliases: ['word', 'excel', 'powerpoint', 'spreadsheet'] },
        ]),
        makeSubSection('tier2_computer', 'ga', 'networking_security', 'Networking, Internet & Cyber Security', 'नेटवर्किंग, इंटरनेट एवं साइबर सुरक्षा', ['network', 'cyber security', 'email', 'e-banking'], 3, [
          { id: 'internet_email', en: 'Internet, Web Browsing & E-Mail', hi: 'इंटरनेट, ब्राउज़र एवं ई-मेल', aliases: ['http', 'email', 'smtp', 'browser', 'uploading', 'downloading'] },
          { id: 'ebanking_digital', en: 'e-Banking & Digital Payments', hi: 'ई-बैंकिंग एवं डिजिटल भुगतान', aliases: ['e-banking', 'upi', 'neft', 'rtgs', 'imps'] },
          { id: 'networking_protocols', en: 'Networking Devices & Protocols', hi: 'नेटवर्किंग उपकरण एवं प्रोटोकॉल', aliases: ['tcp', 'ip', 'osi', 'router', 'lan'] },
          { id: 'cyber_security', en: 'Cyber Security, Malware & Firewalls', hi: 'साइबर सुरक्षा, मैलवेयर एवं फ़ायरवॉल', aliases: ['virus', 'worm', 'trojan', 'hacking', 'phishing', 'firewall'] },
        ]),
      ],
    },

    // 11. TIER-II PAPER-II (OPTIONAL — JSO / STATISTICAL INVESTIGATOR): STATISTICS
    {
      subjectId: 'tier2_statistics',
      isGeneralAwarenessGroup: false,
      examSubjectKey: 'quant',
      tierApplicability: 'tier2_only',
      paperApplicability: 'paper2_statistics_optional',
      sectionLabel: 'Tier-II Paper-II (Optional — JSO, 100 Qs, 200 Marks, 2 Hours)',
      isOfficialHeading: true,
      isOptionalPaper: true,
      titleEn: 'Statistics (Tier-II Paper-II Optional)',
      titleHi: 'सांख्यिकी (टियर-II पेपर-II वैकल्पिक)',
      descriptionEn: 'Optional Paper-II exclusively for Junior Statistical Officer (JSO) / Statistical Investigator posts. Never mixed into compulsory Paper-I.',
      descriptionHi: 'कनिष्ठ सांख्यिकी अधिकारी (JSO) हेतु वैकल्पिक पेपर-II।',
      aliases: ['statistics', 'jso', 'paper 2', 'सांख्यिकी'],
      sortOrder: 11,
      archived: false,
      subSections: [
        makeSubSection('tier2_statistics', 'quant', 'descriptive', 'Data Collection & Central Tendency', 'डेटा संग्रह एवं केंद्रीय प्रवृत्ति', ['mean', 'median', 'mode', 'dispersion'], 1, [
          { id: 'central_tendency', en: 'Measures of Central Tendency & Dispersion', hi: 'केंद्रीय प्रवृत्ति एवं परिक्षेपण के माप', aliases: ['mean', 'median', 'mode', 'standard deviation', 'variance'] },
          { id: 'moments_skewness', en: 'Moments, Skewness & Kurtosis', hi: 'आघूर्ण, विषमता एवं कुर्टोसिस', aliases: ['skewness', 'kurtosis', 'moments'] },
        ]),
        makeSubSection('tier2_statistics', 'quant', 'probability_inference', 'Probability, Correlation & Inference', 'प्रायिकता, सहसंबंध एवं सांख्यिकीय अनुमान', ['probability', 'regression', 'anova'], 2, [
          { id: 'correlation_regression', en: 'Correlation & Regression Analysis', hi: 'सहसंबंध एवं प्रतिगमन विश्लेषण', aliases: ['correlation', 'regression', 'karl pearson'] },
          { id: 'probability_distributions', en: 'Probability Theory & Random Variables', hi: 'प्रायिकता सिद्धांत एवं यादृच्छिक चर', aliases: ['bayes', 'binomial', 'poisson', 'normal'] },
          { id: 'sampling_anova', en: 'Sampling Theory, Hypothesis Testing & ANOVA', hi: 'प्रतिचयन सिद्धांत, परिकल्पना परीक्षण एवं एनोवा', aliases: ['sampling', 'chi square', 't-test', 'anova'] },
        ]),
      ],
    },

    // 12. TIER-II PAPER-III (OPTIONAL — AAO): GENERAL STUDIES (FINANCE & ECONOMICS)
    {
      subjectId: 'tier2_finance_economics',
      isGeneralAwarenessGroup: false,
      examSubjectKey: 'ga',
      tierApplicability: 'tier2_only',
      paperApplicability: 'paper3_finance_optional',
      sectionLabel: 'Tier-II Paper-III (Optional — AAO, 100 Qs, 200 Marks, 2 Hours)',
      isOfficialHeading: true,
      isOptionalPaper: true,
      titleEn: 'Finance & Economics (Tier-II Paper-III Optional)',
      titleHi: 'वित्त एवं अर्थशास्त्र (टियर-II पेपर-III वैकल्पिक)',
      descriptionEn: 'Optional Paper-III exclusively for Assistant Audit Officer (AAO) / Assistant Accounts Officer posts. Never mixed into compulsory Paper-I.',
      descriptionHi: 'सहायक लेखा परीक्षा अधिकारी (AAO) हेतु वैकल्पिक पेपर-III।',
      aliases: ['finance', 'accounting', 'aao', 'paper 3', 'वित्त एवं अर्थशास्त्र'],
      sortOrder: 12,
      archived: false,
      subSections: [
        makeSubSection('tier2_finance_economics', 'ga', 'finance_accounts', 'Part A: Finance & Accounts', 'भाग A: वित्त एवं लेखा', ['accounting', 'ledger', 'balance sheet'], 1, [
          { id: 'accounting_principles', en: 'Fundamental Principles & Basic Concepts of Accounting', hi: 'लेखांकन के मूलभूत सिद्धांत', aliases: ['gaap', 'double entry', 'journal', 'ledger'] },
          { id: 'financial_statements', en: 'Depreciation, Trial Balance & Financial Statements', hi: 'मूल्यह्रास, तलपट एवं वित्तीय विवरण', aliases: ['depreciation', 'trial balance', 'balance sheet'] },
        ]),
        makeSubSection('tier2_finance_economics', 'ga', 'economics_governance', 'Part B: Economics & Governance', 'भाग B: अर्थशास्त्र एवं शासन', ['cag', 'finance commission', 'microeconomics'], 2, [
          { id: 'cag_finance_commission', en: 'Comptroller & Auditor General (CAG) and Finance Commission', hi: 'नियंत्रक एवं महालेखा परीक्षक तथा वित्त आयोग', aliases: ['cag', 'finance commission', 'article 148'] },
          { id: 'micro_macro_reforms', en: 'Theory of Demand/Supply, Production & Economic Reforms', hi: 'माँग-पूर्ति सिद्धांत, उत्पादन एवं आर्थिक सुधार', aliases: ['demand', 'supply', 'elasticity', 'fiscal policy'] },
        ]),
      ],
    },
  ];

  return {
    schemaVersion: 2,
    provenance: {
      source: 'Official SSC CGL 2026 Notification Syllabus (ssc.gov.in · Notice_of_adv_cgl_2026.pdf)',
      version: '2.8.0-ssc-cgl-2026-official',
      reviewStatus: 'seed_unverified_editorial',
      disclaimer:
        'Synced with official SSC CGL 2026 Notification (21-05-2026, ssc.gov.in) covering Tier-I (4x15m sectional), Tier-II Paper-I (Math + GI + Eng + GA + Computer + DEST) and Optional Paper-II/III. Editable in Admin Manage Syllabus.',
      updatedAtMs: Date.now(),
    },
    subjects,
  };
}

export const DEFAULT_SYLLABUS_CATALOG: SyllabusCatalog = createDefaultSyllabusCatalog();

export interface FlattenedMicroTopic extends SyllabusMicroTopic {
  subjectTitleEn: string;
  subjectTitleHi: string;
  subSectionTitleEn: string;
  subSectionTitleHi: string;
  isGeneralAwarenessGroup: boolean;
}

export function flattenSyllabusCatalog(
  catalog: SyllabusCatalog,
  options?: { includeArchived?: boolean }
): FlattenedMicroTopic[] {
  const includeArchived = Boolean(options?.includeArchived);
  const seen = new Set<string>();
  const rows: FlattenedMicroTopic[] = [];

  for (const subj of [...catalog.subjects].sort((a, b) => a.sortOrder - b.sortOrder)) {
    if (!includeArchived && subj.archived) continue;
    for (const sub of [...subj.subSections].sort((a, b) => a.sortOrder - b.sortOrder)) {
      if (!includeArchived && sub.archived) continue;
      for (const topic of [...sub.microTopics].sort((a, b) => a.sortOrder - b.sortOrder)) {
        if (!includeArchived && topic.archived) continue;
        if (seen.has(topic.microTopicId)) continue;
        seen.add(topic.microTopicId);
        rows.push({
          ...topic,
          subjectTitleEn: subj.titleEn,
          subjectTitleHi: subj.titleHi,
          subSectionTitleEn: sub.titleEn,
          subSectionTitleHi: sub.titleHi,
          isGeneralAwarenessGroup: subj.isGeneralAwarenessGroup,
        });
      }
    }
  }
  return rows;
}

export function findMicroTopicById(
  catalog: SyllabusCatalog,
  microTopicId: string
): FlattenedMicroTopic | null {
  return (
    flattenSyllabusCatalog(catalog, { includeArchived: true }).find(
      (t) => t.microTopicId === microTopicId
    ) ?? null
  );
}

/**
 * Non-destructively merges newly introduced official syllabus defaults into an
 * already-saved catalog while preserving existing admin titles, custom topics,
 * and archived flags.
 */
export function mergeMissingSyllabusDefaults(
  saved: SyllabusCatalog,
  defaults: SyllabusCatalog = DEFAULT_SYLLABUS_CATALOG
): SyllabusCatalog {
  const existingTopicIds = new Set(
    flattenSyllabusCatalog(saved, { includeArchived: true }).map((t) => t.microTopicId)
  );
  const subjects = saved.subjects.map((subj) => ({
    ...subj,
    subSections: subj.subSections.map((sub) => ({
      ...sub,
      microTopics: [...sub.microTopics],
    })),
  }));

  let changed = false;
  for (const defSubj of defaults.subjects) {
    let targetSubj = subjects.find((s) => s.subjectId === defSubj.subjectId);
    if (!targetSubj) {
      targetSubj = {
        ...defSubj,
        subSections: defSubj.subSections.map((sub) => ({
          ...sub,
          microTopics: [...sub.microTopics],
        })),
      };
      subjects.push(targetSubj);
      changed = true;
      continue;
    }

    for (const defSub of defSubj.subSections) {
      let targetSub = targetSubj.subSections.find((s) => s.subSectionId === defSub.subSectionId);
      if (!targetSub) {
        const missingTopics = defSub.microTopics.filter(
          (t) => !existingTopicIds.has(t.microTopicId)
        );
        if (missingTopics.length > 0) {
          targetSubj.subSections.push({
            ...defSub,
            microTopics: missingTopics.map((t) => ({ ...t })),
          });
          for (const t of missingTopics) existingTopicIds.add(t.microTopicId);
          changed = true;
        }
        continue;
      }

      for (const defTopic of defSub.microTopics) {
        if (!existingTopicIds.has(defTopic.microTopicId)) {
          targetSub.microTopics.push({ ...defTopic });
          existingTopicIds.add(defTopic.microTopicId);
          changed = true;
        }
      }
    }
  }

  if (!changed) return saved;
  return {
    ...saved,
    provenance: {
      ...saved.provenance,
      version: defaults.provenance.version,
    },
    subjects,
  };
}

/**
 * Builds a concise, token-efficient official SSC CGL 2026 syllabus context string
 * from the active catalog so Groq / Gemini API calls generate exam-accurate questions
 * strictly bounded to real SSC CGL Tier-I and Tier-II topics.
 */
export function buildSscSyllabusPromptContext(
  params: {
    subject?: SubjectKey | 'all';
    topic?: string;
    microTopicId?: string;
    tier?: 'tier1' | 'tier2' | 'both';
    includeOptionalTier2Papers?: boolean;
  } = {},
  catalog: SyllabusCatalog = DEFAULT_SYLLABUS_CATALOG
): string {
  const flat = flattenSyllabusCatalog(catalog);
  const targetMicro = params.microTopicId
    ? flat.find((t) => t.microTopicId === params.microTopicId)
    : undefined;

  const lines: string[] = [
    'OFFICIAL SSC CGL 2026 SYLLABUS & EXAM SPEC (ssc.gov.in · 21-05-2026):',
    '- Tier-I (Qualifying): 100 Qs / 200 Marks (+2 / -0.50), 4x15 min sectional timers [GI & Reasoning 25, GA 25, Quant 25, English 25].',
    '- Tier-II Paper-I (Merit): Section-I [Math incl. Statistics & Probability 30 Qs/30m + GI & Reasoning incl. Critical Thinking 30 Qs/30m = 180 Marks, +3/-1]; Section-II [English incl. Homonyms & 3 RC 45 Qs/40m + GA 25 Qs/20m = 210 Marks, +3/-1]; Section-III [Computer Knowledge 20 Qs/15m Qualifying].',
  ];

  if (targetMicro) {
    lines.push(
      `STRICT MICRO-TOPIC FOCUS: "${targetMicro.titleEn}" (${targetMicro.titleHi}) under "${targetMicro.subjectTitleEn} -> ${targetMicro.subSectionTitleEn}".`,
      `Aliases/Scope: ${targetMicro.aliases.slice(0, 8).join(', ')}. Do NOT drift into sibling chapters.`
    );
    return lines.join('\n');
  }

  const relevantSubjects = catalog.subjects.filter((s) => {
    if (s.archived) return false;
    if (!params.includeOptionalTier2Papers && s.isOptionalPaper) return false;
    if (s.subjectId === 'tier2_computer' && params.subject !== undefined && params.subject !== 'all') {
      const cleanTopic = (params.topic || '').toLowerCase();
      if (!cleanTopic.includes('computer')) return false;
    }
    if (!params.subject || params.subject === 'all') return true;
    return s.examSubjectKey === params.subject;
  });

  for (const subj of relevantSubjects) {
    const topicNames = subj.subSections
      .filter((sub) => !sub.archived)
      .flatMap((sub) => sub.microTopics.filter((t) => !t.archived).map((t) => t.titleEn));
    if (topicNames.length > 0) {
      lines.push(`- ${subj.titleEn}: ${topicNames.join(', ')}`);
    }
  }

  if (params.topic && params.topic.trim()) {
    lines.push(
      `TARGET TOPIC: "${params.topic.trim()}". Frame authentic SSC CGL TCS iON style questions with 4 distinct unambiguous options and verified correctIndex (0-3).`
    );
  }
  return lines.join('\n');
}

export function searchSyllabusCatalog(
  catalog: SyllabusCatalog,
  query: string,
  options?: { includeArchived?: boolean }
): SyllabusSubject[] {
  const q = query.trim().toLowerCase();
  const includeArchived = Boolean(options?.includeArchived);

  const result: SyllabusSubject[] = [];
  for (const subj of [...catalog.subjects].sort((a, b) => a.sortOrder - b.sortOrder)) {
    if (!includeArchived && subj.archived) continue;
    const subjMatch =
      !q ||
      subj.titleEn.toLowerCase().includes(q) ||
      subj.titleHi.toLowerCase().includes(q) ||
      subj.aliases.some((a) => a.toLowerCase().includes(q));

    const matchedSubSections: SyllabusSubSection[] = [];
    for (const sub of [...subj.subSections].sort((a, b) => a.sortOrder - b.sortOrder)) {
      if (!includeArchived && sub.archived) continue;
      const subMatch =
        subjMatch ||
        sub.titleEn.toLowerCase().includes(q) ||
        sub.titleHi.toLowerCase().includes(q) ||
        sub.aliases.some((a) => a.toLowerCase().includes(q));

      const matchedTopics = [...sub.microTopics]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .filter((t) => {
          if (!includeArchived && t.archived) return false;
          if (subMatch) return true;
          return (
            t.titleEn.toLowerCase().includes(q) ||
            t.titleHi.toLowerCase().includes(q) ||
            (t.descriptionEn || '').toLowerCase().includes(q) ||
            (t.descriptionHi || '').toLowerCase().includes(q) ||
            t.aliases.some((a) => a.toLowerCase().includes(q))
          );
        });

      if (matchedTopics.length > 0) {
        matchedSubSections.push({
          ...sub,
          microTopics: matchedTopics,
        });
      }
    }

    if (matchedSubSections.length > 0) {
      result.push({
        ...subj,
        subSections: matchedSubSections,
      });
    }
  }
  return result;
}

export function sanitizeStableSlug(raw: string): string {
  return (
    raw
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 48) || `item_${Date.now().toString(36)}`
  );
}

export interface SemanticTopicMatch {
  topic: FlattenedMicroTopic;
  score: number;
  matchReason: string;
}

export interface SemanticTopicResolution {
  rawQuery: string;
  normalizedQuery: string;
  exactMatch: SemanticTopicMatch | null;
  suggestions: SemanticTopicMatch[];
  inferredSubjectKey: SubjectKey;
  inferredSubjectTitle: string;
  sscRelevanceSummary: string;
}

const SEMANTIC_SYNONYM_GROUPS: Array<{
  keywords: string[];
  topicIds: string[];
  subjectKey: SubjectKey;
  subjectTitle: string;
}> = [
  {
    keywords: ['percentage', 'percent', 'pratishat', 'ratio', 'proportion', 'profit', 'loss', 'discount', 'si', 'ci', 'interest', 'time work', 'pipe', 'cistern', 'tsd', 'train', 'boat', 'stream', 'average', 'mixture', 'alligation', 'algebra', 'trigo', 'trigonometry', 'height distance', 'geometry', 'circle', 'triangle', 'mensuration', 'area', 'volume', 'number system', 'hcf', 'lcm', 'remainer', 'divisibility', 'di', 'data interpretation', 'pie chart', 'bar graph', 'mean', 'median', 'mode', 'standard deviation', 'probability'],
    topicIds: ['quant__arithmetic__percentage', 'quant__arithmetic__profit_loss', 'quant__arithmetic__ratio', 'quant__arithmetic__si_ci', 'quant__arithmetic__time_work', 'quant__arithmetic__tsd', 'quant__arithmetic__average', 'quant__arithmetic__number_system', 'quant__advanced_maths__algebra', 'quant__advanced_maths__geometry', 'quant__advanced_maths__trigonometry', 'quant__advanced_maths__mensuration', 'quant__advanced_maths__di', 'quant__advanced_maths__stats_prob'],
    subjectKey: 'quant',
    subjectTitle: 'Quantitative Aptitude',
  },
  {
    keywords: ['analogy', 'coding', 'decoding', 'series', 'syllogism', 'blood relation', 'direction', 'venn', 'seating', 'puzzle', 'dice', 'cube', 'mirror', 'water image', 'paper folding', 'counting figure', 'clock', 'calendar', 'ranking', 'odd one out', 'critical thinking', 'inference', 'emotional intelligence', 'social intelligence', 'word building'],
    topicIds: ['reasoning__verbal_logical__analogy', 'reasoning__verbal_logical__coding', 'reasoning__verbal_logical__series', 'reasoning__verbal_logical__syllogism', 'reasoning__verbal_logical__blood', 'reasoning__verbal_logical__direction', 'reasoning__verbal_logical__venn', 'reasoning__verbal_logical__seating', 'reasoning__verbal_logical__critical', 'reasoning__verbal_logical__calendar_clock', 'reasoning__non_verbal__dice', 'reasoning__non_verbal__nonverbal'],
    subjectKey: 'reasoning',
    subjectTitle: 'General Intelligence & Reasoning',
  },
  {
    keywords: ['grammar', 'tense', 'tenses', 'preposition', 'conjunction', 'article', 'pronoun', 'error', 'spotting', 'improvement', 'voice', 'passive', 'active', 'narration', 'speech', 'direct', 'indirect', 'pqrs', 'parajumble', 'cloze', 'comprehension', 'rc', 'editorial', 'idiom', 'phrase', 'synonym', 'antonym', 'homonym', 'vocabulary', 'vocab', 'one word', 'ows', 'spelling', 'fill in the blank'],
    topicIds: ['english__grammar_comprehension__error', 'english__grammar_comprehension__improvement', 'english__grammar_comprehension__voice', 'english__grammar_comprehension__narration', 'english__grammar_comprehension__pqrs', 'english__grammar_comprehension__cloze', 'english__grammar_comprehension__rc', 'english__grammar_comprehension__fib', 'english__vocabulary__idioms', 'english__vocabulary__ows', 'english__vocabulary__vocab', 'english__vocabulary__homonyms', 'english__vocabulary__spelling'],
    subjectKey: 'english',
    subjectTitle: 'English Comprehension',
  },
  {
    keywords: ['indus', 'harappa', 'mohenjo', 'vedic', 'buddha', 'buddhism', 'jain', 'maurya', 'ashoka', 'gupta', 'sultanate', 'mughal', 'akbar', '1857', 'revolt', 'gandhi', 'congress', 'inc', 'plassey', 'freedom', 'history', 'architecture', 'temple', 'dance', 'kathak', 'bharatanatyam'],
    topicIds: ['ga_history__ancient__indus_valley', 'ga_history__ancient__vedic_period', 'ga_history__ancient__buddhism', 'ga_history__ancient__mauryan_empire', 'ga_history__medieval__delhi_sultanate', 'ga_history__medieval__mughal_empire', 'ga_history__modern__revolt_1857', 'ga_history__modern__inc_sessions', 'ga_history__modern__gandhian_movements', 'ga_history__art_culture__classical_dances'],
    subjectKey: 'ga',
    subjectTitle: 'General Awareness (History & Culture)',
  },
  {
    keywords: ['constitution', 'preamble', 'article', 'amendment', 'schedule', 'fundamental right', 'dpsp', 'duty', 'president', 'parliament', 'rajya sabha', 'lok sabha', 'supreme court', 'high court', 'writ', 'panchayat', 'cag', 'election commission', 'polity', 'governor'],
    topicIds: ['ga_polity__constitution_basics__constitution', 'ga_polity__constitution_basics__preamble', 'ga_polity__constitution_basics__schedules', 'ga_polity__constitution_basics__constitutional_amendments', 'ga_polity__rights_duties__fundamental_rights', 'ga_polity__rights_duties__directive_principles', 'ga_polity__union_govt__parliament', 'ga_polity__union_govt__president_vp', 'ga_polity__judiciary_states__sc_hc', 'ga_polity__bodies_local__panchayati_raj'],
    subjectKey: 'ga',
    subjectTitle: 'General Awareness (Polity)',
  },
  {
    keywords: ['river', 'ganga', 'mountain', 'pass', 'himalaya', 'monsoon', 'climate', 'soil', 'regur', 'crop', 'agriculture', 'national park', 'biosphere', 'biodiversity', 'atmosphere', 'ozone', 'earthquake', 'geography'],
    topicIds: ['ga_geography__indian_geo__rivers_lakes', 'ga_geography__indian_geo__mountains_plateaus', 'ga_geography__indian_geo__climate_monsoon', 'ga_geography__indian_geo__soils', 'ga_geography__environment_ecology__national_parks', 'ga_geography__physical_world__physical_geography'],
    subjectKey: 'ga',
    subjectTitle: 'General Awareness (Geography & Environment)',
  },
  {
    keywords: ['rbi', 'repo', 'monetary', 'fiscal', 'budget', 'gst', 'tax', 'inflation', 'gdp', 'gnp', 'five year plan', 'poverty', 'lorenz', 'scheme', 'yojana', 'economy', 'banking'],
    topicIds: ['ga_economy__macro_basics__gdp_gnp', 'ga_economy__macro_basics__inflation', 'ga_economy__banking_fiscal__rbi', 'ga_economy__banking_fiscal__monetary_policy', 'ga_economy__banking_fiscal__union_budget', 'ga_economy__banking_fiscal__taxation', 'ga_economy__development_schemes__planning_development', 'ga_economy__development_schemes__govt_schemes'],
    subjectKey: 'ga',
    subjectTitle: 'General Awareness (Economy)',
  },
  {
    keywords: ['physics', 'optics', 'lens', 'light', 'unit', 'si', 'instrument', 'chemistry', 'acid', 'base', 'ph', 'alloy', 'metal', 'periodic', 'biology', 'cell', 'mitochondria', 'vitamin', 'disease', 'blood', 'human body', 'science'],
    topicIds: ['ga_science__physics_chem__physics', 'ga_science__physics_chem__chemistry', 'ga_science__physics_chem__units_measurements', 'ga_science__physics_chem__scientific_instruments', 'ga_science__biology_life__biology', 'ga_science__biology_life__human_body', 'ga_science__biology_life__diseases_nutrition'],
    subjectKey: 'ga',
    subjectTitle: 'General Awareness (Science)',
  },
  {
    keywords: ['current affairs', 'current events', 'neighbour', 'summit', 'appointment', 'defence exercise', 'isro', 'nobel'],
    topicIds: ['ga_static_gk__current_neighbours__current_affairs', 'ga_static_gk__current_neighbours__india_neighbours', 'ga_static_gk__awards_sports_days__awards_honours'],
    subjectKey: 'ga',
    subjectTitle: 'Current Affairs & General Awareness',
  },
  {
    keywords: ['computer', 'cpu', 'ram', 'rom', 'cache', 'shortcut', 'ms word', 'excel', 'windows', 'os', 'network', 'tcp', 'http', 'osi', 'cyber', 'malware', 'phishing', 'firewall', 'port', 'backup', 'ebanking', 'e-banking', 'upi'],
    topicIds: ['tier2_computer__basics__org_cpu', 'tier2_computer__basics__input_output_memory', 'tier2_computer__basics__ports_backup', 'tier2_computer__basics__keyboard_shortcuts', 'tier2_computer__software__windows_os', 'tier2_computer__software__ms_office', 'tier2_computer__networking_security__internet_email', 'tier2_computer__networking_security__ebanking_digital', 'tier2_computer__networking_security__networking_protocols', 'tier2_computer__networking_security__cyber_security'],
    subjectKey: 'ga',
    subjectTitle: 'Tier-II Computer Knowledge',
  },
];

function computeDiceSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;
  const bigramsA = new Map<string, number>();
  for (let i = 0; i < a.length - 1; i++) {
    const bg = a.slice(i, i + 2);
    bigramsA.set(bg, (bigramsA.get(bg) ?? 0) + 1);
  }
  let overlap = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const bg = b.slice(i, i + 2);
    const count = bigramsA.get(bg) ?? 0;
    if (count > 0) {
      overlap++;
      bigramsA.set(bg, count - 1);
    }
  }
  return (2 * overlap) / (a.length - 1 + (b.length - 1));
}

export function resolveSemanticTopicQuery(
  rawQuery: string,
  catalog: SyllabusCatalog = DEFAULT_SYLLABUS_CATALOG
): SemanticTopicResolution {
  const cleaned = rawQuery
    .trim()
    .toLowerCase()
    .replace(/\b(ssc|cgl|tier\s*1|tier\s*2|chapter|topic|notes|questions|practice)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const normalizedQuery = cleaned || rawQuery.trim().toLowerCase();
  const tokens = normalizedQuery.split(/[^a-z0-9\u0900-\u097f]+/).filter((t) => t.length >= 2);
  const flatTopics = flattenSyllabusCatalog(catalog);

  let inferredSubjectKey: SubjectKey = 'ga';
  let inferredSubjectTitle = 'General Awareness & Core SSC';
  const boostedTopicIds = new Set<string>();

  for (const grp of SEMANTIC_SYNONYM_GROUPS) {
    const matchedKw = grp.keywords.find((kw) => {
      if (kw.includes(' ')) return normalizedQuery.includes(kw);
      return tokens.some((t) => t === kw || t.startsWith(kw));
    });
    if (matchedKw) {
      inferredSubjectKey = grp.subjectKey;
      inferredSubjectTitle = grp.subjectTitle;
      for (const tid of grp.topicIds) boostedTopicIds.add(tid);
      break;
    }
  }

  const scored: SemanticTopicMatch[] = [];
  if (normalizedQuery.length > 0) {
    const tokenSet = new Set(tokens);
    for (const topic of flatTopics) {
      const titleEnLower = topic.titleEn.toLowerCase();
      const titleHiLower = topic.titleHi.toLowerCase();
      const aliasesLower = topic.aliases.map((a) => a.toLowerCase().trim()).filter(Boolean);
      const descLower = (topic.descriptionEn || '').toLowerCase();
      const subLower = `${topic.subjectTitleEn} ${topic.subSectionTitleEn}`.toLowerCase();

      let score = 0;
      let matchReason = 'Related concept';

      if (
        titleEnLower === normalizedQuery ||
        titleHiLower === normalizedQuery ||
        aliasesLower.includes(normalizedQuery) ||
        topic.legacySlug === normalizedQuery
      ) {
        score = 100;
        matchReason = 'Exact canonical match';
      } else if (
        titleEnLower.includes(normalizedQuery) ||
        titleHiLower.includes(normalizedQuery)
      ) {
        score = 93;
        matchReason = 'Title match';
      } else if (
        aliasesLower.some((a) => {
          if (a.includes(normalizedQuery)) return true;
          if (a.length < 4) return false;
          if (a.includes(' ')) return normalizedQuery.includes(a);
          return tokenSet.has(a);
        })
      ) {
        score = 88;
        matchReason = 'Alias match';
      } else {
        const haystack = `${titleEnLower} ${titleHiLower} ${aliasesLower.join(' ')} ${descLower} ${subLower}`;
        let tokenHits = 0;
        let titleTokenHits = 0;
        for (const tok of tokens) {
          if (haystack.includes(tok)) tokenHits++;
          if (titleEnLower.includes(tok)) titleTokenHits++;
        }
        const tokenRatio = tokens.length > 0 ? tokenHits / tokens.length : 0;
        const titleTokenRatio = tokens.length > 0 ? titleTokenHits / tokens.length : 0;
        const diceTitle = computeDiceSimilarity(normalizedQuery, titleEnLower);
        const diceAlias = Math.max(0, ...aliasesLower.map((a) => computeDiceSimilarity(normalizedQuery, a)));
        const fuzzyScore = Math.max(diceTitle, diceAlias) * 35;
        const boost = boostedTopicIds.has(topic.microTopicId) ? 16 : 0;
        score = Math.min(84, Math.round(tokenRatio * 34 + titleTokenRatio * 24 + fuzzyScore + boost));
        if (tokenHits > 0) matchReason = 'Keyword match';
        else if (boost > 0) matchReason = 'Subject family match';
        else matchReason = 'Fuzzy similarity';
      }

      if (score >= 34) {
        scored.push({
          topic,
          score: Math.min(100, score),
          matchReason,
        });
      }
    }
  }

  scored.sort((a, b) => b.score - a.score || a.topic.titleEn.localeCompare(b.topic.titleEn));
  const suggestions = scored.slice(0, 6);
  const top = suggestions[0] ?? null;
  if (top && top.score >= 50) {
    inferredSubjectKey = top.topic.examSubjectKey;
    inferredSubjectTitle = top.topic.subjectTitleEn;
  }

  const exactMatch = top && top.score >= 85 ? top : null;
  const sscRelevanceSummary = exactMatch
    ? `Maps cleanly to ${exactMatch.topic.subjectTitleEn} > ${exactMatch.topic.subSectionTitleEn} > ${exactMatch.topic.titleEn} (SSC CGL syllabus topic).`
    : suggestions.length > 0
      ? `Closest SSC CGL area: ${inferredSubjectTitle}. Study any suggested chapter or open a custom revision sheet for "${rawQuery.trim()}".`
      : `Custom SSC study topic (${inferredSubjectTitle} track). Open interactive Study Workspace to generate structured formulas, facts, and practice pointers.`;

  return {
    rawQuery: rawQuery.trim(),
    normalizedQuery,
    exactMatch,
    suggestions,
    inferredSubjectKey,
    inferredSubjectTitle,
    sscRelevanceSummary,
  };
}

export function buildCustomStudyMicroTopic(
  query: string,
  resolution?: SemanticTopicResolution
): FlattenedMicroTopic {
  const cleanTitle = query.trim() || 'Custom SSC CGL Topic';
  const slug = sanitizeStableSlug(cleanTitle);
  const subjectKey: SubjectKey = resolution?.inferredSubjectKey ?? 'ga';
  const subjectTitle = resolution?.inferredSubjectTitle ?? 'Custom Study Track';
  return {
    microTopicId: `custom__${slug}`,
    subSectionId: `custom__${subjectKey}`,
    subjectId: `custom_${subjectKey}`,
    examSubjectKey: subjectKey,
    titleEn: cleanTitle,
    titleHi: cleanTitle,
    descriptionEn:
      resolution?.sscRelevanceSummary ||
      `Custom student study workspace for "${cleanTitle}" mapped to SSC CGL preparation.`,
    aliases: [cleanTitle.toLowerCase()],
    sortOrder: 999,
    archived: false,
    subjectTitleEn: subjectTitle,
    subjectTitleHi: subjectTitle,
    subSectionTitleEn: 'Custom Topic Study',
    subSectionTitleHi: 'कस्टम विषय अध्ययन',
    isGeneralAwarenessGroup: subjectKey === 'ga',
  };
}
