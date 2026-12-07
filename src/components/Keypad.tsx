import { Delete } from 'lucide-react';
import { CalculatorMode } from '../utils/calculatorEngine';

export type KeyVariant = 'digit' | 'utility' | 'operator' | 'equals' | 'memory' | 'sci';

export interface KeyAction {
  id: string;
  label: string;
  ariaLabel?: string;
  variant: KeyVariant;
  span?: number;
  onPress: () => void;
}

interface KeypadProps {
  mode: CalculatorMode;
  secondFn: boolean;
  hasMemory: boolean;
  isClearEntry: boolean;
  activeKeyId: string | null;
  onToggleSecondFn: () => void;
  onDigit: (digit: string) => void;
  onDecimal: () => void;
  onOperator: (op: string) => void;
  onEquals: () => void;
  onClear: () => void;
  onBackspace: () => void;
  onToggleSign: () => void;
  onPercent: () => void;
  onMemoryClear: () => void;
  onMemoryRecall: () => void;
  onMemoryAdd: () => void;
  onMemorySubtract: () => void;
  onMemoryStore: () => void;
  onFunction: (fn: string) => void;
  onConstant: (constant: string) => void;
  onParen: (paren: '(' | ')') => void;
  onFactorial: () => void;
  onReciprocal: () => void;
  onPower: (exp: '2' | '3' | 'y') => void;
}

function getKeyClass(variant: KeyVariant, isActive: boolean, disabled = false): string {
  const base =
    'font-mono-tabular relative flex h-12 sm:h-13 items-center justify-center rounded-lg border text-sm sm:text-base font-medium select-none transition-all duration-100 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C] whitespace-nowrap';

  if (disabled) {
    return `${base} cursor-not-allowed border-zinc-200/70 bg-zinc-100/60 text-zinc-400 dark:border-zinc-800/70 dark:bg-[#16181D]/60 dark:text-zinc-600`;
  }

  const activeScale = isActive ? 'translate-y-px scale-[0.97]' : 'active:translate-y-px active:scale-[0.97]';

  switch (variant) {
    case 'digit':
      return `${base} ${activeScale} border-[#DCDCD6] bg-white text-zinc-900 shadow-[0_1px_0_rgba(0,0,0,0.04)] hover:bg-[#FAF9F6] dark:border-[#2C313C] dark:bg-[#1C1F26] dark:text-zinc-50 dark:hover:bg-[#232730] ${
        isActive ? 'ring-2 ring-[#EA580C]/40' : ''
      }`;
    case 'utility':
      return `${base} ${activeScale} border-[#D5D5CE] bg-[#E7E7E1] text-zinc-800 hover:bg-[#DFDFD8] dark:border-[#2A2E37] dark:bg-[#22262F] dark:text-zinc-200 dark:hover:bg-[#2A2F3A] ${
        isActive ? 'ring-2 ring-[#EA580C]/40' : ''
      }`;
    case 'operator':
      return `${base} ${activeScale} border-[#CFCFC7] bg-[#DCDCD4] text-zinc-900 font-semibold hover:bg-[#D2D2C9] dark:border-[#353A46] dark:bg-[#2A2F3A] dark:text-zinc-100 dark:hover:bg-[#323846] ${
        isActive ? 'ring-2 ring-[#EA580C]/50' : ''
      }`;
    case 'equals':
      return `${base} ${activeScale} border-[#C2410C] bg-[#EA580C] text-white font-semibold hover:bg-[#DC4E07] dark:border-[#EA580C] dark:bg-[#EA580C] dark:hover:bg-[#F97316] ${
        isActive ? 'brightness-95' : ''
      }`;
    case 'memory':
      return `${base} ${activeScale} h-9 sm:h-10 text-xs border-transparent bg-transparent text-zinc-600 hover:bg-black/5 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-100`;
    case 'sci':
      return `${base} ${activeScale} h-11 sm:h-12 text-xs sm:text-sm border-[#D9D9D2] bg-[#ECECE7] text-zinc-800 hover:bg-[#E2E2DB] dark:border-[#272B34] dark:bg-[#181B22] dark:text-zinc-200 dark:hover:bg-[#20242D] ${
        isActive ? 'ring-2 ring-[#EA580C]/40' : ''
      }`;
  }
}

