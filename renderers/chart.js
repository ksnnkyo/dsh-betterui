function tickScale(min, max, step, expand) {
  const first = (expand ? Math.floor(min / step) : Math.ceil(min / step)) * step;
  const last = (expand ? Math.ceil(max / step) : Math.floor(max / step)) * step;
  const intervals = last < first ? -1 : Math.round((last - first) / step);
  return { min: first, max: last, count: intervals + 1 };
}

function materializeTicks(scale, step) {
  return Array.from({ length: scale.count }, (_, index) => Number((scale.min + index * step).toPrecision(12)));
}

export function niceScale(min, max, targetTicks = 5) {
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

export function niceTicks(min, max, targetTicks = 5) {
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

export function getChartYDomain(block) {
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

export function ChartRenderer({ block }) {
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
