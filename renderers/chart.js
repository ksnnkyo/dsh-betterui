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

export function ChartRenderer({ block }) {
  const h = React.createElement;
  const clipId = `dsh-genui-clip-${React.useId().replace(/[^A-Za-z0-9_-]/g, '')}`;
  const [figureRef, width] = useChartWidth();
  const height = Math.max(180, Math.min(220, Math.round(width * 0.3)));
  const margin = { top: 14, right: 16, bottom: 38, left: 54 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const allPoints = block.series.flatMap((series) => series.points);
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
  const summary = `${block.variant} chart with ${block.series.length} series and ${allPoints.length} points.`;
  const rows = block.series.flatMap((series) => series.points.map((point) => ({ series: series.name, x: point.x, y: point.y })));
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
