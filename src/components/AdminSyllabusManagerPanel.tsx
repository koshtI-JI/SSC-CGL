import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  BookOpen,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Layers,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Tags,
  Upload,
} from 'lucide-react';
import {
  addQuestionsBatchWithIds,
  notifyQuestionTagOverridesChanged,
} from '../lib/firestoreService';
import type { QuestionDoc, QuestionVerificationStatus } from '../types/exam';
import {
  analyzeLegacyQuestionMappings,
  computeAdminSyllabusValidationStats,
} from '../utils/microTopicFilter';
import { isSafeExternalPdfUrl, parseSafeMarkdownBlocks } from '../utils/safeMarkdown';
import {
  DEFAULT_SYLLABUS_CATALOG,
  flattenSyllabusCatalog,
  sanitizeStableSlug,
  type SyllabusCatalog,
  type SyllabusNoteDoc,
} from '../utils/syllabusTaxonomy';
import { repositorySyncService } from '../storage/repositoryDataAdapter';

interface AdminSyllabusManagerPanelProps {
  adminId: string;
  questions: QuestionDoc[];
  onQuestionsUpdated?: () => void;
}

type ManagerSubTab = 'validation' | 'taxonomy' | 'notes' | 'bulk_tagging' | 'preview';

export const AdminSyllabusManagerPanel: React.FC<AdminSyllabusManagerPanelProps> = ({
  adminId,
  questions,
  onQuestionsUpdated,
}) => {
  const [subTab, setSubTab] = useState<ManagerSubTab>('validation');
  const [catalog, setCatalog] = useState<SyllabusCatalog>(DEFAULT_SYLLABUS_CATALOG);
  const [notes, setNotes] = useState<SyllabusNoteDoc[]>([]);
  const [statusBanner, setStatusBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  // Taxonomy add micro-topic form
  const [selectedSubjectId, setSelectedSubjectId] = useState('ga_history');
  const [selectedSubSectionId, setSelectedSubSectionId] = useState('ga_history__ancient');
  const [newTopicEn, setNewTopicEn] = useState('');
  const [newTopicHi, setNewTopicHi] = useState('');
  const [newTopicAliases, setNewTopicAliases] = useState('');
  const [newSubSectionEn, setNewSubSectionEn] = useState('');
  const [newSubSectionHi, setNewSubSectionHi] = useState('');

  // Notes uploader form
  const [noteTopicId, setNoteTopicId] = useState('ga_history__ancient__indus_valley');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteLanguage, setNoteLanguage] = useState<'en' | 'hi' | 'bilingual'>('bilingual');
  const [noteContentType, setNoteContentType] = useState<'markdown' | 'text' | 'pdf_url' | 'pdf_data'>('markdown');
  const [noteContent, setNoteContent] = useState('');
  const [notePdfUrl, setNotePdfUrl] = useState('');
  const [noteSummary, setNoteSummary] = useState('');

  // Bulk tagging state
  const [bulkFilter, setBulkFilter] = useState<'all' | 'unmapped' | 'ambiguous' | 'ai_review'>('unmapped');
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<Record<string, boolean>>({});
  const [bulkTargetTopicId, setBulkTargetTopicId] = useState('ga_history__ancient__indus_valley');
  const [localTagOverrides, setLocalTagOverrides] = useState<
    Record<string, { subjectId: string; subSectionId: string; microTopicId: string; verificationStatus?: QuestionVerificationStatus }>
  >({});
  const [lastBatchBackup, setLastBatchBackup] = useState<typeof localTagOverrides | null>(null);

  useEffect(() => {
    void (async () => {
      const [loadedCat, loadedNotes, loadedTagsRes] = await Promise.all([
        repositorySyncService.loadSyllabusCatalog(),
        repositorySyncService.loadSyllabusNotes(),
        repositorySyncService.readWithFallback<{
          overrides?: Record<
            string,
            {
              subjectId: string;
              subSectionId: string;
              microTopicId: string;
              verificationStatus?: QuestionVerificationStatus;
            }
          >;
        }>('private-data/v1/questions/canonical-tags.json'),
      ]);
      setCatalog(loadedCat);
      setNotes(loadedNotes);
      const overrides = loadedTagsRes?.data?.overrides;
      if (overrides && typeof overrides === 'object') {
        setLocalTagOverrides(overrides);
        notifyQuestionTagOverridesChanged();
      }
    })();
  }, []);

  const effectiveQuestions = useMemo(
    () =>
      questions.map((q) => {
        const ov = localTagOverrides[q.id];
        return ov ? { ...q, ...ov } : q;
      }),
    [questions, localTagOverrides]
  );

  const flatTopics = useMemo(
    () => flattenSyllabusCatalog(catalog, { includeArchived: false }),
    [catalog]
  );

  const validationStats = useMemo(
    () => computeAdminSyllabusValidationStats(catalog, effectiveQuestions, notes),
    [catalog, effectiveQuestions, notes]
  );

  const migrationSuggestions = useMemo(
    () => analyzeLegacyQuestionMappings(effectiveQuestions, catalog),
    [effectiveQuestions, catalog]
  );

  const currentSubject = useMemo(
    () => catalog.subjects.find((s) => s.subjectId === selectedSubjectId) ?? catalog.subjects[0],
    [catalog, selectedSubjectId]
  );

  const persistCatalog = async (next: SyllabusCatalog, message: string) => {
    setSaving(true);
    setStatusBanner(null);
    try {
      const updated: SyllabusCatalog = {
        ...next,
        provenance: {
          ...next.provenance,
          reviewStatus: 'admin_reviewed',
          updatedAtMs: Date.now(),
        },
      };
      setCatalog(updated);
      const res = await repositorySyncService.saveSyllabusCatalog(updated);
      setStatusBanner({
        type: res.ok ? 'ok' : 'err',
        text: res.ok ? `${message} (${res.syncStatus})` : res.error || 'Failed to save syllabus catalog.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddSubSection = async () => {
    if (!currentSubject || !newSubSectionEn.trim()) return;
    const suffix = sanitizeStableSlug(newSubSectionEn);
    const subSectionId = `${currentSubject.subjectId}__${suffix}`;
    if (currentSubject.subSections.some((s) => s.subSectionId === subSectionId)) {
      setStatusBanner({ type: 'err', text: `Subsection ID "${subSectionId}" already exists.` });
      return;
    }
    const next: SyllabusCatalog = {
      ...catalog,
      subjects: catalog.subjects.map((subj) =>
        subj.subjectId !== currentSubject.subjectId
          ? subj
          : {
              ...subj,
              subSections: [
                ...subj.subSections,
                {
                  subSectionId,
                  subjectId: subj.subjectId,
                  examSubjectKey: subj.examSubjectKey,
                  titleEn: newSubSectionEn.trim(),
                  titleHi: newSubSectionHi.trim() || newSubSectionEn.trim(),
                  aliases: [newSubSectionEn.trim().toLowerCase()],
                  sortOrder: subj.subSections.length + 1,
                  archived: false,
                  microTopics: [],
                },
              ],
            }
      ),
    };
    setNewSubSectionEn('');
    setNewSubSectionHi('');
    setSelectedSubSectionId(subSectionId);
    await persistCatalog(next, `Added subsection "${newSubSectionEn.trim()}".`);
  };

  const handleAddMicroTopic = async () => {
    if (!currentSubject || !newTopicEn.trim()) return;
    const sub =
      currentSubject.subSections.find((s) => s.subSectionId === selectedSubSectionId) ??
      currentSubject.subSections[0];
    if (!sub) return;
    const suffix = sanitizeStableSlug(newTopicEn);
    const microTopicId = `${sub.subSectionId}__${suffix}`;
    if (sub.microTopics.some((t) => t.microTopicId === microTopicId)) {
      setStatusBanner({ type: 'err', text: `Micro-topic ID "${microTopicId}" already exists.` });
      return;
    }

    const aliases = newTopicAliases
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean);

    const next: SyllabusCatalog = {
      ...catalog,
      subjects: catalog.subjects.map((subj) =>
        subj.subjectId !== currentSubject.subjectId
          ? subj
          : {
              ...subj,
              subSections: subj.subSections.map((ss) =>
                ss.subSectionId !== sub.subSectionId
                  ? ss
                  : {
                      ...ss,
                      microTopics: [
                        ...ss.microTopics,
                        {
                          microTopicId,
                          subSectionId: ss.subSectionId,
                          subjectId: subj.subjectId,
                          examSubjectKey: subj.examSubjectKey,
                          titleEn: newTopicEn.trim(),
                          titleHi: newTopicHi.trim() || newTopicEn.trim(),
                          aliases: aliases.length > 0 ? aliases : [newTopicEn.trim().toLowerCase()],
                          sortOrder: ss.microTopics.length + 1,
                          archived: false,
                        },
                      ],
                    }
              ),
            }
      ),
    };
    setNewTopicEn('');
    setNewTopicHi('');
    setNewTopicAliases('');
    await persistCatalog(next, `Added micro-topic "${newTopicEn.trim()}" (${microTopicId}).`);
  };

  const handleToggleArchiveTopic = async (subjectId: string, subSectionId: string, microTopicId: string) => {
    const next: SyllabusCatalog = {
      ...catalog,
      subjects: catalog.subjects.map((subj) =>
        subj.subjectId !== subjectId
          ? subj
          : {
              ...subj,
              subSections: subj.subSections.map((ss) =>
                ss.subSectionId !== subSectionId
                  ? ss
                  : {
                      ...ss,
                      microTopics: ss.microTopics.map((t) =>
                        t.microTopicId === microTopicId ? { ...t, archived: !t.archived } : t
                      ),
                    }
              ),
            }
      ),
    };
    await persistCatalog(next, 'Updated soft-archive status (historical records preserved).');
  };

  const handleNoteFileUpload = (file: File | null) => {
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setStatusBanner({ type: 'err', text: 'File exceeds 3 MB upload limit.' });
      return;
    }
    if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
      const reader = new FileReader();
      reader.onload = () => {
        setNoteContentType('pdf_data');
        setNoteContent(String(reader.result || ''));
        if (!noteTitle) setNoteTitle(file.name.replace(/\.pdf$/i, ''));
      };
      reader.readAsDataURL(file);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setNoteContentType(file.name.toLowerCase().endsWith('.md') ? 'markdown' : 'text');
      setNoteContent(String(reader.result || ''));
      if (!noteTitle) setNoteTitle(file.name.replace(/\.(md|txt)$/i, ''));
    };
    reader.readAsText(file);
  };

  const handleSaveNote = async () => {
    const targetTopic = flatTopics.find((t) => t.microTopicId === noteTopicId);
    if (!targetTopic) {
      setStatusBanner({ type: 'err', text: 'Select a valid micro-topic.' });
      return;
    }
    if (!noteTitle.trim()) {
      setStatusBanner({ type: 'err', text: 'Note title is required.' });
      return;
    }
    if (noteContentType === 'pdf_url') {
      const check = isSafeExternalPdfUrl(notePdfUrl);
      if (!check.ok) {
        setStatusBanner({ type: 'err', text: check.reason || 'Invalid PDF URL.' });
        return;
      }
    } else if (!noteContent.trim()) {
      setStatusBanner({ type: 'err', text: 'Note content or uploaded file is required.' });
      return;
    }

    setSaving(true);
    setStatusBanner(null);
    try {
      const existingSameTopic = notes.filter(
        (n) => n.microTopicId === targetTopic.microTopicId && n.language === noteLanguage && !n.archived
      );
      const nextVersion = existingSameTopic.reduce((max, n) => Math.max(max, n.version), 0) + 1;

      const newNote: SyllabusNoteDoc = {
        noteId: `note_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        subjectId: targetTopic.subjectId,
        subSectionId: targetTopic.subSectionId,
        microTopicId: targetTopic.microTopicId,
        title: noteTitle.trim(),
        language: noteLanguage,
        contentType: noteContentType,
        content: noteContentType === 'pdf_url' ? '' : noteContent,
        pdfUrl: noteContentType === 'pdf_url' ? notePdfUrl.trim() : undefined,
        summary: noteSummary.trim() || undefined,
        version: nextVersion,
        uploadedAtMs: Date.now(),
        uploadedBy: adminId || 'admin',
        verificationStatus: 'admin_verified',
        archived: false,
      };
      const nextNotes = [newNote, ...notes];
      setNotes(nextNotes);
      const res = await repositorySyncService.saveSyllabusNotes(nextNotes);
      setNoteTitle('');
      setNoteContent('');
      setNotePdfUrl('');
      setNoteSummary('');
      setStatusBanner({
        type: res.ok ? 'ok' : 'err',
        text: res.ok
          ? `Saved Admin-Verified Note v${nextVersion} for ${targetTopic.titleEn} (${res.syncStatus}).`
          : res.error || 'Failed to save chapter note.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleApplyBulkTags = async () => {
    const targetTopic = flatTopics.find((t) => t.microTopicId === bulkTargetTopicId);
    if (!targetTopic) return;
    const ids = Object.entries(selectedQuestionIds)
      .filter(([, checked]) => checked)
      .map(([id]) => id);
    if (ids.length === 0) {
      setStatusBanner({ type: 'err', text: 'Select at least one question to tag.' });
      return;
    }
    setLastBatchBackup({ ...localTagOverrides });
    const nextOverrides = { ...localTagOverrides };
    for (const id of ids) {
      const q = effectiveQuestions.find((x) => x.id === id);
      if (!q) continue;
      // Never silently overwrite an already-valid canonical tag unless explicitly selected
      nextOverrides[id] = {
        subjectId: targetTopic.subjectId,
        subSectionId: targetTopic.subSectionId,
        microTopicId: targetTopic.microTopicId,
        verificationStatus: q.verificationStatus === 'ai_generated_unverified' ? 'admin_verified' : q.verificationStatus,
      };
    }
    setLocalTagOverrides(nextOverrides);
    setSelectedQuestionIds({});

    // Persist tagged copies into repository canonical questions index
    await repositorySyncService.saveLocalFirstThenSync(
      'private-data/v1/questions/canonical-tags.json',
      {
        schemaVersion: 1,
        updatedAtMs: Date.now(),
        updatedBy: adminId || 'admin',
        overrides: nextOverrides,
      },
      { commitMessage: `chore(questions): bulk tag ${ids.length} questions to ${targetTopic.microTopicId}` }
    );
    notifyQuestionTagOverridesChanged();
    onQuestionsUpdated?.();
    setStatusBanner({
      type: 'ok',
      text: `Tagged ${ids.length} question(s) to ${targetTopic.titleEn} (${targetTopic.microTopicId}).`,
    });
  };

  const handleSeedSampleIndusQuestions = async () => {
    setSaving(true);
    try {
      await addQuestionsBatchWithIds(
        [
          {
            subject: 'ga',
            topic: 'Indus Valley Civilization',
            subjectId: 'ga_history',
            subSectionId: 'ga_history__ancient',
            microTopicId: 'ga_history__ancient__indus_valley',
            difficulty: 'easy',
            language: 'bilingual',
            source: 'SSC CGL Curated Admin Bank',
            verificationStatus: 'admin_verified',
            schemaVersion: 2,
            questionEn: 'At which Indus Valley Civilization site was the famous dockyard discovered?',
            questionHi: 'सिन्धु घाटी सभ्यता के किस स्थल पर प्रसिद्ध गोदीबाड़ा (बंदरगाह) खोजा गया था?',
            optionsEn: ['Harappa', 'Lothal', 'Kalibangan', 'Dholavira'],
            optionsHi: ['हड़प्पा', 'लोथल', 'कालीबंगा', 'धौलावीरा'],
            correctIndex: 1,
            explanationEn: 'Lothal in Gujarat featured an engineered tidal dockyard used for maritime trade.',
            explanationHi: 'गुजरात स्थित लोथल में समुद्री व्यापार के लिए प्रसिद्ध गोदीबाड़ा पाया गया था।',
          },
          {
            subject: 'ga',
            topic: 'Indus Valley Civilization',
            subjectId: 'ga_history',
            subSectionId: 'ga_history__ancient',
            microTopicId: 'ga_history__ancient__indus_valley',
            difficulty: 'medium',
            language: 'bilingual',
            source: 'SSC CGL Curated Admin Bank',
            verificationStatus: 'admin_verified',
            schemaVersion: 2,
            questionEn: 'The Great Bath is a prominent architectural structure excavated at which Harappan site?',
            questionHi: 'विशाल स्नानागार (The Great Bath) किस हड़प्पा स्थल से प्राप्त हुआ है?',
            optionsEn: ['Mohenjo-daro', 'Rakhigarhi', 'Banawali', 'Surkotada'],
            optionsHi: ['मोहनजोदड़ो', 'राखीगढ़ी', 'बनावली', 'सुरकोटदा'],
            correctIndex: 0,
            explanationEn: 'The Great Bath was discovered in the citadel mound of Mohenjo-daro.',
            explanationHi: 'विशाल स्नानागार मोहनजोदड़ो के दुर्ग क्षेत्र से प्राप्त हुआ था।',
          },
        ],
        adminId || 'admin'
      );
      onQuestionsUpdated?.();
      setStatusBanner({
        type: 'ok',
        text: 'Added 2 Admin-Verified canonical questions strictly tagged to Indus Valley Civilization.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadMigrationReport = () => {
    const blob = new Blob(
      [JSON.stringify({ generatedAt: new Date().toISOString(), validationStats, migrationSuggestions }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'syllabus-tagging-diagnostics.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredMigrationRows = useMemo(() => {
    if (bulkFilter === 'ai_review') {
      return migrationSuggestions.filter((s) => {
        const q = effectiveQuestions.find((x) => x.id === s.questionId);
        return q?.verificationStatus === 'ai_generated_unverified' || q?.verificationStatus === 'pending_review';
      });
    }
    if (bulkFilter === 'unmapped') return migrationSuggestions.filter((s) => s.status !== 'already_mapped');
    if (bulkFilter === 'ambiguous') return migrationSuggestions.filter((s) => s.status === 'ambiguous');
    return migrationSuggestions;
  }, [migrationSuggestions, bulkFilter, effectiveQuestions]);

  return (
    <div className="space-y-6" data-testid="admin-syllabus-manager">
      {/* Header & Sub-Navigation */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Manage Syllabus, Notes &amp; Canonical Tagging
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Edit the 3-level bilingual syllabus taxonomy, upload Admin-Verified Markdown/PDF notes, review AI-generated questions, and bulk-tag legacy questions safely.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleSeedSampleIndusQuestions()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Seed Sample Canonical Qs</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadMigrationReport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export Tagging Report</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 border-t border-slate-200 dark:border-slate-800 pt-3">
          {(
            [
              ['validation', 'Validation Dashboard', ShieldCheck],
              ['taxonomy', 'Syllabus Taxonomy', Layers],
              ['notes', `Notes Uploader (${notes.filter((n) => !n.archived).length})`, FileText],
              ['bulk_tagging', 'Bulk Question Tagging', Tags],
              ['preview', 'Student View Preview', Eye],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                subTab === id
                  ? 'bg-slate-900 dark:bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {statusBanner && (
          <div
            className={`rounded-lg px-3.5 py-2.5 text-xs font-medium ${
              statusBanner.type === 'ok'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                : 'bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200 border border-red-200 dark:border-red-800'
            }`}
          >
            {statusBanner.text}
          </div>
        )}
      </div>

      {/* 1. Validation Dashboard */}
      {subTab === 'validation' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            ['Total Active Topics', validationStats.totalActiveTopics, 'text-slate-900 dark:text-slate-100'],
            ['Topics Without Notes', validationStats.topicsWithoutNotes, 'text-amber-700 dark:text-amber-400'],
            ['Topics Without Questions', validationStats.topicsWithoutQuestions, 'text-amber-700 dark:text-amber-400'],
            ['Missing Canonical 3-IDs', validationStats.questionsMissingCanonicalTags, 'text-red-700 dark:text-red-400'],
            ['Invalid Canonical Tags', validationStats.questionsWithInvalidCanonicalTags, 'text-red-700 dark:text-red-400'],
            ['AI Questions Awaiting Review', validationStats.aiGeneratedAwaitingReview, 'text-blue-700 dark:text-blue-400'],
            ['Duplicate Question Stems', validationStats.duplicateQuestionCount, 'text-slate-700 dark:text-slate-300'],
            ['Unmapped Legacy Questions', validationStats.unmappedLegacyCount, 'text-indigo-700 dark:text-indigo-400'],
          ].map(([label, val, cls]) => (
            <div
              key={String(label)}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-4"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
              <div className={`mt-1 font-mono text-2xl font-bold tabular-nums ${cls}`}>{val}</div>
            </div>
          ))}
        </div>
      )}

      {/* 2. Syllabus Taxonomy CRUD */}
      {subTab === 'taxonomy' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 space-y-4">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Add Subsection or Micro-Topic
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Parent Subject
                </label>
                <select
                  value={selectedSubjectId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedSubjectId(nextId);
                    const found = catalog.subjects.find((s) => s.subjectId === nextId);
                    if (found?.subSections[0]) {
                      setSelectedSubSectionId(found.subSections[0].subSectionId);
                    }
                  }}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  {catalog.subjects.map((s) => (
                    <option key={s.subjectId} value={s.subjectId}>
                      {s.titleEn} ({s.titleHi})
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5">
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Add New Subsection under {currentSubject?.titleEn}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    value={newSubSectionEn}
                    onChange={(e) => setNewSubSectionEn(e.target.value)}
                    placeholder="Subsection English title"
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <input
                    value={newSubSectionHi}
                    onChange={(e) => setNewSubSectionHi(e.target.value)}
                    placeholder="Subsection Hindi title"
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
                <button
                  type="button"
                  disabled={saving || !newSubSectionEn.trim()}
                  onClick={() => void handleAddSubSection()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Subsection</span>
                </button>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5">
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Add Level-3 Micro-Topic
                </div>
                <select
                  value={selectedSubSectionId}
                  onChange={(e) => setSelectedSubSectionId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  {(currentSubject?.subSections ?? []).map((ss) => (
                    <option key={ss.subSectionId} value={ss.subSectionId}>
                      {ss.titleEn} ({ss.titleHi})
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    value={newTopicEn}
                    onChange={(e) => setNewTopicEn(e.target.value)}
                    placeholder="Micro-topic English title"
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <input
                    value={newTopicHi}
                    onChange={(e) => setNewTopicHi(e.target.value)}
                    placeholder="Micro-topic Hindi title"
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
                <input
                  value={newTopicAliases}
                  onChange={(e) => setNewTopicAliases(e.target.value)}
                  placeholder="Comma-separated search aliases (EN/HI)"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  disabled={saving || !newTopicEn.trim()}
                  onClick={() => void handleAddMicroTopic()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save Micro-Topic</span>
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 space-y-3 max-h-[540px] overflow-y-auto">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              {currentSubject?.titleEn} Topics (Soft Archive Supported)
            </h3>
            {(currentSubject?.subSections ?? []).map((ss) => (
              <div key={ss.subSectionId} className="space-y-1.5 pb-3 border-b border-slate-200 dark:border-slate-800 last:border-b-0">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {ss.titleEn} · {ss.titleHi}
                </div>
                {ss.microTopics.map((t) => (
                  <div
                    key={t.microTopicId}
                    className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 dark:bg-[#0B1020] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className={t.archived ? 'line-through text-slate-400' : 'font-medium text-slate-900 dark:text-slate-100'}>
                        {t.titleEn}
                      </span>
                      <span className="ml-2 text-slate-500 dark:text-slate-400">{t.titleHi}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleToggleArchiveTopic(currentSubject.subjectId, ss.subSectionId, t.microTopicId)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-700 cursor-pointer shrink-0"
                    >
                      <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.archived ? 'Restore' : 'Archive'}</span>
                    </button>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Notes Uploader & Manager */}
      {subTab === 'notes' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 space-y-3.5">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Upload Chapter Study Note
            </h3>
            <select
              value={noteTopicId}
              onChange={(e) => setNoteTopicId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            >
              {flatTopics.map((t) => (
                <option key={t.microTopicId} value={t.microTopicId}>
                  {t.subjectTitleEn} / {t.subSectionTitleEn} / {t.titleEn}
                </option>
              ))}
            </select>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Note title (e.g. Indus Valley Key Facts)"
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
              />
              <select
                value={noteLanguage}
                onChange={(e) => setNoteLanguage(e.target.value as 'en' | 'hi' | 'bilingual')}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="bilingual">Bilingual (EN + HI)</option>
                <option value="en">English Only</option>
                <option value="hi">Hindi Only</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(['markdown', 'text', 'pdf_url'] as const).map((ct) => (
                <button
                  key={ct}
                  type="button"
                  onClick={() => setNoteContentType(ct)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    noteContentType === ct
                      ? 'bg-blue-700 text-white'
                      : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {ct === 'markdown' ? 'Markdown' : ct === 'text' ? 'Plain Text' : 'Approved PDF URL'}
                </button>
              ))}
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Upload .md/.txt/.pdf</span>
                <input
                  type="file"
                  accept=".md,.txt,.pdf"
                  className="hidden"
                  onChange={(e) => handleNoteFileUpload(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>

            {noteContentType === 'pdf_url' ? (
              <input
                value={notePdfUrl}
                onChange={(e) => setNotePdfUrl(e.target.value)}
                placeholder="https://example.org/chapter-notes.pdf"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
              />
            ) : (
              <textarea
                rows={7}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="# Chapter Heading&#10;- Key fact 1&#10;> Exam Tip: Important SSC note"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] p-3 font-mono text-xs text-slate-900 dark:text-slate-100"
              />
            )}

            <input
              value={noteSummary}
              onChange={(e) => setNoteSummary(e.target.value)}
              placeholder="Optional 1-2 line revision summary"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            />

            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveNote()}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Save Admin-Verified Note</span>
            </button>
          </div>

          {/* Existing Notes & Live Safe Preview */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 space-y-4">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Uploaded Notes ({notes.length})
            </h3>
            {noteContent && (noteContentType === 'markdown' || noteContentType === 'text') && (
              <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 p-3.5 space-y-1.5">
                <div className="text-xs font-semibold text-blue-800 dark:text-blue-300">
                  Live Safe Markdown Preview (XSS Sanitized)
                </div>
                {parseSafeMarkdownBlocks(noteContent).slice(0, 4).map((b, i) => (
                  <div key={i} className="text-xs text-slate-700 dark:text-slate-300">
                    {'text' in b ? b.text : b.type === 'list' ? b.items.join(' · ') : '[Table]'}
                  </div>
                ))}
              </div>
            )}
            <div className="space-y-2 max-h-[380px] overflow-y-auto">
              {notes.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No chapter notes uploaded yet. Upload a Markdown, text, or PDF note on the left.
                </p>
              ) : (
                notes.map((n) => (
                  <div
                    key={n.noteId}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className={`font-semibold ${n.archived ? 'line-through text-slate-400' : 'text-slate-900 dark:text-slate-100'}`}>
                        {n.title}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        {n.microTopicId} · v{n.version} · {n.language.toUpperCase()} · {n.contentType}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const updated = notes.map((item) =>
                          item.noteId === n.noteId ? { ...item, archived: !item.archived } : item
                        );
                        setNotes(updated);
                        await repositorySyncService.saveSyllabusNotes(updated);
                      }}
                      className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-700 cursor-pointer shrink-0"
                    >
                      {n.archived ? 'Restore' : 'Archive'}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. Bulk Question Tagging & Legacy Migration */}
      {subTab === 'bulk_tagging' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['unmapped', 'Unmapped / Legacy'],
                  ['ambiguous', 'Ambiguous Only'],
                  ['ai_review', 'AI Awaiting Review'],
                  ['all', 'All Questions'],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setBulkFilter(k)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    bulkFilter === k
                      ? 'bg-slate-900 dark:bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            {lastBatchBackup && (
              <button
                type="button"
                onClick={() => {
                  const reverted = lastBatchBackup;
                  setLocalTagOverrides(reverted);
                  setLastBatchBackup(null);
                  void repositorySyncService
                    .saveLocalFirstThenSync(
                      'private-data/v1/questions/canonical-tags.json',
                      {
                        schemaVersion: 1,
                        updatedAtMs: Date.now(),
                        updatedBy: adminId || 'admin',
                        overrides: reverted,
                      },
                      { commitMessage: 'chore(questions): revert last bulk tag batch' }
                    )
                    .then(() => {
                      notifyQuestionTagOverridesChanged();
                      onQuestionsUpdated?.();
                    });
                  setStatusBanner({ type: 'ok', text: 'Reverted last bulk tagging batch.' });
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Undo Last Batch</span>
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] p-3.5">
            <select
              value={bulkTargetTopicId}
              onChange={(e) => setBulkTargetTopicId(e.target.value)}
              className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111A2E] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            >
              {flatTopics.map((t) => (
                <option key={t.microTopicId} value={t.microTopicId}>
                  Assign to: {t.subjectTitleEn} / {t.subSectionTitleEn} / {t.titleEn}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void handleApplyBulkTags()}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs font-semibold text-white cursor-pointer shrink-0"
            >
              <Tags className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                Save Batch ({Object.values(selectedQuestionIds).filter(Boolean).length} selected)
              </span>
            </button>
          </div>

          <div className="max-h-[420px] overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
            {filteredMigrationRows.slice(0, 60).map((row) => {
              const q = effectiveQuestions.find((x) => x.id === row.questionId);
              return (
                <label
                  key={row.questionId}
                  className="flex items-start gap-3 px-4 py-3 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(selectedQuestionIds[row.questionId])}
                    onChange={(e) =>
                      setSelectedQuestionIds((prev) => ({
                        ...prev,
                        [row.questionId]: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-4 w-4 accent-blue-700"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {q?.questionEn || row.questionId}
                    </div>
                    <div className="mt-0.5 text-slate-500 dark:text-slate-400">
                      Legacy: {row.legacySubject} / {row.legacyTopic || '(empty)'} · Status:{' '}
                      <strong className="text-slate-800 dark:text-slate-200">{row.status}</strong> — {row.reason}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. Student View Preview */}
      {subTab === 'preview' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
            <BookOpen className="h-4 w-4 text-blue-700" aria-hidden="true" />
            <span>Student Active Catalog Preview ({flatTopics.length} active micro-topics)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {catalog.subjects
              .filter((s) => !s.archived)
              .map((subj) => (
                <div
                  key={subj.subjectId}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 text-xs space-y-1"
                >
                  <div className="font-bold text-slate-900 dark:text-slate-100">
                    {subj.titleEn} · {subj.titleHi}
                  </div>
                  <div className="text-slate-500 dark:text-slate-400 tabular-nums">
                    {subj.subSections.filter((ss) => !ss.archived).length} subsections ·{' '}
                    {subj.subSections.reduce(
                      (sum, ss) => sum + ss.microTopics.filter((t) => !t.archived).length,
                      0
                    )}{' '}
                    topics
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};
