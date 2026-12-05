import assert from 'node:assert/strict';
import test from 'node:test';
import {
  aiExplainQuestion,
  aiFormulaLookup,
  aiGenerateDailyPack,
  aiGenerateExactMicroTopicQuestions,
  aiGenerateQuestions,
  aiIngestPdfChunk,
  aiPostMortemAnalysis,
  clearAiCacheForTests,
  getMissingGroqKeyMessage,
  GROQ_MODELS,
  resolveViteGroqApiKey,
} from './aiClient';

test('GROQ_MODELS prioritizes openai/gpt-oss-120b with fallbacks', () => {
  assert.equal(GROQ_MODELS[0], 'openai/gpt-oss-120b');
  assert.ok(GROQ_MODELS.length >= 4);
});

test('resolveViteGroqApiKey returns null for missing, empty, or placeholder values', () => {
  assert.equal(resolveViteGroqApiKey({}), null);
  assert.equal(resolveViteGroqApiKey({ VITE_GROQ_API_KEY: '' }), null);
  assert.equal(resolveViteGroqApiKey({ VITE_GROQ_API_KEY: '   ' }), null);
  assert.equal(resolveViteGroqApiKey({ VITE_GROQ_API_KEY: 'MY_GROQ_API_KEY' }), null);
  assert.equal(resolveViteGroqApiKey({ VITE_GROQ_API_KEY: '  gsk_realKey123  ' }), 'gsk_realKey123');
  assert.ok(getMissingGroqKeyMessage().includes('VITE_GROQ_API_KEY'));
});

test('aiExplainQuestion and aiFormulaLookup never throw deadlocks when Groq key is missing (offline fallback)', async () => {
  clearAiCacheForTests();
  const explainRes = await aiExplainQuestion({
    questionEn: '2 + 2 = ?',
    optionsEn: ['3', '4', '5', '6'],
    correctIndex: 1,
    selectedIndex: 0,
    subject: 'quant',
    topic: 'Arithmetic',
  });
  assert.ok(explainRes.explanation.includes('Option B) 4'));
  assert.ok(explainRes.explanation.includes('Hindi'));

  const formulaRes = await aiFormulaLookup({
    query: 'Percentage',
    subject: 'quant',
    lang: 'hi',
  });
  assert.ok(formulaRes.cards.length >= 1);
  assert.equal(formulaRes.cards[0].subject, 'quant');
});

test('aiPostMortemAnalysis computes negative-mark leakage and distinguishes skip savings vs conversion swing offline', async () => {
  clearAiCacheForTests();
  const report = await aiPostMortemAnalysis({
    testTitle: 'Tier-II Paper-I Mock',
    targetPost: 'ASO in MEA',
    score: 210,
    maxScore: 300,
    accuracy: 83.3,
    correctCount: 75,
    wrongCount: 15,
    skippedCount: 10,
    negativeMarks: 1,
    positiveMarks: 3,
    weakTopics: ['Trigonometry', 'Cloze Test'],
    slowestSection: 'Quantitative Aptitude',
  });
  assert.equal(report.marksLostToNegative, 15);
  assert.equal(report.scenarioWrongCount, 7);
  assert.equal(report.marksSavedBySkippingScenario, 7);
  assert.equal(report.potentialScoreSwingIfCorrected, 28);
  assert.equal(report.potentialBoostMarks, 28);
  assert.equal(report.attemptedAccuracyPct, 83.3);
  assert.equal(report.overallCorrectnessPct, 75);
  assert.equal(report.solvedRatePct, 90);
  assert.equal(report.actionChecklist.length, 3);
  assert.ok(report.headline.includes('15'));
  assert.equal(/by skipping/i.test(report.actionChecklist[0]) && /28/.test(report.actionChecklist[0]) && !/saved \+7/i.test(report.actionChecklist[0]), false);
});

