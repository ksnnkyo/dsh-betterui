export function TextRenderer({ block }) {
  const h = React.createElement;
  return h('p', { className: `dsh-genui-text dsh-genui-tone-${block.tone || 'neutral'}${block.strong ? ' dsh-genui-strong' : ''}` }, block.text);
}

export function CalloutRenderer({ block }) {
  const h = React.createElement;
  return h('aside', { className: `dsh-genui-callout dsh-genui-tone-${block.tone || 'neutral'}`, 'data-tone': block.tone || 'neutral' },
    block.title ? h('div', { className: 'dsh-genui-callout-title' }, block.title) : null,
    h('div', null, block.text));
}

export function StatsRenderer({ block }) {
  const h = React.createElement;
  return h('dl', { className: 'dsh-genui-stats' }, block.items.map((item, index) =>
    h('div', { className: 'dsh-genui-stat', key: index },
      h('dt', null, item.label),
      h('dd', null, item.value),
      item.delta !== undefined ? h('span', { className: 'dsh-genui-stat-delta' }, item.delta) : null,
      item.hint ? h('span', { className: 'dsh-genui-stat-hint' }, item.hint) : null)));
}

export function KvRenderer({ block }) {
  const h = React.createElement;
  const columns = block.columns || 2;
  return h('dl', { className: `dsh-genui-kv dsh-genui-kv-columns-${columns}` }, block.items.map((item, index) =>
    h('div', { className: 'dsh-genui-kv-item', key: index }, h('dt', null, item.k), h('dd', null, String(item.v)))));
}

export function ListRenderer({ block }) {
  const h = React.createElement;
  const Tag = block.ordered ? 'ol' : 'ul';
  return h(Tag, { className: 'dsh-genui-list' }, block.items.map((item, index) => {
    const text = typeof item === 'string' ? item : item.text;
    const hint = typeof item === 'string' ? null : item.hint;
    return h('li', { key: index }, h('span', null, text), hint ? h('span', { className: 'dsh-genui-list-hint' }, hint) : null);
  }));
}

export function ProgressRenderer({ block }) {
  const h = React.createElement;
  return h('div', { className: 'dsh-genui-progress-list' }, block.items.map((item, index) => {
    const max = item.max ?? 100;
    const value = Math.min(item.value, max);
    return h('div', { className: 'dsh-genui-progress-item', key: index },
      h('div', { className: 'dsh-genui-progress-label' },
        h('span', null, item.label),
        block.showValue !== false ? h('span', { className: 'dsh-genui-progress-value' }, `${item.value} / ${max}`) : null),
      h('progress', {
        className: `dsh-genui-progress dsh-genui-tone-${item.tone || 'neutral'}`,
        max,
        value,
        'aria-label': `${item.label}: ${item.value} / ${max}`,
      }));
  }));
}

export function TimelineRenderer({ block }) {
  const h = React.createElement;
  return h('ol', { className: 'dsh-genui-timeline' }, block.items.map((item, index) =>
    h('li', { className: `dsh-genui-timeline-item dsh-genui-tone-${item.tone || 'neutral'}`, key: index, 'data-tone': item.tone || 'neutral' },
      h('span', { className: 'dsh-genui-timeline-dot', 'aria-hidden': true }),
      h('div', null,
        h('div', { className: 'dsh-genui-timeline-heading' }, h('strong', null, item.label), item.at ? h('time', null, item.at) : null),
        item.text ? h('div', { className: 'dsh-genui-timeline-text' }, item.text) : null))));
}

export function DividerRenderer({ block }) {
  const h = React.createElement;
  return h('div', { className: 'dsh-genui-divider', role: 'separator' },
    h('span', null, block.label || ''),
    h('span', { className: 'dsh-genui-divider-line', 'aria-hidden': true }));
}

export function CodeRenderer({ block }) {
  const h = React.createElement;
  return h('figure', { className: 'dsh-genui-code' },
    block.caption ? h('figcaption', null, block.caption) : null,
    h('pre', null, h('code', { 'data-language': block.language || 'text' }, block.text)));
}
