export function ImageSearchRenderer({ block, ctx }) {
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

export function GalleryRenderer({ block }) {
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

export function MapRenderer({ block }) {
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

export function HotspotsRenderer({ block }) {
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