test('Milestone 1: 6 correct / 8 wrong / 1 skipped (+2/-0.5) matches exact arithmetic, rates, and scenario separation', async () => {
  const { calculateTestOutcome } = await import('../utils/examEngine');
  const { buildDeterministicPostMortem } = await import('./aiClient');

  const questions = Array.from({ length: 15 }, (_, idx) => ({
    id: `q_${idx + 1}`,
    subject: 'quant' as const,
    topic: 'Arithmetic',
    difficulty: 'medium' as const,
    source: 'PYQ',
    questionEn: `Q${idx + 1}`,
    optionsEn: ['A', 'B', 'C', 'D'] as [string, string, string, string],
    correctIndex: 0 as const,
    explanationEn: 'A',
    createdBy: 'test_admin',
  }));
  const responses: Record<string, { questionId: string; visited: boolean; selectedIndex: number; timeSpentSec: number; markedForReview: boolean }> = {};
  for (let i = 0; i < 6; i += 1) {
    responses[`q_${i + 1}`] = { questionId: `q_${i + 1}`, visited: true, selectedIndex: 0, timeSpentSec: 20, markedForReview: false };
  }
  for (let i = 6; i < 14; i += 1) {
    responses[`q_${i + 1}`] = { questionId: `q_${i + 1}`, visited: true, selectedIndex: 1, timeSpentSec: 20, markedForReview: false };
  }
  responses['q_15'] = { questionId: 'q_15', visited: true, selectedIndex: -1, timeSpentSec: 5, markedForReview: false };

  const outcome = calculateTestOutcome(
    questions,
    responses,
    { positiveMarks: 2, negativeMarks: 0.5 },
    {
      pointsPerCorrect: 2,
      negativeMarks: 0.5,
      xpAttemptBase: 20,
      xpPerCorrect: 2,
      xpAccuracyBonus: 15,
      xpAccuracyThreshold: 80,
    }
  );

  assert.equal(outcome.correctMarks, 12);
  assert.equal(outcome.negativeDeduction, 4);
  assert.equal(outcome.marksLostToNegative, 4);
  assert.equal(outcome.score, 8);
  assert.equal(outcome.maxScore, 30);
  assert.equal(outcome.accuracy, 42.9);
  assert.equal(outcome.overallCorrectnessPct, 40);
  assert.equal(outcome.solvedRatePct, 93.3);

  const report = buildDeterministicPostMortem({
    testTitle: 'Tier-I Mini Quant',
    targetPost: 'ASO in MEA',
    score: outcome.score,
    maxScore: outcome.maxScore,
    accuracy: outcome.accuracy,
    correctCount: outcome.correctCount,
    wrongCount: outcome.wrongCount,
    skippedCount: outcome.skippedCount,
    positiveMarks: 2,
    negativeMarks: 0.5,
    weakTopics: ['Arithmetic'],
  });

  assert.equal(report.marksLostToNegative, 4);
  assert.equal(report.scenarioWrongCount, 4);
  assert.equal(report.marksSavedBySkippingScenario, 2);
  assert.equal(report.potentialScoreSwingIfCorrected, 10);
  assert.equal(report.attemptedAccuracyPct, 42.9);
  assert.equal(report.overallCorrectnessPct, 40);
  assert.equal(report.solvedRatePct, 93.3);

  const combinedText = [report.headline, ...report.actionChecklist, report.hindiTakeaway].join(' ');
  assert.equal(/swing by skipping|\+10\s*.*by skipping/i.test(combinedText), false);
  assert.ok(report.actionChecklist[0].includes('saved +2 marks'));
  assert.ok(report.actionChecklist[0].includes('adds +10 marks'));
});

