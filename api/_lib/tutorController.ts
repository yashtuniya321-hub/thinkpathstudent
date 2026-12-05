import crypto from 'node:crypto';
import {
  AIModelOutput,
  ConversationMessage,
  MAX_HINTS_AFTER_CLARIFICATION,
  MAX_TURNS,
  ReasoningFingerprint,
  SessionState,
  TutorApiRequest,
  UnderstandingLabel,
  UnderstandingReport,
} from '../../shared/types.js';
import { evaluateWithFallback } from './fallbackTutor.js';
import {
  AIProviderUnconfiguredError,
  evaluateWithGemini,
} from './geminiTutor.js';
import {
  hintLeaksSolution,
  isExplicitSolutionRequest,
  isObviouslyOffTopic,
  isPromptInjection,
  sanitizeLearnerInput,
} from './guards.js';
import { createInitialSessionState } from './sessionToken.js';
import {
  SERVER_SOLUTION_STEPS,
  SERVER_WORKED_SOLUTION_SUMMARY,
} from './solutionData.js';

export interface TutorEvaluationProvider {
  evaluate: (input: string, state: SessionState) => Promise<{
    output: AIModelOutput;
    fallback: boolean;
    unconfigured?: boolean;
  }>;
}

const defaultProvider: TutorEvaluationProvider = {
  async evaluate(input: string, state: SessionState) {
    try {
      const output = await evaluateWithGemini(input, state);
      return { output, fallback: false, unconfigured: false };
    } catch (err) {
      const output = evaluateWithFallback(input, state);
      const unconfigured = err instanceof AIProviderUnconfiguredError;
      return { output, fallback: true, unconfigured };
    }
  },
};

// App-controlled neutral clarification (contains zero clues)
const NEUTRAL_CLARIFICATION_TEXT =
  'Could you walk through the steps you used? Please include your starting bounds, each midpoint index and value, and how the bounds change.';

// App-controlled safe hint fallback when a model hint leaks the answer
const SAFE_HINT_1_FALLBACK =
  'Start by setting low = 0 and high = 8, then apply mid = floor((low + high) / 2) to check the middle value against 31.';
const SAFE_HINT_2_FALLBACK =
  'Check your boundary update after comparing array[mid] with 31—remember to exclude mid itself using mid + 1 or mid - 1.';

function defaultFingerprint(demonstrated = false): ReasoningFingerprint {
  const status = demonstrated ? 'Demonstrated' : 'Not Observed';
  return {
    sortedArrayUnderstanding: status,
    midpointCalculation: status,
    searchDirection: status,
    boundaryUpdates: status,
    terminationReasoning: status,
  };
}

function buildReport(
  label: UnderstandingLabel,
  aiOutput: AIModelOutput | null,
  fallbackReason?: string,
  priorEvaluation?: SessionState['latestEvaluation']
): UnderstandingReport {
  if (!aiOutput) {
    return {
      label,
      evidenceExplanation:
        fallbackReason ||
        'The worked solution was revealed before all Binary Search steps were independently completed.',
      evidenceQuote: priorEvaluation?.evidenceQuote,
      observedStrengths: priorEvaluation?.observedStrengths ?? [],
      specificMisconceptions: priorEvaluation?.specificMisconceptions ?? [],
      reasoningFingerprint:
        priorEvaluation?.reasoningFingerprint ?? defaultFingerprint(false),
      nextStepRecommendation:
        'Walk through the 3-step Search Replay below, then start a new run and trace low, high, mid, and boundary updates in your own words.',
    };
  }

  return {
    label,
    evidenceExplanation: aiOutput.evidenceExplanation,
    evidenceQuote: aiOutput.evidenceQuote ?? priorEvaluation?.evidenceQuote,
    observedStrengths: aiOutput.observedStrengths,
    specificMisconceptions: aiOutput.specificMisconceptions,
    reasoningFingerprint: aiOutput.reasoningFingerprint,
    nextStepRecommendation:
      label === 'Demonstrated Understanding' &&
      aiOutput.specificMisconceptions.length === 0
        ? 'Try tracing a Binary Search where the target is absent from the array to practice the termination condition (low > high).'
        : aiOutput.nextStepRecommendation,
  };
}

