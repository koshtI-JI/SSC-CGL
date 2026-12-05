# Admin Guide — Path to CGL (v2.5.0)

## Accessing the Admin Control Center
Navigate directly to `/om`. Admin controls are never exposed on the student `/` route.

## Admin Modules
1. **Analytics**: Operations health overview, sync queue diagnostics, cohort attempt telemetry, and Student Preview toggle.
2. **Proctoring**: Real-time camera/presence monitor for active exams.
3. **VIP (x/5)**: Manage private student slots, stable UIDs, and login access without exposing plaintext passwords.
4. **XP & Formula**: Configure positive/negative marking, XP bonuses, and Tier-I/II cutoff benchmarks.
5. **Q-Bank**: Add, edit, bulk-import (JSON/CSV), translate (EN/HI), or filter exam questions.
6. **Syllabus & Notes (New in v2.5.0)**:
   - **Validation Dashboard**: Track active topics, topics without notes/questions, unmapped legacy questions, duplicate stems, and AI questions awaiting review.
   - **Syllabus Taxonomy**: Add new sub-sections or micro-topics (bilingual EN/HI + aliases) and safely soft-archive obsolete topics without breaking student history.
   - **Notes Uploader**: Upload `.md`, `.txt`, safe HTTPS PDF links, or base64 PDF chapter notes mapped strictly to a canonical `microTopicId`.
   - **Bulk Question Tagging**: Review the Legacy Migration Analyzer's exact suggestions and manually resolve ambiguous legacy tags (such as broad `History` or `Polity` labels). Never auto-maps ambiguous questions silently.
   - **Student View Preview**: Inspect topic coverage from a student's perspective.
7. **PDF Ingest & Extractor**: Extract structured bilingual questions from PDF question papers.
8. **Tests**: Build, publish, unpublish, or export custom blueprint mock tests.
9. **Reports & Tickets**: Resolve student-reported question issues and support tickets.
10. **Settings & App Control**: Feature flags, maintenance banner, and remote app status checks (`ACTIVE`, `MAINTENANCE`, `DISABLED`).
11. **Dev Studio**: Controlled code inspection and proposal review (tokens kept strictly in memory only).
