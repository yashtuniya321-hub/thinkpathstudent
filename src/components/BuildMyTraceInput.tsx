import { Plus, Trash2 } from 'lucide-react';

export interface TraceRow {
  low: string;
  high: string;
  mid: string;
  value: string;
  boundaryUpdate: string;
}

export interface TraceDraft {
  rows: TraceRow[];
  finalIndex: string;
  inspections: string;
}

export function createEmptyTraceDraft(): TraceDraft {
  return {
    rows: [{ low: '', high: '', mid: '', value: '', boundaryUpdate: '' }],
    finalIndex: '',
    inspections: '',
  };
}

export function formatTraceAsLearnerMessage(draft: TraceDraft): string {
  const nonEmptyRows = draft.rows.filter(
    (r) =>
      r.low.trim() ||
      r.high.trim() ||
      r.mid.trim() ||
      r.value.trim() ||
      r.boundaryUpdate.trim()
  );

  if (
    nonEmptyRows.length === 0 &&
    !draft.finalIndex.trim() &&
    !draft.inspections.trim()
  ) {
    return '';
  }

  const lines = nonEmptyRows.map(
    (r, i) =>
      `Step ${i + 1}: low=${r.low.trim() || '?'}, high=${r.high.trim() || '?'}, mid=${r.mid.trim() || '?'}, value=${r.value.trim() || '?'}, boundary update: ${r.boundaryUpdate.trim() || '?'}`
  );
  if (draft.finalIndex.trim()) {
    lines.push(`Final index: ${draft.finalIndex.trim()}`);
  }
  if (draft.inspections.trim()) {
    lines.push(`Inspections: ${draft.inspections.trim()}`);
  }
  return lines.join('\n');
}

interface BuildMyTraceInputProps {
  draft: TraceDraft;
  onChange: (next: TraceDraft) => void;
  disabled?: boolean;
}

export function BuildMyTraceInput({
  draft,
  onChange,
  disabled = false,
}: BuildMyTraceInputProps) {
  const updateRow = (idx: number, field: keyof TraceRow, val: string) => {
    const nextRows = draft.rows.map((row, i) =>
      i === idx ? { ...row, [field]: val } : row
    );
    onChange({ ...draft, rows: nextRows });
  };

  const addRow = () => {
    onChange({
      ...draft,
      rows: [
        ...draft.rows,
        { low: '', high: '', mid: '', value: '', boundaryUpdate: '' },
      ],
    });
  };

  const removeRow = (idx: number) => {
    if (draft.rows.length <= 1) return;
    onChange({
      ...draft,
      rows: draft.rows.filter((_, i) => i !== idx),
    });
  };

  return (
    <div className="space-y-3 rounded-lg border border-[#9FEAD5]/20 bg-[#091B28]/60 p-3.5">
      <div className="space-y-2.5">
        {draft.rows.map((row, idx) => (
          <div
            key={idx}
            className="grid grid-cols-2 gap-2 rounded-md border border-[#9FEAD5]/12 bg-[#102B36]/70 p-2.5 sm:grid-cols-6"
          >
            <input
              type="text"
              aria-label={`Step ${idx + 1} low`}
              placeholder="low"
              value={row.low}
              onChange={(e) => updateRow(idx, 'low', e.target.value)}
              disabled={disabled}
              className="rounded border border-[#9FEAD5]/20 bg-[#091B28] px-2 py-1.5 font-mono text-xs text-[#F2F8F8] placeholder:text-[#F2F8F8]/35 focus:border-[#9FEAD5] focus:outline-none"
            />
            <input
              type="text"
              aria-label={`Step ${idx + 1} high`}
              placeholder="high"
              value={row.high}
              onChange={(e) => updateRow(idx, 'high', e.target.value)}
              disabled={disabled}
              className="rounded border border-[#9FEAD5]/20 bg-[#091B28] px-2 py-1.5 font-mono text-xs text-[#F2F8F8] placeholder:text-[#F2F8F8]/35 focus:border-[#9FEAD5] focus:outline-none"
            />
            <input
              type="text"
              aria-label={`Step ${idx + 1} mid`}
              placeholder="mid"
              value={row.mid}
              onChange={(e) => updateRow(idx, 'mid', e.target.value)}
              disabled={disabled}
              className="rounded border border-[#9FEAD5]/20 bg-[#091B28] px-2 py-1.5 font-mono text-xs text-[#F2F8F8] placeholder:text-[#F2F8F8]/35 focus:border-[#9FEAD5] focus:outline-none"
            />
            <input
              type="text"
              aria-label={`Step ${idx + 1} value`}
              placeholder="value"
              value={row.value}
              onChange={(e) => updateRow(idx, 'value', e.target.value)}
              disabled={disabled}
              className="rounded border border-[#9FEAD5]/20 bg-[#091B28] px-2 py-1.5 font-mono text-xs text-[#F2F8F8] placeholder:text-[#F2F8F8]/35 focus:border-[#9FEAD5] focus:outline-none"
            />
            <div className="col-span-2 flex items-center gap-1.5">
              <input
                type="text"
                aria-label={`Step ${idx + 1} boundary update`}
                placeholder="boundary update (e.g. low = 5)"
                value={row.boundaryUpdate}
                onChange={(e) =>
                  updateRow(idx, 'boundaryUpdate', e.target.value)
                }
                disabled={disabled}
                className="w-full rounded border border-[#9FEAD5]/20 bg-[#091B28] px-2 py-1.5 font-mono text-xs text-[#F2F8F8] placeholder:text-[#F2F8F8]/35 focus:border-[#9FEAD5] focus:outline-none"
              />
              {draft.rows.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeRow(idx)}
                  disabled={disabled}
                  aria-label={`Remove row ${idx + 1}`}
                  className="rounded p-1 text-[#F2F8F8]/50 hover:text-[#F3CB9F]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={addRow}
          disabled={disabled || draft.rows.length >= 6}
          className="inline-flex items-center gap-1 rounded-md border border-[#9FEAD5]/25 bg-[#102B36] px-2.5 py-1.5 text-xs font-medium text-[#9FEAD5] transition-colors hover:border-[#9FEAD5] disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" />
          Add row
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            aria-label="Final index"
            placeholder="Final index"
            value={draft.finalIndex}
            onChange={(e) =>
              onChange({ ...draft, finalIndex: e.target.value })
            }
            disabled={disabled}
            className="w-28 rounded border border-[#9FEAD5]/20 bg-[#091B28] px-2.5 py-1.5 font-mono text-xs text-[#F2F8F8] placeholder:text-[#F2F8F8]/40 focus:border-[#9FEAD5] focus:outline-none"
          />
          <input
            type="text"
            aria-label="Number of inspections"
            placeholder="Inspections"
            value={draft.inspections}
            onChange={(e) =>
              onChange({ ...draft, inspections: e.target.value })
            }
            disabled={disabled}
            className="w-28 rounded border border-[#9FEAD5]/20 bg-[#091B28] px-2.5 py-1.5 font-mono text-xs text-[#F2F8F8] placeholder:text-[#F2F8F8]/40 focus:border-[#9FEAD5] focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
