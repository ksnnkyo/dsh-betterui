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

export const BLOCK_GROUPS = [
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

export const TYPE_ALIASES = {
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

export function canonicalizeBlockType(type) {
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

export const BLOCK_CATALOG_ENTRIES = [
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

export const BLOCK_CATALOG_BY_TYPE = Object.fromEntries(
  BLOCK_CATALOG_ENTRIES.map((entry) => [entry.type, entry]),
);

export function buildDslSchema() {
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
