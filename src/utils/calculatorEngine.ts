export type AngleUnit = 'DEG' | 'RAD';

export type CalculatorMode = 'standard' | 'scientific';

export interface HistoryEntry {
  id: string;
  expression: string;
  result: string;
  rawResult: number;
  timestamp: number;
  mode: CalculatorMode;
}

export class CalculationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CalculationError';
  }
}

type Token =
  | { type: 'number'; value: number }
  | { type: 'operator'; value: string }
  | { type: 'func'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'postfix'; value: string };

const FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'log',
  'ln',
  'sqrt',
  'cbrt',
  'abs',
  'exp',
  'tenpow',
]);

const CONSTANTS: Record<string, number> = {
  π: Math.PI,
  pi: Math.PI,
  e: Math.E,
};

function factorial(n: number): number {
  if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) {
    throw new CalculationError('Domain error');
  }
  if (n > 170) {
    throw new CalculationError('Overflow');
  }
  let res = 1;
  for (let i = 2; i <= n; i++) {
    res *= i;
  }
  return res;
}

export function cleanPrecision(value: number): number {
  if (!Number.isFinite(value)) {
    throw new CalculationError('Overflow');
  }
  if (Math.abs(value) < 1e-14) {
    return 0;
  }
  // Eliminate classic IEEE-754 artifacts like 0.1 + 0.2 = 0.30000000000000004
  const rounded = Number(value.toPrecision(12));
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function formatResult(value: number): string {
  const cleaned = cleanPrecision(value);
  if (cleaned === 0) return '0';

  const abs = Math.abs(cleaned);
  if (abs >= 1e12 || (abs > 0 && abs < 1e-7)) {
    return cleaned.toExponential(8).replace(/\.?0+e/, 'e');
  }

  // Convert to fixed-max decimal string without scientific notation
  const str = String(cleaned);
  return str;
}

export function formatDisplayString(valueStr: string): string {
  if (!valueStr) return '0';
  if (valueStr === '-') return '-';
  if (valueStr.includes('e') || valueStr.includes('E')) {
    return valueStr;
  }

  const isNegative = valueStr.startsWith('-');
  const unsigned = isNegative ? valueStr.slice(1) : valueStr;
  const [intPart, decPart] = unsigned.split('.');

  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const prefix = isNegative ? '-' : '';

  if (decPart !== undefined) {
    return `${prefix}${formattedInt}.${decPart}`;
  }
  return `${prefix}${formattedInt}`;
}

export function formatExpressionForDisplay(expr: string): string {
  if (!expr) return '0';
  // Format standalone numbers with thousands commas while preserving operators, functions, and trailing decimal dots
  return expr.replace(/\d+(\.\d*)?/g, (match, _dec, offset, full) => {
    const prevChar = offset > 0 ? full[offset - 1] : '';
    const nextChar = full[offset + match.length] ?? '';
    // Avoid formatting exponent digits in scientific notation like 1.5e+8 or 2e-5
    if (prevChar === 'e' || prevChar === 'E' || ((prevChar === '+' || prevChar === '-') && offset >= 2 && (full[offset - 2] === 'e' || full[offset - 2] === 'E'))) {
      return match;
    }
    if (nextChar === 'e' || nextChar === 'E') {
      return match;
    }
    const [intPart, decPart] = match.split('.');
    const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
  });
}

export function normalizeExpressionSymbols(expr: string): string {
  return expr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/√\(/g, 'sqrt(')
    .replace(/∛\(/g, 'cbrt(');
}

function tokenize(rawInput: string): Token[] {
  const input = normalizeExpressionSymbols(rawInput).replace(/\s+/g, '');
  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    // Number (including decimal and scientific notation like 1.5e-4 or 2e+8)
    if (
      (ch >= '0' && ch <= '9') ||
      (ch === '.' && i + 1 < input.length && input[i + 1] >= '0' && input[i + 1] <= '9')
    ) {
      let numStr = '';
      let hasDot = false;
      while (i < input.length) {
        const c = input[i];
        if (c >= '0' && c <= '9') {
          numStr += c;
          i++;
        } else if (c === '.' && !hasDot) {
          hasDot = true;
          numStr += c;
          i++;
        } else if (
          (c === 'e' || c === 'E') &&
          i + 1 < input.length &&
          ((input[i + 1] >= '0' && input[i + 1] <= '9') ||
            ((input[i + 1] === '+' || input[i + 1] === '-') &&
              i + 2 < input.length &&
              input[i + 2] >= '0' &&
              input[i + 2] <= '9'))
        ) {
          numStr += c;
          i++;
          if (input[i] === '+' || input[i] === '-') {
            numStr += input[i];
            i++;
          }
        } else {
          break;
        }
      }
      const parsed = Number(numStr);
      if (Number.isNaN(parsed)) {
        throw new CalculationError('Invalid expression');
      }
      tokens.push({ type: 'number', value: parsed });
      continue;
    }

    // Constants & functions
    if (ch === 'π') {
      tokens.push({ type: 'number', value: CONSTANTS['π'] });
      i++;
      continue;
    }

    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')) {
      let ident = '';
      while (
        i < input.length &&
        ((input[i] >= 'a' && input[i] <= 'z') || (input[i] >= 'A' && input[i] <= 'Z'))
      ) {
        ident += input[i].toLowerCase();
        i++;
      }

      if (ident in CONSTANTS) {
        tokens.push({ type: 'number', value: CONSTANTS[ident] });
      } else if (FUNCTIONS.has(ident)) {
        tokens.push({ type: 'func', value: ident });
      } else if (ident === 'mod') {
        tokens.push({ type: 'operator', value: 'mod' });
      } else {
        throw new CalculationError('Invalid expression');
      }
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }

    if (ch === '!' || ch === '%') {
      tokens.push({ type: 'postfix', value: ch });
      i++;
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'operator', value: ch });
      i++;
      continue;
    }

    throw new CalculationError('Invalid expression');
  }

  // Insert implicit multiplication where appropriate:
  // e.g., 2(3), )2, )(, 2sin(x), )sin(x), 2π
  const expanded: Token[] = [];
  for (let idx = 0; idx < tokens.length; idx++) {
    const curr = tokens[idx];
    const prev = expanded[expanded.length - 1];

    if (prev) {
      const prevIsValue =
        prev.type === 'number' || prev.type === 'rparen' || prev.type === 'postfix';
      const currStartsValue =
        curr.type === 'number' || curr.type === 'lparen' || curr.type === 'func';

      if (prevIsValue && currStartsValue) {
        expanded.push({ type: 'operator', value: '*' });
      }
    }
    expanded.push(curr);
  }

  return expanded;
}

