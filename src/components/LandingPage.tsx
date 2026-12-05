import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, BookOpen, Sparkles } from 'lucide-react';
import { ThinkPathLogo } from './ThinkPathLogo';

interface LandingPageProps {
  onStartPractice: () => void;
  onOpenConceptCard: () => void;
}

// Abstract preview sequence unrelated to the official practice problem
const PREVIEW_ARRAY = [12, 18, 24, 30, 36, 42, 48];
const EXAMPLE_HINT_FULL =
  'Before picking an element, confirm the search bounds and ask how the midpoint divides the range in half.';

export function LandingPage({
  onStartPractice,
  onOpenConceptCard,
}: LandingPageProps) {
  const prefersReducedMotion = useReducedMotion();
  const [hintChars, setHintChars] = useState(
    prefersReducedMotion ? EXAMPLE_HINT_FULL.length : 0
  );
  const [bracketRight, setBracketRight] = useState(false);

  // Progressive example tutor hint (no midpoint, boundary updates, or final answer revealed)
  useEffect(() => {
    if (prefersReducedMotion) {
      setHintChars(EXAMPLE_HINT_FULL.length);
      return;
    }
    if (hintChars >= EXAMPLE_HINT_FULL.length) return;
    const timer = setTimeout(() => {
      setHintChars((c) => Math.min(c + 2, EXAMPLE_HINT_FULL.length));
    }, 32);
    return () => clearTimeout(timer);
  }, [hintChars, prefersReducedMotion]);

  // Subtle range bracket animation on preview
  useEffect(() => {
    if (prefersReducedMotion) return;
    const interval = setInterval(() => {
      setBracketRight((prev) => !prev);
    }, 2800);
    return () => clearInterval(interval);
  }, [prefersReducedMotion]);

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#091B28] text-[#F2F8F8]">
      {/* Looping aurora made from translucent teal ribbons, slow gradients, and sparse particles */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className={`absolute -left-24 -top-24 h-[460px] w-[620px] rounded-full bg-gradient-to-br from-[#102B36]/80 via-[#9FEAD5]/12 to-transparent blur-3xl ${
            prefersReducedMotion ? '' : 'aurora-ribbon-1'
          }`}
        />
        <div
          className={`absolute -right-24 top-1/4 h-[480px] w-[620px] rounded-full bg-gradient-to-tl from-[#102B36]/90 via-[#9FEAD5]/10 to-[#F3CB9F]/8 blur-3xl ${
            prefersReducedMotion ? '' : 'aurora-ribbon-2'
          }`}
        />
        {/* Sparse particles */}
        <svg className="h-full w-full opacity-35" xmlns="http://www.w3.org/2000/svg">
          <circle cx="14%" cy="22%" r="1.5" fill="#9FEAD5" />
          <circle cx="28%" cy="76%" r="1.2" fill="#9FEAD5" fillOpacity="0.6" />
          <circle cx="66%" cy="18%" r="1.5" fill="#F3CB9F" fillOpacity="0.7" />
          <circle cx="84%" cy="68%" r="1.4" fill="#9FEAD5" />
          <circle cx="48%" cy="86%" r="1.2" fill="#F2F8F8" fillOpacity="0.5" />
        </svg>
      </div>

      {/* Minimal Navigation */}
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <ThinkPathLogo />
        <nav className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenConceptCard}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#9FEAD5]/25 bg-[#102B36]/80 px-3.5 py-2 text-xs font-medium text-[#F2F8F8] transition-colors hover:border-[#9FEAD5] hover:bg-[#102B36]"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#9FEAD5]" />
            Concept Card
          </button>
        </nav>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 mx-auto max-w-6xl px-5 pb-20 pt-8 sm:px-8 sm:pt-14">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Copy */}
          <motion.div
            className="lg:col-span-6"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
          >
            <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#9FEAD5]/25 bg-[#102B36] px-3 py-1 text-xs font-medium tracking-wide text-[#9FEAD5]">
              Teach, don&apos;t tell
            </p>

            <h1 className="font-display text-4xl font-bold leading-[1.08] text-[#F2F8F8] sm:text-5xl lg:text-[54px]">
              Find the next step.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#F2F8F8]/80 sm:text-lg">
              Practice Binary Search with a tutor that guides you through your
              own reasoning.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onStartPractice}
                className="group inline-flex items-center gap-2.5 rounded-lg bg-[#9FEAD5] px-6 py-3.5 text-sm font-semibold text-[#091B28] shadow-sm transition-colors hover:bg-[#b6f2e1] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9FEAD5] focus-visible:ring-offset-2 focus-visible:ring-offset-[#091B28]"
              >
                Start practice
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </button>

              <button
                type="button"
                onClick={onOpenConceptCard}
                className="inline-flex items-center gap-2 rounded-lg border border-[#9FEAD5]/25 bg-[#102B36]/70 px-5 py-3.5 text-sm font-medium text-[#F2F8F8] transition-colors hover:border-[#9FEAD5]"
              >
                Concept Card
              </button>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-5 border-t border-[#9FEAD5]/12 pt-6 text-xs text-[#F2F8F8]/65">
              <span>No account required</span>
              <span>·</span>
              <span>3 guided turns</span>
              <span>·</span>
              <span>Interactive Search Replay</span>
            </div>
          </motion.div>

          {/* Right Subtle Floating Binary Search Preview */}
          <motion.div
            className="lg:col-span-6"
            animate={
              prefersReducedMotion
                ? undefined
                : { y: [0, -6, 0] }
            }
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
          >
            <div className="rounded-xl border border-[#9FEAD5]/20 bg-[#102B36]/90 p-5 shadow-xl sm:p-6">
              <div className="mb-4 flex items-center justify-between border-b border-[#9FEAD5]/12 pb-3">
                <span className="font-display text-xs font-semibold uppercase tracking-wider text-[#9FEAD5]">
                  Binary Search Preview
                </span>
                <span className="rounded-md border border-[#F3CB9F]/35 bg-[#F3CB9F]/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#F3CB9F]">
                  Target: 42
                </span>
              </div>

              {/* Animated Range Bracket + Array */}
              <div className="relative pt-2">
                <div className="grid grid-cols-7 gap-2">
                  {PREVIEW_ARRAY.map((val, idx) => {
                    const inActive = bracketRight ? idx >= 4 : idx >= 0 && idx <= 6;
                    const isTarget = val === 42;
                    return (
                      <div key={val} className="flex flex-col items-center">
                        <div
                          className={`flex h-11 w-full items-center justify-center rounded-lg border font-mono text-xs font-semibold transition-all duration-500 sm:text-sm ${
                            isTarget
                              ? 'border-[#F3CB9F] bg-[#F3CB9F]/20 text-[#F3CB9F]'
                              : inActive
                                ? 'border-[#9FEAD5]/45 bg-[#091B28]/80 text-[#F2F8F8]'
                                : 'border-[#9FEAD5]/10 bg-[#091B28]/40 text-[#F2F8F8]/30'
                          }`}
                        >
                          {val}
                        </div>
                        <span className="mt-1 font-mono text-[10px] text-[#F2F8F8]/50">
                          {idx}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Animated Active Search Range Bracket */}
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#091B28]">
                  <motion.div
                    className="h-full rounded-full bg-[#9FEAD5]"
                    animate={
                      prefersReducedMotion
                        ? { width: '100%', x: '0%' }
                        : bracketRight
                          ? { width: '43%', x: '132%' }
                          : { width: '100%', x: '0%' }
                    }
                    transition={{ duration: 0.7, ease: 'easeInOut' }}
                  />
                </div>
              </div>

              {/* Progressive Example Tutor Hint (no midpoint/updates/final answer) */}
              <div className="mt-5 rounded-lg border border-[#9FEAD5]/20 bg-[#091B28]/75 p-4">
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#9FEAD5]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Tutor Guidance Preview
                </div>
                <p className="min-h-[42px] text-xs leading-relaxed text-[#F2F8F8]/85">
                  {EXAMPLE_HINT_FULL.slice(0, hintChars)}
                  {!prefersReducedMotion &&
                    hintChars < EXAMPLE_HINT_FULL.length && (
                      <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-[#9FEAD5] align-middle" />
                    )}
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
