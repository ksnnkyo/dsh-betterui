window.__ModuleLoader__.load({
  id: '@local/dsh-genui-gallery',
  factory(require) {
    const React = require('react');
    let ReactDOM = null;
    try { ReactDOM = require('react-dom'); } catch {}
const FORMULA = (() => {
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

function evaluateFormula(expr, vars = {}) {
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

function safeEvaluateFormula(expr, vars = {}, fallback = '') {
  try {
    const result = evaluateFormula(expr, vars);
    return result === undefined ? fallback : result;
  } catch {
    return fallback;
  }
}

function interpolateTemplate(template, vars = {}) {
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

return { evaluateFormula, safeEvaluateFormula, interpolateTemplate };
})();

const CATALOG_SPEC = (() => {
const TONE_REF = { $ref: '#/$defs/tone' };
const ACTION_MODE_REF = { $ref: '#/$defs/actionMode' };
const KEY_REF = { $ref: '#/$defs/key' };
const SCALAR_REF = { $ref: '#/$defs/scalar' };
const CELL_REF = { $ref: '#/$defs/cell' };
const BLOCK_REF = { $ref: '#/$defs/block' };

const str = (maxLength = 500, minLength = 0) => (minLength > 0 ? { type: 'string', minLength, maxLength } : { type: 'string', maxLength });
const reqStr = (maxLength = 500) => ({ type: 'string', minLength: 1, maxLength });
const num = (extra = {}) => ({ type: 'number', ...extra });
const int = (extra = {}) => ({ type: 'integer', ...extra });
const bool = (def) => (def === undefined ? { type: 'boolean' } : { type: 'boolean', default: def });
const arr = (items, extra = {}) => ({ type: 'array', items, ...extra });
const obj = (properties, required = [], extra = {}) => ({
  type: 'object',
  additionalProperties: false,
  required,
  properties,
  ...extra,
});
const blockDef = (typeName, properties, required = []) => obj(
  { type: { const: typeName }, ...properties },
  ['type', ...required],
);
const childBlocks = (maxItems = 24) => arr(BLOCK_REF, { minItems: 1, maxItems });

const BLOCK_GROUPS = [
  'layout',
  'content',
  'data',
  'media',
  'inputs',
  'widgets',
  'project',
  'dev',
  'manage',
  'evidence',
];

const TYPE_ALIASES = {
  keyvalue: 'kv',
  key_value: 'kv',
  segmentedbar: 'segmented_bar',
  calendarheatmap: 'calendar_heatmap',
  imagesearch: 'image_search',
  listeditor: 'list_editor',
  dateinput: 'date_input',
  textarea: 'textarea',
  optioncards: 'option_cards',
  editabletable: 'editable_table',
  followups: 'follow_ups',
  pullrequest: 'pull_request',
  stacktrace: 'stack_trace',
};

function canonicalizeBlockType(type) {
  if (typeof type !== 'string') return type;
  const trimmed = type.trim();
  if (!trimmed) return trimmed;
  const lower = trimmed.toLowerCase();
  if (Object.hasOwn(TYPE_ALIASES, lower)) return TYPE_ALIASES[lower];
  const snake = trimmed
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[-\s]+/g, '_')
    .toLowerCase();
  return Object.hasOwn(TYPE_ALIASES, snake) ? TYPE_ALIASES[snake] : snake;
}

const BLOCK_CATALOG_ENTRIES = [
  // ===================== 1. LAYOUT (8) =====================
  {
    type: 'card',
    group: 'layout',
    description: 'Nested sub-card container with optional title, tone, and child blocks.',
    schema: blockDef('card', {
      title: str(200),
      subtitle: str(300),
      tone: TONE_REF,
      blocks: childBlocks(16),
    }, ['blocks']),
    example: { type: 'card', title: '子卡片容器', subtitle: '支持嵌套布局', blocks: [{ type: 'text', text: '嵌套在子卡片内的说明文本。' }] },
  },
  {
    type: 'row',
    group: 'layout',
    description: 'Horizontal multi-column layout of child blocks.',
    schema: blockDef('row', {
      gap: int({ minimum: 0, maximum: 32 }),
      align: { type: 'string', enum: ['start', 'center', 'end', 'stretch'], default: 'stretch' },
      blocks: childBlocks(8),
    }, ['blocks']),
    example: {
      type: 'row',
      blocks: [
        { type: 'metric', label: '当前并发', value: '1,240', delta: '+8%' },
        { type: 'metric', label: '平均延迟', value: '42ms', delta: '-6ms', tone: 'success' },
      ],
    },
  },
  {
    type: 'stack',
    group: 'layout',
    description: 'Vertical stack container for grouping blocks.',
    schema: blockDef('stack', {
      gap: int({ minimum: 0, maximum: 32 }),
      blocks: childBlocks(16),
    }, ['blocks']),
    example: {
      type: 'stack',
      blocks: [
        { type: 'badge', label: 'v0.2.0', tone: 'info' },
        { type: 'text', text: '垂直堆叠多个组件块。' },
      ],
    },
  },
  {
    type: 'grid',
    group: 'layout',
    description: 'Responsive CSS grid of child blocks (1..4 columns).',
    schema: blockDef('grid', {
      columns: int({ minimum: 1, maximum: 4, default: 2 }),
      blocks: childBlocks(16),
    }, ['blocks']),
    example: {
      type: 'grid',
      columns: 2,
      blocks: [
        { type: 'metric', label: '节点数', value: 12 },
        { type: 'metric', label: '副本数', value: 3 },
      ],
    },
  },
  {
    type: 'tabs',
    group: 'layout',
    description: 'Local tabbed container switching between nested block views without model calls.',
    schema: blockDef('tabs', {
      defaultTab: str(80),
      items: arr(obj({
        id: str(80),
        label: reqStr(120),
        badge: str(40),
        blocks: childBlocks(16),
      }, ['label', 'blocks']), { minItems: 1, maxItems: 8 }),
    }, ['items']),
    example: {
      type: 'tabs',
      items: [
        { id: 'overview', label: '概览', blocks: [{ type: 'text', text: '概览标签页内容。' }] },
        { id: 'risks', label: '风险', badge: '2', blocks: [{ type: 'callout', title: '注意', text: '需提前演练回滚脚本。', tone: 'warn' }] },
      ],
    },
  },
  {
    type: 'details',
    group: 'layout',
    description: 'Collapsible disclosure section for secondary diagnostics or nested blocks.',
    schema: blockDef('details', {
      summary: reqStr(200),
      open: bool(false),
      text: str(4000),
      blocks: arr(BLOCK_REF, { minItems: 1, maxItems: 12 }),
    }, ['summary']),
    example: { type: 'details', summary: '展开查看详细排查日志', text: '14:02:11 gateway retry succeeded in 18ms' },
  },
  {
    type: 'divider',
    group: 'layout',
    description: 'Horizontal section separator with optional label.',
    schema: blockDef('divider', {
      label: str(120),
    }),
    example: { type: 'divider', label: '分区' },
  },
  {
    type: 'carousel',
    group: 'layout',
    description: 'Interactive slide carousel stepping through child panels locally.',
    schema: blockDef('carousel', {
      items: arr(obj({
        title: str(160),
        caption: str(240),
        blocks: childBlocks(8),
      }, ['blocks']), { minItems: 1, maxItems: 12 }),
    }, ['items']),
    example: {
      type: 'carousel',
      items: [
        { title: '步骤 1：备份', blocks: [{ type: 'text', text: '先创建全量快照并校验校验和。' }] },
        { title: '步骤 2：切换', blocks: [{ type: 'text', text: '按 10% → 50% → 100% 灰度放量。' }] },
      ],
    },
  },

  // ===================== 2. CONTENT (12 Paseo + stats = 13) =====================
  {
    type: 'text',
    group: 'content',
    description: 'Plain text paragraph with optional tone, bold emphasis, or reactive formula template.',
    schema: blockDef('text', {
      text: reqStr(4000),
      tone: TONE_REF,
      strong: bool(false),
    }, ['text']),
    example: { type: 'text', text: 'Hello' },
  },
  {
    type: 'callout',
    group: 'content',
    description: 'Highlighted summary, tip, warning, or error box.',
    schema: blockDef('callout', {
      title: str(200),
      text: reqStr(4000),
      tone: TONE_REF,
    }, ['text']),
    example: { type: 'callout', title: 'Note', text: 'Read this', tone: 'info' },
  },
  {
    type: 'draft',
    group: 'content',
    description: 'Editable copy/reply/email/PR draft block with copy and insert-to-composer actions.',
    schema: blockDef('draft', {
      title: str(160),
      text: reqStr(12000),
      editable: bool(true),
      actionLabel: str(80),
      mode: ACTION_MODE_REF,
    }, ['text']),
    example: { type: 'draft', title: '发布通知草稿', text: '各位好，支付网关将于今晚 22:00 进行无感灰度升级。' },
  },
  {
    type: 'metric',
    group: 'content',
    description: 'Single KPI metric tile supporting static values or reactive formula expressions.',
    schema: blockDef('metric', {
      label: reqStr(120),
      value: { oneOf: [num(), str(80)] },
      expr: str(240),
      prefix: str(24),
      suffix: str(24),
      delta: { oneOf: [num(), str(80)] },
      hint: str(240),
      tone: TONE_REF,
    }, ['label']),
    example: { type: 'metric', label: '预估月成本', value: '$348', delta: '-12%', tone: 'success' },
  },
  {
    type: 'stats',
    group: 'content',
    description: '2-4 headline KPI metrics in a responsive row.',
    schema: blockDef('stats', {
      items: arr(obj({
        label: reqStr(120),
        value: { oneOf: [num(), str(80)] },
        expr: str(240),
        delta: { oneOf: [num(), str(80)] },
        hint: str(240),
      }, ['label']), { minItems: 2, maxItems: 4 }),
    }, ['items']),
    example: { type: 'stats', items: [{ label: 'Count', value: 2 }, { label: 'Rate', value: '50%' }] },
  },
  {
    type: 'badge',
    group: 'content',
    description: 'Inline status pill / badge or list of tags.',
    schema: blockDef('badge', {
      label: reqStr(120),
      tone: TONE_REF,
      icon: str(32),
    }, ['label']),
    example: { type: 'badge', label: '已通过', tone: 'success' },
  },
  {
    type: 'icon',
    group: 'content',
    description: 'Named semantic icon chip with optional label and tone.',
    schema: blockDef('icon', {
      name: reqStr(60),
      label: str(120),
      tone: TONE_REF,
      size: int({ minimum: 12, maximum: 48 }),
    }, ['name']),
    example: { type: 'icon', name: 'shield', label: '安全校验通过', tone: 'success' },
  },
  {
    type: 'kv',
    group: 'content',
    description: 'Compact 1-4 column key-value definition grid (alias: KeyValue).',
    schema: blockDef('kv', {
      items: arr(obj({ k: reqStr(120), v: SCALAR_REF }, ['k', 'v']), { minItems: 1, maxItems: 12 }),
      columns: int({ minimum: 1, maximum: 4, default: 2 }),
    }, ['items']),
    example: { type: 'kv', items: [{ k: 'Name', v: 'DSH' }] },
  },
  {
    type: 'image',
    group: 'content',
    description: 'Safe image preview card (supports data:image/* inline previews or descriptive placeholder without external leaks).',
    schema: blockDef('image', {
      src: str(4000),
      alt: reqStr(240),
      caption: str(240),
      aspect: str(24),
    }, ['alt']),
    example: { type: 'image', alt: '系统拓扑示意图占位', caption: '安全离线预览模式' },
  },
  {
    type: 'file',
    group: 'content',
    description: 'File reference pill/card with path, language, size, and line range metadata.',
    schema: blockDef('file', {
      path: reqStr(400),
      name: str(160),
      lines: str(40),
      size: str(40),
      summary: str(300),
      tone: TONE_REF,
    }, ['path']),
    example: { type: 'file', path: 'renderers/mermaid.js', lines: 'L1-L552', size: '18.8 KB', summary: 'Mermaid 懒加载渲染与净化器' },
  },
  {
    type: 'entity',
    group: 'content',
    description: 'Structured entity summary card (person, service, repo, or issue) with metadata tags.',
    schema: blockDef('entity', {
      name: reqStr(160),
      kind: str(80),
      subtitle: str(240),
      status: str(80),
      tone: TONE_REF,
      meta: arr(obj({ k: reqStr(80), v: SCALAR_REF }, ['k', 'v']), { maxItems: 8 }),
    }, ['name']),
    example: { type: 'entity', name: 'payment-gateway', kind: 'Service', status: 'Healthy', tone: 'success', meta: [{ k: 'Owner', v: 'Core Pay' }, { k: 'Region', v: 'cn-east' }] },
  },
  {
    type: 'sources',
    group: 'content',
    description: 'Citations and reference list displayed as chips or rows.',
    schema: blockDef('sources', {
      items: arr(obj({
        title: reqStr(200),
        ref: str(400),
        snippet: str(400),
        kind: str(60),
      }, ['title']), { minItems: 1, maxItems: 20 }),
      layout: { type: 'string', enum: ['list', 'chips'], default: 'list' },
    }, ['items']),
    example: { type: 'sources', layout: 'chips', items: [{ title: 'DESIGN.md §4.3', ref: 'DESIGN.md#L198' }, { title: 'dsl.schema.json', ref: 'dsl.schema.json' }] },
  },
  {
    type: 'list',
    group: 'content',
    description: 'Ordered or unordered list with optional item hints and inline comment actions.',
    schema: blockDef('list', {
      items: arr({
        oneOf: [
          reqStr(500),
          obj({ text: reqStr(500), hint: str(240), tone: TONE_REF }, ['text']),
        ],
      }, { minItems: 1, maxItems: 20 }),
      ordered: bool(false),
      commentable: bool(false),
    }, ['items']),
    example: { type: 'list', ordered: true, items: ['One', { text: 'Two', hint: 'Hint' }] },
  },

  // ===================== 3. DATA (15 Paseo + mermaid = 16) =====================
  {
    type: 'table',
    group: 'data',
    description: 'Sortable data table with numeric right-alignment, row truncation, and optional row comments.',
    schema: blockDef('table', {
      columns: arr(obj({
        key: KEY_REF,
        title: reqStr(120),
        align: { type: 'string', enum: ['left', 'center', 'right'] },
        format: { type: 'string', enum: ['text', 'number', 'integer', 'percent', 'date'] },
      }, ['key', 'title']), { minItems: 1, maxItems: 12 }),
      rows: arr({ type: 'object', additionalProperties: CELL_REF }, { maxItems: 500 }),
      sortable: bool(false),
      commentable: bool(false),
      caption: str(240),
      maxRows: int({ minimum: 1, maximum: 500, default: 50 }),
    }, ['columns', 'rows']),
    example: { type: 'table', columns: [{ key: 'name', title: 'Name' }], rows: [{ name: 'A' }] },
  },
  {
    type: 'chart',
    group: 'data',
    description: 'Inline SVG charts: line, area, bar (grouped/stacked), scatter, pie, donut, radar, funnel, heatmap.',
    schema: blockDef('chart', {
      variant: { type: 'string', enum: ['line', 'area', 'bar', 'scatter', 'pie', 'donut', 'radar', 'funnel', 'heatmap'] },
      series: arr(obj({
        name: reqStr(120),
        points: arr(obj({
          x: { oneOf: [num(), str(120)] },
          y: num(),
        }, ['x', 'y']), { minItems: 1, maxItems: 200 }),
      }, ['name', 'points']), { minItems: 1, maxItems: 8 }),
      stacked: bool(false),
      smooth: bool(true),
      yMin: num(),
      yMax: num(),
      legend: bool(true),
    }, ['variant', 'series']),
    example: { type: 'chart', variant: 'line', series: [{ name: 'A', points: [{ x: 0, y: -1 }, { x: 1, y: 2 }] }] },
  },
  {
    type: 'sparkline',
    group: 'data',
    description: 'Compact inline SVG trend sparkline with headline value and delta.',
    schema: blockDef('sparkline', {
      label: str(120),
      values: arr(num(), { minItems: 2, maxItems: 100 }),
      value: { oneOf: [num(), str(60)] },
      delta: str(60),
      tone: TONE_REF,
    }, ['values']),
    example: { type: 'sparkline', label: '错误率走势', values: [0.8, 0.6, 0.7, 0.4, 0.3, 0.25], value: '0.25%', delta: '-68%', tone: 'success' },
  },
  {
    type: 'progress',
    group: 'data',
    description: 'Completion or quota progress bars.',
    schema: blockDef('progress', {
      items: arr(obj({
        label: reqStr(120),
        value: num({ minimum: 0 }),
        max: num({ exclusiveMinimum: 0 }),
        tone: TONE_REF,
      }, ['label', 'value']), { minItems: 1, maxItems: 8 }),
      showValue: bool(true),
    }, ['items']),
    example: { type: 'progress', items: [{ label: 'Done', value: 40, max: 100 }] },
  },
  {
    type: 'gauge',
    group: 'data',
    description: 'Radial SVG gauge dial for scores, utilization, or SLA percentages.',
    schema: blockDef('gauge', {
      label: reqStr(120),
      value: num(),
      expr: str(240),
      min: num({ default: 0 }),
      max: num({ default: 100 }),
      unit: str(24),
      tone: TONE_REF,
      hint: str(200),
    }, ['label']),
    example: { type: 'gauge', label: '健康评分', value: 92, max: 100, unit: '分', tone: 'success' },
  },
  {
    type: 'segmented_bar',
    group: 'data',
    description: 'Proportional horizontal stacked breakdown bar with legend.',
    schema: blockDef('segmented_bar', {
      title: str(160),
      segments: arr(obj({
        label: reqStr(120),
        value: num({ minimum: 0 }),
        tone: TONE_REF,
      }, ['label', 'value']), { minItems: 1, maxItems: 10 }),
    }, ['segments']),
    example: {
      type: 'segmented_bar',
      title: '测试分布',
      segments: [
        { label: '通过', value: 84, tone: 'success' },
        { label: '跳过', value: 10, tone: 'warn' },
        { label: '失败', value: 6, tone: 'error' },
      ],
    },
  },
  {
    type: 'steps',
    group: 'data',
    description: 'Horizontal or vertical multi-step workflow tracker with status and optional comments.',
    schema: blockDef('steps', {
      items: arr(obj({
        label: reqStr(120),
        description: str(400),
        status: { type: 'string', enum: ['done', 'active', 'pending', 'error'], default: 'pending' },
        tone: TONE_REF,
      }, ['label']), { minItems: 1, maxItems: 12 }),
      commentable: bool(false),
    }, ['items']),
    example: {
      type: 'steps',
      items: [
        { label: '架构评审', status: 'done' },
        { label: '双写验证', status: 'active' },
        { label: '全量切流', status: 'pending' },
      ],
    },
  },
  {
    type: 'timeline',
    group: 'data',
    description: 'Vertical chronological event rail with optional comments.',
    schema: blockDef('timeline', {
      items: arr(obj({
        label: reqStr(120),
        at: str(100),
        text: str(1000),
        tone: TONE_REF,
      }, ['label']), { minItems: 1, maxItems: 20 }),
      commentable: bool(false),
    }, ['items']),
    example: { type: 'timeline', items: [{ label: 'Started', at: 'Today' }] },
  },
  {
    type: 'calendar',
    group: 'data',
    description: 'Monthly schedule grid highlighting dated events.',
    schema: blockDef('calendar', {
      month: reqStr(20),
      events: arr(obj({
        date: reqStr(20),
        label: reqStr(120),
        tone: TONE_REF,
      }, ['date', 'label']), { maxItems: 60 }),
    }, ['month']),
    example: {
      type: 'calendar',
      month: '2026-11',
      events: [
        { date: '2026-11-12', label: '灰度启动', tone: 'info' },
        { date: '2026-11-27', label: '正式发布', tone: 'success' },
      ],
    },
  },
  {
    type: 'calendar_heatmap',
    group: 'data',
    description: 'Contribution-style activity heatmap grid.',
    schema: blockDef('calendar_heatmap', {
      title: str(160),
      cells: arr(obj({
        date: reqStr(20),
        value: num({ minimum: 0 }),
        label: str(120),
      }, ['date', 'value']), { minItems: 1, maxItems: 370 }),
    }, ['cells']),
    example: {
      type: 'calendar_heatmap',
      title: '近 7 天提交活跃度',
      cells: [
        { date: '2026-11-21', value: 2 },
        { date: '2026-11-22', value: 5 },
        { date: '2026-11-23', value: 1 },
        { date: '2026-11-24', value: 8 },
        { date: '2026-11-25', value: 4 },
        { date: '2026-11-26', value: 6 },
        { date: '2026-11-27', value: 9 },
      ],
    },
  },
  {
    type: 'tree',
    group: 'data',
    description: 'Interactive collapsible hierarchy tree (files, modules, or org nodes).',
    schema: blockDef('tree', {
      title: str(160),
      nodes: arr({ $ref: '#/$defs/treeNode' }, { minItems: 1, maxItems: 50 }),
    }, ['nodes']),
    example: {
      type: 'tree',
      title: '插件结构',
      nodes: [
        { label: 'lib/', badge: 'host', children: [{ label: 'index.js' }, { label: 'dsl.js' }, { label: 'formula.js' }] },
        { label: 'renderers/', badge: 'client', children: [{ label: 'mermaid.js' }, { label: 'chart.js' }] },
      ],
    },
  },
  {
    type: 'code',
    group: 'data',
    description: 'Plain monospace code/config block.',
    schema: blockDef('code', {
      language: { type: 'string', maxLength: 32, pattern: '^[A-Za-z0-9_+.-]*$' },
      text: reqStr(20000),
      caption: str(240),
    }, ['text']),
    example: { type: 'code', language: 'json', text: '{"ok":true}' },
  },
  {
    type: 'snippet',
    group: 'data',
    description: 'File-referenced code snippet with line numbers and optional highlighted lines.',
    schema: blockDef('snippet', {
      path: str(300),
      language: str(32),
      startLine: int({ minimum: 1, default: 1 }),
      highlight: arr(int({ minimum: 1 }), { maxItems: 40 }),
      code: reqStr(20000),
    }, ['code']),
    example: { type: 'snippet', path: 'lib/formula.js', startLine: 1, highlight: [2], code: 'export function evalExpr(s) {\n  return parse(s);\n}' },
  },
  {
    type: 'diff',
    group: 'data',
    description: 'Unified code diff viewer with add/remove line styling.',
    schema: blockDef('diff', {
      path: str(300),
      hunks: arr(obj({
        header: str(200),
        lines: arr(str(1000), { minItems: 1, maxItems: 200 }),
      }, ['lines']), { minItems: 1, maxItems: 20 }),
    }, ['hunks']),
    example: { type: 'diff', path: 'styles.css', hunks: [{ header: '@@ -104,1 +104,1 @@', lines: ['-border: 1px solid var(--dsw-genui-tone);', '+border: 1px solid var(--dsh-genui-tone);'] }] },
  },
  {
    type: 'diagram',
    group: 'data',
    description: 'Structured node-and-edge SVG diagram or Mermaid diagram source.',
    schema: blockDef('diagram', {
      direction: { type: 'string', enum: ['LR', 'TB'], default: 'LR' },
      mermaid: str(20000),
      nodes: arr(obj({
        id: KEY_REF,
        label: reqStr(120),
        group: str(80),
        tone: TONE_REF,
      }, ['id', 'label']), { maxItems: 40 }),
      edges: arr(obj({
        from: KEY_REF,
        to: KEY_REF,
        label: str(80),
      }, ['from', 'to']), { maxItems: 80 }),
      caption: str(240),
    }),
    example: {
      type: 'diagram',
      direction: 'LR',
      nodes: [{ id: 'a', label: 'Client', tone: 'info' }, { id: 'b', label: 'Gateway' }, { id: 'c', label: 'DB', tone: 'success' }],
      edges: [{ from: 'a', to: 'b', label: 'HTTPS' }, { from: 'b', to: 'c', label: 'SQL' }],
    },
  },
  {
    type: 'mermaid',
    group: 'data',
    description: 'Mermaid diagram block rendered via lazily loaded client.mermaid.js.',
    schema: blockDef('mermaid', {
      code: reqStr(20000),
      caption: str(240),
    }, ['code']),
    example: { type: 'mermaid', code: 'flowchart LR\n  A[Start] --> B[End]', caption: 'Flow' },
  },

  // ===================== 4. MEDIA (4) =====================
  {
    type: 'image_search',
    group: 'media',
    description: 'Offline-safe curated image search summary cards (zero external proxy fetches).',
    schema: blockDef('image_search', {
      query: reqStr(200),
      items: arr(obj({
        title: reqStr(160),
        caption: str(240),
        src: str(4000),
        aspect: str(24),
        source: str(160),
      }, ['title']), { maxItems: 12 }),
    }, ['query']),
    example: { type: 'image_search', query: '深色仪表盘参考', items: [{ title: '深色监控面板布局', source: 'Design Kit', aspect: '16:9' }] },
  },
  {
    type: 'gallery',
    group: 'media',
    description: 'Multi-item visual gallery grid/strip with click-to-inspect lightbox.',
    schema: blockDef('gallery', {
      layout: { type: 'string', enum: ['grid', 'strip'], default: 'grid' },
      items: arr(obj({
        title: reqStr(160),
        caption: str(240),
        src: str(4000),
        tag: str(60),
      }, ['title']), { minItems: 1, maxItems: 16 }),
    }, ['items']),
    example: { type: 'gallery', items: [{ title: '架构视图', tag: 'Mermaid' }, { title: '趋势图表', tag: 'SVG' }] },
  },
  {
    type: 'map',
    group: 'media',
    description: 'Offline interactive SVG schematic coordinate map with selectable pins and routes.',
    schema: blockDef('map', {
      title: str(160),
      pins: arr(obj({
        id: str(80),
        label: reqStr(120),
        lat: num({ minimum: -90, maximum: 90 }),
        lng: num({ minimum: -180, maximum: 180 }),
        note: str(240),
        tone: TONE_REF,
      }, ['label', 'lat', 'lng']), { minItems: 1, maxItems: 40 }),
      route: bool(false),
    }, ['pins']),
    example: {
      type: 'map',
      title: '多活机房分布',
      route: true,
      pins: [
        { label: '上海主中心', lat: 31.23, lng: 121.47, tone: 'success' },
        { label: '北京容灾', lat: 39.9, lng: 116.4, tone: 'info' },
        { label: '深圳边缘', lat: 22.54, lng: 114.05, tone: 'warn' },
      ],
    },
  },
  {
    type: 'hotspots',
    group: 'media',
    description: 'Interactive annotated canvas with clickable percentage-positioned hotspot markers.',
    schema: blockDef('hotspots', {
      title: str(160),
      alt: str(240),
      src: str(4000),
      points: arr(obj({
        x: num({ minimum: 0, maximum: 100 }),
        y: num({ minimum: 0, maximum: 100 }),
        label: reqStr(120),
        detail: str(400),
        tone: TONE_REF,
      }, ['x', 'y', 'label']), { minItems: 1, maxItems: 20 }),
    }, ['points']),
    example: {
      type: 'hotspots',
      title: '界面热区标注',
      points: [
        { x: 25, y: 35, label: '侧边栏入口', detail: '快速打开 Gallery 与 Playground' },
        { x: 72, y: 60, label: '批注队列', detail: '汇总多项修改意见后统一回填' },
      ],
    },
  },

  // ===================== 5. INPUTS (19 Paseo + buttons = 20) =====================
  {
    type: 'slider',
    group: 'inputs',
    description: 'Interactive range slider bound to card reactive state for zero-latency local recalculation.',
    schema: blockDef('slider', {
      label: reqStr(120),
      bind: KEY_REF,
      min: num(),
      max: num(),
      step: num({ exclusiveMinimum: 0 }),
      value: num(),
      unit: str(24),
    }, ['label', 'min', 'max']),
    example: { type: 'slider', label: '席位数', bind: 'seats', min: 1, max: 100, step: 1, value: 12, unit: '人' },
  },
  {
    type: 'stepper',
    group: 'inputs',
    description: 'Increment/decrement numeric stepper bound to local card state.',
    schema: blockDef('stepper', {
      label: reqStr(120),
      bind: KEY_REF,
      min: num(),
      max: num(),
      step: num({ exclusiveMinimum: 0 }),
      value: num(),
      unit: str(24),
    }, ['label']),
    example: { type: 'stepper', label: '副本数', bind: 'replicas', min: 1, max: 16, step: 1, value: 3 },
  },
  {
    type: 'toggle',
    group: 'inputs',
    description: 'Boolean toggle switch bound to card state.',
    schema: blockDef('toggle', {
      label: reqStr(120),
      bind: KEY_REF,
      value: bool(false),
      hint: str(240),
    }, ['label']),
    example: { type: 'toggle', label: '启用自动熔断回滚', bind: 'autoRollback', value: true },
  },
  {
    type: 'choice',
    group: 'inputs',
    description: 'Segmented pill selector bound to card state or queued reply, with optional Other input.',
    schema: blockDef('choice', {
      label: str(120),
      bind: KEY_REF,
      options: arr(reqStr(120), { minItems: 2, maxItems: 12 }),
      value: str(120),
      multiple: bool(false),
      allowOther: bool(false),
    }, ['options']),
    example: { type: 'choice', label: '版本套餐', bind: 'plan', options: ['Basic', 'Pro', 'Enterprise'], value: 'Pro' },
  },
  {
    type: 'radio',
    group: 'inputs',
    description: 'Radio group with descriptions and optional Other input.',
    schema: blockDef('radio', {
      label: str(120),
      bind: KEY_REF,
      options: arr({ oneOf: [reqStr(120), obj({ value: reqStr(120), label: reqStr(120), hint: str(240) }, ['value', 'label'])] }, { minItems: 2, maxItems: 12 }),
      value: str(120),
      allowOther: bool(false),
    }, ['options']),
    example: { type: 'radio', label: '发布窗口', bind: 'window', options: [{ value: 'canary', label: '工作日灰度' }, { value: 'night', label: '夜间低峰' }], value: 'canary' },
  },
  {
    type: 'select',
    group: 'inputs',
    description: 'Standalone dropdown selector bound to card state.',
    schema: blockDef('select', {
      label: reqStr(120),
      bind: KEY_REF,
      options: arr(reqStr(120), { minItems: 1, maxItems: 30 }),
      value: str(120),
    }, ['label', 'options']),
    example: { type: 'select', label: '部署区域', bind: 'region', options: ['cn-east', 'cn-north', 'ap-southeast'], value: 'cn-east' },
  },
  {
    type: 'checklist',
    group: 'inputs',
    description: 'Interactive task checklist with queue-reply action, item comments, and optional Other input.',
    schema: blockDef('checklist', {
      title: str(160),
      items: arr(obj({
        id: str(80),
        label: reqStr(240),
        checked: bool(false),
        hint: str(240),
        tone: TONE_REF,
      }, ['label']), { minItems: 1, maxItems: 30 }),
      commentable: bool(false),
      allowOther: bool(false),
      submitPrompt: str(400),
      mode: ACTION_MODE_REF,
    }, ['items']),
    example: { type: 'checklist', title: '上线前检查', items: [{ label: '完成全量备份', checked: true }, { label: '确认回滚脚本', checked: false }] },
  },
  {
    type: 'list_editor',
    group: 'inputs',
    description: 'Interactive add/remove/reorder string list editor with queue/draft submission.',
    schema: blockDef('list_editor', {
      label: reqStr(120),
      bind: KEY_REF,
      items: arr(reqStr(240), { maxItems: 30 }),
      placeholder: str(160),
      mode: ACTION_MODE_REF,
    }, ['label']),
    example: { type: 'list_editor', label: '白名单域名', items: ['api.example.com', 'pay.example.com'] },
  },
  {
    type: 'input',
    group: 'inputs',
    description: 'Standalone single-line text or number input bound to card state.',
    schema: blockDef('input', {
      label: reqStr(120),
      bind: KEY_REF,
      placeholder: str(160),
      value: { oneOf: [str(1000), num()] },
      kind: { type: 'string', enum: ['text', 'number'], default: 'text' },
    }, ['label']),
    example: { type: 'input', label: '服务名称', bind: 'service', value: 'payment-gateway' },
  },
  {
    type: 'textarea',
    group: 'inputs',
    description: 'Standalone multi-line text input bound to card state.',
    schema: blockDef('textarea', {
      label: reqStr(120),
      bind: KEY_REF,
      placeholder: str(200),
      value: str(4000),
      rows: int({ minimum: 2, maximum: 12, default: 3 }),
    }, ['label']),
    example: { type: 'textarea', label: '变更说明', bind: 'notes', placeholder: '填写补充上下文…' },
  },
  {
    type: 'date_input',
    group: 'inputs',
    description: 'Standalone date picker bound to card state.',
    schema: blockDef('date_input', {
      label: reqStr(120),
      bind: KEY_REF,
      value: str(40),
    }, ['label']),
    example: { type: 'date_input', label: '目标发布日', bind: 'releaseDate', value: '2026-11-30' },
  },
  {
    type: 'rating',
    group: 'inputs',
    description: 'Interactive star/score rating selector bound to card state.',
    schema: blockDef('rating', {
      label: reqStr(120),
      bind: KEY_REF,
      max: int({ minimum: 3, maximum: 10, default: 5 }),
      value: int({ minimum: 0, maximum: 10, default: 0 }),
    }, ['label']),
    example: { type: 'rating', label: '方案信心评分', bind: 'confidence', max: 5, value: 4 },
  },
  {
    type: 'option_cards',
    group: 'inputs',
    description: 'Rich selectable option cards (single or multi-select) with queue/draft action, comments, and Other.',
    schema: blockDef('option_cards', {
      items: arr(obj({
        id: str(80),
        title: reqStr(160),
        description: str(400),
        badge: str(60),
        prompt: str(1000),
        tone: TONE_REF,
      }, ['title']), { minItems: 1, maxItems: 8 }),
      multiple: bool(false),
      commentable: bool(false),
      allowOther: bool(false),
      mode: ACTION_MODE_REF,
    }, ['items']),
    example: {
      type: 'option_cards',
      items: [
        { title: '原地灰度升级', description: '停机窗口 < 5 分钟', badge: '推荐', tone: 'success' },
        { title: '蓝绿双集群切换', description: '回滚瞬时完成，资源翻倍', badge: '高可用', tone: 'info' },
      ],
    },
  },
  {
    type: 'swatches',
    group: 'inputs',
    description: 'Color swatch picker bound to card state.',
    schema: blockDef('swatches', {
      label: str(120),
      bind: KEY_REF,
      items: arr(obj({
        name: reqStr(80),
        color: { type: 'string', pattern: '^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$' },
      }, ['name', 'color']), { minItems: 1, maxItems: 16 }),
      value: str(80),
    }, ['items']),
    example: { type: 'swatches', label: '主题强调色', bind: 'accent', items: [{ name: 'Blue', color: '#1570ef' }, { name: 'Green', color: '#12b76a' }, { name: 'Violet', color: '#7a5af8' }], value: 'Blue' },
  },
  {
    type: 'editable_table',
    group: 'inputs',
    description: 'Locally editable data table with optional column totals and structured submit.',
    schema: blockDef('editable_table', {
      columns: arr(obj({
        key: KEY_REF,
        title: reqStr(120),
        kind: { type: 'string', enum: ['text', 'number'], default: 'text' },
      }, ['key', 'title']), { minItems: 1, maxItems: 8 }),
      rows: arr({ type: 'object', additionalProperties: CELL_REF }, { minItems: 1, maxItems: 50 }),
      submitPrompt: str(400),
      mode: ACTION_MODE_REF,
    }, ['columns', 'rows']),
    example: {
      type: 'editable_table',
      columns: [{ key: 'service', title: '服务' }, { key: 'replicas', title: '副本数', kind: 'number' }],
      rows: [{ service: 'gateway', replicas: 4 }, { service: 'ledger', replicas: 2 }],
    },
  },
  {
    type: 'button',
    group: 'inputs',
    description: 'Single action button supporting draft, send, or queue modes and template interpolation.',
    schema: blockDef('button', {
      label: reqStr(120),
      prompt: reqStr(2000),
      tone: TONE_REF,
      hint: str(240),
      mode: ACTION_MODE_REF,
    }, ['label', 'prompt']),
    example: { type: 'button', label: '采用当前配置', prompt: '确认采用当前参数继续生成脚本。', tone: 'info' },
  },
  {
    type: 'buttons',
    group: 'inputs',
    description: 'Action button group supporting draft, send, or queue modes and optional Other free-text input.',
    schema: blockDef('buttons', {
      items: arr(obj({
        label: reqStr(120),
        prompt: reqStr(2000),
        tone: TONE_REF,
        hint: str(240),
      }, ['label', 'prompt']), { minItems: 1, maxItems: 6 }),
      mode: ACTION_MODE_REF,
      layout: { type: 'string', enum: ['row', 'wrap', 'stack'], default: 'row' },
      allowOther: bool(false),
    }, ['items']),
    example: { type: 'buttons', items: [{ label: 'Go', prompt: 'Choose Go and explain why.' }] },
  },
  {
    type: 'form',
    group: 'inputs',
    description: 'Typed form with 7 field kinds (including slider) and optional live local computed formula metrics.',
    schema: blockDef('form', {
      fields: arr(obj({
        key: KEY_REF,
        label: reqStr(120),
        kind: { type: 'string', enum: ['text', 'textarea', 'number', 'slider', 'select', 'checkbox', 'date'] },
        options: arr(reqStr(120), { minItems: 1, maxItems: 20, uniqueItems: true }),
        value: { oneOf: [str(2000), num(), bool()] },
        min: num(),
        max: num(),
        step: num({ exclusiveMinimum: 0 }),
        unit: str(24),
      }, ['key', 'label', 'kind'], {
        allOf: [{
          if: { properties: { kind: { const: 'select' } }, required: ['kind'] },
          then: { required: ['options'] },
        }],
      }), { minItems: 1, maxItems: 16 }),
      computed: arr(obj({
        label: reqStr(120),
        expr: reqStr(240),
        prefix: str(24),
        suffix: str(24),
        hint: str(200),
      }, ['label', 'expr']), { maxItems: 6 }),
      submitLabel: { type: 'string', minLength: 1, maxLength: 80, default: '提交' },
      submitPrompt: reqStr(2000),
      mode: ACTION_MODE_REF,
    }, ['fields', 'submitPrompt']),
    example: { type: 'form', fields: [{ key: 'name', label: 'Name', kind: 'text' }], submitPrompt: 'Use these values:' },
  },
  {
    type: 'follow_ups',
    group: 'inputs',
    description: 'Suggested next-step prompt chips with draft/queue/send support.',
    schema: blockDef('follow_ups', {
      items: arr({ oneOf: [reqStr(300), obj({ label: reqStr(160), prompt: reqStr(1000) }, ['label', 'prompt'])] }, { minItems: 1, maxItems: 8 }),
      mode: ACTION_MODE_REF,
    }, ['items']),
    example: { type: 'follow_ups', items: ['给出回滚脚本', '补充压测方案', '生成值班检查表'] },
  },
  {
    type: 'other',
    group: 'inputs',
    description: 'Free-text supplement box allowing users to add an unlisted option to the reply queue or composer.',
    schema: blockDef('other', {
      label: str(120),
      placeholder: str(200),
      promptPrefix: str(200),
      mode: ACTION_MODE_REF,
    }),
    example: { type: 'other', label: '补充其他要求', placeholder: '输入未列出的约束条件…' },
  },

  // ===================== 6. WIDGETS (4) =====================
  {
    type: 'timer',
    group: 'widgets',
    description: 'Interactive local countdown or stopwatch timer.',
    schema: blockDef('timer', {
      label: str(120),
      seconds: int({ minimum: 0, maximum: 86400, default: 300 }),
      mode: { type: 'string', enum: ['countdown', 'stopwatch'], default: 'countdown' },
    }),
    example: { type: 'timer', label: '灰度观察窗口', seconds: 900, mode: 'countdown' },
  },
  {
    type: 'quiz',
    group: 'widgets',
    description: 'Interactive multiple-choice knowledge check with local scoring and explanations.',
    schema: blockDef('quiz', {
      title: str(160),
      questions: arr(obj({
        question: reqStr(400),
        options: arr(reqStr(200), { minItems: 2, maxItems: 6 }),
        answer: int({ minimum: 0, maximum: 5 }),
        explanation: str(400),
      }, ['question', 'options', 'answer']), { minItems: 1, maxItems: 10 }),
    }, ['questions']),
    example: {
      type: 'quiz',
      title: '幂等性自测',
      questions: [{ question: '下列哪个 HTTP 方法天然满足幂等性？', options: ['POST', 'PUT', 'CONNECT'], answer: 1, explanation: 'PUT 多次执行相同请求应产生一致的资源状态。' }],
    },
  },
  {
    type: 'flashcards',
    group: 'widgets',
    description: 'Interactive flip flashcards for review or onboarding.',
    schema: blockDef('flashcards', {
      items: arr(obj({
        front: reqStr(400),
        back: reqStr(800),
        tag: str(60),
      }, ['front', 'back']), { minItems: 1, maxItems: 20 }),
    }, ['items']),
    example: { type: 'flashcards', items: [{ front: 'volatile() 在 DSH 中的作用？', back: '标记配置字段为可热更新，并由 dsh-settings 暴露给 Plugins 配置页。', tag: 'DSH' }] },
  },
  {
    type: 'walkthrough',
    group: 'widgets',
    description: 'Interactive step-by-step guided tour with previous/next controls.',
    schema: blockDef('walkthrough', {
      title: str(160),
      steps: arr(obj({
        title: reqStr(160),
        body: reqStr(1200),
        code: str(4000),
      }, ['title', 'body']), { minItems: 1, maxItems: 12 }),
    }, ['steps']),
    example: {
      type: 'walkthrough',
      title: '插件本地安装引导',
      steps: [
        { title: '1. 安装依赖', body: '在仓库根目录执行 npm ci 自动触发构建。', code: 'npm ci && npm run verify' },
        { title: '2. 链接到 profile', body: '通过 DSH CLI 将插件添加到 desktop profile。', code: 'dsh plugin --profile desktop add "$PWD"' },
      ],
    },
  },

  // ===================== 7. PROJECT (6) =====================
  {
    type: 'changes',
    group: 'project',
    description: 'Git changed files list with status badges and +/- line counts.',
    schema: blockDef('changes', {
      title: str(160),
      files: arr(obj({
        path: reqStr(400),
        status: { type: 'string', enum: ['added', 'modified', 'deleted', 'renamed'], default: 'modified' },
        additions: int({ minimum: 0 }),
        deletions: int({ minimum: 0 }),
      }, ['path']), { minItems: 1, maxItems: 100 }),
    }, ['files']),
    example: { type: 'changes', files: [{ path: 'renderers/mermaid.js', status: 'added', additions: 552, deletions: 0 }, { path: 'lib/dsl.js', status: 'modified', additions: 60, deletions: 12 }] },
  },
  {
    type: 'commits',
    group: 'project',
    description: 'Commit history log with short SHA, message, author, and timestamp.',
    schema: blockDef('commits', {
      items: arr(obj({
        sha: reqStr(40),
        message: reqStr(300),
        author: str(100),
        at: str(60),
      }, ['sha', 'message']), { minItems: 1, maxItems: 40 }),
    }, ['items']),
    example: { type: 'commits', items: [{ sha: '28a4bff', message: 'feat: expose volatile plugin config and DSH settings UI', author: 'ksnnkyo', at: '2026-11-28' }] },
  },
  {
    type: 'pull_request',
    group: 'project',
    description: 'Pull request summary card with branch, status, reviewers, and diff stats.',
    schema: blockDef('pull_request', {
      number: { oneOf: [int({ minimum: 1 }), reqStr(24)] },
      title: reqStr(240),
      state: { type: 'string', enum: ['open', 'merged', 'draft', 'closed'], default: 'open' },
      author: str(100),
      branch: str(160),
      additions: int({ minimum: 0 }),
      deletions: int({ minimum: 0 }),
      checks: str(120),
    }, ['title']),
    example: { type: 'pull_request', number: 42, title: 'feat: support Mermaid diagrams and 88 GenUI components', state: 'open', author: 'ksnnkyo', branch: 'feat/genui-v2 -> main', additions: 1280, deletions: 94, checks: '29/29 passed' },
  },
  {
    type: 'threads',
    group: 'project',
    description: 'Review discussion threads with resolved status and inline replies.',
    schema: blockDef('threads', {
      items: arr(obj({
        title: reqStr(200),
        file: str(300),
        resolved: bool(false),
        messages: arr(obj({ author: reqStr(80), text: reqStr(1000) }, ['author', 'text']), { minItems: 1, maxItems: 20 }),
      }, ['title', 'messages']), { minItems: 1, maxItems: 20 }),
    }, ['items']),
    example: { type: 'threads', items: [{ title: '检查 SVG 净化边界', file: 'renderers/mermaid.js:120', resolved: true, messages: [{ author: 'reviewer', text: '需拦截 SMIL 与 CSS 转义。' }, { author: 'author', text: '已补齐正则并加回归单测。' }] }] },
  },
  {
    type: 'tests',
    group: 'project',
    description: 'Test suite run summary with filterable pass/fail/skip cases.',
    schema: blockDef('tests', {
      suite: str(160),
      passed: int({ minimum: 0 }),
      failed: int({ minimum: 0 }),
      skipped: int({ minimum: 0 }),
      duration: str(40),
      cases: arr(obj({
        name: reqStr(240),
        status: { type: 'string', enum: ['pass', 'fail', 'skip'] },
        duration: str(40),
        error: str(600),
      }, ['name', 'status']), { maxItems: 100 }),
    }, ['passed', 'failed']),
    example: { type: 'tests', suite: 'npm run verify', passed: 29, failed: 0, skipped: 0, duration: '132ms', cases: [{ name: 'mermaid sanitizer', status: 'pass', duration: '1.5ms' }] },
  },
  {
    type: 'json',
    group: 'project',
    description: 'Collapsible structured JSON inspector.',
    schema: blockDef('json', {
      title: str(160),
      data: {},
      collapsed: bool(false),
    }, ['data']),
    example: { type: 'json', title: '/dsh-genui-gallery/health', data: { version: 1, promptMode: 'standard', blocks: 91 } },
  },

  // ===================== 8. DEV (9) =====================
  {
    type: 'logs',
    group: 'dev',
    description: 'Filterable structured log viewer (debug/info/warn/error).',
    schema: blockDef('logs', {
      title: str(160),
      entries: arr(obj({
        at: str(60),
        level: { type: 'string', enum: ['debug', 'info', 'warn', 'error'], default: 'info' },
        source: str(80),
        message: reqStr(1000),
      }, ['message']), { minItems: 1, maxItems: 200 }),
    }, ['entries']),
    example: { type: 'logs', entries: [{ at: '04:12:01', level: 'info', source: 'gateway', message: 'Upstream healthy' }, { at: '04:12:05', level: 'warn', source: 'cache', message: 'Hit rate dropped to 84%' }] },
  },
  {
    type: 'stack_trace',
    group: 'dev',
    description: 'Formatted error exception and collapsible stack frames.',
    schema: blockDef('stack_trace', {
      error: reqStr(400),
      frames: arr(obj({
        fn: str(160),
        file: reqStr(300),
        line: int({ minimum: 1 }),
        col: int({ minimum: 1 }),
        app: bool(true),
      }, ['file']), { minItems: 1, maxItems: 60 }),
    }, ['error', 'frames']),
    example: { type: 'stack_trace', error: 'TypeError: Cannot read properties of undefined', frames: [{ fn: 'parseCard', file: 'lib/dsl.js', line: 318, app: true }] },
  },
  {
    type: 'findings',
    group: 'dev',
    description: 'Code review / static analysis findings list with severity filter and per-item comments.',
    schema: blockDef('findings', {
      title: str(160),
      items: arr(obj({
        severity: { type: 'string', enum: ['critical', 'high', 'medium', 'low', 'info'], default: 'medium' },
        title: reqStr(200),
        location: str(240),
        detail: str(800),
      }, ['title']), { minItems: 1, maxItems: 60 }),
      commentable: bool(false),
    }, ['items']),
    example: { type: 'findings', title: '安全审计结果', items: [{ severity: 'high', title: '未清理 CSS @import', location: 'renderers/mermaid.js:93', detail: '已通过状态机扫描器修复。' }] },
  },
  {
    type: 'coverage',
    group: 'dev',
    description: 'Code coverage table/bars by file or metric.',
    schema: blockDef('coverage', {
      total: num({ minimum: 0, maximum: 100 }),
      items: arr(obj({
        name: reqStr(200),
        lines: num({ minimum: 0, maximum: 100 }),
        branches: num({ minimum: 0, maximum: 100 }),
      }, ['name', 'lines']), { minItems: 1, maxItems: 40 }),
    }, ['items']),
    example: { type: 'coverage', total: 91.5, items: [{ name: 'lib/dsl.js', lines: 94.2, branches: 88.0 }, { name: 'lib/formula.js', lines: 96.0, branches: 91.0 }] },
  },
  {
    type: 'dependencies',
    group: 'dev',
    description: 'Package dependency inventory with version and status tags.',
    schema: blockDef('dependencies', {
      items: arr(obj({
        name: reqStr(160),
        version: reqStr(60),
        latest: str(60),
        status: { type: 'string', enum: ['ok', 'outdated', 'vulnerable'], default: 'ok' },
      }, ['name', 'version']), { minItems: 1, maxItems: 60 }),
    }, ['items']),
    example: { type: 'dependencies', items: [{ name: '@deepseek-ai/schemastery', version: '3.19.0', status: 'ok' }, { name: 'mermaid', version: '12.4.0', status: 'ok' }] },
  },
  {
    type: 'pipeline',
    group: 'dev',
    description: 'CI/CD stage pipeline visualization with status and duration.',
    schema: blockDef('pipeline', {
      name: str(160),
      stages: arr(obj({
        name: reqStr(120),
        status: { type: 'string', enum: ['success', 'running', 'failed', 'pending', 'skipped'], default: 'pending' },
        duration: str(40),
      }, ['name']), { minItems: 1, maxItems: 16 }),
    }, ['stages']),
    example: { type: 'pipeline', name: 'Release CI', stages: [{ name: 'Check', status: 'success', duration: '1.2s' }, { name: 'Build', status: 'success', duration: '0.8s' }, { name: 'Pack', status: 'success', duration: '0.5s' }] },
  },
  {
    type: 'benchmark',
    group: 'dev',
    description: 'Performance benchmark comparison bars with baseline speedup.',
    schema: blockDef('benchmark', {
      title: str(160),
      unit: str(32),
      lowerIsBetter: bool(true),
      items: arr(obj({
        name: reqStr(120),
        value: num({ minimum: 0 }),
        delta: str(60),
      }, ['name', 'value']), { minItems: 1, maxItems: 20 }),
    }, ['items']),
    example: { type: 'benchmark', title: '首屏加载体积对比', unit: 'KB', lowerIsBetter: true, items: [{ name: 'dsh-betterui 主包', value: 140, delta: '-98%' }, { name: 'Vue+OpenTiny 运行时', value: 6800 }] },
  },
  {
    type: 'waterfall',
    group: 'dev',
    description: 'Timing trace waterfall chart (requests, spans, or build phases).',
    schema: blockDef('waterfall', {
      title: str(160),
      unit: str(24),
      spans: arr(obj({
        label: reqStr(160),
        start: num({ minimum: 0 }),
        duration: num({ minimum: 0 }),
        tone: TONE_REF,
      }, ['label', 'start', 'duration']), { minItems: 1, maxItems: 40 }),
    }, ['spans']),
    example: { type: 'waterfall', title: '请求链路耗时', unit: 'ms', spans: [{ label: 'DNS + TLS', start: 0, duration: 18, tone: 'neutral' }, { label: 'Gateway Auth', start: 18, duration: 6, tone: 'info' }, { label: 'DB Query', start: 24, duration: 42, tone: 'warn' }] },
  },
  {
    type: 'treemap',
    group: 'dev',
    description: 'Proportional SVG treemap for bundle size, disk, or budget breakdown.',
    schema: blockDef('treemap', {
      title: str(160),
      unit: str(24),
      items: arr(obj({
        label: reqStr(120),
        value: num({ exclusiveMinimum: 0 }),
        tone: TONE_REF,
      }, ['label', 'value']), { minItems: 1, maxItems: 24 }),
    }, ['items']),
    example: { type: 'treemap', title: '包体占比', unit: 'KB', items: [{ label: 'renderers', value: 64, tone: 'info' }, { label: 'dsl + schema', value: 49, tone: 'success' }, { label: 'styles', value: 22, tone: 'warn' }] },
  },

  // ===================== 9. MANAGE (7) =====================
  {
    type: 'board',
    group: 'manage',
    description: 'Kanban column board for tracking issues or work items.',
    schema: blockDef('board', {
      columns: arr(obj({
        title: reqStr(120),
        tone: TONE_REF,
        cards: arr(obj({
          title: reqStr(200),
          tag: str(60),
          owner: str(80),
        }, ['title']), { maxItems: 20 }),
      }, ['title', 'cards']), { minItems: 1, maxItems: 6 }),
    }, ['columns']),
    example: {
      type: 'board',
      columns: [
        { title: '待办', cards: [{ title: '灰度压测', tag: 'P1' }] },
        { title: '进行中', tone: 'info', cards: [{ title: '双写校验', tag: 'P0' }] },
        { title: '已完成', tone: 'success', cards: [{ title: 'Schema 冻结', tag: 'Done' }] },
      ],
    },
  },
  {
    type: 'roadmap',
    group: 'manage',
    description: 'Quarter/milestone roadmap lanes.',
    schema: blockDef('roadmap', {
      phases: arr(obj({
        period: reqStr(80),
        title: reqStr(160),
        status: { type: 'string', enum: ['done', 'active', 'planned'], default: 'planned' },
        tone: TONE_REF,
        items: arr(reqStr(200), { minItems: 1, maxItems: 10 }),
      }, ['period', 'title', 'items']), { minItems: 1, maxItems: 8 }),
    }, ['phases']),
    example: { type: 'roadmap', phases: [{ period: 'Week 1', title: '核心骨架', status: 'done', items: ['Gallery + Playground'] }, { period: 'Week 2', title: '全量组件', status: 'active', items: ['88 组件目录', '本地公式引擎'] }] },
  },
  {
    type: 'status',
    group: 'manage',
    description: 'Service / system operational status grid.',
    schema: blockDef('status', {
      items: arr(obj({
        name: reqStr(120),
        state: { type: 'string', enum: ['operational', 'degraded', 'outage', 'maintenance'], default: 'operational' },
        detail: str(200),
      }, ['name', 'state']), { minItems: 1, maxItems: 20 }),
    }, ['items']),
    example: { type: 'status', items: [{ name: 'API Gateway', state: 'operational', detail: '99.99%' }, { name: 'Risk Engine', state: 'degraded', detail: 'P99 elevated' }] },
  },
  {
    type: 'plan',
    group: 'manage',
    description: 'Interactive execution plan with checkable steps, optional item comments, and editable step text.',
    schema: blockDef('plan', {
      title: str(160),
      steps: arr(obj({
        id: str(80),
        title: reqStr(200),
        detail: str(500),
        status: { type: 'string', enum: ['done', 'active', 'pending'], default: 'pending' },
        tone: TONE_REF,
      }, ['title']), { minItems: 1, maxItems: 20 }),
      commentable: bool(true),
      editable: bool(false),
    }, ['steps']),
    example: { type: 'plan', title: '零停机迁移计划', steps: [{ title: '开启双写', status: 'done' }, { title: '影子流量比对', status: 'active' }, { title: '切主库', status: 'pending' }], commentable: true },
  },
  {
    type: 'decision',
    group: 'manage',
    description: 'Weighted multi-criteria decision matrix with local live weight sliders and instant score recalculation.',
    schema: blockDef('decision', {
      title: str(160),
      criteria: arr(obj({
        key: KEY_REF,
        label: reqStr(120),
        weight: num({ minimum: 0, maximum: 100 }),
      }, ['key', 'label', 'weight']), { minItems: 1, maxItems: 8 }),
      options: arr(obj({
        name: reqStr(120),
        summary: str(300),
        scores: { type: 'object', additionalProperties: num({ minimum: 0, maximum: 10 }) },
      }, ['name', 'scores']), { minItems: 2, maxItems: 6 }),
      commentable: bool(false),
      mode: ACTION_MODE_REF,
    }, ['criteria', 'options']),
    example: {
      type: 'decision',
      title: '迁移方案加权评估',
      criteria: [{ key: 'speed', label: '速度', weight: 40 }, { key: 'safety', label: '安全性', weight: 60 }],
      options: [
        { name: '原地灰度', scores: { speed: 8, safety: 9 } },
        { name: '停机割接', scores: { speed: 9, safety: 6 } },
      ],
    },
  },
  {
    type: 'estimate',
    group: 'manage',
    description: 'Effort/cost breakdown table with live local totals (supports editable quantities).',
    schema: blockDef('estimate', {
      title: str(160),
      unit: str(32),
      currency: str(12),
      editable: bool(true),
      items: arr(obj({
        label: reqStr(160),
        quantity: num({ minimum: 0 }),
        rate: num({ minimum: 0 }),
        note: str(200),
      }, ['label', 'quantity', 'rate']), { minItems: 1, maxItems: 20 }),
    }, ['items']),
    example: { type: 'estimate', title: '工作量估算', unit: '人天', items: [{ label: '核心开发', quantity: 5, rate: 1 }, { label: '联调与压测', quantity: 3, rate: 1 }] },
  },
  {
    type: 'environments',
    group: 'manage',
    description: 'Deployment environment cards (dev/staging/prod) with version and health status.',
    schema: blockDef('environments', {
      items: arr(obj({
        name: reqStr(80),
        version: reqStr(60),
        status: { type: 'string', enum: ['healthy', 'deploying', 'degraded', 'paused'], default: 'healthy' },
        updatedAt: str(60),
      }, ['name', 'version']), { minItems: 1, maxItems: 8 }),
    }, ['items']),
    example: { type: 'environments', items: [{ name: 'Production', version: 'v0.2.0', status: 'healthy', updatedAt: '10m ago' }, { name: 'Staging', version: 'v0.2.1-rc1', status: 'deploying' }] },
  },

  // ===================== 10. EVIDENCE (4) =====================
  {
    type: 'acceptance',
    group: 'evidence',
    description: 'Acceptance criteria checklist with pass/fail verification evidence.',
    schema: blockDef('acceptance', {
      title: str(160),
      criteria: arr(obj({
        text: reqStr(300),
        status: { type: 'string', enum: ['pass', 'fail', 'pending'], default: 'pending' },
        evidence: str(300),
      }, ['text', 'status']), { minItems: 1, maxItems: 20 }),
    }, ['criteria']),
    example: { type: 'acceptance', title: '发布验收标准', criteria: [{ text: '29/29 单测全绿', status: 'pass', evidence: 'npm run verify' }, { text: 'Chromium 零报错', status: 'pass', evidence: 'Playwright E2E' }] },
  },
  {
    type: 'compare',
    group: 'evidence',
    description: 'Side-by-side structured comparison matrix across 2-4 alternatives.',
    schema: blockDef('compare', {
      title: str(160),
      options: arr(reqStr(120), { minItems: 2, maxItems: 4 }),
      rows: arr(obj({
        aspect: reqStr(120),
        values: arr(reqStr(300), { minItems: 2, maxItems: 4 }),
      }, ['aspect', 'values']), { minItems: 1, maxItems: 16 }),
    }, ['options', 'rows']),
    example: { type: 'compare', title: '方案对比', options: ['方案 A', '方案 B'], rows: [{ aspect: '停机时间', values: ['0 分钟', '15 分钟'] }, { aspect: '改造成本', values: ['中', '低'] }] },
  },
  {
    type: 'transcript',
    group: 'evidence',
    description: 'Searchable speaker/timestamp transcript log.',
    schema: blockDef('transcript', {
      title: str(160),
      entries: arr(obj({
        speaker: reqStr(80),
        at: str(40),
        text: reqStr(1000),
      }, ['speaker', 'text']), { minItems: 1, maxItems: 80 }),
    }, ['entries']),
    example: { type: 'transcript', title: '演练记录', entries: [{ speaker: 'SRE', at: '22:01', text: '灰度 10% 流量已切入，错误率 0.02%。' }, { speaker: 'Lead', at: '22:05', text: '指标平稳，放量到 50%。' }] },
  },
  {
    type: 'provenance',
    group: 'evidence',
    description: 'Artifact provenance / build receipt chain (commit, digest, verifier, timestamp).',
    schema: blockDef('provenance', {
      title: str(160),
      subject: reqStr(200),
      items: arr(obj({
        k: reqStr(100),
        v: reqStr(400),
      }, ['k', 'v']), { minItems: 1, maxItems: 16 }),
      verified: bool(true),
    }, ['subject', 'items']),
    example: { type: 'provenance', subject: '@local/dsh-genui-gallery@0.2.0', verified: true, items: [{ k: 'Build', v: 'node scripts/build.mjs' }, { k: 'Tests', v: 'All checks passed' }] },
  },
];

const BLOCK_CATALOG_BY_TYPE = Object.fromEntries(
  BLOCK_CATALOG_ENTRIES.map((entry) => [entry.type, entry]),
);

function buildDslSchema() {
  const defs = {
    tone: {
      type: 'string',
      enum: ['neutral', 'info', 'success', 'warn', 'error'],
      default: 'neutral',
    },
    actionMode: {
      type: 'string',
      enum: ['draft', 'send', 'queue'],
      default: 'draft',
    },
    key: {
      type: 'string',
      minLength: 1,
      maxLength: 80,
      pattern: '^[A-Za-z0-9][A-Za-z0-9._:-]{0,79}$',
    },
    scalar: {
      oneOf: [
        { type: 'string', maxLength: 2000 },
        { type: 'number' },
        { type: 'boolean' },
      ],
    },
    cell: {
      oneOf: [
        { $ref: '#/$defs/scalar' },
        { type: 'null' },
      ],
    },
    treeNode: {
      type: 'object',
      additionalProperties: false,
      required: ['label'],
      properties: {
        label: reqStr(200),
        badge: str(60),
        detail: str(240),
        children: arr({ $ref: '#/$defs/treeNode' }, { maxItems: 40 }),
      },
    },
    block: {
      oneOf: BLOCK_CATALOG_ENTRIES.map((entry) => ({ $ref: `#/$defs/${entry.type}` })),
    },
  };
  for (const entry of BLOCK_CATALOG_ENTRIES) {
    defs[entry.type] = entry.schema;
  }
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: 'urn:dsh-genui-gallery:dsl:1',
    title: 'dsh-genui-gallery card DSL',
    description: 'Canonical machine-readable contract for version 1 GUI cards covering all 10 component groups (91 blocks: 88 Paseo-aligned components plus stats, buttons, and mermaid).',
    $comment: 'Generated from lib/catalog-spec.js. Semantic checks in lib/dsl.js enforce duplicate keys, finite numbers, nesting depth <= 6, progress value <= max, non-blank mermaid code, configured maxBlocks and maxCardBytes, and warnings.',
    type: 'object',
    additionalProperties: false,
    required: ['version', 'blocks'],
    properties: {
      version: { const: 1 },
      title: str(200),
      subtitle: str(300),
      blocks: {
        type: 'array',
        minItems: 1,
        maxItems: 24,
        items: BLOCK_REF,
      },
      state: {
        type: 'object',
        additionalProperties: {
          oneOf: [SCALAR_REF, arr(SCALAR_REF, { maxItems: 50 }), { type: 'null' }],
        },
      },
      computed: {
        type: 'object',
        additionalProperties: reqStr(240),
      },
      caption: str(500),
      id: {
        type: 'string',
        minLength: 1,
        maxLength: 128,
        pattern: '^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$',
      },
    },
    $defs: defs,
  };
}

return { BLOCK_GROUPS, TYPE_ALIASES, canonicalizeBlockType, BLOCK_CATALOG_ENTRIES, BLOCK_CATALOG_BY_TYPE, buildDslSchema };
})();

const DSL = (() => {
const dslSchema = {"$schema":"https://json-schema.org/draft/2020-12/schema","$id":"urn:dsh-genui-gallery:dsl:1","title":"dsh-genui-gallery card DSL","description":"Canonical machine-readable contract for version 1 GUI cards covering all 10 component groups (91 blocks: 88 Paseo-aligned components plus stats, buttons, and mermaid).","$comment":"Generated from lib/catalog-spec.js. Semantic checks in lib/dsl.js enforce duplicate keys, finite numbers, nesting depth <= 6, progress value <= max, non-blank mermaid code, configured maxBlocks and maxCardBytes, and warnings.","type":"object","additionalProperties":false,"required":["version","blocks"],"properties":{"version":{"const":1},"title":{"type":"string","maxLength":200},"subtitle":{"type":"string","maxLength":300},"blocks":{"type":"array","minItems":1,"maxItems":24,"items":{"$ref":"#/$defs/block"}},"state":{"type":"object","additionalProperties":{"oneOf":[{"$ref":"#/$defs/scalar"},{"type":"array","items":{"$ref":"#/$defs/scalar"},"maxItems":50},{"type":"null"}]}},"computed":{"type":"object","additionalProperties":{"type":"string","minLength":1,"maxLength":240}},"caption":{"type":"string","maxLength":500},"id":{"type":"string","minLength":1,"maxLength":128,"pattern":"^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$"}},"$defs":{"tone":{"type":"string","enum":["neutral","info","success","warn","error"],"default":"neutral"},"actionMode":{"type":"string","enum":["draft","send","queue"],"default":"draft"},"key":{"type":"string","minLength":1,"maxLength":80,"pattern":"^[A-Za-z0-9][A-Za-z0-9._:-]{0,79}$"},"scalar":{"oneOf":[{"type":"string","maxLength":2000},{"type":"number"},{"type":"boolean"}]},"cell":{"oneOf":[{"$ref":"#/$defs/scalar"},{"type":"null"}]},"treeNode":{"type":"object","additionalProperties":false,"required":["label"],"properties":{"label":{"type":"string","minLength":1,"maxLength":200},"badge":{"type":"string","maxLength":60},"detail":{"type":"string","maxLength":240},"children":{"type":"array","items":{"$ref":"#/$defs/treeNode"},"maxItems":40}}},"block":{"oneOf":[{"$ref":"#/$defs/card"},{"$ref":"#/$defs/row"},{"$ref":"#/$defs/stack"},{"$ref":"#/$defs/grid"},{"$ref":"#/$defs/tabs"},{"$ref":"#/$defs/details"},{"$ref":"#/$defs/divider"},{"$ref":"#/$defs/carousel"},{"$ref":"#/$defs/text"},{"$ref":"#/$defs/callout"},{"$ref":"#/$defs/draft"},{"$ref":"#/$defs/metric"},{"$ref":"#/$defs/stats"},{"$ref":"#/$defs/badge"},{"$ref":"#/$defs/icon"},{"$ref":"#/$defs/kv"},{"$ref":"#/$defs/image"},{"$ref":"#/$defs/file"},{"$ref":"#/$defs/entity"},{"$ref":"#/$defs/sources"},{"$ref":"#/$defs/list"},{"$ref":"#/$defs/table"},{"$ref":"#/$defs/chart"},{"$ref":"#/$defs/sparkline"},{"$ref":"#/$defs/progress"},{"$ref":"#/$defs/gauge"},{"$ref":"#/$defs/segmented_bar"},{"$ref":"#/$defs/steps"},{"$ref":"#/$defs/timeline"},{"$ref":"#/$defs/calendar"},{"$ref":"#/$defs/calendar_heatmap"},{"$ref":"#/$defs/tree"},{"$ref":"#/$defs/code"},{"$ref":"#/$defs/snippet"},{"$ref":"#/$defs/diff"},{"$ref":"#/$defs/diagram"},{"$ref":"#/$defs/mermaid"},{"$ref":"#/$defs/image_search"},{"$ref":"#/$defs/gallery"},{"$ref":"#/$defs/map"},{"$ref":"#/$defs/hotspots"},{"$ref":"#/$defs/slider"},{"$ref":"#/$defs/stepper"},{"$ref":"#/$defs/toggle"},{"$ref":"#/$defs/choice"},{"$ref":"#/$defs/radio"},{"$ref":"#/$defs/select"},{"$ref":"#/$defs/checklist"},{"$ref":"#/$defs/list_editor"},{"$ref":"#/$defs/input"},{"$ref":"#/$defs/textarea"},{"$ref":"#/$defs/date_input"},{"$ref":"#/$defs/rating"},{"$ref":"#/$defs/option_cards"},{"$ref":"#/$defs/swatches"},{"$ref":"#/$defs/editable_table"},{"$ref":"#/$defs/button"},{"$ref":"#/$defs/buttons"},{"$ref":"#/$defs/form"},{"$ref":"#/$defs/follow_ups"},{"$ref":"#/$defs/other"},{"$ref":"#/$defs/timer"},{"$ref":"#/$defs/quiz"},{"$ref":"#/$defs/flashcards"},{"$ref":"#/$defs/walkthrough"},{"$ref":"#/$defs/changes"},{"$ref":"#/$defs/commits"},{"$ref":"#/$defs/pull_request"},{"$ref":"#/$defs/threads"},{"$ref":"#/$defs/tests"},{"$ref":"#/$defs/json"},{"$ref":"#/$defs/logs"},{"$ref":"#/$defs/stack_trace"},{"$ref":"#/$defs/findings"},{"$ref":"#/$defs/coverage"},{"$ref":"#/$defs/dependencies"},{"$ref":"#/$defs/pipeline"},{"$ref":"#/$defs/benchmark"},{"$ref":"#/$defs/waterfall"},{"$ref":"#/$defs/treemap"},{"$ref":"#/$defs/board"},{"$ref":"#/$defs/roadmap"},{"$ref":"#/$defs/status"},{"$ref":"#/$defs/plan"},{"$ref":"#/$defs/decision"},{"$ref":"#/$defs/estimate"},{"$ref":"#/$defs/environments"},{"$ref":"#/$defs/acceptance"},{"$ref":"#/$defs/compare"},{"$ref":"#/$defs/transcript"},{"$ref":"#/$defs/provenance"}]},"card":{"type":"object","additionalProperties":false,"required":["type","blocks"],"properties":{"type":{"const":"card"},"title":{"type":"string","maxLength":200},"subtitle":{"type":"string","maxLength":300},"tone":{"$ref":"#/$defs/tone"},"blocks":{"type":"array","items":{"$ref":"#/$defs/block"},"minItems":1,"maxItems":16}}},"row":{"type":"object","additionalProperties":false,"required":["type","blocks"],"properties":{"type":{"const":"row"},"gap":{"type":"integer","minimum":0,"maximum":32},"align":{"type":"string","enum":["start","center","end","stretch"],"default":"stretch"},"blocks":{"type":"array","items":{"$ref":"#/$defs/block"},"minItems":1,"maxItems":8}}},"stack":{"type":"object","additionalProperties":false,"required":["type","blocks"],"properties":{"type":{"const":"stack"},"gap":{"type":"integer","minimum":0,"maximum":32},"blocks":{"type":"array","items":{"$ref":"#/$defs/block"},"minItems":1,"maxItems":16}}},"grid":{"type":"object","additionalProperties":false,"required":["type","blocks"],"properties":{"type":{"const":"grid"},"columns":{"type":"integer","minimum":1,"maximum":4,"default":2},"blocks":{"type":"array","items":{"$ref":"#/$defs/block"},"minItems":1,"maxItems":16}}},"tabs":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"tabs"},"defaultTab":{"type":"string","maxLength":80},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["label","blocks"],"properties":{"id":{"type":"string","maxLength":80},"label":{"type":"string","minLength":1,"maxLength":120},"badge":{"type":"string","maxLength":40},"blocks":{"type":"array","items":{"$ref":"#/$defs/block"},"minItems":1,"maxItems":16}}},"minItems":1,"maxItems":8}}},"details":{"type":"object","additionalProperties":false,"required":["type","summary"],"properties":{"type":{"const":"details"},"summary":{"type":"string","minLength":1,"maxLength":200},"open":{"type":"boolean","default":false},"text":{"type":"string","maxLength":4000},"blocks":{"type":"array","items":{"$ref":"#/$defs/block"},"minItems":1,"maxItems":12}}},"divider":{"type":"object","additionalProperties":false,"required":["type"],"properties":{"type":{"const":"divider"},"label":{"type":"string","maxLength":120}}},"carousel":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"carousel"},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["blocks"],"properties":{"title":{"type":"string","maxLength":160},"caption":{"type":"string","maxLength":240},"blocks":{"type":"array","items":{"$ref":"#/$defs/block"},"minItems":1,"maxItems":8}}},"minItems":1,"maxItems":12}}},"text":{"type":"object","additionalProperties":false,"required":["type","text"],"properties":{"type":{"const":"text"},"text":{"type":"string","minLength":1,"maxLength":4000},"tone":{"$ref":"#/$defs/tone"},"strong":{"type":"boolean","default":false}}},"callout":{"type":"object","additionalProperties":false,"required":["type","text"],"properties":{"type":{"const":"callout"},"title":{"type":"string","maxLength":200},"text":{"type":"string","minLength":1,"maxLength":4000},"tone":{"$ref":"#/$defs/tone"}}},"draft":{"type":"object","additionalProperties":false,"required":["type","text"],"properties":{"type":{"const":"draft"},"title":{"type":"string","maxLength":160},"text":{"type":"string","minLength":1,"maxLength":12000},"editable":{"type":"boolean","default":true},"actionLabel":{"type":"string","maxLength":80},"mode":{"$ref":"#/$defs/actionMode"}}},"metric":{"type":"object","additionalProperties":false,"required":["type","label"],"properties":{"type":{"const":"metric"},"label":{"type":"string","minLength":1,"maxLength":120},"value":{"oneOf":[{"type":"number"},{"type":"string","maxLength":80}]},"expr":{"type":"string","maxLength":240},"prefix":{"type":"string","maxLength":24},"suffix":{"type":"string","maxLength":24},"delta":{"oneOf":[{"type":"number"},{"type":"string","maxLength":80}]},"hint":{"type":"string","maxLength":240},"tone":{"$ref":"#/$defs/tone"}}},"stats":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"stats"},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["label"],"properties":{"label":{"type":"string","minLength":1,"maxLength":120},"value":{"oneOf":[{"type":"number"},{"type":"string","maxLength":80}]},"expr":{"type":"string","maxLength":240},"delta":{"oneOf":[{"type":"number"},{"type":"string","maxLength":80}]},"hint":{"type":"string","maxLength":240}}},"minItems":2,"maxItems":4}}},"badge":{"type":"object","additionalProperties":false,"required":["type","label"],"properties":{"type":{"const":"badge"},"label":{"type":"string","minLength":1,"maxLength":120},"tone":{"$ref":"#/$defs/tone"},"icon":{"type":"string","maxLength":32}}},"icon":{"type":"object","additionalProperties":false,"required":["type","name"],"properties":{"type":{"const":"icon"},"name":{"type":"string","minLength":1,"maxLength":60},"label":{"type":"string","maxLength":120},"tone":{"$ref":"#/$defs/tone"},"size":{"type":"integer","minimum":12,"maximum":48}}},"kv":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"kv"},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["k","v"],"properties":{"k":{"type":"string","minLength":1,"maxLength":120},"v":{"$ref":"#/$defs/scalar"}}},"minItems":1,"maxItems":12},"columns":{"type":"integer","minimum":1,"maximum":4,"default":2}}},"image":{"type":"object","additionalProperties":false,"required":["type","alt"],"properties":{"type":{"const":"image"},"src":{"type":"string","maxLength":4000},"alt":{"type":"string","minLength":1,"maxLength":240},"caption":{"type":"string","maxLength":240},"aspect":{"type":"string","maxLength":24}}},"file":{"type":"object","additionalProperties":false,"required":["type","path"],"properties":{"type":{"const":"file"},"path":{"type":"string","minLength":1,"maxLength":400},"name":{"type":"string","maxLength":160},"lines":{"type":"string","maxLength":40},"size":{"type":"string","maxLength":40},"summary":{"type":"string","maxLength":300},"tone":{"$ref":"#/$defs/tone"}}},"entity":{"type":"object","additionalProperties":false,"required":["type","name"],"properties":{"type":{"const":"entity"},"name":{"type":"string","minLength":1,"maxLength":160},"kind":{"type":"string","maxLength":80},"subtitle":{"type":"string","maxLength":240},"status":{"type":"string","maxLength":80},"tone":{"$ref":"#/$defs/tone"},"meta":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["k","v"],"properties":{"k":{"type":"string","minLength":1,"maxLength":80},"v":{"$ref":"#/$defs/scalar"}}},"maxItems":8}}},"sources":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"sources"},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["title"],"properties":{"title":{"type":"string","minLength":1,"maxLength":200},"ref":{"type":"string","maxLength":400},"snippet":{"type":"string","maxLength":400},"kind":{"type":"string","maxLength":60}}},"minItems":1,"maxItems":20},"layout":{"type":"string","enum":["list","chips"],"default":"list"}}},"list":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"list"},"items":{"type":"array","items":{"oneOf":[{"type":"string","minLength":1,"maxLength":500},{"type":"object","additionalProperties":false,"required":["text"],"properties":{"text":{"type":"string","minLength":1,"maxLength":500},"hint":{"type":"string","maxLength":240},"tone":{"$ref":"#/$defs/tone"}}}]},"minItems":1,"maxItems":20},"ordered":{"type":"boolean","default":false},"commentable":{"type":"boolean","default":false}}},"table":{"type":"object","additionalProperties":false,"required":["type","columns","rows"],"properties":{"type":{"const":"table"},"columns":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["key","title"],"properties":{"key":{"$ref":"#/$defs/key"},"title":{"type":"string","minLength":1,"maxLength":120},"align":{"type":"string","enum":["left","center","right"]},"format":{"type":"string","enum":["text","number","integer","percent","date"]}}},"minItems":1,"maxItems":12},"rows":{"type":"array","items":{"type":"object","additionalProperties":{"$ref":"#/$defs/cell"}},"maxItems":500},"sortable":{"type":"boolean","default":false},"commentable":{"type":"boolean","default":false},"caption":{"type":"string","maxLength":240},"maxRows":{"type":"integer","minimum":1,"maximum":500,"default":50}}},"chart":{"type":"object","additionalProperties":false,"required":["type","variant","series"],"properties":{"type":{"const":"chart"},"variant":{"type":"string","enum":["line","area","bar","scatter","pie","donut","radar","funnel","heatmap"]},"series":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["name","points"],"properties":{"name":{"type":"string","minLength":1,"maxLength":120},"points":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["x","y"],"properties":{"x":{"oneOf":[{"type":"number"},{"type":"string","maxLength":120}]},"y":{"type":"number"}}},"minItems":1,"maxItems":200}}},"minItems":1,"maxItems":8},"stacked":{"type":"boolean","default":false},"smooth":{"type":"boolean","default":true},"yMin":{"type":"number"},"yMax":{"type":"number"},"legend":{"type":"boolean","default":true}}},"sparkline":{"type":"object","additionalProperties":false,"required":["type","values"],"properties":{"type":{"const":"sparkline"},"label":{"type":"string","maxLength":120},"values":{"type":"array","items":{"type":"number"},"minItems":2,"maxItems":100},"value":{"oneOf":[{"type":"number"},{"type":"string","maxLength":60}]},"delta":{"type":"string","maxLength":60},"tone":{"$ref":"#/$defs/tone"}}},"progress":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"progress"},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["label","value"],"properties":{"label":{"type":"string","minLength":1,"maxLength":120},"value":{"type":"number","minimum":0},"max":{"type":"number","exclusiveMinimum":0},"tone":{"$ref":"#/$defs/tone"}}},"minItems":1,"maxItems":8},"showValue":{"type":"boolean","default":true}}},"gauge":{"type":"object","additionalProperties":false,"required":["type","label"],"properties":{"type":{"const":"gauge"},"label":{"type":"string","minLength":1,"maxLength":120},"value":{"type":"number"},"expr":{"type":"string","maxLength":240},"min":{"type":"number","default":0},"max":{"type":"number","default":100},"unit":{"type":"string","maxLength":24},"tone":{"$ref":"#/$defs/tone"},"hint":{"type":"string","maxLength":200}}},"segmented_bar":{"type":"object","additionalProperties":false,"required":["type","segments"],"properties":{"type":{"const":"segmented_bar"},"title":{"type":"string","maxLength":160},"segments":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["label","value"],"properties":{"label":{"type":"string","minLength":1,"maxLength":120},"value":{"type":"number","minimum":0},"tone":{"$ref":"#/$defs/tone"}}},"minItems":1,"maxItems":10}}},"steps":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"steps"},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["label"],"properties":{"label":{"type":"string","minLength":1,"maxLength":120},"description":{"type":"string","maxLength":400},"status":{"type":"string","enum":["done","active","pending","error"],"default":"pending"},"tone":{"$ref":"#/$defs/tone"}}},"minItems":1,"maxItems":12},"commentable":{"type":"boolean","default":false}}},"timeline":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"timeline"},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["label"],"properties":{"label":{"type":"string","minLength":1,"maxLength":120},"at":{"type":"string","maxLength":100},"text":{"type":"string","maxLength":1000},"tone":{"$ref":"#/$defs/tone"}}},"minItems":1,"maxItems":20},"commentable":{"type":"boolean","default":false}}},"calendar":{"type":"object","additionalProperties":false,"required":["type","month"],"properties":{"type":{"const":"calendar"},"month":{"type":"string","minLength":1,"maxLength":20},"events":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["date","label"],"properties":{"date":{"type":"string","minLength":1,"maxLength":20},"label":{"type":"string","minLength":1,"maxLength":120},"tone":{"$ref":"#/$defs/tone"}}},"maxItems":60}}},"calendar_heatmap":{"type":"object","additionalProperties":false,"required":["type","cells"],"properties":{"type":{"const":"calendar_heatmap"},"title":{"type":"string","maxLength":160},"cells":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["date","value"],"properties":{"date":{"type":"string","minLength":1,"maxLength":20},"value":{"type":"number","minimum":0},"label":{"type":"string","maxLength":120}}},"minItems":1,"maxItems":370}}},"tree":{"type":"object","additionalProperties":false,"required":["type","nodes"],"properties":{"type":{"const":"tree"},"title":{"type":"string","maxLength":160},"nodes":{"type":"array","items":{"$ref":"#/$defs/treeNode"},"minItems":1,"maxItems":50}}},"code":{"type":"object","additionalProperties":false,"required":["type","text"],"properties":{"type":{"const":"code"},"language":{"type":"string","maxLength":32,"pattern":"^[A-Za-z0-9_+.-]*$"},"text":{"type":"string","minLength":1,"maxLength":20000},"caption":{"type":"string","maxLength":240}}},"snippet":{"type":"object","additionalProperties":false,"required":["type","code"],"properties":{"type":{"const":"snippet"},"path":{"type":"string","maxLength":300},"language":{"type":"string","maxLength":32},"startLine":{"type":"integer","minimum":1,"default":1},"highlight":{"type":"array","items":{"type":"integer","minimum":1},"maxItems":40},"code":{"type":"string","minLength":1,"maxLength":20000}}},"diff":{"type":"object","additionalProperties":false,"required":["type","hunks"],"properties":{"type":{"const":"diff"},"path":{"type":"string","maxLength":300},"hunks":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["lines"],"properties":{"header":{"type":"string","maxLength":200},"lines":{"type":"array","items":{"type":"string","maxLength":1000},"minItems":1,"maxItems":200}}},"minItems":1,"maxItems":20}}},"diagram":{"type":"object","additionalProperties":false,"required":["type"],"properties":{"type":{"const":"diagram"},"direction":{"type":"string","enum":["LR","TB"],"default":"LR"},"mermaid":{"type":"string","maxLength":20000},"nodes":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["id","label"],"properties":{"id":{"$ref":"#/$defs/key"},"label":{"type":"string","minLength":1,"maxLength":120},"group":{"type":"string","maxLength":80},"tone":{"$ref":"#/$defs/tone"}}},"maxItems":40},"edges":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["from","to"],"properties":{"from":{"$ref":"#/$defs/key"},"to":{"$ref":"#/$defs/key"},"label":{"type":"string","maxLength":80}}},"maxItems":80},"caption":{"type":"string","maxLength":240}}},"mermaid":{"type":"object","additionalProperties":false,"required":["type","code"],"properties":{"type":{"const":"mermaid"},"code":{"type":"string","minLength":1,"maxLength":20000},"caption":{"type":"string","maxLength":240}}},"image_search":{"type":"object","additionalProperties":false,"required":["type","query"],"properties":{"type":{"const":"image_search"},"query":{"type":"string","minLength":1,"maxLength":200},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["title"],"properties":{"title":{"type":"string","minLength":1,"maxLength":160},"caption":{"type":"string","maxLength":240},"src":{"type":"string","maxLength":4000},"aspect":{"type":"string","maxLength":24},"source":{"type":"string","maxLength":160}}},"maxItems":12}}},"gallery":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"gallery"},"layout":{"type":"string","enum":["grid","strip"],"default":"grid"},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["title"],"properties":{"title":{"type":"string","minLength":1,"maxLength":160},"caption":{"type":"string","maxLength":240},"src":{"type":"string","maxLength":4000},"tag":{"type":"string","maxLength":60}}},"minItems":1,"maxItems":16}}},"map":{"type":"object","additionalProperties":false,"required":["type","pins"],"properties":{"type":{"const":"map"},"title":{"type":"string","maxLength":160},"pins":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["label","lat","lng"],"properties":{"id":{"type":"string","maxLength":80},"label":{"type":"string","minLength":1,"maxLength":120},"lat":{"type":"number","minimum":-90,"maximum":90},"lng":{"type":"number","minimum":-180,"maximum":180},"note":{"type":"string","maxLength":240},"tone":{"$ref":"#/$defs/tone"}}},"minItems":1,"maxItems":40},"route":{"type":"boolean","default":false}}},"hotspots":{"type":"object","additionalProperties":false,"required":["type","points"],"properties":{"type":{"const":"hotspots"},"title":{"type":"string","maxLength":160},"alt":{"type":"string","maxLength":240},"src":{"type":"string","maxLength":4000},"points":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["x","y","label"],"properties":{"x":{"type":"number","minimum":0,"maximum":100},"y":{"type":"number","minimum":0,"maximum":100},"label":{"type":"string","minLength":1,"maxLength":120},"detail":{"type":"string","maxLength":400},"tone":{"$ref":"#/$defs/tone"}}},"minItems":1,"maxItems":20}}},"slider":{"type":"object","additionalProperties":false,"required":["type","label","min","max"],"properties":{"type":{"const":"slider"},"label":{"type":"string","minLength":1,"maxLength":120},"bind":{"$ref":"#/$defs/key"},"min":{"type":"number"},"max":{"type":"number"},"step":{"type":"number","exclusiveMinimum":0},"value":{"type":"number"},"unit":{"type":"string","maxLength":24}}},"stepper":{"type":"object","additionalProperties":false,"required":["type","label"],"properties":{"type":{"const":"stepper"},"label":{"type":"string","minLength":1,"maxLength":120},"bind":{"$ref":"#/$defs/key"},"min":{"type":"number"},"max":{"type":"number"},"step":{"type":"number","exclusiveMinimum":0},"value":{"type":"number"},"unit":{"type":"string","maxLength":24}}},"toggle":{"type":"object","additionalProperties":false,"required":["type","label"],"properties":{"type":{"const":"toggle"},"label":{"type":"string","minLength":1,"maxLength":120},"bind":{"$ref":"#/$defs/key"},"value":{"type":"boolean","default":false},"hint":{"type":"string","maxLength":240}}},"choice":{"type":"object","additionalProperties":false,"required":["type","options"],"properties":{"type":{"const":"choice"},"label":{"type":"string","maxLength":120},"bind":{"$ref":"#/$defs/key"},"options":{"type":"array","items":{"type":"string","minLength":1,"maxLength":120},"minItems":2,"maxItems":12},"value":{"type":"string","maxLength":120},"multiple":{"type":"boolean","default":false},"allowOther":{"type":"boolean","default":false}}},"radio":{"type":"object","additionalProperties":false,"required":["type","options"],"properties":{"type":{"const":"radio"},"label":{"type":"string","maxLength":120},"bind":{"$ref":"#/$defs/key"},"options":{"type":"array","items":{"oneOf":[{"type":"string","minLength":1,"maxLength":120},{"type":"object","additionalProperties":false,"required":["value","label"],"properties":{"value":{"type":"string","minLength":1,"maxLength":120},"label":{"type":"string","minLength":1,"maxLength":120},"hint":{"type":"string","maxLength":240}}}]},"minItems":2,"maxItems":12},"value":{"type":"string","maxLength":120},"allowOther":{"type":"boolean","default":false}}},"select":{"type":"object","additionalProperties":false,"required":["type","label","options"],"properties":{"type":{"const":"select"},"label":{"type":"string","minLength":1,"maxLength":120},"bind":{"$ref":"#/$defs/key"},"options":{"type":"array","items":{"type":"string","minLength":1,"maxLength":120},"minItems":1,"maxItems":30},"value":{"type":"string","maxLength":120}}},"checklist":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"checklist"},"title":{"type":"string","maxLength":160},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["label"],"properties":{"id":{"type":"string","maxLength":80},"label":{"type":"string","minLength":1,"maxLength":240},"checked":{"type":"boolean","default":false},"hint":{"type":"string","maxLength":240},"tone":{"$ref":"#/$defs/tone"}}},"minItems":1,"maxItems":30},"commentable":{"type":"boolean","default":false},"allowOther":{"type":"boolean","default":false},"submitPrompt":{"type":"string","maxLength":400},"mode":{"$ref":"#/$defs/actionMode"}}},"list_editor":{"type":"object","additionalProperties":false,"required":["type","label"],"properties":{"type":{"const":"list_editor"},"label":{"type":"string","minLength":1,"maxLength":120},"bind":{"$ref":"#/$defs/key"},"items":{"type":"array","items":{"type":"string","minLength":1,"maxLength":240},"maxItems":30},"placeholder":{"type":"string","maxLength":160},"mode":{"$ref":"#/$defs/actionMode"}}},"input":{"type":"object","additionalProperties":false,"required":["type","label"],"properties":{"type":{"const":"input"},"label":{"type":"string","minLength":1,"maxLength":120},"bind":{"$ref":"#/$defs/key"},"placeholder":{"type":"string","maxLength":160},"value":{"oneOf":[{"type":"string","maxLength":1000},{"type":"number"}]},"kind":{"type":"string","enum":["text","number"],"default":"text"}}},"textarea":{"type":"object","additionalProperties":false,"required":["type","label"],"properties":{"type":{"const":"textarea"},"label":{"type":"string","minLength":1,"maxLength":120},"bind":{"$ref":"#/$defs/key"},"placeholder":{"type":"string","maxLength":200},"value":{"type":"string","maxLength":4000},"rows":{"type":"integer","minimum":2,"maximum":12,"default":3}}},"date_input":{"type":"object","additionalProperties":false,"required":["type","label"],"properties":{"type":{"const":"date_input"},"label":{"type":"string","minLength":1,"maxLength":120},"bind":{"$ref":"#/$defs/key"},"value":{"type":"string","maxLength":40}}},"rating":{"type":"object","additionalProperties":false,"required":["type","label"],"properties":{"type":{"const":"rating"},"label":{"type":"string","minLength":1,"maxLength":120},"bind":{"$ref":"#/$defs/key"},"max":{"type":"integer","minimum":3,"maximum":10,"default":5},"value":{"type":"integer","minimum":0,"maximum":10,"default":0}}},"option_cards":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"option_cards"},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["title"],"properties":{"id":{"type":"string","maxLength":80},"title":{"type":"string","minLength":1,"maxLength":160},"description":{"type":"string","maxLength":400},"badge":{"type":"string","maxLength":60},"prompt":{"type":"string","maxLength":1000},"tone":{"$ref":"#/$defs/tone"}}},"minItems":1,"maxItems":8},"multiple":{"type":"boolean","default":false},"commentable":{"type":"boolean","default":false},"allowOther":{"type":"boolean","default":false},"mode":{"$ref":"#/$defs/actionMode"}}},"swatches":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"swatches"},"label":{"type":"string","maxLength":120},"bind":{"$ref":"#/$defs/key"},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["name","color"],"properties":{"name":{"type":"string","minLength":1,"maxLength":80},"color":{"type":"string","pattern":"^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$"}}},"minItems":1,"maxItems":16},"value":{"type":"string","maxLength":80}}},"editable_table":{"type":"object","additionalProperties":false,"required":["type","columns","rows"],"properties":{"type":{"const":"editable_table"},"columns":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["key","title"],"properties":{"key":{"$ref":"#/$defs/key"},"title":{"type":"string","minLength":1,"maxLength":120},"kind":{"type":"string","enum":["text","number"],"default":"text"}}},"minItems":1,"maxItems":8},"rows":{"type":"array","items":{"type":"object","additionalProperties":{"$ref":"#/$defs/cell"}},"minItems":1,"maxItems":50},"submitPrompt":{"type":"string","maxLength":400},"mode":{"$ref":"#/$defs/actionMode"}}},"button":{"type":"object","additionalProperties":false,"required":["type","label","prompt"],"properties":{"type":{"const":"button"},"label":{"type":"string","minLength":1,"maxLength":120},"prompt":{"type":"string","minLength":1,"maxLength":2000},"tone":{"$ref":"#/$defs/tone"},"hint":{"type":"string","maxLength":240},"mode":{"$ref":"#/$defs/actionMode"}}},"buttons":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"buttons"},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["label","prompt"],"properties":{"label":{"type":"string","minLength":1,"maxLength":120},"prompt":{"type":"string","minLength":1,"maxLength":2000},"tone":{"$ref":"#/$defs/tone"},"hint":{"type":"string","maxLength":240}}},"minItems":1,"maxItems":6},"mode":{"$ref":"#/$defs/actionMode"},"layout":{"type":"string","enum":["row","wrap","stack"],"default":"row"},"allowOther":{"type":"boolean","default":false}}},"form":{"type":"object","additionalProperties":false,"required":["type","fields","submitPrompt"],"properties":{"type":{"const":"form"},"fields":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["key","label","kind"],"properties":{"key":{"$ref":"#/$defs/key"},"label":{"type":"string","minLength":1,"maxLength":120},"kind":{"type":"string","enum":["text","textarea","number","slider","select","checkbox","date"]},"options":{"type":"array","items":{"type":"string","minLength":1,"maxLength":120},"minItems":1,"maxItems":20,"uniqueItems":true},"value":{"oneOf":[{"type":"string","maxLength":2000},{"type":"number"},{"type":"boolean"}]},"min":{"type":"number"},"max":{"type":"number"},"step":{"type":"number","exclusiveMinimum":0},"unit":{"type":"string","maxLength":24}},"allOf":[{"if":{"properties":{"kind":{"const":"select"}},"required":["kind"]},"then":{"required":["options"]}}]},"minItems":1,"maxItems":16},"computed":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["label","expr"],"properties":{"label":{"type":"string","minLength":1,"maxLength":120},"expr":{"type":"string","minLength":1,"maxLength":240},"prefix":{"type":"string","maxLength":24},"suffix":{"type":"string","maxLength":24},"hint":{"type":"string","maxLength":200}}},"maxItems":6},"submitLabel":{"type":"string","minLength":1,"maxLength":80,"default":"提交"},"submitPrompt":{"type":"string","minLength":1,"maxLength":2000},"mode":{"$ref":"#/$defs/actionMode"}}},"follow_ups":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"follow_ups"},"items":{"type":"array","items":{"oneOf":[{"type":"string","minLength":1,"maxLength":300},{"type":"object","additionalProperties":false,"required":["label","prompt"],"properties":{"label":{"type":"string","minLength":1,"maxLength":160},"prompt":{"type":"string","minLength":1,"maxLength":1000}}}]},"minItems":1,"maxItems":8},"mode":{"$ref":"#/$defs/actionMode"}}},"other":{"type":"object","additionalProperties":false,"required":["type"],"properties":{"type":{"const":"other"},"label":{"type":"string","maxLength":120},"placeholder":{"type":"string","maxLength":200},"promptPrefix":{"type":"string","maxLength":200},"mode":{"$ref":"#/$defs/actionMode"}}},"timer":{"type":"object","additionalProperties":false,"required":["type"],"properties":{"type":{"const":"timer"},"label":{"type":"string","maxLength":120},"seconds":{"type":"integer","minimum":0,"maximum":86400,"default":300},"mode":{"type":"string","enum":["countdown","stopwatch"],"default":"countdown"}}},"quiz":{"type":"object","additionalProperties":false,"required":["type","questions"],"properties":{"type":{"const":"quiz"},"title":{"type":"string","maxLength":160},"questions":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["question","options","answer"],"properties":{"question":{"type":"string","minLength":1,"maxLength":400},"options":{"type":"array","items":{"type":"string","minLength":1,"maxLength":200},"minItems":2,"maxItems":6},"answer":{"type":"integer","minimum":0,"maximum":5},"explanation":{"type":"string","maxLength":400}}},"minItems":1,"maxItems":10}}},"flashcards":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"flashcards"},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["front","back"],"properties":{"front":{"type":"string","minLength":1,"maxLength":400},"back":{"type":"string","minLength":1,"maxLength":800},"tag":{"type":"string","maxLength":60}}},"minItems":1,"maxItems":20}}},"walkthrough":{"type":"object","additionalProperties":false,"required":["type","steps"],"properties":{"type":{"const":"walkthrough"},"title":{"type":"string","maxLength":160},"steps":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["title","body"],"properties":{"title":{"type":"string","minLength":1,"maxLength":160},"body":{"type":"string","minLength":1,"maxLength":1200},"code":{"type":"string","maxLength":4000}}},"minItems":1,"maxItems":12}}},"changes":{"type":"object","additionalProperties":false,"required":["type","files"],"properties":{"type":{"const":"changes"},"title":{"type":"string","maxLength":160},"files":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["path"],"properties":{"path":{"type":"string","minLength":1,"maxLength":400},"status":{"type":"string","enum":["added","modified","deleted","renamed"],"default":"modified"},"additions":{"type":"integer","minimum":0},"deletions":{"type":"integer","minimum":0}}},"minItems":1,"maxItems":100}}},"commits":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"commits"},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["sha","message"],"properties":{"sha":{"type":"string","minLength":1,"maxLength":40},"message":{"type":"string","minLength":1,"maxLength":300},"author":{"type":"string","maxLength":100},"at":{"type":"string","maxLength":60}}},"minItems":1,"maxItems":40}}},"pull_request":{"type":"object","additionalProperties":false,"required":["type","title"],"properties":{"type":{"const":"pull_request"},"number":{"oneOf":[{"type":"integer","minimum":1},{"type":"string","minLength":1,"maxLength":24}]},"title":{"type":"string","minLength":1,"maxLength":240},"state":{"type":"string","enum":["open","merged","draft","closed"],"default":"open"},"author":{"type":"string","maxLength":100},"branch":{"type":"string","maxLength":160},"additions":{"type":"integer","minimum":0},"deletions":{"type":"integer","minimum":0},"checks":{"type":"string","maxLength":120}}},"threads":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"threads"},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["title","messages"],"properties":{"title":{"type":"string","minLength":1,"maxLength":200},"file":{"type":"string","maxLength":300},"resolved":{"type":"boolean","default":false},"messages":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["author","text"],"properties":{"author":{"type":"string","minLength":1,"maxLength":80},"text":{"type":"string","minLength":1,"maxLength":1000}}},"minItems":1,"maxItems":20}}},"minItems":1,"maxItems":20}}},"tests":{"type":"object","additionalProperties":false,"required":["type","passed","failed"],"properties":{"type":{"const":"tests"},"suite":{"type":"string","maxLength":160},"passed":{"type":"integer","minimum":0},"failed":{"type":"integer","minimum":0},"skipped":{"type":"integer","minimum":0},"duration":{"type":"string","maxLength":40},"cases":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["name","status"],"properties":{"name":{"type":"string","minLength":1,"maxLength":240},"status":{"type":"string","enum":["pass","fail","skip"]},"duration":{"type":"string","maxLength":40},"error":{"type":"string","maxLength":600}}},"maxItems":100}}},"json":{"type":"object","additionalProperties":false,"required":["type","data"],"properties":{"type":{"const":"json"},"title":{"type":"string","maxLength":160},"data":{},"collapsed":{"type":"boolean","default":false}}},"logs":{"type":"object","additionalProperties":false,"required":["type","entries"],"properties":{"type":{"const":"logs"},"title":{"type":"string","maxLength":160},"entries":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["message"],"properties":{"at":{"type":"string","maxLength":60},"level":{"type":"string","enum":["debug","info","warn","error"],"default":"info"},"source":{"type":"string","maxLength":80},"message":{"type":"string","minLength":1,"maxLength":1000}}},"minItems":1,"maxItems":200}}},"stack_trace":{"type":"object","additionalProperties":false,"required":["type","error","frames"],"properties":{"type":{"const":"stack_trace"},"error":{"type":"string","minLength":1,"maxLength":400},"frames":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["file"],"properties":{"fn":{"type":"string","maxLength":160},"file":{"type":"string","minLength":1,"maxLength":300},"line":{"type":"integer","minimum":1},"col":{"type":"integer","minimum":1},"app":{"type":"boolean","default":true}}},"minItems":1,"maxItems":60}}},"findings":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"findings"},"title":{"type":"string","maxLength":160},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["title"],"properties":{"severity":{"type":"string","enum":["critical","high","medium","low","info"],"default":"medium"},"title":{"type":"string","minLength":1,"maxLength":200},"location":{"type":"string","maxLength":240},"detail":{"type":"string","maxLength":800}}},"minItems":1,"maxItems":60},"commentable":{"type":"boolean","default":false}}},"coverage":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"coverage"},"total":{"type":"number","minimum":0,"maximum":100},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["name","lines"],"properties":{"name":{"type":"string","minLength":1,"maxLength":200},"lines":{"type":"number","minimum":0,"maximum":100},"branches":{"type":"number","minimum":0,"maximum":100}}},"minItems":1,"maxItems":40}}},"dependencies":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"dependencies"},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["name","version"],"properties":{"name":{"type":"string","minLength":1,"maxLength":160},"version":{"type":"string","minLength":1,"maxLength":60},"latest":{"type":"string","maxLength":60},"status":{"type":"string","enum":["ok","outdated","vulnerable"],"default":"ok"}}},"minItems":1,"maxItems":60}}},"pipeline":{"type":"object","additionalProperties":false,"required":["type","stages"],"properties":{"type":{"const":"pipeline"},"name":{"type":"string","maxLength":160},"stages":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["name"],"properties":{"name":{"type":"string","minLength":1,"maxLength":120},"status":{"type":"string","enum":["success","running","failed","pending","skipped"],"default":"pending"},"duration":{"type":"string","maxLength":40}}},"minItems":1,"maxItems":16}}},"benchmark":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"benchmark"},"title":{"type":"string","maxLength":160},"unit":{"type":"string","maxLength":32},"lowerIsBetter":{"type":"boolean","default":true},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["name","value"],"properties":{"name":{"type":"string","minLength":1,"maxLength":120},"value":{"type":"number","minimum":0},"delta":{"type":"string","maxLength":60}}},"minItems":1,"maxItems":20}}},"waterfall":{"type":"object","additionalProperties":false,"required":["type","spans"],"properties":{"type":{"const":"waterfall"},"title":{"type":"string","maxLength":160},"unit":{"type":"string","maxLength":24},"spans":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["label","start","duration"],"properties":{"label":{"type":"string","minLength":1,"maxLength":160},"start":{"type":"number","minimum":0},"duration":{"type":"number","minimum":0},"tone":{"$ref":"#/$defs/tone"}}},"minItems":1,"maxItems":40}}},"treemap":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"treemap"},"title":{"type":"string","maxLength":160},"unit":{"type":"string","maxLength":24},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["label","value"],"properties":{"label":{"type":"string","minLength":1,"maxLength":120},"value":{"type":"number","exclusiveMinimum":0},"tone":{"$ref":"#/$defs/tone"}}},"minItems":1,"maxItems":24}}},"board":{"type":"object","additionalProperties":false,"required":["type","columns"],"properties":{"type":{"const":"board"},"columns":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["title","cards"],"properties":{"title":{"type":"string","minLength":1,"maxLength":120},"tone":{"$ref":"#/$defs/tone"},"cards":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["title"],"properties":{"title":{"type":"string","minLength":1,"maxLength":200},"tag":{"type":"string","maxLength":60},"owner":{"type":"string","maxLength":80}}},"maxItems":20}}},"minItems":1,"maxItems":6}}},"roadmap":{"type":"object","additionalProperties":false,"required":["type","phases"],"properties":{"type":{"const":"roadmap"},"phases":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["period","title","items"],"properties":{"period":{"type":"string","minLength":1,"maxLength":80},"title":{"type":"string","minLength":1,"maxLength":160},"status":{"type":"string","enum":["done","active","planned"],"default":"planned"},"tone":{"$ref":"#/$defs/tone"},"items":{"type":"array","items":{"type":"string","minLength":1,"maxLength":200},"minItems":1,"maxItems":10}}},"minItems":1,"maxItems":8}}},"status":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"status"},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["name","state"],"properties":{"name":{"type":"string","minLength":1,"maxLength":120},"state":{"type":"string","enum":["operational","degraded","outage","maintenance"],"default":"operational"},"detail":{"type":"string","maxLength":200}}},"minItems":1,"maxItems":20}}},"plan":{"type":"object","additionalProperties":false,"required":["type","steps"],"properties":{"type":{"const":"plan"},"title":{"type":"string","maxLength":160},"steps":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["title"],"properties":{"id":{"type":"string","maxLength":80},"title":{"type":"string","minLength":1,"maxLength":200},"detail":{"type":"string","maxLength":500},"status":{"type":"string","enum":["done","active","pending"],"default":"pending"},"tone":{"$ref":"#/$defs/tone"}}},"minItems":1,"maxItems":20},"commentable":{"type":"boolean","default":true},"editable":{"type":"boolean","default":false}}},"decision":{"type":"object","additionalProperties":false,"required":["type","criteria","options"],"properties":{"type":{"const":"decision"},"title":{"type":"string","maxLength":160},"criteria":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["key","label","weight"],"properties":{"key":{"$ref":"#/$defs/key"},"label":{"type":"string","minLength":1,"maxLength":120},"weight":{"type":"number","minimum":0,"maximum":100}}},"minItems":1,"maxItems":8},"options":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["name","scores"],"properties":{"name":{"type":"string","minLength":1,"maxLength":120},"summary":{"type":"string","maxLength":300},"scores":{"type":"object","additionalProperties":{"type":"number","minimum":0,"maximum":10}}}},"minItems":2,"maxItems":6},"commentable":{"type":"boolean","default":false},"mode":{"$ref":"#/$defs/actionMode"}}},"estimate":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"estimate"},"title":{"type":"string","maxLength":160},"unit":{"type":"string","maxLength":32},"currency":{"type":"string","maxLength":12},"editable":{"type":"boolean","default":true},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["label","quantity","rate"],"properties":{"label":{"type":"string","minLength":1,"maxLength":160},"quantity":{"type":"number","minimum":0},"rate":{"type":"number","minimum":0},"note":{"type":"string","maxLength":200}}},"minItems":1,"maxItems":20}}},"environments":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"environments"},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["name","version"],"properties":{"name":{"type":"string","minLength":1,"maxLength":80},"version":{"type":"string","minLength":1,"maxLength":60},"status":{"type":"string","enum":["healthy","deploying","degraded","paused"],"default":"healthy"},"updatedAt":{"type":"string","maxLength":60}}},"minItems":1,"maxItems":8}}},"acceptance":{"type":"object","additionalProperties":false,"required":["type","criteria"],"properties":{"type":{"const":"acceptance"},"title":{"type":"string","maxLength":160},"criteria":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["text","status"],"properties":{"text":{"type":"string","minLength":1,"maxLength":300},"status":{"type":"string","enum":["pass","fail","pending"],"default":"pending"},"evidence":{"type":"string","maxLength":300}}},"minItems":1,"maxItems":20}}},"compare":{"type":"object","additionalProperties":false,"required":["type","options","rows"],"properties":{"type":{"const":"compare"},"title":{"type":"string","maxLength":160},"options":{"type":"array","items":{"type":"string","minLength":1,"maxLength":120},"minItems":2,"maxItems":4},"rows":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["aspect","values"],"properties":{"aspect":{"type":"string","minLength":1,"maxLength":120},"values":{"type":"array","items":{"type":"string","minLength":1,"maxLength":300},"minItems":2,"maxItems":4}}},"minItems":1,"maxItems":16}}},"transcript":{"type":"object","additionalProperties":false,"required":["type","entries"],"properties":{"type":{"const":"transcript"},"title":{"type":"string","maxLength":160},"entries":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["speaker","text"],"properties":{"speaker":{"type":"string","minLength":1,"maxLength":80},"at":{"type":"string","maxLength":40},"text":{"type":"string","minLength":1,"maxLength":1000}}},"minItems":1,"maxItems":80}}},"provenance":{"type":"object","additionalProperties":false,"required":["type","subject","items"],"properties":{"type":{"const":"provenance"},"title":{"type":"string","maxLength":160},"subject":{"type":"string","minLength":1,"maxLength":200},"items":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["k","v"],"properties":{"k":{"type":"string","minLength":1,"maxLength":100},"v":{"type":"string","minLength":1,"maxLength":400}}},"minItems":1,"maxItems":16},"verified":{"type":"boolean","default":true}}}}};
const galleryOverview = {"version":1,"id":"gallery-overview","title":"发布健康度","subtitle":"最近 7 天的错误率与请求量","blocks":[{"type":"stats","items":[{"label":"请求量","value":"1.28M","delta":"+12.4%","hint":"相比上周"},{"label":"错误率","value":0.42,"delta":"-0.18%","hint":"越低越好"},{"label":"P95 延迟","value":"184ms","delta":"+8ms"},{"label":"可用性","value":"99.95%","delta":"达标"}]},{"type":"chart","variant":"area","series":[{"name":"请求量","points":[{"x":"周一","y":120},{"x":"周二","y":168},{"x":"周三","y":151},{"x":"周四","y":203},{"x":"周五","y":188},{"x":"周六","y":164},{"x":"周日","y":182}]}],"legend":false},{"type":"table","columns":[{"key":"service","title":"服务"},{"key":"requests","title":"请求量","format":"integer","align":"right"},{"key":"errors","title":"错误率","format":"percent"},{"key":"latency","title":"P95","format":"number"}],"rows":[{"service":"gateway","requests":428000,"errors":0.31,"latency":142},{"service":"chat","requests":356000,"errors":0.48,"latency":184},{"service":"tools","requests":298000,"errors":0.62,"latency":231},{"service":"storage","requests":198000,"errors":0.12,"latency":76}],"sortable":true,"maxRows":50,"caption":"点击列头可在本地排序"}],"caption":"数据为示例，不代表真实服务。"};
const galleryDecision = {"version":1,"id":"gallery-decision","title":"选择迁移策略","subtitle":"两种路径都需要先做一次完整备份","blocks":[{"type":"callout","title":"建议","text":"如果停机窗口小于 30 分钟，优先选择原地迁移，并准备可重复执行的回滚脚本。","tone":"info"},{"type":"kv","columns":2,"items":[{"k":"预计停机","v":"18 分钟"},{"k":"数据搬迁","v":"在线"},{"k":"回滚窗口","v":"24 小时"},{"k":"需要审批","v":true}]},{"type":"buttons","layout":"wrap","items":[{"label":"原地迁移","prompt":"选择原地迁移。请给出完整迁移脚本、验证清单和回滚步骤。","tone":"success","hint":"停机时间更短"},{"label":"停机迁移","prompt":"选择停机迁移。请给出备份、切换、校验和回滚的完整步骤。","hint":"实现更简单"},{"label":"先看风险","prompt":"请比较原地迁移和停机迁移的主要风险，并给出决策建议。","tone":"info"}]}]};
const galleryProject = {"version":1,"id":"gallery-project","title":"迁移进度","blocks":[{"type":"progress","showValue":true,"items":[{"label":"资产盘点","value":100,"max":100,"tone":"success"},{"label":"数据迁移","value":68,"max":100,"tone":"info"},{"label":"联调验证","value":35,"max":100,"tone":"warn"},{"label":"上线准备","value":12,"max":100}]},{"type":"timeline","items":[{"label":"项目启动","at":"11 月 2 日","text":"确认范围与负责人","tone":"success"},{"label":"首次迁移","at":"11 月 12 日","text":"完成 68% 数据搬迁","tone":"info"},{"label":"全量验证","at":"11 月 20 日","text":"校验一致性与性能","tone":"warn"},{"label":"正式上线","at":"11 月 27 日","text":"切换流量并观察"}]},{"type":"list","ordered":true,"items":[{"text":"确认回滚责任人","hint":"发布负责人"},{"text":"完成压测基线","hint":"性能小组"},{"text":"通知业务方停机窗口"}]}]};
const galleryReference = {"version":1,"id":"gallery-reference","title":"本地运行配置","blocks":[{"type":"text","text":"以下配置适用于开发环境。生产环境请通过密钥管理服务注入凭据。","tone":"neutral","strong":true},{"type":"divider","label":"配置示例"},{"type":"code","language":"json","caption":"config.json","text":"{\n  \"profile\": \"desktop\",\n  \"port\": 5173,\n  \"charts\": true\n}"},{"type":"callout","title":"安全提示","text":"不要把访问令牌提交到版本库。","tone":"warn"}],"caption":"代码仅作为纯文本展示。"};
const galleryCharts = {"version":1,"id":"gallery-charts","title":"图表边界示例","subtitle":"折线、面积、柱状和散点","blocks":[{"type":"chart","variant":"line","smooth":true,"series":[{"name":"本周","points":[{"x":0,"y":-2},{"x":1,"y":0},{"x":2,"y":4},{"x":3,"y":2}]},{"name":"上周","points":[{"x":0,"y":-1},{"x":1,"y":1},{"x":2,"y":2},{"x":3,"y":5}]}]},{"type":"chart","variant":"bar","series":[{"name":"完成","points":[{"x":"设计","y":8},{"x":"开发","y":6},{"x":"测试","y":3}]},{"name":"剩余","points":[{"x":"设计","y":2},{"x":"开发","y":4},{"x":"测试","y":7}]}],"stacked":true},{"type":"chart","variant":"scatter","series":[{"name":"样本","points":[{"x":1,"y":2},{"x":2,"y":5},{"x":4,"y":3},{"x":7,"y":8}]}],"legend":false}]};
const galleryForm = {"version":1,"id":"gallery-form","title":"生成部署方案","subtitle":"填写后回填到输入框，不会直接发送","blocks":[{"type":"form","mode":"draft","submitLabel":"生成方案","submitPrompt":"请根据以下参数生成一套可执行的部署方案，包含 prerequisites、steps、verification 和 rollback：","fields":[{"key":"name","label":"项目名称","kind":"text","value":"dsh-my-plugin"},{"key":"profile","label":"运行环境","kind":"select","options":["desktop","server","edge"],"value":"desktop"},{"key":"port","label":"端口","kind":"number","value":5173},{"key":"charts","label":"启用图表","kind":"checkbox","value":true},{"key":"release","label":"发布日期","kind":"date","value":"2026-11-27"},{"key":"notes","label":"补充说明","kind":"textarea","value":"需要兼容 Node 24。"}]},{"type":"table","columns":[{"key":"item","title":"检查项"},{"key":"status","title":"状态"}],"rows":[{"item":"备份数据库","status":"pending"},{"item":"准备回滚镜像","status":"ready"}],"caption":"示例检查清单"}]};
const galleryDiagram = {"version":1,"id":"gallery-diagram","title":"请求处理架构与流程","subtitle":"网关鉴权、缓存与后端服务流转","blocks":[{"type":"mermaid","code":"flowchart LR\n  Client[客户端] --> Gateway[API 网关]\n  Gateway --> Auth{鉴权}\n  Auth -- 失败 --> Reject[401 拒绝]\n  Auth -- 通过 --> Cache[(Redis 缓存)]\n  Cache -- 命中 --> Resp[返回结果]\n  Cache -- 未命中 --> Service[业务服务] --> DB[(主数据库)] --> Resp","caption":"核心请求链路示意图"},{"type":"kv","columns":3,"items":[{"k":"缓存命中率","v":"92.4%"},{"k":"鉴权耗时","v":"4ms"},{"k":"降级策略","v":"只读回源"}]}]};
const galleryCalculator = {"version":1,"id":"gallery-calculator","title":"交互式资源与方案估算器","subtitle":"滑块与选项即时本地重算（0 模型调用）· 支持逐条批注与多选队列回填","state":{"seats":12,"replicas":3,"plan":"Pro","ha":true},"computed":{"unitPrice":"plan == 'Enterprise' ? 68 : (plan == 'Pro' ? 29 : 12)","haFactor":"ha ? 1.5 : 1","monthlyCost":"round((seats * unitPrice + replicas * 45) * haFactor, 0)","annualCost":"round(monthlyCost * 12 * 0.85, 0)","slaScore":"min(99.99, round(99.0 + replicas * 0.25 + (ha ? 0.24 : 0), 2))"},"blocks":[{"type":"grid","columns":3,"blocks":[{"type":"metric","label":"预估月成本","expr":"monthlyCost","prefix":"$","hint":"随滑块实时重算","tone":"info"},{"type":"metric","label":"年付优惠价","expr":"annualCost","prefix":"$","delta":"-15%","tone":"success"},{"type":"gauge","label":"预估 SLA","value":99.9,"expr":"slaScore","min":98,"max":100,"unit":"%","tone":"success"}]},{"type":"tabs","items":[{"id":"sizing","label":"参数试算","blocks":[{"type":"choice","label":"套餐版本","bind":"plan","options":["Basic","Pro","Enterprise"],"value":"Pro","allowOther":true},{"type":"slider","label":"团队席位数","bind":"seats","min":1,"max":100,"step":1,"value":12,"unit":"人"},{"type":"stepper","label":"推理副本数","bind":"replicas","min":1,"max":12,"step":1,"value":3,"unit":"台"},{"type":"toggle","label":"启用跨可用区高可用 (×1.5)","bind":"ha","value":true},{"type":"text","text":"当前配置：${plan} 套餐 · ${seats} 人 · ${replicas} 副本，预计月费用 ${monthlyCost}。","tone":"info"}]},{"id":"decision","label":"加权决策","blocks":[{"type":"decision","title":"拖动权重即时重排推荐方案","criteria":[{"key":"cost","label":"成本优势","weight":35},{"key":"reliability","label":"稳定性","weight":45},{"key":"speed","label":"交付速度","weight":20}],"options":[{"name":"双活灰度部署","summary":"零停机切换","scores":{"cost":7,"reliability":9.5,"speed":7.5}},{"name":"单集群滚动升级","summary":"成本更低","scores":{"cost":9,"reliability":7.5,"speed":9}}],"commentable":true,"mode":"queue"}]},{"id":"checklist","label":"确认清单","blocks":[{"type":"checklist","title":"上线前核验（支持逐条批注）","items":[{"label":"完成数据库只读副本预热","checked":true},{"label":"演练自动熔断回滚脚本","checked":false},{"label":"确认告警值班路由","checked":false}],"commentable":true,"allowOther":true,"submitPrompt":"检查清单确认结果：","mode":"queue"}]}]},{"type":"button","label":"将当前试算参数加入待发送回复","prompt":"采用 ${plan} 套餐（${seats} 人、${replicas} 副本、高可用=${ha}），预估月成本 ${monthlyCost}，请据此输出部署清单。","tone":"success","mode":"queue"}],"caption":"所有公式与权重在浏览器本地安全计算（零 eval / 零模型往返）"};
const {
  BLOCK_CATALOG_BY_TYPE,
  BLOCK_CATALOG_ENTRIES,
  BLOCK_GROUPS,
  canonicalizeBlockType,
} = CATALOG_SPEC;
const {
  evaluateFormula,
  interpolateTemplate,
  safeEvaluateFormula,
} = FORMULA;

const DSL_VERSION = 1;
const DEFAULT_MAX_BLOCKS = 24;
const DEFAULT_MAX_CARD_BYTES = 262144;
const MAX_NESTING_DEPTH = 6;
const CORE_PROMPT_BLOCKS = [
  'text', 'callout', 'stats', 'kv', 'list', 'chart', 'table',
  'form', 'buttons', 'progress', 'timeline', 'divider', 'code', 'mermaid',
];
const galleryCards = [
  galleryOverview,
  galleryDecision,
  galleryProject,
  galleryReference,
  galleryCharts,
  galleryForm,
  galleryDiagram,
  galleryCalculator,
];



const blockRefs = dslSchema.$defs.block.oneOf;
const blockSchemas = blockRefs.map((ref) => resolveRef(dslSchema, ref.$ref));
const blockTypes = new Set(blockSchemas.map((block) => block.properties.type.const));
const encoder = new TextEncoder();

function resolveRef(root, ref) {
  if (!ref.startsWith('#/')) throw new Error(`Unsupported schema reference: ${ref}`);
  return ref.slice(2).split('/').reduce((value, key) => value[key.replace(/~1/g, '/').replace(/~0/g, '~')], root);
}

function childPath(path, key) {
  return `${path}.${key}`;
}

function typeMatches(value, type) {
  if (type === 'null') return value === null;
  if (type === 'array') return Array.isArray(value);
  if (type === 'object') return value !== null && typeof value === 'object' && !Array.isArray(value);
  if (type === 'integer') return typeof value === 'number' && Number.isInteger(value);
  if (type === 'number') return typeof value === 'number';
  return typeof value === type;
}

function expectedType(type) {
  return type === 'integer' ? 'a finite integer' : type === 'number' ? 'a finite number' : type;
}

function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

function branchAffinity(schema, value) {
  let score = 0;
  if (schema.$ref) schema = resolveRef(dslSchema, schema.$ref);
  const blockConst = schema.properties?.type?.const;
  if (blockConst !== undefined) {
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) return value.type === blockConst ? 100 : -1;
    return value === blockConst ? 100 : -1;
  }
  if (Object.hasOwn(schema, 'const')) return schema.const === value ? 100 : -1;
  if (schema.enum) return schema.enum.includes(value) ? 100 : -1;
  if (schema.type) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    return types.some((type) => typeMatches(value, type)) ? 50 : -1;
  }
  if (schema.oneOf) {
    const scores = schema.oneOf.map((branch) => branchAffinity(branch, value));
    return Math.max(...scores);
  }
  return score;
}

function isBlockListPath(currentPath) {
  return /\.blocks\[\d+\]$/.test(currentPath);
}

function validateSchemaValue(value, schema = dslSchema, path = '', root = dslSchema) {
  const errors = [];
  const visit = (current, node, currentPath) => {
    if (node === true) return;
    if (node === false) {
      errors.push({ path: currentPath || '$', message: 'Value is not allowed by the schema.' });
      return;
    }
    if (node.$ref) {
      visit(current, resolveRef(root, node.$ref), currentPath);
      return;
    }
    if (node.oneOf) {
      if (isBlockListPath(currentPath)) {
        const block = current;
        if (block !== null && typeof block === 'object' && !Array.isArray(block)) {
          if (!Object.hasOwn(block, 'type')) {
            errors.push({ path: childPath(currentPath, 'type'), message: 'Required field is missing.' });
            return;
          }
          if (typeof block.type === 'string' && !blockTypes.has(block.type)) {
            errors.push({ path: childPath(currentPath, 'type'), message: `Unknown block type "${block.type}".` });
            return;
          }
          const exactBranch = node.oneOf.find((branch) => branchAffinity(branch, block) === 100);
          if (exactBranch) {
            visit(current, exactBranch, currentPath);
            return;
          }
        }
      }
      const attempts = node.oneOf.map((branch) => {
        const branchErrors = [];
        const originalLength = errors.length;
        errors.length = originalLength;
        visit(current, branch, currentPath);
        branchErrors.push(...errors.splice(originalLength));
        return { branch, errors: branchErrors };
      });
      const valid = attempts.filter((attempt) => attempt.errors.length === 0);
      if (valid.length === 1) return;
      if (valid.length > 1) {
        errors.push({ path: currentPath || '$', message: 'Value matches more than one allowed schema.' });
        return;
      }
      const affinities = attempts.map((attempt) => branchAffinity(attempt.branch, current));
      const best = Math.max(...affinities);
      if (best >= 0) {
        attempts.filter((attempt) => branchAffinity(attempt.branch, current) === best).forEach((attempt) => {
          errors.push(...attempt.errors);
        });
      } else {
        errors.push({ path: currentPath || '$', message: 'Value does not match any allowed schema.' });
      }
      return;
    }
    if (Object.hasOwn(node, 'const') && current !== node.const) {
      errors.push({ path: currentPath || '$', message: `Must equal ${JSON.stringify(node.const)}.` });
    }
    if (node.enum && !node.enum.some((item) => stableStringify(item) === stableStringify(current))) {
      errors.push({ path: currentPath || '$', message: `Must be one of: ${node.enum.map((item) => JSON.stringify(item)).join(', ')}.` });
    }
    if (node.type) {
      const types = Array.isArray(node.type) ? node.type : [node.type];
      if (!types.some((type) => typeMatches(current, type))) {
        errors.push({ path: currentPath || '$', message: `Must be ${types.map(expectedType).join(' or ')}.` });
        return;
      }
    }
    if (typeof current === 'number') {
      if (!Number.isFinite(current)) errors.push({ path: currentPath || '$', message: 'Must be a finite number.' });
      if (node.minimum !== undefined && current < node.minimum) errors.push({ path: currentPath || '$', message: `Must be at least ${node.minimum}.` });
      if (node.maximum !== undefined && current > node.maximum) errors.push({ path: currentPath || '$', message: `Must be at most ${node.maximum}.` });
      if (node.exclusiveMinimum !== undefined && current <= node.exclusiveMinimum) errors.push({ path: currentPath || '$', message: `Must be greater than ${node.exclusiveMinimum}.` });
      if (node.exclusiveMaximum !== undefined && current >= node.exclusiveMaximum) errors.push({ path: currentPath || '$', message: `Must be less than ${node.exclusiveMaximum}.` });
    }
    if (typeof current === 'string') {
      const length = Array.from(current).length;
      if (node.minLength !== undefined && length < node.minLength) errors.push({ path: currentPath || '$', message: `Must contain at least ${node.minLength} character(s).` });
      if (node.maxLength !== undefined && length > node.maxLength) errors.push({ path: currentPath || '$', message: `Must contain at most ${node.maxLength} character(s).` });
      if (node.pattern && !new RegExp(node.pattern, 'u').test(current)) errors.push({ path: currentPath || '$', message: `Must match pattern ${node.pattern}.` });
    }
    if (Array.isArray(current)) {
      if (node.minItems !== undefined && current.length < node.minItems) errors.push({ path: currentPath || '$', message: `Must contain at least ${node.minItems} item(s).` });
      if (node.maxItems !== undefined && current.length > node.maxItems) errors.push({ path: currentPath || '$', message: `Must contain at most ${node.maxItems} item(s).` });
      if (node.uniqueItems) {
        const seen = new Set();
        current.forEach((item, index) => {
          const key = stableStringify(item);
          if (seen.has(key)) errors.push({ path: `${currentPath}[${index}]`, message: 'Duplicate item.' });
          seen.add(key);
        });
      }
      if (node.items) current.forEach((item, index) => visit(item, node.items, `${currentPath}[${index}]`));
    }
    if (current !== null && typeof current === 'object' && !Array.isArray(current)) {
      if (node.required) {
        node.required.forEach((key) => {
          if (!Object.hasOwn(current, key)) errors.push({ path: childPath(currentPath, key), message: 'Required field is missing.' });
        });
      }
      const properties = node.properties || {};
      Object.keys(current).forEach((key) => {
        if (Object.hasOwn(properties, key)) visit(current[key], properties[key], childPath(currentPath, key));
        else if (node.additionalProperties === false) {
          const blockType = typeof node.properties?.type?.const === 'string' ? node.properties.type.const : '';
          const allowed = blockType ? ` Allowed fields for ${blockType}: ${Object.keys(properties).join(', ')}.` : '';
          errors.push({ path: childPath(currentPath, key), message: `Unknown field "${key}".${allowed}` });
        } else if (node.additionalProperties && typeof node.additionalProperties === 'object') {
          visit(current[key], node.additionalProperties, childPath(currentPath, key));
        }
      });
    }
    if (node.allOf) node.allOf.forEach((part) => visit(current, part, currentPath));
    if (node.if) {
      const conditionErrors = [];
      const originalLength = errors.length;
      visit(current, node.if, currentPath);
      conditionErrors.push(...errors.splice(originalLength));
      if (conditionErrors.length === 0 && node.then) visit(current, node.then, currentPath);
      if (conditionErrors.length > 0 && node.else) visit(current, node.else, currentPath);
    }
  };
  visit(value, schema, path);
  return errors;
}

function defaultFor(blockType, field) {
  const block = blockSchemas.find((item) => item.properties.type.const === blockType);
  return block?.properties[field]?.default;
}

function duplicateKeyErrors(block, path, field) {
  const seen = new Set();
  const errors = [];
  block[field].forEach((item, index) => {
    if (!item || typeof item !== 'object' || typeof item.key !== 'string') return;
    if (seen.has(item.key)) errors.push({ path: `${path}.${field}[${index}].key`, message: `Duplicate key "${item.key}".` });
    seen.add(item.key);
  });
  return errors;
}

function visitNestedBlocks(block, path, depth, visitor) {
  visitor(block, path, depth);
  if (!block || typeof block !== 'object' || Array.isArray(block)) return;
  if (Array.isArray(block.blocks)) {
    block.blocks.forEach((child, idx) => visitNestedBlocks(child, `${path}.blocks[${idx}]`, depth + 1, visitor));
  }
  if ((block.type === 'tabs' || block.type === 'carousel') && Array.isArray(block.items)) {
    block.items.forEach((item, iIdx) => {
      if (Array.isArray(item?.blocks)) {
        item.blocks.forEach((child, idx) => visitNestedBlocks(child, `${path}.items[${iIdx}].blocks[${idx}]`, depth + 1, visitor));
      }
    });
  }
}

function validateCard(card, config = {}) {
  const errors = validateSchemaValue(card);
  const warnings = [];
  const maxBlocks = config.maxBlocks ?? DEFAULT_MAX_BLOCKS;
  const maxCardBytes = config.maxCardBytes ?? DEFAULT_MAX_CARD_BYTES;
  const blocks = card && Array.isArray(card.blocks) ? card.blocks : [];
  if (Array.isArray(card?.blocks) && card.blocks.length > maxBlocks) {
    errors.push({ path: '.blocks', message: `Configured maxBlocks is ${maxBlocks}; received ${card.blocks.length}.` });
  }
  if (card?.computed && typeof card.computed === 'object' && !Array.isArray(card.computed)) {
    const scope = { ...(card.state || {}) };
    for (const [key, expr] of Object.entries(card.computed)) {
      if (typeof expr !== 'string') continue;
      try {
        scope[key] = evaluateFormula(expr, scope);
      } catch (error) {
        errors.push({ path: `.computed.${key}`, message: `Invalid formula: ${error.message}` });
      }
    }
  }
  blocks.forEach((rootBlock, rootIndex) => {
    visitNestedBlocks(rootBlock, `.blocks[${rootIndex}]`, 1, (block, path, depth) => {
      if (!block || typeof block !== 'object' || Array.isArray(block)) return;
      if (depth > MAX_NESTING_DEPTH) {
        errors.push({ path, message: `Block nesting exceeds maximum depth of ${MAX_NESTING_DEPTH}.` });
        return;
      }
      if (block.type === 'table' && Array.isArray(block.columns) && Array.isArray(block.rows)) {
        errors.push(...duplicateKeyErrors(block, path, 'columns'));
        const maxRows = block.maxRows ?? defaultFor('table', 'maxRows');
        if (block.rows.length > maxRows) warnings.push({ path: `${path}.rows`, message: `Showing ${maxRows} of ${block.rows.length} rows.` });
        const keys = block.columns.map((column) => column?.key).filter((key) => typeof key === 'string');
        block.rows.forEach((row, rowIndex) => {
          if (!row || typeof row !== 'object' || Array.isArray(row)) return;
          const missing = keys.filter((key) => !Object.hasOwn(row, key));
          if (missing.length) warnings.push({ path: `${path}.rows[${rowIndex}]`, message: `Missing column(s): ${missing.join(', ')}.` });
        });
      }
      if (block.type === 'form' && Array.isArray(block.fields)) {
        errors.push(...duplicateKeyErrors(block, path, 'fields'));
        block.fields.forEach((field, fIdx) => {
          if (field?.kind === 'slider' && typeof field.min === 'number' && typeof field.max === 'number' && field.min >= field.max) {
            errors.push({ path: `${path}.fields[${fIdx}].min`, message: 'Slider min must be less than max.' });
          }
        });
        if (Array.isArray(block.computed)) {
          const scope = { ...(card.state || {}), ...Object.fromEntries(block.fields.map((f) => [f.key, f.value ?? 0])) };
          block.computed.forEach((item, cIdx) => {
            if (typeof item?.expr !== 'string') return;
            try {
              evaluateFormula(item.expr, scope);
            } catch (error) {
              errors.push({ path: `${path}.computed[${cIdx}].expr`, message: `Invalid formula: ${error.message}` });
            }
          });
        }
        if (block.mode === 'send') warnings.push({ path: `${path}.mode`, message: 'Send mode submits immediately when the composer is empty.' });
        if (!card.id) warnings.push({ path: '.id', message: 'Stateful card has no stable id; local form values may reset on remount.' });
      }
      if (block.type === 'slider' && typeof block.min === 'number' && typeof block.max === 'number' && block.min >= block.max) {
        errors.push({ path: `${path}.min`, message: 'Slider min must be less than max.' });
      }
      if ((block.type === 'buttons' || block.type === 'button' || block.type === 'option_cards' || block.type === 'checklist' || block.type === 'follow_ups') && block.mode === 'send') {
        warnings.push({ path: `${path}.mode`, message: 'Send mode submits immediately when the composer is empty.' });
      }
      if (block.type === 'table' && block.sortable && !card.id) warnings.push({ path: '.id', message: 'Stateful card has no stable id; local sorting may reset on remount.' });
      if (block.type === 'progress' && typeof block.value === 'number' && typeof block.max === 'number' && block.value > block.max) {
        errors.push({ path: `${path}.value`, message: `Must not exceed max (${block.max}).` });
      }
      if (block.type === 'progress' && Array.isArray(block.items)) {
        block.items.forEach((item, itemIndex) => {
          const max = item?.max ?? 100;
          if (typeof item?.value === 'number' && typeof max === 'number' && item.value > max) {
            errors.push({ path: `${path}.items[${itemIndex}].value`, message: `Must not exceed max (${max}).` });
          }
        });
      }
      if (block.type === 'mermaid' && typeof block.code === 'string' && !block.code.trim()) {
        errors.push({ path: `${path}.code`, message: 'Must not be empty or whitespace.' });
      }
      if (block.type === 'gauge' && block.value === undefined && !block.expr) {
        errors.push({ path: `${path}.value`, message: 'Gauge requires either "value" or "expr".' });
      }
      if (block.type === 'stats' && Array.isArray(block.items)) {
        block.items.forEach((item, itemIndex) => {
          if (item && typeof item === 'object' && item.value === undefined && !item.expr) {
            errors.push({ path: `${path}.items[${itemIndex}].value`, message: 'Stat item requires either "value" or "expr".' });
          }
        });
      }
    });
  });
  let bytes = 0;
  try {
    bytes = encoder.encode(JSON.stringify(card)).byteLength;
    if (bytes > maxCardBytes) errors.push({ path: '$', message: `Normalized card is ${bytes} UTF-8 bytes; configured maxCardBytes is ${maxCardBytes}.` });
  } catch {
    errors.push({ path: '$', message: 'Card cannot be serialized as JSON.' });
  }
  return { ok: errors.length === 0, errors, warnings, blockCount: blocks.length };
}

function stripOuterFence(text) {
  const match = text.match(/^\s*```(?:gui|json|jsonc)?[^\n]*\n([\s\S]*?)\n```\s*$/i);
  return match ? match[1] : text;
}

function removeTrailingCommas(text) {
  let result = '';
  let inString = false;
  let escaped = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (inString) {
      result += char;
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') {
      inString = true;
      result += char;
      continue;
    }
    if (char === ',') {
      let next = index + 1;
      while (/\s/.test(text[next] || '')) next += 1;
      if (text[next] === '}' || text[next] === ']') continue;
    }
    result += char;
  }
  return result;
}

function repairMissingCommas(text) {
  let result = '';
  let inString = false;
  let escaped = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    result += char;
    if (inString) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') {
      inString = true;
      continue;
    }
    if (char === '}' || char === ']') {
      let next = index + 1;
      while (/\s/.test(text[next] || '')) next += 1;
      const upcoming = text[next];
      if (upcoming === '{' || upcoming === '[') {
        result += ',';
      }
    }
  }
  return result;
}

function repairBracketClosings(text) {
  const trimmed = text.trimEnd();
  if (!trimmed.endsWith('}') && !trimmed.endsWith(']')) return text;
  const stack = [];
  let result = '';
  let inString = false;
  let escaped = false;
  for (let index = 0; index < trimmed.length; index += 1) {
    const char = trimmed[index];
    if (inString) {
      result += char;
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') {
      inString = true;
      result += char;
      continue;
    }
    if (char === '{') {
      stack.push('}');
      result += char;
      continue;
    }
    if (char === '[') {
      stack.push(']');
      result += char;
      continue;
    }
    if (char === '}' || char === ']') {
      if (stack.length === 0) {
        const rest = trimmed.slice(index + 1).trim();
        if (!rest || /^[\s}\]]+$/.test(rest)) continue;
        result += char;
        continue;
      }
      const top = stack[stack.length - 1];
      if (char === top) {
        stack.pop();
        result += char;
        continue;
      }
      if (stack.length >= 2 && stack[stack.length - 2] === char) {
        result += stack.pop();
        result += stack.pop();
        continue;
      }
      const rest = trimmed.slice(index + 1).trim();
      if (!rest || /^[\s}\]]+$/.test(rest)) {
        result += stack.pop();
        continue;
      }
      result += char;
      continue;
    }
    result += char;
  }
  if (stack.length > 0 && stack.length <= 3) {
    while (stack.length) result += stack.pop();
  }
  return result;
}

function formatJsonError(text, error) {
  const msg = String(error?.message || 'Invalid JSON');
  const match = msg.match(/position\s+(\d+)/i);
  if (!match) return `Invalid JSON: ${msg}`;
  const pos = Number(match[1]);
  if (!Number.isFinite(pos)) return `Invalid JSON: ${msg}`;
  const start = Math.max(0, pos - 35);
  const end = Math.min(text.length, pos + 35);
  const snippet = `${text.slice(start, pos)}<<<HERE>>>${text.slice(pos, end)}`;
  return `Invalid JSON: ${msg} (near: ${JSON.stringify(snippet)})`;
}

const CHART_VARIANT_SHORTHANDS = new Set([
  'line', 'area', 'bar', 'scatter', 'pie', 'donut', 'radar', 'funnel', 'heatmap',
]);

const ITEMS_FIELD_ALIASES = {
  waterfall: 'spans',
  pipeline: 'stages',
  board: 'columns',
  changes: 'files',
  logs: 'entries',
  transcript: 'entries',
  acceptance: 'criteria',
  walkthrough: 'steps',
  plan: 'steps',
  quiz: 'questions',
  hotspots: 'points',
  map: 'pins',
  roadmap: 'phases',
  segmented_bar: 'segments',
  tree: 'nodes',
  calendar_heatmap: 'cells',
  diff: 'hunks',
};

function normalizeBlock(block, depth = 0) {
  if (!block || typeof block !== 'object' || Array.isArray(block) || depth > 10) return block;
  let working = block;
  let changed = false;
  if (typeof working.type === 'string') {
    const lowerType = working.type.trim().toLowerCase();
    if (CHART_VARIANT_SHORTHANDS.has(lowerType) && Array.isArray(working.series) && !Object.hasOwn(working, 'variant')) {
      working = { ...working, type: 'chart', variant: lowerType };
      changed = true;
    }
  }
  const canonical = typeof working.type === 'string' ? canonicalizeBlockType(working.type) : working.type;
  const nextType = (typeof canonical === 'string' && blockTypes.has(canonical)) ? canonical : working.type;
  if (nextType !== working.type) {
    working = { ...working, type: nextType };
    changed = true;
  }
  if (Object.hasOwn(ITEMS_FIELD_ALIASES, nextType)) {
    const targetField = ITEMS_FIELD_ALIASES[nextType];
    if (!Object.hasOwn(working, targetField) && Array.isArray(working.items)) {
      const { items, ...rest } = working;
      working = { ...rest, [targetField]: items };
      changed = true;
    }
  }
  let nextBlocks = working.blocks;
  if (Array.isArray(working.blocks)) {
    nextBlocks = working.blocks.map((child) => {
      const normalized = normalizeBlock(child, depth + 1);
      if (normalized !== child) changed = true;
      return normalized;
    });
  }
  let nextItems = working.items;
  if ((nextType === 'tabs' || nextType === 'carousel') && Array.isArray(working.items)) {
    nextItems = working.items.map((item) => {
      if (!item || typeof item !== 'object' || !Array.isArray(item.blocks)) return item;
      let itemChanged = false;
      const mapped = item.blocks.map((child) => {
        const normalized = normalizeBlock(child, depth + 1);
        if (normalized !== child) itemChanged = true;
        return normalized;
      });
      if (!itemChanged) return item;
      changed = true;
      return { ...item, blocks: mapped };
    });
  }
  if (!changed) return block;
  const copy = { ...working };
  if (nextBlocks !== working.blocks) copy.blocks = nextBlocks;
  if (nextItems !== working.items) copy.items = nextItems;
  return copy;
}

function normalizeCard(value) {
  if (Array.isArray(value)) return { version: DSL_VERSION, blocks: value.map((b) => normalizeBlock(b)) };
  if (value !== null && typeof value === 'object') {
    const lowerType = typeof value.type === 'string' ? value.type.trim().toLowerCase() : '';
    const canonical = typeof value.type === 'string' ? canonicalizeBlockType(value.type) : null;
    if ((canonical && blockTypes.has(canonical)) || (CHART_VARIANT_SHORTHANDS.has(lowerType) && Array.isArray(value.series))) {
      return { version: DSL_VERSION, blocks: [normalizeBlock(value)] };
    }
    if (Array.isArray(value.blocks)) {
      let changed = false;
      const blocks = value.blocks.map((b) => {
        const normalized = normalizeBlock(b);
        if (normalized !== b) changed = true;
        return normalized;
      });
      return changed ? { ...value, blocks } : value;
    }
  }
  return value;
}

function parseCard(input) {
  let value = input;
  if (typeof input === 'string') {
    const text = stripOuterFence(input.replace(/^\uFEFF/, '').trim());
    try {
      value = JSON.parse(text);
    } catch {
      try {
        value = JSON.parse(removeTrailingCommas(text));
      } catch {
        try {
          value = JSON.parse(removeTrailingCommas(repairMissingCommas(text)));
        } catch {
          try {
            value = JSON.parse(removeTrailingCommas(repairBracketClosings(repairMissingCommas(text))));
          } catch (error) {
            return { ok: false, errors: [{ path: '$', message: formatJsonError(text, error) }] };
          }
        }
      }
    }
  }
  const card = normalizeCard(value);
  if (card === null || typeof card !== 'object' || Array.isArray(card)) {
    return { ok: false, errors: [{ path: '$', message: 'Expected a card object, a block object, or an array of blocks.' }] };
  }
  return { ok: true, card };
}

function validateCardInput(input, config = {}) {
  const parsed = parseCard(input);
  if (!parsed.ok) return { ok: false, errors: parsed.errors, warnings: [], blockCount: 0 };
  return validateCard(parsed.card, config);
}

function streamError(message) {
  return { path: '$', message };
}

function createStreamState() {
  return { text: '', pos: 0, rootSet: false, root: undefined, stack: [], done: false, error: null, lastGood: null, lastGoodText: '' };
}

function scanString(text, start) {
  let escaped = false;
  let unicodeRemaining = 0;
  for (let index = start + 1; index < text.length; index += 1) {
    const char = text[index];
    if (unicodeRemaining > 0) {
      if (!/[0-9A-Fa-f]/.test(char)) return { error: 'Invalid Unicode escape in string.' };
      unicodeRemaining -= 1;
      continue;
    }
    if (escaped) {
      escaped = false;
      if (char === 'u') unicodeRemaining = 4;
      else if (!'"\\/bfnrt'.includes(char)) return { error: 'Invalid escape in string.' };
      continue;
    }
    if (char === '\\') {
      escaped = true;
      continue;
    }
    if (char === '"') {
      try {
        return { end: index + 1, value: JSON.parse(text.slice(start, index + 1)) };
      } catch {
        return { error: 'Invalid string value.' };
      }
    }
    if (char === '\n' || char === '\r') return { error: 'Unterminated string.' };
  }
  return { incomplete: true };
}

function isValueDelimiter(char) {
  return char !== undefined && /[\s,\]}]/.test(char);
}

function readStreamValue(state) {
  const text = state.text;
  const start = state.pos;
  const char = text[start];
  if (char === '{') {
    state.pos += 1;
    state.stack.push({ kind: 'object', value: {}, state: 'keyOrEnd', key: null, pendingKey: null });
    return { frame: true };
  }
  if (char === '[') {
    state.pos += 1;
    state.stack.push({ kind: 'array', value: [], state: 'valueOrEnd', key: null });
    return { frame: true };
  }
  if (char === '"') {
    const scanned = scanString(text, start);
    if (scanned.incomplete) return { incomplete: true };
    if (scanned.error) return { error: scanned.error };
    state.pos = scanned.end;
    return { value: scanned.value };
  }
  for (const [literal, value] of [['true', true], ['false', false], ['null', null]]) {
    if (text.startsWith(literal, start)) {
      const next = text[start + literal.length];
      if (next === undefined) return { incomplete: true };
      if (!isValueDelimiter(next)) return { error: `Invalid character after ${literal}.` };
      state.pos += literal.length;
      return { value };
    }
    if (literal.startsWith(text.slice(start)) && start < text.length) return { incomplete: true };
  }
  if (char === '-' || /[0-9]/.test(char || '')) {
    const match = text.slice(start).match(/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/);
    if (!match) {
      if (/^-?(?:0|[1-9]\d*)?(?:\.\d*)?(?:[eE][+-]?\d*)?$/.test(text.slice(start))) return { incomplete: true };
      return { error: 'Invalid number.' };
    }
    const remainder = text.slice(start + match[0].length);
    if (remainder === '.' || /^[eE][+-]?$/.test(remainder)) return { incomplete: true };
    const next = text[start + match[0].length];
    if (next === undefined) return { incomplete: true };
    if (!isValueDelimiter(next)) return { error: 'Invalid character after number.' };
    state.pos += match[0].length;
    return { value: Number(match[0]) };
  }
  if (char === undefined) return { incomplete: true };
  return { error: `Unexpected character ${JSON.stringify(char)}.` };
}

function attachValue(state, frame, value) {
  if (frame.kind === 'array') frame.value.push(value);
  else frame.value[frame.pendingKey] = value;
}

function closeFrame(state, frame) {
  state.stack.pop();
  state.pos += 1;
  const parent = state.stack[state.stack.length - 1];
  if (parent) attachValue(state, parent, frame.value);
  else {
    state.root = frame.value;
    state.rootSet = true;
  }
}

function consumeStream(state) {
  while (true) {
    while (/\s/.test(state.text[state.pos] || '')) state.pos += 1;
    if (state.stack.length === 0) {
      if (!state.rootSet) {
        const read = readStreamValue(state);
        if (read.incomplete) return;
        if (read.error) throw new Error(read.error);
        if (read.frame) continue;
        state.root = read.value;
        state.rootSet = true;
        continue;
      }
      if (state.pos < state.text.length) throw new Error('Unexpected content after the JSON value.');
      state.done = true;
      return;
    }
    const frame = state.stack[state.stack.length - 1];
    if (frame.kind === 'object') {
      if (frame.state === 'keyOrEnd' || frame.state === 'key') {
        if (state.text[state.pos] === '}') {
          if (frame.state === 'key') throw new Error('Trailing comma in object.');
          closeFrame(state, frame);
          continue;
        }
        if (state.text[state.pos] === undefined) return;
        if (state.text[state.pos] !== '"') throw new Error('Expected an object key.');
        const scanned = scanString(state.text, state.pos);
        if (scanned.incomplete) return;
        if (scanned.error) throw new Error(scanned.error);
        frame.pendingKey = scanned.value;
        state.pos = scanned.end;
        frame.state = 'colon';
        continue;
      }
      if (frame.state === 'colon') {
        if (state.text[state.pos] === undefined) return;
        if (state.text[state.pos] !== ':') throw new Error('Expected ":" after object key.');
        state.pos += 1;
        frame.state = 'value';
        continue;
      }
      if (frame.state === 'value') {
        const read = readStreamValue(state);
        if (read.incomplete) return;
        if (read.error) throw new Error(read.error);
        frame.state = 'commaOrEnd';
        if (read.frame) continue;
        attachValue(state, frame, read.value);
        continue;
      }
      if (frame.state === 'commaOrEnd') {
        if (state.text[state.pos] === '}') {
          closeFrame(state, frame);
          continue;
        }
        if (state.text[state.pos] === ',') {
          state.pos += 1;
          frame.state = 'key';
          continue;
        }
        if (state.text[state.pos] === undefined) return;
        throw new Error('Expected "," or "}" in object.');
      }
    } else {
      if (frame.state === 'valueOrEnd' || frame.state === 'value') {
        if (frame.state === 'valueOrEnd' && state.text[state.pos] === ']') {
          closeFrame(state, frame);
          continue;
        }
        const read = readStreamValue(state);
        if (read.incomplete) return;
        if (read.error) throw new Error(read.error);
        frame.state = 'commaOrEnd';
        if (read.frame) continue;
        attachValue(state, frame, read.value);
        continue;
      }
      if (frame.state === 'commaOrEnd') {
        if (state.text[state.pos] === ']') {
          closeFrame(state, frame);
          continue;
        }
        if (state.text[state.pos] === ',') {
          state.pos += 1;
          frame.state = 'value';
          continue;
        }
        if (state.text[state.pos] === undefined) return;
        throw new Error('Expected "," or "]" in array.');
      }
    }
  }
}

function streamCandidate(state) {
  if (!state.rootSet && state.stack.length === 0) return { card: null, title: '' };
  const root = state.rootSet ? state.root : state.stack[0]?.value;
  if (Array.isArray(root)) {
    return root.length ? { card: normalizeCard(root), title: '' } : { card: null, title: '' };
  }
  if (root !== null && typeof root === 'object' && !Array.isArray(root)) {
    const canonical = typeof root.type === 'string' ? canonicalizeBlockType(root.type) : null;
    if (canonical && blockTypes.has(canonical)) {
      if (!state.rootSet) return { card: null, title: '' };
      const normalized = normalizeCard(root);
      const validation = validateCard(normalized);
      return validation.ok
        ? { card: normalized, title: '' }
        : { card: null, title: '', invalid: true, errors: validation.errors };
    }
    let blocks = Array.isArray(root.blocks) ? root.blocks : [];
    if (!blocks.length && !state.rootSet && state.stack[0]?.kind === 'object' && state.stack[0]?.pendingKey === 'blocks' && state.stack[1]?.kind === 'array') {
      blocks = state.stack[1].value;
    }
    const card = normalizeCard({ ...root, version: root.version ?? DSL_VERSION, blocks });
    return {
      card: blocks.length ? card : null,
      title: typeof root.title === 'string' ? root.title : '',
      invalid: blocks.length > 0,
    };
  }
  return { card: null, title: '' };
}

function parseCardStream(code, previous, options = {}) {
  if (options.final) {
    const parsed = parseCard(code);
    if (!parsed.ok) return { status: 'error', card: null, title: '', errors: parsed.errors, state: previous || createStreamState() };
    const validation = validateCard(parsed.card, options);
    if (!validation.ok) return { status: 'error', card: null, title: '', errors: validation.errors, state: previous || createStreamState() };
    return { status: 'card', card: parsed.card, title: parsed.card.title || '', errors: [], state: previous || createStreamState() };
  }
  let state = previous;
  if (!state || !code.startsWith(state.text)) state = createStreamState();
  if (state.error) return { status: 'error', card: state.lastGood, title: '', errors: [state.error], state };
  state.text = code;
  try {
    consumeStream(state);
  } catch (error) {
    state.error = streamError(error.message);
    return { status: 'error', card: state.lastGood, title: '', errors: [state.error], state };
  }
  const candidate = streamCandidate(state);
  if (candidate.invalid) {
    const candidateErrors = candidate.errors?.length ? candidate.errors : validateCard(candidate.card, options).errors;
    if (candidateErrors.length) {
      state.error = candidateErrors[0];
      return { status: 'error', card: state.lastGood, title: candidate.title || '', errors: candidateErrors, state };
    }
  }
  if (candidate.card) {
    const validation = validateCard(candidate.card, options);
    if (validation.ok) {
      const text = JSON.stringify(candidate.card);
      const changed = text !== state.lastGoodText;
      state.lastGood = JSON.parse(text);
      state.lastGoodText = text;
      return { status: 'card', card: state.lastGood, title: candidate.title || '', errors: [], changed, state };
    }
    state.error = validation.errors[0];
    return { status: 'error', card: state.lastGood, title: candidate.title || '', errors: validation.errors, state };
  }
  return { status: state.done ? 'error' : 'partial', card: state.lastGood, title: candidate.title || '', errors: state.done ? [streamError('Card is empty or incomplete.')] : [], state };
}

function describeType(schema, depth = 0, seen = new Set()) {
  if (!schema || depth > 4) return 'value';
  if (schema.$ref) {
    const name = schema.$ref.split('/').pop();
    if (name === 'block') return 'block';
    if (name === 'treeNode') return 'treeNode';
    if (seen.has(name)) return name.toLowerCase();
    const nextSeen = new Set(seen).add(name);
    return describeType(resolveRef(dslSchema, schema.$ref), depth + 1, nextSeen);
  }
  if (Object.hasOwn(schema, 'const')) return JSON.stringify(schema.const);
  if (schema.enum) return schema.enum.map((value) => JSON.stringify(value)).join('|');
  if (schema.oneOf) return schema.oneOf.map((branch) => describeType(branch, depth + 1, seen)).join('|');
  if (schema.type === 'array') return `array<${describeType(schema.items, depth + 1, seen)}>`;
  if (schema.type === 'object') {
    const fields = Object.entries(schema.properties || {}).map(([key, value]) => `${key}${schema.required?.includes(key) ? '' : '?'}: ${describeType(value, depth + 1, seen)}`);
    return `{${fields.join(', ')}}`;
  }
  return schema.type || 'value';
}

function getBlockExample(type) {
  const canonical = canonicalizeBlockType(type);
  const entry = BLOCK_CATALOG_BY_TYPE[canonical];
  return entry?.example ? structuredClone(entry.example) : null;
}

function getBlockCatalog() {
  return blockSchemas.map((schema) => {
    const type = schema.properties.type.const;
    const meta = BLOCK_CATALOG_BY_TYPE[type];
    return {
      type,
      group: meta?.group || 'content',
      description: meta?.description || '',
      required: schema.required.filter((field) => field !== 'type'),
      fields: Object.entries(schema.properties).filter(([key]) => key !== 'type').map(([key, value]) => ({
        name: key,
        type: describeType(value),
        required: schema.required.includes(key),
        enum: value.enum,
        default: value.default,
      })),
    };
  });
}

function getSpec(config = {}) {
  return {
    version: DSL_VERSION,
    schema: dslSchema.$id,
    groups: BLOCK_GROUPS,
    blockCount: blockSchemas.length,
    blocks: getBlockCatalog(),
    limits: {
      maxBlocks: config.maxBlocks ?? DEFAULT_MAX_BLOCKS,
      maxCardBytes: config.maxCardBytes ?? DEFAULT_MAX_CARD_BYTES,
      maxNestingDepth: MAX_NESTING_DEPTH,
    },
    semantics: [
      'table column keys and form field keys must be unique',
      'all numbers must be finite',
      'progress item value must not exceed max',
      'slider min must be less than max',
      'nested layout blocks may not exceed depth 6',
      'computed formula expressions must use safe arithmetic/function syntax',
      'select fields require options',
      'mermaid block code must contain non-whitespace text',
      'table rows beyond maxRows are truncated with a warning',
      'send mode and stateful cards without id produce warnings',
    ],
  };
}

function fieldTable(filterTypes = null) {
  const target = filterTypes
    ? blockSchemas.filter((schema) => filterTypes.includes(schema.properties.type.const))
    : blockSchemas;
  return target.map((schema) => {
    const fields = Object.entries(schema.properties).filter(([key]) => key !== 'type').map(([key, value]) => {
      const optional = schema.required.includes(key) ? '' : '?';
      return `${key}${optional}=${describeType(value)}`;
    });
    return `- ${schema.properties.type.const}: ${fields.join('; ')}`;
  }).join('\n');
}

function compactFieldHint(schema) {
  const required = new Set(schema.required || []);
  return Object.entries(schema.properties || {})
    .filter(([key]) => key !== 'type')
    .map(([key, prop]) => {
      const req = required.has(key) ? '' : '?';
      if (prop.type === 'array' && prop.items?.properties) {
        const itemReq = new Set(prop.items.required || []);
        const sub = Object.keys(prop.items.properties)
          .filter((k) => itemReq.has(k))
          .join(',');
        return sub ? `${key}${req}[{${sub}}]` : `${key}${req}[]`;
      }
      if (prop.enum && prop.enum.length <= 9) return `${key}${req}(${prop.enum.join('|')})`;
      return `${key}${req}`;
    })
    .join(', ');
}

function groupDirectory() {
  const schemaByType = Object.fromEntries(blockSchemas.map((s) => [s.properties.type.const, s]));
  return BLOCK_GROUPS.map((group) => {
    const entries = BLOCK_CATALOG_ENTRIES.filter((entry) => entry.group === group);
    const lines = entries.map((entry) => {
      const s = schemaByType[entry.type];
      return `  - ${entry.type}: ${compactFieldHint(s)}`;
    });
    return `### ${group} (${entries.length})\n${lines.join('\n')}`;
  }).join('\n');
}

const VISUAL_BIAS_LEADS = {
  conservative: 'Default to prose. Render a diagram or card only when explicitly requested or when raw text clearly fails (charts, complex flows, forms):',
  balanced: 'Before answering, check whether your response hits any trigger below. When it does, render the visual directly alongside a brief takeaway instead of writing a wall of plain Markdown:',
  proactive: 'Default to visual-first answers whenever the response contains structure, steps, comparisons, metrics, or choices — pair a short takeaway with a Mermaid diagram or gui card, and use plain text only for trivial 1–2 sentence replies:',
};

const QUICK_EXAMPLE_JSON = JSON.stringify({
  version: 1,
  id: 'migration-pick',
  title: '迁移方案选择',
  blocks: [
    {
      type: 'option_cards',
      commentable: true,
      allowOther: true,
      mode: 'queue',
      items: [
        { title: '双活原地灰度', description: '零停机，需双写校验', badge: '推荐', tone: 'success' },
        { title: '低峰停机割接', description: '实现简单，停机约 15 分钟', tone: 'warn' },
      ],
    },
  ],
}, null, 2);

const TRIGGER_MAP = [
  '- **Explain how something works** (architecture, request flow, call chain, state machine, ER/class diagram, module tree) → ```mermaid diagram (or `tree` for file/module hierarchies).',
  '- **Code review, debugging, CI, or PR summary** (2+ review issues, stack trace, filtered logs, test/coverage/diff report, latency trace) → `findings(commentable:true)`, `diff`, `stack_trace`, `logs`, `tests`, `coverage`, `changes`, `pull_request`, `pipeline`, `waterfall`, `benchmark`.',
  '- **Ask user to approve a plan or give multi-point feedback** (multi-step refactor, release checklist, risky edits) → `plan` or `checklist` with `commentable:true`, `allowOther:true`, `mode:"queue"`.',
  '- **Compare 2–4 options or ask user to pick a direction** (tech choice, architecture trade-off, design review) → `option_cards`, `decision` (weighted sliders), or `compare` with `allowOther:true` and `mode:"queue"|"draft"`.',
  '- **Track progress, schedule, or editable copy** → `roadmap`, `timeline`, `board`, `status`, `acceptance`, `draft`.',
  '- **Present numbers, trends, proportions, or sortable data** → `chart`, `treemap`, `stats`/`metric`, or `table(sortable:true)`.',
  '- **Cost, capacity, or multi-parameter "what-if" estimation** → `state` + `computed` + `slider`/`stepper`/`choice`/`toggle` + live `metric`/`gauge`(`expr`) so users tune numbers locally with zero model calls.',
  '- **Teach or onboard** → `walkthrough`, `flashcards`, `quiz`.',
];

function promptText(mode = 'standard', config = {}) {
  if (mode === 'off') return '';
  const maxBlocks = config.maxBlocks ?? DEFAULT_MAX_BLOCKS;
  const maxCardBytes = config.maxCardBytes ?? DEFAULT_MAX_CARD_BYTES;
  const visualBias = Object.hasOwn(VISUAL_BIAS_LEADS, config.visualBias) ? config.visualBias : 'balanced';
  const rules = [
    `Default path: one focused \`\`\`gui JSON card (1..${maxBlocks} blocks, nesting depth <= ${MAX_NESTING_DEPTH}, at most ${maxCardBytes} normalized UTF-8 bytes), or standalone \`\`\`mermaid. Prefer 1–2 concise cards over one huge deeply nested card.`,
    'Card shape: {"version":1,"id?":"stable","title?":"","subtitle?":"","state?":{},"computed?":{},"blocks":[...],"caption?":""}. Place id only on the card object, never inside a block. Give stateful cards (form, slider, sortable table, tabs) a stable card-level id.',
    'Call render_ui for same-turn validation on complex or multi-tab cards; rejected cards are not rendered.',
    'Valid pretty-printed JSON only (no comments, no trailing commas; use 「」 instead of unescaped " in Chinese text). All chart variants (line|area|bar|scatter|pie|donut|radar|funnel|heatmap) use type:"chart" (never type:"radar").',
    'Local reactivity: bind inputs via bind:"var" to state; derive live values in computed (round/min/max/clamp/sum/avg/fmt/pct + arithmetic/ternary) and interpolate ${var} in text/prompts with zero model calls.',
    'mode: "draft" (default, appends to composer); "queue" (recommended whenever users may select multiple items, add inline comments, or use Other in the reply dock); "send" (only for unambiguous reversible single choices). Prompts must be self-contained next user messages.',
  ];
  let text = [
    '# GenUI Gallery',
    '',
    'You have a live visual UI renderer supporting ```mermaid diagrams (zoomable SVG) and ```gui JSON cards (91 blocks across 10 groups). Users do NOT need to mention "gui", "chart", "card", or "mermaid".',
    '',
    `## Decision rule (${visualBias})`,
    VISUAL_BIAS_LEADS[visualBias],
    '',
    ...TRIGGER_MAP,
    '',
    'Skip visuals for short factual Q&A, single-paragraph explanations, trivial edits, or raw source code the user asked you to write (use normal code fences).',
    '',
    '## Quick example',
    '```gui',
    QUICK_EXAMPLE_JSON,
    '```',
    '',
    '## Rules',
    ...rules.map((rule, index) => `${index + 1}. ${rule}`),
  ].join('\n');
  if (mode === 'mini') return text;
  if (mode === 'standard') {
    text += `\n\n## Block catalog (${blockSchemas.length} blocks, required fields without ?)\n${groupDirectory()}\n`;
    return text;
  }
  text += `\n\n## All block fields (${blockSchemas.length} blocks)\n${fieldTable()}\n`;
  text += '\n## Gallery examples\n';
  text += galleryCards.map((card) => `- ${card.id}: ${JSON.stringify(card)}`).join('\n');
  text += `\n\n## Stable card ids\n${galleryCards.map((card) => card.id).join(', ')}\n`;
  return text;
}

return { DSL_VERSION, DEFAULT_MAX_BLOCKS, DEFAULT_MAX_CARD_BYTES, MAX_NESTING_DEPTH, CORE_PROMPT_BLOCKS, galleryCards, validateSchemaValue, validateCard, normalizeCard, parseCard, validateCardInput, parseCardStream, getBlockExample, getBlockCatalog, getSpec, promptText, BLOCK_GROUPS, canonicalizeBlockType, evaluateFormula, interpolateTemplate, safeEvaluateFormula };
})();

const replyQueueStore = new Map();
const replyQueueListeners = new Map();
const EMPTY_QUEUE = Object.freeze([]);
const MAX_QUEUED_PER_SESSION = 50;
let queueItemSeq = 0;

function notifyReplyQueue(sessionKey) {
  const listeners = replyQueueListeners.get(sessionKey);
  if (listeners) listeners.forEach((listener) => listener());
}

function normalizeQueueSession(sessionId) {
  return String(sessionId || 'unknown-session');
}

function readSessionQueue(sessionId) {
  const key = normalizeQueueSession(sessionId);
  return replyQueueStore.get(key) || EMPTY_QUEUE;
}

function enqueueReply(sessionId, entry) {
  const key = normalizeQueueSession(sessionId);
  const text = String(entry?.text || '').trim();
  if (!text) return null;
  const current = replyQueueStore.get(key) || [];
  const item = {
    id: entry.id || `q-${++queueItemSeq}`,
    kind: entry.kind || 'choice',
    source: String(entry.source || '').trim(),
    label: String(entry.label || '').trim(),
    text,
  };
  const existingIndex = entry.id ? current.findIndex((existing) => existing.id === entry.id) : -1;
  let next;
  if (existingIndex >= 0) {
    next = [...current];
    next[existingIndex] = item;
  } else {
    next = [...current, item].slice(-MAX_QUEUED_PER_SESSION);
  }
  replyQueueStore.set(key, next);
  notifyReplyQueue(key);
  return item;
}

function removeQueuedReply(sessionId, itemId) {
  const key = normalizeQueueSession(sessionId);
  const current = replyQueueStore.get(key);
  if (!current?.length) return;
  const next = current.filter((item) => item.id !== itemId);
  if (next.length) replyQueueStore.set(key, next);
  else replyQueueStore.delete(key);
  notifyReplyQueue(key);
}

function clearSessionQueue(sessionId) {
  const key = normalizeQueueSession(sessionId);
  replyQueueStore.delete(key);
  notifyReplyQueue(key);
}

function clearAllSessionQueues() {
  const keys = [...replyQueueListeners.keys()];
  replyQueueStore.clear();
  for (const key of keys) notifyReplyQueue(key);
}

function formatQueuedReplies(items) {
  if (!items?.length) return '';
  if (items.length === 1 && items[0].kind === 'choice' && !items[0].source) return items[0].text;
  const lines = ['基于卡片反馈整理如下：'];
  for (const item of items) {
    const prefix = item.kind === 'comment'
      ? `[批注${item.label ? ` · ${item.label}` : ''}] `
      : item.kind === 'other'
        ? '[补充说明] '
        : item.kind === 'checklist'
          ? `[清单${item.label ? ` · ${item.label}` : ''}] `
          : item.label
            ? `[${item.label}] `
            : '';
    lines.push(`- ${prefix}${item.text}`);
  }
  return lines.join('\n');
}

function useSessionQueue(sessionId) {
  const key = normalizeQueueSession(sessionId);
  const subscribe = React.useCallback((listener) => {
    let set = replyQueueListeners.get(key);
    if (!set) {
      set = new Set();
      replyQueueListeners.set(key, set);
    }
    set.add(listener);
    return () => {
      set.delete(listener);
      if (!set.size) replyQueueListeners.delete(key);
    };
  }, [key]);
  const getSnapshot = React.useCallback(() => readSessionQueue(key), [key]);
  return React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

function CommentInlineTrigger({ sessionId, targetLabel, source }) {
  const h = React.createElement;
  const [open, setOpen] = React.useState(false);
  const [text, setText] = React.useState('');
  const [saved, setSaved] = React.useState(false);

  const submit = (event) => {
    event?.preventDefault?.();
    const trimmed = text.trim();
    if (!trimmed) return;
    enqueueReply(sessionId, {
      kind: 'comment',
      source: source || 'card',
      label: targetLabel || '',
      text: trimmed,
    });
    setText('');
    setOpen(false);
    setSaved(true);
  };

  return h('span', { className: 'dsh-genui-comment-wrap' },
    h('button', {
      type: 'button',
      className: 'dsh-genui-inline-chip',
      onClick: () => {
        setOpen((v) => !v);
        setSaved(false);
      },
      'aria-expanded': open,
    }, saved ? '已批注' : '批注'),
    open
      ? h('span', { className: 'dsh-genui-comment-editor' },
        h('input', {
          type: 'text',
          value: text,
          placeholder: `对「${targetLabel || '该项'}」写一条批注…`,
          onChange: (event) => setText(event.target.value),
          onKeyDown: (event) => {
            if (event.key === 'Enter') submit(event);
            if (event.key === 'Escape') setOpen(false);
          },
        }),
        h('button', { type: 'button', className: 'dsh-genui-inline-chip is-primary', onClick: submit, disabled: !text.trim() }, '加入回复'),
        h('button', { type: 'button', className: 'dsh-genui-inline-chip', onClick: () => setOpen(false) }, '取消'))
      : null);
}

function OtherInlineBox({ label = '其他', placeholder = '输入未列出的选项或补充要求…', mode = 'queue', promptPrefix = '', ctx }) {
  const h = React.createElement;
  const [open, setOpen] = React.useState(false);
  const [text, setText] = React.useState('');
  const [done, setDone] = React.useState('');

  const submit = (event) => {
    event?.preventDefault?.();
    const trimmed = text.trim();
    if (!trimmed) return;
    const fullText = promptPrefix ? `${promptPrefix}${trimmed}` : trimmed;
    if (mode === 'queue') {
      enqueueReply(ctx?.sessionId, { kind: 'other', label, text: trimmed });
      setDone('已加入待发送回复');
    } else {
      ctx?.runAction?.(fullText, mode);
      setDone(mode === 'send' ? '已提交' : '已回填到输入框');
    }
    setText('');
    setOpen(false);
  };

  return h('div', { className: 'dsh-genui-other-box' },
    !open
      ? h('button', {
        type: 'button',
        className: 'dsh-genui-inline-chip',
        onClick: () => {
          setOpen(true);
          setDone('');
        },
      }, `+ ${label}`)
      : h('div', { className: 'dsh-genui-other-row' },
        h('input', {
          type: 'text',
          value: text,
          placeholder,
          onChange: (event) => setText(event.target.value),
          onKeyDown: (event) => {
            if (event.key === 'Enter') submit(event);
            if (event.key === 'Escape') setOpen(false);
          },
        }),
        h('button', { type: 'button', className: 'dsh-genui-inline-chip is-primary', onClick: submit, disabled: !text.trim() }, mode === 'queue' ? '加入队列' : '确定'),
        h('button', { type: 'button', className: 'dsh-genui-inline-chip', onClick: () => setOpen(false) }, '取消')),
    done ? h('span', { className: 'dsh-genui-other-note', role: 'status' }, done) : null);
}

function ReplyQueueDock(props) {
  const h = React.createElement;
  const sessionId = props?.sessionId || 'unknown-session';
  const items = useSessionQueue(sessionId);
  const [expanded, setExpanded] = React.useState(false);
  const useInput = props?.useInput || ((selector) => selector(null));
  const inputState = useInput((state) => state);
  const phase = inputState?.phase || 'plain';
  if (!items.length) return null;

  const canAct = phase === 'plain' && typeof props?.inputActions?.insertText === 'function';
  const flush = (mode) => {
    if (!canAct) return;
    const text = formatQueuedReplies(items);
    const actions = props.inputActions;
    const isEmpty = !inputState?.draft?.trim() && !(inputState?.attachmentIds?.length);
    const span = actions.captureInsertion?.();
    const ok = actions.insertText(text, span);
    if (ok === false) return;
    clearSessionQueue(sessionId);
    setExpanded(false);
    if (mode === 'send' && isEmpty) actions.submit?.();
  };

  return h('div', { className: 'dsh-genui-queue-dock', role: 'region', 'aria-label': 'GenUI 待发送卡片反馈' },
    h('div', { className: 'dsh-genui-queue-bar' },
      h('button', {
        type: 'button',
        className: 'dsh-genui-queue-summary',
        onClick: () => setExpanded((v) => !v),
        'aria-expanded': expanded,
      }, `GenUI 已收集 ${items.length} 条回复/批注 ${expanded ? '▾' : '▸'}`),
      h('div', { className: 'dsh-genui-queue-actions' },
        h('button', { type: 'button', className: 'dsh-genui-inline-chip is-primary', disabled: !canAct, onClick: () => flush('draft') }, '汇总回填'),
        h('button', { type: 'button', className: 'dsh-genui-inline-chip', disabled: !canAct, onClick: () => flush('send') }, '立即发送'),
        h('button', { type: 'button', className: 'dsh-genui-inline-chip', onClick: () => clearSessionQueue(sessionId) }, '清空'))),
    expanded
      ? h('ul', { className: 'dsh-genui-queue-list' }, items.map((item) => h('li', { key: item.id },
        h('span', null,
          item.label && !item.text.startsWith(item.label) ? h('strong', null, `${item.label}：`) : null,
          item.text),
        h('button', {
          type: 'button',
          className: 'dsh-genui-queue-remove',
          'aria-label': '移除该条',
          onClick: () => removeQueuedReply(sessionId, item.id),
        }, '✕'))))
      : null);
}

const QUICK_PROMPTS = [
  { label: '架构 / 流程图', text: '请用清晰的架构图和流程图展示：' },
  { label: '交互对比决策卡', text: '请用交互式对比卡片和可点选方案展示：' },
  { label: '滑块估算计算器', text: '请用带滑块和实时本地重算指标的交互估算卡片展示：' },
  { label: '发布检查清单', text: '请用可勾选检查清单与进度时间线卡片展示：' },
];

function ComposerGenuiControls(props) {
  const h = React.createElement;
  const [menuOpen, setMenuOpen] = React.useState(false);

  const insertPrompt = (text) => {
    const actions = props?.inputActions;
    if (typeof actions?.insertText === 'function') {
      const span = actions.captureInsertion?.();
      actions.insertText(text, span);
    }
    setMenuOpen(false);
  };

  return h('div', { className: 'dsh-genui-composer-tools' },
    h('button', {
      type: 'button',
      className: 'dsh-genui-composer-btn',
      title: '打开 GenUI 组件画廊与实时 Playground',
      onClick: () => {
        setMenuOpen(false);
        if (typeof openGenuiGallery === 'function') openGenuiGallery({ tab: 'gallery' });
      },
    }, 'GenUI'),
    h('button', {
      type: 'button',
      className: 'dsh-genui-composer-btn dsh-genui-composer-caret',
      'aria-label': 'GenUI 快捷菜单',
      'aria-expanded': menuOpen,
      onClick: () => setMenuOpen((v) => !v),
    }, '▾'),
    menuOpen
      ? h('div', { className: 'dsh-genui-composer-menu', role: 'menu' },
        h('button', {
          type: 'button',
          role: 'menuitem',
          onClick: () => {
            setMenuOpen(false);
            if (typeof openGenuiGallery === 'function') openGenuiGallery({ tab: 'gallery' });
          },
        }, '打开示例画廊 (Gallery)'),
        h('button', {
          type: 'button',
          role: 'menuitem',
          onClick: () => {
            setMenuOpen(false);
            if (typeof openGenuiGallery === 'function') openGenuiGallery({ tab: 'catalog' });
          },
        }, '浏览 88+ 组件目录'),
        h('button', {
          type: 'button',
          role: 'menuitem',
          onClick: () => {
            setMenuOpen(false);
            if (typeof openGenuiGallery === 'function') openGenuiGallery({ tab: 'playground' });
          },
        }, '打开实时 Playground'),
        h('div', { className: 'dsh-genui-composer-divider' }),
        QUICK_PROMPTS.map((item) => h('button', {
          key: item.label,
          type: 'button',
          role: 'menuitem',
          onClick: () => insertPrompt(item.text),
        }, `快捷提示：${item.label}`)))
      : null,
    typeof GenuiGalleryPortal === 'function' ? h(GenuiGalleryPortal, props) : null);
}


function TextRenderer({ block, ctx }) {
  const h = React.createElement;
  const text = ctx?.interpolate ? ctx.interpolate(block.text) : block.text;
  return h('p', { className: `dsh-genui-text dsh-genui-tone-${block.tone || 'neutral'}${block.strong ? ' dsh-genui-strong' : ''}` }, text);
}

function CalloutRenderer({ block, ctx }) {
  const h = React.createElement;
  const title = block.title ? (ctx?.interpolate ? ctx.interpolate(block.title) : block.title) : null;
  const text = ctx?.interpolate ? ctx.interpolate(block.text) : block.text;
  return h('aside', { className: `dsh-genui-callout dsh-genui-tone-${block.tone || 'neutral'}`, 'data-tone': block.tone || 'neutral' },
    title ? h('div', { className: 'dsh-genui-callout-title' }, title) : null,
    h('div', null, text));
}

function StatsRenderer({ block, ctx }) {
  const h = React.createElement;
  return h('dl', { className: 'dsh-genui-stats' }, block.items.map((item, index) => {
    let val = item.value;
    if (item.expr && ctx?.evalExpr) {
      const computed = ctx.evalExpr(item.expr);
      if (computed !== undefined && computed !== '') val = computed;
    } else if (typeof val === 'string' && ctx?.interpolate) {
      val = ctx.interpolate(val);
    }
    return h('div', { className: 'dsh-genui-stat', key: index },
      h('dt', null, ctx?.interpolate ? ctx.interpolate(item.label) : item.label),
      h('dd', null, val),
      item.delta !== undefined ? h('span', { className: 'dsh-genui-stat-delta' }, ctx?.interpolate ? ctx.interpolate(String(item.delta)) : item.delta) : null,
      item.hint ? h('span', { className: 'dsh-genui-stat-hint' }, ctx?.interpolate ? ctx.interpolate(item.hint) : item.hint) : null);
  }));
}

function KvRenderer({ block, ctx }) {
  const h = React.createElement;
  const columns = block.columns || 2;
  return h('dl', { className: `dsh-genui-kv dsh-genui-kv-columns-${columns}` }, block.items.map((item, index) =>
    h('div', { className: 'dsh-genui-kv-item', key: index },
      h('dt', null, item.k),
      h('dd', null, typeof item.v === 'string' && ctx?.interpolate ? ctx.interpolate(item.v) : String(item.v)))));
}

function ListRenderer({ block, ctx }) {
  const h = React.createElement;
  const Tag = block.ordered ? 'ol' : 'ul';
  return h(Tag, { className: 'dsh-genui-list' }, block.items.map((item, index) => {
    const rawText = typeof item === 'string' ? item : item.text;
    const text = ctx?.interpolate ? ctx.interpolate(rawText) : rawText;
    const hint = typeof item === 'string' ? null : (item.hint && ctx?.interpolate ? ctx.interpolate(item.hint) : item.hint);
    return h('li', { key: index },
      h('span', null, text),
      hint ? h('span', { className: 'dsh-genui-list-hint' }, hint) : null,
      block.commentable && typeof CommentInlineTrigger === 'function'
        ? h(CommentInlineTrigger, { sessionId: ctx?.sessionId, targetLabel: rawText, source: 'list' })
        : null);
  }));
}

function ProgressRenderer({ block, ctx }) {
  const h = React.createElement;
  return h('div', { className: 'dsh-genui-progress-list' }, block.items.map((item, index) => {
    const max = item.max ?? 100;
    const value = Math.min(item.value, max);
    const label = ctx?.interpolate ? ctx.interpolate(item.label) : item.label;
    return h('div', { className: 'dsh-genui-progress-item', key: index },
      h('div', { className: 'dsh-genui-progress-label' },
        h('span', null, label),
        block.showValue !== false ? h('span', { className: 'dsh-genui-progress-value' }, `${item.value} / ${max}`) : null),
      h('progress', {
        className: `dsh-genui-progress dsh-genui-tone-${item.tone || 'neutral'}`,
        max,
        value,
        'aria-label': `${label}: ${item.value} / ${max}`,
      }));
  }));
}

function TimelineRenderer({ block, ctx }) {
  const h = React.createElement;
  return h('ol', { className: 'dsh-genui-timeline' }, block.items.map((item, index) => {
    const label = ctx?.interpolate ? ctx.interpolate(item.label) : item.label;
    const text = item.text && ctx?.interpolate ? ctx.interpolate(item.text) : item.text;
    return h('li', { className: `dsh-genui-timeline-item dsh-genui-tone-${item.tone || 'neutral'}`, key: index, 'data-tone': item.tone || 'neutral' },
      h('span', { className: 'dsh-genui-timeline-dot', 'aria-hidden': true }),
      h('div', null,
        h('div', { className: 'dsh-genui-timeline-heading' },
          h('strong', null, label),
          item.at ? h('time', null, item.at) : null,
          block.commentable && typeof CommentInlineTrigger === 'function'
            ? h(CommentInlineTrigger, { sessionId: ctx?.sessionId, targetLabel: item.label, source: 'timeline' })
            : null),
        text ? h('div', { className: 'dsh-genui-timeline-text' }, text) : null));
  }));
}

function DividerRenderer({ block, ctx }) {
  const h = React.createElement;
  const label = block.label && ctx?.interpolate ? ctx.interpolate(block.label) : (block.label || '');
  return h('div', { className: 'dsh-genui-divider', role: 'separator' },
    h('span', null, label),
    h('span', { className: 'dsh-genui-divider-line', 'aria-hidden': true }));
}

function CodeRenderer({ block }) {
  const h = React.createElement;
  return h('figure', { className: 'dsh-genui-code' },
    block.caption ? h('figcaption', null, block.caption) : null,
    h('pre', null, h('code', { 'data-language': block.language || 'text' }, block.text)));
}


function tickScale(min, max, step, expand) {
  const first = (expand ? Math.floor(min / step) : Math.ceil(min / step)) * step;
  const last = (expand ? Math.ceil(max / step) : Math.floor(max / step)) * step;
  const intervals = last < first ? -1 : Math.round((last - first) / step);
  return { min: first, max: last, count: intervals + 1 };
}

function materializeTicks(scale, step) {
  return Array.from({ length: scale.count }, (_, index) => Number((scale.min + index * step).toPrecision(12)));
}

function niceScale(min, max, targetTicks = 5) {
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) return { min, max, ticks: min === max ? [min] : [] };
  const range = max - min;
  const rough = range / Math.max(1, targetTicks - 1);
  if (!Number.isFinite(rough) || rough <= 0) return { min, max, ticks: [min, max] };
  const power = 10 ** Math.floor(Math.log10(rough));
  const steps = [1, 2, 2.5, 5, 10].map((factor) => factor * power);
  let best = null;
  for (const expand of [false, true]) {
    for (const step of steps) {
      const scale = tickScale(min, max, step, expand);
      if (scale.count < 4 || scale.count > 6) continue;
      const expansion = expand ? (min - scale.min) + (scale.max - max) : 0;
      const score = Math.abs(scale.count - targetTicks) + expansion / range;
      if (!best || score < best.score) best = { ...scale, step, score };
    }
    if (best) return { min: expand ? best.min : min, max: expand ? best.max : max, ticks: materializeTicks(best, best.step) };
  }
  return { min, max, ticks: [min, max] };
}

function niceTicks(min, max, targetTicks = 5) {
  return niceScale(min, max, targetTicks).ticks;
}

function formatTick(value) {
  if (Math.abs(value) >= 1e6) return `${Number((value / 1e6).toPrecision(3))}m`;
  if (Math.abs(value) >= 1e3) return `${Number((value / 1e3).toPrecision(3))}k`;
  return Number(value.toPrecision(6)).toString();
}

function smoothPath(points) {
  if (!points.length) return '';
  if (points.length === 1) return `M ${points[0][0]} ${points[0][1]}`;
  let path = `M ${points[0][0]} ${points[0][1]}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[Math.max(0, index - 1)];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[Math.min(points.length - 1, index + 2)];
    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
    path += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2[0]} ${p2[1]}`;
  }
  return path;
}

function linearPath(points) {
  return points.map((point, index) => `${index ? 'L' : 'M'} ${point[0]} ${point[1]}`).join(' ');
}

function getChartYDomain(block) {
  const allPoints = block.series.flatMap((series) => series.points);
  let values = allPoints.map((point) => point.y);
  if (block.variant === 'bar') {
    values = [0, ...values];
    if (block.stacked) {
      const totals = new Map();
      for (const point of allPoints) {
        const key = String(point.x);
        const total = totals.get(key) || { positive: 0, negative: 0 };
        if (point.y >= 0) total.positive += point.y;
        else total.negative += point.y;
        totals.set(key, total);
      }
      values = [0, ...[...totals.values()].flatMap((total) => [total.positive, total.negative])];
    }
  }
  let dataMin = Math.min(...values);
  let dataMax = Math.max(...values);
  if (dataMin === dataMax) {
    const padding = dataMin === 0 ? 1 : Math.abs(dataMin) * 0.08 || 1;
    dataMin -= padding;
    dataMax += padding;
  } else {
    const padding = (dataMax - dataMin) * 0.08;
    dataMin -= padding;
    dataMax += padding;
  }
  return { dataMin, dataMax };
}

function useChartWidth() {
  const ref = React.useRef(null);
  const [width, setWidth] = React.useState(720);
  React.useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const update = (entries) => {
      const entry = Array.isArray(entries) ? entries[0] : entries;
      const next = Math.round(entry?.contentRect?.width ?? element.getBoundingClientRect().width);
      if (next > 0) setWidth(Math.max(240, next));
    };
    update();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

function renderPolarChart(block, width, height, h) {
  const first = block.series[0] || { name: '', points: [] };
  const slices = first.points.map((pt, idx) => ({
    label: String(pt.x),
    value: Math.max(0, Number(pt.y) || 0),
    idx,
  }));
  const total = slices.reduce((sum, s) => sum + s.value, 0) || 1;
  const cx = Math.min(width * 0.36, 170);
  const cy = height / 2;
  const radius = Math.min(cx - 18, cy - 16, 86);
  const inner = block.variant === 'donut' ? radius * 0.54 : 0;
  let angle = -Math.PI / 2;
  const paths = slices.map((slice) => {
    const sweep = (slice.value / total) * Math.PI * 2;
    const end = angle + Math.min(sweep, Math.PI * 1.999);
    const largeArc = end - angle > Math.PI ? 1 : 0;
    const x1 = cx + radius * Math.cos(angle);
    const y1 = cy + radius * Math.sin(angle);
    const x2 = cx + radius * Math.cos(end);
    const y2 = cy + radius * Math.sin(end);
    let d;
    if (inner > 0) {
      const ix1 = cx + inner * Math.cos(end);
      const iy1 = cy + inner * Math.sin(end);
      const ix2 = cx + inner * Math.cos(angle);
      const iy2 = cy + inner * Math.sin(angle);
      d = `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${inner} ${inner} 0 ${largeArc} 0 ${ix2} ${iy2} Z`;
    } else {
      d = `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;
    }
    angle = end;
    return h('path', { key: slice.idx, className: `dsh-genui-chart-bar dsh-genui-series-${slice.idx % 8}`, d });
  });
  const legendX = cx + radius + 28;
  const legendNodes = slices.slice(0, 8).map((slice, idx) => {
    const pct = `${((slice.value / total) * 100).toFixed(1)}%`;
    const ly = 26 + idx * 22;
    return h('g', { key: `lg-${idx}`, className: `dsh-genui-series-${idx % 8}` },
      h('rect', { x: legendX, y: ly - 9, width: 10, height: 10, rx: 2, className: 'dsh-genui-chart-bar' }),
      h('text', { x: legendX + 16, y: ly, className: 'dsh-genui-chart-tick' }, `${slice.label} (${pct})`));
  });
  return [
    ...paths,
    inner > 0 ? h('text', { key: 'center', x: cx, y: cy + 5, textAnchor: 'middle', className: 'dsh-genui-chart-tick' }, formatTick(total)) : null,
    ...legendNodes,
  ];
}

function renderRadarChart(block, width, height, h) {
  const axes = [...new Set(block.series.flatMap((s) => s.points.map((p) => String(p.x))))];
  const count = Math.max(3, axes.length);
  const maxVal = Math.max(1e-9, ...block.series.flatMap((s) => s.points.map((p) => Math.abs(p.y))));
  const cx = width / 2;
  const cy = height / 2 + 4;
  const radius = Math.min(width, height) * 0.30;
  const angleOf = (idx) => -Math.PI / 2 + (idx / count) * Math.PI * 2;
  const coord = (idx, ratio) => {
    const a = angleOf(idx);
    return [cx + radius * ratio * Math.cos(a), cy + radius * ratio * Math.sin(a)];
  };
  const nodes = [];
  for (const ring of [0.25, 0.5, 0.75, 1]) {
    const pts = Array.from({ length: count }, (_, i) => coord(i, ring).join(',')).join(' ');
    nodes.push(h('polygon', { key: `ring-${ring}`, points: pts, fill: 'none', className: 'dsh-genui-chart-axis' }));
  }
  axes.forEach((label, idx) => {
    const a = angleOf(idx);
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const [x, y] = coord(idx, 1);
    const [lx, ly] = coord(idx, 1.18);
    const anchor = cos > 0.25 ? 'start' : cos < -0.25 ? 'end' : 'middle';
    const dy = sin < -0.5 ? -2 : sin > 0.5 ? 10 : 4;
    nodes.push(h('line', { key: `ax-${idx}`, x1: cx, y1: cy, x2: x, y2: y, className: 'dsh-genui-chart-axis' }));
    nodes.push(h('text', { key: `lb-${idx}`, x: lx, y: ly + dy, textAnchor: anchor, className: 'dsh-genui-chart-tick' }, label));
  });
  block.series.forEach((series, sIdx) => {
    const pts = axes.map((ax, idx) => {
      const pt = series.points.find((p) => String(p.x) === ax);
      return coord(idx, Math.max(0, (pt?.y ?? 0) / maxVal)).join(',');
    }).join(' ');
    nodes.push(h('polygon', { key: `radar-a-${sIdx}`, points: pts, className: `dsh-genui-chart-area dsh-genui-series-${sIdx % 8}` }));
    nodes.push(h('polygon', { key: `radar-l-${sIdx}`, points: pts, fill: 'none', className: `dsh-genui-chart-line dsh-genui-series-${sIdx % 8}` }));
  });
  return nodes;
}

function renderFunnelChart(block, width, height, h) {
  const pts = block.series[0]?.points || [];
  const maxVal = Math.max(1e-9, ...pts.map((p) => Math.max(0, p.y)));
  const rowH = Math.max(22, (height - 20) / Math.max(1, pts.length));
  return pts.map((pt, idx) => {
    const ratio = Math.max(0.16, Math.max(0, pt.y) / maxVal);
    const barW = (width - 140) * ratio;
    const x = (width - barW) / 2;
    const y = 10 + idx * rowH;
    return h('g', { key: idx, className: `dsh-genui-series-${idx % 8}` },
      h('rect', { x, y: y + 2, width: barW, height: Math.max(14, rowH - 6), rx: 4, className: 'dsh-genui-chart-bar' }),
      h('text', { x: width / 2, y: y + rowH * 0.62, textAnchor: 'middle', className: 'dsh-genui-treemap-label' }, `${pt.x}: ${formatTick(pt.y)}`));
  });
}

function renderHeatmapChart(block, width, height, h) {
  const cols = [...new Set(block.series.flatMap((s) => s.points.map((p) => String(p.x))))];
  const rows = block.series;
  const maxVal = Math.max(1e-9, ...rows.flatMap((s) => s.points.map((p) => p.y)));
  const minVal = Math.min(0, ...rows.flatMap((s) => s.points.map((p) => p.y)));
  const left = 74;
  const top = 16;
  const bottom = 28;
  const cellW = Math.max(18, (width - left - 16) / Math.max(1, cols.length));
  const cellH = Math.max(18, (height - top - bottom) / Math.max(1, rows.length));
  const nodes = [];
  cols.forEach((col, cIdx) => {
    nodes.push(h('text', { key: `hc-${cIdx}`, x: left + cIdx * cellW + cellW / 2, y: height - 8, textAnchor: 'middle', className: 'dsh-genui-chart-tick' }, col));
  });
  rows.forEach((series, rIdx) => {
    nodes.push(h('text', { key: `hr-${rIdx}`, x: left - 8, y: top + rIdx * cellH + cellH / 2 + 4, textAnchor: 'end', className: 'dsh-genui-chart-tick' }, series.name));
    cols.forEach((col, cIdx) => {
      const pt = series.points.find((p) => String(p.x) === col);
      const val = pt?.y ?? 0;
      const intensity = maxVal === minVal ? 0.5 : Math.max(0.12, (val - minVal) / (maxVal - minVal));
      nodes.push(h('rect', {
        key: `cell-${rIdx}-${cIdx}`,
        x: left + cIdx * cellW + 2,
        y: top + rIdx * cellH + 2,
        width: Math.max(4, cellW - 4),
        height: Math.max(4, cellH - 4),
        rx: 4,
        className: 'dsh-genui-chart-bar dsh-genui-series-0',
        fillOpacity: intensity.toFixed(2),
      }));
      if (cellW >= 36 && cellH >= 20) {
        nodes.push(h('text', { key: `cv-${rIdx}-${cIdx}`, x: left + cIdx * cellW + cellW / 2, y: top + rIdx * cellH + cellH / 2 + 4, textAnchor: 'middle', className: 'dsh-genui-chart-tick' }, formatTick(val)));
      }
    });
  });
  return nodes;
}

function ChartRenderer({ block }) {
  const h = React.createElement;
  const clipId = `dsh-genui-clip-${React.useId().replace(/[^A-Za-z0-9_-]/g, '')}`;
  const [figureRef, width] = useChartWidth();
  const height = Math.max(180, Math.min(220, Math.round(width * 0.3)));
  const allPoints = block.series.flatMap((series) => series.points);
  const summary = `${block.variant} chart with ${block.series.length} series and ${allPoints.length} points.`;
  const rows = block.series.flatMap((series) => series.points.map((point) => ({ series: series.name, x: point.x, y: point.y })));

  if (block.variant === 'pie' || block.variant === 'donut' || block.variant === 'radar' || block.variant === 'funnel' || block.variant === 'heatmap') {
    const special = block.variant === 'pie' || block.variant === 'donut'
      ? renderPolarChart(block, width, height, h)
      : block.variant === 'radar'
        ? renderRadarChart(block, width, height, h)
        : block.variant === 'funnel'
          ? renderFunnelChart(block, width, height, h)
          : renderHeatmapChart(block, width, height, h);
    return h('figure', { className: 'dsh-genui-chart', ref: figureRef },
      h('svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': summary, className: 'dsh-genui-chart-svg' }, special),
      h('figcaption', null,
        h('span', { className: 'dsh-genui-sr-only' }, summary),
        block.legend !== false && (block.variant === 'radar' || block.variant === 'heatmap')
          ? h('ul', { className: 'dsh-genui-chart-legend', 'aria-label': '图表系列' }, block.series.map((series, index) =>
            h('li', { key: index, className: `dsh-genui-series-${index % 8}` }, h('span', { className: 'dsh-genui-legend-swatch', 'aria-hidden': true }), series.name)))
          : null,
        h('details', { className: 'dsh-genui-chart-data' },
          h('summary', null, '查看图表数据'),
          h('div', { className: 'dsh-genui-table-wrap' },
            h('table', null,
              h('thead', null, h('tr', null, h('th', { scope: 'col' }, '系列'), h('th', { scope: 'col' }, 'X'), h('th', { scope: 'col' }, 'Y'))),
              h('tbody', null, rows.map((row, index) => h('tr', { key: index }, h('td', null, row.series), h('td', null, String(row.x)), h('td', null, String(row.y))))))))));
  }

  const margin = { top: 14, right: 16, bottom: 38, left: 54 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const allX = [...new Set(allPoints.map((point) => point.x))];
  const numericX = allX.length > 0 && allX.every((value) => typeof value === 'number');
  const xLabels = allX.map((value) => String(value));
  let xMin = 0;
  let xMax = 1;
  if (numericX && allX.length) {
    xMin = Math.min(...allX);
    xMax = Math.max(...allX);
    if (xMin === xMax) {
      xMin -= 0.5;
      xMax += 0.5;
    }
  }
  const { dataMin, dataMax } = getChartYDomain(block);
  const yMin = block.yMin ?? dataMin;
  const yMax = block.yMax ?? dataMax;
  const safeYMin = Number.isFinite(yMin) ? yMin : dataMin;
  const safeYMax = Number.isFinite(yMax) && yMax > safeYMin ? yMax : dataMax;
  const yDomain = niceScale(safeYMin, safeYMax, 5);
  const xDomain = numericX ? niceScale(xMin, xMax, 6) : null;
  const xScale = (value) => {
    if (!numericX) {
      const index = Math.max(0, xLabels.indexOf(String(value)));
      return margin.left + (allX.length <= 1 ? plotWidth / 2 : (index + 0.5) * (plotWidth / allX.length));
    }
    return margin.left + ((value - xDomain.min) / (xDomain.max - xDomain.min)) * plotWidth;
  };
  const yScale = (value) => margin.top + ((yDomain.max - value) / (yDomain.max - yDomain.min)) * plotHeight;
  const yTicks = yDomain.ticks;
  const maxXTicks = Math.max(2, Math.min(8, Math.floor(plotWidth / 64)));
  const tickLabels = numericX
    ? xDomain.ticks.map((value) => ({ value, label: formatTick(value) }))
    : xLabels.map((label, index) => ({ value: index, label }));
  const xTicks = tickLabels.length <= maxXTicks
    ? tickLabels
    : Array.from({ length: maxXTicks }, (_, index) => tickLabels[Math.round(index * (tickLabels.length - 1) / (maxXTicks - 1))]);
  const zeroY = yScale(0);
  const baseline = Math.max(margin.top, Math.min(margin.top + plotHeight, zeroY));
  const seriesPaths = block.series.map((series) => series.points.map((point) => [xScale(point.x), yScale(point.y)]));
  const groups = [...new Set(allX.map((value) => String(value)))];
  const bandWidth = numericX
    ? Math.max(10, Math.min(90, plotWidth / Math.max(1, groups.length) * 0.68))
    : plotWidth / Math.max(1, groups.length) * 0.72;
  const stacked = new Map();
  const children = [];
  const marks = [];

  children.push(h('defs', { key: 'defs' }, h('clipPath', { id: clipId }, h('rect', { x: margin.left, y: margin.top, width: plotWidth, height: plotHeight }))));
  yTicks.forEach((tick) => children.push(h('g', { key: `y-${tick}`, className: 'dsh-genui-chart-grid' },
    h('line', { x1: margin.left, x2: margin.left + plotWidth, y1: yScale(tick), y2: yScale(tick) }),
    h('text', { x: margin.left - 10, y: yScale(tick) + 4, textAnchor: 'end' }, formatTick(tick)))));
  children.push(h('line', { key: 'x-axis', className: 'dsh-genui-chart-axis', x1: margin.left, x2: margin.left + plotWidth, y1: margin.top + plotHeight, y2: margin.top + plotHeight }));
  children.push(h('line', { key: 'y-axis', className: 'dsh-genui-chart-axis', x1: margin.left, x2: margin.left, y1: margin.top, y2: margin.top + plotHeight }));
  xTicks.forEach((tick, index) => {
    const x = numericX ? xScale(tick.value) : margin.left + (tick.value + 0.5) * (plotWidth / allX.length);
    children.push(h('text', { key: `x-${index}`, className: 'dsh-genui-chart-tick', x, y: margin.top + plotHeight + 24, textAnchor: 'middle' }, tick.label));
  });

  if (block.variant === 'line' || block.variant === 'area') {
    seriesPaths.forEach((points, seriesIndex) => {
      const path = block.smooth === false ? linearPath(points) : smoothPath(points);
      if (block.variant === 'area') {
        const area = points.length ? `${path} L ${points[points.length - 1][0]} ${baseline} L ${points[0][0]} ${baseline} Z` : '';
        marks.push(h('path', { key: `area-${seriesIndex}`, className: `dsh-genui-chart-area dsh-genui-series-${seriesIndex}`, d: area }));
      }
      marks.push(h('path', { key: `line-${seriesIndex}`, className: `dsh-genui-chart-line dsh-genui-series-${seriesIndex}`, d: path, fill: 'none' }));
      if (points.length === 1) marks.push(h('circle', { key: `point-${seriesIndex}`, className: `dsh-genui-chart-point dsh-genui-series-${seriesIndex}`, cx: points[0][0], cy: points[0][1], r: 4 }));
    });
  } else if (block.variant === 'scatter') {
    seriesPaths.forEach((points, seriesIndex) => points.forEach((point, pointIndex) => {
      marks.push(h('circle', { key: `scatter-${seriesIndex}-${pointIndex}`, className: `dsh-genui-chart-point dsh-genui-series-${seriesIndex}`, cx: point[0], cy: point[1], r: 4.5 }));
    }));
  } else if (block.variant === 'bar') {
    groups.forEach((group) => {
      const groupIndex = groups.indexOf(group);
      const center = numericX
        ? xScale(block.series.find((series) => series.points.some((point) => String(point.x) === group))?.points.find((point) => String(point.x) === group)?.x ?? groupIndex)
        : margin.left + (groupIndex + 0.5) * (plotWidth / groups.length);
      if (block.stacked) {
        let positive = 0;
        let negative = 0;
        block.series.forEach((series, seriesIndex) => {
          const point = series.points.find((item) => String(item.x) === group);
          if (!point) return;
          const from = point.y >= 0 ? positive : negative;
          const to = from + point.y;
          if (point.y >= 0) positive = to;
          else negative = to;
          const top = Math.min(yScale(from), yScale(to));
          const barHeight = Math.abs(yScale(from) - yScale(to));
          marks.push(h('rect', { key: `bar-${group}-${seriesIndex}`, className: `dsh-genui-chart-bar dsh-genui-series-${seriesIndex}`, x: center - bandWidth / 2, y: top, width: bandWidth, height: barHeight, rx: 2 }));
        });
      } else {
        const slot = bandWidth / block.series.length;
        block.series.forEach((series, seriesIndex) => {
          const point = series.points.find((item) => String(item.x) === group);
          if (!point) return;
          const top = Math.min(yScale(0), yScale(point.y));
          const barHeight = Math.abs(yScale(0) - yScale(point.y));
          marks.push(h('rect', { key: `bar-${group}-${seriesIndex}`, className: `dsh-genui-chart-bar dsh-genui-series-${seriesIndex}`, x: center - bandWidth / 2 + seriesIndex * slot, y: top, width: Math.max(1, slot - 2), height: barHeight, rx: 2 }));
        });
      }
    });
  }

  return h('figure', { className: 'dsh-genui-chart', ref: figureRef },
    h('svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': summary, className: 'dsh-genui-chart-svg' },
      children,
      h('g', { clipPath: `url(#${clipId})` }, marks)),
    h('figcaption', null,
      h('span', { className: 'dsh-genui-sr-only' }, summary),
      block.legend !== false ? h('ul', { className: 'dsh-genui-chart-legend', 'aria-label': '图表系列' }, block.series.map((series, index) =>
        h('li', { key: index, className: `dsh-genui-series-${index}` }, h('span', { className: 'dsh-genui-legend-swatch', 'aria-hidden': true }), series.name))) : null,
      h('details', { className: 'dsh-genui-chart-data' },
        h('summary', null, '查看图表数据'),
        h('div', { className: 'dsh-genui-table-wrap' },
          h('table', null,
            h('thead', null, h('tr', null, h('th', { scope: 'col' }, '系列'), h('th', { scope: 'col' }, 'X'), h('th', { scope: 'col' }, 'Y'))),
            h('tbody', null, rows.map((row, index) => h('tr', { key: index }, h('td', null, row.series), h('td', null, String(row.x)), h('td', null, String(row.y))))))))));
}


function compareValues(left, right) {
  if (left === right) return 0;
  if (left === null || left === undefined) return 1;
  if (right === null || right === undefined) return -1;
  if (typeof left === 'number' && typeof right === 'number') return left - right;
  return String(left).localeCompare(String(right), 'zh-CN', { numeric: true, sensitivity: 'base' });
}

function formatCell(value, format) {
  if (value === null || value === undefined || value === '') return '—';
  if (format === 'percent' && typeof value === 'number') return new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 2 }).format(value);
  if ((format === 'number' || format === 'integer') && typeof value === 'number') {
    return new Intl.NumberFormat('zh-CN', { maximumFractionDigits: format === 'integer' ? 0 : 6 }).format(value);
  }
  if (format === 'date') {
    const date = new Date(typeof value === 'number' ? value : `${value}T00:00:00`);
    if (!Number.isNaN(date.getTime())) return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  }
  return String(value);
}

function TableRenderer({ block, ctx }) {
  const h = React.createElement;
  const [sort, setSort] = ctx.useCardState('table-sort', null);
  const maxRows = block.maxRows ?? 50;
  const rows = [...block.rows];
  if (sort) {
    rows.sort((left, right) => {
      const result = compareValues(left[sort.key], right[sort.key]);
      return sort.dir === 'asc' ? result : -result;
    });
  }
  const visibleRows = rows.slice(0, maxRows);
  const toggleSort = (key) => {
    setSort((current) => current?.key === key
      ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' }
      : { key, dir: 'asc' });
  };
  return h('figure', { className: 'dsh-genui-table-figure' },
    block.caption ? h('figcaption', null, block.caption) : null,
    h('div', { className: 'dsh-genui-table-wrap' },
      h('table', { className: 'dsh-genui-table' },
        h('thead', null, h('tr', null,
          block.columns.map((column) => {
            const numeric = column.format === 'number' || column.format === 'integer' || column.format === 'percent';
            const align = column.align || (numeric ? 'right' : 'left');
            const active = sort?.key === column.key;
            return h('th', {
              key: column.key,
              scope: 'col',
              className: `dsh-genui-table-align-${align}`,
              'aria-sort': block.sortable ? (active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none') : undefined,
            }, block.sortable
              ? h('button', { type: 'button', className: 'dsh-genui-sort', onClick: () => toggleSort(column.key), 'aria-label': `按${column.title}${active && sort.dir === 'asc' ? '降序' : '升序'}排序` },
                  column.title,
                  h('span', { className: 'dsh-genui-sort-indicator', 'aria-hidden': true }, active ? (sort.dir === 'asc' ? ' ↑' : ' ↓') : ''))
              : column.title);
          }),
          block.commentable ? h('th', { key: '__comment__', scope: 'col' }, '批注') : null)),
        h('tbody', null, visibleRows.map((row, rowIndex) => h('tr', { key: rowIndex },
          block.columns.map((column) => {
            const numeric = column.format === 'number' || column.format === 'integer' || column.format === 'percent';
            const align = column.align || (numeric ? 'right' : 'left');
            return h('td', { key: column.key, className: `dsh-genui-table-align-${align}${numeric ? ' dsh-genui-numeric' : ''}` }, formatCell(row[column.key], column.format));
          }),
          block.commentable && typeof CommentInlineTrigger === 'function'
            ? h('td', { key: '__comment__' }, h(CommentInlineTrigger, {
              sessionId: ctx?.sessionId,
              targetLabel: String(row[block.columns[0]?.key] ?? `第 ${rowIndex + 1} 行`),
              source: 'table',
            }))
            : null))))),
    block.rows.length > maxRows ? h('div', { className: 'dsh-genui-table-note' }, `显示 ${visibleRows.length} / ${block.rows.length} 行`) : null);
}


function initialFormValues(fields) {
  return Object.fromEntries(fields.map((field) => {
    if (field.value !== undefined) return [field.key, field.value];
    if (field.kind === 'checkbox') return [field.key, false];
    if (field.kind === 'slider') return [field.key, field.min ?? 0];
    return [field.key, ''];
  }));
}

function FormRenderer({ block, ctx }) {
  const h = React.createElement;
  const formId = React.useId().replace(/[^A-Za-z0-9_-]/g, '');
  const [values, setValues] = ctx.useCardState('form-values', initialFormValues(block.fields));
  const mode = block.mode || 'draft';
  const evalScope = { ...(ctx.cardVars || {}), ...values };
  const computedRows = (block.computed || []).map((item) => {
    const raw = typeof FORMULA !== 'undefined' ? FORMULA.safeEvaluateFormula(item.expr, evalScope, '—') : '—';
    return { ...item, value: raw };
  });
  const updateValue = (key, value) => {
    setValues((current) => ({ ...current, [key]: value }));
    if (typeof ctx.setCardVar === 'function') ctx.setCardVar(key, value);
  };
  const submit = (event) => {
    event.preventDefault();
    const lines = block.fields.map((field) => `- ${field.key}: ${String(values[field.key] ?? '')}`);
    computedRows.forEach((item) => lines.push(`- ${item.label}: ${item.prefix || ''}${item.value}${item.suffix || ''}`));
    const prompt = ctx.interpolate ? ctx.interpolate(block.submitPrompt) : block.submitPrompt;
    ctx.runAction(`${prompt}\n${lines.join('\n')}`, mode, { label: block.submitLabel || '表单提交' });
  };
  return h('form', { className: 'dsh-genui-form', onSubmit: submit, 'aria-disabled': ctx.disabled && mode !== 'queue' },
    h('fieldset', { disabled: ctx.disabled && mode !== 'queue' },
      h('legend', { className: 'dsh-genui-sr-only' }, '填写参数'),
      block.fields.map((field) => {
        const id = `${formId}-${field.key}`;
        const value = values[field.key] ?? '';
        if (field.kind === 'checkbox') {
          return h('div', { className: 'dsh-genui-field dsh-genui-field-checkbox', key: field.key },
            h('label', { htmlFor: id }, h('input', { id, type: 'checkbox', checked: Boolean(value), onChange: (event) => updateValue(field.key, event.target.checked) }), field.label));
        }
        if (field.kind === 'slider') {
          const min = field.min ?? 0;
          const max = field.max ?? 100;
          const step = field.step ?? 1;
          const numeric = Number.isFinite(Number(value)) ? Number(value) : min;
          return h('div', { className: 'dsh-genui-field dsh-genui-slider', key: field.key },
            h('div', { className: 'dsh-genui-slider-head' },
              h('label', { htmlFor: id }, field.label),
              h('strong', { className: 'dsh-genui-slider-val' }, `${numeric}${field.unit || ''}`)),
            h('input', {
              id,
              type: 'range',
              min,
              max,
              step,
              value: numeric,
              onChange: (event) => updateValue(field.key, Number(event.target.value)),
            }));
        }
        return h('div', { className: 'dsh-genui-field', key: field.key },
          h('label', { htmlFor: id }, field.label),
          field.kind === 'textarea'
            ? h('textarea', { id, rows: 4, value, onChange: (event) => updateValue(field.key, event.target.value) })
            : field.kind === 'select'
              ? h('select', { id, value, onChange: (event) => updateValue(field.key, event.target.value) },
                  h('option', { value: '' }, '请选择'),
                  field.options.map((option) => h('option', { value: option, key: option }, option)))
              : h('input', { id, type: field.kind, value, onChange: (event) => updateValue(field.key, field.kind === 'number' ? (event.target.value === '' ? '' : Number(event.target.value)) : event.target.value) }));
      })),
    computedRows.length
      ? h('dl', { className: 'dsh-genui-stats dsh-genui-computed-stats' }, computedRows.map((item, idx) => h('div', { key: idx, className: 'dsh-genui-stat' },
        h('dt', null, item.label),
        h('dd', null, `${item.prefix || ''}${item.value}${item.suffix || ''}`),
        item.hint ? h('span', { className: 'dsh-genui-stat-hint' }, item.hint) : null)))
      : null,
    h('button', { type: 'submit', className: 'dsh-genui-button dsh-genui-button-primary', disabled: ctx.disabled && mode !== 'queue' }, block.submitLabel || '提交'),
    ctx.disabledReason && mode !== 'queue' ? h('div', { className: 'dsh-genui-disabled-reason' }, ctx.disabledReason) : null);
}

function ButtonsRenderer({ block, ctx }) {
  const h = React.createElement;
  const mode = block.mode || 'draft';
  return h('div', { className: 'dsh-genui-buttons-wrap' },
    h('div', { className: `dsh-genui-buttons dsh-genui-buttons-${block.layout || 'row'}`, role: 'group', 'aria-label': '选择一个操作' },
      block.items.map((item, index) => h('button', {
        key: index,
        type: 'button',
        className: `dsh-genui-button dsh-genui-tone-${item.tone || 'neutral'}`,
        disabled: ctx.disabled && mode !== 'queue',
        onClick: () => ctx.runAction(ctx.interpolate ? ctx.interpolate(item.prompt) : item.prompt, mode, { label: item.label }),
        title: item.hint,
      }, h('span', null, ctx.interpolate ? ctx.interpolate(item.label) : item.label), item.hint ? h('span', { className: 'dsh-genui-button-hint' }, item.hint) : null))),
    block.allowOther && typeof OtherInlineBox === 'function'
      ? h(OtherInlineBox, { label: '其他选项', mode: mode === 'queue' ? 'queue' : mode, ctx })
      : null,
    ctx.disabledReason && mode !== 'queue' ? h('div', { className: 'dsh-genui-disabled-reason', role: 'status' }, ctx.disabledReason) : null);
}


const MAX_MERMAID_CODE_CHARS = 20000;

const MERMAID_FORBIDDEN_TAGS = new Set([
  'script',
  'iframe',
  'object',
  'embed',
  'applet',
  'meta',
  'link',
  'base',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'audio',
  'video',
  'animate',
  'animatemotion',
  'animatetransform',
  'set',
  'mpath',
  'discard',
]);

const MERMAID_URL_ATTRS = new Set([
  'href',
  'src',
  'action',
  'formaction',
  'poster',
  'background',
  'srcset',
  'ping',
  'data',
]);

const MERMAID_CSS_URL_ATTRS = new Set([
  'style',
  'fill',
  'stroke',
  'filter',
  'clip-path',
  'mask',
  'marker-start',
  'marker-mid',
  'marker-end',
  'cursor',
  'shape-inside',
  'shape-subtract',
]);

const MERMAID_SECURE_KEYS = [
  'secure',
  'securityLevel',
  'startOnLoad',
  'maxTextSize',
  'suppressErrorRendering',
  'maxEdges',
  'themeCSS',
  'themeVariables',
  'fontFamily',
  'htmlLabels',
  'flowchart',
  'sequence',
  'architecture',
  'logLevel',
];

let mermaidLoader = null;
let mermaidPromise = null;
let mermaidInitTheme = null;
let mermaidRenderQueue = Promise.resolve();
let mermaidRenderSeq = 0;
let mermaidThemeHint = null;
const mermaidThemeListeners = new Set();

function setMermaidLoader(loader) {
  mermaidLoader = typeof loader === 'function' ? loader : null;
  mermaidPromise = null;
  mermaidInitTheme = null;
}

function setMermaidThemeHint(colorScheme) {
  const next = colorScheme === 'dark' || colorScheme === 'light' ? colorScheme : null;
  if (mermaidThemeHint === next) return;
  mermaidThemeHint = next;
  mermaidThemeListeners.forEach((listener) => listener());
}

function detectMermaidTheme() {
  if (mermaidThemeHint === 'dark' || mermaidThemeHint === 'light') return mermaidThemeHint;
  if (typeof document !== 'undefined') {
    const body = document.body;
    if (body?.hasAttribute?.('data-ds-dark-theme')) return 'dark';
    const root = document.documentElement;
    if (root) {
      const attrTheme = (root.getAttribute('data-theme') || root.getAttribute('data-color-scheme') || '').toLowerCase();
      if (attrTheme.includes('dark') && !attrTheme.includes('light')) return 'dark';
      if (attrTheme.includes('light') && !attrTheme.includes('dark')) return 'light';
      if (root.classList?.contains('dark')) return 'dark';
      if (root.classList?.contains('light')) return 'light';
      if (typeof getComputedStyle === 'function') {
        const scheme = (getComputedStyle(root).colorScheme || '').trim().toLowerCase();
        if (scheme === 'dark') return 'dark';
        if (scheme === 'light') return 'light';
      }
    }
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
  }
  return 'light';
}

function useMermaidTheme() {
  const [theme, setTheme] = React.useState(detectMermaidTheme);
  React.useEffect(() => {
    const update = () => setTheme(detectMermaidTheme());
    mermaidThemeListeners.add(update);
    let observer;
    if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
      observer = new MutationObserver(update);
      if (document.documentElement) {
        observer.observe(document.documentElement, {
          attributes: true,
          attributeFilter: ['data-theme', 'data-color-scheme', 'class', 'style'],
        });
      }
      if (document.body) {
        observer.observe(document.body, {
          attributes: true,
          attributeFilter: ['data-ds-dark-theme', 'data-theme', 'class'],
        });
      }
    }
    const media = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null;
    if (media?.addEventListener) media.addEventListener('change', update);
    update();
    return () => {
      mermaidThemeListeners.delete(update);
      observer?.disconnect();
      if (media?.removeEventListener) media.removeEventListener('change', update);
    };
  }, []);
  return theme;
}

function isSafeMermaidHref(value) {
  const trimmed = String(value || '').trim();
  return trimmed === '' || /^#[A-Za-z0-9_.:-]+$/.test(trimmed);
}

function decodeCssEscapes(text) {
  return String(text || '').replace(/\\([0-9a-fA-F]{1,6}[ \t\r\n\f]?|[^\r\n\f])/g, (_match, seq) => {
    if (/^[0-9a-fA-F]/.test(seq)) {
      const codePoint = Number.parseInt(seq.trim(), 16);
      if (Number.isFinite(codePoint) && codePoint > 0 && codePoint <= 0x10ffff) {
        try {
          return String.fromCodePoint(codePoint);
        } catch {
          return '';
        }
      }
      return '';
    }
    return seq;
  });
}

function skipCssQuoted(source, start) {
  const quote = source[start];
  let index = start + 1;
  while (index < source.length) {
    if (source[index] === '\\') {
      index += 2;
      continue;
    }
    if (source[index] === quote) return index + 1;
    index += 1;
  }
  return source.length;
}

function findCssCallEnd(source, openParenIndex) {
  let depth = 1;
  let index = openParenIndex + 1;
  while (index < source.length && depth > 0) {
    const ch = source[index];
    if (ch === '"' || ch === "'") {
      index = skipCssQuoted(source, index);
      continue;
    }
    if (ch === '\\') {
      index += 2;
      continue;
    }
    if (ch === '(') depth += 1;
    else if (ch === ')') depth -= 1;
    index += 1;
  }
  return index;
}

function stripCssAtImport(source) {
  let result = '';
  let index = 0;
  while (index < source.length) {
    const ch = source[index];
    if (ch === '"' || ch === "'") {
      const end = skipCssQuoted(source, index);
      result += source.slice(index, end);
      index = end;
      continue;
    }
    if (ch === '@' && /^@import(?![A-Za-z0-9_-])/i.test(source.slice(index))) {
      index += 7;
      while (index < source.length) {
        if (source[index] === '"' || source[index] === "'") {
          index = skipCssQuoted(source, index);
          continue;
        }
        if (source[index] === ';') {
          index += 1;
          break;
        }
        if (source[index] === '}') break;
        index += 1;
      }
      continue;
    }
    result += ch;
    index += 1;
  }
  return result;
}

function sanitizeMermaidCss(cssText) {
  const normalized = stripCssAtImport(decodeCssEscapes(cssText))
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/-moz-binding\s*:[^;}\n]*/gi, '');
  let result = '';
  let index = 0;
  while (index < normalized.length) {
    const ch = normalized[index];
    if (ch === '"' || ch === "'") {
      const end = skipCssQuoted(normalized, index);
      result += normalized.slice(index, end);
      index = end;
      continue;
    }
    const rest = normalized.slice(index);
    const fnMatch = rest.match(/^(url|-webkit-image-set|image-set|expression)\s*\(/i);
    if (fnMatch) {
      const fnName = fnMatch[1].toLowerCase();
      const openParen = index + fnMatch[0].length - 1;
      const closeEnd = findCssCallEnd(normalized, openParen);
      if (fnName === 'url') {
        const inner = normalized.slice(openParen + 1, Math.max(openParen + 1, closeEnd - 1)).trim();
        const unquoted = (inner.startsWith('"') && inner.endsWith('"')) || (inner.startsWith("'") && inner.endsWith("'"))
          ? inner.slice(1, -1).trim()
          : inner;
        result += isSafeMermaidHref(unquoted) && unquoted.startsWith('#') ? `url(${unquoted})` : 'none';
      } else {
        result += 'none';
      }
      index = closeEnd;
      continue;
    }
    result += ch;
    index += 1;
  }
  return result;
}

function sanitizeMermaidAttributes(element) {
  const attrs = Array.from(element.attributes || []);
  for (const attr of attrs) {
    const name = String(attr.name || '').toLowerCase();
    const local = String(attr.localName || name.split(':').pop() || '').toLowerCase();
    const value = attr.value || '';
    if (name.startsWith('on') || local.startsWith('on')) {
      element.removeAttribute(attr.name);
    } else if (MERMAID_URL_ATTRS.has(local)) {
      if (local !== 'href' || !isSafeMermaidHref(value)) element.removeAttribute(attr.name);
    } else if (MERMAID_CSS_URL_ATTRS.has(local)) {
      const cleaned = sanitizeMermaidCss(value);
      if (cleaned !== value) element.setAttribute(attr.name, cleaned);
    }
  }
}

function sanitizeMermaidSvgElement(svgElement) {
  if (!svgElement) return null;
  sanitizeMermaidAttributes(svgElement);
  const walk = (node) => {
    const children = Array.from(node.childNodes || []);
    for (const child of children) {
      if (child.nodeType !== 1) continue;
      const tag = String(child.localName || child.tagName || '').toLowerCase();
      if (MERMAID_FORBIDDEN_TAGS.has(tag)) {
        child.remove();
        continue;
      }
      if (tag === 'style') {
        child.textContent = sanitizeMermaidCss(child.textContent);
      }
      sanitizeMermaidAttributes(child);
      walk(child);
    }
  };
  walk(svgElement);
  return svgElement;
}

function parseSanitizedSvg(svgMarkup, ariaLabel) {
  if (typeof DOMParser === 'undefined') throw new Error('DOMParser is unavailable in this environment.');
  const parser = new DOMParser();
  let doc = parser.parseFromString(svgMarkup, 'image/svg+xml');
  let svg = doc.documentElement;
  if (!svg || String(svg.localName || svg.tagName || '').toLowerCase() !== 'svg' || doc.querySelector('parsererror')) {
    doc = parser.parseFromString(svgMarkup, 'text/html');
    svg = doc.querySelector('svg');
  }
  if (!svg) throw new Error('Mermaid did not return an SVG element.');
  sanitizeMermaidSvgElement(svg);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', ariaLabel || 'Mermaid diagram');
  svg.classList.add('dsh-genui-mermaid-svg');
  return svg;
}

function readSvgBaseWidth(svg) {
  const viewBox = svg.getAttribute('viewBox');
  if (viewBox) {
    const parts = viewBox.trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && Number.isFinite(parts[2]) && parts[2] > 0) return parts[2];
  }
  const attrWidth = Number.parseFloat(svg.getAttribute('width') || '');
  if (Number.isFinite(attrWidth) && attrWidth > 0) return attrWidth;
  if (typeof svg.getBoundingClientRect === 'function') {
    const rectWidth = svg.getBoundingClientRect().width;
    if (Number.isFinite(rectWidth) && rectWidth > 0) return rectWidth;
  }
  return 0;
}

function applySvgZoom(container, zoom) {
  const svg = container?.querySelector?.('svg.dsh-genui-mermaid-svg');
  if (!svg) return;
  let baseWidth = Number.parseFloat(svg.dataset?.baseWidth || '');
  if (!Number.isFinite(baseWidth) || baseWidth <= 0) {
    baseWidth = readSvgBaseWidth(svg);
    if (baseWidth > 0 && svg.dataset) svg.dataset.baseWidth = String(baseWidth);
  }
  if (zoom === 1) {
    svg.style.width = '';
    svg.style.maxWidth = '100%';
    svg.style.maxHeight = '520px';
    svg.style.height = 'auto';
    return;
  }
  if (baseWidth > 0) {
    svg.style.width = `${Math.round(baseWidth * zoom)}px`;
    svg.style.maxWidth = 'none';
    svg.style.maxHeight = 'none';
    svg.style.height = 'auto';
  }
}

function stripUnsafeMermaidDirectives(code) {
  return String(code || '').replace(/%%\{[\s\S]*?\}%%/g, '');
}

async function resolveMermaidApi() {
  if (mermaidLoader) {
    const loaded = await mermaidLoader();
    const api = loaded?.default || loaded?.mermaid || loaded;
    if (api && typeof api.render === 'function') return api;
  }
  if (globalThis.mermaid && typeof globalThis.mermaid.render === 'function') return globalThis.mermaid;
  throw new Error('Mermaid runtime chunk is unavailable.');
}

function loadMermaid() {
  if (!mermaidPromise) {
    mermaidPromise = resolveMermaidApi().catch((error) => {
      mermaidPromise = null;
      throw error;
    });
  }
  return mermaidPromise;
}

function removeMermaidTempNode(renderId) {
  if (typeof document === 'undefined') return;
  const temp = document.getElementById(`d${renderId}`) || document.getElementById(renderId);
  if (temp && temp.parentElement === document.body) temp.remove();
}

function renderMermaidSvg(code, theme = 'light') {
  const task = mermaidRenderQueue.then(async () => {
    const raw = String(code || '');
    if (Array.from(raw).length > MAX_MERMAID_CODE_CHARS) {
      throw new Error(`Mermaid diagram exceeds ${MAX_MERMAID_CODE_CHARS} characters.`);
    }
    const cleaned = stripUnsafeMermaidDirectives(raw).trim();
    if (!cleaned) throw new Error('Mermaid diagram source is empty.');
    const api = await loadMermaid();
    const mermaidTheme = theme === 'dark' ? 'dark' : 'default';
    if (mermaidInitTheme !== mermaidTheme && typeof api.initialize === 'function') {
      api.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        suppressErrorRendering: true,
        maxTextSize: MAX_MERMAID_CODE_CHARS,
        secure: MERMAID_SECURE_KEYS,
        theme: mermaidTheme,
        fontFamily: 'inherit',
        htmlLabels: false,
        flowchart: { useMaxWidth: true },
        sequence: { useMaxWidth: true },
        architecture: { useMaxWidth: true },
      });
      mermaidInitTheme = mermaidTheme;
    }
    mermaidRenderSeq += 1;
    const renderId = `dsh-genui-mermaid-${mermaidRenderSeq}`;
    try {
      const rendered = await api.render(renderId, cleaned);
      return typeof rendered === 'string' ? rendered : rendered?.svg || '';
    } finally {
      removeMermaidTempNode(renderId);
    }
  });
  mermaidRenderQueue = task.catch(() => {});
  return task;
}

function MermaidDiagram({ code, caption }) {
  const h = React.createElement;
  const theme = useMermaidTheme();
  const containerRef = React.useRef(null);
  const [state, setState] = React.useState({ status: 'loading', svgMarkup: '', error: '' });
  const [zoom, setZoom] = React.useState(1);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    setCopied(false);
  }, [code]);

  React.useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading', svgMarkup: '', error: '' });
    renderMermaidSvg(code, theme)
      .then((svgMarkup) => {
        if (cancelled) return;
        setState({ status: 'ready', svgMarkup, error: '' });
      })
      .catch((error) => {
        if (cancelled) return;
        setState({ status: 'error', svgMarkup: '', error: error?.message || 'Failed to render Mermaid diagram.' });
      });
    return () => {
      cancelled = true;
    };
  }, [code, theme]);

  React.useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    if (state.status !== 'ready' || !state.svgMarkup) {
      container.replaceChildren();
      return;
    }
    try {
      const svg = parseSanitizedSvg(state.svgMarkup, caption || 'Mermaid diagram');
      const imported = typeof document !== 'undefined' && typeof document.importNode === 'function'
        ? document.importNode(svg, true)
        : svg;
      container.replaceChildren(imported);
      applySvgZoom(container, zoom);
    } catch (error) {
      container.replaceChildren();
      setState({ status: 'error', svgMarkup: '', error: error?.message || 'Failed to mount Mermaid diagram.' });
    }
  }, [state.status, state.svgMarkup]);

  React.useEffect(() => {
    const svg = containerRef.current?.querySelector?.('svg.dsh-genui-mermaid-svg');
    if (svg) svg.setAttribute('aria-label', caption || 'Mermaid diagram');
  }, [caption]);

  React.useEffect(() => {
    if (state.status === 'ready') applySvgZoom(containerRef.current, zoom);
  }, [zoom, state.status]);

  const copySource = async () => {
    try {
      await navigator.clipboard.writeText(code || '');
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  if (state.status === 'error') {
    return h('section', { className: 'dsh-genui-error', role: 'alert' },
      h('div', { className: 'dsh-genui-error-title' }, h('span', { 'aria-hidden': true }, '!'), '图示未能渲染'),
      h('ul', { className: 'dsh-genui-error-list' }, h('li', null, h('code', null, 'mermaid'), ' ', state.error)),
      h('details', { open: true },
        h('summary', null, '查看 Mermaid 源码'),
        h('pre', null, code || ''),
        h('button', { type: 'button', className: 'dsh-genui-copy', onClick: copySource }, copied ? '已复制' : '复制源码')),
      copied ? h('div', { className: 'dsh-genui-feedback', role: 'status' }, '源码已复制') : null);
  }

  const adjustZoom = (delta) => setZoom((current) => Math.max(0.5, Math.min(2.5, Math.round((current + delta) * 10) / 10)));
  const zoomPercent = `${Math.round(zoom * 100)}%`;

  return h('figure', { className: 'dsh-genui-mermaid' },
    h('div', { className: 'dsh-genui-mermaid-toolbar' },
      h('span', { className: 'dsh-genui-mermaid-badge' }, 'Mermaid'),
      h('div', { className: 'dsh-genui-mermaid-controls', role: 'group', 'aria-label': '图示缩放控制' },
        h('button', { type: 'button', className: 'dsh-genui-mermaid-btn', onClick: () => adjustZoom(-0.2), disabled: zoom <= 0.5, 'aria-label': '缩小' }, '−'),
        h('button', { type: 'button', className: 'dsh-genui-mermaid-btn', onClick: () => setZoom(1), 'aria-label': '重置缩放' }, zoomPercent),
        h('button', { type: 'button', className: 'dsh-genui-mermaid-btn', onClick: () => adjustZoom(0.2), disabled: zoom >= 2.5, 'aria-label': '放大' }, '+'))),
    state.status === 'loading'
      ? h('div', { className: 'dsh-genui-skeleton dsh-genui-mermaid-loading', role: 'status', 'aria-live': 'polite' },
        h('div', { className: 'dsh-genui-skeleton-line' }),
        h('div', { className: 'dsh-genui-skeleton-line' }),
        h('span', { className: 'dsh-genui-sr-only' }, '正在渲染图示…'))
      : null,
    h('div', { className: 'dsh-genui-mermaid-viewport', hidden: state.status !== 'ready' },
      h('div', {
        ref: containerRef,
        className: zoom === 1 ? 'dsh-genui-mermaid-canvas' : 'dsh-genui-mermaid-canvas dsh-genui-mermaid-canvas-zoomed',
      })),
    h('figcaption', { className: 'dsh-genui-mermaid-footer' },
      caption ? h('span', { className: 'dsh-genui-mermaid-caption' }, caption) : null,
      h('details', { className: 'dsh-genui-mermaid-source' },
        h('summary', null, '查看 Mermaid 源码'),
        h('pre', null, h('code', { 'data-language': 'mermaid' }, code || '')),
        h('button', { type: 'button', className: 'dsh-genui-copy', onClick: copySource }, copied ? '已复制' : '复制源码')),
      copied ? h('div', { className: 'dsh-genui-feedback', role: 'status' }, '源码已复制') : null));
}

function MermaidRenderer({ block }) {
  return React.createElement(MermaidDiagram, { code: block.code, caption: block.caption });
}


function CardBlockRenderer({ block, ctx }) {
  const h = React.createElement;
  return h('section', { className: `dsh-genui-subcard dsh-genui-tone-${block.tone || 'neutral'}` },
    block.title || block.subtitle
      ? h('header', { className: 'dsh-genui-subcard-header' },
        block.title ? h('h4', { className: 'dsh-genui-subcard-title' }, ctx.interpolate(block.title)) : null,
        block.subtitle ? h('div', { className: 'dsh-genui-subtitle' }, ctx.interpolate(block.subtitle)) : null)
      : null,
    h('div', { className: 'dsh-genui-blocks' }, ctx.renderBlocks(block.blocks, 'card')));
}

function RowRenderer({ block, ctx }) {
  const h = React.createElement;
  const align = block.align || 'stretch';
  return h('div', { className: `dsh-genui-row dsh-genui-align-${align}` },
    ctx.renderBlocks(block.blocks, 'row').map((node, index) => h('div', { key: index, className: 'dsh-genui-row-cell' }, node)));
}

function StackRenderer({ block, ctx }) {
  const h = React.createElement;
  return h('div', { className: 'dsh-genui-stack' }, ctx.renderBlocks(block.blocks, 'stack'));
}

function GridRenderer({ block, ctx }) {
  const h = React.createElement;
  const columns = Math.max(1, Math.min(4, Number(block.columns) || 2));
  return h('div', { className: `dsh-genui-grid dsh-genui-grid-${columns}` },
    ctx.renderBlocks(block.blocks, 'grid').map((node, index) => h('div', { key: index, className: 'dsh-genui-grid-cell' }, node)));
}

function TabsRenderer({ block, ctx }) {
  const h = React.createElement;
  const initialIndex = Math.max(0, block.items.findIndex((item) => item.id && item.id === block.defaultTab));
  const [activeIndex, setActiveIndex] = ctx.useCardState('tab', initialIndex);
  const safeIndex = activeIndex >= 0 && activeIndex < block.items.length ? activeIndex : 0;
  const current = block.items[safeIndex];
  return h('div', { className: 'dsh-genui-tabs' },
    h('div', { className: 'dsh-genui-tabs-list', role: 'tablist' }, block.items.map((item, index) => h('button', {
      key: item.id || index,
      type: 'button',
      role: 'tab',
      'aria-selected': index === safeIndex,
      className: `dsh-genui-tab${index === safeIndex ? ' is-active' : ''}`,
      onClick: () => setActiveIndex(index),
    },
    h('span', null, ctx.interpolate(item.label)),
    item.badge ? h('span', { className: 'dsh-genui-tab-badge' }, ctx.interpolate(item.badge)) : null))),
    h('div', { className: 'dsh-genui-tabs-panel', role: 'tabpanel' },
      ctx.renderBlocks(current.blocks, `tab-${safeIndex}`)));
}

function DetailsRenderer({ block, ctx }) {
  const h = React.createElement;
  return h('details', { className: 'dsh-genui-details', open: Boolean(block.open) },
    h('summary', null, ctx.interpolate(block.summary)),
    h('div', { className: 'dsh-genui-details-body' },
      block.text ? h('p', { className: 'dsh-genui-text' }, ctx.interpolate(block.text)) : null,
      block.blocks?.length ? ctx.renderBlocks(block.blocks, 'details') : null));
}

function CarouselRenderer({ block, ctx }) {
  const h = React.createElement;
  const [index, setIndex] = ctx.useCardState('slide', 0);
  const total = block.items.length;
  const safe = index >= 0 && index < total ? index : 0;
  const item = block.items[safe];
  return h('div', { className: 'dsh-genui-carousel' },
    h('div', { className: 'dsh-genui-carousel-bar' },
      h('strong', null, item.title ? ctx.interpolate(item.title) : `第 ${safe + 1} / ${total} 页`),
      h('div', { className: 'dsh-genui-carousel-controls' },
        h('button', { type: 'button', className: 'dsh-genui-inline-chip', disabled: safe <= 0, onClick: () => setIndex(Math.max(0, safe - 1)) }, '上一页'),
        h('span', { className: 'dsh-genui-carousel-index' }, `${safe + 1} / ${total}`),
        h('button', { type: 'button', className: 'dsh-genui-inline-chip', disabled: safe >= total - 1, onClick: () => setIndex(Math.min(total - 1, safe + 1)) }, '下一页'))),
    h('div', { className: 'dsh-genui-carousel-body' }, ctx.renderBlocks(item.blocks, `slide-${safe}`)),
    item.caption ? h('div', { className: 'dsh-genui-caption' }, ctx.interpolate(item.caption)) : null);
}


const SEMANTIC_ICONS = {
  check: '✓',
  success: '✓',
  warn: '▲',
  warning: '▲',
  error: '✕',
  info: 'ℹ',
  shield: '🛡',
  bolt: '⚡',
  clock: '◷',
  code: '</>',
  database: '⛁',
  server: '▣',
  cloud: '☁',
  git: '⎇',
  bug: '⚑',
  star: '★',
  file: '▤',
  link: '↗',
  search: '⌕',
  spark: '✦',
};

function isSafeDataImage(src) {
  return typeof src === 'string' && /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(src.trim());
}

function DraftRenderer({ block, ctx }) {
  const h = React.createElement;
  const [text, setText] = ctx.useCardState('draft', ctx.interpolate(block.text));
  const [copied, setCopied] = React.useState(false);
  const mode = block.mode || 'draft';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return h('div', { className: 'dsh-genui-draft' },
    block.title ? h('div', { className: 'dsh-genui-draft-title' }, ctx.interpolate(block.title)) : null,
    block.editable !== false
      ? h('textarea', {
        className: 'dsh-genui-draft-input',
        rows: Math.min(10, Math.max(3, String(text).split('\n').length + 1)),
        value: text,
        onChange: (event) => {
          setText(event.target.value);
          setCopied(false);
        },
      })
      : h('pre', { className: 'dsh-genui-draft-readonly' }, text),
    h('div', { className: 'dsh-genui-draft-actions' },
      h('button', {
        type: 'button',
        className: 'dsh-genui-inline-chip is-primary',
        disabled: ctx.disabled && mode !== 'queue',
        onClick: () => ctx.runAction(text, mode, { label: block.title || '草稿' }),
      }, block.actionLabel || (mode === 'queue' ? '加入待发送回复' : '回填到输入框')),
      h('button', { type: 'button', className: 'dsh-genui-inline-chip', onClick: copy }, copied ? '已复制' : '复制文本')));
}

function MetricRenderer({ block, ctx }) {
  const h = React.createElement;
  let resolved = block.value;
  if (block.expr) {
    const computed = ctx.evalExpr(block.expr);
    if (computed !== undefined && computed !== '') resolved = computed;
  }
  const display = `${block.prefix || ''}${typeof resolved === 'string' ? ctx.interpolate(resolved) : (resolved ?? '—')}${block.suffix || ''}`;
  return h('div', { className: `dsh-genui-metric dsh-genui-tone-${block.tone || 'neutral'}` },
    h('div', { className: 'dsh-genui-metric-label' }, ctx.interpolate(block.label)),
    h('div', { className: 'dsh-genui-metric-value' }, display),
    block.delta !== undefined ? h('div', { className: 'dsh-genui-stat-delta' }, ctx.interpolate(String(block.delta))) : null,
    block.hint ? h('div', { className: 'dsh-genui-stat-hint' }, ctx.interpolate(block.hint)) : null);
}

function BadgeRenderer({ block, ctx }) {
  const h = React.createElement;
  const glyph = block.icon ? (SEMANTIC_ICONS[String(block.icon).toLowerCase()] || block.icon) : null;
  return h('span', { className: `dsh-genui-badge dsh-genui-tone-${block.tone || 'neutral'}` },
    glyph ? h('span', { 'aria-hidden': true }, glyph) : null,
    ctx.interpolate(block.label));
}

function IconRenderer({ block, ctx }) {
  const h = React.createElement;
  const key = String(block.name || '').toLowerCase();
  const glyph = SEMANTIC_ICONS[key] || '●';
  return h('span', { className: `dsh-genui-icon-chip dsh-genui-tone-${block.tone || 'neutral'}` },
    h('span', { className: 'dsh-genui-icon-glyph', 'aria-hidden': true }, glyph),
    block.label ? h('span', null, ctx.interpolate(block.label)) : h('span', null, block.name));
}

function ImageRenderer({ block, ctx }) {
  const h = React.createElement;
  const safeSrc = isSafeDataImage(block.src) ? block.src.trim() : null;
  return h('figure', { className: 'dsh-genui-image' },
    safeSrc
      ? h('img', { src: safeSrc, alt: block.alt, className: 'dsh-genui-image-el' })
      : h('div', { className: 'dsh-genui-image-placeholder', role: 'img', 'aria-label': block.alt },
        h('span', { className: 'dsh-genui-image-badge' }, block.aspect || 'IMAGE'),
        h('span', null, ctx.interpolate(block.alt))),
    block.caption ? h('figcaption', null, ctx.interpolate(block.caption)) : null);
}

function FileRenderer({ block, ctx }) {
  const h = React.createElement;
  return h('div', { className: `dsh-genui-file dsh-genui-tone-${block.tone || 'neutral'}` },
    h('div', { className: 'dsh-genui-file-head' },
      h('span', { className: 'dsh-genui-file-icon', 'aria-hidden': true }, '▤'),
      h('code', { className: 'dsh-genui-file-path' }, block.path),
      block.lines ? h('span', { className: 'dsh-genui-badge dsh-genui-tone-info' }, block.lines) : null,
      block.size ? h('span', { className: 'dsh-genui-stat-hint' }, block.size) : null),
    block.summary ? h('div', { className: 'dsh-genui-file-summary' }, ctx.interpolate(block.summary)) : null);
}

function EntityRenderer({ block, ctx }) {
  const h = React.createElement;
  return h('div', { className: `dsh-genui-entity dsh-genui-tone-${block.tone || 'neutral'}` },
    h('div', { className: 'dsh-genui-entity-head' },
      h('div', null,
        h('strong', null, ctx.interpolate(block.name)),
        block.kind ? h('span', { className: 'dsh-genui-badge dsh-genui-tone-neutral' }, block.kind) : null),
      block.status ? h('span', { className: `dsh-genui-badge dsh-genui-tone-${block.tone || 'info'}` }, block.status) : null),
    block.subtitle ? h('div', { className: 'dsh-genui-subtitle' }, ctx.interpolate(block.subtitle)) : null,
    block.meta?.length
      ? h('dl', { className: 'dsh-genui-entity-meta' }, block.meta.map((entry, idx) => h('div', { key: idx }, h('dt', null, entry.k), h('dd', null, String(entry.v)))))
      : null);
}

function SourcesRenderer({ block, ctx }) {
  const h = React.createElement;
  const layout = block.layout || 'list';
  return h('ul', { className: `dsh-genui-sources dsh-genui-sources-${layout}` }, block.items.map((item, idx) => h('li', { key: idx },
    h('strong', null, ctx.interpolate(item.title)),
    item.kind ? h('span', { className: 'dsh-genui-badge dsh-genui-tone-neutral' }, item.kind) : null,
    item.ref ? h('code', { className: 'dsh-genui-source-ref' }, item.ref) : null,
    item.snippet ? h('p', { className: 'dsh-genui-source-snippet' }, ctx.interpolate(item.snippet)) : null)));
}


function SparklineRenderer({ block, ctx }) {
  const h = React.createElement;
  const values = block.values || [];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const width = 180;
  const height = 42;
  const pad = 4;
  const pts = values.map((v, i) => {
    const x = pad + (values.length <= 1 ? (width - pad * 2) / 2 : (i / (values.length - 1)) * (width - pad * 2));
    const y = height - pad - ((v - min) / span) * (height - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  return h('div', { className: `dsh-genui-sparkline dsh-genui-tone-${block.tone || 'info'}` },
    h('div', { className: 'dsh-genui-sparkline-meta' },
      block.label ? h('span', { className: 'dsh-genui-metric-label' }, ctx.interpolate(block.label)) : null,
      block.value !== undefined ? h('strong', { className: 'dsh-genui-sparkline-value' }, String(block.value)) : null,
      block.delta ? h('span', { className: 'dsh-genui-stat-delta' }, block.delta) : null),
    h('svg', { viewBox: `0 0 ${width} ${height}`, className: 'dsh-genui-sparkline-svg', role: 'img', 'aria-label': block.label || 'Sparkline' },
      h('polyline', { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', points: pts })));
}

function GaugeRenderer({ block, ctx }) {
  const h = React.createElement;
  const min = block.min ?? 0;
  const max = block.max ?? 100;
  const rawValue = block.expr ? Number(ctx.evalExpr(block.expr)) : Number(block.value);
  const value = Number.isFinite(rawValue) ? rawValue : min;
  const ratio = Math.max(0, Math.min(1, (value - min) / (max - min || 1)));
  const r = 42;
  const circ = Math.PI * r;
  const dash = `${(circ * ratio).toFixed(1)} ${circ.toFixed(1)}`;
  return h('div', { className: `dsh-genui-gauge dsh-genui-tone-${block.tone || 'info'}` },
    h('svg', { viewBox: '0 0 110 66', className: 'dsh-genui-gauge-svg', role: 'img', 'aria-label': `${block.label}: ${value}${block.unit || ''}` },
      h('path', { d: 'M 13 56 A 42 42 0 0 1 97 56', fill: 'none', className: 'dsh-genui-gauge-track', strokeWidth: 9, strokeLinecap: 'round' }),
      h('path', { d: 'M 13 56 A 42 42 0 0 1 97 56', fill: 'none', stroke: 'currentColor', strokeWidth: 9, strokeLinecap: 'round', strokeDasharray: dash }),
      h('text', { x: 55, y: 50, textAnchor: 'middle', className: 'dsh-genui-gauge-text' }, `${Math.round(value * 100) / 100}${block.unit || ''}`)),
    h('div', { className: 'dsh-genui-gauge-label' }, ctx.interpolate(block.label)),
    block.hint ? h('div', { className: 'dsh-genui-stat-hint' }, ctx.interpolate(block.hint)) : null);
}

function SegmentedBarRenderer({ block, ctx }) {
  const h = React.createElement;
  const total = block.segments.reduce((acc, seg) => acc + (Number(seg.value) || 0), 0) || 1;
  return h('div', { className: 'dsh-genui-segbar' },
    block.title ? h('div', { className: 'dsh-genui-segbar-title' }, ctx.interpolate(block.title)) : null,
    h('div', { className: 'dsh-genui-segbar-track', role: 'img', 'aria-label': block.title || 'Segmented breakdown' },
      block.segments.map((seg, idx) => {
        const pct = Math.max(0, (Number(seg.value) / total) * 100);
        return h('div', {
          key: idx,
          className: `dsh-genui-segbar-slice dsh-genui-tone-${seg.tone || 'info'} dsh-genui-series-${idx % 6}`,
          style: { flexGrow: Math.max(0.01, pct) },
          title: `${seg.label}: ${seg.value} (${pct.toFixed(1)}%)`,
        });
      })),
    h('ul', { className: 'dsh-genui-chart-legend' }, block.segments.map((seg, idx) => {
      const pct = ((Number(seg.value) / total) * 100).toFixed(1);
      return h('li', { key: idx, className: `dsh-genui-series-${idx % 6}` },
        h('span', { className: 'dsh-genui-legend-swatch', 'aria-hidden': true }),
        `${seg.label} (${seg.value}, ${pct}%)`);
    })));
}

function StepsRenderer({ block, ctx }) {
  const h = React.createElement;
  const toneMap = { done: 'success', active: 'info', pending: 'neutral', error: 'error' };
  const glyphMap = { done: '✓', active: '●', pending: '○', error: '!' };
  return h('ol', { className: 'dsh-genui-steps' }, block.items.map((item, idx) => {
    const status = item.status || 'pending';
    return h('li', { key: idx, className: `dsh-genui-step dsh-genui-tone-${toneMap[status] || 'neutral'}` },
      h('span', { className: 'dsh-genui-step-dot', 'aria-hidden': true }, glyphMap[status] || idx + 1),
      h('div', { className: 'dsh-genui-step-body' },
        h('div', { className: 'dsh-genui-step-head' },
          h('strong', null, ctx.interpolate(item.label)),
          block.commentable && typeof CommentInlineTrigger === 'function'
            ? h(CommentInlineTrigger, { sessionId: ctx.sessionId, targetLabel: item.label, source: 'steps' })
            : null),
        item.description ? h('div', { className: 'dsh-genui-stat-hint' }, ctx.interpolate(item.description)) : null));
  }));
}

function CalendarRenderer({ block }) {
  const h = React.createElement;
  const [year, month] = String(block.month || '').split('-').map(Number);
  const validDate = Number.isInteger(year) && Number.isInteger(month) && month >= 1 && month <= 12;
  const eventsByDay = new Map();
  for (const ev of block.events || []) {
    const day = Number(String(ev.date || '').split('-')[2]);
    if (Number.isInteger(day)) {
      const list = eventsByDay.get(day) || [];
      list.push(ev);
      eventsByDay.set(day, list);
    }
  }
  const daysInMonth = validDate ? new Date(year, month, 0).getDate() : 30;
  const firstDow = validDate ? new Date(year, month - 1, 1).getDay() : 0;
  const cells = [];
  for (let i = 0; i < firstDow; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
  return h('div', { className: 'dsh-genui-calendar' },
    h('div', { className: 'dsh-genui-calendar-head' }, h('strong', null, block.month)),
    h('div', { className: 'dsh-genui-calendar-grid' },
      ['日', '一', '二', '三', '四', '五', '六'].map((w) => h('div', { key: w, className: 'dsh-genui-calendar-dow' }, w)),
      cells.map((day, idx) => {
        if (!day) return h('div', { key: `e-${idx}`, className: 'dsh-genui-calendar-empty' });
        const evs = eventsByDay.get(day) || [];
        return h('div', { key: day, className: `dsh-genui-calendar-day${evs.length ? ' has-event' : ''}` },
          h('span', { className: 'dsh-genui-calendar-num' }, String(day)),
          evs.slice(0, 2).map((ev, eIdx) => h('span', { key: eIdx, className: `dsh-genui-calendar-pill dsh-genui-tone-${ev.tone || 'info'}` }, ev.label)));
      })));
}

function CalendarHeatmapRenderer({ block }) {
  const h = React.createElement;
  const max = Math.max(1, ...block.cells.map((c) => Number(c.value) || 0));
  return h('div', { className: 'dsh-genui-heatmap' },
    block.title ? h('div', { className: 'dsh-genui-segbar-title' }, block.title) : null,
    h('div', { className: 'dsh-genui-heatmap-grid' }, block.cells.map((cell, idx) => {
      const ratio = Math.min(1, Math.max(0, (Number(cell.value) || 0) / max));
      const level = ratio === 0 ? 0 : ratio < 0.25 ? 1 : ratio < 0.5 ? 2 : ratio < 0.75 ? 3 : 4;
      return h('div', {
        key: idx,
        className: `dsh-genui-heatmap-cell level-${level}`,
        title: `${cell.date}: ${cell.value}${cell.label ? ` (${cell.label})` : ''}`,
      });
    })));
}

function TreeBranch({ node, depth }) {
  const h = React.createElement;
  const hasChildren = Array.isArray(node.children) && node.children.length > 0;
  const [open, setOpen] = React.useState(depth < 2);
  return h('li', { className: 'dsh-genui-tree-item' },
    h('div', { className: 'dsh-genui-tree-row' },
      hasChildren
        ? h('button', { type: 'button', className: 'dsh-genui-tree-toggle', onClick: () => setOpen((v) => !v), 'aria-expanded': open }, open ? '▾' : '▸')
        : h('span', { className: 'dsh-genui-tree-leaf', 'aria-hidden': true }, '·'),
      h('span', { className: 'dsh-genui-tree-label' }, node.label),
      node.badge ? h('span', { className: 'dsh-genui-badge dsh-genui-tone-neutral' }, node.badge) : null,
      node.detail ? h('span', { className: 'dsh-genui-stat-hint' }, node.detail) : null),
    hasChildren && open
      ? h('ul', { className: 'dsh-genui-tree-list' }, node.children.map((child, idx) => h(TreeBranch, { key: idx, node: child, depth: depth + 1 })))
      : null);
}

function TreeRenderer({ block }) {
  const h = React.createElement;
  return h('div', { className: 'dsh-genui-tree' },
    block.title ? h('div', { className: 'dsh-genui-segbar-title' }, block.title) : null,
    h('ul', { className: 'dsh-genui-tree-list is-root' }, block.nodes.map((node, idx) => h(TreeBranch, { key: idx, node, depth: 0 }))));
}

function SnippetRenderer({ block }) {
  const h = React.createElement;
  const start = block.startLine || 1;
  const highlights = new Set(block.highlight || []);
  const lines = String(block.code || '').split('\n');
  return h('figure', { className: 'dsh-genui-snippet' },
    block.path ? h('figcaption', null, h('code', null, block.path), block.language ? ` (${block.language})` : '') : null,
    h('pre', null, h('code', null, lines.map((line, idx) => {
      const lineNo = start + idx;
      return h('div', { key: idx, className: `dsh-genui-snippet-line${highlights.has(lineNo) ? ' is-highlight' : ''}` },
        h('span', { className: 'dsh-genui-snippet-no' }, String(lineNo)),
        h('span', { className: 'dsh-genui-snippet-text' }, line || ' '));
    }))));
}

function DiffRenderer({ block }) {
  const h = React.createElement;
  return h('figure', { className: 'dsh-genui-diff' },
    block.path ? h('figcaption', null, h('code', null, block.path)) : null,
    h('div', { className: 'dsh-genui-diff-body' }, block.hunks.map((hunk, hIdx) => h('div', { key: hIdx, className: 'dsh-genui-diff-hunk' },
      hunk.header ? h('div', { className: 'dsh-genui-diff-header' }, hunk.header) : null,
      hunk.lines.map((line, lIdx) => {
        const cls = line.startsWith('+') ? 'is-add' : line.startsWith('-') ? 'is-del' : 'is-ctx';
        return h('div', { key: lIdx, className: `dsh-genui-diff-line ${cls}` }, line);
      })))));
}

function DiagramRenderer({ block }) {
  const h = React.createElement;
  if (block.mermaid && typeof MermaidDiagram === 'function') {
    return h(MermaidDiagram, { code: block.mermaid, caption: block.caption });
  }
  const nodes = block.nodes || [];
  const edges = block.edges || [];
  if (!nodes.length) return h('p', { className: 'dsh-genui-text' }, '（空图示）');
  const isTB = block.direction === 'TB';
  const boxW = 148;
  const boxH = 44;
  const gap = 52;
  const pad = 20;
  const coords = new Map();
  nodes.forEach((node, idx) => {
    const x = isTB ? pad : pad + idx * (boxW + gap);
    const y = isTB ? pad + idx * (boxH + gap) : pad;
    coords.set(node.id, { x, y, cx: x + boxW / 2, cy: y + boxH / 2, node });
  });
  const svgW = isTB ? boxW + pad * 2 : pad * 2 + nodes.length * boxW + Math.max(0, nodes.length - 1) * gap;
  const svgH = isTB ? pad * 2 + nodes.length * boxH + Math.max(0, nodes.length - 1) * gap : boxH + pad * 2 + 12;
  return h('figure', { className: 'dsh-genui-diagram' },
    h('div', { className: 'dsh-genui-mermaid-viewport' },
      h('svg', { viewBox: `0 0 ${svgW} ${svgH}`, className: 'dsh-genui-mermaid-svg', role: 'img', 'aria-label': block.caption || 'Diagram' },
        h('defs', null, h('marker', { id: 'dsh-genui-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' },
          h('path', { d: 'M 0 1 L 10 5 L 0 9 z', fill: 'currentColor' }))),
        edges.map((edge, idx) => {
          const from = coords.get(edge.from);
          const to = coords.get(edge.to);
          if (!from || !to) return null;
          const x1 = isTB ? from.cx : from.x + boxW;
          const y1 = isTB ? from.y + boxH : from.cy;
          const x2 = isTB ? to.cx : to.x;
          const y2 = isTB ? to.y : to.cy;
          const mx = (x1 + x2) / 2;
          const my = (y1 + y2) / 2;
          return h('g', { key: `e-${idx}`, className: 'dsh-genui-diagram-edge' },
            h('line', { x1, y1, x2, y2, stroke: 'currentColor', strokeWidth: 1.8, markerEnd: 'url(#dsh-genui-arrow)' }),
            edge.label ? h('text', { x: mx, y: my - 6, textAnchor: 'middle', className: 'dsh-genui-diagram-edge-label' }, edge.label) : null);
        }),
        nodes.map((node) => {
          const pos = coords.get(node.id);
          return h('g', { key: node.id, className: `dsh-genui-diagram-node dsh-genui-tone-${node.tone || 'neutral'}` },
            h('rect', { x: pos.x, y: pos.y, width: boxW, height: boxH, rx: 9 }),
            h('text', { x: pos.cx, y: pos.cy + 4, textAnchor: 'middle' }, node.label));
        }))),
    block.caption ? h('figcaption', { className: 'dsh-genui-caption' }, block.caption) : null);
}


function ImageSearchRenderer({ block, ctx }) {
  const h = React.createElement;
  const items = block.items || [];
  return h('div', { className: 'dsh-genui-media-grid-wrap' },
    h('div', { className: 'dsh-genui-segbar-title' }, `检索参考：${ctx.interpolate(block.query)}`),
    items.length
      ? h('div', { className: 'dsh-genui-gallery-cards' }, items.map((item, idx) => h('figure', { key: idx, className: 'dsh-genui-media-card' },
        h('div', { className: 'dsh-genui-image-placeholder' },
          h('span', { className: 'dsh-genui-image-badge' }, item.aspect || 'REF'),
          h('span', null, item.title)),
        h('figcaption', null, item.caption || item.source || item.title))))
      : h('p', { className: 'dsh-genui-stat-hint' }, '离线安全模式下不直接代理外部图片请求。'));
}

function GalleryRenderer({ block }) {
  const h = React.createElement;
  const [active, setActive] = React.useState(0);
  const items = block.items || [];
  const current = items[active] || items[0];
  return h('div', { className: `dsh-genui-media-gallery is-${block.layout || 'grid'}` },
    h('div', { className: 'dsh-genui-gallery-cards' }, items.map((item, idx) => h('button', {
      key: idx,
      type: 'button',
      className: `dsh-genui-media-card${idx === active ? ' is-active' : ''}`,
      onClick: () => setActive(idx),
    },
    h('div', { className: 'dsh-genui-image-placeholder' },
      item.tag ? h('span', { className: 'dsh-genui-image-badge' }, item.tag) : null,
      h('span', null, item.title))))),
    current?.caption ? h('div', { className: 'dsh-genui-caption' }, `${current.title}：${current.caption}`) : null);
}

function MapRenderer({ block }) {
  const h = React.createElement;
  const pins = block.pins || [];
  const [selected, setSelected] = React.useState(0);
  const lats = pins.map((p) => p.lat);
  const lngs = pins.map((p) => p.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const latSpan = (maxLat - minLat) || 2;
  const lngSpan = (maxLng - minLng) || 2;
  const width = 520;
  const height = 220;
  const pad = 58;
  const project = (pin) => ({
    x: pad + ((pin.lng - minLng) / lngSpan) * (width - pad * 2),
    y: height - pad - ((pin.lat - minLat) / latSpan) * (height - pad * 2),
  });
  const projected = pins.map((pin) => ({ ...pin, ...project(pin) }));
  const routePts = projected.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const activePin = projected[selected] || projected[0];
  return h('figure', { className: 'dsh-genui-map' },
    block.title ? h('figcaption', { className: 'dsh-genui-segbar-title' }, block.title) : null,
    h('svg', { viewBox: `0 0 ${width} ${height}`, className: 'dsh-genui-map-svg', role: 'img', 'aria-label': block.title || 'Map' },
      [0.25, 0.5, 0.75].map((r) => h('line', { key: `h-${r}`, x1: 0, x2: width, y1: height * r, y2: height * r, className: 'dsh-genui-map-grid' })),
      [0.25, 0.5, 0.75].map((r) => h('line', { key: `v-${r}`, y1: 0, y2: height, x1: width * r, x2: width * r, className: 'dsh-genui-map-grid' })),
      block.route && projected.length > 1
        ? h('polyline', { points: routePts, fill: 'none', className: 'dsh-genui-map-route' })
        : null,
      projected.map((pin, idx) => h('g', {
        key: pin.id || idx,
        className: `dsh-genui-map-pin dsh-genui-tone-${pin.tone || 'info'}${idx === selected ? ' is-active' : ''}`,
        onClick: () => setSelected(idx),
      },
      h('circle', { cx: pin.x, cy: pin.y, r: idx === selected ? 7 : 5 }),
      h('text', { x: pin.x, y: pin.y > height * 0.62 ? pin.y + 18 : pin.y - 11, textAnchor: 'middle' }, pin.label)))),
    activePin
      ? h('div', { className: 'dsh-genui-map-detail' },
        h('strong', null, activePin.label),
        ` (${activePin.lat.toFixed(2)}, ${activePin.lng.toFixed(2)})`,
        activePin.note ? ` — ${activePin.note}` : '')
      : null);
}

function HotspotsRenderer({ block }) {
  const h = React.createElement;
  const points = block.points || [];
  const [active, setActive] = React.useState(0);
  const current = points[active] || points[0];
  return h('div', { className: 'dsh-genui-hotspots' },
    block.title ? h('div', { className: 'dsh-genui-segbar-title' }, block.title) : null,
    h('div', { className: 'dsh-genui-hotspots-stage' },
      h('span', { className: 'dsh-genui-stat-hint' }, block.alt || '点击标记点查看标注说明'),
      points.map((pt, idx) => h('button', {
        key: idx,
        type: 'button',
        className: `dsh-genui-hotspot-pin dsh-genui-tone-${pt.tone || 'info'}${idx === active ? ' is-active' : ''}`,
        style: { left: `${pt.x}%`, top: `${pt.y}%` },
        onClick: () => setActive(idx),
        'aria-label': pt.label,
      }, String(idx + 1)))),
    current
      ? h('div', { className: 'dsh-genui-hotspot-info' },
        h('strong', null, `${active + 1}. ${current.label}`),
        current.detail ? h('p', { className: 'dsh-genui-text' }, current.detail) : null)
      : null);
}


function useBoundState(ctx, key, bind, initial) {
  const [local, setLocal] = ctx.useCardState(key, initial);
  const hasBind = Boolean(bind && typeof ctx.setCardVar === 'function');
  const value = hasBind && ctx.cardVars && Object.hasOwn(ctx.cardVars, bind) ? ctx.cardVars[bind] : local;
  const setValue = (next) => {
    const resolved = typeof next === 'function' ? next(value) : next;
    setLocal(resolved);
    if (hasBind) ctx.setCardVar(bind, resolved);
  };
  return [value, setValue];
}

function SliderRenderer({ block, ctx }) {
  const h = React.createElement;
  const id = React.useId().replace(/[^A-Za-z0-9_-]/g, '');
  const fallback = block.value !== undefined ? block.value : block.min;
  const [rawValue, setValue] = useBoundState(ctx, 'slider', block.bind, fallback);
  const numeric = Number.isFinite(Number(rawValue)) ? Number(rawValue) : block.min;
  const step = block.step || 1;
  return h('div', { className: 'dsh-genui-slider' },
    h('div', { className: 'dsh-genui-slider-head' },
      h('label', { htmlFor: id }, ctx.interpolate(block.label)),
      h('strong', { className: 'dsh-genui-slider-val' }, `${numeric}${block.unit || ''}`)),
    h('input', {
      id,
      type: 'range',
      min: block.min,
      max: block.max,
      step,
      value: numeric,
      onChange: (event) => setValue(Number(event.target.value)),
    }),
    h('div', { className: 'dsh-genui-slider-bounds' },
      h('span', null, `${block.min}${block.unit || ''}`),
      h('span', null, `${block.max}${block.unit || ''}`)));
}

function StepperRenderer({ block, ctx }) {
  const h = React.createElement;
  const step = block.step || 1;
  const min = block.min !== undefined ? block.min : -Infinity;
  const max = block.max !== undefined ? block.max : Infinity;
  const [rawValue, setValue] = useBoundState(ctx, 'stepper', block.bind, block.value ?? (Number.isFinite(min) ? min : 0));
  const current = Number.isFinite(Number(rawValue)) ? Number(rawValue) : 0;
  const clamp = (n) => Math.max(min, Math.min(max, Number(n.toPrecision(12))));
  return h('div', { className: 'dsh-genui-stepper' },
    h('span', { className: 'dsh-genui-stepper-label' }, ctx.interpolate(block.label)),
    h('div', { className: 'dsh-genui-stepper-controls' },
      h('button', { type: 'button', className: 'dsh-genui-inline-chip', disabled: current <= min, 'aria-label': `减少${block.label}`, onClick: () => setValue(clamp(current - step)) }, '−'),
      h('strong', { className: 'dsh-genui-stepper-val' }, `${current}${block.unit || ''}`),
      h('button', { type: 'button', className: 'dsh-genui-inline-chip', disabled: current >= max, 'aria-label': `增加${block.label}`, onClick: () => setValue(clamp(current + step)) }, '+')));
}

function ToggleRenderer({ block, ctx }) {
  const h = React.createElement;
  const id = React.useId().replace(/[^A-Za-z0-9_-]/g, '');
  const [checked, setChecked] = useBoundState(ctx, 'toggle', block.bind, Boolean(block.value));
  return h('label', { className: 'dsh-genui-toggle', htmlFor: id },
    h('span', { className: 'dsh-genui-toggle-text' },
      h('strong', null, ctx.interpolate(block.label)),
      block.hint ? h('span', { className: 'dsh-genui-stat-hint' }, ctx.interpolate(block.hint)) : null),
    h('input', {
      id,
      type: 'checkbox',
      role: 'switch',
      checked: Boolean(checked),
      onChange: (event) => setChecked(event.target.checked),
    }));
}

function ChoiceRenderer({ block, ctx }) {
  const h = React.createElement;
  const multiple = Boolean(block.multiple);
  const initial = multiple ? (block.value ? [block.value] : []) : (block.value ?? block.options[0]);
  const [selected, setSelected] = useBoundState(ctx, 'choice', block.bind, initial);
  const isSelected = (option) => (multiple ? (Array.isArray(selected) && selected.includes(option)) : selected === option);
  const toggle = (option) => {
    if (!multiple) {
      setSelected(option);
      return;
    }
    const list = Array.isArray(selected) ? selected : [];
    setSelected(list.includes(option) ? list.filter((item) => item !== option) : [...list, option]);
  };
  return h('div', { className: 'dsh-genui-choice' },
    block.label ? h('div', { className: 'dsh-genui-input-label' }, ctx.interpolate(block.label)) : null,
    h('div', { className: 'dsh-genui-choice-group', role: 'group', 'aria-label': block.label || '选择项' },
      block.options.map((option) => h('button', {
        key: option,
        type: 'button',
        className: `dsh-genui-choice-pill${isSelected(option) ? ' is-active' : ''}`,
        'aria-pressed': isSelected(option),
        onClick: () => toggle(option),
      }, option))),
    block.allowOther ? h(OtherInlineBox, { label: '其他选项', mode: 'queue', promptPrefix: block.label ? `${block.label}：` : '', ctx }) : null);
}

function RadioRenderer({ block, ctx }) {
  const h = React.createElement;
  const name = React.useId().replace(/[^A-Za-z0-9_-]/g, '');
  const normalized = block.options.map((option) => (typeof option === 'string' ? { value: option, label: option, hint: '' } : option));
  const [selected, setSelected] = useBoundState(ctx, 'radio', block.bind, block.value ?? normalized[0]?.value ?? '');
  return h('fieldset', { className: 'dsh-genui-radio-group' },
    block.label ? h('legend', null, ctx.interpolate(block.label)) : null,
    normalized.map((option) => h('label', { key: option.value, className: `dsh-genui-radio-item${selected === option.value ? ' is-active' : ''}` },
      h('input', {
        type: 'radio',
        name,
        checked: selected === option.value,
        onChange: () => setSelected(option.value),
      }),
      h('span', { className: 'dsh-genui-radio-body' },
        h('strong', null, option.label),
        option.hint ? h('span', { className: 'dsh-genui-stat-hint' }, option.hint) : null))),
    block.allowOther ? h(OtherInlineBox, { label: '其他选项', mode: 'queue', promptPrefix: block.label ? `${block.label}：` : '', ctx }) : null);
}

function SelectRenderer({ block, ctx }) {
  const h = React.createElement;
  const id = React.useId().replace(/[^A-Za-z0-9_-]/g, '');
  const [value, setValue] = useBoundState(ctx, 'select', block.bind, block.value ?? block.options[0] ?? '');
  return h('div', { className: 'dsh-genui-field' },
    h('label', { htmlFor: id }, ctx.interpolate(block.label)),
    h('select', { id, value: String(value ?? ''), onChange: (event) => setValue(event.target.value) },
      block.options.map((option) => h('option', { key: option, value: option }, option))));
}

function ChecklistRenderer({ block, ctx }) {
  const h = React.createElement;
  const [checkedMap, setCheckedMap] = ctx.useCardState(
    'checklist',
    Object.fromEntries(block.items.map((item, idx) => [item.id || String(idx), Boolean(item.checked)])),
  );
  const mode = block.mode || 'queue';
  const doneCount = block.items.filter((item, idx) => Boolean(checkedMap[item.id || String(idx)])).length;
  const toggle = (key) => setCheckedMap((current) => ({ ...current, [key]: !current[key] }));
  const submit = () => {
    const summary = block.items.map((item, idx) => {
      const key = item.id || String(idx);
      return `${checkedMap[key] ? '[x]' : '[ ]'} ${item.label}`;
    }).join('; ');
    const text = block.submitPrompt ? `${ctx.interpolate(block.submitPrompt)} ${summary}` : summary;
    ctx.runAction(text, mode, { kind: 'checklist', label: block.title || '检查清单' });
  };
  return h('div', { className: 'dsh-genui-checklist' },
    h('div', { className: 'dsh-genui-checklist-head' },
      h('strong', null, ctx.interpolate(block.title || '检查清单')),
      h('span', { className: 'dsh-genui-stat-hint' }, `${doneCount} / ${block.items.length}`)),
    h('ul', { className: 'dsh-genui-checklist-items' }, block.items.map((item, idx) => {
      const key = item.id || String(idx);
      const checked = Boolean(checkedMap[key]);
      return h('li', { key, className: checked ? 'is-done' : undefined },
        h('label', null,
          h('input', { type: 'checkbox', checked, onChange: () => toggle(key) }),
          h('span', null, ctx.interpolate(item.label)),
          item.hint ? h('span', { className: 'dsh-genui-list-hint' }, ctx.interpolate(item.hint)) : null),
        block.commentable ? h(CommentInlineTrigger, { sessionId: ctx.sessionId, targetLabel: item.label, source: 'checklist' }) : null);
    })),
    h('div', { className: 'dsh-genui-checklist-foot' },
      block.submitPrompt || block.mode
        ? h('button', { type: 'button', className: 'dsh-genui-inline-chip is-primary', disabled: ctx.disabled && mode !== 'queue', onClick: submit }, mode === 'queue' ? '汇总清单到待发送队列' : '提交清单状态')
        : null,
      block.allowOther ? h(OtherInlineBox, { label: '补充检查项', mode: 'queue', promptPrefix: '补充检查项：', ctx }) : null));
}

function ListEditorRenderer({ block, ctx }) {
  const h = React.createElement;
  const [items, setItems] = useBoundState(ctx, 'list-editor', block.bind, Array.isArray(block.items) ? block.items : []);
  const [draft, setDraft] = React.useState('');
  const list = Array.isArray(items) ? items : [];
  const mode = block.mode || 'queue';

  const add = () => {
    const trimmed = draft.trim();
    if (!trimmed || list.length >= 30) return;
    setItems([...list, trimmed]);
    setDraft('');
  };
  const remove = (idx) => setItems(list.filter((_, i) => i !== idx));
  const move = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    const next = [...list];
    const [picked] = next.splice(idx, 1);
    next.splice(target, 0, picked);
    setItems(next);
  };

  return h('div', { className: 'dsh-genui-list-editor' },
    h('div', { className: 'dsh-genui-input-label' }, ctx.interpolate(block.label)),
    h('ul', { className: 'dsh-genui-list-editor-items' }, list.map((item, idx) => h('li', { key: `${item}-${idx}` },
      h('span', null, item),
      h('span', { className: 'dsh-genui-list-editor-btns' },
        h('button', { type: 'button', className: 'dsh-genui-inline-chip', disabled: idx === 0, 'aria-label': '上移', onClick: () => move(idx, -1) }, '↑'),
        h('button', { type: 'button', className: 'dsh-genui-inline-chip', disabled: idx === list.length - 1, 'aria-label': '下移', onClick: () => move(idx, 1) }, '↓'),
        h('button', { type: 'button', className: 'dsh-genui-inline-chip', 'aria-label': '删除', onClick: () => remove(idx) }, '✕'))))),
    h('div', { className: 'dsh-genui-other-row' },
      h('input', {
        type: 'text',
        value: draft,
        placeholder: block.placeholder || '新增条目后回车…',
        onChange: (event) => setDraft(event.target.value),
        onKeyDown: (event) => { if (event.key === 'Enter') { event.preventDefault(); add(); } },
      }),
      h('button', { type: 'button', className: 'dsh-genui-inline-chip', disabled: !draft.trim(), onClick: add }, '添加'),
      block.mode
        ? h('button', {
          type: 'button',
          className: 'dsh-genui-inline-chip is-primary',
          disabled: (ctx.disabled && mode !== 'queue') || !list.length,
          onClick: () => ctx.runAction(`${block.label}：${list.join(', ')}`, mode, { label: block.label }),
        }, mode === 'queue' ? '加入队列' : '回填列表')
        : null));
}

function InputRenderer({ block, ctx }) {
  const h = React.createElement;
  const id = React.useId().replace(/[^A-Za-z0-9_-]/g, '');
  const [value, setValue] = useBoundState(ctx, 'input', block.bind, block.value ?? '');
  const isNumber = block.kind === 'number';
  return h('div', { className: 'dsh-genui-field' },
    h('label', { htmlFor: id }, ctx.interpolate(block.label)),
    h('input', {
      id,
      type: isNumber ? 'number' : 'text',
      value: value ?? '',
      placeholder: block.placeholder || undefined,
      onChange: (event) => setValue(isNumber ? (event.target.value === '' ? '' : Number(event.target.value)) : event.target.value),
    }));
}

function TextareaRenderer({ block, ctx }) {
  const h = React.createElement;
  const id = React.useId().replace(/[^A-Za-z0-9_-]/g, '');
  const [value, setValue] = useBoundState(ctx, 'textarea', block.bind, block.value ?? '');
  return h('div', { className: 'dsh-genui-field' },
    h('label', { htmlFor: id }, ctx.interpolate(block.label)),
    h('textarea', {
      id,
      rows: block.rows || 3,
      value: String(value ?? ''),
      placeholder: block.placeholder || undefined,
      onChange: (event) => setValue(event.target.value),
    }));
}

function DateInputRenderer({ block, ctx }) {
  const h = React.createElement;
  const id = React.useId().replace(/[^A-Za-z0-9_-]/g, '');
  const [value, setValue] = useBoundState(ctx, 'date-input', block.bind, block.value ?? '');
  return h('div', { className: 'dsh-genui-field' },
    h('label', { htmlFor: id }, ctx.interpolate(block.label)),
    h('input', { id, type: 'date', value: String(value ?? ''), onChange: (event) => setValue(event.target.value) }));
}

function RatingRenderer({ block, ctx }) {
  const h = React.createElement;
  const max = Math.max(3, Math.min(10, Number(block.max) || 5));
  const [score, setScore] = useBoundState(ctx, 'rating', block.bind, Number(block.value) || 0);
  return h('div', { className: 'dsh-genui-rating' },
    h('span', { className: 'dsh-genui-input-label' }, ctx.interpolate(block.label)),
    h('div', { className: 'dsh-genui-rating-stars', role: 'radiogroup', 'aria-label': block.label },
      Array.from({ length: max }, (_, idx) => {
        const n = idx + 1;
        const active = n <= Number(score);
        return h('button', {
          key: n,
          type: 'button',
          className: `dsh-genui-star${active ? ' is-active' : ''}`,
          'aria-label': `${n} / ${max}`,
          'aria-pressed': active,
          onClick: () => setScore(n),
        }, '★');
      }),
      h('span', { className: 'dsh-genui-stat-hint' }, `${Number(score) || 0} / ${max}`)));
}

function OptionCardsRenderer({ block, ctx }) {
  const h = React.createElement;
  const multiple = Boolean(block.multiple);
  const mode = block.mode || 'queue';
  const [selected, setSelected] = ctx.useCardState('option-cards', []);
  const toggle = (item, idx) => {
    const id = item.id || item.title || String(idx);
    if (!multiple) {
      setSelected([id]);
      const prompt = item.prompt ? ctx.interpolate(item.prompt) : `选择方案：${item.title}`;
      ctx.runAction(prompt, mode, { kind: 'choice', label: item.title });
      return;
    }
    const next = selected.includes(id) ? selected.filter((v) => v !== id) : [...selected, id];
    setSelected(next);
  };
  const submitMultiple = () => {
    const chosen = block.items.filter((item, idx) => selected.includes(item.id || item.title || String(idx)));
    if (!chosen.length) return;
    ctx.runAction(`已选方案：${chosen.map((item) => item.title).join('、')}`, mode, { kind: 'choice', label: '多选方案' });
  };
  return h('div', { className: 'dsh-genui-option-cards-wrap' },
    h('div', { className: 'dsh-genui-option-cards' }, block.items.map((item, idx) => {
      const id = item.id || item.title || String(idx);
      const active = selected.includes(id);
      return h('div', { key: id, className: `dsh-genui-option-card dsh-genui-tone-${item.tone || 'neutral'}${active ? ' is-active' : ''}` },
        h('button', {
          type: 'button',
          className: 'dsh-genui-option-card-btn',
          disabled: ctx.disabled && mode !== 'queue',
          onClick: () => toggle(item, idx),
        },
        h('div', { className: 'dsh-genui-option-card-head' },
          h('strong', null, ctx.interpolate(item.title)),
          item.badge ? h('span', { className: `dsh-genui-badge dsh-genui-tone-${item.tone || 'info'}` }, item.badge) : null),
        item.description ? h('p', null, ctx.interpolate(item.description)) : null),
        block.commentable ? h('div', { className: 'dsh-genui-option-card-foot' }, h(CommentInlineTrigger, { sessionId: ctx.sessionId, targetLabel: item.title, source: 'option_cards' })) : null);
    })),
    multiple
      ? h('button', { type: 'button', className: 'dsh-genui-inline-chip is-primary', disabled: !selected.length || (ctx.disabled && mode !== 'queue'), onClick: submitMultiple }, `提交已选 (${selected.length})`)
      : null,
    block.allowOther ? h(OtherInlineBox, { label: '其他方案', mode: 'queue', promptPrefix: '补充方案：', ctx }) : null);
}

function SwatchesRenderer({ block, ctx }) {
  const h = React.createElement;
  const [selected, setSelected] = useBoundState(ctx, 'swatches', block.bind, block.value ?? block.items[0]?.name ?? '');
  return h('div', { className: 'dsh-genui-swatches' },
    block.label ? h('div', { className: 'dsh-genui-input-label' }, ctx.interpolate(block.label)) : null,
    h('div', { className: 'dsh-genui-swatches-row', role: 'group', 'aria-label': block.label || '色板' }, block.items.map((item) => h('button', {
      key: item.name,
      type: 'button',
      className: `dsh-genui-swatch${selected === item.name ? ' is-active' : ''}`,
      'aria-pressed': selected === item.name,
      onClick: () => setSelected(item.name),
    },
    h('span', { className: 'dsh-genui-swatch-dot', style: { backgroundColor: item.color }, 'aria-hidden': true }),
    h('span', null, item.name)))));
}

function EditableTableRenderer({ block, ctx }) {
  const h = React.createElement;
  const [rows, setRows] = ctx.useCardState('editable-table', block.rows.map((row) => ({ ...row })));
  const mode = block.mode || 'queue';
  const updateCell = (rowIdx, key, raw, kind) => {
    setRows((current) => current.map((row, idx) => (idx === rowIdx
      ? { ...row, [key]: kind === 'number' ? (raw === '' ? 0 : Number(raw)) : raw }
      : row)));
  };
  const totals = Object.fromEntries(block.columns.filter((c) => c.kind === 'number').map((c) => [
    c.key,
    rows.reduce((sum, row) => sum + (Number.isFinite(Number(row[c.key])) ? Number(row[c.key]) : 0), 0),
  ]));
  const submit = () => {
    const lines = rows.map((row) => block.columns.map((c) => `${c.title}=${row[c.key] ?? ''}`).join(', '));
    const prefix = block.submitPrompt ? `${ctx.interpolate(block.submitPrompt)}\n` : '更新后的表格数据：\n';
    ctx.runAction(`${prefix}${lines.join('\n')}`, mode, { label: '可编辑表格' });
  };
  return h('div', { className: 'dsh-genui-editable-table' },
    h('div', { className: 'dsh-genui-table-wrap' },
      h('table', { className: 'dsh-genui-table' },
        h('thead', null, h('tr', null, block.columns.map((col) => h('th', { key: col.key, scope: 'col' }, col.title)))),
        h('tbody', null, rows.map((row, rowIdx) => h('tr', { key: rowIdx }, block.columns.map((col) => h('td', { key: col.key },
          h('input', {
            type: col.kind === 'number' ? 'number' : 'text',
            className: 'dsh-genui-cell-input',
            value: row[col.key] ?? '',
            onChange: (event) => updateCell(rowIdx, col.key, event.target.value, col.kind),
          })))))),
        Object.keys(totals).length
          ? h('tfoot', null, h('tr', null, block.columns.map((col, idx) => h('td', { key: col.key, className: 'dsh-genui-numeric' },
            Object.hasOwn(totals, col.key) ? h('strong', null, String(Number(totals[col.key].toPrecision(10)))) : (idx === 0 ? '合计' : '')))))
          : null)),
    block.submitPrompt || block.mode
      ? h('button', { type: 'button', className: 'dsh-genui-inline-chip is-primary', disabled: ctx.disabled && mode !== 'queue', onClick: submit }, mode === 'queue' ? '加入待发送回复' : '提交表格修改')
      : null);
}

function ButtonRenderer({ block, ctx }) {
  const h = React.createElement;
  const mode = block.mode || 'draft';
  return h('button', {
    type: 'button',
    className: `dsh-genui-button dsh-genui-tone-${block.tone || 'neutral'}`,
    disabled: ctx.disabled && mode !== 'queue',
    title: block.hint || undefined,
    onClick: () => ctx.runAction(ctx.interpolate(block.prompt), mode, { label: ctx.interpolate(block.label) }),
  },
  h('span', null, ctx.interpolate(block.label)),
  block.hint ? h('span', { className: 'dsh-genui-button-hint' }, ctx.interpolate(block.hint)) : null);
}

function FollowUpsRenderer({ block, ctx }) {
  const h = React.createElement;
  const mode = block.mode || 'draft';
  return h('div', { className: 'dsh-genui-followups', role: 'group', 'aria-label': '推荐下一步' },
    block.items.map((item, idx) => {
      const label = typeof item === 'string' ? item : item.label;
      const prompt = typeof item === 'string' ? item : item.prompt;
      return h('button', {
        key: idx,
        type: 'button',
        className: 'dsh-genui-followup-chip',
        disabled: ctx.disabled && mode !== 'queue',
        onClick: () => ctx.runAction(ctx.interpolate(prompt), mode, { label: ctx.interpolate(label) }),
      }, `↳ ${ctx.interpolate(label)}`);
    }));
}

function OtherRenderer({ block, ctx }) {
  const h = React.createElement;
  return h(OtherInlineBox, {
    label: block.label || '其他补充',
    placeholder: block.placeholder || '输入未列出的要求或选项…',
    mode: block.mode || 'queue',
    promptPrefix: block.promptPrefix || '',
    ctx,
  });
}


function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

function TimerRenderer({ block, ctx }) {
  const h = React.createElement;
  const mode = block.mode || 'countdown';
  const initial = mode === 'countdown' ? (block.seconds ?? 300) : 0;
  const [seconds, setSeconds] = React.useState(initial);
  const [running, setRunning] = React.useState(false);

  React.useEffect?.(() => {
    if (!running) return undefined;
    const id = setInterval(() => {
      setSeconds((current) => {
        if (mode === 'countdown') {
          if (current <= 1) {
            setRunning(false);
            return 0;
          }
          return current - 1;
        }
        return current + 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, mode]);

  return h('div', { className: 'dsh-genui-timer' },
    h('div', { className: 'dsh-genui-timer-info' },
      h('span', { className: 'dsh-genui-stat-hint' }, ctx.interpolate(block.label || (mode === 'countdown' ? '倒计时' : '秒表'))),
      h('strong', { className: 'dsh-genui-timer-clock' }, formatClock(seconds))),
    h('div', { className: 'dsh-genui-timer-controls' },
      h('button', { type: 'button', className: 'dsh-genui-inline-chip is-primary', onClick: () => setRunning((v) => !v) }, running ? '暂停' : '开始'),
      h('button', { type: 'button', className: 'dsh-genui-inline-chip', onClick: () => { setRunning(false); setSeconds(initial); } }, '重置')));
}

function QuizRenderer({ block, ctx }) {
  const h = React.createElement;
  const [answers, setAnswers] = ctx.useCardState('quiz', {});
  const total = block.questions.length;
  const answered = Object.keys(answers).length;
  const correct = block.questions.filter((q, idx) => answers[idx] === q.answer).length;
  return h('div', { className: 'dsh-genui-quiz' },
    h('div', { className: 'dsh-genui-quiz-head' },
      h('strong', null, ctx.interpolate(block.title || '知识自测')),
      h('span', { className: 'dsh-genui-badge dsh-genui-tone-info' }, `得分 ${correct} / ${total}（已答 ${answered}）`)),
    block.questions.map((q, qIdx) => {
      const picked = answers[qIdx];
      const hasPicked = picked !== undefined;
      return h('div', { key: qIdx, className: 'dsh-genui-quiz-q' },
        h('div', { className: 'dsh-genui-quiz-prompt' }, `${qIdx + 1}. ${ctx.interpolate(q.question)}`),
        h('div', { className: 'dsh-genui-quiz-options' }, q.options.map((opt, oIdx) => {
          let cls = 'dsh-genui-quiz-opt';
          if (hasPicked && oIdx === q.answer) cls += ' is-correct';
          else if (hasPicked && oIdx === picked && oIdx !== q.answer) cls += ' is-wrong';
          return h('button', {
            key: oIdx,
            type: 'button',
            className: cls,
            onClick: () => setAnswers((cur) => ({ ...cur, [qIdx]: oIdx })),
          }, opt);
        })),
        hasPicked && q.explanation
          ? h('div', { className: 'dsh-genui-quiz-exp' }, ctx.interpolate(q.explanation))
          : null);
    }));
}

function FlashcardsRenderer({ block, ctx }) {
  const h = React.createElement;
  const [index, setIndex] = ctx.useCardState('flashcard-idx', 0);
  const [flipped, setFlipped] = React.useState(false);
  const total = block.items.length;
  const safe = index >= 0 && index < total ? index : 0;
  const card = block.items[safe];
  const step = (next) => {
    setIndex(next);
    setFlipped(false);
  };
  return h('div', { className: 'dsh-genui-flashcard-wrap' },
    h('button', {
      type: 'button',
      className: `dsh-genui-flashcard${flipped ? ' is-flipped' : ''}`,
      onClick: () => setFlipped((v) => !v),
    },
    h('div', { className: 'dsh-genui-flashcard-meta' },
      h('span', { className: 'dsh-genui-badge dsh-genui-tone-info' }, flipped ? '答案' : '问题'),
      card.tag ? h('span', { className: 'dsh-genui-badge dsh-genui-tone-neutral' }, card.tag) : null),
    h('div', { className: 'dsh-genui-flashcard-body' }, ctx.interpolate(flipped ? card.back : card.front)),
    h('div', { className: 'dsh-genui-stat-hint' }, '点击翻转卡片')),
    h('div', { className: 'dsh-genui-carousel-controls' },
      h('button', { type: 'button', className: 'dsh-genui-inline-chip', disabled: safe <= 0, onClick: () => step(safe - 1) }, '上一张'),
      h('span', { className: 'dsh-genui-carousel-index' }, `${safe + 1} / ${total}`),
      h('button', { type: 'button', className: 'dsh-genui-inline-chip', disabled: safe >= total - 1, onClick: () => step(safe + 1) }, '下一张')));
}

function WalkthroughRenderer({ block, ctx }) {
  const h = React.createElement;
  const [stepIndex, setStepIndex] = ctx.useCardState('walkthrough', 0);
  const total = block.steps.length;
  const safe = stepIndex >= 0 && stepIndex < total ? stepIndex : 0;
  const current = block.steps[safe];
  return h('div', { className: 'dsh-genui-walkthrough' },
    h('div', { className: 'dsh-genui-carousel-bar' },
      h('strong', null, ctx.interpolate(block.title || '分步引导')),
      h('span', { className: 'dsh-genui-badge dsh-genui-tone-info' }, `步骤 ${safe + 1} / ${total}`)),
    h('div', { className: 'dsh-genui-walkthrough-body' },
      h('h4', null, ctx.interpolate(current.title)),
      h('p', null, ctx.interpolate(current.body)),
      current.code ? h('pre', { className: 'dsh-genui-walkthrough-code' }, h('code', null, current.code)) : null),
    h('div', { className: 'dsh-genui-carousel-controls' },
      h('button', { type: 'button', className: 'dsh-genui-inline-chip', disabled: safe <= 0, onClick: () => setStepIndex(safe - 1) }, '上一步'),
      h('button', { type: 'button', className: 'dsh-genui-inline-chip is-primary', disabled: safe >= total - 1, onClick: () => setStepIndex(safe + 1) }, '下一步')));
}


function ChangesRenderer({ block, ctx }) {
  const h = React.createElement;
  const toneMap = { added: 'success', modified: 'info', deleted: 'error', renamed: 'warn' };
  const labelMap = { added: 'A', modified: 'M', deleted: 'D', renamed: 'R' };
  return h('div', { className: 'dsh-genui-changes' },
    block.title ? h('div', { className: 'dsh-genui-section-title' }, ctx.interpolate(block.title)) : null,
    h('ul', { className: 'dsh-genui-changes-list' }, block.files.map((file, idx) => {
      const status = file.status || 'modified';
      return h('li', { key: idx },
        h('span', { className: `dsh-genui-badge dsh-genui-tone-${toneMap[status] || 'neutral'}` }, labelMap[status] || status),
        h('code', { className: 'dsh-genui-file-path' }, file.path),
        h('span', { className: 'dsh-genui-diff-counts' },
          file.additions !== undefined ? h('span', { className: 'is-add' }, `+${file.additions}`) : null,
          file.deletions !== undefined ? h('span', { className: 'is-del' }, `-${file.deletions}`) : null));
    })));
}

function CommitsRenderer({ block, ctx }) {
  const h = React.createElement;
  return h('ul', { className: 'dsh-genui-commits' }, block.items.map((item, idx) => h('li', { key: idx },
    h('code', { className: 'dsh-genui-commit-sha' }, item.sha.slice(0, 10)),
    h('span', { className: 'dsh-genui-commit-msg' }, ctx.interpolate(item.message)),
    item.author || item.at
      ? h('span', { className: 'dsh-genui-stat-hint' }, [item.author, item.at].filter(Boolean).join(' · '))
      : null)));
}

function PullRequestRenderer({ block, ctx }) {
  const h = React.createElement;
  const state = block.state || 'open';
  const toneMap = { open: 'success', merged: 'info', draft: 'neutral', closed: 'error' };
  return h('div', { className: `dsh-genui-pr dsh-genui-tone-${toneMap[state] || 'neutral'}` },
    h('div', { className: 'dsh-genui-pr-head' },
      h('span', { className: `dsh-genui-badge dsh-genui-tone-${toneMap[state] || 'neutral'}` }, state),
      block.number !== undefined ? h('code', null, `#${block.number}`) : null,
      h('strong', null, ctx.interpolate(block.title))),
    h('div', { className: 'dsh-genui-pr-meta' },
      block.author ? h('span', null, `作者：${block.author}`) : null,
      block.branch ? h('code', null, block.branch) : null,
      block.additions !== undefined || block.deletions !== undefined
        ? h('span', { className: 'dsh-genui-diff-counts' },
          block.additions !== undefined ? h('span', { className: 'is-add' }, `+${block.additions}`) : null,
          block.deletions !== undefined ? h('span', { className: 'is-del' }, `-${block.deletions}`) : null)
        : null,
      block.checks ? h('span', { className: 'dsh-genui-badge dsh-genui-tone-success' }, block.checks) : null));
}

function ThreadsRenderer({ block, ctx }) {
  const h = React.createElement;
  return h('div', { className: 'dsh-genui-threads' }, block.items.map((thread, idx) => h('details', { key: idx, className: 'dsh-genui-thread', open: !thread.resolved },
    h('summary', null,
      h('span', { className: `dsh-genui-badge dsh-genui-tone-${thread.resolved ? 'success' : 'warn'}` }, thread.resolved ? '已解决' : '讨论中'),
      h('strong', null, ctx.interpolate(thread.title)),
      thread.file ? h('code', { className: 'dsh-genui-source-ref' }, thread.file) : null),
    h('ul', { className: 'dsh-genui-thread-msgs' }, thread.messages.map((msg, mIdx) => h('li', { key: mIdx },
      h('strong', null, `${msg.author}：`),
      h('span', null, ctx.interpolate(msg.text))))))));
}

function TestsRenderer({ block, ctx }) {
  const h = React.createElement;
  const [filter, setFilter] = React.useState('all');
  const skipped = block.skipped || 0;
  const cases = (block.cases || []).filter((c) => filter === 'all' || c.status === filter);
  return h('div', { className: 'dsh-genui-tests' },
    h('div', { className: 'dsh-genui-tests-head' },
      h('strong', null, ctx.interpolate(block.suite || '测试结果')),
      h('div', { className: 'dsh-genui-tests-badges' },
        h('span', { className: 'dsh-genui-badge dsh-genui-tone-success' }, `通过 ${block.passed}`),
        h('span', { className: `dsh-genui-badge dsh-genui-tone-${block.failed > 0 ? 'error' : 'neutral'}` }, `失败 ${block.failed}`),
        skipped ? h('span', { className: 'dsh-genui-badge dsh-genui-tone-warn' }, `跳过 ${skipped}`) : null,
        block.duration ? h('span', { className: 'dsh-genui-stat-hint' }, block.duration) : null)),
    block.cases?.length
      ? h('div', { className: 'dsh-genui-filter-bar' }, ['all', 'pass', 'fail', 'skip'].map((key) => h('button', {
        key,
        type: 'button',
        className: `dsh-genui-inline-chip${filter === key ? ' is-primary' : ''}`,
        onClick: () => setFilter(key),
      }, key)))
      : null,
    cases.length
      ? h('ul', { className: 'dsh-genui-tests-list' }, cases.map((c, idx) => h('li', { key: idx },
        h('span', { className: `dsh-genui-badge dsh-genui-tone-${c.status === 'pass' ? 'success' : c.status === 'fail' ? 'error' : 'warn'}` }, c.status),
        h('span', { className: 'dsh-genui-test-name' }, c.name),
        c.duration ? h('span', { className: 'dsh-genui-stat-hint' }, c.duration) : null,
        c.error ? h('div', { className: 'dsh-genui-test-err' }, c.error) : null)))
      : null);
}

function JsonRenderer({ block, ctx }) {
  const h = React.createElement;
  let formatted = '';
  try {
    formatted = JSON.stringify(block.data, null, 2);
  } catch {
    formatted = String(block.data);
  }
  return h('details', { className: 'dsh-genui-json', open: !block.collapsed },
    h('summary', null, ctx.interpolate(block.title || 'JSON 数据')),
    h('pre', null, h('code', null, formatted)));
}


function LogsRenderer({ block, ctx }) {
  const h = React.createElement;
  const [level, setLevel] = React.useState('all');
  const [query, setQuery] = React.useState('');
  const q = query.trim().toLowerCase();
  const visible = block.entries.filter((entry) => {
    if (level !== 'all' && (entry.level || 'info') !== level) return false;
    if (!q) return true;
    return entry.message.toLowerCase().includes(q) || String(entry.source || '').toLowerCase().includes(q);
  });
  return h('div', { className: 'dsh-genui-logs' },
    h('div', { className: 'dsh-genui-logs-bar' },
      block.title ? h('strong', null, ctx.interpolate(block.title)) : null,
      h('div', { className: 'dsh-genui-filter-bar' }, ['all', 'debug', 'info', 'warn', 'error'].map((lv) => h('button', {
        key: lv,
        type: 'button',
        className: `dsh-genui-inline-chip${level === lv ? ' is-primary' : ''}`,
        onClick: () => setLevel(lv),
      }, lv))),
      h('input', {
        type: 'search',
        className: 'dsh-genui-mini-search',
        placeholder: '过滤日志…',
        value: query,
        onChange: (event) => setQuery(event.target.value),
      })),
    h('ul', { className: 'dsh-genui-logs-list' }, visible.map((entry, idx) => h('li', { key: idx, className: `dsh-genui-log-${entry.level || 'info'}` },
      entry.at ? h('time', null, entry.at) : null,
      h('span', { className: 'dsh-genui-log-lvl' }, (entry.level || 'info').toUpperCase()),
      entry.source ? h('code', null, entry.source) : null,
      h('span', { className: 'dsh-genui-log-msg' }, entry.message)))));
}

function StackTraceRenderer({ block }) {
  const h = React.createElement;
  const [showAll, setShowAll] = React.useState(true);
  const frames = showAll ? block.frames : block.frames.filter((frame) => frame.app !== false);
  return h('div', { className: 'dsh-genui-stacktrace' },
    h('div', { className: 'dsh-genui-stacktrace-head' },
      h('strong', null, block.error),
      block.frames.some((f) => f.app === false)
        ? h('button', { type: 'button', className: 'dsh-genui-inline-chip', onClick: () => setShowAll((v) => !v) }, showAll ? '仅看业务帧' : '显示全部栈帧')
        : null),
    h('ol', { className: 'dsh-genui-stacktrace-frames' }, frames.map((frame, idx) => h('li', { key: idx, className: frame.app === false ? 'is-vendor' : 'is-app' },
      h('span', { className: 'dsh-genui-frame-fn' }, frame.fn || '<anonymous>'),
      h('code', null, `${frame.file}${frame.line ? `:${frame.line}` : ''}${frame.col ? `:${frame.col}` : ''}`)))));
}

function FindingsRenderer({ block, ctx }) {
  const h = React.createElement;
  const [severity, setSeverity] = React.useState('all');
  const toneMap = { critical: 'error', high: 'error', medium: 'warn', low: 'info', info: 'neutral' };
  const items = block.items.filter((item) => severity === 'all' || (item.severity || 'medium') === severity);
  return h('div', { className: 'dsh-genui-findings' },
    h('div', { className: 'dsh-genui-findings-head' },
      block.title ? h('strong', null, ctx.interpolate(block.title)) : null,
      h('div', { className: 'dsh-genui-filter-bar' }, ['all', 'critical', 'high', 'medium', 'low', 'info'].map((sv) => h('button', {
        key: sv,
        type: 'button',
        className: `dsh-genui-inline-chip${severity === sv ? ' is-primary' : ''}`,
        onClick: () => setSeverity(sv),
      }, sv)))),
    h('ul', { className: 'dsh-genui-findings-list' }, items.map((item, idx) => {
      const sv = item.severity || 'medium';
      return h('li', { key: idx, className: `dsh-genui-finding dsh-genui-tone-${toneMap[sv] || 'neutral'}` },
        h('div', { className: 'dsh-genui-finding-row' },
          h('span', { className: `dsh-genui-badge dsh-genui-tone-${toneMap[sv] || 'neutral'}` }, sv),
          h('strong', null, ctx.interpolate(item.title)),
          item.location ? h('code', { className: 'dsh-genui-source-ref' }, item.location) : null,
          block.commentable ? h(CommentInlineTrigger, { sessionId: ctx.sessionId, targetLabel: item.title, source: 'findings' }) : null),
        item.detail ? h('p', { className: 'dsh-genui-finding-detail' }, ctx.interpolate(item.detail)) : null);
    })));
}

function CoverageRenderer({ block }) {
  const h = React.createElement;
  const tone = (pct) => (pct >= 80 ? 'success' : pct >= 60 ? 'warn' : 'error');
  return h('div', { className: 'dsh-genui-coverage' },
    block.total !== undefined
      ? h('div', { className: 'dsh-genui-coverage-head' },
        h('strong', null, '总体覆盖率'),
        h('span', { className: `dsh-genui-badge dsh-genui-tone-${tone(block.total)}` }, `${block.total}%`))
      : null,
    h('div', { className: 'dsh-genui-progress-list' }, block.items.map((item, idx) => h('div', { key: idx, className: 'dsh-genui-progress-item' },
      h('div', { className: 'dsh-genui-progress-label' },
        h('code', null, item.name),
        h('span', { className: 'dsh-genui-progress-value' }, `行 ${item.lines}%${item.branches !== undefined ? ` · 分支 ${item.branches}%` : ''}`)),
      h('progress', { className: `dsh-genui-progress dsh-genui-tone-${tone(item.lines)}`, max: 100, value: Math.min(100, Math.max(0, item.lines)) })))));
}

function DependenciesRenderer({ block }) {
  const h = React.createElement;
  const toneMap = { ok: 'success', outdated: 'warn', vulnerable: 'error' };
  return h('ul', { className: 'dsh-genui-deps' }, block.items.map((item, idx) => {
    const status = item.status || 'ok';
    return h('li', { key: idx },
      h('code', { className: 'dsh-genui-dep-name' }, item.name),
      h('span', { className: 'dsh-genui-dep-ver' }, `${item.version}${item.latest ? ` → ${item.latest}` : ''}`),
      h('span', { className: `dsh-genui-badge dsh-genui-tone-${toneMap[status] || 'neutral'}` }, status));
  }));
}

function PipelineRenderer({ block, ctx }) {
  const h = React.createElement;
  const toneMap = { success: 'success', running: 'info', failed: 'error', pending: 'neutral', skipped: 'warn' };
  const glyphMap = { success: '✓', running: '●', failed: '✕', pending: '○', skipped: '–' };
  return h('div', { className: 'dsh-genui-pipeline' },
    block.name ? h('div', { className: 'dsh-genui-section-title' }, ctx.interpolate(block.name)) : null,
    h('ol', { className: 'dsh-genui-pipeline-stages' }, block.stages.map((stage, idx) => {
      const status = stage.status || 'pending';
      return h('li', { key: idx, className: `dsh-genui-stage dsh-genui-tone-${toneMap[status] || 'neutral'}` },
        h('span', { className: 'dsh-genui-stage-glyph', 'aria-hidden': true }, glyphMap[status] || '○'),
        h('strong', null, ctx.interpolate(stage.name)),
        stage.duration ? h('span', { className: 'dsh-genui-stat-hint' }, stage.duration) : null);
    })));
}

function BenchmarkRenderer({ block, ctx }) {
  const h = React.createElement;
  const maxVal = Math.max(1e-9, ...block.items.map((item) => item.value));
  const bestVal = block.lowerIsBetter === false
    ? Math.max(...block.items.map((item) => item.value))
    : Math.min(...block.items.map((item) => item.value));
  return h('div', { className: 'dsh-genui-benchmark' },
    block.title ? h('div', { className: 'dsh-genui-section-title' }, ctx.interpolate(block.title)) : null,
    h('div', { className: 'dsh-genui-benchmark-list' }, block.items.map((item, idx) => {
      const pct = Math.max(2, (item.value / maxVal) * 100);
      const isBest = item.value === bestVal;
      return h('div', { key: idx, className: 'dsh-genui-benchmark-row' },
        h('div', { className: 'dsh-genui-progress-label' },
          h('span', null, ctx.interpolate(item.name), isBest ? h('span', { className: 'dsh-genui-badge dsh-genui-tone-success' }, '最优') : null),
          h('span', { className: 'dsh-genui-progress-value' }, `${item.value}${block.unit ? ` ${block.unit}` : ''}${item.delta ? ` (${item.delta})` : ''}`)),
        h('div', { className: 'dsh-genui-bench-track' },
          h('div', { className: `dsh-genui-bench-bar${isBest ? ' is-best' : ''}`, style: { width: `${pct.toFixed(2)}%` } })));
    })));
}

function WaterfallRenderer({ block, ctx }) {
  const h = React.createElement;
  const totalEnd = Math.max(1e-9, ...block.spans.map((span) => span.start + span.duration));
  const unit = block.unit || 'ms';
  return h('div', { className: 'dsh-genui-waterfall' },
    block.title ? h('div', { className: 'dsh-genui-section-title' }, ctx.interpolate(block.title)) : null,
    h('div', { className: 'dsh-genui-waterfall-rows' }, block.spans.map((span, idx) => {
      const leftPct = (span.start / totalEnd) * 100;
      const widthPct = Math.max(1.5, (span.duration / totalEnd) * 100);
      return h('div', { key: idx, className: 'dsh-genui-waterfall-row' },
        h('span', { className: 'dsh-genui-waterfall-label' }, ctx.interpolate(span.label)),
        h('div', { className: 'dsh-genui-waterfall-track' },
          h('div', {
            className: `dsh-genui-waterfall-bar dsh-genui-tone-${span.tone || 'info'}`,
            style: { left: `${leftPct.toFixed(2)}%`, width: `${Math.min(100 - leftPct, widthPct).toFixed(2)}%` },
            title: `${span.label}: ${span.start}${unit} + ${span.duration}${unit}`,
          })),
        h('span', { className: 'dsh-genui-waterfall-dur' }, `${span.duration}${unit}`));
    })));
}

function layoutTreemap(items, x, y, w, h) {
  const sorted = [...items].sort((a, b) => b.value - a.value);
  const total = sorted.reduce((sum, item) => sum + item.value, 0) || 1;
  const rects = [];
  let cx = x;
  let cy = y;
  let rw = w;
  let rh = h;
  let remaining = total;
  for (const item of sorted) {
    const share = item.value / remaining;
    if (rw >= rh) {
      const width = rw * share;
      rects.push({ item, x: cx, y: cy, w: width, h: rh });
      cx += width;
      rw -= width;
    } else {
      const height = rh * share;
      rects.push({ item, x: cx, y: cy, w: rw, h: height });
      cy += height;
      rh -= height;
    }
    remaining -= item.value;
  }
  return rects;
}

function TreemapRenderer({ block, ctx }) {
  const h = React.createElement;
  const width = 600;
  const height = 200;
  const rects = layoutTreemap(block.items, 0, 0, width, height);
  const unit = block.unit ? ` ${block.unit}` : '';
  return h('figure', { className: 'dsh-genui-treemap' },
    block.title ? h('figcaption', null, ctx.interpolate(block.title)) : null,
    h('svg', { viewBox: `0 0 ${width} ${height}`, className: 'dsh-genui-treemap-svg', role: 'img', 'aria-label': block.title || '比例树图' },
      rects.map(({ item, x, y, w, h: rh }, idx) => h('g', { key: idx, className: `dsh-genui-treemap-cell dsh-genui-tone-${item.tone || 'neutral'} dsh-genui-series-${idx % 8}` },
        h('rect', { x: x + 2, y: y + 2, width: Math.max(2, w - 4), height: Math.max(2, rh - 4), rx: 6 }),
        w > 70 && rh > 34
          ? h('text', { x: x + 10, y: y + 22, className: 'dsh-genui-treemap-label' }, item.label)
          : null,
        w > 70 && rh > 50
          ? h('text', { x: x + 10, y: y + 40, className: 'dsh-genui-treemap-val' }, `${item.value}${unit}`)
          : null))));
}


function BoardRenderer({ block, ctx }) {
  const h = React.createElement;
  return h('div', { className: 'dsh-genui-board' }, block.columns.map((col, cIdx) => h('section', { key: cIdx, className: `dsh-genui-board-col dsh-genui-tone-${col.tone || 'neutral'}` },
    h('header', { className: 'dsh-genui-board-head' },
      h('strong', null, ctx.interpolate(col.title)),
      h('span', { className: 'dsh-genui-stat-hint' }, String(col.cards.length))),
    h('ul', { className: 'dsh-genui-board-cards' }, col.cards.map((card, idx) => h('li', { key: idx, className: 'dsh-genui-board-card' },
      h('div', null, ctx.interpolate(card.title)),
      card.tag || card.owner
        ? h('div', { className: 'dsh-genui-board-meta' },
          card.tag ? h('span', { className: 'dsh-genui-badge dsh-genui-tone-neutral' }, card.tag) : null,
          card.owner ? h('span', { className: 'dsh-genui-stat-hint' }, card.owner) : null)
        : null))))));
}

function RoadmapRenderer({ block, ctx }) {
  const h = React.createElement;
  const toneMap = { done: 'success', active: 'info', planned: 'neutral' };
  return h('div', { className: 'dsh-genui-roadmap' }, block.phases.map((phase, idx) => {
    const status = phase.status || 'planned';
    const tone = phase.tone || toneMap[status] || 'neutral';
    return h('div', { key: idx, className: `dsh-genui-roadmap-phase dsh-genui-tone-${tone}` },
      h('div', { className: 'dsh-genui-roadmap-head' },
        h('span', { className: `dsh-genui-badge dsh-genui-tone-${tone}` }, phase.period),
        h('strong', null, ctx.interpolate(phase.title))),
      h('ul', null, phase.items.map((item, iIdx) => h('li', { key: iIdx }, ctx.interpolate(item)))));
  }));
}

function StatusRenderer({ block, ctx }) {
  const h = React.createElement;
  const toneMap = { operational: 'success', degraded: 'warn', outage: 'error', maintenance: 'info' };
  const labelMap = { operational: '正常', degraded: '降级', outage: '故障', maintenance: '维护中' };
  return h('ul', { className: 'dsh-genui-status-list' }, block.items.map((item, idx) => h('li', { key: idx },
    h('span', { className: `dsh-genui-status-dot dsh-genui-tone-${toneMap[item.state] || 'neutral'}`, 'aria-hidden': true }),
    h('strong', null, ctx.interpolate(item.name)),
    item.detail ? h('span', { className: 'dsh-genui-stat-hint' }, ctx.interpolate(item.detail)) : null,
    h('span', { className: `dsh-genui-badge dsh-genui-tone-${toneMap[item.state] || 'neutral'}` }, labelMap[item.state] || item.state))));
}

function PlanRenderer({ block, ctx }) {
  const h = React.createElement;
  const [steps, setSteps] = ctx.useCardState('plan', block.steps.map((step) => ({ ...step })));
  const cycleStatus = (idx) => {
    const order = ['pending', 'active', 'done'];
    setSteps((current) => current.map((step, i) => (i === idx
      ? { ...step, status: order[(order.indexOf(step.status || 'pending') + 1) % order.length] }
      : step)));
  };
  const updateTitle = (idx, title) => {
    setSteps((current) => current.map((step, i) => (i === idx ? { ...step, title } : step)));
  };
  const glyph = { done: '✓', active: '●', pending: '○' };
  const tone = { done: 'success', active: 'info', pending: 'neutral' };
  return h('div', { className: 'dsh-genui-plan' },
    block.title ? h('div', { className: 'dsh-genui-section-title' }, ctx.interpolate(block.title)) : null,
    h('ol', { className: 'dsh-genui-plan-steps' }, steps.map((step, idx) => {
      const st = step.status || 'pending';
      return h('li', { key: step.id || idx, className: `dsh-genui-plan-item dsh-genui-tone-${tone[st]}` },
        h('button', {
          type: 'button',
          className: 'dsh-genui-plan-status-btn',
          'aria-label': `切换步骤状态：${step.title}`,
          onClick: () => cycleStatus(idx),
        }, glyph[st] || '○'),
        h('div', { className: 'dsh-genui-plan-body' },
          block.editable
            ? h('input', {
              type: 'text',
              className: 'dsh-genui-cell-input',
              value: step.title,
              onChange: (event) => updateTitle(idx, event.target.value),
            })
            : h('strong', null, ctx.interpolate(step.title)),
          step.detail ? h('div', { className: 'dsh-genui-stat-hint' }, ctx.interpolate(step.detail)) : null),
        block.commentable !== false
          ? h(CommentInlineTrigger, { sessionId: ctx.sessionId, targetLabel: step.title, source: 'plan' })
          : null);
    })));
}

function DecisionRenderer({ block, ctx }) {
  const h = React.createElement;
  const [weights, setWeights] = ctx.useCardState(
    'decision-weights',
    Object.fromEntries(block.criteria.map((c) => [c.key, c.weight])),
  );
  const mode = block.mode || 'queue';
  const totalWeight = block.criteria.reduce((sum, c) => sum + (Number(weights[c.key]) || 0), 0) || 1;
  const ranked = block.options.map((option) => {
    const weighted = block.criteria.reduce((sum, c) => {
      const w = Number(weights[c.key]) || 0;
      const score = Number(option.scores?.[c.key]) || 0;
      return sum + (score * w) / totalWeight;
    }, 0);
    return { option, score: Number(weighted.toFixed(2)) };
  }).sort((a, b) => b.score - a.score);
  const topScore = ranked[0]?.score ?? 0;

  return h('div', { className: 'dsh-genui-decision' },
    block.title ? h('div', { className: 'dsh-genui-section-title' }, ctx.interpolate(block.title)) : null,
    h('div', { className: 'dsh-genui-decision-weights' }, block.criteria.map((c) => {
      const val = Number(weights[c.key]) ?? c.weight;
      return h('label', { key: c.key, className: 'dsh-genui-decision-weight' },
        h('span', null, `${c.label} (${val})`),
        h('input', {
          type: 'range',
          min: 0,
          max: 100,
          step: 5,
          value: val,
          onChange: (event) => setWeights((cur) => ({ ...cur, [c.key]: Number(event.target.value) })),
        }));
    })),
    h('div', { className: 'dsh-genui-table-wrap' },
      h('table', { className: 'dsh-genui-table' },
        h('thead', null, h('tr', null,
          h('th', { scope: 'col' }, '方案'),
          block.criteria.map((c) => h('th', { key: c.key, scope: 'col', className: 'dsh-genui-table-align-right' }, c.label)),
          h('th', { scope: 'col', className: 'dsh-genui-table-align-right' }, '加权总分'),
          h('th', { scope: 'col' }, '操作'))),
        h('tbody', null, ranked.map(({ option, score }) => h('tr', { key: option.name, className: score === topScore ? 'is-winner' : undefined },
          h('td', null,
            h('strong', null, option.name),
            score === topScore ? h('span', { className: 'dsh-genui-badge dsh-genui-tone-success' }, '推荐') : null,
            option.summary ? h('div', { className: 'dsh-genui-stat-hint' }, option.summary) : null),
          block.criteria.map((c) => h('td', { key: c.key, className: 'dsh-genui-table-align-right dsh-genui-numeric' }, String(option.scores?.[c.key] ?? '—'))),
          h('td', { className: 'dsh-genui-table-align-right dsh-genui-numeric' }, h('strong', null, score.toFixed(2))),
          h('td', null,
            h('div', { className: 'dsh-genui-decision-actions' },
              h('button', {
                type: 'button',
                className: 'dsh-genui-inline-chip is-primary',
                disabled: ctx.disabled && mode !== 'queue',
                onClick: () => ctx.runAction(`按当前权重选择「${option.name}」（加权得分 ${score.toFixed(2)}）`, mode, { label: '决策选择' }),
              }, '选择'),
              block.commentable ? h(CommentInlineTrigger, { sessionId: ctx.sessionId, targetLabel: option.name, source: 'decision' }) : null))))))));
}

function EstimateRenderer({ block, ctx }) {
  const h = React.createElement;
  const [quantities, setQuantities] = ctx.useCardState('estimate-qty', block.items.map((item) => item.quantity));
  const editable = block.editable !== false;
  const prefix = block.currency || '';
  const suffix = block.unit ? ` ${block.unit}` : '';
  const rows = block.items.map((item, idx) => {
    const qty = Number.isFinite(Number(quantities[idx])) ? Number(quantities[idx]) : item.quantity;
    return { item, qty, subtotal: qty * item.rate };
  });
  const total = rows.reduce((sum, r) => sum + r.subtotal, 0);
  const fmt = (n) => Number(n.toFixed(2)).toString();
  return h('div', { className: 'dsh-genui-estimate' },
    block.title ? h('div', { className: 'dsh-genui-section-title' }, ctx.interpolate(block.title)) : null,
    h('div', { className: 'dsh-genui-table-wrap' },
      h('table', { className: 'dsh-genui-table' },
        h('thead', null, h('tr', null,
          h('th', { scope: 'col' }, '条目'),
          h('th', { scope: 'col', className: 'dsh-genui-table-align-right' }, '数量'),
          h('th', { scope: 'col', className: 'dsh-genui-table-align-right' }, '单价/系数'),
          h('th', { scope: 'col', className: 'dsh-genui-table-align-right' }, '小计'))),
        h('tbody', null, rows.map(({ item, qty, subtotal }, idx) => h('tr', { key: idx },
          h('td', null, ctx.interpolate(item.label), item.note ? h('div', { className: 'dsh-genui-stat-hint' }, item.note) : null),
          h('td', { className: 'dsh-genui-table-align-right dsh-genui-numeric' },
            editable
              ? h('input', {
                type: 'number',
                min: 0,
                step: 'any',
                className: 'dsh-genui-cell-input dsh-genui-num-input',
                value: qty,
                onChange: (event) => {
                  const val = Math.max(0, Number(event.target.value) || 0);
                  setQuantities((cur) => cur.map((q, i) => (i === idx ? val : q)));
                },
              })
              : fmt(qty)),
          h('td', { className: 'dsh-genui-table-align-right dsh-genui-numeric' }, `${prefix}${fmt(item.rate)}`),
          h('td', { className: 'dsh-genui-table-align-right dsh-genui-numeric' }, `${prefix}${fmt(subtotal)}${suffix}`)))),
        h('tfoot', null, h('tr', null,
          h('td', { colSpan: 3 }, h('strong', null, '合计')),
          h('td', { className: 'dsh-genui-table-align-right dsh-genui-numeric' }, h('strong', null, `${prefix}${fmt(total)}${suffix}`)))))));
}

function EnvironmentsRenderer({ block }) {
  const h = React.createElement;
  const toneMap = { healthy: 'success', deploying: 'info', degraded: 'warn', paused: 'neutral' };
  return h('div', { className: 'dsh-genui-envs' }, block.items.map((env, idx) => {
    const status = env.status || 'healthy';
    return h('div', { key: idx, className: `dsh-genui-env dsh-genui-tone-${toneMap[status] || 'neutral'}` },
      h('div', { className: 'dsh-genui-env-head' },
        h('strong', null, env.name),
        h('span', { className: `dsh-genui-badge dsh-genui-tone-${toneMap[status] || 'neutral'}` }, status)),
      h('code', null, env.version),
      env.updatedAt ? h('div', { className: 'dsh-genui-stat-hint' }, env.updatedAt) : null);
  }));
}


function AcceptanceRenderer({ block, ctx }) {
  const h = React.createElement;
  const toneMap = { pass: 'success', fail: 'error', pending: 'neutral' };
  const glyphMap = { pass: '✓', fail: '✕', pending: '○' };
  return h('div', { className: 'dsh-genui-acceptance' },
    block.title ? h('div', { className: 'dsh-genui-section-title' }, ctx.interpolate(block.title)) : null,
    h('ul', { className: 'dsh-genui-acceptance-list' }, block.criteria.map((item, idx) => h('li', { key: idx, className: `dsh-genui-tone-${toneMap[item.status] || 'neutral'}` },
      h('span', { className: `dsh-genui-badge dsh-genui-tone-${toneMap[item.status] || 'neutral'}` }, `${glyphMap[item.status] || '○'} ${item.status}`),
      h('div', { className: 'dsh-genui-acceptance-body' },
        h('span', null, ctx.interpolate(item.text)),
        item.evidence ? h('code', { className: 'dsh-genui-source-ref' }, item.evidence) : null)))));
}

function CompareRenderer({ block, ctx }) {
  const h = React.createElement;
  return h('div', { className: 'dsh-genui-compare' },
    block.title ? h('div', { className: 'dsh-genui-section-title' }, ctx.interpolate(block.title)) : null,
    h('div', { className: 'dsh-genui-table-wrap' },
      h('table', { className: 'dsh-genui-table' },
        h('thead', null, h('tr', null,
          h('th', { scope: 'col' }, '维度'),
          block.options.map((opt, idx) => h('th', { key: idx, scope: 'col' }, ctx.interpolate(opt))))),
        h('tbody', null, block.rows.map((row, idx) => h('tr', { key: idx },
          h('th', { scope: 'row' }, ctx.interpolate(row.aspect)),
          block.options.map((_, cIdx) => h('td', { key: cIdx }, ctx.interpolate(row.values[cIdx] ?? '—')))))))));
}

function TranscriptRenderer({ block, ctx }) {
  const h = React.createElement;
  const [query, setQuery] = React.useState('');
  const q = query.trim().toLowerCase();
  const visible = block.entries.filter((entry) => !q
    || entry.speaker.toLowerCase().includes(q)
    || entry.text.toLowerCase().includes(q));
  return h('div', { className: 'dsh-genui-transcript' },
    h('div', { className: 'dsh-genui-logs-bar' },
      block.title ? h('strong', null, ctx.interpolate(block.title)) : null,
      h('input', {
        type: 'search',
        className: 'dsh-genui-mini-search',
        placeholder: '检索记录…',
        value: query,
        onChange: (event) => setQuery(event.target.value),
      })),
    h('ol', { className: 'dsh-genui-transcript-list' }, visible.map((entry, idx) => h('li', { key: idx },
      h('div', { className: 'dsh-genui-transcript-meta' },
        h('strong', null, entry.speaker),
        entry.at ? h('time', null, entry.at) : null),
      h('p', null, ctx.interpolate(entry.text))))));
}

function ProvenanceRenderer({ block, ctx }) {
  const h = React.createElement;
  const verified = block.verified !== false;
  return h('div', { className: `dsh-genui-provenance dsh-genui-tone-${verified ? 'success' : 'warn'}` },
    h('div', { className: 'dsh-genui-provenance-head' },
      h('div', null,
        block.title ? h('div', { className: 'dsh-genui-stat-hint' }, ctx.interpolate(block.title)) : null,
        h('strong', null, ctx.interpolate(block.subject))),
      h('span', { className: `dsh-genui-badge dsh-genui-tone-${verified ? 'success' : 'warn'}` }, verified ? '✓ 已校验' : '待验证')),
    h('dl', { className: 'dsh-genui-kv dsh-genui-kv-columns-2' }, block.items.map((item, idx) => h('div', { key: idx, className: 'dsh-genui-kv-item' },
      h('dt', null, item.k),
      h('dd', null, item.v)))));
}


const GALLERY_DEFAULT_PLAYGROUND_GUI = JSON.stringify({
  version: 1,
  id: 'playground-demo',
  title: 'GenUI Playground 示例',
  subtitle: '修改左侧 JSON 即时校验并预览',
  blocks: [
    {
      type: 'stats',
      items: [
        { label: '组件覆盖', value: '91', delta: '10 组' },
        { label: '本地重算', value: '0ms', delta: '免模型调用' },
      ],
    },
    {
      type: 'callout',
      title: '提示',
      text: '支持实时编辑任意 DSL 卡片 JSON 或切换到 Mermaid 模式调试流程图与架构图。',
      tone: 'info',
    },
  ],
}, null, 2);

const GALLERY_DEFAULT_PLAYGROUND_MERMAID = [
  'flowchart LR',
  '  User[用户提问] --> Agent[DeepSeek Agent]',
  '  Agent --> Card[GenUI 卡片 / Mermaid 图示]',
  '  Card --> Loop[本地交互 / 批注汇总] --> User',
].join('\n');

const galleryOverlayListeners = new Set();
let galleryOverlayOpen = false;
let galleryInitialTab = 'gallery';
let galleryInitialPlayground = '';

function openGenuiGallery(options = {}) {
  galleryInitialTab = options.tab || 'gallery';
  if (typeof options.code === 'string') galleryInitialPlayground = options.code;
  galleryOverlayOpen = true;
  galleryOverlayListeners.forEach((listener) => listener());
}

function closeGenuiGallery() {
  galleryOverlayOpen = false;
  galleryOverlayListeners.forEach((listener) => listener());
}

function useGalleryOverlayState() {
  const [tick, setTick] = React.useState(0);
  React.useEffect?.(() => {
    const listener = () => setTick((n) => n + 1);
    galleryOverlayListeners.add(listener);
    return () => galleryOverlayListeners.delete(listener);
  }, []);
  return { open: galleryOverlayOpen, initialTab: galleryInitialTab, initialCode: galleryInitialPlayground, tick };
}

function buildStarterBlockExample(blockType) {
  if (typeof DSL !== 'undefined' && typeof DSL.getBlockExample === 'function') {
    const sample = DSL.getBlockExample(blockType);
    if (sample) return sample;
  }
  const cards = (typeof DSL !== 'undefined' && Array.isArray(DSL.galleryCards)) ? DSL.galleryCards : [];
  for (const card of cards) {
    const match = (card.blocks || []).find((b) => b.type === blockType);
    if (match) return match;
  }
  return { type: 'text', text: `示例块：${blockType}` };
}

function GenuiGalleryContent({ props, onClose, initialTab = 'gallery', initialCode = '' }) {
  const h = React.createElement;
  const catalog = (typeof DSL !== 'undefined' && typeof DSL.getBlockCatalog === 'function') ? DSL.getBlockCatalog() : [];
  const cards = (typeof DSL !== 'undefined' && Array.isArray(DSL.galleryCards)) ? DSL.galleryCards : [];
  const groups = ['all', ...new Set(catalog.map((item) => item.group || 'core'))];
  const [activeTab, setActiveTab] = React.useState(initialTab);
  const [selectedGroup, setSelectedGroup] = React.useState('all');
  const [search, setSearch] = React.useState('');
  const [selectedCardId, setSelectedCardId] = React.useState(cards[0]?.id || '');
  const [selectedBlockType, setSelectedBlockType] = React.useState(catalog[0]?.type || 'text');
  const [playMode, setPlayMode] = React.useState('gui');
  const [playCode, setPlayCode] = React.useState(initialCode || GALLERY_DEFAULT_PLAYGROUND_GUI);
  const [feedback, setFeedback] = React.useState('');

  React.useEffect?.(() => {
    if (initialTab) setActiveTab(initialTab);
    if (initialCode) {
      setPlayMode('gui');
      setPlayCode(initialCode);
    }
  }, [initialTab, initialCode]);

  const query = search.trim().toLowerCase();
  const filteredBlocks = catalog.filter((item) => {
    if (selectedGroup !== 'all' && (item.group || 'core') !== selectedGroup) return false;
    if (!query) return true;
    return item.type.toLowerCase().includes(query)
      || String(item.group || '').toLowerCase().includes(query)
      || String(item.description || '').toLowerCase().includes(query);
  });

  const activeCard = cards.find((card) => card.id === selectedCardId) || cards[0] || null;
  const activeBlockMeta = catalog.find((item) => item.type === selectedBlockType) || filteredBlocks[0] || null;
  const activeBlockExample = activeBlockMeta
    ? {
      version: 1,
      id: `catalog-${activeBlockMeta.type}`,
      title: activeBlockMeta.type,
      subtitle: activeBlockMeta.description || `分组：${activeBlockMeta.group || 'core'}`,
      blocks: [buildStarterBlockExample(activeBlockMeta.type)],
    }
    : null;

  const insertIntoComposer = (text, label = '已插入到输入框') => {
    const actions = props?.inputActions;
    if (typeof actions?.insertText === 'function') {
      const span = actions.captureInsertion?.();
      const ok = actions.insertText(text, span);
      if (ok !== false) {
        setFeedback(label);
        return;
      }
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(
        () => setFeedback('已复制到剪贴板'),
        () => setFeedback('当前环境不支持直接插入'),
      );
    } else {
      setFeedback('当前环境不支持直接插入');
    }
  };

  const openInPlayground = (codeText, mode = 'gui') => {
    setPlayMode(mode);
    setPlayCode(codeText);
    setActiveTab('playground');
    setFeedback('');
  };

  const playValidation = React.useMemo
    ? React.useMemo(() => {
      if (playMode !== 'gui' || typeof DSL === 'undefined') return null;
      return DSL.validateCardInput(playCode, props?.config || runtimeConfig);
    }, [playMode, playCode, props?.config])
    : (playMode === 'gui' && typeof DSL !== 'undefined' ? DSL.validateCardInput(playCode, props?.config || runtimeConfig) : null);

  return h('div', { className: 'dsh-genui-gallery-shell', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'GenUI Gallery 与 Playground' },
    h('header', { className: 'dsh-genui-gallery-header' },
      h('div', { className: 'dsh-genui-gallery-brand' },
        h('strong', null, 'GenUI Gallery'),
        h('span', { className: 'dsh-genui-gallery-count' }, `${catalog.length} 组件 · ${cards.length} 示例卡`)),
      h('nav', { className: 'dsh-genui-gallery-tabs', role: 'tablist' },
        h('button', {
          type: 'button',
          role: 'tab',
          'aria-selected': activeTab === 'gallery',
          className: `dsh-genui-gallery-tab${activeTab === 'gallery' ? ' is-active' : ''}`,
          onClick: () => setActiveTab('gallery'),
        }, '示例画廊'),
        h('button', {
          type: 'button',
          role: 'tab',
          'aria-selected': activeTab === 'catalog',
          className: `dsh-genui-gallery-tab${activeTab === 'catalog' ? ' is-active' : ''}`,
          onClick: () => setActiveTab('catalog'),
        }, `组件目录 (${catalog.length})`),
        h('button', {
          type: 'button',
          role: 'tab',
          'aria-selected': activeTab === 'playground',
          className: `dsh-genui-gallery-tab${activeTab === 'playground' ? ' is-active' : ''}`,
          onClick: () => setActiveTab('playground'),
        }, '实时 Playground')),
      onClose
        ? h('button', { type: 'button', className: 'dsh-genui-gallery-close', onClick: onClose, 'aria-label': '关闭' }, '✕')
        : null),
    feedback ? h('div', { className: 'dsh-genui-feedback dsh-genui-gallery-toast', role: 'status' }, feedback) : null,
    activeTab === 'gallery'
      ? h('div', { className: 'dsh-genui-gallery-body' },
        h('aside', { className: 'dsh-genui-gallery-sidebar' },
          cards.map((card) => h('button', {
            key: card.id,
            type: 'button',
            className: `dsh-genui-gallery-item${activeCard?.id === card.id ? ' is-active' : ''}`,
            onClick: () => setSelectedCardId(card.id),
          },
          h('strong', null, card.title || card.id),
          h('span', null, `${card.blocks.length} 块 · ${card.id}`)))),
        h('div', { className: 'dsh-genui-gallery-preview' },
          activeCard
            ? h('div', { className: 'dsh-genui-gallery-preview-inner' },
              h('div', { className: 'dsh-genui-gallery-actions' },
                h('button', {
                  type: 'button',
                  className: 'dsh-genui-button dsh-genui-button-primary',
                  onClick: () => openInPlayground(JSON.stringify(activeCard, null, 2), 'gui'),
                }, '在 Playground 编辑'),
                h('button', {
                  type: 'button',
                  className: 'dsh-genui-button',
                  onClick: () => insertIntoComposer(`请参考以下结构，为当前任务生成类似的交互卡片：\n\`\`\`gui\n${JSON.stringify(activeCard)}\n\`\`\``),
                }, '插入参考到输入框'),
                h('button', {
                  type: 'button',
                  className: 'dsh-genui-button',
                  onClick: () => insertIntoComposer(JSON.stringify(activeCard, null, 2), '已复制/插入 JSON'),
                }, '复制 JSON')),
              h(GuiCard, {
                ...props,
                code: JSON.stringify(activeCard),
                streaming: false,
                sessionId: props?.sessionId || 'gallery-preview',
              }))
            : h('p', { className: 'dsh-genui-settings-notice' }, '暂无内置示例卡。')))
      : null,
    activeTab === 'catalog'
      ? h('div', { className: 'dsh-genui-gallery-body' },
        h('aside', { className: 'dsh-genui-gallery-sidebar' },
          h('input', {
            type: 'search',
            className: 'dsh-genui-gallery-search',
            placeholder: '搜索组件名或分组…',
            value: search,
            onChange: (event) => setSearch(event.target.value),
          }),
          h('div', { className: 'dsh-genui-gallery-groups' }, groups.map((group) => h('button', {
            key: group,
            type: 'button',
            className: `dsh-genui-gallery-chip${selectedGroup === group ? ' is-active' : ''}`,
            onClick: () => setSelectedGroup(group),
          }, group))),
          h('div', { className: 'dsh-genui-gallery-list' }, filteredBlocks.map((item) => h('button', {
            key: item.type,
            type: 'button',
            className: `dsh-genui-gallery-item${activeBlockMeta?.type === item.type ? ' is-active' : ''}`,
            onClick: () => setSelectedBlockType(item.type),
          },
          h('strong', null, item.type),
          h('span', null, item.group || 'core'))))),
        h('div', { className: 'dsh-genui-gallery-preview' },
          activeBlockMeta && activeBlockExample
            ? h('div', { className: 'dsh-genui-gallery-preview-inner' },
              h('div', { className: 'dsh-genui-gallery-actions' },
                h('button', {
                  type: 'button',
                  className: 'dsh-genui-button dsh-genui-button-primary',
                  onClick: () => openInPlayground(JSON.stringify(activeBlockExample, null, 2), 'gui'),
                }, '在 Playground 打开'),
                h('button', {
                  type: 'button',
                  className: 'dsh-genui-button',
                  onClick: () => insertIntoComposer(`请用 ${activeBlockMeta.type} 组件来展示接下来回复中的关键信息。`),
                }, `提示模型使用 ${activeBlockMeta.type}`)),
              h(GuiCard, {
                ...props,
                code: JSON.stringify(activeBlockExample),
                streaming: false,
                sessionId: props?.sessionId || 'catalog-preview',
              }),
              h('div', { className: 'dsh-genui-gallery-spec' },
                h('h4', null, `字段契约（${activeBlockMeta.type}）`),
                h('ul', null, (activeBlockMeta.fields || []).map((field) => h('li', { key: field.name },
                  h('code', null, `${field.name}${field.required ? '' : '?'}`),
                  ' : ',
                  h('span', null, field.type))))))
            : h('p', { className: 'dsh-genui-settings-notice' }, '没有匹配的组件。')))
      : null,
    activeTab === 'playground'
      ? h('div', { className: 'dsh-genui-playground' },
        h('div', { className: 'dsh-genui-playground-editor' },
          h('div', { className: 'dsh-genui-gallery-actions' },
            h('button', {
              type: 'button',
              className: `dsh-genui-gallery-chip${playMode === 'gui' ? ' is-active' : ''}`,
              onClick: () => {
                setPlayMode('gui');
                if (!playCode.trim().startsWith('{') && !playCode.trim().startsWith('[')) {
                  setPlayCode(GALLERY_DEFAULT_PLAYGROUND_GUI);
                }
              },
            }, 'GUI JSON'),
            h('button', {
              type: 'button',
              className: `dsh-genui-gallery-chip${playMode === 'mermaid' ? ' is-active' : ''}`,
              onClick: () => {
                setPlayMode('mermaid');
                if (playCode.trim().startsWith('{') || playCode.trim().startsWith('[')) {
                  setPlayCode(GALLERY_DEFAULT_PLAYGROUND_MERMAID);
                }
              },
            }, 'Mermaid'),
            h('button', {
              type: 'button',
              className: 'dsh-genui-gallery-chip',
              onClick: () => insertIntoComposer(playMode === 'gui' ? `\`\`\`gui\n${playCode}\n\`\`\`` : `\`\`\`mermaid\n${playCode}\n\`\`\``),
            }, '插入围栏到输入框')),
          h('textarea', {
            className: 'dsh-genui-playground-textarea',
            'aria-label': 'Playground 代码编辑器',
            spellCheck: false,
            value: playCode,
            onChange: (event) => setPlayCode(event.target.value),
          }),
          playMode === 'gui' && playValidation
            ? h('div', {
              className: `dsh-genui-settings-feedback ${playValidation.ok ? 'dsh-genui-tone-success' : 'dsh-genui-tone-error'}`,
              role: 'status',
            }, playValidation.ok
              ? `校验通过（${playValidation.blockCount} 块${playValidation.warnings?.length ? `，${playValidation.warnings.length} 条提示` : ''}）`
              : `校验失败（${playValidation.errors.length} 处错误）：${playValidation.errors[0]?.path || '$'} ${playValidation.errors[0]?.message || ''}`)
            : null),
        h('div', { className: 'dsh-genui-playground-preview' },
          playMode === 'gui'
            ? h(GuiCard, {
              ...props,
              code: playCode,
              streaming: false,
              sessionId: props?.sessionId || 'playground-preview',
            })
            : h('article', { className: 'dsh-genui-card dsh-genui-mermaid-card' },
              h(MermaidDiagram, { code: playCode }))))
      : null);
}

function GenuiGalleryPortal(props) {
  const h = React.createElement;
  const overlay = useGalleryOverlayState();
  React.useEffect?.(() => {
    if (!overlay.open || typeof window === 'undefined') return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') closeGenuiGallery();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [overlay.open]);
  if (!overlay.open) return null;
  const modal = h('div', {
    className: 'dsh-genui-gallery-backdrop',
    onClick: (event) => {
      if (event.target === event.currentTarget) closeGenuiGallery();
    },
  }, h(GenuiGalleryContent, {
    props,
    onClose: closeGenuiGallery,
    initialTab: overlay.initialTab,
    initialCode: overlay.initialCode,
  }));
  if (typeof ReactDOM !== 'undefined' && typeof ReactDOM?.createPortal === 'function' && typeof document !== 'undefined' && document.body) {
    return ReactDOM.createPortal(modal, document.body);
  }
  return modal;
}


const PLUGIN_CONFIG_DEFAULTS = {
  promptMode: 'standard',
  visualBias: 'balanced',
  repair: 'once',
  galleryRoute: true,
  maxBlocks: 24,
  maxCardBytes: 262144,
  sectionOrder: 82,
  sectionName: 'genui:gallery',
};

const PLUGIN_CONFIG_FIELDS = [
  {
    key: 'promptMode',
    label: '提示词模式',
    description: '控制注入给模型的 DSL 指导深度；off 会同时停用 render_ui 工具，仅保留围栏渲染。',
    kind: 'select',
    options: [
      { value: 'off', label: 'off（仅渲染，不注入提示词）' },
      { value: 'mini', label: 'mini（触发规则 + 示例，适合长上下文）' },
      { value: 'standard', label: 'standard（去重 91 块紧凑目录，推荐）' },
      { value: 'plus', label: 'plus（91 块完整类型表 + 8 张示例卡）' },
    ],
  },
  {
    key: 'visualBias',
    label: '可视化主动程度',
    description: '控制日常代码/文档工作中未显式要求图表时，模型主动生成 Mermaid 图示与交互卡片的积极度。',
    kind: 'select',
    options: [
      { value: 'conservative', label: 'conservative（保守：仅明确要求或纯文本无法表达时）' },
      { value: 'balanced', label: 'balanced（平衡：命中架构/评审/选型/估算等场景自动画，推荐）' },
      { value: 'proactive', label: 'proactive（积极：有结构/步骤/对比/指标时优先视觉表达）' },
    ],
  },
  {
    key: 'repair',
    label: '回合末自动修复',
    description: '当模型直接输出的 ```gui 围栏校验失败时，是否自动发起一次修复追问。',
    kind: 'select',
    options: [
      { value: 'once', label: 'once（每条消息最多自动修复一次）' },
      { value: 'off', label: 'off（关闭自动修复）' },
    ],
  },
  {
    key: 'galleryRoute',
    label: 'HTTP 诊断与样例路由',
    description: '启用只读路由 /dsh-genui-gallery/{gallery.json, spec.json, health}。',
    kind: 'boolean',
  },
  {
    key: 'maxBlocks',
    label: '单卡最大块数',
    description: '限制每张卡片最多包含的块数量（范围 1–24）。',
    kind: 'integer',
    min: 1,
    max: 24,
  },
  {
    key: 'maxCardBytes',
    label: '单卡最大字节数（UTF-8）',
    description: '规范化卡片 JSON 的体积上限（范围 1024–1048576，默认 262144 即 256 KiB）。',
    kind: 'integer',
    min: 1024,
    max: 1048576,
  },
  {
    key: 'sectionOrder',
    label: '系统提示词排序权重',
    description: '决定 genui 提示词 section 在系统提示词中的位置（默认 82）。',
    kind: 'integer',
    min: 0,
    max: 10000,
  },
  {
    key: 'sectionName',
    label: '系统提示词 Section 名称',
    description: '在系统提示词中注册的唯一名称（非空字符串）。',
    kind: 'text',
  },
];

function validatePluginConfigDraft(draft) {
  const errors = {};
  if (!['off', 'mini', 'standard', 'plus'].includes(draft.promptMode)) {
    errors.promptMode = '请选择合法的提示词模式。';
  }
  if (!['conservative', 'balanced', 'proactive'].includes(draft.visualBias)) {
    errors.visualBias = '请选择合法的可视化主动程度。';
  }
  if (!['off', 'once'].includes(draft.repair)) {
    errors.repair = '请选择合法的修复策略。';
  }
  if (typeof draft.galleryRoute !== 'boolean') {
    errors.galleryRoute = '必须是布尔开关值。';
  }
  const maxBlocks = Number(draft.maxBlocks);
  if (!Number.isInteger(maxBlocks) || maxBlocks < 1 || maxBlocks > 24) {
    errors.maxBlocks = '请输入 1 到 24 之间的整数。';
  }
  const maxCardBytes = Number(draft.maxCardBytes);
  if (!Number.isInteger(maxCardBytes) || maxCardBytes < 1024 || maxCardBytes > 1048576) {
    errors.maxCardBytes = '请输入 1024 到 1048576 之间的整数。';
  }
  const sectionOrder = Number(draft.sectionOrder);
  if (!Number.isInteger(sectionOrder) || sectionOrder < 0) {
    errors.sectionOrder = '请输入大于或等于 0 的整数。';
  }
  if (typeof draft.sectionName !== 'string' || !draft.sectionName.trim()) {
    errors.sectionName = 'Section 名称不能为空。';
  }
  return errors;
}

function buildPluginConfigOps(effective, draft, unsetKeys = new Set()) {
  const ops = [];
  for (const field of PLUGIN_CONFIG_FIELDS) {
    const key = field.key;
    if (unsetKeys.has(key)) {
      ops.push({ op: 'unset', path: [key] });
      continue;
    }
    const rawNext = draft[key];
    const nextValue = field.kind === 'integer'
      ? Number(rawNext)
      : field.kind === 'text'
        ? String(rawNext).trim()
        : rawNext;
    if (nextValue !== effective[key]) {
      ops.push({ op: 'set', path: [key], value: nextValue });
    }
  }
  return ops;
}

function resolveEffectiveValues(state) {
  const value = state?.value && typeof state.value === 'object' ? state.value : {};
  const result = {};
  for (const field of PLUGIN_CONFIG_FIELDS) {
    result[field.key] = value[field.key] !== undefined ? value[field.key] : PLUGIN_CONFIG_DEFAULTS[field.key];
  }
  return result;
}

function resolveBaseValue(state, key) {
  const base = state?.base && typeof state.base === 'object' ? state.base : {};
  return base[key] !== undefined ? base[key] : PLUGIN_CONFIG_DEFAULTS[key];
}

function PluginConfigPage({ view, form }) {
  const h = React.createElement;
  if (view === 'summary') {
    return '配置提示词档位、可视化主动程度、自动修复、HTTP 路由与卡片体积上限';
  }
  const state = form?.state;
  const revision = state?.revision;
  const effective = resolveEffectiveValues(state);
  const userOverrides = state?.user && typeof state.user === 'object' ? state.user : {};
  const [draft, setDraft] = React.useState(effective);
  const [unsetKeys, setUnsetKeys] = React.useState(() => new Set());
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState(null);
  const lastSyncRef = React.useRef({ revision, snapshot: JSON.stringify(effective) });

  React.useEffect?.(() => {
    const snapshot = JSON.stringify(effective);
    if (lastSyncRef.current.revision !== revision || lastSyncRef.current.snapshot !== snapshot) {
      lastSyncRef.current = { revision, snapshot };
      setDraft(effective);
      setUnsetKeys(new Set());
    }
  }, [revision, effective.promptMode, effective.visualBias, effective.repair, effective.galleryRoute, effective.maxBlocks, effective.maxCardBytes, effective.sectionOrder, effective.sectionName]);

  if (!form || !state || state.status === 'unavailable') {
    return h('div', { className: 'dsh-genui-settings-notice', role: 'status' },
      '当前环境未提供可编辑的插件配置通道（可在当前 profile 的 cordis.patch.yml 中修改配置）。');
  }
  if (state.status === 'loading') {
    return h('div', { className: 'dsh-genui-settings-notice', role: 'status' }, '正在读取插件配置…');
  }

  const writable = Boolean(state.writable);
  const disabled = !writable || saving;
  const errors = validatePluginConfigDraft(draft);
  const hasErrors = Object.keys(errors).length > 0;
  const ops = buildPluginConfigOps(effective, draft, unsetKeys);
  const isDirty = ops.length > 0;

  const updateField = (key, value) => {
    setNotice(null);
    setUnsetKeys((previous) => {
      if (!previous.has(key)) return previous;
      const next = new Set(previous);
      next.delete(key);
      return next;
    });
    setDraft((previous) => ({ ...previous, [key]: value }));
  };

  const resetField = (key) => {
    setNotice(null);
    const baseValue = resolveBaseValue(state, key);
    setDraft((previous) => ({ ...previous, [key]: baseValue }));
    setUnsetKeys((previous) => {
      const next = new Set(previous);
      next.add(key);
      return next;
    });
  };

  const discard = () => {
    setDraft(effective);
    setUnsetKeys(new Set());
    setNotice(null);
  };

  const save = async (event) => {
    event.preventDefault();
    if (disabled || !isDirty || hasErrors) return;
    setSaving(true);
    setNotice(null);
    try {
      const accepted = await form.mutate(ops, state.revision);
      if (accepted) {
        if (typeof runtimeConfig === 'object' && runtimeConfig) {
          const nextMaxBlocks = Number(draft.maxBlocks);
          const nextMaxCardBytes = Number(draft.maxCardBytes);
          if (Number.isInteger(nextMaxBlocks)) runtimeConfig.maxBlocks = nextMaxBlocks;
          if (Number.isInteger(nextMaxCardBytes)) runtimeConfig.maxCardBytes = nextMaxCardBytes;
        }
        setUnsetKeys(new Set());
        setNotice({ tone: 'success', text: '配置已保存并即时生效。' });
      } else {
        setNotice({ tone: 'error', text: '保存未生效：字段可能被更高配置层覆盖或存在并发修改，请检查后重试。' });
      }
    } catch (error) {
      setNotice({ tone: 'error', text: error?.message || '保存配置时发生错误。' });
    } finally {
      setSaving(false);
    }
  };

  return h('form', { className: 'dsh-genui-settings', onSubmit: save, noValidate: true },
    !writable
      ? h('div', { className: 'dsh-genui-settings-notice', role: 'status' }, '当前配置为只读状态，仅支持查看生效值。')
      : null,
    h('div', { className: 'dsh-genui-settings-list' }, PLUGIN_CONFIG_FIELDS.map((field) => {
      const inputId = `dsh-genui-cfg-${field.key}`;
      const overridden = Object.hasOwn(userOverrides, field.key) && !unsetKeys.has(field.key);
      const fieldError = errors[field.key];
      let control;
      if (field.kind === 'select') {
        control = h('select', {
          id: inputId,
          value: String(draft[field.key] ?? ''),
          disabled,
          onChange: (event) => updateField(field.key, event.target.value),
        }, field.options.map((option) => h('option', { key: option.value, value: option.value }, option.label)));
      } else if (field.kind === 'boolean') {
        control = h('label', { className: 'dsh-genui-settings-toggle', htmlFor: inputId },
          h('input', {
            id: inputId,
            type: 'checkbox',
            checked: Boolean(draft[field.key]),
            disabled,
            onChange: (event) => updateField(field.key, event.target.checked),
          }),
          h('span', null, draft[field.key] ? '已启用' : '已关闭'));
      } else if (field.kind === 'integer') {
        control = h('input', {
          id: inputId,
          type: 'number',
          step: 1,
          min: field.min,
          max: field.max,
          value: String(draft[field.key] ?? ''),
          disabled,
          onChange: (event) => updateField(field.key, event.target.value === '' ? '' : Number(event.target.value)),
        });
      } else {
        control = h('input', {
          id: inputId,
          type: 'text',
          value: String(draft[field.key] ?? ''),
          disabled,
          onChange: (event) => updateField(field.key, event.target.value),
        });
      }
      return h('div', { key: field.key, className: 'dsh-genui-settings-row' },
        h('div', { className: 'dsh-genui-settings-meta' },
          h('div', { className: 'dsh-genui-settings-label-row' },
            h('label', { htmlFor: inputId, className: 'dsh-genui-settings-label' }, field.label),
            overridden ? h('span', { className: 'dsh-genui-settings-badge' }, '已覆盖') : null,
            overridden && writable
              ? h('button', {
                type: 'button',
                className: 'dsh-genui-settings-reset',
                disabled,
                onClick: () => resetField(field.key),
              }, '恢复默认')
              : null),
          h('p', { className: 'dsh-genui-settings-desc' }, field.description),
          fieldError ? h('p', { className: 'dsh-genui-settings-error', role: 'alert' }, fieldError) : null),
        h('div', { className: 'dsh-genui-settings-control' }, control));
    })),
    h('div', { className: 'dsh-genui-settings-actions' },
      h('button', {
        type: 'submit',
        className: 'dsh-genui-button dsh-genui-button-primary',
        disabled: disabled || !isDirty || hasErrors,
      }, saving ? '正在保存…' : '保存配置'),
      h('button', {
        type: 'button',
        className: 'dsh-genui-button',
        disabled: disabled || !isDirty,
        onClick: discard,
      }, '放弃修改')),
    notice
      ? h('div', {
        className: `dsh-genui-settings-feedback dsh-genui-tone-${notice.tone}`,
        role: notice.tone === 'error' ? 'alert' : 'status',
      }, notice.text)
      : null);
}


const blockRenderers = {
  // 1. Layout (8)
  card: CardBlockRenderer,
  row: RowRenderer,
  stack: StackRenderer,
  grid: GridRenderer,
  tabs: TabsRenderer,
  details: DetailsRenderer,
  divider: DividerRenderer,
  carousel: CarouselRenderer,

  // 2. Content (13)
  text: TextRenderer,
  callout: CalloutRenderer,
  draft: DraftRenderer,
  metric: MetricRenderer,
  stats: StatsRenderer,
  badge: BadgeRenderer,
  icon: IconRenderer,
  kv: KvRenderer,
  image: ImageRenderer,
  file: FileRenderer,
  entity: EntityRenderer,
  sources: SourcesRenderer,
  list: ListRenderer,

  // 3. Data (16)
  table: TableRenderer,
  chart: ChartRenderer,
  sparkline: SparklineRenderer,
  progress: ProgressRenderer,
  gauge: GaugeRenderer,
  segmented_bar: SegmentedBarRenderer,
  steps: StepsRenderer,
  timeline: TimelineRenderer,
  calendar: CalendarRenderer,
  calendar_heatmap: CalendarHeatmapRenderer,
  tree: TreeRenderer,
  code: CodeRenderer,
  snippet: SnippetRenderer,
  diff: DiffRenderer,
  diagram: DiagramRenderer,
  mermaid: MermaidRenderer,

  // 4. Media (4)
  image_search: ImageSearchRenderer,
  gallery: GalleryRenderer,
  map: MapRenderer,
  hotspots: HotspotsRenderer,

  // 5. Inputs (20)
  slider: SliderRenderer,
  stepper: StepperRenderer,
  toggle: ToggleRenderer,
  choice: ChoiceRenderer,
  radio: RadioRenderer,
  select: SelectRenderer,
  checklist: ChecklistRenderer,
  list_editor: ListEditorRenderer,
  input: InputRenderer,
  textarea: TextareaRenderer,
  date_input: DateInputRenderer,
  rating: RatingRenderer,
  option_cards: OptionCardsRenderer,
  swatches: SwatchesRenderer,
  editable_table: EditableTableRenderer,
  button: ButtonRenderer,
  buttons: ButtonsRenderer,
  form: FormRenderer,
  follow_ups: FollowUpsRenderer,
  other: OtherRenderer,

  // 6. Widgets (4)
  timer: TimerRenderer,
  quiz: QuizRenderer,
  flashcards: FlashcardsRenderer,
  walkthrough: WalkthroughRenderer,

  // 7. Project (6)
  changes: ChangesRenderer,
  commits: CommitsRenderer,
  pull_request: PullRequestRenderer,
  threads: ThreadsRenderer,
  tests: TestsRenderer,
  json: JsonRenderer,

  // 8. Dev (9)
  logs: LogsRenderer,
  stack_trace: StackTraceRenderer,
  findings: FindingsRenderer,
  coverage: CoverageRenderer,
  dependencies: DependenciesRenderer,
  pipeline: PipelineRenderer,
  benchmark: BenchmarkRenderer,
  waterfall: WaterfallRenderer,
  treemap: TreemapRenderer,

  // 9. Manage (7)
  board: BoardRenderer,
  roadmap: RoadmapRenderer,
  status: StatusRenderer,
  plan: PlanRenderer,
  decision: DecisionRenderer,
  estimate: EstimateRenderer,
  environments: EnvironmentsRenderer,

  // 10. Evidence (4)
  acceptance: AcceptanceRenderer,
  compare: CompareRenderer,
  transcript: TranscriptRenderer,
  provenance: ProvenanceRenderer,
};


    setMermaidLoader(typeof require.async === 'function' ? () => require.async('./client.mermaid.js') : null);
const runtimeConfig = globalThis.__DSH_GENUI_GALLERY_CONFIG__ || {};
const GENUI_STYLES = ".dsh-genui-card {\n  --dsh-genui-tone: var(--dsw-alias-label-secondary, #667085);\n  box-sizing: border-box;\n  width: 100%;\n  margin: 12px 0;\n  padding: 16px;\n  overflow: hidden;\n  color: var(--dsw-alias-label-primary, #1d2939);\n  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1, #fff));\n  border: 1px solid var(--dsw-alias-border-l2, #e4e7ec);\n  border-radius: 14px;\n  font: inherit;\n  line-height: 1.55;\n}\n\n.dsh-genui-card *, .dsh-genui-card *::before, .dsh-genui-card *::after { box-sizing: border-box; }\n.dsh-genui-card button, .dsh-genui-card input, .dsh-genui-card select, .dsh-genui-card textarea { font: inherit; }\n.dsh-genui-card :focus-visible { outline: 2px solid var(--dsw-alias-state-info-primary, #1570ef); outline-offset: 2px; }\n.dsh-genui-header { display: flex; flex-direction: column; gap: 3px; margin-bottom: 14px; }\n.dsh-genui-title { margin: 0; font-size: 17px; font-weight: 650; line-height: 1.35; }\n.dsh-genui-subtitle { color: var(--dsw-alias-label-secondary, #667085); font-size: 13px; }\n.dsh-genui-blocks { display: flex; flex-direction: column; gap: 13px; }\n.dsh-genui-caption { margin-top: 14px; color: var(--dsw-alias-label-tertiary, #98a2b3); font-size: 12px; }\n.dsh-genui-strong { font-weight: 650; }\n.dsh-genui-text { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }\n.dsh-genui-tone-neutral { --dsh-genui-tone: var(--dsw-alias-label-secondary, #667085); }\n.dsh-genui-tone-info { --dsh-genui-tone: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-tone-success { --dsh-genui-tone: var(--dsw-alias-state-success-primary, #12b76a); }\n.dsh-genui-tone-warn { --dsh-genui-tone: var(--dsw-alias-state-warn-primary, #dc6803); }\n.dsh-genui-tone-error { --dsh-genui-tone: var(--dsw-alias-state-error-primary, #d92d20); }\n\n.dsh-genui-warnings { margin-bottom: 12px; padding: 9px 11px; color: var(--dsw-alias-state-warn-primary, #dc6803); background: var(--dsw-alias-bg-layer-2, #fffaeb); border: 1px solid var(--dsw-alias-border-l3, #fec84b); border-radius: 9px; font-size: 12px; }\n.dsh-genui-warnings summary { cursor: pointer; font-weight: 600; }\n.dsh-genui-warnings ul { margin: 8px 0 0; padding-left: 18px; }\n.dsh-genui-warnings code { overflow-wrap: anywhere; }\n.dsh-genui-callout { display: flex; flex-direction: column; gap: 4px; padding: 11px 13px; color: var(--dsh-genui-tone); background: var(--dsw-alias-bg-layer-2, #f9fafb); border-inline-start: 3px solid var(--dsh-genui-tone); border-radius: 7px; white-space: pre-wrap; overflow-wrap: anywhere; }\n.dsh-genui-callout-title { font-weight: 650; }\n.dsh-genui-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px; margin: 0; }\n.dsh-genui-stat { min-width: 0; padding: 12px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 10px; }\n.dsh-genui-stat dt { color: var(--dsw-alias-label-secondary, #667085); font-size: 12px; }\n.dsh-genui-stat dd { margin: 3px 0 0; font-size: 23px; font-weight: 680; line-height: 1.2; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }\n.dsh-genui-stat-delta { display: block; margin-top: 5px; color: var(--dsw-alias-state-success-primary, #12b76a); font-size: 12px; }\n.dsh-genui-stat-hint { display: block; color: var(--dsw-alias-label-tertiary, #98a2b3); font-size: 11px; }\n.dsh-genui-kv { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1px; margin: 0; overflow: hidden; background: var(--dsw-alias-border-l2, #e4e7ec); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 9px; }\n.dsh-genui-kv-columns-1 { grid-template-columns: 1fr; }\n.dsh-genui-kv-columns-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }\n.dsh-genui-kv-columns-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }\n.dsh-genui-kv-columns-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }\n.dsh-genui-kv-item { min-width: 0; padding: 10px 12px; background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1, #fff)); }\n.dsh-genui-kv dt { color: var(--dsw-alias-label-secondary, #667085); font-size: 12px; }\n.dsh-genui-kv dd { margin: 2px 0 0; font-weight: 550; overflow-wrap: anywhere; }\n.dsh-genui-list { display: flex; flex-direction: column; gap: 6px; margin: 0; padding-left: 22px; }\n.dsh-genui-list li { padding-left: 2px; }\n.dsh-genui-list-hint { margin-left: 8px; color: var(--dsw-alias-label-tertiary, #98a2b3); font-size: 12px; }\n.dsh-genui-divider { display: flex; align-items: center; gap: 10px; color: var(--dsw-alias-label-tertiary, #98a2b3); font-size: 12px; }\n.dsh-genui-divider-line { flex: 1; height: 1px; background: var(--dsw-alias-border-l2, #e4e7ec); }\n.dsh-genui-code { margin: 0; }\n.dsh-genui-code figcaption { margin-bottom: 5px; color: var(--dsw-alias-label-secondary, #667085); font-size: 12px; }\n.dsh-genui-code pre { max-height: 320px; margin: 0; padding: 13px; overflow: auto; color: var(--dsw-alias-label-primary, #1d2939); background: var(--dsw-alias-markdown-code-block, var(--dsw-alias-bg-layer-2, #f2f4f7)); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 9px; white-space: pre; tab-size: 2; }\n.dsh-genui-code code { font: 12px/1.6 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }\n.dsh-genui-progress-list { display: flex; flex-direction: column; gap: 11px; }\n.dsh-genui-progress-label { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 5px; font-size: 13px; }\n.dsh-genui-progress-value { color: var(--dsw-alias-label-secondary, #667085); font-variant-numeric: tabular-nums; }\n.dsh-genui-progress { display: block; width: 100%; height: 8px; overflow: hidden; accent-color: var(--dsh-genui-tone); border: 0; border-radius: 999px; background: var(--dsw-alias-bg-layer-3, #eaecf0); }\n.dsh-genui-progress::-webkit-progress-bar { background: var(--dsw-alias-bg-layer-3, #eaecf0); border-radius: 999px; }\n.dsh-genui-progress::-webkit-progress-value { background: var(--dsh-genui-tone); border-radius: 999px; }\n.dsh-genui-progress::-moz-progress-bar { background: var(--dsh-genui-tone); border-radius: 999px; }\n.dsh-genui-timeline { display: flex; flex-direction: column; gap: 0; margin: 0; padding: 0; list-style: none; }\n.dsh-genui-timeline-item { position: relative; display: grid; grid-template-columns: 16px minmax(0, 1fr); gap: 10px; padding-bottom: 15px; }\n.dsh-genui-timeline-item:not(:last-child)::before { position: absolute; top: 13px; bottom: 0; left: 5px; width: 1px; content: ''; background: var(--dsw-alias-border-l3, #d0d5dd); }\n.dsh-genui-timeline-dot { position: relative; z-index: 1; width: 11px; height: 11px; margin-top: 5px; background: var(--dsh-genui-tone); border: 2px solid var(--dsw-alias-card-fill, #fff); border-radius: 50%; box-shadow: 0 0 0 1px var(--dsh-genui-tone); }\n.dsh-genui-timeline-heading { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px; }\n.dsh-genui-timeline-heading time { color: var(--dsw-alias-label-tertiary, #98a2b3); font-size: 12px; }\n.dsh-genui-timeline-text { margin-top: 2px; color: var(--dsw-alias-label-secondary, #667085); font-size: 13px; white-space: pre-wrap; overflow-wrap: anywhere; }\n\n.dsh-genui-table-figure { margin: 0; }\n.dsh-genui-table-figure > figcaption { margin-bottom: 6px; color: var(--dsw-alias-label-secondary, #667085); font-size: 12px; }\n.dsh-genui-table-wrap { max-width: 100%; overflow-x: auto; }\n.dsh-genui-table { width: 100%; border-collapse: collapse; font-size: 13px; }\n.dsh-genui-table th, .dsh-genui-table td { padding: 9px 11px; border-bottom: 1px solid var(--dsw-alias-border-l2, #e4e7ec); vertical-align: top; }\n.dsh-genui-table th { color: var(--dsw-alias-label-secondary, #667085); background: var(--dsw-alias-bg-layer-2, #f9fafb); font-weight: 600; white-space: nowrap; }\n.dsh-genui-table tbody tr:last-child td { border-bottom: 0; }\n.dsh-genui-table td { overflow-wrap: anywhere; }\n.dsh-genui-table-align-left { text-align: left; }\n.dsh-genui-table-align-center { text-align: center; }\n.dsh-genui-table-align-right { text-align: right; }\n.dsh-genui-numeric { font-variant-numeric: tabular-nums; }\n.dsh-genui-sort { display: inline-flex; align-items: center; gap: 2px; padding: 0; color: inherit; background: none; border: 0; cursor: pointer; }\n.dsh-genui-sort-indicator { min-width: 10px; }\n.dsh-genui-table-note { margin-top: 6px; color: var(--dsw-alias-label-tertiary, #98a2b3); font-size: 12px; }\n.dsh-genui-form { display: flex; flex-direction: column; gap: 12px; }\n.dsh-genui-form fieldset { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; min-width: 0; margin: 0; padding: 0; border: 0; }\n.dsh-genui-field { display: flex; flex-direction: column; gap: 5px; min-width: 0; }\n.dsh-genui-field > label { color: var(--dsw-alias-label-secondary, #667085); font-size: 12px; font-weight: 550; }\n.dsh-genui-field input, .dsh-genui-field select, .dsh-genui-field textarea { width: 100%; min-width: 0; padding: 8px 10px; color: var(--dsw-alias-label-primary, #1d2939); background: var(--dsw-alias-bg-base, #fff); border: 1px solid var(--dsw-alias-border-l3, #d0d5dd); border-radius: 8px; }\n.dsh-genui-field textarea { resize: vertical; }\n.dsh-genui-field-checkbox { flex-direction: row; align-items: center; align-self: end; min-height: 36px; }\n.dsh-genui-field-checkbox > label { display: inline-flex; align-items: center; gap: 7px; color: var(--dsw-alias-label-primary, #1d2939); font-size: 13px; }\n.dsh-genui-field-checkbox input { width: 16px; height: 16px; margin: 0; accent-color: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-buttons { display: flex; gap: 8px; padding: 10px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 10px; }\n.dsh-genui-buttons-row { flex-direction: row; flex-wrap: nowrap; overflow-x: auto; }\n.dsh-genui-buttons-wrap { flex-direction: row; flex-wrap: wrap; }\n.dsh-genui-buttons-stack { flex-direction: column; align-items: stretch; }\n.dsh-genui-button { display: inline-flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 6px; min-height: 36px; padding: 8px 14px; color: var(--dsh-genui-tone); background: var(--dsw-alias-card-fill, #fff); border: 1px solid var(--dsh-genui-tone); border-radius: 8px; box-shadow: 0 1px 2px rgb(16 24 40 / 5%); cursor: pointer; font-size: 13px; font-weight: 600; }\n.dsh-genui-card .dsh-genui-button { border-width: 1px; border-style: solid; font-size: 13px; font-weight: 600; line-height: 1.35; }\n.dsh-genui-card .dsh-genui-button.dsh-genui-tone-neutral { color: var(--dsw-alias-bg-base, #fff); background: var(--dsw-alias-label-primary, #1d2939); border-color: var(--dsw-alias-label-primary, #1d2939); }\n.dsh-genui-card .dsh-genui-button.dsh-genui-tone-neutral:hover:not(:disabled) { background: var(--dsw-alias-label-primary, #1d2939); border-color: var(--dsw-alias-label-primary, #1d2939); filter: brightness(.92); }\n.dsh-genui-button:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-1, #fff); border-color: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-button:disabled { cursor: not-allowed; opacity: .55; }\n.dsh-genui-button-primary { color: #fff; background: var(--dsw-alias-state-info-primary, #1570ef); border-color: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-button-primary:hover:not(:disabled) { background: var(--dsw-alias-state-info-primary, #1570ef); filter: brightness(.95); }\n.dsh-genui-button-hint { color: var(--dsw-alias-label-secondary, #667085); font-size: 11px; }\n.dsh-genui-card .dsh-genui-button.dsh-genui-tone-neutral .dsh-genui-button-hint { color: var(--dsw-alias-bg-base, #fff); opacity: .78; }\n.dsh-genui-disabled-reason { color: var(--dsw-alias-label-secondary, #667085); font-size: 12px; }\n.dsh-genui-feedback { margin-top: 10px; padding: 8px 10px; color: var(--dsw-alias-label-secondary, #667085); background: var(--dsw-alias-bg-layer-2, #f9fafb); border-radius: 7px; font-size: 12px; }\n\n.dsh-genui-chart { width: 100%; margin: 0; }\n.dsh-genui-chart-svg { display: block; width: 100%; height: auto; overflow: visible; color: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-chart-grid line { stroke: var(--dsw-alias-border-l2, #e4e7ec); stroke-width: 1; }\n.dsh-genui-chart-axis { stroke: var(--dsw-alias-border-l3, #d0d5dd); stroke-width: 1; }\n.dsh-genui-chart-svg text { fill: var(--dsw-alias-label-tertiary, #98a2b3); font: 11px/1.2 inherit; }\n.dsh-genui-chart-line { stroke: currentColor; stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; }\n.dsh-genui-chart-area { fill: currentColor; fill-opacity: .14; stroke: none; }\n.dsh-genui-chart-point { fill: currentColor; stroke: var(--dsw-alias-card-fill, #fff); stroke-width: 1.5; }\n.dsh-genui-chart-bar { fill: currentColor; fill-opacity: .82; }\n.dsh-genui-series-0 { color: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-series-1 { color: var(--dsw-alias-state-success-primary, #12b76a); }\n.dsh-genui-series-2 { color: var(--dsw-alias-state-warn-primary, #dc6803); }\n.dsh-genui-series-3 { color: var(--dsw-alias-state-error-primary, #d92d20); }\n.dsh-genui-series-4 { color: var(--dsw-alias-state-business-primary, #7a5af8); }\n.dsh-genui-series-5 { color: var(--dsw-alias-label-secondary, #667085); }\n.dsh-genui-series-6 { color: #06aed4; }\n.dsh-genui-series-7 { color: #ee46bc; }\n.dsh-genui-chart figcaption { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 4px; }\n.dsh-genui-chart-legend { display: flex; flex-wrap: wrap; gap: 12px; margin: 0; padding: 0; list-style: none; color: var(--dsw-alias-label-secondary, #667085); font-size: 12px; }\n.dsh-genui-chart-legend li { display: inline-flex; align-items: center; gap: 5px; }\n.dsh-genui-legend-swatch { width: 10px; height: 10px; background: currentColor; border-radius: 2px; }\n.dsh-genui-chart-data { width: 100%; color: var(--dsw-alias-label-secondary, #667085); font-size: 12px; }\n.dsh-genui-chart-data summary { cursor: pointer; }\n.dsh-genui-chart-data .dsh-genui-table-wrap { margin-top: 7px; }\n\n.dsh-genui-mermaid-card { padding: 14px; }\n.dsh-genui-mermaid { display: flex; flex-direction: column; gap: 10px; width: 100%; margin: 0; }\n.dsh-genui-mermaid-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 8px; }\n.dsh-genui-mermaid-badge { color: var(--dsw-alias-label-tertiary, #98a2b3); font-size: 11px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; }\n.dsh-genui-mermaid-controls { display: inline-flex; align-items: center; gap: 4px; }\n.dsh-genui-mermaid-btn { min-width: 28px; height: 26px; padding: 0 7px; color: var(--dsw-alias-label-secondary, #667085); background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 6px; cursor: pointer; font-size: 12px; font-variant-numeric: tabular-nums; line-height: 1; }\n.dsh-genui-mermaid-btn:hover:not(:disabled) { color: var(--dsw-alias-label-primary, #1d2939); border-color: var(--dsw-alias-border-l3, #d0d5dd); }\n.dsh-genui-mermaid-btn:disabled { cursor: not-allowed; opacity: .45; }\n.dsh-genui-mermaid-viewport { width: 100%; max-height: 640px; padding: 12px; overflow: auto; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 10px; }\n.dsh-genui-mermaid-canvas { display: flex; justify-content: center; width: 100%; }\n.dsh-genui-mermaid-canvas-zoomed { width: max-content; min-width: 100%; }\n.dsh-genui-mermaid-svg { display: block; max-width: 100%; max-height: 520px; height: auto; }\n.dsh-genui-mermaid-loading { padding: 14px; }\n.dsh-genui-mermaid-footer { display: flex; flex-direction: column; gap: 6px; color: var(--dsw-alias-label-secondary, #667085); font-size: 12px; }\n.dsh-genui-mermaid-caption { color: var(--dsw-alias-label-secondary, #667085); }\n.dsh-genui-mermaid-source summary { cursor: pointer; }\n.dsh-genui-mermaid-source pre { max-height: 280px; margin: 7px 0 0; padding: 11px; overflow: auto; color: var(--dsw-alias-label-primary, #1d2939); background: var(--dsw-alias-markdown-code-block, var(--dsw-alias-bg-layer-2, #f2f4f7)); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 8px; white-space: pre; tab-size: 2; }\n.dsh-genui-mermaid-source code { font: 12px/1.55 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }\n\n.dsh-genui-skeleton { display: flex; flex-direction: column; gap: 10px; padding: 16px; color: var(--dsw-alias-label-tertiary, #98a2b3); background: var(--dsw-alias-bg-layer-1, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 12px; }\n.dsh-genui-skeleton-title { color: var(--dsw-alias-label-secondary, #667085); font-weight: 600; }\n.dsh-genui-skeleton-line { width: 72%; height: 10px; background: var(--dsw-alias-bg-layer-3, #eaecf0); border-radius: 999px; animation: dsh-genui-pulse 1.4s ease-in-out infinite; }\n.dsh-genui-skeleton-line:nth-child(3) { width: 88%; }\n@keyframes dsh-genui-pulse { 50% { opacity: .45; } }\n.dsh-genui-error { padding: 13px 14px; color: var(--dsw-alias-state-error-primary, #d92d20); background: var(--dsw-alias-bg-layer-1, #fff); border: 1px solid var(--dsw-alias-state-error-primary, #d92d20); border-radius: 10px; }\n.dsh-genui-error-title { display: flex; align-items: center; gap: 7px; font-weight: 650; }\n.dsh-genui-error-list { margin: 8px 0 10px; padding-left: 18px; }\n.dsh-genui-error-list code { overflow-wrap: anywhere; }\n.dsh-genui-error details { margin-top: 8px; }\n.dsh-genui-error summary, .dsh-genui-copy { cursor: pointer; }\n.dsh-genui-error pre { max-height: 320px; padding: 10px; overflow: auto; color: var(--dsw-alias-label-primary, #1d2939); background: var(--dsw-alias-markdown-code-block, #f2f4f7); border-radius: 7px; white-space: pre-wrap; overflow-wrap: anywhere; }\n.dsh-genui-copy { margin-top: 7px; padding: 4px 8px; color: inherit; background: transparent; border: 1px solid currentColor; border-radius: 6px; }\n.dsh-genui-toolview { width: 100%; margin: 7px auto; }\n.dsh-genui-toolrow { display: flex; flex-direction: column; gap: 4px; padding: 9px 11px; color: var(--dsw-alias-label-secondary, #667085); background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 9px; font-size: 12px; }\n.dsh-genui-toolrow-error { color: var(--dsw-alias-state-error-primary, #d92d20); }\n.dsh-genui-toolrow code { overflow-wrap: anywhere; }\n.dsh-genui-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }\n\n.dsh-genui-settings { display: flex; flex-direction: column; gap: 16px; width: 100%; color: var(--dsw-alias-label-primary, #1d2939); font: inherit; }\n.dsh-genui-settings *, .dsh-genui-settings *::before, .dsh-genui-settings *::after { box-sizing: border-box; }\n.dsh-genui-settings-list { display: flex; flex-direction: column; border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 12px; background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1, #fff)); overflow: hidden; }\n.dsh-genui-settings-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(200px, 280px); gap: 16px; align-items: start; padding: 14px 16px; border-bottom: 1px solid var(--dsw-alias-border-l2, #e4e7ec); }\n.dsh-genui-settings-row:last-child { border-bottom: 0; }\n.dsh-genui-settings-meta { display: flex; flex-direction: column; gap: 4px; min-width: 0; }\n.dsh-genui-settings-label-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }\n.dsh-genui-settings-label { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary, #1d2939); }\n.dsh-genui-settings-badge { padding: 1px 6px; font-size: 11px; font-weight: 550; color: var(--dsw-alias-state-info-primary, #1570ef); background: var(--dsw-alias-bg-layer-2, #f2f4f7); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 999px; }\n.dsh-genui-settings-reset { padding: 0; color: var(--dsw-alias-link, var(--dsw-alias-state-info-primary, #1570ef)); background: none; border: 0; cursor: pointer; font-size: 12px; }\n.dsh-genui-settings-reset:hover:not(:disabled) { text-decoration: underline; }\n.dsh-genui-settings-reset:disabled { opacity: .5; cursor: not-allowed; }\n.dsh-genui-settings-desc { margin: 0; font-size: 12px; color: var(--dsw-alias-label-secondary, #667085); line-height: 1.5; }\n.dsh-genui-settings-error { margin: 2px 0 0; font-size: 12px; color: var(--dsw-alias-state-error-primary, #d92d20); }\n.dsh-genui-settings-control { display: flex; align-items: center; justify-content: flex-end; min-width: 0; }\n.dsh-genui-settings-control input[type=\"text\"], .dsh-genui-settings-control input[type=\"number\"], .dsh-genui-settings-control select { width: 100%; padding: 7px 10px; color: var(--dsw-alias-label-primary, #1d2939); background: var(--dsw-alias-bg-base, #fff); border: 1px solid var(--dsw-alias-border-l3, #d0d5dd); border-radius: 8px; font: inherit; font-size: 13px; }\n.dsh-genui-settings-toggle { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; font-size: 13px; color: var(--dsw-alias-label-primary, #1d2939); }\n.dsh-genui-settings-toggle input { width: 16px; height: 16px; margin: 0; accent-color: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-settings-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }\n.dsh-genui-settings-notice, .dsh-genui-settings-feedback { padding: 10px 12px; border-radius: 9px; font-size: 12px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); color: var(--dsw-alias-label-secondary, #667085); }\n.dsh-genui-settings-feedback.dsh-genui-tone-success { color: var(--dsw-alias-state-success-primary, #12b76a); border-color: var(--dsw-alias-state-success-primary, #12b76a); }\n.dsh-genui-settings-feedback.dsh-genui-tone-error { color: var(--dsw-alias-state-error-primary, #d92d20); border-color: var(--dsw-alias-state-error-primary, #d92d20); }\n\n/* --- Shared inline controls, collector, comments, other, composer --- */\n.dsh-genui-inline-chip { display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; color: var(--dsw-alias-label-secondary, #475467); background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #d0d5dd); border-radius: 999px; cursor: pointer; font-size: 12px; line-height: 1.35; white-space: nowrap; }\n.dsh-genui-inline-chip:hover:not(:disabled) { color: var(--dsw-alias-label-primary, #1d2939); border-color: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-inline-chip.is-primary { color: #fff; background: var(--dsw-alias-state-info-primary, #1570ef); border-color: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-inline-chip:disabled { opacity: .45; cursor: not-allowed; }\n.dsh-genui-comment-wrap { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-left: 8px; }\n.dsh-genui-comment-editor, .dsh-genui-other-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 6px; }\n.dsh-genui-comment-editor input, .dsh-genui-other-row input { flex: 1; min-width: 160px; padding: 5px 9px; color: var(--dsw-alias-label-primary, #1d2939); background: var(--dsw-alias-bg-base, #fff); border: 1px solid var(--dsw-alias-border-l3, #d0d5dd); border-radius: 7px; font-size: 12px; }\n.dsh-genui-other-box { display: flex; flex-direction: column; gap: 6px; margin-top: 6px; }\n.dsh-genui-other-note { color: var(--dsw-alias-state-success-primary, #12b76a); font-size: 12px; }\n\n.dsh-genui-queue-dock { display: flex; flex-direction: column; gap: 8px; width: 100%; margin-bottom: 8px; padding: 8px 12px; color: var(--dsw-alias-label-primary, #1d2939); background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1, #fff)); border: 1px solid var(--dsw-alias-state-info-primary, #1570ef); border-radius: 11px; font-size: 12px; }\n.dsh-genui-queue-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }\n.dsh-genui-queue-summary { padding: 0; color: var(--dsw-alias-state-info-primary, #1570ef); background: none; border: 0; cursor: pointer; font-weight: 600; font-size: 12px; }\n.dsh-genui-queue-actions { display: inline-flex; flex-wrap: wrap; gap: 6px; }\n.dsh-genui-queue-list { display: flex; flex-direction: column; gap: 4px; margin: 0; padding: 6px 0 0; list-style: none; border-top: 1px solid var(--dsw-alias-border-l2, #e4e7ec); }\n.dsh-genui-queue-list li { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 4px 6px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border-radius: 6px; }\n.dsh-genui-queue-remove { padding: 0 4px; color: var(--dsw-alias-label-tertiary, #98a2b3); background: none; border: 0; cursor: pointer; }\n.dsh-genui-queue-remove:hover { color: var(--dsw-alias-state-error-primary, #d92d20); }\n\n.dsh-genui-composer-tools { position: relative; display: inline-flex; align-items: center; gap: 1px; }\n.dsh-genui-composer-btn { height: 28px; padding: 0 9px; color: var(--dsw-alias-label-secondary, #475467); background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #d0d5dd); border-radius: 7px 0 0 7px; cursor: pointer; font-size: 12px; font-weight: 600; }\n.dsh-genui-composer-caret { padding: 0 6px; border-left: 0; border-radius: 0 7px 7px 0; }\n.dsh-genui-composer-btn:hover { color: var(--dsw-alias-label-primary, #1d2939); border-color: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-composer-menu { position: absolute; bottom: calc(100% + 6px); left: 0; z-index: 60; display: flex; flex-direction: column; min-width: 220px; padding: 6px; background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1, #fff)); border: 1px solid var(--dsw-alias-border-l2, #d0d5dd); border-radius: 10px; box-shadow: 0 10px 28px rgb(16 24 40 / 16%); }\n.dsh-genui-composer-menu button { padding: 7px 10px; color: var(--dsw-alias-label-primary, #1d2939); background: none; border: 0; border-radius: 6px; text-align: left; cursor: pointer; font-size: 12px; }\n.dsh-genui-composer-menu button:hover { background: var(--dsw-alias-bg-layer-2, #f2f4f7); }\n.dsh-genui-composer-divider { height: 1px; margin: 5px 0; background: var(--dsw-alias-border-l2, #e4e7ec); }\n\n/* --- Gallery & Playground Modal --- */\n.dsh-genui-gallery-backdrop { position: fixed; inset: 0; z-index: 9999; display: flex; align-items: center; justify-content: center; padding: 20px; background: rgb(16 24 40 / 52%); backdrop-filter: blur(2px); }\n.dsh-genui-gallery-shell { display: flex; flex-direction: column; width: min(1120px, 100%); height: min(820px, 90vh); overflow: hidden; color: var(--dsw-alias-label-primary, #1d2939); background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1, #fff)); border: 1px solid var(--dsw-alias-border-l2, #d0d5dd); border-radius: 16px; box-shadow: 0 24px 60px rgb(16 24 40 / 28%); font: inherit; }\n.dsh-genui-gallery-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 16px; border-bottom: 1px solid var(--dsw-alias-border-l2, #e4e7ec); background: var(--dsw-alias-bg-layer-2, #f9fafb); }\n.dsh-genui-gallery-brand { display: flex; align-items: baseline; gap: 10px; }\n.dsh-genui-gallery-count { color: var(--dsw-alias-label-secondary, #667085); font-size: 12px; }\n.dsh-genui-gallery-tabs { display: inline-flex; gap: 6px; }\n.dsh-genui-gallery-tab { padding: 6px 12px; color: var(--dsw-alias-label-secondary, #475467); background: transparent; border: 1px solid transparent; border-radius: 8px; cursor: pointer; font-size: 13px; font-weight: 600; }\n.dsh-genui-gallery-tab.is-active { color: var(--dsw-alias-state-info-primary, #1570ef); background: var(--dsw-alias-card-fill, #fff); border-color: var(--dsw-alias-border-l2, #d0d5dd); }\n.dsh-genui-gallery-close { width: 30px; height: 30px; color: var(--dsw-alias-label-secondary, #667085); background: none; border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 8px; cursor: pointer; }\n.dsh-genui-gallery-toast { margin: 8px 16px 0; }\n.dsh-genui-gallery-body { display: grid; grid-template-columns: 260px minmax(0, 1fr); flex: 1; min-height: 0; }\n.dsh-genui-gallery-sidebar { display: flex; flex-direction: column; gap: 8px; padding: 12px; overflow-y: auto; border-right: 1px solid var(--dsw-alias-border-l2, #e4e7ec); background: var(--dsw-alias-bg-layer-2, #f9fafb); }\n.dsh-genui-gallery-search, .dsh-genui-mini-search { width: 100%; padding: 6px 10px; color: var(--dsw-alias-label-primary, #1d2939); background: var(--dsw-alias-bg-base, #fff); border: 1px solid var(--dsw-alias-border-l3, #d0d5dd); border-radius: 8px; font-size: 12px; }\n.dsh-genui-mini-search { width: auto; min-width: 140px; }\n.dsh-genui-gallery-groups { display: flex; flex-wrap: wrap; gap: 4px; }\n.dsh-genui-gallery-chip { padding: 3px 8px; color: var(--dsw-alias-label-secondary, #475467); background: var(--dsw-alias-card-fill, #fff); border: 1px solid var(--dsw-alias-border-l2, #d0d5dd); border-radius: 999px; cursor: pointer; font-size: 11px; }\n.dsh-genui-gallery-chip.is-active { color: #fff; background: var(--dsw-alias-state-info-primary, #1570ef); border-color: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-gallery-list { display: flex; flex-direction: column; gap: 4px; }\n.dsh-genui-gallery-item { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; width: 100%; padding: 8px 10px; color: var(--dsw-alias-label-primary, #1d2939); background: transparent; border: 1px solid transparent; border-radius: 8px; text-align: left; cursor: pointer; font-size: 12px; }\n.dsh-genui-gallery-item span { color: var(--dsw-alias-label-tertiary, #98a2b3); font-size: 11px; }\n.dsh-genui-gallery-item.is-active { background: var(--dsw-alias-card-fill, #fff); border-color: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-gallery-preview { padding: 16px; overflow-y: auto; }\n.dsh-genui-gallery-preview-inner { display: flex; flex-direction: column; gap: 12px; }\n.dsh-genui-gallery-actions { display: flex; flex-wrap: wrap; gap: 8px; }\n.dsh-genui-gallery-spec { padding: 12px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 10px; font-size: 12px; }\n.dsh-genui-gallery-spec h4 { margin: 0 0 8px; font-size: 13px; }\n.dsh-genui-gallery-spec ul { display: flex; flex-direction: column; gap: 4px; margin: 0; padding-left: 16px; }\n.dsh-genui-playground { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); flex: 1; min-height: 0; }\n.dsh-genui-playground-editor { display: flex; flex-direction: column; gap: 10px; padding: 14px; border-right: 1px solid var(--dsw-alias-border-l2, #e4e7ec); min-height: 0; }\n.dsh-genui-playground-textarea { flex: 1; min-height: 280px; padding: 12px; color: var(--dsw-alias-label-primary, #1d2939); background: var(--dsw-alias-markdown-code-block, var(--dsw-alias-bg-layer-2, #f2f4f7)); border: 1px solid var(--dsw-alias-border-l2, #d0d5dd); border-radius: 10px; font: 12px/1.42 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; resize: none; }\n.dsh-genui-playground-preview { padding: 14px; overflow-y: auto; }\n\n/* --- 1. Layout --- */\n.dsh-genui-subcard { padding: 12px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 10px; }\n.dsh-genui-subcard-header { margin-bottom: 10px; }\n.dsh-genui-subcard-title { margin: 0; font-size: 14px; font-weight: 650; }\n.dsh-genui-row { display: flex; flex-wrap: wrap; gap: 10px; }\n.dsh-genui-row-cell { flex: 1 1 160px; min-width: 0; }\n.dsh-genui-align-start { align-items: flex-start; }\n.dsh-genui-align-center { align-items: center; }\n.dsh-genui-align-end { align-items: flex-end; }\n.dsh-genui-align-stretch { align-items: stretch; }\n.dsh-genui-stack { display: flex; flex-direction: column; gap: 10px; }\n.dsh-genui-grid { display: grid; gap: 10px; }\n.dsh-genui-grid-1 { grid-template-columns: 1fr; }\n.dsh-genui-grid-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }\n.dsh-genui-grid-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }\n.dsh-genui-grid-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }\n.dsh-genui-grid-cell { min-width: 0; display: flex; flex-direction: column; }\n.dsh-genui-grid-cell > .dsh-genui-metric, .dsh-genui-grid-cell > .dsh-genui-gauge, .dsh-genui-grid-cell > .dsh-genui-subcard { flex: 1; height: 100%; }\n.dsh-genui-tabs { display: flex; flex-direction: column; gap: 10px; }\n.dsh-genui-tabs-list { display: flex; flex-wrap: wrap; gap: 6px; border-bottom: 1px solid var(--dsw-alias-border-l2, #e4e7ec); padding-bottom: 8px; }\n.dsh-genui-tab { display: inline-flex; align-items: center; gap: 6px; padding: 5px 11px; color: var(--dsw-alias-label-secondary, #667085); background: transparent; border: 1px solid transparent; border-radius: 8px; cursor: pointer; font-size: 13px; font-weight: 550; }\n.dsh-genui-tab.is-active { color: var(--dsw-alias-state-info-primary, #1570ef); background: var(--dsw-alias-bg-layer-2, #f2f4f7); border-color: var(--dsw-alias-border-l2, #d0d5dd); }\n.dsh-genui-tab-badge { padding: 0 5px; font-size: 11px; border-radius: 999px; background: var(--dsw-alias-bg-layer-3, #eaecf0); }\n.dsh-genui-tabs-panel { display: flex; flex-direction: column; gap: 10px; }\n.dsh-genui-details { padding: 10px 12px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 9px; }\n.dsh-genui-details summary { cursor: pointer; font-weight: 600; font-size: 13px; }\n.dsh-genui-details-body { display: flex; flex-direction: column; gap: 10px; margin-top: 10px; }\n.dsh-genui-carousel { display: flex; flex-direction: column; gap: 10px; padding: 12px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 10px; }\n.dsh-genui-carousel-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; }\n.dsh-genui-carousel-controls { display: inline-flex; align-items: center; gap: 8px; }\n.dsh-genui-carousel-index { color: var(--dsw-alias-label-secondary, #667085); font-size: 12px; font-variant-numeric: tabular-nums; }\n.dsh-genui-carousel-body { display: flex; flex-direction: column; gap: 8px; }\n\n/* --- 2. Content --- */\n.dsh-genui-section-title, .dsh-genui-segbar-title, .dsh-genui-draft-title, .dsh-genui-input-label { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary, #1d2939); }\n.dsh-genui-metric { padding: 12px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 10px; border-top: 3px solid var(--dsh-genui-tone); }\n.dsh-genui-metric-label { color: var(--dsw-alias-label-secondary, #667085); font-size: 12px; }\n.dsh-genui-metric-value { margin-top: 4px; font-size: 24px; font-weight: 700; font-variant-numeric: tabular-nums; }\n.dsh-genui-badge { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; color: var(--dsh-genui-tone); background: var(--dsw-alias-bg-layer-2, #f2f4f7); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 999px; font-size: 11px; font-weight: 600; white-space: nowrap; }\n.dsh-genui-icon-chip { display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; color: var(--dsh-genui-tone); background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 8px; font-size: 13px; font-weight: 550; }\n.dsh-genui-draft { display: flex; flex-direction: column; gap: 8px; padding: 12px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 10px; }\n.dsh-genui-draft-input { width: 100%; padding: 9px 11px; color: var(--dsw-alias-label-primary, #1d2939); background: var(--dsw-alias-bg-base, #fff); border: 1px solid var(--dsw-alias-border-l3, #d0d5dd); border-radius: 8px; resize: vertical; }\n.dsh-genui-draft-readonly { margin: 0; white-space: pre-wrap; font-family: inherit; }\n.dsh-genui-draft-actions { display: flex; flex-wrap: wrap; gap: 6px; }\n.dsh-genui-image { margin: 0; }\n.dsh-genui-image-el { display: block; max-width: 100%; max-height: 360px; border-radius: 10px; }\n.dsh-genui-image-placeholder { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; min-height: 92px; padding: 14px; color: var(--dsw-alias-label-secondary, #667085); background: var(--dsw-alias-bg-layer-2, #f2f4f7); border: 1px dashed var(--dsw-alias-border-l3, #d0d5dd); border-radius: 10px; text-align: center; font-size: 12px; }\n.dsh-genui-image-badge { padding: 1px 6px; font-size: 10px; font-weight: 700; border-radius: 4px; background: var(--dsw-alias-bg-layer-3, #eaecf0); }\n.dsh-genui-file, .dsh-genui-entity { display: flex; flex-direction: column; gap: 6px; padding: 11px 13px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 10px; }\n.dsh-genui-file-head, .dsh-genui-entity-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }\n.dsh-genui-file-path, .dsh-genui-source-ref { font: 12px/1.4 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; overflow-wrap: anywhere; }\n.dsh-genui-file-summary { color: var(--dsw-alias-label-secondary, #667085); font-size: 12px; }\n.dsh-genui-entity-meta { display: flex; flex-wrap: wrap; gap: 12px; margin: 0; font-size: 12px; }\n.dsh-genui-entity-meta dt { color: var(--dsw-alias-label-tertiary, #98a2b3); }\n.dsh-genui-entity-meta dd { margin: 0; font-weight: 600; }\n.dsh-genui-sources { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 0; list-style: none; font-size: 12px; }\n.dsh-genui-sources-chips { flex-direction: row; flex-wrap: wrap; }\n.dsh-genui-sources li { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 6px 10px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 8px; }\n.dsh-genui-source-snippet { width: 100%; margin: 2px 0 0; color: var(--dsw-alias-label-secondary, #667085); }\n\n/* --- 3. Data & 4. Media --- */\n.dsh-genui-sparkline { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 12px; color: var(--dsh-genui-tone); background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 10px; }\n.dsh-genui-sparkline-meta { display: flex; flex-direction: column; gap: 2px; color: var(--dsw-alias-label-primary, #1d2939); }\n.dsh-genui-sparkline-value { font-size: 18px; font-variant-numeric: tabular-nums; }\n.dsh-genui-sparkline-svg { width: 160px; height: 40px; flex-shrink: 0; }\n.dsh-genui-gauge { display: flex; flex-direction: column; align-items: center; padding: 10px 12px; color: var(--dsh-genui-tone); background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 10px; text-align: center; }\n.dsh-genui-gauge-svg { width: 120px; height: 72px; }\n.dsh-genui-gauge-track { stroke: var(--dsw-alias-bg-layer-3, #eaecf0); }\n.dsh-genui-gauge-text { fill: var(--dsw-alias-label-primary, #1d2939); font-size: 14px; font-weight: 700; }\n.dsh-genui-gauge-label { color: var(--dsw-alias-label-secondary, #667085); font-size: 12px; }\n.dsh-genui-segbar { display: flex; flex-direction: column; gap: 8px; }\n.dsh-genui-segbar-track { display: flex; width: 100%; height: 12px; overflow: hidden; border-radius: 999px; background: var(--dsw-alias-bg-layer-3, #eaecf0); gap: 2px; }\n.dsh-genui-segbar-slice { background: currentColor; }\n.dsh-genui-steps { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 0; list-style: none; }\n.dsh-genui-step { display: flex; align-items: flex-start; gap: 10px; padding: 8px 10px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 9px; }\n.dsh-genui-step-dot { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; border-radius: 50%; color: #fff; background: var(--dsh-genui-tone); font-size: 11px; font-weight: 700; flex-shrink: 0; }\n.dsh-genui-step-head { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }\n.dsh-genui-calendar { display: flex; flex-direction: column; gap: 8px; }\n.dsh-genui-calendar-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; font-size: 11px; }\n.dsh-genui-calendar-dow { text-align: center; color: var(--dsw-alias-label-tertiary, #98a2b3); font-weight: 600; padding: 3px 0; }\n.dsh-genui-calendar-day { min-height: 44px; padding: 4px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 6px; display: flex; flex-direction: column; gap: 2px; }\n.dsh-genui-calendar-day.has-event { border-color: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-calendar-pill { padding: 1px 4px; border-radius: 4px; background: var(--dsh-genui-tone); color: #fff; font-size: 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.dsh-genui-heatmap-grid { display: flex; flex-wrap: wrap; gap: 3px; }\n.dsh-genui-heatmap-cell { width: 14px; height: 14px; border-radius: 3px; background: var(--dsw-alias-bg-layer-3, #eaecf0); }\n.dsh-genui-heatmap-cell.level-1 { background: #a6f4c5; }\n.dsh-genui-heatmap-cell.level-2 { background: #6ce9a6; }\n.dsh-genui-heatmap-cell.level-3 { background: #12b76a; }\n.dsh-genui-heatmap-cell.level-4 { background: #027a48; }\n.dsh-genui-tree-list { margin: 0; padding-left: 16px; list-style: none; }\n.dsh-genui-tree-list.is-root { padding-left: 0; }\n.dsh-genui-tree-row { display: flex; align-items: center; gap: 6px; padding: 3px 0; font-size: 13px; }\n.dsh-genui-tree-toggle { width: 18px; height: 18px; padding: 0; color: var(--dsw-alias-label-secondary, #667085); background: none; border: 0; cursor: pointer; }\n.dsh-genui-tree-leaf { display: inline-block; width: 18px; text-align: center; color: var(--dsw-alias-label-tertiary, #98a2b3); }\n.dsh-genui-snippet, .dsh-genui-diff, .dsh-genui-diagram, .dsh-genui-map, .dsh-genui-treemap { margin: 0; }\n.dsh-genui-snippet pre { margin: 6px 0 0; padding: 10px; overflow: auto; background: var(--dsw-alias-markdown-code-block, var(--dsw-alias-bg-layer-2, #f2f4f7)); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 9px; font: 12px/1.55 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }\n.dsh-genui-snippet-line { display: flex; gap: 10px; padding: 0 4px; }\n.dsh-genui-snippet-line.is-highlight { background: rgb(21 112 239 / 12%); border-radius: 4px; }\n.dsh-genui-snippet-no { min-width: 28px; color: var(--dsw-alias-label-tertiary, #98a2b3); text-align: right; user-select: none; }\n.dsh-genui-diff-body { margin-top: 6px; overflow: auto; border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 9px; font: 12px/1.55 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }\n.dsh-genui-diff-header { padding: 4px 10px; color: var(--dsw-alias-state-info-primary, #1570ef); background: var(--dsw-alias-bg-layer-2, #f2f4f7); }\n.dsh-genui-diff-line { padding: 1px 10px; white-space: pre; }\n.dsh-genui-diff-line.is-add { background: rgb(18 183 106 / 14%); color: var(--dsw-alias-state-success-primary, #027a48); }\n.dsh-genui-diff-line.is-del { background: rgb(217 45 32 / 12%); color: var(--dsw-alias-state-error-primary, #b42318); }\n.dsh-genui-diagram-edge { color: var(--dsw-alias-label-tertiary, #98a2b3); }\n.dsh-genui-diagram-edge-label { fill: var(--dsw-alias-label-secondary, #667085); font-size: 11px; }\n.dsh-genui-diagram-node rect { fill: var(--dsw-alias-card-fill, #fff); stroke: var(--dsh-genui-tone); stroke-width: 1.8; }\n.dsh-genui-diagram-node text { fill: var(--dsw-alias-label-primary, #1d2939); font-size: 12px; font-weight: 600; }\n.dsh-genui-gallery-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }\n.dsh-genui-media-gallery.is-strip .dsh-genui-gallery-cards { display: flex; overflow-x: auto; }\n.dsh-genui-media-card { margin: 0; padding: 8px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 10px; text-align: left; cursor: pointer; }\n.dsh-genui-media-card.is-active { border-color: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-map-svg { width: 100%; height: auto; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 10px; }\n.dsh-genui-map-grid { stroke: var(--dsw-alias-border-l2, #e4e7ec); stroke-dasharray: 3 3; }\n.dsh-genui-map-route { stroke: var(--dsw-alias-state-info-primary, #1570ef); stroke-width: 2; stroke-dasharray: 5 4; }\n.dsh-genui-map-pin { cursor: pointer; fill: var(--dsh-genui-tone); }\n.dsh-genui-map-pin text { fill: var(--dsw-alias-label-primary, #1d2939); font-size: 11px; font-weight: 600; paint-order: stroke; stroke: var(--dsw-alias-bg-layer-2, #f9fafb); stroke-width: 3.5px; stroke-linejoin: round; }\n.dsh-genui-map-detail { margin-top: 6px; font-size: 12px; color: var(--dsw-alias-label-secondary, #667085); }\n.dsh-genui-hotspots-stage { position: relative; min-height: 150px; padding: 14px; background: var(--dsw-alias-bg-layer-2, #f2f4f7); border: 1px dashed var(--dsw-alias-border-l3, #d0d5dd); border-radius: 10px; }\n.dsh-genui-hotspot-pin { position: absolute; transform: translate(-50%, -50%); width: 24px; height: 24px; border-radius: 50%; border: 2px solid #fff; color: #fff; background: var(--dsh-genui-tone); cursor: pointer; font-size: 11px; font-weight: 700; }\n.dsh-genui-hotspot-pin.is-active { box-shadow: 0 0 0 3px rgb(21 112 239 / 35%); }\n.dsh-genui-hotspot-info { margin-top: 8px; padding: 8px 10px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border-radius: 8px; font-size: 12px; }\n\n/* --- 5. Inputs & 6. Widgets --- */\n.dsh-genui-slider { display: flex; flex-direction: column; gap: 5px; }\n.dsh-genui-slider-head, .dsh-genui-slider-bounds { display: flex; justify-content: space-between; font-size: 12px; }\n.dsh-genui-slider-val { color: var(--dsw-alias-state-info-primary, #1570ef); font-variant-numeric: tabular-nums; }\n.dsh-genui-slider input[type=\"range\"] { width: 100%; accent-color: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-slider-bounds { color: var(--dsw-alias-label-tertiary, #98a2b3); font-size: 11px; }\n.dsh-genui-stepper { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 11px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 9px; }\n.dsh-genui-stepper-controls { display: inline-flex; align-items: center; gap: 10px; }\n.dsh-genui-stepper-val { min-width: 36px; text-align: center; font-variant-numeric: tabular-nums; }\n.dsh-genui-toggle { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 9px 11px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 9px; cursor: pointer; }\n.dsh-genui-toggle-text { display: flex; flex-direction: column; gap: 2px; font-size: 13px; }\n.dsh-genui-toggle input { width: 18px; height: 18px; accent-color: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-choice, .dsh-genui-swatches, .dsh-genui-rating, .dsh-genui-buttons-wrap, .dsh-genui-option-cards-wrap { display: flex; flex-direction: column; gap: 8px; }\n.dsh-genui-choice-group, .dsh-genui-swatches-row, .dsh-genui-followups { display: flex; flex-wrap: wrap; gap: 6px; }\n.dsh-genui-choice-pill, .dsh-genui-swatch, .dsh-genui-followup-chip { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; color: var(--dsw-alias-label-primary, #1d2939); background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #d0d5dd); border-radius: 999px; cursor: pointer; font-size: 12px; font-weight: 550; }\n.dsh-genui-choice-pill.is-active, .dsh-genui-swatch.is-active { color: #fff; background: var(--dsw-alias-state-info-primary, #1570ef); border-color: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-swatch-dot { width: 12px; height: 12px; border-radius: 50%; border: 1px solid rgb(0 0 0 / 15%); }\n.dsh-genui-radio-group { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 0; border: 0; }\n.dsh-genui-radio-group legend { margin-bottom: 6px; font-size: 13px; font-weight: 600; }\n.dsh-genui-radio-item { display: flex; align-items: flex-start; gap: 8px; padding: 8px 10px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 9px; cursor: pointer; font-size: 13px; }\n.dsh-genui-radio-item.is-active { border-color: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-radio-body { display: flex; flex-direction: column; gap: 2px; }\n.dsh-genui-checklist { display: flex; flex-direction: column; gap: 8px; }\n.dsh-genui-checklist-head { display: flex; justify-content: space-between; align-items: center; }\n.dsh-genui-checklist-items { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 0; list-style: none; }\n.dsh-genui-checklist-items li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 7px 10px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 8px; font-size: 13px; }\n.dsh-genui-checklist-items li.is-done label span:first-of-type { text-decoration: line-through; opacity: .65; }\n.dsh-genui-checklist-items label { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; }\n.dsh-genui-checklist-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }\n.dsh-genui-list-editor-items { display: flex; flex-direction: column; gap: 5px; margin: 6px 0; padding: 0; list-style: none; }\n.dsh-genui-list-editor-items li { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 9px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 8px; font-size: 13px; }\n.dsh-genui-list-editor-btns { display: inline-flex; gap: 4px; }\n.dsh-genui-rating-stars { display: inline-flex; align-items: center; gap: 4px; }\n.dsh-genui-star { padding: 2px 4px; font-size: 20px; color: var(--dsw-alias-border-l3, #d0d5dd); background: none; border: 0; cursor: pointer; line-height: 1; }\n.dsh-genui-star.is-active { color: #f79009; }\n.dsh-genui-option-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; }\n.dsh-genui-option-card { display: flex; flex-direction: column; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 10px; overflow: hidden; }\n.dsh-genui-option-card.is-active { border-color: var(--dsw-alias-state-info-primary, #1570ef); box-shadow: 0 0 0 1px var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-option-card-btn { display: flex; flex-direction: column; gap: 6px; padding: 12px; color: inherit; background: none; border: 0; text-align: left; cursor: pointer; }\n.dsh-genui-option-card-btn p { margin: 0; color: var(--dsw-alias-label-secondary, #667085); font-size: 12px; }\n.dsh-genui-option-card-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }\n.dsh-genui-option-card-foot { padding: 6px 12px 10px; }\n.dsh-genui-cell-input { width: 100%; min-width: 72px; padding: 4px 7px; color: var(--dsw-alias-label-primary, #1d2939); background: var(--dsw-alias-bg-base, #fff); border: 1px solid var(--dsw-alias-border-l2, #d0d5dd); border-radius: 6px; font-size: 12px; }\n.dsh-genui-num-input { max-width: 96px; text-align: right; }\n.dsh-genui-timer { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 14px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 10px; }\n.dsh-genui-timer-clock { font-size: 26px; font-variant-numeric: tabular-nums; }\n.dsh-genui-timer-controls { display: inline-flex; gap: 6px; }\n.dsh-genui-quiz { display: flex; flex-direction: column; gap: 10px; }\n.dsh-genui-quiz-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }\n.dsh-genui-quiz-q { display: flex; flex-direction: column; gap: 7px; padding: 10px 12px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 10px; }\n.dsh-genui-quiz-options { display: flex; flex-wrap: wrap; gap: 6px; }\n.dsh-genui-quiz-opt { padding: 6px 11px; color: var(--dsw-alias-label-primary, #1d2939); background: var(--dsw-alias-card-fill, #fff); border: 1px solid var(--dsw-alias-border-l2, #d0d5dd); border-radius: 8px; cursor: pointer; font-size: 12px; }\n.dsh-genui-quiz-opt.is-correct { color: #027a48; border-color: #12b76a; background: rgb(18 183 106 / 12%); }\n.dsh-genui-quiz-opt.is-wrong { color: #b42318; border-color: #d92d20; background: rgb(217 45 32 / 12%); }\n.dsh-genui-quiz-exp { color: var(--dsw-alias-label-secondary, #667085); font-size: 12px; }\n.dsh-genui-flashcard-wrap { display: flex; flex-direction: column; gap: 8px; }\n.dsh-genui-flashcard { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; width: 100%; min-height: 112px; padding: 14px; color: var(--dsw-alias-label-primary, #1d2939); background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #d0d5dd); border-radius: 12px; text-align: left; cursor: pointer; }\n.dsh-genui-flashcard.is-flipped { border-color: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-flashcard-meta { display: flex; gap: 6px; }\n.dsh-genui-flashcard-body { font-size: 14px; font-weight: 550; }\n.dsh-genui-walkthrough { display: flex; flex-direction: column; gap: 10px; padding: 12px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 10px; }\n.dsh-genui-walkthrough-body h4 { margin: 0 0 4px; font-size: 14px; }\n.dsh-genui-walkthrough-body p { margin: 0; font-size: 13px; color: var(--dsw-alias-label-secondary, #667085); }\n.dsh-genui-walkthrough-code { margin: 8px 0 0; padding: 9px 11px; overflow: auto; background: var(--dsw-alias-markdown-code-block, #f2f4f7); border-radius: 8px; font: 12px/1.5 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }\n\n/* --- 7. Project, 8. Dev, 9. Manage, 10. Evidence --- */\n.dsh-genui-changes-list, .dsh-genui-commits, .dsh-genui-tests-list, .dsh-genui-logs-list, .dsh-genui-findings-list, .dsh-genui-deps, .dsh-genui-status-list, .dsh-genui-plan-steps, .dsh-genui-acceptance-list, .dsh-genui-transcript-list { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 0; list-style: none; font-size: 12px; }\n.dsh-genui-changes-list li, .dsh-genui-commits li, .dsh-genui-tests-list li, .dsh-genui-deps li, .dsh-genui-status-list li { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 6px 10px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 8px; }\n.dsh-genui-diff-counts { margin-left: auto; display: inline-flex; gap: 6px; font-variant-numeric: tabular-nums; font-weight: 600; }\n.dsh-genui-diff-counts .is-add { color: var(--dsw-alias-state-success-primary, #12b76a); }\n.dsh-genui-diff-counts .is-del { color: var(--dsw-alias-state-error-primary, #d92d20); }\n.dsh-genui-commit-sha { padding: 1px 6px; background: var(--dsw-alias-bg-layer-3, #eaecf0); border-radius: 5px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }\n.dsh-genui-commit-msg { flex: 1; }\n.dsh-genui-pr { display: flex; flex-direction: column; gap: 8px; padding: 12px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-inline-start: 3px solid var(--dsh-genui-tone); border-radius: 10px; }\n.dsh-genui-pr-head, .dsh-genui-pr-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 12px; }\n.dsh-genui-threads { display: flex; flex-direction: column; gap: 8px; }\n.dsh-genui-thread { padding: 9px 11px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 9px; font-size: 12px; }\n.dsh-genui-thread summary { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; cursor: pointer; }\n.dsh-genui-thread-msgs { display: flex; flex-direction: column; gap: 5px; margin: 8px 0 0; padding-left: 14px; }\n.dsh-genui-tests-head, .dsh-genui-logs-bar, .dsh-genui-findings-head, .dsh-genui-coverage-head, .dsh-genui-provenance-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }\n.dsh-genui-tests-badges, .dsh-genui-filter-bar { display: inline-flex; flex-wrap: wrap; gap: 5px; }\n.dsh-genui-test-err { width: 100%; color: var(--dsw-alias-state-error-primary, #d92d20); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }\n.dsh-genui-json { padding: 9px 11px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 9px; }\n.dsh-genui-json summary { cursor: pointer; font-weight: 600; font-size: 12px; }\n.dsh-genui-json pre { margin: 8px 0 0; max-height: 280px; overflow: auto; font: 12px/1.5 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }\n.dsh-genui-logs-list li { display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px; padding: 5px 8px; border-radius: 6px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; background: var(--dsw-alias-bg-layer-2, #f9fafb); }\n.dsh-genui-log-warn { border-inline-start: 3px solid var(--dsw-alias-state-warn-primary, #dc6803); }\n.dsh-genui-log-error { border-inline-start: 3px solid var(--dsw-alias-state-error-primary, #d92d20); color: var(--dsw-alias-state-error-primary, #d92d20); }\n.dsh-genui-log-lvl { font-weight: 700; font-size: 11px; }\n.dsh-genui-stacktrace { padding: 10px 12px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-state-error-primary, #d92d20); border-radius: 10px; font-size: 12px; }\n.dsh-genui-stacktrace-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; color: var(--dsw-alias-state-error-primary, #d92d20); }\n.dsh-genui-stacktrace-frames { margin: 8px 0 0; padding-left: 18px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }\n.dsh-genui-stacktrace-frames li.is-vendor { opacity: .6; }\n.dsh-genui-frame-fn { margin-right: 8px; font-weight: 600; }\n.dsh-genui-finding { padding: 9px 11px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-inline-start: 3px solid var(--dsh-genui-tone); border-radius: 9px; }\n.dsh-genui-finding-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }\n.dsh-genui-finding-detail { margin: 5px 0 0; color: var(--dsw-alias-label-secondary, #667085); }\n.dsh-genui-dep-ver { margin-left: auto; color: var(--dsw-alias-label-secondary, #667085); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }\n.dsh-genui-pipeline-stages { display: flex; flex-wrap: wrap; gap: 8px; margin: 6px 0 0; padding: 0; list-style: none; }\n.dsh-genui-stage { display: inline-flex; align-items: center; gap: 6px; padding: 7px 11px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsh-genui-tone); border-radius: 9px; font-size: 12px; }\n.dsh-genui-stage-glyph { color: var(--dsh-genui-tone); font-weight: 700; }\n.dsh-genui-benchmark-list, .dsh-genui-waterfall-rows { display: flex; flex-direction: column; gap: 8px; margin-top: 6px; }\n.dsh-genui-bench-track { width: 100%; height: 9px; background: var(--dsw-alias-bg-layer-3, #eaecf0); border-radius: 999px; overflow: hidden; }\n.dsh-genui-bench-bar { height: 100%; background: var(--dsw-alias-state-info-primary, #1570ef); border-radius: 999px; }\n.dsh-genui-bench-bar.is-best { background: var(--dsw-alias-state-success-primary, #12b76a); }\n.dsh-genui-waterfall-row { display: grid; grid-template-columns: 120px minmax(0, 1fr) 56px; align-items: center; gap: 8px; font-size: 12px; }\n.dsh-genui-waterfall-track { position: relative; height: 14px; background: var(--dsw-alias-bg-layer-2, #f2f4f7); border-radius: 5px; overflow: hidden; }\n.dsh-genui-waterfall-bar { position: absolute; top: 2px; bottom: 2px; background: var(--dsh-genui-tone); border-radius: 4px; }\n.dsh-genui-waterfall-dur { text-align: right; color: var(--dsw-alias-label-secondary, #667085); font-variant-numeric: tabular-nums; }\n.dsh-genui-treemap-svg { width: 100%; height: auto; }\n.dsh-genui-treemap-cell rect { fill: currentColor; fill-opacity: .84; }\n.dsh-genui-treemap-label { fill: #fff; font-size: 12px; font-weight: 700; }\n.dsh-genui-treemap-val { fill: rgb(255 255 255 / 88%); font-size: 11px; }\n.dsh-genui-board { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 10px; }\n.dsh-genui-board-col { padding: 10px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-top: 3px solid var(--dsh-genui-tone); border-radius: 10px; }\n.dsh-genui-board-head { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 12px; }\n.dsh-genui-board-cards { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 0; list-style: none; }\n.dsh-genui-board-card { padding: 8px; background: var(--dsw-alias-card-fill, #fff); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 8px; font-size: 12px; }\n.dsh-genui-board-meta { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-top: 5px; }\n.dsh-genui-roadmap { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; }\n.dsh-genui-roadmap-phase { padding: 10px 12px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 10px; font-size: 12px; }\n.dsh-genui-roadmap-head { display: flex; align-items: center; gap: 6px; margin-bottom: 6px; }\n.dsh-genui-roadmap-phase ul { margin: 0; padding-left: 16px; }\n.dsh-genui-status-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--dsh-genui-tone); }\n.dsh-genui-status-list li .dsh-genui-badge { margin-left: auto; }\n.dsh-genui-plan-item { display: flex; align-items: flex-start; gap: 8px; padding: 8px 10px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 9px; }\n.dsh-genui-plan-status-btn { width: 22px; height: 22px; border-radius: 50%; border: 1px solid var(--dsh-genui-tone); color: var(--dsh-genui-tone); background: var(--dsw-alias-card-fill, #fff); cursor: pointer; font-weight: 700; flex-shrink: 0; }\n.dsh-genui-plan-body { flex: 1; min-width: 0; }\n.dsh-genui-decision-weights { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; margin: 8px 0 10px; padding: 10px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 9px; font-size: 12px; }\n.dsh-genui-decision-weight { display: flex; flex-direction: column; gap: 4px; }\n.dsh-genui-decision-actions { display: inline-flex; align-items: center; gap: 6px; }\n.dsh-genui-table tr.is-winner td { background: rgb(18 183 106 / 7%); }\n.dsh-genui-envs { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; }\n.dsh-genui-env { display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 10px; font-size: 12px; }\n.dsh-genui-env-head { display: flex; justify-content: space-between; align-items: center; }\n.dsh-genui-acceptance-list li { display: flex; align-items: flex-start; gap: 8px; padding: 8px 10px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 8px; }\n.dsh-genui-acceptance-body { display: flex; flex-direction: column; gap: 3px; }\n.dsh-genui-transcript-list li { padding: 8px 10px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 8px; }\n.dsh-genui-transcript-list p { margin: 4px 0 0; }\n.dsh-genui-transcript-meta { display: flex; justify-content: space-between; color: var(--dsw-alias-label-secondary, #667085); }\n.dsh-genui-provenance { display: flex; flex-direction: column; gap: 8px; padding: 12px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 10px; }\n\n@media (max-width: 720px) {\n  .dsh-genui-gallery-body, .dsh-genui-playground { grid-template-columns: 1fr; }\n  .dsh-genui-grid-2, .dsh-genui-grid-3, .dsh-genui-grid-4 { grid-template-columns: 1fr; }\n}\n\n@media (max-width: 560px) {\n  .dsh-genui-card { padding: 14px; }\n  .dsh-genui-kv, .dsh-genui-kv-columns-1, .dsh-genui-kv-columns-2, .dsh-genui-kv-columns-3, .dsh-genui-kv-columns-4 { grid-template-columns: 1fr; }\n  .dsh-genui-buttons-row { flex-direction: column; align-items: stretch; }\n  .dsh-genui-form fieldset { grid-template-columns: 1fr; }\n  .dsh-genui-settings-row { grid-template-columns: 1fr; gap: 10px; }\n  .dsh-genui-settings-control { justify-content: flex-start; }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .dsh-genui-skeleton-line { animation: none; }\n}\n";
const cardStateStore = new Map();
const cardStateListeners = new Map();
const MAX_CARD_STATES = 1000;
const MAX_SESSION_CARD_STATES = 100;

function notifyCardState(key) {
  const listeners = cardStateListeners.get(key);
  if (listeners) listeners.forEach((listener) => listener());
}

function readCardState(key, initial) {
  if (!key || !cardStateStore.has(key)) return initial;
  return cardStateStore.get(key);
}

function pruneCardStates(sessionPrefix) {
  while (cardStateStore.size > MAX_CARD_STATES) {
    const oldest = cardStateStore.keys().next().value;
    cardStateStore.delete(oldest);
  }
  let count = 0;
  for (const key of cardStateStore.keys()) if (key.startsWith(sessionPrefix)) count += 1;
  while (count > MAX_SESSION_CARD_STATES) {
    const oldest = [...cardStateStore.keys()].find((key) => key.startsWith(sessionPrefix));
    if (!oldest) break;
    cardStateStore.delete(oldest);
    count -= 1;
  }
}

function writeCardState(key, value, sessionPrefix) {
  cardStateStore.delete(key);
  cardStateStore.set(key, value);
  pruneCardStates(sessionPrefix);
  notifyCardState(key);
}

function clearCardSession(sessionId) {
  const prefix = `${encodeURIComponent(String(sessionId))}::`;
  for (const key of [...cardStateStore.keys()]) if (key.startsWith(prefix)) cardStateStore.delete(key);
  for (const key of [...cardStateListeners.keys()]) if (key.startsWith(prefix)) cardStateListeners.delete(key);
}

function clearAllCardStates() {
  cardStateStore.clear();
  cardStateListeners.clear();
}

function cardStateKey(props, card) {
  const sessionId = String(props.sessionId || 'unknown-session');
  return card.id ? `${encodeURIComponent(sessionId)}::card:${card.id}` : null;
}

function useCardState(name, initial, stateKey) {
  const [fallback, setFallback] = React.useState(initial);
  const initialRef = React.useRef({ stateKey, value: initial });
  if (initialRef.current.stateKey !== stateKey) {
    initialRef.current = {
      stateKey,
      value: stateKey && initialRef.current.stateKey === null ? fallback : initial,
    };
  }
  const stableInitial = initialRef.current.value;
  const key = stateKey ? `${stateKey}::${name}` : null;
  const sessionPrefix = stateKey ? `${stateKey.split('::')[0]}::` : null;
  const subscribe = React.useCallback((listener) => {
    if (!key) return () => {};
    let listeners = cardStateListeners.get(key);
    if (!listeners) {
      listeners = new Set();
      cardStateListeners.set(key, listeners);
    }
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (!listeners.size) cardStateListeners.delete(key);
    };
  }, [key]);
  const getSnapshot = React.useCallback(() => key ? readCardState(key, stableInitial) : fallback, [key, stableInitial, fallback]);
  const stored = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const setStored = React.useCallback((update) => {
    if (!key) {
      setFallback(update);
      return;
    }
    const next = typeof update === 'function' ? update(readCardState(key, stableInitial)) : update;
    writeCardState(key, next, sessionPrefix);
  }, [key, stableInitial, sessionPrefix]);
  return key ? [stored, setStored] : [fallback, setFallback];
}

function WarningsPanel({ warnings }) {
  const h = React.createElement;
  if (!warnings?.length) return null;
  return h('div', { className: 'dsh-genui-warnings', role: 'status', 'aria-live': 'polite' },
    h('details', null,
      h('summary', null, `${warnings.length} 条提示`),
      h('ul', null, warnings.map((warning, index) => h('li', { key: index }, h('code', null, warning.path), ' ', warning.message)))));
}

function ErrorPanel({ errors, code, title = '卡片未能渲染' }) {
  const h = React.createElement;
  const [copied, setCopied] = React.useState(false);
  React.useEffect?.(() => {
    setCopied(false);
  }, [code]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code || '');
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return h('section', { className: 'dsh-genui-error', role: 'alert' },
    h('div', { className: 'dsh-genui-error-title' }, h('span', { 'aria-hidden': true }, '!'), title),
    h('ul', { className: 'dsh-genui-error-list' }, (errors || []).slice(0, 12).map((error, index) => h('li', { key: index }, h('code', null, error.path || '$'), ' ', error.message || 'Unknown error'))),
    h('details', null, h('summary', null, '查看源码'), h('pre', null, code || ''), h('button', { type: 'button', className: 'dsh-genui-copy', onClick: copy }, copied ? '已复制' : '复制源码')),
    copied ? h('div', { className: 'dsh-genui-feedback', role: 'status' }, '源码已复制') : null);
}

class GuiErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidUpdate(previous) {
    if (this.state.error && previous.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    if (this.state.error) return React.createElement(ErrorPanel, {
      errors: [{ path: '$', message: this.state.error.message || 'Renderer failed.' }],
      code: this.props.code,
      title: '卡片组件发生错误',
    });
    return this.props.children;
  }
}

const emptyUseInput = (selector) => selector(null);

function computeCardVars(card, localVars) {
  const merged = { ...(card.state || {}), ...(localVars || {}) };
  if (card.computed && typeof card.computed === 'object' && typeof FORMULA !== 'undefined') {
    for (const [key, expr] of Object.entries(card.computed)) {
      if (typeof expr === 'string') {
        merged[key] = FORMULA.safeEvaluateFormula(expr, merged, '');
      }
    }
  }
  return merged;
}

function CardView({ card, warnings, props }) {
  const h = React.createElement;
  const useInput = props.useInput || emptyUseInput;
  const inputState = useInput((state) => state);
  const phase = inputState?.phase || 'plain';
  const [feedback, setFeedback] = React.useState('');
  const disabled = phase !== 'plain' || typeof props.inputActions?.insertText !== 'function';
  const disabledReason = phase !== 'plain'
    ? '输入框正在提交，请稍后重试'
    : typeof props.inputActions?.insertText !== 'function' ? '当前宿主未提供输入框操作' : '';
  const stateKey = cardStateKey(props, card);
  const [localVars, setLocalVars] = useCardState('__vars__', card.state || {}, stateKey);
  const cardVars = computeCardVars(card, localVars);
  const setCardVar = (key, value) => {
    setLocalVars((current) => ({ ...(current || {}), [key]: value }));
  };
  const evalExpr = (expr) => (typeof FORMULA !== 'undefined' ? FORMULA.safeEvaluateFormula(expr, cardVars, '') : '');
  const interpolate = (text) => (typeof FORMULA !== 'undefined' ? FORMULA.interpolateTemplate(text, cardVars) : String(text ?? ''));
  const runAction = (text, mode, meta = {}) => {
    if (mode === 'queue' && typeof enqueueReply === 'function') {
      enqueueReply(props.sessionId, {
        kind: meta.kind || 'choice',
        label: meta.label || '',
        source: card.id || card.title || 'card',
        text,
      });
      setFeedback('已加入待发送回复队列');
      return;
    }
    if (disabled) return;
    const actions = props.inputActions;
    const canSend = mode === 'send' && composerIsEmpty(inputState);
    const span = actions.captureInsertion?.();
    const inserted = actions.insertText(text, span);
    if (inserted === false) {
      setFeedback('输入框正在提交，请稍后重试');
      return;
    }
    if (canSend) actions.submit();
    else if (mode === 'send') setFeedback('已有未发送内容，已改为回填草稿');
    else setFeedback('已回填到输入框');
  };
  const baseCtx = {
    sessionId: props.sessionId,
    stateKey,
    disabled,
    disabledReason,
    runAction,
    cardVars,
    setCardVar,
    evalExpr,
    interpolate,
  };
  const renderBlocks = (blocks, scopePrefix = 'root', depth = 1) => {
    if (depth > (DSL.MAX_NESTING_DEPTH || 6)) {
      return [h('div', { key: `${scopePrefix}-depth`, className: 'dsh-genui-disabled-reason' }, '组件嵌套超过最大深度限制（6 层）')];
    }
    return (blocks || []).map((block, index) => {
      const Renderer = blockRenderers[block.type];
      if (!Renderer) return null;
      const scope = `${scopePrefix}:${block.type}:${index}`;
      const blockCtx = {
        ...baseCtx,
        useCardState: (name, initial) => useCardState(`${scope}:${name}`, initial, stateKey),
        renderBlocks: (nested, childScope = 'child') => renderBlocks(nested, `${scope}:${childScope}`, depth + 1),
      };
      const node = h(Renderer, { key: `${scope}`, block, ctx: blockCtx });
      if (block.type === 'mermaid' || (block.type === 'diagram' && block.mermaid)) {
        const diagramCode = block.type === 'mermaid' ? block.code : block.mermaid;
        return h(GuiErrorBoundary, {
          key: `${scope}`,
          code: diagramCode,
          resetKey: `${stateKey || 'card'}:${scope}:${diagramCode}`,
        }, node);
      }
      return node;
    });
  };
  return h('article', { className: 'dsh-genui-card', 'data-card-id': card.id || undefined },
    card.title || card.subtitle ? h('header', { className: 'dsh-genui-header' },
      card.title ? h('h3', { className: 'dsh-genui-title' }, interpolate(card.title)) : null,
      card.subtitle ? h('div', { className: 'dsh-genui-subtitle' }, interpolate(card.subtitle)) : null) : null,
    h(WarningsPanel, { warnings }),
    h('div', { className: 'dsh-genui-blocks' }, renderBlocks(card.blocks, 'root', 1)),
    card.caption ? h('div', { className: 'dsh-genui-caption' }, interpolate(card.caption)) : null,
    feedback ? h('div', { className: 'dsh-genui-feedback', role: 'status' }, feedback) : null);
}

function CardSkeleton({ title }) {
  const h = React.createElement;
  return h('div', { className: 'dsh-genui-skeleton', role: 'status', 'aria-live': 'polite' },
    title ? h('div', { className: 'dsh-genui-skeleton-title' }, title) : null,
    h('div', { className: 'dsh-genui-skeleton-line' }),
    h('div', { className: 'dsh-genui-skeleton-line' }),
    h('span', { className: 'dsh-genui-sr-only' }, '正在生成卡片…'));
}

function GuiCard(props) {
  const h = React.createElement;
  const reactId = React.useId();
  const identity = `${props.sessionId || 'unknown-session'}:${reactId}`;
  const parser = React.useRef({ identity, state: null });
  if (parser.current.identity !== identity) parser.current = { identity, state: null };
  const code = typeof props.code === 'string' ? props.code : '';
  const config = props.config || runtimeConfig;
  const hasPrevalidated = !props.streaming && Boolean(props.validatedCard);
  const parsed = React.useMemo(
    () => (props.streaming || hasPrevalidated ? null : DSL.parseCard(code)),
    [code, props.streaming, hasPrevalidated],
  );
  const validation = React.useMemo(
    () => (hasPrevalidated ? null : (parsed?.ok ? DSL.validateCard(parsed.card, config) : null)),
    [parsed, config, hasPrevalidated],
  );
  let content;
  if (hasPrevalidated) {
    content = h(GuiErrorBoundary, { code, resetKey: `${identity}:prevalidated` },
      h(CardView, { card: props.validatedCard, warnings: props.validatedWarnings || [], props }));
  } else if (props.streaming) {
    const result = DSL.parseCardStream(code, parser.current.state, config);
    parser.current.state = result.state;
    if (result.card) {
      const streamValidation = DSL.validateCard(result.card, config);
      content = h(GuiErrorBoundary, { code, resetKey: `${identity}:stream` }, h(CardView, { card: result.card, warnings: streamValidation.warnings, props }));
    } else {
      content = h(CardSkeleton, { title: result.title });
    }
  } else if (!parsed.ok) {
    content = h(ErrorPanel, { errors: parsed.errors, code });
  } else {
    content = validation.ok
      ? h(GuiErrorBoundary, { code, resetKey: `${identity}:final` }, h(CardView, { card: parsed.card, warnings: validation.warnings, props }))
      : h(ErrorPanel, { errors: validation.errors, code });
  }
  return h('div', { className: 'dsh-genui-toolview' }, content);
}

const STANDALONE_MERMAID_MAX_CHARS = 20000;

function evaluateJsonFallbackCard(lang, code, streaming, config) {
  if (streaming || typeof code !== 'string' || (lang !== 'json' && lang !== '')) return null;
  const maxBytes = config?.maxCardBytes ?? DSL.DEFAULT_MAX_CARD_BYTES;
  if (code.length > maxBytes) return null;
  let card;
  try {
    const value = JSON.parse(code);
    if (value?.version === 1 && Array.isArray(value.blocks)) card = DSL.normalizeCard(value);
  } catch {
    return null;
  }
  if (!card) return null;
  const validation = DSL.validateCard(card, config);
  return validation.ok ? { card, warnings: validation.warnings } : null;
}

function FenceLayer(props) {
  const h = React.createElement;
  const config = props.config || runtimeConfig;
  const lang = String(props.lang || '').trim().toLowerCase();
  const fallback = typeof React.useMemo === 'function'
    ? React.useMemo(() => evaluateJsonFallbackCard(lang, props.code, props.streaming, config), [lang, props.code, props.streaming, config])
    : evaluateJsonFallbackCard(lang, props.code, props.streaming, config);
  if (lang === 'gui') return h(GuiCard, { ...props, config });
  if (lang === 'mermaid') {
    if (props.streaming || typeof props.code !== 'string' || !props.code.trim()) return props.children;
    if (Array.from(props.code).length > STANDALONE_MERMAID_MAX_CHARS) {
      return h('div', { className: 'dsh-genui-toolview' },
        h(ErrorPanel, {
          errors: [{ path: 'mermaid', message: `Mermaid diagram exceeds the ${STANDALONE_MERMAID_MAX_CHARS}-character limit.` }],
          code: props.code,
          title: '图示未能渲染',
        }));
    }
    return h('div', { className: 'dsh-genui-toolview' },
      h(GuiErrorBoundary, { code: props.code, resetKey: `mermaid:${props.code}` },
        h('article', { className: 'dsh-genui-card dsh-genui-mermaid-card' },
          h(MermaidDiagram, { code: props.code }))));
  }
  if (!fallback) return props.children;
  return h(GuiCard, {
    ...props,
    validatedCard: fallback.card,
    validatedWarnings: fallback.warnings,
    streaming: false,
    config,
  });
}

function safeToolCardCode(block) {
  try {
    const card = block?.args?.value?.('card');
    return card === undefined ? '' : JSON.stringify(card, null, 2);
  } catch {
    return '';
  }
}

function RenderUiRow(props) {
  const h = React.createElement;
  const fallbackCode = safeToolCardCode(props.block);
  return h(GuiErrorBoundary, { resetKey: props.callId, code: fallbackCode }, h(RenderUiRowContent, props));
}

function RenderUiRowContent(props) {
  const h = React.createElement;
  const block = props.block || {};
  const phase = props.phase || 'preparing';
  if (phase !== 'result') return h('div', { className: 'dsh-genui-toolrow', role: 'status' }, h('span', null, phase === 'start' ? '正在生成卡片…' : '正在准备卡片…'));
  const card = block.args?.value?.('card');
  const summary = block.args?.text?.('summary') || '';
  const result = block.meta;
  const code = JSON.stringify(card ?? {}, null, 2);
  if (block.isError || result?.ok !== true) {
    const errors = result?.errors || [{ path: '$', message: '工具返回了错误。' }];
    return h('section', { className: 'dsh-genui-toolrow dsh-genui-toolrow-error', role: 'alert' },
      h('strong', null, '卡片被拒绝'),
      errors.map((error, index) => h('span', { key: index }, h('code', null, error.path), ' ', error.message)));
  }
  const normalizedCard = DSL.normalizeCard(card);
  const validation = DSL.validateCard(normalizedCard, props.config || runtimeConfig);
  if (!validation.ok) return h(ErrorPanel, { errors: validation.errors, code, title: '卡片结果未通过校验' });
  const displayCard = summary
    ? { ...normalizedCard, title: normalizedCard.title || summary, subtitle: normalizedCard.subtitle || (normalizedCard.title ? summary : '') }
    : normalizedCard;
  return h(GuiCard, {
    ...props,
    validatedCard: displayCard,
    validatedWarnings: validation.warnings,
    code,
    streaming: false,
  });
}

function composerIsEmpty(state) {
  return !state?.draft?.trim() && !(state?.attachmentIds?.length);
}

function ensureStyles() {
  if (typeof document === 'undefined') return () => {};
  const existing = document.getElementById('dsh-genui-gallery-styles');
  if (existing) {
    existing.textContent = GENUI_STYLES;
    return () => {
      if (existing.parentNode) existing.remove();
    };
  }
  const style = document.createElement('style');
  style.id = 'dsh-genui-gallery-styles';
  style.setAttribute('data-dsh-genui-gallery', '');
  style.textContent = GENUI_STYLES;
  document.head.appendChild(style);
  return () => {
    if (style.parentNode) style.remove();
  };
}

const ClientPlugin = {
  inject: ['slots'],
  apply(ctx) {
    ctx.effect(() => ensureStyles());
    ctx.effect(() => () => {
      clearAllCardStates();
      if (typeof clearAllSessionQueues === 'function') clearAllSessionQueues();
      if (typeof closeGenuiGallery === 'function') closeGenuiGallery();
    });
    ctx.effect(() => ctx.slots.inject('conversation.chat.markdown.fence', () => ctx.slots.register({
      name: 'conversation.chat.markdown.fence',
      id: 'genui-gallery/card',
      order: 0,
      inject: (sessionId) => ({ sessionId }),
    }, (props) => React.createElement(FenceLayer, { ...props, config: runtimeConfig }))));
    ctx.effect(() => ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
      name: 'tool.call.toolview',
      id: 'genui-gallery/render-ui',
      key: 'render_ui',
      order: 0,
      inject: (sessionId) => ({ sessionId }),
    }, (props) => React.createElement(RenderUiRow, { ...props, config: runtimeConfig }))));
    if (typeof PluginConfigPage === 'function') {
      ctx.effect(() => ctx.slots.inject('plugins.row.config', () => ctx.slots.register({
        name: 'plugins.row.config',
        key: '@local/dsh-genui-gallery#genui-gallery',
      }, (props) => React.createElement(PluginConfigPage, props))));
    }
    if (typeof ReplyQueueDock === 'function') {
      ctx.effect(() => ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
        name: 'conversation.input.dock',
        id: 'genui-gallery/reply-queue',
        order: 0,
        inject: (sessionId) => ({ sessionId }),
      }, (props) => React.createElement(ReplyQueueDock, { ...props, config: runtimeConfig }))));
    }
    if (typeof ComposerGenuiControls === 'function') {
      ctx.effect(() => ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
        name: 'conversation.input.left',
        id: 'genui-gallery/composer-tools',
        order: 20,
        inject: (sessionId) => ({ sessionId }),
      }, (props) => React.createElement(ComposerGenuiControls, { ...props, config: runtimeConfig }))));
    }
    const initialScheme = ctx.get?.('theme')?.getTheme?.()?.active?.colorScheme ?? ctx.theme?.getTheme?.()?.active?.colorScheme;
    if ((initialScheme === 'dark' || initialScheme === 'light') && typeof setMermaidThemeHint === 'function') {
      setMermaidThemeHint(initialScheme);
    }
    ctx.effect(() => () => {
      if (typeof setMermaidThemeHint === 'function') setMermaidThemeHint(null);
    });
    if (typeof ctx.on === 'function') {
      ctx.effect(() => ctx.on('connection/reset', () => {
        clearAllCardStates();
        if (typeof clearAllSessionQueues === 'function') clearAllSessionQueues();
      }));
      ctx.effect(() => ctx.on('theme/change', (snapshot) => {
        const scheme = snapshot?.active?.colorScheme;
        if ((scheme === 'dark' || scheme === 'light') && typeof setMermaidThemeHint === 'function') {
          setMermaidThemeHint(scheme);
        }
      }));
    }
  },
};

    return {
      ...ClientPlugin,
      GuiCard,
      RenderUiRow,
      MermaidDiagram,
      PluginConfigPage,
      ReplyQueueDock,
      ComposerGenuiControls,
      GenuiGalleryContent,
      openGenuiGallery,
      closeGenuiGallery,
      enqueueReply,
      clearCardSession,
      clearAllCardStates,
      clearAllSessionQueues,
    };
  },
});
