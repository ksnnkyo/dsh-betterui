const MAX_FORMULA_TOKENS = 160;
const MAX_FORMULA_DEPTH = 20;

const SAFE_FUNCTIONS = {
  round: (x, digits = 0) => {
    const n = Number(x);
    const d = Math.max(0, Math.min(8, Math.trunc(Number(digits) || 0)));
    if (!Number.isFinite(n)) return 0;
    const factor = 10 ** d;
    return Math.round(n * factor) / factor;
  },
  floor: (x) => (Number.isFinite(Number(x)) ? Math.floor(Number(x)) : 0),
  ceil: (x) => (Number.isFinite(Number(x)) ? Math.ceil(Number(x)) : 0),
  abs: (x) => (Number.isFinite(Number(x)) ? Math.abs(Number(x)) : 0),
  min: (...args) => {
    const nums = args.flat().map(Number).filter(Number.isFinite);
    return nums.length ? Math.min(...nums) : 0;
  },
  max: (...args) => {
    const nums = args.flat().map(Number).filter(Number.isFinite);
    return nums.length ? Math.max(...nums) : 0;
  },
  clamp: (x, lo, hi) => {
    const n = Number(x);
    const a = Number(lo);
    const b = Number(hi);
    if (!Number.isFinite(n)) return Number.isFinite(a) ? a : 0;
    return Math.min(Number.isFinite(b) ? b : n, Math.max(Number.isFinite(a) ? a : n, n));
  },
  sum: (...args) => args.flat().map(Number).filter(Number.isFinite).reduce((acc, v) => acc + v, 0),
  avg: (...args) => {
    const nums = args.flat().map(Number).filter(Number.isFinite);
    return nums.length ? nums.reduce((acc, v) => acc + v, 0) / nums.length : 0;
  },
  fmt: (x, digits) => {
    const n = Number(x);
    if (!Number.isFinite(n)) return String(x ?? '');
    if (digits !== undefined) {
      const d = Math.max(0, Math.min(6, Math.trunc(Number(digits) || 0)));
      return n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    }
    return Number.isInteger(n) ? n.toLocaleString('en-US') : n.toLocaleString('en-US', { maximumFractionDigits: 2 });
  },
  pct: (x, digits = 1) => {
    const n = Number(x);
    if (!Number.isFinite(n)) return '0%';
    const d = Math.max(0, Math.min(4, Math.trunc(Number(digits) || 0)));
    return `${(n * 100).toFixed(d)}%`;
  },
  len: (x) => (Array.isArray(x) || typeof x === 'string' ? x.length : 0),
};

function tokenizeFormula(source) {
  const tokens = [];
  let index = 0;
  const text = String(source || '');
  while (index < text.length) {
    if (tokens.length >= MAX_FORMULA_TOKENS) throw new Error('Formula is too complex.');
    const ch = text[index];
    if (/\s/.test(ch)) {
      index += 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      index += 1;
      let str = '';
      while (index < text.length && text[index] !== quote) {
        if (text[index] === '\\' && index + 1 < text.length) {
          index += 1;
          str += text[index];
        } else {
          str += text[index];
        }
        index += 1;
      }
      if (text[index] !== quote) throw new Error('Unterminated string literal.');
      index += 1;
      tokens.push({ type: 'string', value: str });
      continue;
    }
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(text[index + 1] || ''))) {
      let end = index;
      while (end < text.length && /[0-9.]/.test(text[end])) end += 1;
      const num = Number(text.slice(index, end));
      if (!Number.isFinite(num)) throw new Error('Invalid number literal.');
      tokens.push({ type: 'number', value: num });
      index = end;
      continue;
    }
    if (/[A-Za-z_$]/.test(ch)) {
      let end = index + 1;
      while (end < text.length && /[A-Za-z0-9_$.]/.test(text[end])) end += 1;
      const ident = text.slice(index, end);
      if (ident === 'true' || ident === 'false') tokens.push({ type: 'boolean', value: ident === 'true' });
      else if (ident === 'null') tokens.push({ type: 'null', value: null });
      else tokens.push({ type: 'ident', value: ident });
      index = end;
      continue;
    }
    const two = text.slice(index, index + 2);
    if (['==', '!=', '<=', '>=', '&&', '||'].includes(two)) {
      tokens.push({ type: 'op', value: two });
      index += 2;
      continue;
    }
    if ('+-*/%()?:,<>!'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      index += 1;
      continue;
    }
    throw new Error(`Unexpected token "${ch}" in formula.`);
  }
  return tokens;
}

function lookupIdentifier(vars, ident) {
  const clean = ident.startsWith('$') ? ident.slice(1) : ident;
  if (!clean) return undefined;
  const parts = clean.split('.');
  let current = vars;
  for (const part of parts) {
    if (part === '__proto__' || part === 'constructor' || part === 'prototype') return undefined;
    if (current === null || current === undefined || typeof current !== 'object') return undefined;
    if (!Object.hasOwn(current, part)) return undefined;
    current = current[part];
  }
  return current;
}

