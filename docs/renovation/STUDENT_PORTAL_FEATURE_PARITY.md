# Student Portal Feature Parity Report — Path to CGL (v2.6.0)

Every existing student feature, identity cue, motivation mechanic, and historical record has been audited and verified preserved with upgrades.

## 1. Authentication & Access Purity
- **Student Login ID + Password**: Preserved (`AuthGateway.tsx`), no public signup, no Google Sign-In UI, no Firebase Email/Password UI.
- **One-Time Temporary Guest Access**: Preserved in `AuthGateway.tsx` & `GuestGroupExamShell.tsx`; strictly `sessionStorage`-scoped to a single room code; zero persistent account creation; zero access to VIP cohort dashboard, leaderboard, vault, or profile.
- **Offline Auto-Logout Rule**: Preserved (`shouldTriggerOfflineAutoLogout` triggers strictly after 60s continuous offline, never on tab switch, and deferred during active exams).

## 2. Motivation, Gamification & Cohort Identity (100% Preserved)
- **Rank Badge & Rank Tier Progression**: Bronze/Silver/Gold/Platinum/Inspector badges and animated `RankLevelUpOverlay` popup preserved verbatim.
- **XP, Reward Multiplier & Streak**: Live XP counter with animation, `>80%` solved XP discipline, 7-day active days & reward rate multiplier, `ScratchRewardModal` for cohort mission tasks, and 2-hour `PopupRewardQuizModal` preserved.
- **Dream Post & Physical Checklist**: Target post selector (`DREAM_POST_CATALOG`), Tier-I cutoff readout, and Inspector physical readiness checklist preserved.
- **Daily Study Coach (`AspirantCoachCard`)**: Daily question goal (`25/50/100`), weak-subject quick booster, and formula sheet link preserved.

## 3. Upgraded Academic & Exam Modules
| Feature | Status | Renovation Upgrade |
| :--- | :--- | :--- |
| **SSC CGL Exam Engine** | Upgraded | Exact **SSC CGL 2026** Tier-I (`100 Qs · 60m · +2/-0.50`) and Tier-II Paper-I presets (`Section-I 60 Qs/60m/180m`, `Section-II 70 Qs/60m/210m`, `Combined 100 Qs Sim`), plus explicit DEST/Computer Knowledge qualifying link and Optional Paper-II/III isolation notice. |
| **Syllabus Tracker** | Upgraded | Official SSC CGL 2026 Tier-I & Tier-II canonical hierarchy including Tier-II Computer Knowledge, Statistics (Optional Paper-II), and Finance & Economics (Optional Paper-III), with honest mastery threshold (`minAttempts = 2` at `>=80%`). |
| **Unified Global Search** | Upgraded | Bilingual EN/HI + alias + fuzzy relevance-ranked search across Mocks, Syllabus, Questions, Notes, Formula Sheet, Revision Vault, and Group Rooms, with Category/Tier/Subject filters. |
| **TCS iON CBT Engine** | Hardened | Mid-test auto-resume, Rough Pad, Calculator, Wrong-Question reporting, Bilingual EN/HI toggle, and **guaranteed camera stream teardown** (`proctor.disableCamera()`) on exam exit. |
| **Group Mock Tests** | Hardened | Synchronized lobby with mandatory 100% Ready check, host start gate, simultaneous countdown/start, reliable submission without permission errors, and guest session lock. |
| **Revision Vault, Pending, Completed, Progress, Leaderboard, Profile** | Preserved | All tabs, offline IndexedDB mock pack caching, printable A4 report, custom mock builder, and historical records (`damini_01`, `demo_123`) intact. |
