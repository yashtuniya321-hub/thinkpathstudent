import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Eye,
  HelpCircle,
  Lightbulb,
  Loader2,
  RotateCcw,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { OFFICIAL_CONCEPT_CARD } from '../../shared/conceptCard';
import {
  ConversationMessage,
  SessionState,
  TutorApiResponse,
  TutorResponseKind,
} from '../../shared/types';
import { ArrayVisualiser } from './ArrayVisualiser';
import {
  BuildMyTraceInput,
  createEmptyTraceDraft,
  formatTraceAsLearnerMessage,
  TraceDraft,
} from './BuildMyTraceInput';
import { ProgressiveText } from './ProgressiveText';
import { SolutionVisualiser } from './SolutionVisualiser';
import { ThinkPathLogo } from './ThinkPathLogo';
import { UnderstandingReportView } from './UnderstandingReportView';

interface TutorWorkspaceProps {
  onBackHome: () => void;
  onOpenConceptCard: (solutionUnlocked: boolean) => void;
}

function getKindMeta(kind?: TutorResponseKind) {
  switch (kind) {
    case 'hint':
      return {
        label: 'Progressive Hint',
        border: 'border-l-[#9FEAD5]',
        badge: 'bg-[#9FEAD5]/20 text-[#9FEAD5]',
        Icon: Lightbulb,
      };
    case 'clarification':
      return {
        label: 'Neutral Clarification',
        border: 'border-l-[#F2F8F8]',
        badge: 'bg-[#091B28] text-[#F2F8F8] border border-[#9FEAD5]/25',
        Icon: HelpCircle,
      };
    case 'redirect':
      return {
        label: 'Redirect',
        border: 'border-l-[#F3CB9F]',
        badge: 'bg-[#F3CB9F]/15 text-[#F3CB9F] border border-[#F3CB9F]/30',
        Icon: ShieldAlert,
      };
    case 'correct':
      return {
        label: 'Verified Reasoning',
        border: 'border-l-[#9FEAD5]',
        badge: 'bg-[#9FEAD5] text-[#091B28]',
        Icon: CheckCircle2,
      };
    case 'solution_reveal':
      return {
        label: 'Worked Solution',
        border: 'border-l-[#F3CB9F]',
        badge: 'bg-[#F3CB9F] text-[#091B28]',
        Icon: Eye,
      };
    default:
      return {
        label: 'AI Tutor',
        border: 'border-l-[#9FEAD5]',
        badge: 'bg-[#9FEAD5]/20 text-[#9FEAD5]',
        Icon: Lightbulb,
      };
  }
}