export function Keypad({
  mode,
  secondFn,
  hasMemory,
  isClearEntry,
  activeKeyId,
  onToggleSecondFn,
  onDigit,
  onDecimal,
  onOperator,
  onEquals,
  onClear,
  onBackspace,
  onToggleSign,
  onPercent,
  onMemoryClear,
  onMemoryRecall,
  onMemoryAdd,
  onMemorySubtract,
  onMemoryStore,
  onFunction,
  onConstant,
  onParen,
  onFactorial,
  onReciprocal,
  onPower,
}: KeypadProps) {
  const memoryKeys = [
    { id: 'MC', label: 'MC', onPress: onMemoryClear, disabled: !hasMemory, title: 'Memory Clear' },
    { id: 'MR', label: 'MR', onPress: onMemoryRecall, disabled: !hasMemory, title: 'Memory Recall' },
    { id: 'M+', label: 'M+', onPress: onMemoryAdd, disabled: false, title: 'Memory Add' },
    { id: 'M-', label: 'M-', onPress: onMemorySubtract, disabled: false, title: 'Memory Subtract' },
    { id: 'MS', label: 'MS', onPress: onMemoryStore, disabled: false, title: 'Memory Store' },
  ];

  const scientificKeys: KeyAction[] = [
    {
      id: '2nd',
      label: '2nd',
      ariaLabel: 'Toggle secondary scientific functions',
      variant: secondFn ? 'operator' : 'sci',
      onPress: onToggleSecondFn,
    },
    {
      id: 'pi',
      label: 'π',
      ariaLabel: 'Pi',
      variant: 'sci',
      onPress: () => onConstant('π'),
    },
    {
      id: 'e',
      label: 'e',
      ariaLabel: 'Euler constant e',
      variant: 'sci',
      onPress: () => onConstant('e'),
    },
    {
      id: 'lparen',
      label: '(',
      ariaLabel: 'Open parenthesis',
      variant: 'sci',
      onPress: () => onParen('('),
    },
    {
      id: 'rparen',
      label: ')',
      ariaLabel: 'Close parenthesis',
      variant: 'sci',
      onPress: () => onParen(')'),
    },
    {
      id: 'sin',
      label: secondFn ? 'sin⁻¹' : 'sin',
      ariaLabel: secondFn ? 'Arc sine' : 'Sine',
      variant: 'sci',
      onPress: () => onFunction(secondFn ? 'asin' : 'sin'),
    },
    {
      id: 'cos',
      label: secondFn ? 'cos⁻¹' : 'cos',
      ariaLabel: secondFn ? 'Arc cosine' : 'Cosine',
      variant: 'sci',
      onPress: () => onFunction(secondFn ? 'acos' : 'cos'),
    },
    {
      id: 'tan',
      label: secondFn ? 'tan⁻¹' : 'tan',
      ariaLabel: secondFn ? 'Arc tangent' : 'Tangent',
      variant: 'sci',
      onPress: () => onFunction(secondFn ? 'atan' : 'tan'),
    },
    {
      id: 'log',
      label: secondFn ? '10ˣ' : 'log',
      ariaLabel: secondFn ? '10 to the power of x' : 'Base-10 logarithm',
      variant: 'sci',
      onPress: () => onFunction(secondFn ? 'tenpow' : 'log'),
    },
    {
      id: 'ln',
      label: secondFn ? 'eˣ' : 'ln',
      ariaLabel: secondFn ? 'Exponential e to the x' : 'Natural logarithm',
      variant: 'sci',
      onPress: () => onFunction(secondFn ? 'exp' : 'ln'),
    },
    {
      id: 'sq',
      label: secondFn ? 'x³' : 'x²',
      ariaLabel: secondFn ? 'Cube' : 'Square',
      variant: 'sci',
      onPress: () => onPower(secondFn ? '3' : '2'),
    },
    {
      id: 'sqrt',
      label: secondFn ? '∛x' : '√x',
      ariaLabel: secondFn ? 'Cube root' : 'Square root',
      variant: 'sci',
      onPress: () => onFunction(secondFn ? 'cbrt' : 'sqrt'),
    },
    {
      id: 'pow',
      label: 'xʸ',
      ariaLabel: 'Exponent power',
      variant: 'sci',
      onPress: () => onPower('y'),
    },
    {
      id: 'inv',
      label: '1/x',
      ariaLabel: 'Reciprocal',
      variant: 'sci',
      onPress: onReciprocal,
    },
    {
      id: 'fact',
      label: 'n!',
      ariaLabel: 'Factorial',
      variant: 'sci',
      onPress: onFactorial,
    },
  ];

  const standardKeys: KeyAction[] = [
    {
      id: 'clear',
      label: isClearEntry ? 'CE' : 'AC',
      ariaLabel: isClearEntry ? 'Clear entry' : 'All clear',
      variant: 'utility',
      onPress: onClear,
    },
    {
      id: 'sign',
      label: '±',
      ariaLabel: 'Negate value',
      variant: 'utility',
      onPress: onToggleSign,
    },
    {
      id: 'percent',
      label: '%',
      ariaLabel: 'Percent',
      variant: 'utility',
      onPress: onPercent,
    },
    {
      id: 'divide',
      label: '÷',
      ariaLabel: 'Divide',
      variant: 'operator',
      onPress: () => onOperator('÷'),
    },
    { id: '7', label: '7', variant: 'digit', onPress: () => onDigit('7') },
    { id: '8', label: '8', variant: 'digit', onPress: () => onDigit('8') },
    { id: '9', label: '9', variant: 'digit', onPress: () => onDigit('9') },
    {
      id: 'multiply',
      label: '×',
      ariaLabel: 'Multiply',
      variant: 'operator',
      onPress: () => onOperator('×'),
    },
    { id: '4', label: '4', variant: 'digit', onPress: () => onDigit('4') },
    { id: '5', label: '5', variant: 'digit', onPress: () => onDigit('5') },
    { id: '6', label: '6', variant: 'digit', onPress: () => onDigit('6') },
    {
      id: 'subtract',
      label: '−',
      ariaLabel: 'Subtract',
      variant: 'operator',
      onPress: () => onOperator('−'),
    },
    { id: '1', label: '1', variant: 'digit', onPress: () => onDigit('1') },
    { id: '2', label: '2', variant: 'digit', onPress: () => onDigit('2') },
    { id: '3', label: '3', variant: 'digit', onPress: () => onDigit('3') },
    {
      id: 'add',
      label: '+',
      ariaLabel: 'Add',
      variant: 'operator',
      onPress: () => onOperator('+'),
    },
    { id: '0', label: '0', variant: 'digit', onPress: () => onDigit('0') },
    { id: 'decimal', label: '.', ariaLabel: 'Decimal point', variant: 'digit', onPress: onDecimal },
    {
      id: 'backspace',
      label: '⌫',
      ariaLabel: 'Backspace',
      variant: 'utility',
      onPress: onBackspace,
    },
    {
      id: 'equals',
      label: '=',
      ariaLabel: 'Equals',
      variant: 'equals',
      onPress: onEquals,
    },
  ];

  return (
    <div className="mt-3 space-y-2.5">
      {/* Memory Register Row */}
      <div className="grid grid-cols-5 gap-1.5 border-b border-zinc-200/80 pb-2 dark:border-zinc-800/80">
        {memoryKeys.map((mk) => (
          <button
            key={mk.id}
            type="button"
            disabled={mk.disabled}
            onClick={mk.onPress}
            title={mk.title}
            className={getKeyClass('memory', activeKeyId === mk.id, mk.disabled)}
          >
            {mk.label}
          </button>
        ))}
      </div>

      {/* Scientific Matrix */}
      {mode === 'scientific' && (
        <div className="grid grid-cols-5 gap-2 pb-1">
          {scientificKeys.map((key) => (
            <button
              key={key.id}
              type="button"
              onClick={key.onPress}
              aria-label={key.ariaLabel ?? key.label}
              className={getKeyClass(key.variant, activeKeyId === key.id)}
            >
              {key.label}
            </button>
          ))}
        </div>
      )}

      {/* Core 4x5 Keypad */}
      <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
        {standardKeys.map((key) => (
          <button
            key={key.id}
            type="button"
            onClick={key.onPress}
            aria-label={key.ariaLabel ?? key.label}
            className={getKeyClass(key.variant, activeKeyId === key.id)}
          >
            {key.id === 'backspace' ? <Delete className="h-4 w-4 sm:h-5 sm:w-5" /> : key.label}
          </button>
        ))}
      </div>
    </div>
  );
}
