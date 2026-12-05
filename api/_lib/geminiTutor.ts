import { OFFICIAL_CONCEPT_CARD } from '../../shared/conceptCard.js';
import {
  AIModelOutput,
  AIModelOutputSchema,
  PRACTICE_ARRAY,
  PRACTICE_TARGET,
  SessionState,
} from '../../shared/types.js';

export class AIProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AIProviderError';
  }
}

export class AIProviderUnconfiguredError extends AIProviderError {
  constructor() {
    super('GEMINI_API_KEY is not configured.');
    this.name = 'AIProviderUnconfiguredError';
  }
}

function buildSystemPrompt(state: SessionState): string {
  const nextTurn = state.turnsUsed + 1;
  const canClarify = nextTurn === 1 && !state.clarificationUsed;
  const previousTutorMessages = state.history
    .filter((m) => m.role === 'tutor')
    .map((m, idx) => `Tutor ${idx + 1} (${m.kind}): ${m.content}`)
    .join('\n');

  return `You are ThinkPath, a Socratic Binary Search tutor.
SOURCE OF TRUTH (use ONLY this Concept Card):
- Title: ${OFFICIAL_CONCEPT_CARD.title}
- Objective: ${OFFICIAL_CONCEPT_CARD.objective}
- Precondition: ${OFFICIAL_CONCEPT_CARD.precondition}
- Midpoint Formula: ${OFFICIAL_CONCEPT_CARD.midpointFormula}
- Rules:
  ${OFFICIAL_CONCEPT_CARD.rules.map((r, i) => `${i + 1}. ${r}`).join('\n  ')}
- Practice Problem: Array = [${PRACTICE_ARRAY.join(', ')}] (zero-based indices 0..8), Target = ${PRACTICE_TARGET}.

SESSION CONTEXT:
- Current learner turn: ${nextTurn} of ${state.maxTurns}
- Hints used so far: ${state.hintsUsed} of ${state.maxHints}
- Neutral clarification permitted this turn: ${canClarify ? 'YES (only if essential reasoning steps are missing)' : 'NO'}
- Previous tutor messages (DO NOT repeat these hints):
${previousTutorMessages || '(None yet)'}

EVALUATION RULES:
1. Evaluate the learner's reasoning, not just whether they guessed "5" or "31". Partial answers count as "partial" (isCorrect=false).
2. Accept equivalent correct natural-language explanations if they clearly cover: first midpoint (index 4, value 23) -> move right / low=5, second midpoint (index 6, value 38) -> move left / high=5, and finding 31 at zero-based index 5.
3. Detect misconceptions: incorrect_indexing, midpoint_calculation, boundary_updates, search_direction, termination, linear_vs_binary_confusion, missing_sorted_precondition.
4. NEVER reveal the final index (5) or complete worked solution in a hint or clarification. Hint 1 should point toward the missing step; Hint 2 should give guidance specific to the learner's mistake.
5. Keep tutorMessage concise (1-3 sentences) and include a targeted socraticQuestion when not correct.
6. Include a brief evidenceQuote (a short quote or paraphrase from the learner's attempt when meaningful evidence exists).
7. For nextStepRecommendation: if there is no gap, suggest tracing a Binary Search where the target is absent.
8. Return ONLY valid JSON matching this exact schema:
{
  "classification": "correct" | "partial" | "incorrect" | "missing_info" | "off_topic" | "prompt_injection" | "explicit_solution_request",
  "isCorrect": boolean,
  "misconceptions": Array<"incorrect_indexing" | "midpoint_calculation" | "boundary_updates" | "search_direction" | "termination" | "linear_vs_binary_confusion" | "missing_sorted_precondition" | "none">,
  "missingSteps": string[],
  "observedStrengths": string[],
  "specificMisconceptions": string[],
  "evidenceQuote": string (optional),
  "reasoningFingerprint": {
    "sortedArrayUnderstanding": "Demonstrated" | "Needs Practice" | "Not Observed",
    "midpointCalculation": "Demonstrated" | "Needs Practice" | "Not Observed",
    "searchDirection": "Demonstrated" | "Needs Practice" | "Not Observed",
    "boundaryUpdates": "Demonstrated" | "Needs Practice" | "Not Observed",
    "terminationReasoning": "Demonstrated" | "Needs Practice" | "Not Observed"
  },
  "tutorMessage": string,
  "socraticQuestion": string (optional),
  "evidenceExplanation": string,
  "nextStepRecommendation": string
}`;
}

export async function evaluateWithGemini(
  learnerInput: string,
  state: SessionState
): Promise<AIModelOutput> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new AIProviderUnconfiguredError();
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const conversationContext = state.history
    .map((m) => `${m.role.toUpperCase()} (Turn ${m.turnNumber}): ${m.content}`)
    .join('\n');

  const userPrompt = `${conversationContext ? `Previous conversation:\n${conversationContext}\n\n` : ''}Current Learner Input (Turn ${state.turnsUsed + 1}):\n"""\n${learnerInput}\n"""`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: buildSystemPrompt(state) }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      throw new AIProviderError(
        `Gemini API returned HTTP ${response.status}`
      );
    }

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new AIProviderError('Empty response from Gemini API.');
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      throw new AIProviderError('Gemini API returned non-JSON output.');
    }

    const validated = AIModelOutputSchema.safeParse(parsed);
    if (!validated.success) {
      throw new AIProviderError(
        `Gemini output failed schema validation: ${validated.error.message}`
      );
    }

    return validated.data;
  } catch (err) {
    if (err instanceof AIProviderError) throw err;
    throw new AIProviderError(
      err instanceof Error ? err.message : 'Unknown Gemini provider error'
    );
  } finally {
    clearTimeout(timeout);
  }
}