export function TutorWorkspace({
  onBackHome,
  onOpenConceptCard,
}: TutorWorkspaceProps) {
  const prefersReducedMotion = useReducedMotion();
  const [sessionToken, setSessionToken] = useState<string | undefined>(undefined);
  const [state, setState] = useState<SessionState | null>(null);
  const [inputMode, setInputMode] = useState<'free_text' | 'trace_builder'>(
    'free_text'
  );
  const [freeText, setFreeText] = useState('');
  const [traceDraft, setTraceDraft] = useState<TraceDraft>(
    createEmptyTraceDraft()
  );
  const [isBusy, setIsBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [latestAnimatedMsgId, setLatestAnimatedMsgId] = useState<string | null>(
    null
  );

  // Prevents stale in-flight replies from overwriting state after Start New Run
  const runGenerationRef = useRef(0);
  const conversationEndRef = useRef<HTMLDivElement | null>(null);

  const callTutorApi = async (
    action: 'new_run' | 'submit_attempt' | 'show_solution',
    message?: string
  ) => {
    if (isBusy && action !== 'new_run') return;
    if (action === 'new_run') {
      runGenerationRef.current += 1;
    }
    const requestGen = runGenerationRef.current;

    setIsBusy(true);
    setErrorMsg(null);

    try {
      const submissionId =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random()}`;

      const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionToken: action === 'new_run' ? undefined : sessionToken,
          action,
          message,
          submissionId,
        }),
      });

      if (!res.ok) {
        throw new Error(`Request failed (${res.status})`);
      }

      const data = (await res.json()) as TutorApiResponse;
      // Discard stale replies if a reset happened while request was in flight
      if (requestGen !== runGenerationRef.current) return;

      setSessionToken(data.sessionToken);
      setState(data.state);
      if (data.latestMessage) {
        setLatestAnimatedMsgId(data.latestMessage.id);
      }

      if (action === 'submit_attempt' || action === 'new_run') {
        setFreeText('');
        setTraceDraft(createEmptyTraceDraft());
      }
      if (action === 'new_run') {
        setLatestAnimatedMsgId(null);
      }
    } catch (err) {
      if (requestGen !== runGenerationRef.current) return;
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to reach tutoring service. Please try again.'
      );
    } finally {
      if (requestGen === runGenerationRef.current) {
        setIsBusy(false);
      }
    }
  };

  useEffect(() => {
    void callTutorApi('new_run');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (state?.history.length) {
      conversationEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [state?.history.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!state || state.status === 'completed' || isBusy) return;
    const payload =
      inputMode === 'trace_builder'
        ? formatTraceAsLearnerMessage(traceDraft)
        : freeText;
    void callTutorApi('submit_attempt', payload);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      if (!state || state.status === 'completed' || isBusy) return;
      void callTutorApi('submit_attempt', freeText);
    }
  };

  return (
    <div className="min-h-screen bg-[#091B28] text-[#F2F8F8]">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[#9FEAD5]/15 bg-[#091B28]/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#9FEAD5]/20 bg-[#102B36] px-2.5 py-1.5 text-xs font-medium text-[#F2F8F8] transition-colors hover:border-[#9FEAD5]"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#9FEAD5]" />
              Home
            </button>
            <ThinkPathLogo size={28} />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {state?.providerStatus === 'unconfigured' && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#F3CB9F]/35 bg-[#F3CB9F]/15 px-2.5 py-1 text-xs font-medium text-[#F3CB9F]">
                <AlertTriangle className="h-3.5 w-3.5" />
                Gemini unconfigured · Fallback mode
              </span>
            )}
            {state?.providerStatus === 'fallback' && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#F3CB9F]/35 bg-[#F3CB9F]/15 px-2.5 py-1 text-xs font-medium text-[#F3CB9F]">
                <AlertTriangle className="h-3.5 w-3.5" />
                Fallback tutoring mode
              </span>
            )}

            <button
              type="button"
              onClick={() =>
                onOpenConceptCard(Boolean(state?.solutionUnlocked))
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#9FEAD5]/25 bg-[#102B36] px-3 py-1.5 text-xs font-medium text-[#F2F8F8] transition-colors hover:border-[#9FEAD5]"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#9FEAD5]" />
              Concept Card
            </button>

            <button
              type="button"
              onClick={() => void callTutorApi('new_run')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#9FEAD5]/25 bg-[#102B36] px-3 py-1.5 text-xs font-medium text-[#9FEAD5] transition-colors hover:border-[#9FEAD5]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Start New Run
            </button>
          </div>
        </div>
      </header>

      {/* Main 2-Column Workspace: Problem on Left, AI Tutor on Right */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {!state ? (
          <div className="flex min-h-[50vh] items-center justify-center">
            <div className="inline-flex items-center gap-2.5 text-sm text-[#F2F8F8]">
              <Loader2 className="h-4 w-4 animate-spin text-[#9FEAD5]" />
              Initializing Binary Search session...
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* LEFT COLUMN: Problem, Array & Target, Session Counters */}
            <div className="flex flex-col gap-5 lg:col-span-5">
              <ArrayVisualiser
                visualCue={state.visualCue}
                solutionUnlocked={state.solutionUnlocked}
              />

              <section className="rounded-xl border border-[#9FEAD5]/20 bg-[#102B36] p-5">
                <h1 className="font-display text-base font-semibold text-[#F2F8F8] sm:text-lg">
                  {OFFICIAL_CONCEPT_CARD.practiceProblem.prompt}
                </h1>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-[#9FEAD5]/15 bg-[#091B28]/70 p-3">
                    <div className="text-[11px] text-[#F2F8F8]/65">
                      Learner Turns
                    </div>
                    <div className="mt-0.5 font-mono text-base font-semibold text-[#9FEAD5]">
                      {state.turnsUsed} / {state.maxTurns}
                    </div>
                  </div>

                  <div className="rounded-lg border border-[#9FEAD5]/15 bg-[#091B28]/70 p-3">
                    <div className="text-[11px] text-[#F2F8F8]/65">
                      Hints Used
                    </div>
                    <div className="mt-0.5 font-mono text-base font-semibold text-[#9FEAD5]">
                      {state.hintsUsed} / {state.maxHints}
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between rounded-lg border border-[#9FEAD5]/15 bg-[#091B28]/50 px-3 py-2 text-xs text-[#F2F8F8]/75">
                  <span>Neutral Clarification (Turn 1)</span>
                  <span className="font-mono text-[#9FEAD5]">
                    {state.clarificationUsed ? '1 / 1 used' : '0 / 1'}
                  </span>
                </div>
              </section>
            </div>

            {/* RIGHT COLUMN: AI Tutor Conversation, Input, Summary & Replay */}
            <div className="flex flex-col gap-6 lg:col-span-7">
              <section
                aria-label="AI Tutor Conversation"
                className="rounded-xl border border-[#9FEAD5]/20 bg-[#102B36] p-5 sm:p-6"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#9FEAD5]/15 pb-3">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#F2F8F8]">
                      AI Tutor
                    </h2>
                    <p className="text-xs text-[#F2F8F8]/65">
                      Explain your reasoning in free text or build your trace
                      step by step.
                    </p>
                  </div>
                  <span className="font-mono text-xs text-[#9FEAD5]">
                    {state.status === 'completed'
                      ? 'Run Complete'
                      : `Turn ${state.turnsUsed + 1} of ${state.maxTurns}`}
                  </span>
                </div>

                {/* Conversation Thread */}
                <div className="space-y-4">
                  {state.history.length === 0 && (
                    <div className="rounded-lg border border-dashed border-[#9FEAD5]/25 bg-[#091B28]/50 p-4 text-xs leading-relaxed text-[#F2F8F8]/75">
                      Ready when you are. Show how Binary Search locates{' '}
                      <code className="font-mono font-semibold text-[#F3CB9F]">
                        31
                      </code>{' '}
                      using zero-based indices. Include initial{' '}
                      <code className="font-mono text-[#9FEAD5]">low</code>/
                      <code className="font-mono text-[#9FEAD5]">high</code>,
                      every <code className="font-mono text-[#9FEAD5]">mid</code>{' '}
                      index and value, boundary updates, final index, and
                      inspections.
                    </div>
                  )}

                  <AnimatePresence initial={false}>
                    {state.history.map((msg: ConversationMessage) => {
                      if (msg.role === 'learner') {
                        return (
                          <motion.div
                            key={msg.id}
                            initial={
                              prefersReducedMotion ? false : { opacity: 0, y: 6 }
                            }
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.2 }}
                            className="ml-auto max-w-xl rounded-lg border border-[#9FEAD5]/25 bg-[#091B28]/80 px-4 py-3"
                          >
                            <div className="mb-1 flex items-center justify-between gap-3 text-[11px] text-[#F2F8F8]/60">
                              <span>Your Attempt</span>
                              <span className="font-mono">
                                Turn {msg.turnNumber}
                              </span>
                            </div>
                            <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#F2F8F8]">
                              {msg.content}
                            </p>
                          </motion.div>
                        );
                      }

                      const meta = getKindMeta(msg.kind);
                      const Icon = meta.Icon;
                      const shouldAnimateText = msg.id === latestAnimatedMsgId;

                      return (
                        <motion.div
                          key={msg.id}
                          initial={
                            prefersReducedMotion ? false : { opacity: 0, y: 8 }
                          }
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.25 }}
                          className={`max-w-xl rounded-lg border border-[#9FEAD5]/15 border-l-4 ${meta.border} bg-[#091B28]/90 px-4 py-3.5`}
                        >
                          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold ${meta.badge}`}
                            >
                              <Icon className="h-3 w-3" />
                              {meta.label}
                            </span>
                            {msg.fallbackMode && (
                              <span className="font-mono text-[10px] text-[#F3CB9F]">
                                Fallback mode
                              </span>
                            )}
                          </div>

                          <p className="text-sm leading-relaxed text-[#F2F8F8]/95">
                            <ProgressiveText
                              text={msg.content}
                              animate={shouldAnimateText}
                            />
                          </p>

                          {msg.socraticQuestion && (
                            <div className="mt-3 rounded-md border border-[#9FEAD5]/20 bg-[#102B36] px-3 py-2 text-xs font-medium leading-relaxed text-[#9FEAD5]">
                              {msg.socraticQuestion}
                            </div>
                          )}
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>

                  {isBusy && (
                    <div className="inline-flex items-center gap-2 rounded-lg border border-[#9FEAD5]/20 bg-[#091B28]/80 px-3.5 py-2 text-xs text-[#9FEAD5]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Evaluating your reasoning...
                    </div>
                  )}

                  <div ref={conversationEndRef} />
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="mt-4 rounded-lg border border-[#F3CB9F]/40 bg-[#F3CB9F]/15 px-3.5 py-2.5 text-xs text-[#F3CB9F]"
                  >
                    {errorMsg}
                  </div>
                )}

                {/* Learner Input Area */}
                {state.status === 'active' && (
                  <form onSubmit={handleSubmit} className="mt-5 space-y-3">
                    {/* Input Mode Toggle */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setInputMode('free_text')}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                          inputMode === 'free_text'
                            ? 'bg-[#9FEAD5] text-[#091B28]'
                            : 'border border-[#9FEAD5]/20 bg-[#091B28]/60 text-[#F2F8F8]/80 hover:border-[#9FEAD5]'
                        }`}
                      >
                        Free text
                      </button>
                      <button
                        type="button"
                        onClick={() => setInputMode('trace_builder')}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                          inputMode === 'trace_builder'
                            ? 'bg-[#9FEAD5] text-[#091B28]'
                            : 'border border-[#9FEAD5]/20 bg-[#091B28]/60 text-[#F2F8F8]/80 hover:border-[#9FEAD5]'
                        }`}
                      >
                        Build my trace
                      </button>
                    </div>

                    {inputMode === 'free_text' ? (
                      <div>
                        <label htmlFor="learner-reasoning" className="sr-only">
                          Learner reasoning input
                        </label>
                        <textarea
                          id="learner-reasoning"
                          rows={3}
                          value={freeText}
                          onChange={(e) => setFreeText(e.target.value)}
                          onKeyDown={handleKeyDown}
                          disabled={isBusy}
                          placeholder="Trace Binary Search here (e.g., low=0, high=8, mid=4 -> 23 < 31, update low=5...)"
                          className="w-full resize-y rounded-lg border border-[#9FEAD5]/25 bg-[#091B28]/80 px-3.5 py-3 text-sm text-[#F2F8F8] placeholder:text-[#F2F8F8]/40 focus:border-[#9FEAD5] focus:outline-none focus:ring-2 focus:ring-[#9FEAD5]/20 disabled:opacity-60"
                        />
                      </div>
                    ) : (
                      <BuildMyTraceInput
                        draft={traceDraft}
                        onChange={setTraceDraft}
                        disabled={isBusy}
                      />
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-[11px] text-[#F2F8F8]/55">
                        Turn {state.turnsUsed + 1} of {state.maxTurns}
                      </span>

                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => void callTutorApi('show_solution')}
                          disabled={isBusy}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#F3CB9F]/35 bg-[#091B28]/70 px-3.5 py-2 text-xs font-semibold text-[#F3CB9F] transition-colors hover:border-[#F3CB9F] disabled:opacity-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Show Solution
                        </button>

                        <button
                          type="submit"
                          disabled={isBusy}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#9FEAD5] px-4 py-2 text-xs font-semibold text-[#091B28] transition-colors hover:bg-[#b6f2e1] disabled:opacity-50"
                        >
                          <Send className="h-3.5 w-3.5" />
                          Submit attempt
                        </button>
                      </div>
                    </div>
                  </form>
                )}
              </section>

              {/* Personalized Summary */}
              {state.status === 'completed' && state.report && (
                <UnderstandingReportView
                  report={state.report}
                  onStartNewRun={() => void callTutorApi('new_run')}
                  isBusy={isBusy}
                />
              )}

              {/* Interactive Search Replay (only when server unlocks solutionSteps) */}
              {state.solutionUnlocked && state.solutionSteps && (
                <SolutionVisualiser steps={state.solutionSteps} />
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
