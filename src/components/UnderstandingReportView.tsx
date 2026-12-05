import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Award,
  Check,
  Compass,
  Copy,
  Fingerprint,
  Quote,
  RotateCcw,
} from 'lucide-react';
import { FingerprintStatus, UnderstandingReport } from '../../shared/types';

interface UnderstandingReportViewProps {
  report: UnderstandingReport;
  onStartNewRun: () => void;
  isBusy: boolean;
}

const FINGERPRINT_ROWS: Array<{
  key: keyof UnderstandingReport['reasoningFingerprint'];
  label: string;
}> = [
  { key: 'sortedArrayUnderstanding', label: 'Sorted array understanding' },
  { key: 'midpointCalculation', label: 'Midpoint calculation' },
  { key: 'searchDirection', label: 'Search direction' },
  { key: 'boundaryUpdates', label: 'Boundary updates' },
  { key: 'terminationReasoning', label: 'Termination reasoning' },
];

function StatusPill({ status }: { status: FingerprintStatus }) {
  const styles =
    status === 'Demonstrated'
      ? 'border-[#9FEAD5]/40 bg-[#9FEAD5]/15 text-[#9FEAD5]'
      : status === 'Needs Practice'
        ? 'border-[#F3CB9F]/40 bg-[#F3CB9F]/15 text-[#F3CB9F]'
        : 'border-[#F2F8F8]/15 bg-[#091B28]/60 text-[#F2F8F8]/55';

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2.5 py-0.5 font-mono text-[11px] font-medium ${styles}`}
    >
      {status}
    </span>
  );
}

export function UnderstandingReportView({
  report,
  onStartNewRun,
  isBusy,
}: UnderstandingReportViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const [copied, setCopied] = useState(false);

  const labelBadgeStyle =
    report.label === 'Demonstrated Understanding'
      ? 'bg-[#9FEAD5] text-[#091B28] border-[#9FEAD5]'
      : report.label === 'Developing'
        ? 'bg-[#9FEAD5]/20 text-[#9FEAD5] border-[#9FEAD5]/45'
        : 'bg-[#F3CB9F]/20 text-[#F3CB9F] border-[#F3CB9F]/45';

  const handleCopySummary = async () => {
    const lines = [
      `ThinkPath Binary Search Summary`,
      `Understanding: ${report.label}`,
      `Reason: ${report.evidenceExplanation}`,
      report.evidenceQuote ? `Evidence: "${report.evidenceQuote}"` : '',
      `Next Step: ${report.nextStepRecommendation}`,
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  return (
    <motion.section
      aria-label="Personalized Summary"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="rounded-xl border border-[#9FEAD5]/25 bg-[#102B36] p-5 sm:p-6"
    >
      {/* Header + Official Understanding Label */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#9FEAD5]/15 pb-4">
        <div>
          <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#9FEAD5]">
            <Award className="h-4 w-4" />
            Personalized Summary
          </div>
          <h2 className="font-display text-2xl font-bold text-[#F2F8F8]">
            Session Assessment
          </h2>
        </div>

        <span
          className={`inline-flex items-center rounded-lg border px-3.5 py-2 font-display text-sm font-semibold ${labelBadgeStyle}`}
        >
          {report.label}
        </span>
      </div>

      {/* Short Reason Grounded in Learner's Attempt */}
      <div className="mt-4">
        <p className="text-sm leading-relaxed text-[#F2F8F8]/90">
          {report.evidenceExplanation}
        </p>

        {report.evidenceQuote && (
          <div className="mt-3 flex items-start gap-2.5 rounded-lg border border-[#9FEAD5]/15 bg-[#091B28]/60 px-3.5 py-2.5 text-xs text-[#F2F8F8]/80">
            <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9FEAD5]" />
            <span className="italic">&ldquo;{report.evidenceQuote}&rdquo;</span>
          </div>
        )}
      </div>

      {/* Reasoning Fingerprint */}
      <div className="mt-5 border-t border-[#9FEAD5]/12 pt-4">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#9FEAD5]">
          <Fingerprint className="h-4 w-4" />
          Reasoning Fingerprint
        </div>
        <div className="divide-y divide-[#9FEAD5]/10 rounded-lg border border-[#9FEAD5]/15 bg-[#091B28]/50">
          {FINGERPRINT_ROWS.map((row) => (
            <div
              key={row.key}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
            >
              <span className="text-xs font-medium text-[#F2F8F8]/90">
                {row.label}
              </span>
              <StatusPill status={report.reasoningFingerprint[row.key]} />
            </div>
          ))}
        </div>
      </div>

      {/* Exactly One Actionable Next Step */}
      <div className="mt-5 rounded-lg border border-[#F3CB9F]/30 bg-[#F3CB9F]/10 p-4">
        <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F3CB9F]">
          <Compass className="h-3.5 w-3.5" />
          Next Step
        </div>
        <p className="text-sm leading-relaxed text-[#F2F8F8]">
          {report.nextStepRecommendation}
        </p>
      </div>

      {/* Copy My Summary + Prominent Start New Run */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => void handleCopySummary()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#9FEAD5]/25 bg-[#091B28]/70 px-4 py-2.5 text-xs font-medium text-[#F2F8F8] transition-colors hover:border-[#9FEAD5]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#9FEAD5]" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copy My Summary
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onStartNewRun}
          disabled={isBusy}
          className="inline-flex items-center gap-2 rounded-lg bg-[#9FEAD5] px-5 py-2.5 text-sm font-semibold text-[#091B28] transition-colors hover:bg-[#b6f2e1] disabled:opacity-50"
        >
          <RotateCcw className="h-4 w-4" />
          Start New Run
        </button>
      </div>
    </motion.section>
  );
}
