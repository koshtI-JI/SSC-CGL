# AI Integration Architecture — Path to CGL v2.5.0

AI features in Path to CGL are strictly **assistive, bounded, and deterministic-fallback safe**. AI can generate revision notes, topic-scoped draft questions, and post-mortem study explanations, **but can never alter scores, ranks, cutoffs, or authorization rules**.

---

## 1. AI Capability Boundaries

```mermaid
flowchart LR
  subgraph Deterministic["Authoritative Deterministic Core"]
    Score["calculateTestOutcome()"]
    Cutoff["evaluateCutoffBenchmark()"]
    Filter["selectExactMicroTopicQuestions()"]
  end

  subgraph AssistiveAI["Bounded AI Helpers (src/lib/aiClient.ts)"]
    Rev["aiGenerateTopicQuickRevision()"]
    QGen["aiGenerateExactMicroTopicQuestions()"]
    PM["Post-Mortem Narrative Commentary"]
  end

  subgraph Fallback["Offline / No-Key Deterministic Fallback"]
    DetRev["buildDeterministicTopicRevision()"]
    DetPM["Deterministic Mistake Summary"]
  end

  Score --> PM
  Rev -->|Provider Unavailable / Rate Limited| DetRev
  PM -->|Provider Unavailable| DetPM
  QGen -->|Tagged verificationStatus: ai_generated_draft| Filter
```

---

## 2. Implemented AI Workflows (`src/lib/aiClient.ts`)

1. **Quick Topic Revision (`aiGenerateTopicQuickRevision`)**:
   - Accepts exact `(subjectId, subSectionId, microTopicId)` and language (`en` | `hi`).
   - Returns structured sections: key facts, exam traps, memory hooks, and PYQ pointers.
   - Automatically falls back to `buildDeterministicTopicRevision` when offline or when no AI API key is configured, ensuring zero broken UI states.
2. **Exact Micro-Topic Draft Question Generation (`aiGenerateExactMicroTopicQuestions`)**:
   - Prompts strictly for the chosen micro-topic and stamps every generated question with canonical 3-IDs and `verificationStatus: 'ai_generated_draft'`.
   - Validated against required option counts and valid `correctOptionIndex` bounds before entering the pool.
3. **Post-Mortem Explanation Engine**:
   - Receives pre-computed deterministic numbers (`rawScore`, `negativeLoss`, `skippingGain`, `correctionSwing`, `attemptedAccuracy`, `overallCorrectness`).
   - Legacy misleading cached narratives are invalidated by schema version checks (`postMortemVersion`) so stale or mathematically conflicting AI text is never rendered.

---

## 3. Security & Key Handling

- No API keys are requested from students in the UI and no secret keys are committed to `public/` or repository snapshots.
- Any server-side AI keys remain strictly in server environment variables (documented without secrets in `.env.example`).
