import { History, Keyboard, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { formatDisplayString, HistoryEntry } from '../utils/calculatorEngine';

interface CalculationTapeProps {
  history: HistoryEntry[];
  memory: number | null;
  onRecallEntry: (entry: HistoryEntry, recallType: 'result' | 'expression') => void;
  onClearHistory: () => void;
  onRecallMemory: () => void;
  onClearMemory: () => void;
}

const KEYBOARD_SHORTCUTS = [
  { keys: '0–9, .', action: 'Enter numbers and decimal point' },
  { keys: '+  -  *  /', action: 'Arithmetic operators' },
  { keys: 'Enter or =', action: 'Evaluate expression' },
  { keys: 'Backspace', action: 'Delete last digit or symbol' },
  { keys: 'Esc', action: 'All clear (AC)' },
  { keys: '(  )', action: 'Parentheses grouping' },
  { keys: '^', action: 'Exponentiation (xʸ)' },
  { keys: '%', action: 'Percentage' },
  { keys: 'p', action: 'Insert Pi (π)' },
  { keys: 's / c / t', action: 'Sine, cosine, tangent (Scientific)' },
  { keys: 'r / l', action: 'Square root, natural log (Scientific)' },
];

export function CalculationTape({
  history,
  memory,
  onRecallEntry,
  onClearHistory,
  onRecallMemory,
  onClearMemory,
}: CalculationTapeProps) {
  const [activeTab, setActiveTab] = useState<'history' | 'shortcuts'>('history');

  return (
    <aside className="flex h-full flex-col rounded-2xl border border-[#DCDCD6] bg-white p-5 dark:border-[#252830] dark:bg-[#16181D]">
      {/* Segmented Panel Header */}
      <div className="mb-4 flex items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Side panel view"
          className="flex items-center gap-1 rounded-lg bg-[#EFEFEA] p-1 dark:bg-[#1E2128]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'history'}
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C] ${
              activeTab === 'history'
                ? 'bg-white text-zinc-900 shadow-xs dark:bg-[#2A2E38] dark:text-zinc-50'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            <span>Tape</span>
            {history.length > 0 && (
              <span className="font-mono-tabular text-[11px] text-zinc-400 dark:text-zinc-500">
                {history.length}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'shortcuts'}
            onClick={() => setActiveTab('shortcuts')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C] ${
              activeTab === 'shortcuts'
                ? 'bg-white text-zinc-900 shadow-xs dark:bg-[#2A2E38] dark:text-zinc-50'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <Keyboard className="h-3.5 w-3.5" />
            <span>Keys</span>
          </button>
        </div>

        {activeTab === 'history' && history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C] dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-100 whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {/* Active Tab Content */}
      {activeTab === 'history' ? (
        <div className="flex flex-1 flex-col overflow-hidden">
          {memory !== null && (
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-zinc-200 pb-3 dark:border-zinc-800">
              <div className="min-w-0">
                <div className="text-xs text-zinc-500 dark:text-zinc-400">Memory Register</div>
                <div className="font-mono-tabular truncate text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  {formatDisplayString(String(memory))}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={onRecallMemory}
                  className="rounded-md px-2.5 py-1 text-xs font-medium text-[#EA580C] hover:bg-[#EA580C]/10 dark:text-[#FB923C]"
                >
                  Recall
                </button>
                <button
                  type="button"
                  onClick={onClearMemory}
                  className="rounded-md px-2 py-1 text-xs font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-200"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {history.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
              <RotateCcw className="mb-3 h-6 w-6 text-zinc-300 dark:text-zinc-600" />
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                No calculations recorded
              </p>
              <p className="mt-1 max-w-[22ch] text-xs text-zinc-500 dark:text-zinc-400">
                Completed evaluations appear here for one-click recall.
              </p>
            </div>
          ) : (
            <div className="flex-1 space-y-0 divide-y divide-zinc-100 overflow-y-auto pr-1 dark:divide-zinc-800/80 max-h-[430px]">
              {history.map((entry) => (
                <div
                  key={entry.id}
                  className="group py-3 transition-colors first:pt-1"
                >
                  <button
                    type="button"
                    onClick={() => onRecallEntry(entry, 'expression')}
                    title="Reload expression"
                    className="font-mono-tabular block w-full truncate text-right text-xs text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                  >
                    {entry.expression} =
                  </button>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                      {new Date(entry.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRecallEntry(entry, 'result')}
                      title="Use this result"
                      className="font-mono-tabular truncate text-right text-lg font-semibold text-zinc-900 transition-colors hover:text-[#EA580C] dark:text-zinc-100 dark:hover:text-[#FB923C]"
                    >
                      {formatDisplayString(entry.result)}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto">
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {KEYBOARD_SHORTCUTS.map((item) => (
              <div
                key={item.keys}
                className="flex items-center justify-between gap-3 py-2.5 text-xs"
              >
                <span className="text-zinc-600 dark:text-zinc-300">{item.action}</span>
                <kbd className="font-mono-tabular shrink-0 rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-[11px] font-medium text-zinc-800 dark:border-zinc-700 dark:bg-[#1E2128] dark:text-zinc-200">
                  {item.keys}
                </kbd>
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
