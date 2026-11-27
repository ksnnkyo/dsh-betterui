export function LogsRenderer({ block, ctx }) {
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

export function StackTraceRenderer({ block }) {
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

export function FindingsRenderer({ block, ctx }) {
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

export function CoverageRenderer({ block }) {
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

export function DependenciesRenderer({ block }) {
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

export function PipelineRenderer({ block, ctx }) {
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

export function BenchmarkRenderer({ block, ctx }) {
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

export function WaterfallRenderer({ block, ctx }) {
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

export function TreemapRenderer({ block, ctx }) {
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
