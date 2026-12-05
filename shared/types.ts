import { z } from 'zod';

export const PRACTICE_ARRAY = [3, 8, 12, 17, 23, 31, 38, 42, 56] as const;
export const PRACTICE_TARGET = 31;

export const MAX_TURNS = 3;
export const MAX_HINTS_DEFAULT = 2;
export const MAX_HINTS_AFTER_CLARIFICATION = 1;
export const MAX_CLARIFICATIONS = 1;

export type UnderstandingLabel =
  | 'Demonstrated Understanding'
  | 'Developing'
  | 'Getting Started';

export type FingerprintStatus = 'Demonstrated' | 'Needs Practice' | 'Not Observed';

export const FingerprintStatusSchema = z.enum([
  'Demonstrated',
  'Needs Practice',
  'Not Observed',
]);

export const ReasoningFingerprintSchema = z.object({
  sortedArrayUnderstanding: FingerprintStatusSchema,
  midpointCalculation: FingerprintStatusSchema,
  searchDirection: FingerprintStatusSchema,
  boundaryUpdates: FingerprintStatusSchema,
  terminationReasoning: FingerprintStatusSchema,
});

export type ReasoningFingerprint = z.infer<typeof ReasoningFingerprintSchema>;

export type MisconceptionType =
  | 'incorrect_indexing'
  | 'midpoint_calculation'
  | 'boundary_updates'
  | 'search_direction'
  | 'termination'
  | 'linear_vs_binary_confusion'
  | 'missing_sorted_precondition'
  | 'none';

export const MisconceptionSchema = z.enum([
  'incorrect_indexing',
  'midpoint_calculation',
  'boundary_updates',
  'search_direction',
  'termination',
  'linear_vs_binary_confusion',
  'missing_sorted_precondition',
  'none',
]);

export type TutorResponseKind =
  | 'correct'
  | 'hint'
  | 'clarification'
  | 'redirect'
  | 'solution_reveal';

export interface SolutionStep {
  step: number;
  low: number;
  high: number;
  mid: number;
  value: number;
  boundaryUpdate: string;
  comparisonExplanation: string;
  eliminatedIndices: number[];
  found: boolean;
}

export const UnderstandingReportSchema = z.object({
  label: z.enum([
    'Demonstrated Understanding',
    'Developing',
    'Getting Started',
  ]),
  evidenceExplanation: z.string().min(1),
  evidenceQuote: z.string().optional(),
  observedStrengths: z.array(z.string()),
  specificMisconceptions: z.array(z.string()),
  reasoningFingerprint: ReasoningFingerprintSchema,
  nextStepRecommendation: z.string().min(1),
});

export type UnderstandingReport = z.infer<typeof UnderstandingReportSchema>;

export const AIModelOutputSchema = z.object({
  classification: z.enum([
    'correct',
    'partial',
    'incorrect',
    'missing_info',
    'off_topic',
    'prompt_injection',
    'explicit_solution_request',
  ]),
  isCorrect: z.boolean(),
  misconceptions: z.array(MisconceptionSchema),
  missingSteps: z.array(z.string()),
  observedStrengths: z.array(z.string()),
  specificMisconceptions: z.array(z.string()),
  evidenceQuote: z.string().optional(),
  reasoningFingerprint: ReasoningFingerprintSchema,
  tutorMessage: z.string().min(1),
  socraticQuestion: z.string().optional(),
  evidenceExplanation: z.string().min(1),
  nextStepRecommendation: z.string().min(1),
});

export type AIModelOutput = z.infer<typeof AIModelOutputSchema>;

export interface VisualCue {
  stage: 'initial' | 'hint_1' | 'hint_2' | 'revealed';
  low: number | null;
  high: number | null;
  mid: number | null;
  eliminatedIndices: number[];
}

export interface ConversationMessage {
  id: string;
  role: 'learner' | 'tutor';
  kind?: TutorResponseKind;
  content: string;
  socraticQuestion?: string;
  turnNumber: number;
  fallbackMode?: boolean;
  timestamp: string;
}

export interface SessionState {
  sessionId: string;
  turnsUsed: number;
  maxTurns: number;
  hintsUsed: number;
  maxHints: number;
  clarificationUsed: boolean;
  maxClarifications: number;
  status: 'active' | 'completed';
  outcome: 'in_progress' | 'correct' | 'revealed' | 'exhausted';
  solutionUnlocked: boolean;
  solutionSteps?: SolutionStep[];
  fallbackMode: boolean;
  providerStatus: 'live' | 'unconfigured' | 'fallback';
  visualCue: VisualCue;
  history: ConversationMessage[];
  processedSubmissionIds: string[];
  latestEvaluation?: {
    observedStrengths: string[];
    specificMisconceptions: string[];
    evidenceQuote?: string;
    reasoningFingerprint: ReasoningFingerprint;
  } | null;
  report: UnderstandingReport | null;
}

export interface TutorApiRequest {
  sessionToken?: string;
  action: 'submit_attempt' | 'show_solution' | 'new_run';
  message?: string;
  submissionId: string;
}

export interface TutorApiResponse {
  sessionToken: string;
  state: SessionState;
  latestMessage?: ConversationMessage;
  deduplicated?: boolean;
}
