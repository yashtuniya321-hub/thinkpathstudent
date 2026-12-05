import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { BookOpen, Calculator, Lock, X } from 'lucide-react';
import { OFFICIAL_CONCEPT_CARD } from '../../shared/conceptCard';

interface ConceptCardDrawerProps {
  open: boolean;
  onClose: () => void;
  solutionUnlocked?: boolean;
}

export function ConceptCardDrawer({
  open,
  onClose,
  solutionUnlocked = false,
}: ConceptCardDrawerProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Official Concept Card"
        >
          {/* Backdrop */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#091B28]/75 backdrop-blur-xs"
          />

          {/* Drawer panel */}
          <motion.aside
            initial={prefersReducedMotion ? false : { x: '100%' }}
            animate={{ x: 0 }}
            exit={prefersReducedMotion ? undefined : { x: '100%' }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="relative z-10 flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-[#9FEAD5]/18 bg-[#102B36] p-6 text-[#F2F8F8] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#9FEAD5]/15 pb-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#9FEAD5]">
                <BookOpen className="h-4 w-4" />
                Official Concept Card
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Concept Card"
                className="rounded-lg border border-[#9FEAD5]/20 bg-[#091B28]/60 p-1.5 text-[#F2F8F8]/80 transition-colors hover:border-[#9FEAD5] hover:text-[#F2F8F8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold text-[#F2F8F8]">
                  {OFFICIAL_CONCEPT_CARD.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#F2F8F8]/80">
                  {OFFICIAL_CONCEPT_CARD.objective}
                </p>
              </div>

              <div className="rounded-lg border border-[#9FEAD5]/25 bg-[#091B28]/70 p-4">
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#9FEAD5]">
                  <Calculator className="h-3.5 w-3.5" />
                  Midpoint Formula
                </div>
                <code className="block font-mono text-sm font-semibold text-[#F2F8F8]">
                  {OFFICIAL_CONCEPT_CARD.midpointFormulaDisplay}
                </code>
              </div>

              <div className="rounded-lg border border-[#F3CB9F]/25 bg-[#091B28]/50 px-3.5 py-2.5 text-xs font-medium text-[#F3CB9F]">
                Precondition: {OFFICIAL_CONCEPT_CARD.precondition}
              </div>

              <div>
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#9FEAD5]">
                  Core Rules
                </h3>
                <ul className="space-y-2.5 text-xs leading-relaxed text-[#F2F8F8]/85">
                  {OFFICIAL_CONCEPT_CARD.rules.map((rule, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="mt-0.5 font-mono text-[11px] font-semibold text-[#9FEAD5]">
                        0{idx + 1}
                      </span>
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Worked trace gate notice */}
              <div className="rounded-lg border border-[#9FEAD5]/15 bg-[#091B28]/60 p-3.5 text-xs text-[#F2F8F8]/75">
                <div className="mb-1 flex items-center gap-1.5 font-semibold text-[#F2F8F8]">
                  <Lock className="h-3.5 w-3.5 text-[#F3CB9F]" />
                  Worked Trace
                </div>
                {solutionUnlocked ? (
                  <p>
                    The worked solution is now unlocked in the Search Replay
                    panel below.
                  </p>
                ) : (
                  <p>
                    The worked trace remains locked until you complete the
                    problem or choose Show Solution.
                  </p>
                )}
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