test('Milestone 1: edge cases (all correct, all wrong, all skipped, no negative marks, zero questions, invalid inputs)', async () => {
  const { computePostMortemMetrics, buildDeterministicPostMortem } = await import('./aiClient');
  const { calculateTestOutcome } = await import('../utils/examEngine');

  // All correct
  const allCorrect = computePostMortemMetrics({
    correctCount: 25,
    wrongCount: 0,
    skippedCount: 0,
    positiveMarks: 2,
    negativeMarks: 0.5,
  });
  assert.equal(allCorrect.netScore, 50);
  assert.equal(allCorrect.marksLostToNegative, 0);
  assert.equal(allCorrect.scenarioWrongCount, 0);
  assert.equal(allCorrect.marksSavedBySkippingScenario, 0);
  assert.equal(allCorrect.potentialScoreSwingIfCorrected, 0);
  assert.equal(allCorrect.attemptedAccuracyPct, 100);
  assert.equal(allCorrect.overallCorrectnessPct, 100);
  assert.equal(allCorrect.solvedRatePct, 100);

  // All wrong (negative raw score)
  const allWrong = computePostMortemMetrics({
    correctCount: 0,
    wrongCount: 10,
    skippedCount: 0,
    positiveMarks: 2,
    negativeMarks: 0.5,
  });
  assert.equal(allWrong.netScore, -5);
  assert.equal(allWrong.marksLostToNegative, 5);
  assert.equal(allWrong.scenarioWrongCount, 5);
  assert.equal(allWrong.marksSavedBySkippingScenario, 2.5);
  assert.equal(allWrong.potentialScoreSwingIfCorrected, 12.5);
  assert.equal(allWrong.attemptedAccuracyPct, 0);
  assert.equal(allWrong.solvedRatePct, 100);

  // All skipped
  const allSkipped = computePostMortemMetrics({
    correctCount: 0,
    wrongCount: 0,
    skippedCount: 20,
    positiveMarks: 3,
    negativeMarks: 1,
  });
  assert.equal(allSkipped.netScore, 0);
  assert.equal(allSkipped.marksLostToNegative, 0);
  assert.equal(allSkipped.attemptedAccuracyPct, 0);
  assert.equal(allSkipped.overallCorrectnessPct, 0);
  assert.equal(allSkipped.solvedRatePct, 0);

  // No negative marks
  const noNeg = buildDeterministicPostMortem({
    testTitle: 'Practice',
    targetPost: 'Income Tax Inspector',
    score: 10,
    maxScore: 20,
    accuracy: 50,
    correctCount: 5,
    wrongCount: 5,
    skippedCount: 0,
    positiveMarks: 2,
    negativeMarks: 0,
    weakTopics: [],
  });
  assert.equal(noNeg.marksLostToNegative, 0);
  assert.equal(noNeg.scenarioWrongCount, 2);
  assert.equal(noNeg.marksSavedBySkippingScenario, 0);
  assert.equal(noNeg.potentialScoreSwingIfCorrected, 4);

  // Zero questions & invalid inputs
  const zeroReport = buildDeterministicPostMortem({
    testTitle: 'Empty',
    targetPost: 'Auditor',
    score: Number.NaN,
    maxScore: 0,
    accuracy: Number.NaN,
    correctCount: -3,
    wrongCount: Number.NaN,
    skippedCount: -1,
    positiveMarks: -2,
    negativeMarks: Number.NaN,
    weakTopics: [],
  });
  assert.equal(zeroReport.marksLostToNegative, 0);
  assert.equal(zeroReport.potentialScoreSwingIfCorrected, 0);
  assert.equal(zeroReport.attemptedAccuracyPct, 0);

  const emptyOutcome = calculateTestOutcome(
    [],
    {},
    { positiveMarks: Number.NaN, negativeMarks: -1 },
    {
      pointsPerCorrect: 2,
      negativeMarks: 0.5,
      xpAttemptBase: 20,
      xpPerCorrect: 2,
      xpAccuracyBonus: 15,
      xpAccuracyThreshold: 80,
    }
  );
  assert.equal(emptyOutcome.score, 0);
  assert.equal(emptyOutcome.maxScore, 0);
  assert.equal(emptyOutcome.overallCorrectnessPct, 0);
  assert.equal(emptyOutcome.solvedRatePct, 0);
});

