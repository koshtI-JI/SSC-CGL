# Admin Portal Feature Parity Report — Path to CGL (v2.6.0)

## 1. Navigation Architecture Upgrade
- Replaced flat wrapping top-bar tabs on desktop with a **240px Sticky Grouped Sidebar** inside `AdminControlCenter.tsx` (7 logical groups, 15 dedicated modules), while retaining a compact responsive mobile navigation strip via `TopNav`.
- Top header remains clean and uncluttered with contextual Back navigation, Notifications, AI Engine settings, Theme toggle, and Sign Out.

## 2. Complete Module Parity & Restorations
| Sidebar Group | Module | Status | Key Capabilities |
| :--- | :--- | :--- | :--- |
| **Overview** | Analytics & Health | Preserved | Cohort KPIs, sync queue health, failed-op diagnostics, `AdminCohortProgressSection`, `LeaderboardPanel`, Git Reports sync. |
| **Students** | VIP Accounts (`VIP/5`) | Preserved | 5-seat VIP roster, credential rotation with hard replacement/deletion of old credentials, stable immutable UIDs. |
| **Academic Management** | **Question Bank & Review** | **Restored & Upgraded** | Live question browser, verification status filters (`Needs Review`, `Verified`, `Rejected`), one-click **Approve (`admin_verified`)** / **Reject** / **Hard Delete**, validated Bulk JSON import, and `WipeQuestionsModal`. |
| **Academic Management** | Syllabus & Notes | Preserved | Canonical syllabus tree editor, study notes & PDF attachment management (`AdminSyllabusManagerPanel`). |
| **Academic Management** | **PDF Ingestion** | **Restored** | Lazy-loaded `AdminPdfIngestor` studio for structured PDF/JSON ingestion into the Question Bank. |
| **Academic Management** | **PDF Extractor** | **Restored** | Lazy-loaded `PdfQuestionExtractor` for page-wise AI question extraction with review before saving. |
| **Examinations** | Mock Tests & Blueprints | Preserved | Daily automation suite trigger, manual Test Composer, Blueprint JSON Custom Mock Builder, Publish/Unpublish & Delete. |
| **Examinations** | **Group Exam History** | **New** | `AdminGroupExamHistoryPanel` backed by authenticated `GET /api/admin/groups` displaying active/completed rooms, participants, guest badges, scores, and timestamps. |
| **Quality & Support** | Wrong-Q Reports | Preserved | Pending/Completed partition, canonical question bank override + obsolete override hard cleanup. |
| **Quality & Support** | Support Tickets | Preserved | Open/Resolved student tickets with admin replies and student notification triggers. |
| **Monitoring** | Live Proctoring | Preserved | Real-time online presence, active exam indicators, camera snapshots, and tab-switch telemetry (`AdminLiveProctorPanel`). |
| **Platform Management** | XP & Tasks | Preserved | Dynamic marking/XP formula editor, manual XP ledger adjustments, and VIP cohort mission tasks. |
| **Platform Management** | Settings & Cutoffs | Preserved | `DynamicSettingsManagerPanel` feature flags, maintenance banner, and cutoff benchmarks. |
| **Platform Management** | **App Control** | **Restored** | Lazy-loaded `AdminAppControlPanel` for remote app status (`active`/`maintenance`/`blocked`), minimum version gating, and legacy service-worker cleanup. |
| **Platform Management** | **Dev Studio** | **Restored** | Lazy-loaded `AdminDevStudioAssistant` & `LiveCodeEditorPanel` with sub-view switcher and shared editor context. |

## 3. Security & Access Hardening
- Admin login UI contains strictly **Admin ID + Master Password** (no Firebase Google or email/password buttons).
- Server gateway `/api/auth/session` enforces constant-time secret comparison, exponential lockout after 5 consecutive failures, and fail-closed production guard when `ADMIN_GATEWAY_SECRET` is unset.
- `/api/admin/groups` strictly enforces `role === 'admin'`; student and guest tokens receive `403 Forbidden`.
