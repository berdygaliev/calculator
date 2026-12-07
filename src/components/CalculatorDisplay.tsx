import { AlertCircle, Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { AngleUnit, CalculatorMode, formatDisplayString, formatExpressionForDisplay } from '../utils/calculatorEngine';

interface CalculatorDisplayProps {
  expression: string;
  displayValue: string;
  livePreview: string | null;
  error: string | null;
  memory: number | null;
  angleUnit: AngleUnit;
  mode: CalculatorMode;
  onToggleAngleUnit: () => void;
  onRecallMemory: () => void;
}

export function CalculatorDisplay({
  expression,
  displayValue,
  livePreview,
  error,
  memory,
  angleUnit,
  mode,
  onToggleAngleUnit,
  onRecallMemory,
}: CalculatorDisplayProps) {
  const [copied, setCopied] = useState(false);

  const formattedMain = error ? error : formatExpressionForDisplay(displayValue);

  // Scale primary display typography smoothly for long numbers
  const length = formattedMain.length;
  const mainSizeClass = error
    ? 'text-xl sm:text-2xl font-medium text-rose-600 dark:text-rose-400'
    : length > 18
      ? 'text-2xl sm:text-3xl'
      : length > 12
        ? 'text-3xl sm:text-4xl'
        : 'text-4xl sm:text-5xl';

  const handleCopy = async () => {
    if (error) return;
    try {
      await navigator.clipboard.writeText(displayValue);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  return (
    <div className="rounded-xl border border-[#DCDCD6] bg-[#EAEAE4] p-4 sm:p-5 dark:border-[#2A2E37] dark:bg-[#13151A]">
      {/* Top Instrument Status Row */}
      <div className="mb-3 flex items-center justify-between gap-4 text-xs text-zinc-500 dark:text-zinc-400">
        <div className="flex items-center gap-3">
          {mode === 'scientific' && (
            <button
              type="button"
              onClick={onToggleAngleUnit}
              className="font-mono-tabular rounded-md border border-[#D2D2CA] bg-white/80 px-2 py-1 text-xs font-medium text-zinc-800 transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C] dark:border-[#323742] dark:bg-[#1E2128] dark:text-zinc-200 dark:hover:bg-[#262A33] whitespace-nowrap shrink-0"
              title="Toggle angle unit (Degrees / Radians)"
            >
              {angleUnit}
            </button>
          )}

          {memory !== null && (
            <button
              type="button"
              onClick={onRecallMemory}
              className="font-mono-tabular flex items-center gap-1.5 text-xs font-medium text-[#EA580C] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C] dark:text-[#FB923C] whitespace-nowrap shrink-0"
              title="Click to recall stored memory value"
            >
              <span>M</span>
              <span aria-hidden="true">·</span>
              <span>{formatDisplayString(String(memory))}</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          disabled={Boolean(error)}
          aria-label={copied ? 'Copied result' : 'Copy result to clipboard'}
          className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-zinc-600 transition-colors hover:bg-black/5 hover:text-zinc-900 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C] dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-100 whitespace-nowrap shrink-0"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="text-emerald-700 dark:text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Expression Line */}
      <div className="mb-1.5 min-h-[1.5rem] overflow-x-auto text-right">
        <span className="font-mono-tabular inline-block whitespace-nowrap text-sm text-zinc-500 dark:text-zinc-400">
          {expression || '\u00A0'}
        </span>
      </div>

      {/* Primary Readout */}
      <div className="flex min-h-[3.25rem] items-center justify-end overflow-x-auto text-right">
        {error ? (
          <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span className={mainSizeClass}>{error}</span>
          </div>
        ) : (
          <output
            aria-live="polite"
            className={`font-mono-tabular block w-full select-all whitespace-nowrap font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 ${mainSizeClass}`}
          >
            {formattedMain}
          </output>
        )}
      </div>

      {/* Live Preview Line */}
      <div className="mt-1.5 min-h-[1.25rem] text-right">
        {livePreview && !error ? (
          <span className="font-mono-tabular text-xs text-zinc-500 dark:text-zinc-400">
            = {formatDisplayString(livePreview)}
          </span>
        ) : (
          <span className="text-xs text-transparent select-none" aria-hidden="true">
            0
          </span>
        )}
      </div>
    </div>
  );
}
