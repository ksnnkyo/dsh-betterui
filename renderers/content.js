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

export function DraftRenderer({ block, ctx }) {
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

export function MetricRenderer({ block, ctx }) {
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

export function BadgeRenderer({ block, ctx }) {
  const h = React.createElement;
  const glyph = block.icon ? (SEMANTIC_ICONS[String(block.icon).toLowerCase()] || block.icon) : null;
  return h('span', { className: `dsh-genui-badge dsh-genui-tone-${block.tone || 'neutral'}` },
    glyph ? h('span', { 'aria-hidden': true }, glyph) : null,
    ctx.interpolate(block.label));
}

export function IconRenderer({ block, ctx }) {
  const h = React.createElement;
  const key = String(block.name || '').toLowerCase();
  const glyph = SEMANTIC_ICONS[key] || '●';
  return h('span', { className: `dsh-genui-icon-chip dsh-genui-tone-${block.tone || 'neutral'}` },
    h('span', { className: 'dsh-genui-icon-glyph', 'aria-hidden': true }, glyph),
    block.label ? h('span', null, ctx.interpolate(block.label)) : h('span', null, block.name));
}

export function ImageRenderer({ block, ctx }) {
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

export function FileRenderer({ block, ctx }) {
  const h = React.createElement;
  return h('div', { className: `dsh-genui-file dsh-genui-tone-${block.tone || 'neutral'}` },
    h('div', { className: 'dsh-genui-file-head' },
      h('span', { className: 'dsh-genui-file-icon', 'aria-hidden': true }, '▤'),
      h('code', { className: 'dsh-genui-file-path' }, block.path),
      block.lines ? h('span', { className: 'dsh-genui-badge dsh-genui-tone-info' }, block.lines) : null,
      block.size ? h('span', { className: 'dsh-genui-stat-hint' }, block.size) : null),
    block.summary ? h('div', { className: 'dsh-genui-file-summary' }, ctx.interpolate(block.summary)) : null);
}

export function EntityRenderer({ block, ctx }) {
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

export function SourcesRenderer({ block, ctx }) {
  const h = React.createElement;
  const layout = block.layout || 'list';
  return h('ul', { className: `dsh-genui-sources dsh-genui-sources-${layout}` }, block.items.map((item, idx) => h('li', { key: idx },
    h('strong', null, ctx.interpolate(item.title)),
    item.kind ? h('span', { className: 'dsh-genui-badge dsh-genui-tone-neutral' }, item.kind) : null,
    item.ref ? h('code', { className: 'dsh-genui-source-ref' }, item.ref) : null,
    item.snippet ? h('p', { className: 'dsh-genui-source-snippet' }, ctx.interpolate(item.snippet)) : null)));
}
