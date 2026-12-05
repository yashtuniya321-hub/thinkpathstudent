import { motion } from 'framer-motion';
import { BookOpen, Calculator, CheckCircle2, HelpCircle, RotateCcw } from 'lucide-react';
import { OFFICIAL_CONCEPT_CARD } from '../../shared/conceptCard';
import { SessionState } from '../../shared/types';

interface WorkspaceSidebarProps {
  state: SessionState;
  onStartNewRun: () => void;
  isBusy: boolean;
}

export function WorkspaceSidebar({
  state,
  onStartNewRun,
  isBusy,
}: WorkspaceSidebarProps) {
  const progressPercent = Math.min(
    100,
    Math.round((state.turnsUsed / state.maxTurns) * 100)
  );

  return (
    <aside className="flex flex-col gap-5 rounded-xl border border-[#102A23]/12 bg-white p-5">
      {/* Objective */}
      <div>
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#246B53]">
          <BookOpen className="h-3.5 w-3.5" />
          Learning Objective
        </div>
        <h2 className="font-display text-lg font-semibold text-[#102A23]">
          {OFFICIAL_CONCEPT_CARD.title}
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[#17221E]/80">
          {OFFICIAL_CONCEPT_CARD.objective}
        </p>
      </div>

      {/* Midpoint Formula */}
      <div className="rounded-lg border border-[#246B53]/20 bg-[#DDECE2]/45 p-3.5">
        <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#102A23]">
          <Calculator className="h-3.5 w-3.5 text-[#246B53]" />
          Midpoint Formula
        </div>
        <code className="block font-mono text-sm font-semibold text-[#102A23]">
          {OFFICIAL_CONCEPT_CARD.midpointFormulaDisplay}
        </code>
      </div>

      {/* Official Concept Card Notes */}
      <div className="border-t border-[#102A23]/10 pt-4">
        <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#102A23]">
          Concept Card Notes
        </h3>
        <p className="mb-2 rounded-md bg-[#F6F5F0] px-2.5 py-1.5 text-xs font-medium text-[#102A23]">
          Precondition: {OFFICIAL_CONCEPT_CARD.precondition}
        </p>
        <ul className="space-y-2 text-xs leading-relaxed text-[#17221E]/80">
          {OFFICIAL_CONCEPT_CARD.rules.map((rule, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="mt-0.5 font-mono text-[10px] font-semibold text-[#246B53]">
                0{idx + 1}
              </span>
              <span>{rule}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Session Counters & Progress */}
      <div className="border-t border-[#102A23]/10 pt-4">
        <div className="mb-3 flex items-center justify-between text-xs font-semibold text-[#102A23]">
          <span>Session Progress</span>
          <span className="font-mono text-[#246B53]">
            {state.status === 'completed' ? 'Complete' : `Turn ${state.turnsUsed}/${state.maxTurns}`}
          </span>
        </div>

        {/* Animated progress bar */}
        <div className="h-2 w-full overflow-hidden rounded-full bg-[#F6F5F0]">
          <motion.div
            className="h-full rounded-full bg-[#246B53]"
            initial={false}
            animate={{
              width: `${state.status === 'completed' ? 100 : progressPercent}%`,
            }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-lg border border-[#102A23]/10 bg-[#F6F5F0] p-2.5">
            <div className="text-[11px] text-[#17221E]/65">Attempts</div>
            <div className="mt-0.5 font-mono text-base font-semibold text-[#102A23]">
              {state.turnsUsed} / {state.maxTurns}
            </div>
          </div>

          <div className="rounded-lg border border-[#102A23]/10 bg-[#F6F5F0] p-2.5">
            <div className="text-[11px] text-[#17221E]/65">Hints Used</div>
            <div className="mt-0.5 font-mono text-base font-semibold text-[#102A23]">
              {state.hintsUsed} / {state.maxHints}
            </div>
          </div>
        </div>

        <div className="mt-2.5 flex items-center justify-between rounded-lg border border-[#102A23]/10 bg-[#F6F5F0] px-3 py-2 text-xs">
          <span className="inline-flex items-center gap-1.5 text-[#17221E]/75">
            <HelpCircle className="h-3.5 w-3.5 text-[#246B53]" />
            Neutral Clarification
          </span>
          <span className="font-mono font-medium text-[#102A23]">
            {state.clarificationUsed ? '1 / 1 used' : '0 / 1'}
          </span>
        </div>

        {state.status === 'completed' && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#246B53]/30 bg-[#DDECE2]/60 px-3 py-2 text-xs font-medium text-[#102A23]">
            <CheckCircle2 className="h-4 w-4 text-[#246B53]" />
            Session concluded
          </div>
        )}
      </div>

      {/* Start New Run button */}
      <button
        type="button"
        onClick={onStartNewRun}
        disabled={isBusy}
        className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#102A23]/15 bg-white px-4 py-2.5 text-xs font-semibold text-[#102A23] transition-colors hover:border-[#246B53] hover:bg-[#DDECE2]/40 disabled:opacity-50"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Start New Run
      </button>
    </aside>
  );
}
