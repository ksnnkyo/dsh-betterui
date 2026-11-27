export function SparklineRenderer({ block, ctx }) {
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

export function GaugeRenderer({ block, ctx }) {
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

export function SegmentedBarRenderer({ block, ctx }) {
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

export function StepsRenderer({ block, ctx }) {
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

export function CalendarRenderer({ block }) {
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

export function CalendarHeatmapRenderer({ block }) {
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

export function TreeRenderer({ block }) {
  const h = React.createElement;
  return h('div', { className: 'dsh-genui-tree' },
    block.title ? h('div', { className: 'dsh-genui-segbar-title' }, block.title) : null,
    h('ul', { className: 'dsh-genui-tree-list is-root' }, block.nodes.map((node, idx) => h(TreeBranch, { key: idx, node, depth: 0 }))));
}

export function SnippetRenderer({ block }) {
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

export function DiffRenderer({ block }) {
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

export function DiagramRenderer({ block }) {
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