export function evaluateExpression(rawExpression: string, angleUnit: AngleUnit): number {
  const trimmed = rawExpression.trim();
  if (!trimmed) {
    return 0;
  }

  const tokens = tokenize(trimmed);
  let pos = 0;

  function peek(): Token | undefined {
    return tokens[pos];
  }

  function consume(): Token {
    return tokens[pos++];
  }

  // Grammar (Recursive Descent):
  // expr       := term (('+' | '-') term)*
  // term       := power (('*' | '/' | 'mod') power)*
  // power      := unary ('^' power)?
  // unary      := ('+' | '-') unary | postfix
  // postfix    := primary ('!' | '%')*
  // primary    := NUMBER | func '(' expr ')' | '(' expr ')'

  function parseExpr(): number {
    let left = parseTerm();
    while (true) {
      const next = peek();
      if (next?.type === 'operator' && (next.value === '+' || next.value === '-')) {
        consume();
        const right = parseTerm();
        left = next.value === '+' ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (true) {
      const next = peek();
      if (
        next?.type === 'operator' &&
        (next.value === '*' || next.value === '/' || next.value === 'mod')
      ) {
        consume();
        const right = parsePower();
        if (next.value === '*') {
          left *= right;
        } else if (next.value === '/') {
          if (right === 0) {
            throw new CalculationError('Cannot divide by zero');
          }
          left /= right;
        } else {
          if (right === 0) {
            throw new CalculationError('Cannot divide by zero');
          }
          left %= right;
        }
      } else {
        break;
      }
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    const next = peek();
    if (next?.type === 'operator' && next.value === '^') {
      consume();
      const exponent = parsePower(); // right-associative
      const result = Math.pow(base, exponent);
      if (Number.isNaN(result)) {
        throw new CalculationError('Domain error');
      }
      if (!Number.isFinite(result)) {
        throw new CalculationError('Overflow');
      }
      return result;
    }
    return base;
  }

  function parseUnary(): number {
    const next = peek();
    if (next?.type === 'operator' && (next.value === '+' || next.value === '-')) {
      consume();
      const val = parseUnary();
      return next.value === '-' ? -val : val;
    }
    return parsePostfix();
  }

  function parsePostfix(): number {
    let value = parsePrimary();
    while (true) {
      const next = peek();
      if (next?.type === 'postfix') {
        consume();
        if (next.value === '!') {
          value = factorial(value);
        } else if (next.value === '%') {
          value = value / 100;
        }
      } else {
        break;
      }
    }
    return value;
  }

  function applyFunction(name: string, arg: number): number {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const toDeg = (rad: number) => (rad * 180) / Math.PI;

    switch (name) {
      case 'sin': {
        const rad = angleUnit === 'DEG' ? toRad(arg) : arg;
        return cleanPrecision(Math.sin(rad));
      }
      case 'cos': {
        const rad = angleUnit === 'DEG' ? toRad(arg) : arg;
        return cleanPrecision(Math.cos(rad));
      }
      case 'tan': {
        if (angleUnit === 'DEG') {
          const norm = ((arg % 180) + 180) % 180;
          if (Math.abs(norm - 90) < 1e-12) {
            throw new CalculationError('Domain error');
          }
        }
        const rad = angleUnit === 'DEG' ? toRad(arg) : arg;
        const val = Math.tan(rad);
        if (!Number.isFinite(val) || Math.abs(val) > 1e15) {
          throw new CalculationError('Domain error');
        }
        return cleanPrecision(val);
      }
      case 'asin': {
        if (arg < -1 || arg > 1) throw new CalculationError('Domain error');
        const rad = Math.asin(arg);
        return cleanPrecision(angleUnit === 'DEG' ? toDeg(rad) : rad);
      }
      case 'acos': {
        if (arg < -1 || arg > 1) throw new CalculationError('Domain error');
        const rad = Math.acos(arg);
        return cleanPrecision(angleUnit === 'DEG' ? toDeg(rad) : rad);
      }
      case 'atan': {
        const rad = Math.atan(arg);
        return cleanPrecision(angleUnit === 'DEG' ? toDeg(rad) : rad);
      }
      case 'log': {
        if (arg <= 0) throw new CalculationError('Domain error');
        return cleanPrecision(Math.log10(arg));
      }
      case 'ln': {
        if (arg <= 0) throw new CalculationError('Domain error');
        return cleanPrecision(Math.log(arg));
      }
      case 'sqrt': {
        if (arg < 0) throw new CalculationError('Domain error');
        return cleanPrecision(Math.sqrt(arg));
      }
      case 'cbrt': {
        return cleanPrecision(Math.cbrt(arg));
      }
      case 'abs': {
        return Math.abs(arg);
      }
      case 'exp': {
        const res = Math.exp(arg);
        if (!Number.isFinite(res)) throw new CalculationError('Overflow');
        return cleanPrecision(res);
      }
      case 'tenpow': {
        const res = Math.pow(10, arg);
        if (!Number.isFinite(res)) throw new CalculationError('Overflow');
        return cleanPrecision(res);
      }
      default:
        throw new CalculationError('Invalid expression');
    }
  }

  function parsePrimary(): number {
    const next = peek();
    if (!next) {
      throw new CalculationError('Invalid expression');
    }

    if (next.type === 'number') {
      consume();
      return next.value;
    }

    if (next.type === 'func') {
      consume();
      const open = peek();
      if (open?.type !== 'lparen') {
        throw new CalculationError('Invalid expression');
      }
      consume();
      const arg = parseExpr();
      const close = peek();
      if (close?.type !== 'rparen') {
        throw new CalculationError('Unmatched parenthesis');
      }
      consume();
      return applyFunction(next.value, arg);
    }

    if (next.type === 'lparen') {
      consume();
      const val = parseExpr();
      const close = peek();
      if (close?.type !== 'rparen') {
        throw new CalculationError('Unmatched parenthesis');
      }
      consume();
      return val;
    }

    throw new CalculationError('Invalid expression');
  }

  const result = parseExpr();
  if (pos < tokens.length) {
    throw new CalculationError('Invalid expression');
  }

  return cleanPrecision(result);
}

/**
 * Balances any unclosed opening parentheses at the end of an expression before evaluation.
 */
export function autoBalanceParentheses(expr: string): string {
  let balance = 0;
  for (const ch of expr) {
    if (ch === '(') balance++;
    if (ch === ')') balance--;
  }
  if (balance > 0) {
    return expr + ')'.repeat(balance);
  }
  return expr;
}