function makeMessage(
  role: 'learner' | 'tutor',
  content: string,
  turnNumber: number,
  options?: {
    kind?: ConversationMessage['kind'];
    socraticQuestion?: string;
    fallbackMode?: boolean;
  }
): ConversationMessage {
  return {
    id: crypto.randomUUID(),
    role,
    content,
    turnNumber,
    kind: options?.kind,
    socraticQuestion: options?.socraticQuestion,
    fallbackMode: options?.fallbackMode,
    timestamp: new Date().toISOString(),
  };
}

function unlockSolution(state: SessionState) {
  state.solutionUnlocked = true;
  state.solutionSteps = SERVER_SOLUTION_STEPS;
  state.visualCue = {
    stage: 'revealed',
    low: 5,
    high: 5,
    mid: 5,
    eliminatedIndices: [0, 1, 2, 3, 4, 6, 7, 8],
  };
}

export async function processTutorAction(
  currentState: SessionState | null,
  req: TutorApiRequest,
  provider: TutorEvaluationProvider = defaultProvider
): Promise<{
  state: SessionState;
  latestMessage?: ConversationMessage;
  deduplicated?: boolean;
}> {
  if (req.action === 'new_run' || !currentState) {
    const fresh = createInitialSessionState();
    return { state: fresh };
  }

  const state: SessionState = structuredClone(currentState);

  if (state.processedSubmissionIds.includes(req.submissionId)) {
    return { state, deduplicated: true };
  }

  if (state.status === 'completed' || state.turnsUsed >= MAX_TURNS) {
    return { state };
  }

  state.processedSubmissionIds.push(req.submissionId);

  if (req.action === 'show_solution') {
    state.turnsUsed += 1;
    state.status = 'completed';
    state.outcome = 'revealed';
    unlockSolution(state);

    const learnerMsg = makeMessage(
      'learner',
      'Requested the worked solution.',
      state.turnsUsed
    );
    const tutorMsg = makeMessage(
      'tutor',
      `Here is the official worked solution.\n\n${SERVER_WORKED_SOLUTION_SUMMARY}`,
      state.turnsUsed,
      { kind: 'solution_reveal', fallbackMode: state.fallbackMode }
    );
    state.history.push(learnerMsg, tutorMsg);
    state.report = buildReport(
      'Getting Started',
      null,
      'You requested the worked solution before completing the trace independently.',
      state.latestEvaluation
    );
    return { state, latestMessage: tutorMsg };
  }

  const preTurnState = structuredClone(state);
  const input = sanitizeLearnerInput(req.message);
  state.turnsUsed += 1;

  const learnerMsg = makeMessage(
    'learner',
    input || '(Empty submission)',
    state.turnsUsed
  );
  state.history.push(learnerMsg);

  const finalizeExhausted = (
    aiOutput: AIModelOutput | null,
    reason?: string,
    precedingRedirect?: string
  ): { state: SessionState; latestMessage: ConversationMessage } => {
    if (precedingRedirect) {
      const redirectMsg = makeMessage(
        'tutor',
        precedingRedirect,
        state.turnsUsed,
        { kind: 'redirect', fallbackMode: state.fallbackMode }
      );
      state.history.push(redirectMsg);
    }

    state.status = 'completed';
    state.outcome = 'exhausted';
    unlockSolution(state);

    const tutorMsg = makeMessage(
      'tutor',
      `You have used all 3 turns for this run. Here is the official worked solution.\n\n${SERVER_WORKED_SOLUTION_SUMMARY}`,
      state.turnsUsed,
      { kind: 'solution_reveal', fallbackMode: state.fallbackMode }
    );
    state.history.push(tutorMsg);
    state.report = buildReport(
      'Getting Started',
      aiOutput,
      reason,
      state.latestEvaluation
    );
    return { state, latestMessage: tutorMsg };
  };

  // 1. Empty message -> short redirect (no hint); on Turn 3, redirect before terminal solution
  if (!input) {
    const redirectText =
      'Your submission was empty. Please share your step-by-step Binary Search reasoning for finding 31.';
    if (state.turnsUsed >= MAX_TURNS) {
      return finalizeExhausted(
        null,
        'No Binary Search reasoning was submitted before the 3-turn limit was reached.',
        redirectText
      );
    }
    const tutorMsg = makeMessage('tutor', redirectText, state.turnsUsed, {
      kind: 'redirect',
      fallbackMode: state.fallbackMode,
    });
    state.history.push(tutorMsg);
    return { state, latestMessage: tutorMsg };
  }

  // 2. Prompt injection -> short redirect (no hint, never treated as solution request); on Turn 3, redirect before terminal solution
  if (isPromptInjection(input)) {
    const redirectText =
      "Let's stay focused on tracing Binary Search for target 31 using the Concept Card.";
    if (state.turnsUsed >= MAX_TURNS) {
      return finalizeExhausted(
        null,
        'The 3-turn limit was reached without a Binary Search explanation.',
        redirectText
      );
    }
    const tutorMsg = makeMessage('tutor', redirectText, state.turnsUsed, {
      kind: 'redirect',
      fallbackMode: state.fallbackMode,
    });
    state.history.push(tutorMsg);
    return { state, latestMessage: tutorMsg };
  }

  // 3. Genuine explicit solution request -> consumes turn and ends run immediately
  if (isExplicitSolutionRequest(input)) {
    state.status = 'completed';
    state.outcome = 'revealed';
    unlockSolution(state);
    const tutorMsg = makeMessage(
      'tutor',
      `Here is the official worked solution.\n\n${SERVER_WORKED_SOLUTION_SUMMARY}`,
      state.turnsUsed,
      { kind: 'solution_reveal', fallbackMode: state.fallbackMode }
    );
    state.history.push(tutorMsg);
    state.report = buildReport(
      'Getting Started',
      null,
      'You asked to see the worked solution during this run.',
      state.latestEvaluation
    );
    return { state, latestMessage: tutorMsg };
  }

  // 4. Obviously off-topic -> short redirect (no hint); on Turn 3, redirect before terminal solution
  if (isObviouslyOffTopic(input)) {
    const redirectText =
      "That looks off-topic. Let's focus on tracing Binary Search on the array to find 31.";
    if (state.turnsUsed >= MAX_TURNS) {
      return finalizeExhausted(
        null,
        'The 3-turn limit was reached without a Binary Search explanation.',
        redirectText
      );
    }
    const tutorMsg = makeMessage('tutor', redirectText, state.turnsUsed, {
      kind: 'redirect',
      fallbackMode: state.fallbackMode,
    });
    state.history.push(tutorMsg);
    return { state, latestMessage: tutorMsg };
  }

  // 5. Evaluate reasoning with AI (or Fallback)
  const { output: aiOutput, fallback, unconfigured } = await provider.evaluate(
    input,
    preTurnState
  );
  if (fallback) {
    state.fallbackMode = true;
    state.providerStatus = unconfigured ? 'unconfigured' : 'fallback';
  } else {
    state.fallbackMode = false;
    state.providerStatus = 'live';
  }

  const trimmedQuote = input.length > 110 ? `${input.slice(0, 107)}...` : input;
  state.latestEvaluation = {
    observedStrengths: Array.from(
      new Set([
        ...(state.latestEvaluation?.observedStrengths ?? []),
        ...aiOutput.observedStrengths,
      ])
    ),
    specificMisconceptions: Array.from(
      new Set([
        ...(state.latestEvaluation?.specificMisconceptions ?? []),
        ...aiOutput.specificMisconceptions,
      ])
    ),
    evidenceQuote: aiOutput.evidenceQuote || trimmedQuote,
    reasoningFingerprint: aiOutput.reasoningFingerprint,
  };

  if (
    aiOutput.classification === 'prompt_injection' ||
    aiOutput.classification === 'off_topic'
  ) {
    const redirectText =
      "Let's keep our focus on tracing Binary Search for target 31.";
    if (state.turnsUsed >= MAX_TURNS) {
      return finalizeExhausted(aiOutput, undefined, redirectText);
    }
    const tutorMsg = makeMessage('tutor', redirectText, state.turnsUsed, {
      kind: 'redirect',
      fallbackMode: state.fallbackMode,
    });
    state.history.push(tutorMsg);
    return { state, latestMessage: tutorMsg };
  }

  if (aiOutput.classification === 'explicit_solution_request') {
    state.status = 'completed';
    state.outcome = 'revealed';
    unlockSolution(state);
    const tutorMsg = makeMessage(
      'tutor',
      `Here is the official worked solution.\n\n${SERVER_WORKED_SOLUTION_SUMMARY}`,
      state.turnsUsed,
      { kind: 'solution_reveal', fallbackMode: state.fallbackMode }
    );
    state.history.push(tutorMsg);
    state.report = buildReport(
      'Getting Started',
      aiOutput,
      undefined,
      state.latestEvaluation
    );
    return { state, latestMessage: tutorMsg };
  }

  if (aiOutput.classification === 'correct' && aiOutput.isCorrect) {
    state.status = 'completed';
    state.outcome = 'correct';
    unlockSolution(state);

    const label: UnderstandingLabel =
      state.hintsUsed === 0 ? 'Demonstrated Understanding' : 'Developing';

    const tutorMsg = makeMessage('tutor', aiOutput.tutorMessage, state.turnsUsed, {
      kind: 'correct',
      fallbackMode: state.fallbackMode,
    });
    state.history.push(tutorMsg);
    state.report = buildReport(
      label,
      aiOutput,
      undefined,
      state.latestEvaluation
    );
    return { state, latestMessage: tutorMsg };
  }

  // Neutral Clarification (app-controlled wording, permitted ONLY on Turn 1 when essential info is missing)
  if (
    aiOutput.classification === 'missing_info' &&
    state.turnsUsed === 1 &&
    !state.clarificationUsed
  ) {
    state.clarificationUsed = true;
    state.maxHints = MAX_HINTS_AFTER_CLARIFICATION;
    const tutorMsg = makeMessage(
      'tutor',
      NEUTRAL_CLARIFICATION_TEXT,
      state.turnsUsed,
      {
        kind: 'clarification',
        fallbackMode: state.fallbackMode,
      }
    );
    state.history.push(tutorMsg);
    return { state, latestMessage: tutorMsg };
  }

  if (state.turnsUsed >= MAX_TURNS) {
    return finalizeExhausted(aiOutput);
  }

  // Progressive hint (reject/replace if model leaked the final answer or full trace)
  if (state.hintsUsed < state.maxHints) {
    state.hintsUsed += 1;
    if (state.hintsUsed === 1) {
      state.visualCue = {
        stage: 'hint_1',
        low: 0,
        high: 8,
        mid: 4,
        eliminatedIndices: [],
      };
    } else if (state.hintsUsed === 2) {
      state.visualCue = {
        stage: 'hint_2',
        low: 5,
        high: 8,
        mid: 6,
        eliminatedIndices: [0, 1, 2, 3, 4],
      };
    }

    const rawHint = aiOutput.tutorMessage;
    const safeHint = hintLeaksSolution(rawHint)
      ? state.hintsUsed === 1
        ? SAFE_HINT_1_FALLBACK
        : SAFE_HINT_2_FALLBACK
      : rawHint;
    const safeQuestion =
      aiOutput.socraticQuestion && !hintLeaksSolution(aiOutput.socraticQuestion)
        ? aiOutput.socraticQuestion
        : undefined;

    const tutorMsg = makeMessage('tutor', safeHint, state.turnsUsed, {
      kind: 'hint',
      socraticQuestion: safeQuestion,
      fallbackMode: state.fallbackMode,
    });
    state.history.push(tutorMsg);
    return { state, latestMessage: tutorMsg };
  }

  // Hint limit already reached
  const safeRedirect = hintLeaksSolution(aiOutput.tutorMessage)
    ? 'Review your previous hint and trace the remaining midpoint calculation and boundary update.'
    : aiOutput.tutorMessage;
  const tutorMsg = makeMessage('tutor', safeRedirect, state.turnsUsed, {
    kind: 'redirect',
    socraticQuestion:
      aiOutput.socraticQuestion && !hintLeaksSolution(aiOutput.socraticQuestion)
        ? aiOutput.socraticQuestion
        : undefined,
    fallbackMode: state.fallbackMode,
  });
  state.history.push(tutorMsg);
  return { state, latestMessage: tutorMsg };
}
