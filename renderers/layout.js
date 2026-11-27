export function CardBlockRenderer({ block, ctx }) {
  const h = React.createElement;
  return h('section', { className: `dsh-genui-subcard dsh-genui-tone-${block.tone || 'neutral'}` },
    block.title || block.subtitle
      ? h('header', { className: 'dsh-genui-subcard-header' },
        block.title ? h('h4', { className: 'dsh-genui-subcard-title' }, ctx.interpolate(block.title)) : null,
        block.subtitle ? h('div', { className: 'dsh-genui-subtitle' }, ctx.interpolate(block.subtitle)) : null)
      : null,
    h('div', { className: 'dsh-genui-blocks' }, ctx.renderBlocks(block.blocks, 'card')));
}

export function RowRenderer({ block, ctx }) {
  const h = React.createElement;
  const align = block.align || 'stretch';
  return h('div', { className: `dsh-genui-row dsh-genui-align-${align}` },
    ctx.renderBlocks(block.blocks, 'row').map((node, index) => h('div', { key: index, className: 'dsh-genui-row-cell' }, node)));
}

export function StackRenderer({ block, ctx }) {
  const h = React.createElement;
  return h('div', { className: 'dsh-genui-stack' }, ctx.renderBlocks(block.blocks, 'stack'));
}

export function GridRenderer({ block, ctx }) {
  const h = React.createElement;
  const columns = Math.max(1, Math.min(4, Number(block.columns) || 2));
  return h('div', { className: `dsh-genui-grid dsh-genui-grid-${columns}` },
    ctx.renderBlocks(block.blocks, 'grid').map((node, index) => h('div', { key: index, className: 'dsh-genui-grid-cell' }, node)));
}

export function TabsRenderer({ block, ctx }) {
  const h = React.createElement;
  const initialIndex = Math.max(0, block.items.findIndex((item) => item.id && item.id === block.defaultTab));
  const [activeIndex, setActiveIndex] = ctx.useCardState('tab', initialIndex);
  const safeIndex = activeIndex >= 0 && activeIndex < block.items.length ? activeIndex : 0;
  const current = block.items[safeIndex];
  return h('div', { className: 'dsh-genui-tabs' },
    h('div', { className: 'dsh-genui-tabs-list', role: 'tablist' }, block.items.map((item, index) => h('button', {
      key: item.id || index,
      type: 'button',
      role: 'tab',
      'aria-selected': index === safeIndex,
      className: `dsh-genui-tab${index === safeIndex ? ' is-active' : ''}`,
      onClick: () => setActiveIndex(index),
    },
    h('span', null, ctx.interpolate(item.label)),
    item.badge ? h('span', { className: 'dsh-genui-tab-badge' }, ctx.interpolate(item.badge)) : null))),
    h('div', { className: 'dsh-genui-tabs-panel', role: 'tabpanel' },
      ctx.renderBlocks(current.blocks, `tab-${safeIndex}`)));
}

export function DetailsRenderer({ block, ctx }) {
  const h = React.createElement;
  return h('details', { className: 'dsh-genui-details', open: Boolean(block.open) },
    h('summary', null, ctx.interpolate(block.summary)),
    h('div', { className: 'dsh-genui-details-body' },
      block.text ? h('p', { className: 'dsh-genui-text' }, ctx.interpolate(block.text)) : null,
      block.blocks?.length ? ctx.renderBlocks(block.blocks, 'details') : null));
}

export function CarouselRenderer({ block, ctx }) {
  const h = React.createElement;
  const [index, setIndex] = ctx.useCardState('slide', 0);
  const total = block.items.length;
  const safe = index >= 0 && index < total ? index : 0;
  const item = block.items[safe];
  return h('div', { className: 'dsh-genui-carousel' },
    h('div', { className: 'dsh-genui-carousel-bar' },
      h('strong', null, item.title ? ctx.interpolate(item.title) : `第 ${safe + 1} / ${total} 页`),
      h('div', { className: 'dsh-genui-carousel-controls' },
        h('button', { type: 'button', className: 'dsh-genui-inline-chip', disabled: safe <= 0, onClick: () => setIndex(Math.max(0, safe - 1)) }, '上一页'),
        h('span', { className: 'dsh-genui-carousel-index' }, `${safe + 1} / ${total}`),
        h('button', { type: 'button', className: 'dsh-genui-inline-chip', disabled: safe >= total - 1, onClick: () => setIndex(Math.min(total - 1, safe + 1)) }, '下一页'))),
    h('div', { className: 'dsh-genui-carousel-body' }, ctx.renderBlocks(item.blocks, `slide-${safe}`)),
    item.caption ? h('div', { className: 'dsh-genui-caption' }, ctx.interpolate(item.caption)) : null);
}