test('Milestone 1: AI Post-Mortem cannot alter numeric marks or inject misleading "+10 by skipping" copy', async () => {
  clearAiCacheForTests();
  const originalFetch = globalThis.fetch;
  const originalEnv = (import.meta as unknown as { env?: Record<string, string> }).env;
  if (originalEnv) {
    originalEnv.VITE_GROQ_API_KEY = 'gsk_test_dummy_key';
  }

  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify({
        choices: [
          {
            message: {
              content: JSON.stringify({
                headline: 'Potential +10 swing by skipping your guesses!',
                marksLostToNegative: 999,
                potentialScoreSwingIfCorrected: 999,
                actionChecklist: [
                  'Potential +10 swing by skipping pure guesses.',
                  'Attempt easy GA and Reasoning first under 35s.',
                ],
                hindiTakeaway: 'सटीकता पर ध्यान दें।',
              }),
            },
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )) as typeof fetch;

  try {
    const report = await aiPostMortemAnalysis({
      testTitle: 'Tier-I Mixed 15Q',
      targetPost: 'ASO in MEA',
      score: 8,
      maxScore: 30,
      accuracy: 42.9,
      correctCount: 6,
      wrongCount: 8,
      skippedCount: 1,
      positiveMarks: 2,
      negativeMarks: 0.5,
      weakTopics: ['Trigonometry'],
    });
    assert.equal(report.marksLostToNegative, 4);
    assert.equal(report.marksSavedBySkippingScenario, 2);
    assert.equal(report.potentialScoreSwingIfCorrected, 10);
    assert.equal(/swing by skipping/i.test(report.headline), false);
    assert.equal(report.actionChecklist.some((item) => /swing by skipping/i.test(item)), false);
  } finally {
    globalThis.fetch = originalFetch;
    clearAiCacheForTests();
  }
});

test('aiGenerateQuestions NEVER invokes Groq fetch for General Awareness (routes to verified static GK bank)', async () => {
  const originalFetch = globalThis.fetch;
  let fetchCalled = false;
  globalThis.fetch = (async () => {
    fetchCalled = true;
    throw new Error('Groq API must NEVER be called for General Awareness');
  }) as typeof fetch;

  try {
    const res = await aiGenerateQuestions({
      subject: 'ga',
      topic: 'History',
      difficulty: 'medium',
      count: 4,
    });
    assert.equal(fetchCalled, false);
    assert.equal(res.questions.length, 4);
    for (const q of res.questions) {
      assert.equal(q.subject, 'ga');
      assert.equal(q.optionsEn.length, 4);
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('aiGenerateDailyPack requests only quant, reasoning, and english from Groq and merges static GA questions', async () => {
  const originalFetch = globalThis.fetch;
  const originalEnv = (import.meta as unknown as { env?: Record<string, string> }).env;
  if (originalEnv) {
    originalEnv.VITE_GROQ_API_KEY = 'gsk_test_dummy_key';
  }
  let capturedPrompt = '';

  globalThis.fetch = (async (_url, init) => {
    const parsedBody = JSON.parse(String(init?.body || '{}')) as {
      messages?: Array<{ content?: string }>;
    };
    capturedPrompt = parsedBody.messages?.[0]?.content || '';

    const mockAiPayload = {
      questions: [
        {
          subject: 'quant',
          topic: 'Percentage',
          difficulty: 'medium',
          questionEn: 'What is 25% of 200?',
          optionsEn: ['25', '50', '75', '100'],
          correctIndex: 1,
        },
        {
          subject: 'reasoning',
          topic: 'Coding-Decoding',
          difficulty: 'easy',
          questionEn: 'If CAT = 24, what is DOG?',
          optionsEn: ['26', '27', '28', '29'],
          correctIndex: 0,
        },
        {
          subject: 'english',
          topic: 'Synonyms',
          difficulty: 'easy',
          questionEn: 'Synonym of ABUNDANT is:',
          optionsEn: ['Scarce', 'Plentiful', 'Brief', 'Tiny'],
          correctIndex: 1,
        },
        {
          // Deliberate rogue AI GA item to prove the filter rejects it
          subject: 'ga',
          topic: 'Hallucinated GK',
          difficulty: 'hard',
          questionEn: 'Hallucinated AI GK question',
          optionsEn: ['A', 'B', 'C', 'D'],
          correctIndex: 0,
        },
      ],
    };

    return new Response(
      JSON.stringify({
        choices: [{ message: { content: JSON.stringify(mockAiPayload) } }],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  try {
    const pack = await aiGenerateDailyPack({
      dateKey: '2026-11-15',
      perSubject: 1,
      env: { VITE_GROQ_API_KEY: 'gsk_test_dummy_key' },
    });
    assert.ok(capturedPrompt.includes('Do NOT generate General Awareness'));
    assert.ok(capturedPrompt.includes('OFFICIAL SSC CGL 2026 SYLLABUS'));
    assert.ok(capturedPrompt.includes('Statistics & Probability'));
    assert.equal(
      pack.questions.some((q) => q.questionEn === 'Hallucinated AI GK question'),
      false
    );
    assert.equal(pack.questions.filter((q) => q.subject === 'ga').length, 1);
    assert.equal(pack.questions.filter((q) => q.subject === 'quant').length, 1);
    assert.equal(pack.questions.filter((q) => q.subject === 'reasoning').length, 1);
    assert.equal(pack.questions.filter((q) => q.subject === 'english').length, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('runtime UI Groq API key overrides missing .env seamlessly and clears cleanly', async () => {
  const {
    aiChatMentor,
    aiTranslateBatch,
    clearRuntimeGroqApiKey,
    getAiEngineStatus,
    resolveEffectiveGroqApiKey,
    setRuntimeGroqApiKey,
  } = await import('./aiClient');

  clearAiCacheForTests();
  const originalEnv = (import.meta as unknown as { env?: Record<string, string> }).env;
  if (originalEnv) {
    delete originalEnv.VITE_GROQ_API_KEY;
  }

  assert.equal(resolveEffectiveGroqApiKey().source, 'none');

  // Missing key: aiChatMentor & aiTranslateBatch never throw
  const offlineChat = await aiChatMentor({
    message: 'How do XP rules work?',
    history: [{ role: 'user', text: 'How do XP rules work?' }],
    studentName: 'Damini',
    targetPost: 'ASO in MEA',
  });
  assert.ok(offlineChat.reply.includes('>80%'));

  const offlineTr = await aiTranslateBatch({
    questions: [{ subject: 'quant', questionEn: 'Solve x+2=5', optionsEn: ['1', '2', '3', '4'] }],
  });
  assert.deepEqual(offlineTr.translations, []);

  setRuntimeGroqApiKey('gsk_user_runtime_123456');
  assert.equal(resolveEffectiveGroqApiKey().source, 'ui');
  assert.equal(resolveEffectiveGroqApiKey().key, 'gsk_user_runtime_123456');
  assert.equal(getAiEngineStatus().hasKey, true);
  assert.equal(getAiEngineStatus().keySource, 'ui');

  clearRuntimeGroqApiKey();
  assert.equal(resolveEffectiveGroqApiKey().source, 'none');
});

test('multi-provider runtime AI config routes to custom baseUrl and model cleanly', async () => {
  const {
    clearRuntimeAiConfig,
    getAiEngineStatus,
    resolveEffectiveAiConfig,
    setRuntimeAiConfig,
    testAiConnection,
  } = await import('./aiClient');

  clearAiCacheForTests();
  const originalFetch = globalThis.fetch;
  let capturedUrl = '';
  let capturedModel = '';

  globalThis.fetch = (async (url, init) => {
    capturedUrl = String(url);
    const parsed = JSON.parse(String(init?.body || '{}')) as { model?: string };
    capturedModel = parsed.model || '';
    return new Response(
      JSON.stringify({ choices: [{ message: { content: 'OK' } }] }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  try {
    setRuntimeAiConfig({
      provider: 'openai',
      baseUrl: 'https://api.openai.com/v1/chat/completions',
      model: 'gpt-4o-mini',
      apiKey: 'sk-test-openai-key-1234',
    });

    const eff = resolveEffectiveAiConfig();
    assert.equal(eff.provider, 'openai');
    assert.equal(eff.baseUrl, 'https://api.openai.com/v1/chat/completions');
    assert.equal(eff.model, 'gpt-4o-mini');
    assert.equal(getAiEngineStatus().provider, 'openai');

    const conn = await testAiConnection();
    assert.equal(conn.ok, true);
    assert.equal(capturedUrl, 'https://api.openai.com/v1/chat/completions');
    assert.equal(capturedModel, 'gpt-4o-mini');
  } finally {
    globalThis.fetch = originalFetch;
    clearRuntimeAiConfig();
  }
});

test('aiIngestPdfChunk returns clear row error and skips fetch for scanned image-only chunks', async () => {
  const originalFetch = globalThis.fetch;
  let fetchCalled = false;
  globalThis.fetch = (async () => {
    fetchCalled = true;
    throw new Error('fetch must not be called when chunk has no selectable text');
  }) as typeof fetch;

  try {
    const res = await aiIngestPdfChunk({
      shiftExamName: '14 July 2023 S1',
      subjectMode: 'auto',
      chunk: {
        chunkIndex: 0,
        startPage: 1,
        endPage: 2,
        pageRangeLabel: 'Pages 1-2',
        pages: [
          { pageNumber: 1, text: '   ', imageBase64: 'ZmFrZV9pbWFnZQ==', mimeType: 'image/jpeg' },
          { pageNumber: 2, text: '', imageBase64: 'ZmFrZV9pbWFnZQ==', mimeType: 'image/jpeg' },
        ],
      },
    });
    assert.equal(fetchCalled, false);
    assert.deepEqual(res.items, []);
    assert.equal(res.errors.length, 1);
    assert.match(res.errors[0].message, /Pages 1-2/);
    assert.match(res.errors[0].message, /no selectable text/i);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('decodeHtmlEntitiesClient safely decodes named and numeric entities without executing markup', async () => {
  const { decodeHtmlEntitiesClient } = await import('./aiClient');
  assert.equal(
    decodeHtmlEntitiesClient('Who wrote &quot;Discovery of India&quot; &amp; won &#039;Bharat Ratna&#039;?'),
    'Who wrote "Discovery of India" & won \'Bharat Ratna\'?'
  );
  assert.equal(decodeHtmlEntitiesClient('x &lt; y &amp;&amp; y &gt; 0'), 'x < y && y > 0');
  assert.equal(decodeHtmlEntitiesClient(''), '');
});

test('aiGenerateQuestions and aiGenerateExactMicroTopicQuestions embed official 2026 SSC CGL syllabus context', async () => {
  clearAiCacheForTests();
  const { setRuntimeAiConfig } = await import('./aiClient');
  setRuntimeAiConfig({ provider: 'groq', apiKey: 'gsk_test_dummy_key' });
  const originalFetch = globalThis.fetch;
  const capturedPrompts: string[] = [];

  globalThis.fetch = (async (_url, init) => {
    const body = JSON.parse(String(init?.body || '{}')) as { messages?: Array<{ content?: string }> };
    capturedPrompts.push(body.messages?.[0]?.content || '');
    return new Response(
      JSON.stringify({
        choices: [
          {
            message: {
              content: JSON.stringify({
                questions: [
                  {
                    questionEn: 'Find the mean of 10, 20, 30, 40.',
                    optionsEn: ['20', '25', '30', '35'],
                    correctIndex: 1,
                    explanationEn: 'Sum / 4 = 100 / 4 = 25.',
                  },
                ],
              }),
            },
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  try {
    const genRes = await aiGenerateQuestions({
      subject: 'quant',
      topic: 'Statistics & Probability',
      count: 1,
    });
    assert.equal(genRes.questions.length, 1);

    const microRes = await aiGenerateExactMicroTopicQuestions({
      examSubjectKey: 'quant',
      subjectId: 'quant',
      subSectionId: 'quant__advanced_maths',
      microTopicId: 'quant__advanced_maths__stats_prob',
      titleEn: 'Statistics & Probability (Tier-II)',
      titleHi: 'सांख्यिकी एवं प्रायिकता',
      count: 1,
    });
    assert.equal(microRes.ok, true);
    assert.ok(capturedPrompts[0]?.includes('OFFICIAL SSC CGL 2026 SYLLABUS'));
    assert.ok(capturedPrompts[0]?.includes('Statistics & Probability'));
    assert.ok(capturedPrompts[1]?.includes('STRICT MICRO-TOPIC FOCUS'));
  } finally {
    globalThis.fetch = originalFetch;
    clearAiCacheForTests();
  }
});

test('universal single-key .env auto-detection aligns provider & Gemini JSON retry cleanly', async () => {
  clearAiCacheForTests();
  const {
    AI_PROVIDER_PRESETS,
    aiGenerateQuestions,
    getMissingGroqKeyMessage,
    inferProviderPresetFromKey,
    resolveEffectiveAiConfig,
    setRuntimeAiConfig,
  } = await import('./aiClient');

  assert.equal(inferProviderPresetFromKey('AIzaSyDummyGeminiKey12'), 'gemini');
  assert.equal(inferProviderPresetFromKey('AQ.Ab8RDummyVertexKey123'), 'gemini');
  assert.equal(inferProviderPresetFromKey('gsk_dummyGroqKey12345'), 'groq');
  assert.equal(inferProviderPresetFromKey('sk-or-v1-dummyRouterKey'), 'openrouter');
  assert.equal(inferProviderPresetFromKey('sk-proj-dummyOpenAiKey'), 'openai');

  // Missing-key diagnostic references .env strictly (no external AI Key Settings prompt)
  assert.ok(getMissingGroqKeyMessage().includes('.env'));
  assert.equal(getMissingGroqKeyMessage().includes('AI Key Settings'), false);

  // Single VITE_GEMINI_API_KEY in env auto-infers Gemini URL + model
  const envCfg = resolveEffectiveAiConfig({ VITE_GEMINI_API_KEY: 'AIzaSyDummyGeminiKey12' });
  assert.equal(envCfg.provider, 'gemini');
  assert.equal(envCfg.baseUrl, AI_PROVIDER_PRESETS.gemini.baseUrl);
  assert.equal(envCfg.model, AI_PROVIDER_PRESETS.gemini.defaultModel);

  // Key auto-aligns preset URL & model cleanly
  const aligned = setRuntimeAiConfig({
    provider: 'groq',
    baseUrl: AI_PROVIDER_PRESETS.groq.baseUrl,
    model: AI_PROVIDER_PRESETS.groq.defaultModel,
    apiKey: 'AIzaSyDummyGeminiKey12',
  });
  assert.equal(aligned.provider, 'gemini');
  assert.equal(aligned.baseUrl, AI_PROVIDER_PRESETS.gemini.baseUrl);
  assert.equal(aligned.model, AI_PROVIDER_PRESETS.gemini.defaultModel);

  // Gemini HTTP 400 on response_format retries cleanly without response_format
  const originalFetch = globalThis.fetch;
  const fetchBodies: Array<{ response_format?: unknown }> = [];
  globalThis.fetch = (async (_url, init) => {
    const parsed = JSON.parse(String(init?.body || '{}')) as { response_format?: unknown };
    fetchBodies.push(parsed);
    if (parsed.response_format) {
      return new Response(JSON.stringify({ error: { message: 'response_format unsupported' } }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return new Response(
      JSON.stringify({
        choices: [
          {
            message: {
              content: JSON.stringify({
                questions: [
                  {
                    questionEn: 'What is 15% of 200?',
                    optionsEn: ['20', '25', '30', '35'],
                    correctIndex: 2,
                    explanationEn: '15 * 2 = 30.',
                  },
                ],
              }),
            },
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  try {
    const res = await aiGenerateQuestions({
      subject: 'quant',
      topic: 'Percentage',
      count: 1,
    });
    assert.equal(res.questions.length, 1);
    assert.equal(fetchBodies.length, 2);
    assert.ok(fetchBodies[0].response_format);
    assert.equal(fetchBodies[1].response_format, undefined);
  } finally {
    globalThis.fetch = originalFetch;
    clearAiCacheForTests();
  }
});
