import { motion, useReducedMotion } from 'framer-motion';
import { Target } from 'lucide-react';
import { PRACTICE_ARRAY, PRACTICE_TARGET, VisualCue } from '../../shared/types';

interface ArrayVisualiserProps {
  visualCue: VisualCue;
  solutionUnlocked: boolean;
}

export function ArrayVisualiser({
  visualCue,
  solutionUnlocked,
}: ArrayVisualiserProps) {
  const prefersReducedMotion = useReducedMotion();
  const eliminatedSet = new Set(visualCue.eliminatedIndices);

  return (
    <section
      aria-label="Practice Array and Target"
      className="rounded-xl border border-[#9FEAD5]/20 bg-[#102B36] p-4 sm:p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <span className="font-display text-sm font-semibold text-[#F2F8F8]">
            Practice Array
          </span>
          <span className="rounded-md border border-[#9FEAD5]/20 bg-[#091B28]/70 px-2 py-0.5 font-mono text-[11px] text-[#F2F8F8]/75">
            zero-based [0..8]
          </span>
        </div>

        <div className="inline-flex items-center gap-2 rounded-lg border border-[#F3CB9F]/40 bg-[#F3CB9F]/15 px-3 py-1">
          <Target className="h-3.5 w-3.5 text-[#F3CB9F]" />
          <span className="text-xs font-medium text-[#F2F8F8]">Target:</span>
          <span className="font-mono text-sm font-bold text-[#F3CB9F]">
            {PRACTICE_TARGET}
          </span>
        </div>
      </div>

      {/* Responsive 9-element array grid with zero horizontal scroll on mobile */}
      <div className="grid grid-cols-9 gap-1 sm:gap-2">
        {PRACTICE_ARRAY.map((value, idx) => {
          const isEliminated = eliminatedSet.has(idx);
          const isLow = visualCue.low === idx;
          const isHigh = visualCue.high === idx;
          const isMid = visualCue.mid === idx;
          const isFoundRevealed = solutionUnlocked && idx === 5;

          return (
            <div key={idx} className="flex flex-col items-center">
              {/* Top pointer badges */}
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

              {/* Array cell */}
              <motion.div
                animate={
                  prefersReducedMotion
                    ? undefined
                    : {
                        opacity: isEliminated ? 0.3 : 1,
                        scale: isMid || isFoundRevealed ? 1.04 : 1,
                      }
                }
                transition={{ duration: 0.25 }}
                className={`flex h-10 w-full items-center justify-center rounded-lg border font-mono text-xs font-semibold transition-colors sm:h-12 sm:text-sm ${
                  isFoundRevealed
                    ? 'border-[#F3CB9F] bg-[#F3CB9F] text-[#091B28]'
                    : isMid
                      ? 'border-[#9FEAD5] bg-[#9FEAD5]/25 text-[#9FEAD5]'
                      : isEliminated
                        ? 'border-[#9FEAD5]/10 bg-[#091B28]/40 text-[#F2F8F8]/35 line-through'
                        : 'border-[#9FEAD5]/25 bg-[#091B28]/75 text-[#F2F8F8]'
                }`}
              >
                {value}
              </motion.div>

              {/* Zero-based index below every element */}
              <span className="mt-1 font-mono text-[10px] text-[#F2F8F8]/65 sm:text-[11px]">
                {idx}
              </span>
            </div>
          );
        })}
      </div>

      {/* Legend + stage note */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#9FEAD5]/12 pt-2.5 text-[11px] text-[#F2F8F8]/70">
        <span>
          {visualCue.stage === 'initial' &&
            'Initial bounds: low = 0, high = 8. Include low, high, mid, value, boundary updates, final index, and inspections.'}
          {visualCue.stage === 'hint_1' &&
            'Hint 1 cue: First midpoint at index 4 (value 23).'}
          {visualCue.stage === 'hint_2' &&
            'Hint 2 cue: Left half [0..4] eliminated; inspecting [5..8] with mid = 6 (value 38).'}
          {visualCue.stage === 'revealed' &&
            'Solution unlocked: Target 31 found at index 5.'}
        </span>
        <span className="font-mono text-[10px] text-[#9FEAD5]/80">
          L=low · M=mid · H=high
        </span>
      </div>
    </section>
  );
}
