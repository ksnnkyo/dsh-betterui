export function AcceptanceRenderer({ block, ctx }) {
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

export function CompareRenderer({ block, ctx }) {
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

export function TranscriptRenderer({ block, ctx }) {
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

export function ProvenanceRenderer({ block, ctx }) {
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
