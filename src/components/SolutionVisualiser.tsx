import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { PRACTICE_ARRAY, PRACTICE_TARGET, SolutionStep } from '../../shared/types';

interface SolutionVisualiserProps {
  steps: SolutionStep[];
}

export function SolutionVisualiser({ steps }: SolutionVisualiserProps) {
  const prefersReducedMotion = useReducedMotion();
  const [stepIndex, setStepIndex] = useState(0);

  if (!steps || steps.length === 0) return null;

  const currentStep = steps[stepIndex];
  const eliminatedSet = new Set(currentStep.eliminatedIndices);
  const isAtEnd = stepIndex === steps.length - 1;

  // Active range bracket geometry (9 columns -> percentage width and left offset)
  const leftPct = (currentStep.low / PRACTICE_ARRAY.length) * 100;
  const widthPct =
    ((currentStep.high - currentStep.low + 1) / PRACTICE_ARRAY.length) * 100;

  return (
    <motion.section
      aria-label="Interactive Search Replay"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="rounded-xl border border-[#9FEAD5]/25 bg-[#102B36] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#9FEAD5]/15 pb-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#9FEAD5]">
            Signature Replay
          </span>
          <h2 className="font-display text-xl font-bold text-[#F2F8F8]">
            Interactive Search Replay
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <span className="rounded-md border border-[#F3CB9F]/35 bg-[#F3CB9F]/15 px-2.5 py-1 text-[#F3CB9F]">
            Found at index 5
          </span>
          <span className="rounded-md border border-[#9FEAD5]/25 bg-[#091B28]/70 px-2.5 py-1 text-[#F2F8F8]/85">
            Result: three middle elements inspected
          </span>
        </div>
      </div>

      {/* Step selector tabs */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {steps.map((s, idx) => (
          <button
            key={s.step}
            type="button"
            onClick={() => setStepIndex(idx)}
            className={`rounded-md border px-3 py-1 font-mono text-xs font-medium transition-colors ${
              idx === stepIndex
                ? 'border-[#9FEAD5] bg-[#9FEAD5] text-[#091B28]'
                : 'border-[#9FEAD5]/20 bg-[#091B28]/60 text-[#F2F8F8]/75 hover:border-[#9FEAD5]'
            }`}
          >
            Step {s.step}
          </button>
        ))}
      </div>

      {/* Array + animated active range bracket */}
      <div className="mt-5">
        <div className="grid grid-cols-9 gap-1 sm:gap-2">
          {PRACTICE_ARRAY.map((val, idx) => {
            const isEliminated = eliminatedSet.has(idx);
            const isLow = currentStep.low === idx;
            const isHigh = currentStep.high === idx;
            const isMid = currentStep.mid === idx;
            const isFound = currentStep.found && isMid;

            return (
              <div key={idx} className="flex flex-col items-center">
                <div className="mb-1 flex min-h-[18px] flex-wrap items-center justify-center gap-0.5">
                  {isLow && (
                    <span className="rounded bg-[#9FEAD5] px-1 py-0.5 font-mono text-[9px] font-bold text-[#091B28] sm:text-[10px]">
                      L
                    </span>
                  )}
                  {isMid && (
                    <span className="rounded bg-[#F2F8F8] px-1 py-0.5 font-mono text-[9px] font-bold text-[#091B28] sm:text-[10px]">
                      M
                    </span>
                  )}
                  {isHigh && (
                    <span className="rounded border border-[#9FEAD5]/50 bg-[#091B28] px-1 py-0.5 font-mono text-[9px] font-bold text-[#9FEAD5] sm:text-[10px]">
                      H
                    </span>
                  )}
                </div>

                <motion.div
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : {
                          opacity: isEliminated ? 0.25 : 1,
                          y: isMid ? -3 : 0,
                          scale: isFound ? 1.06 : 1,
                        }
                  }
                  transition={{ duration: 0.28 }}
                  className={`flex h-11 w-full items-center justify-center rounded-lg border font-mono text-xs font-semibold sm:h-12 sm:text-sm ${
                    isFound
                      ? 'border-[#F3CB9F] bg-[#F3CB9F] text-[#091B28]'
                      : isMid
                        ? 'border-[#9FEAD5] bg-[#9FEAD5]/25 text-[#9FEAD5]'
                        : isEliminated
                          ? 'border-[#9FEAD5]/10 bg-[#091B28]/40 text-[#F2F8F8]/30 line-through'
                          : 'border-[#9FEAD5]/25 bg-[#091B28]/75 text-[#F2F8F8]'
                  }`}
                >
                  {val}
                </motion.div>

                <span className="mt-1 font-mono text-[10px] text-[#F2F8F8]/60 sm:text-[11px]">
                  {idx}
                </span>
              </div>
            );
          })}
        </div>

        {/* Active Range Bracket */}
        <div className="relative mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#091B28]">
          <motion.div
            className="absolute top-0 h-full rounded-full bg-[#9FEAD5]"
            initial={false}
            animate={{
              left: `${leftPct}%`,
              width: `${widthPct}%`,
            }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.35, ease: 'easeInOut' }
            }
          />
        </div>
      </div>

      {/* Step readout & comparison explanation */}
      <div className="mt-5 grid gap-3 rounded-lg border border-[#9FEAD5]/20 bg-[#091B28]/75 p-4 sm:grid-cols-12 sm:items-center">
        <div className="flex flex-wrap gap-2 font-mono text-xs sm:col-span-5">
          <span className="rounded bg-[#102B36] px-2 py-1 text-[#9FEAD5]">
            low = {currentStep.low}
          </span>
          <span className="rounded bg-[#102B36] px-2 py-1 text-[#F2F8F8]">
            mid = {currentStep.mid} ({currentStep.value})
          </span>
          <span className="rounded bg-[#102B36] px-2 py-1 text-[#9FEAD5]">
            high = {currentStep.high}
          </span>
          <span className="rounded border border-[#F3CB9F]/35 bg-[#F3CB9F]/15 px-2 py-1 text-[#F3CB9F]">
            {currentStep.boundaryUpdate}
          </span>
        </div>

        <p className="text-xs leading-relaxed text-[#F2F8F8]/90 sm:col-span-7 sm:text-sm">
          {currentStep.comparisonExplanation}
        </p>
      </div>

      {/* Previous / Next / Replay Controls */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
            disabled={stepIndex === 0}
            className="inline-flex items-center gap-1 rounded-lg border border-[#9FEAD5]/25 bg-[#091B28]/70 px-3.5 py-2 text-xs font-medium text-[#F2F8F8] transition-colors hover:border-[#9FEAD5] disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Previous
          </button>

          <button
            type="button"
            onClick={() =>
              setStepIndex((prev) => Math.min(steps.length - 1, prev + 1))
            }
            disabled={isAtEnd}
            className="inline-flex items-center gap-1 rounded-lg bg-[#9FEAD5] px-4 py-2 text-xs font-semibold text-[#091B28] transition-colors hover:bg-[#b6f2e1] disabled:opacity-40"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setStepIndex(0)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#9FEAD5]/25 bg-[#091B28]/70 px-3.5 py-2 text-xs font-medium text-[#F2F8F8] transition-colors hover:border-[#9FEAD5]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Replay
          </button>
        </div>

        <span className="font-mono text-xs text-[#F2F8F8]/60">
          Target {PRACTICE_TARGET} · Step {stepIndex + 1} of {steps.length}
        </span>
      </div>
    </motion.section>
  );
}