export function evaluateFormula(expr, vars = {}) {
  const tokens = tokenizeFormula(expr);
  if (!tokens.length) return undefined;
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const parseTernary = (depth) => {
    if (depth > MAX_FORMULA_DEPTH) throw new Error('Formula nesting too deep.');
    const cond = parseOr(depth);
    if (peek()?.type === 'op' && peek().value === '?') {
      consume();
      const whenTrue = parseTernary(depth + 1);
      if (peek()?.type !== 'op' || peek().value !== ':') throw new Error('Expected ":" in ternary expression.');
      consume();
      const whenFalse = parseTernary(depth + 1);
      return cond ? whenTrue : whenFalse;
    }
    return cond;
  };

  const parseOr = (depth) => {
    let left = parseAnd(depth);
    while (peek()?.type === 'op' && peek().value === '||') {
      consume();
      const right = parseAnd(depth);
      left = left || right;
    }
    return left;
  };

  const parseAnd = (depth) => {
    let left = parseEquality(depth);
    while (peek()?.type === 'op' && peek().value === '&&') {
      consume();
      const right = parseEquality(depth);
      left = left && right;
    }
    return left;
  };

  const parseEquality = (depth) => {
    let left = parseComparison(depth);
    while (peek()?.type === 'op' && (peek().value === '==' || peek().value === '!=')) {
      const op = consume().value;
      const right = parseComparison(depth);
      left = op === '==' ? left === right : left !== right;
    }
    return left;
  };

  const parseComparison = (depth) => {
    let left = parseAdditive(depth);
    while (peek()?.type === 'op' && ['<', '<=', '>', '>='].includes(peek().value)) {
      const op = consume().value;
      const right = parseAdditive(depth);
      const a = Number(left);
      const b = Number(right);
      if (op === '<') left = a < b;
      else if (op === '<=') left = a <= b;
      else if (op === '>') left = a > b;
      else left = a >= b;
    }
    return left;
  };

  const parseAdditive = (depth) => {
    let left = parseMultiplicative(depth);
    while (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      const right = parseMultiplicative(depth);
      if (op === '+') {
        left = (typeof left === 'string' || typeof right === 'string')
          ? `${left ?? ''}${right ?? ''}`
          : (Number(left) || 0) + (Number(right) || 0);
      } else {
        left = (Number(left) || 0) - (Number(right) || 0);
      }
    }
    return left;
  };

  const parseMultiplicative = (depth) => {
    let left = parseUnary(depth);
    while (peek()?.type === 'op' && ['*', '/', '%'].includes(peek().value)) {
      const op = consume().value;
      const right = parseUnary(depth);
      const a = Number(left) || 0;
      const b = Number(right) || 0;
      if (op === '*') left = a * b;
      else if (op === '/') left = b === 0 ? 0 : a / b;
      else left = b === 0 ? 0 : a % b;
    }
    return left;
  };

  const parseUnary = (depth) => {
    if (depth > MAX_FORMULA_DEPTH) throw new Error('Formula nesting too deep.');
    if (peek()?.type === 'op' && peek().value === '-') {
      consume();
      return -(Number(parseUnary(depth + 1)) || 0);
    }
    if (peek()?.type === 'op' && peek().value === '+') {
      consume();
      return Number(parseUnary(depth + 1)) || 0;
    }
    if (peek()?.type === 'op' && peek().value === '!') {
      consume();
      return !parseUnary(depth + 1);
    }
    return parsePrimary(depth);
  };

  const parsePrimary = (depth) => {
    if (depth > MAX_FORMULA_DEPTH) throw new Error('Formula nesting too deep.');
    const token = peek();
    if (!token) throw new Error('Unexpected end of formula.');
    if (token.type === 'number' || token.type === 'string' || token.type === 'boolean' || token.type === 'null') {
      consume();
      return token.value;
    }
    if (token.type === 'ident') {
      consume();
      if (peek()?.type === 'op' && peek().value === '(') {
        const fn = Object.hasOwn(SAFE_FUNCTIONS, token.value) ? SAFE_FUNCTIONS[token.value] : null;
        if (!fn) throw new Error(`Unknown formula function "${token.value}".`);
        consume();
        const args = [];
        if (!(peek()?.type === 'op' && peek().value === ')')) {
          while (true) {
            args.push(parseTernary(depth + 1));
            if (peek()?.type === 'op' && peek().value === ',') {
              consume();
              continue;
            }
            break;
          }
        }
        if (peek()?.type !== 'op' || peek().value !== ')') throw new Error('Expected ")" after arguments.');
        consume();
        return fn(...args);
      }
      return lookupIdentifier(vars, token.value);
    }
    if (token.type === 'op' && token.value === '(') {
      consume();
      const inner = parseTernary(depth + 1);
      if (peek()?.type !== 'op' || peek().value !== ')') throw new Error('Expected ")".');
      consume();
      return inner;
    }
    throw new Error(`Unexpected token "${token.value}".`);
  };

  const value = parseTernary(0);
  if (pos < tokens.length) throw new Error(`Unexpected trailing token "${tokens[pos].value}".`);
  return value;
}

export function safeEvaluateFormula(expr, vars = {}, fallback = '') {
  try {
    const result = evaluateFormula(expr, vars);
    return result === undefined ? fallback : result;
  } catch {
    return fallback;
  }
}

export function interpolateTemplate(template, vars = {}) {
  const text = String(template ?? '');
  if (!text.includes('${') && !text.includes('{{')) return text;
  return text
    .replace(/\$\{([^}]+)\}/g, (_match, expr) => {
      const value = safeEvaluateFormula(expr, vars, '');
      return value === null || value === undefined ? '' : String(value);
    })
    .replace(/\{\{([^}]+)\}\}/g, (_match, expr) => {
      const value = safeEvaluateFormula(expr, vars, '');
      return value === null || value === undefined ? '' : String(value);
    });
}
