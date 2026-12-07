/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Moon, Sun } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalculationTape } from './components/CalculationTape';
import { CalculatorDisplay } from './components/CalculatorDisplay';
import { Keypad } from './components/Keypad';
import {
  AngleUnit,
  autoBalanceParentheses,
  CalculationError,
  CalculatorMode,
  evaluateExpression,
  formatResult,
  HistoryEntry,
} from './utils/calculatorEngine';

const STORAGE_KEYS = {
  history: 'calibron_history_v1',
  memory: 'calibron_memory_v1',
  mode: 'calibron_mode_v1',
  angleUnit: 'calibron_angle_v1',
  theme: 'calibron_theme_v1',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

const BINARY_OPERATORS = new Set(['+', '−', '×', '÷', '^']);

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = loadFromStorage<'light' | 'dark' | null>(STORAGE_KEYS.theme, null);
    if (saved === 'light' || saved === 'dark') return saved;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  });

  const [mode, setMode] = useState<CalculatorMode>(() =>
    loadFromStorage<CalculatorMode>(STORAGE_KEYS.mode, 'standard')
  );
  const [angleUnit, setAngleUnit] = useState<AngleUnit>(() =>
    loadFromStorage<AngleUnit>(STORAGE_KEYS.angleUnit, 'DEG')
  );
  const [history, setHistory] = useState<HistoryEntry[]>(() =>
    loadFromStorage<HistoryEntry[]>(STORAGE_KEYS.history, [])
  );
  const [memory, setMemory] = useState<number | null>(() =>
    loadFromStorage<number | null>(STORAGE_KEYS.memory, null)
  );

  // Calculator active state
  const [formula, setFormula] = useState<string>('');
  const [completedExpr, setCompletedExpr] = useState<string>('');
  const [lastResult, setLastResult] = useState<string>('0');
  const [justEvaluated, setJustEvaluated] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [secondFn, setSecondFn] = useState<boolean>(false);
  const [activeKeyId, setActiveKeyId] = useState<string | null>(null);

  const keyFlashTimer = useRef<number | null>(null);

  const flashKey = useCallback((id: string) => {
    setActiveKeyId(id);
    if (keyFlashTimer.current) {
      window.clearTimeout(keyFlashTimer.current);
    }
    keyFlashTimer.current = window.setTimeout(() => {
      setActiveKeyId(null);
    }, 120);
  }, []);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(theme));
    } catch {
      // Ignore storage write failures
    }
  }, [theme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.mode, JSON.stringify(mode));
      window.localStorage.setItem(STORAGE_KEYS.angleUnit, JSON.stringify(angleUnit));
      window.localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
      window.localStorage.setItem(STORAGE_KEYS.memory, JSON.stringify(memory));
    } catch {
      // Ignore storage write failures
    }
  }, [mode, angleUnit, history, memory]);

  const activeDisplay = justEvaluated ? lastResult : formula || '0';

  // Live preview when building a multi-term or function expression
  const livePreview = useMemo(() => {
    if (justEvaluated || error || !formula) return null;
    const trimmed = formula.trim();
    const lastChar = trimmed.slice(-1);
    if (BINARY_OPERATORS.has(lastChar) || lastChar === '(' || lastChar === '.') {
      return null;
    }
    // Only show preview if expression actually has an operation, function, or constant
    if (!/[+\-−×÷*/^%!()]|[a-zπ]/i.test(trimmed)) {
      return null;
    }
    try {
      const balanced = autoBalanceParentheses(trimmed);
      const val = evaluateExpression(balanced, angleUnit);
      const formatted = formatResult(val);
      if (formatted === trimmed) return null;
      return formatted;
    } catch {
      return null;
    }
  }, [formula, justEvaluated, error, angleUnit]);

  const handleClear = useCallback(() => {
    if (error || justEvaluated || !formula) {
      setFormula('');
      setCompletedExpr('');
      setLastResult('0');
      setJustEvaluated(false);
      setError(null);
      return;
    }
    // Clear current expression
    setFormula('');
    setError(null);
  }, [error, justEvaluated, formula]);

  const handleDigit = useCallback(
    (digit: string) => {
      setError(null);
      if (justEvaluated) {
        setCompletedExpr('');
        setJustEvaluated(false);
        setFormula(digit);
        return;
      }

      setFormula((prev) => {
        if (!prev || prev === '0') {
          return digit;
        }
        // Prevent leading zeros like "12 + 00"
        const match = prev.match(/(^|[^\d.])0$/);
        if (match) {
          return prev.slice(0, -1) + digit;
        }
        return prev + digit;
      });
    },
    [justEvaluated]
  );

  const handleDecimal = useCallback(() => {
    setError(null);
    if (justEvaluated) {
      setCompletedExpr('');
      setJustEvaluated(false);
      setFormula('0.');
      return;
    }

    setFormula((prev) => {
      if (!prev) return '0.';
      // Check trailing number token for an existing decimal point
      const trailingNumber = prev.match(/(\d+\.?\d*)$/);
      if (trailingNumber) {
        if (trailingNumber[0].includes('.')) return prev;
        return prev + '.';
      }
      const lastChar = prev.trim().slice(-1);
      if (lastChar === ')' || lastChar === 'π' || lastChar === 'e' || lastChar === '!' || lastChar === '%') {
        return prev + ' × 0.';
      }
      return prev + '0.';
    });
  }, [justEvaluated]);

  const handleOperator = useCallback(
    (op: string) => {
      setError(null);
      if (justEvaluated) {
        const base = lastResult;
        setCompletedExpr('');
        setJustEvaluated(false);
        setFormula(`${base} ${op} `);
        return;
      }

      setFormula((prev) => {
        if (!prev) {
          return op === '−' ? '−' : `0 ${op} `;
        }
        const trimmed = prev.trimEnd();
        const lastChar = trimmed.slice(-1);

        // Allow unary minus right after '(' or another operator
        if (lastChar === '(' && op === '−') {
          return prev + '−';
        }
        if (lastChar === '(') {
          return prev;
        }

        if (BINARY_OPERATORS.has(lastChar)) {
          // Replace trailing binary operator cleanly
          return trimmed.slice(0, -1) + op + ' ';
        }

        return `${trimmed} ${op} `;
      });
    },
    [justEvaluated, lastResult]
  );

  const handleBackspace = useCallback(() => {
    if (error) {
      setError(null);
      setFormula('');
      return;
    }
    if (justEvaluated) {
      setJustEvaluated(false);
      setCompletedExpr('');
      setFormula(lastResult === '0' ? '' : lastResult.slice(0, -1));
      return;
    }

    setFormula((prev) => {
      if (!prev) return '';
      // Remove trailing spaces around binary operators as a single step
      const opMatch = prev.match(/\s[+−×÷^]\s$/);
      if (opMatch) {
        return prev.slice(0, -opMatch[0].length);
      }
      // Remove function calls like "sin(" or "sqrt(" in one press
      const fnMatch = prev.match(/(asin|acos|atan|sin|cos|tan|log|ln|sqrt|cbrt|abs|exp|tenpow|√|∛)\($/);
      if (fnMatch) {
        return prev.slice(0, -fnMatch[0].length);
      }
      return prev.slice(0, -1);
    });
  }, [error, justEvaluated, lastResult]);

  const handleToggleSign = useCallback(() => {
    setError(null);
    if (justEvaluated) {
      const numeric = Number(lastResult);
      if (!Number.isNaN(numeric) && numeric !== 0) {
        const negated = formatResult(-numeric);
        setLastResult(negated);
        setFormula(negated);
        setCompletedExpr('');
        setJustEvaluated(false);
      }
      return;
    }

    setFormula((prev) => {
      if (!prev) return '−';
      if (prev === '−') return '';
      // Toggle sign on a wrapped negative number like "(-12)" at the end
      const wrappedMatch = prev.match(/\((?:−|-)(\d+(?:\.\d*)?)\)$/);
      if (wrappedMatch) {
        return prev.slice(0, -wrappedMatch[0].length) + wrappedMatch[1];
      }
      // Toggle sign on a standalone leading negative number
      if (/^(?:−|-)\d+(?:\.\d*)?$/.test(prev)) {
        return prev.slice(1);
      }
      // Wrap trailing positive number as "(-n)"
      const numMatch = prev.match(/(\d+(?:\.\d*)?)$/);
      if (numMatch) {
        const before = prev.slice(0, -numMatch[0].length);
        if (!before) {
          return `−${numMatch[0]}`;
        }
        return `${before}(−${numMatch[0]})`;
      }
      return prev;
    });
  }, [justEvaluated, lastResult]);

  const handlePercent = useCallback(() => {
    setError(null);
    if (justEvaluated) {
      const val = Number(lastResult);
      if (!Number.isNaN(val)) {
        const pct = formatResult(val / 100);
        setCompletedExpr(`${lastResult}%`);
        setLastResult(pct);
      }
      return;
    }

    setFormula((prev) => {
      if (!prev) return '';
      const trimmed = prev.trimEnd();
      const lastChar = trimmed.slice(-1);
      if (BINARY_OPERATORS.has(lastChar) || lastChar === '(') {
        return prev;
      }
      return `${trimmed}%`;
    });
  }, [justEvaluated, lastResult]);

  const handleFunction = useCallback(
    (fn: string) => {
      setError(null);
      const displayPrefix = fn === 'sqrt' ? '√(' : fn === 'cbrt' ? '∛(' : `${fn}(`;

      if (justEvaluated) {
        const wrapped = `${displayPrefix}${lastResult})`;
        setCompletedExpr('');
        setJustEvaluated(false);
        setFormula(wrapped);
        return;
      }

      setFormula((prev) => {
        if (!prev) return displayPrefix;
        return prev + displayPrefix;
      });
    },
    [justEvaluated, lastResult]
  );

  const handleConstant = useCallback(
    (constant: string) => {
      setError(null);
      if (justEvaluated) {
        setCompletedExpr('');
        setJustEvaluated(false);
        setFormula(constant);
        return;
      }
      setFormula((prev) => prev + constant);
    },
    [justEvaluated]
  );

  const handleParen = useCallback(
    (paren: '(' | ')') => {
      setError(null);
      if (justEvaluated) {
        setCompletedExpr('');
        setJustEvaluated(false);
        setFormula(paren === '(' ? '(' : '');
        return;
      }
      setFormula((prev) => {
        if (paren === ')') {
          const opens = (prev.match(/\(/g) ?? []).length;
          const closes = (prev.match(/\)/g) ?? []).length;
          if (opens <= closes) return prev;
        }
        return prev + paren;
      });
    },
    [justEvaluated]
  );

  const handleFactorial = useCallback(() => {
    setError(null);
    if (justEvaluated) {
      setCompletedExpr('');
      setJustEvaluated(false);
      setFormula(`${lastResult}!`);
      return;
    }
    setFormula((prev) => {
      if (!prev) return '';
      const trimmed = prev.trimEnd();
      const lastChar = trimmed.slice(-1);
      if (BINARY_OPERATORS.has(lastChar) || lastChar === '(') return prev;
      return `${trimmed}!`;
    });
  }, [justEvaluated, lastResult]);

  const handlePower = useCallback(
    (exp: '2' | '3' | 'y') => {
      setError(null);
      if (exp === 'y') {
        handleOperator('^');
        return;
      }
      if (justEvaluated) {
        setCompletedExpr('');
        setJustEvaluated(false);
        setFormula(`${lastResult}^${exp}`);
        return;
      }
      setFormula((prev) => {
        if (!prev) return `0^${exp}`;
        const trimmed = prev.trimEnd();
        const lastChar = trimmed.slice(-1);
        if (BINARY_OPERATORS.has(lastChar) || lastChar === '(') return prev;
        return `${trimmed}^${exp}`;
      });
    },
    [handleOperator, justEvaluated, lastResult]
  );

  const handleReciprocal = useCallback(() => {
    setError(null);
    if (justEvaluated) {
      setCompletedExpr('');
      setJustEvaluated(false);
      setFormula(`1 ÷ (${lastResult})`);
      return;
    }
    setFormula((prev) => {
      if (!prev) return '1 ÷ ';
      const numMatch = prev.match(/(\d+(?:\.\d*)?)$/);
      if (numMatch) {
        const before = prev.slice(0, -numMatch[0].length);
        return `${before}(1 ÷ ${numMatch[0]})`;
      }
      return `${prev}1 ÷ `;
    });
  }, [justEvaluated, lastResult]);

  const handleEquals = useCallback(() => {
    if (error) return;
    const rawToEval = justEvaluated ? lastResult : formula;
    if (!rawToEval.trim()) return;

    try {
      const balanced = autoBalanceParentheses(rawToEval.trim());
      const numericResult = evaluateExpression(balanced, angleUnit);
      const formatted = formatResult(numericResult);

      setCompletedExpr(`${balanced} =`);
      setLastResult(formatted);
      setFormula(formatted);
      setJustEvaluated(true);
      setError(null);

      // Avoid recording redundant single-number taps like "5 =" unless it actually evaluated something
      if (!justEvaluated && /[+\-−×÷*/^%!()]|[a-zπ]/i.test(balanced)) {
        const entry: HistoryEntry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          expression: balanced,
          result: formatted,
          rawResult: numericResult,
          timestamp: Date.now(),
          mode,
        };
        setHistory((prev) => [entry, ...prev].slice(0, 50));
      }
    } catch (err) {
      if (err instanceof CalculationError) {
        setError(err.message);
      } else {
        setError('Invalid expression');
      }
    }
  }, [angleUnit, error, formula, justEvaluated, lastResult, mode]);

  // Helper to obtain the numeric value currently on screen for memory operations
  const getCurrentNumericValue = useCallback((): number | null => {
    if (error) return null;
    if (justEvaluated) {
      const n = Number(lastResult);
      return Number.isFinite(n) ? n : null;
    }
    if (!formula.trim()) return 0;
    try {
      const balanced = autoBalanceParentheses(formula.trim());
      return evaluateExpression(balanced, angleUnit);
    } catch {
      return null;
    }
  }, [angleUnit, error, formula, justEvaluated, lastResult]);

  const handleMemoryClear = useCallback(() => setMemory(null), []);
  const handleMemoryRecall = useCallback(() => {
    if (memory === null) return;
    setError(null);
    const memStr = formatResult(memory);
    if (justEvaluated) {
      setCompletedExpr('');
      setJustEvaluated(false);
      setFormula(memStr);
    } else {
      setFormula((prev) => {
        if (!prev || prev === '0') return memStr;
        const lastChar = prev.trimEnd().slice(-1);
        if (BINARY_OPERATORS.has(lastChar) || lastChar === '(') {
          return prev + memStr;
        }
        return memStr;
      });
    }
  }, [justEvaluated, memory]);

  const handleMemoryAdd = useCallback(() => {
    const val = getCurrentNumericValue();
    if (val === null) return;
    setMemory((prev) => (prev === null ? val : prev + val));
  }, [getCurrentNumericValue]);

  const handleMemorySubtract = useCallback(() => {
    const val = getCurrentNumericValue();
    if (val === null) return;
    setMemory((prev) => (prev === null ? -val : prev - val));
  }, [getCurrentNumericValue]);

  const handleMemoryStore = useCallback(() => {
    const val = getCurrentNumericValue();
    if (val === null) return;
    setMemory(val);
  }, [getCurrentNumericValue]);

  const handleRecallEntry = useCallback(
    (entry: HistoryEntry, recallType: 'result' | 'expression') => {
      setError(null);
      setCompletedExpr('');
      setJustEvaluated(false);
      if (recallType === 'result') {
        setFormula((prev) => {
          if (!prev || justEvaluated) return entry.result;
          const lastChar = prev.trimEnd().slice(-1);
          if (BINARY_OPERATORS.has(lastChar) || lastChar === '(') {
            return prev + entry.result;
          }
          return entry.result;
        });
      } else {
        setFormula(entry.expression);
        if (entry.mode === 'scientific' && mode !== 'scientific') {
          setMode('scientific');
        }
      }
    },
    [justEvaluated, mode]
  );

  // Full Physical Keyboard Support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const key = e.key;

      if (key >= '0' && key <= '9') {
        e.preventDefault();
        flashKey(key);
        handleDigit(key);
        return;
      }

      if (key === '.' || key === ',') {
        e.preventDefault();
        flashKey('decimal');
        handleDecimal();
        return;
      }

      if (key === '+') {
        e.preventDefault();
        flashKey('add');
        handleOperator('+');
        return;
      }

      if (key === '-') {
        e.preventDefault();
        flashKey('subtract');
        handleOperator('−');
        return;
      }

      if (key === '*') {
        e.preventDefault();
        flashKey('multiply');
        handleOperator('×');
        return;
      }

      if (key === '/') {
        e.preventDefault();
        flashKey('divide');
        handleOperator('÷');
        return;
      }

      if (key === '^') {
        e.preventDefault();
        flashKey('pow');
        handlePower('y');
        return;
      }

      if (key === '%') {
        e.preventDefault();
        flashKey('percent');
        handlePercent();
        return;
      }

      if (key === '!') {
        e.preventDefault();
        flashKey('fact');
        handleFactorial();
        return;
      }

      if (key === '(' || key === ')') {
        e.preventDefault();
        flashKey(key === '(' ? 'lparen' : 'rparen');
        handleParen(key);
        return;
      }

      if (key === 'Enter' || key === '=') {
        e.preventDefault();
        flashKey('equals');
        handleEquals();
        return;
      }

      if (key === 'Backspace') {
        e.preventDefault();
        flashKey('backspace');
        handleBackspace();
        return;
      }

      if (key === 'Escape') {
        e.preventDefault();
        flashKey('clear');
        handleClear();
        return;
      }

      // Quick scientific keyboard shortcuts
      const lower = key.toLowerCase();
      if (lower === 'p') {
        e.preventDefault();
        flashKey('pi');
        handleConstant('π');
      } else if (mode === 'scientific') {
        if (lower === 's') {
          e.preventDefault();
          flashKey('sin');
          handleFunction(secondFn ? 'asin' : 'sin');
        } else if (lower === 'c') {
          e.preventDefault();
          flashKey('cos');
          handleFunction(secondFn ? 'acos' : 'cos');
        } else if (lower === 't') {
          e.preventDefault();
          flashKey('tan');
          handleFunction(secondFn ? 'atan' : 'tan');
        } else if (lower === 'r') {
          e.preventDefault();
          flashKey('sqrt');
          handleFunction(secondFn ? 'cbrt' : 'sqrt');
        } else if (lower === 'l') {
          e.preventDefault();
          flashKey('ln');
          handleFunction(secondFn ? 'exp' : 'ln');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    flashKey,
    handleBackspace,
    handleClear,
    handleConstant,
    handleDecimal,
    handleDigit,
    handleEquals,
    handleFactorial,
    handleFunction,
    handleOperator,
    handleParen,
    handlePercent,
    handlePower,
    mode,
    secondFn,
  ]);

  return (
    <div className="min-h-screen bg-[#F4F4F2] text-zinc-900 dark:bg-[#0D0E11] dark:text-zinc-100">
      {/* Minimal Header */}
      <header className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-8 px-4 sm:px-6">
        <span className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 whitespace-nowrap shrink-0">
          Calibron
        </span>

        <button
          type="button"
          onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
          aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          className="flex items-center gap-2 rounded-lg border border-[#DCDCD6] bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C] dark:border-[#252830] dark:bg-[#16181D] dark:text-zinc-300 dark:hover:bg-[#1E2128] whitespace-nowrap shrink-0"
        >
          {theme === 'light' ? (
            <>
              <Moon className="h-3.5 w-3.5" />
              <span>Dark</span>
            </>
          ) : (
            <>
              <Sun className="h-3.5 w-3.5" />
              <span>Light</span>
            </>
          )}
        </button>
      </header>

      {/* Main Workspace */}
      <main className="mx-auto max-w-5xl px-4 pb-12 pt-2 sm:px-6">
        {/* Workspace Mode Toolbar */}
        <div className="mb-4 flex items-center justify-between gap-4">
          <div
            role="group"
            aria-label="Calculator mode"
            className="inline-flex items-center gap-1 rounded-lg bg-[#E6E6E0] p-1 dark:bg-[#1A1D24]"
          >
            <button
              type="button"
              onClick={() => setMode('standard')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C] ${
                mode === 'standard'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-[#2A2E38] dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              Standard
            </button>
            <button
              type="button"
              onClick={() => setMode('scientific')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C] ${
                mode === 'scientific'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-[#2A2E38] dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              Scientific
            </button>
          </div>

          <span className="hidden text-xs text-zinc-500 sm:inline dark:text-zinc-400">
            {mode === 'scientific'
              ? `Trigonometry · Logarithms · ${angleUnit === 'DEG' ? 'Degrees' : 'Radians'}`
              : 'Arithmetic · Memory · Percentage'}
          </span>
        </div>

        {/* Two-Column Instrument Grid */}
        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          {/* Primary Calculator Chassis */}
          <section
            aria-label="Calculator"
            className="rounded-2xl border border-[#DCDCD6] bg-[#F9F9F7] p-4 sm:p-5 dark:border-[#252830] dark:bg-[#16181D] lg:col-span-7"
          >
            <CalculatorDisplay
              expression={completedExpr}
              displayValue={activeDisplay}
              livePreview={livePreview}
              error={error}
              memory={memory}
              angleUnit={angleUnit}
              mode={mode}
              onToggleAngleUnit={() => setAngleUnit((u) => (u === 'DEG' ? 'RAD' : 'DEG'))}
              onRecallMemory={handleMemoryRecall}
            />

            <Keypad
              mode={mode}
              secondFn={secondFn}
              hasMemory={memory !== null}
              isClearEntry={Boolean(formula) && !justEvaluated && !error}
              activeKeyId={activeKeyId}
              onToggleSecondFn={() => setSecondFn((v) => !v)}
              onDigit={handleDigit}
              onDecimal={handleDecimal}
              onOperator={handleOperator}
              onEquals={handleEquals}
              onClear={handleClear}
              onBackspace={handleBackspace}
              onToggleSign={handleToggleSign}
              onPercent={handlePercent}
              onMemoryClear={handleMemoryClear}
              onMemoryRecall={handleMemoryRecall}
              onMemoryAdd={handleMemoryAdd}
              onMemorySubtract={handleMemorySubtract}
              onMemoryStore={handleMemoryStore}
              onFunction={handleFunction}
              onConstant={handleConstant}
              onParen={handleParen}
              onFactorial={handleFactorial}
              onReciprocal={handleReciprocal}
              onPower={handlePower}
            />
          </section>

          {/* Calculation Tape & Keyboard Reference */}
          <div className="lg:col-span-5">
            <CalculationTape
              history={history}
              memory={memory}
              onRecallEntry={handleRecallEntry}
              onClearHistory={() => setHistory([])}
              onRecallMemory={handleMemoryRecall}
              onClearMemory={handleMemoryClear}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
