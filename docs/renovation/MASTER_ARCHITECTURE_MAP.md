# Master Architecture Map — Path to CGL (`v2.6.0`)

## 1. High-Level System Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         Browser SPA (React 19 + Vite 8)                 │
│  ┌─────────────────────┐  ┌─────────────────────┐  ┌─────────────────┐  │
│  │ Student Portal (/)  │  │ Super Admin (/om)   │  │ Guest Group     │  │
│  │ • Dashboard + Coach │  │ • Grouped Sidebar   │  │ Exam Shell      │  │
│  │ • Syllabus Tracker  │  │ • VIP 5-Seat Mgmt   │  │ (?join=CODE)    │  │
│  │ • SSC CGL 2026 Exam │  │ • Q-Bank + Review   │  │ • sessionStorage│  │
│  │ • TCS iON Simulator │  │ • Group History     │  │ • Room-Scoped   │  │
│  │ • DEST (/dest)      │  │ • Live Proctoring   │  │   Token Only    │  │
│  │ • Unified Search    │  │ • App Control & Dev │  │                 │  │
│  └──────────┬──────────┘  └──────────┬──────────┘  └────────┬────────┘  │
│             └────────────────────────┼──────────────────────┘           │
│                                      ▼                                  │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │ Domain Engines (Pure TypeScript, Unit Tested via node:test)       │  │
│  │ • questionSchema.ts (Strict Answer & Verification Gate)           │  │
│  │ • tier1Engine.ts & tier2Engine.ts (SSC CGL 2026 Specs)            │  │
│  │ • syllabusTaxonomy.ts & microTopicFilter.ts (3-ID Isolation)      │  │
│  │ • groupTestEngine.ts (Ready Gate, Tie-Aware Ranking)              │  │
│  │ • sessionAndOverrides.ts (Unified Bilingual Search)               │  │
│  │ • dataReplacementPolicy.ts (Hard Cleanup & Replacement)           │  │
│  └──────────────┬──────────────────────────────────┬─────────────────┘  │
└─────────────────┼──────────────────────────────────┼────────────────────┘
                  │                                  │
    HTTP/WS (Bearer HMAC Token)          Firebase Web SDK (Firestore)
                  ▼                                  ▼
┌────────────────────────────────────┐   ┌────────────────────────────────┐
│ Express 5 + WS Gateway (server.ts) │   │ Cloud Firestore                │
│ • /api/auth/session (Timing-Safe + │   │ ai-studio-b4ce5a3e-d757-...    │
│   Lockout + Prod Fail-Closed)      │   │ • Historical VIP student data  │
│ • /api/ai/chat (Server-Only Key)   │   │ • Mock tests, attempts, XP     │
│ • /api/repo/doc (Path RBAC + SHA)  │   │ • Live presence & proctoring   │
│ • /api/groups/* + /ws/groups       │   │ • Revision vaults & reports    │
│ • /api/admin/groups (Audit History)│   └────────────────────────────────┘
│ • GithubGatewayStore / Local FS    │
└────────────────────────────────────┘
```

## 2. Trust & Route Boundaries
- **Public Boundary**: `/` renders ONLY Student Login ID + Password and One-Time Guest Group Join. No Google/Firebase email auth UI and no public signup.
- **Student Boundary**: Authenticated via salted PBKDF2-SHA256 verification + HMAC gateway token; isolated to own UID documents and shared published mocks/syllabus.
- **Guest Boundary**: Room-scoped token issued exclusively via `POST /api/groups/guest-join`; stored in `sessionStorage`; rejected (`403`) on private repository docs, AI endpoints, admin endpoints, and unrelated group rooms.
- **Admin Boundary (`/om`)**: Role-gated across UI and Express API (`actor.role === 'admin'`); fail-closed in production when `ADMIN_GATEWAY_SECRET` is absent.

## 3. Shared Common Services
- **Unified Global Search** (`searchGlobalStudyItems` + `GlobalSearchModal.tsx`): Single entry point for bilingual EN/HI/alias/fuzzy search across Syllabus, Mocks, Questions, Explanations, Notes/PDFs, Formulas, Revision Vault, and Group History.
- **Canonical Question Validation** (`questionSchema.ts`): Single normalization & verification gate preventing invalid answer keys, duplicate options, fabricated PYQ shifts, and unverified AI contamination.
- **Design System Primitives** (`src/components/ui/DesignPrimitives.tsx` + `src/index.css`): Shared surface, typography, metric tile, badge, empty-state, and confirmation primitives across Student & Admin portals.
