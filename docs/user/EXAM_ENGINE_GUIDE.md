# Exam Engine Guide — Path to CGL v2.5.0

The Path to CGL exam simulator reproduces the **TCS iON** computer-based examination workflow used by SSC CGL Tier-I and Tier-II, while preserving strict deterministic scoring and micro-topic isolation.

---

## 1. Supported Test Modes

| Mode | Marking Scheme | Timer Policy | Cutoff Benchmark Type |
| --- | --- | --- | --- |
| **Full Mock (Tier-I)** | `+2` correct / `-0.5` wrong / `0` skipped | 60 minutes (100 questions) | Official Tier-I benchmark eligibility |
| **Full Mock (Tier-II)** | `+3` correct / `-1` wrong / `0` skipped | Section-aligned Tier-II clock | Official Tier-II benchmark eligibility |
| **Sectional / Subject Mock** | `+2` / `-0.5` (or custom preset) | Proportional section timer | Practice benchmark only (never confused with official full-mock cutoff) |
| **Exact Micro-Topic Practice** | `+2` / `-0.5` | Topic-proportional clock | Practice mastery check |
| **Synchronized Group Mock** | Configurable room scheme (`+2/-0.5` or `+3/-1`) | Server-authoritative countdown (`startedAtMs + durationSec`) | Room leaderboard + canonical outcome |

---

## 2. Exam Interface Controls

- **Question Palette (Right Rail)**:
  - **Not Visited**: Neutral slate badge.
  - **Not Answered**: Red badge after visiting without saving an option.
  - **Answered**: Green badge when an option is saved via *Save & Next*.
  - **Marked for Review**: Purple badge for revisiting later.
  - **Answered & Marked for Review**: Purple badge with green indicator (evaluated during submission per SSC iON rules).
- **Bilingual Toggle**: Switch between English and Hindi display text instantly without losing your selected option or elapsed question time.
- **Per-Question Time Tracking**: Every question tracks active viewing duration in seconds so the Post-Mortem can identify time traps.
- **Camera Policy (`optional` | `required`)**:
  - Defaults to `optional` so learners on laptops without webcams or mobile devices can start immediately.
  - When enabled in strict mock sessions, proctoring frames remain strictly local to the browser session and are never uploaded to public storage.

---

## 3. Deterministic Scoring & Post-Mortem Rules

All scores are computed deterministically by `calculateTestOutcome` in `src/utils/examEngine.ts`. AI narratives can explain mistakes, **but can never alter numeric scores, ranks, or cutoffs**.

### Formula Guarantees
- **Raw Score** = `(correctCount * positiveMarks) - (wrongCount * negativeMarks)`
  - Example: `6` correct, `8` wrong, `1` skipped at `+2 / -0.5` = `12 - 4 = 8 / 30`.
- **Negative-Marking Loss** = `wrongCount * negativeMarks` (`4.0` in the example).
- **Skipping Scenario Gain**: What your score would have been had you skipped every wrong attempt instead of guessing (`12 / 30`, a `+4.0` gain).
- **Correction Score Swing**: What your score would have been had every wrong attempt been answered correctly (`(6 + 8) * 2 = 28 / 30`, a `+20.0` swing).
- **Distinct Accuracy Metrics**:
  - **Attempted Accuracy** = `correct / (correct + wrong)`
  - **Overall Correctness** = `correct / totalQuestions`
  - **Solved Rate** = `(correct + wrong) / totalQuestions`

---

## 4. Safe Submission & Recovery

- Active answers and timer checkpoints persist to the local browser session during an exam so accidental tab reloads do not wipe in-progress choices.
- In Group Mock Tests, if the authoritative server timer reaches `00:00`, the exam auto-submits your latest saved answers to the server gateway so your final leaderboard rank is locked fairly.
- Submitting an **Exact Micro-Topic Practice** test automatically updates that topic's `practiceAttemptsCount`, `lastScorePct`, and `bestScorePct` inside the Syllabus & Topic Tracker.
