export function TextRenderer({ block, ctx }) {
  const h = React.createElement;
  const text = ctx?.interpolate ? ctx.interpolate(block.text) : block.text;
  return h('p', { className: `dsh-genui-text dsh-genui-tone-${block.tone || 'neutral'}${block.strong ? ' dsh-genui-strong' : ''}` }, text);
}

export function CalloutRenderer({ block, ctx }) {
  const h = React.createElement;
  const title = block.title ? (ctx?.interpolate ? ctx.interpolate(block.title) : block.title) : null;
  const text = ctx?.interpolate ? ctx.interpolate(block.text) : block.text;
  return h('aside', { className: `dsh-genui-callout dsh-genui-tone-${block.tone || 'neutral'}`, 'data-tone': block.tone || 'neutral' },
    title ? h('div', { className: 'dsh-genui-callout-title' }, title) : null,
    h('div', null, text));
}

export function StatsRenderer({ block, ctx }) {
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

export function KvRenderer({ block, ctx }) {
  const h = React.createElement;
  const columns = block.columns || 2;
  return h('dl', { className: `dsh-genui-kv dsh-genui-kv-columns-${columns}` }, block.items.map((item, index) =>
    h('div', { className: 'dsh-genui-kv-item', key: index },
      h('dt', null, item.k),
      h('dd', null, typeof item.v === 'string' && ctx?.interpolate ? ctx.interpolate(item.v) : String(item.v)))));
}

export function ListRenderer({ block, ctx }) {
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

export function ProgressRenderer({ block, ctx }) {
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

export function TimelineRenderer({ block, ctx }) {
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

export function DividerRenderer({ block, ctx }) {
  const h = React.createElement;
  const label = block.label && ctx?.interpolate ? ctx.interpolate(block.label) : (block.label || '');
  return h('div', { className: 'dsh-genui-divider', role: 'separator' },
    h('span', null, label),
    h('span', { className: 'dsh-genui-divider-line', 'aria-hidden': true }));
}

export function CodeRenderer({ block }) {
  const h = React.createElement;
  return h('figure', { className: 'dsh-genui-code' },
    block.caption ? h('figcaption', null, block.caption) : null,
    h('pre', null, h('code', { 'data-language': block.language || 'text' }, block.text)));
}
