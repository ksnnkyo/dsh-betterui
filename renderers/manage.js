export function BoardRenderer({ block, ctx }) {
  const h = React.createElement;
  return h('div', { className: 'dsh-genui-board' }, block.columns.map((col, cIdx) => h('section', { key: cIdx, className: `dsh-genui-board-col dsh-genui-tone-${col.tone || 'neutral'}` },
    h('header', { className: 'dsh-genui-board-head' },
      h('strong', null, ctx.interpolate(col.title)),
      h('span', { className: 'dsh-genui-stat-hint' }, String(col.cards.length))),
    h('ul', { className: 'dsh-genui-board-cards' }, col.cards.map((card, idx) => h('li', { key: idx, className: 'dsh-genui-board-card' },
      h('div', null, ctx.interpolate(card.title)),
      card.tag || card.owner
        ? h('div', { className: 'dsh-genui-board-meta' },
          card.tag ? h('span', { className: 'dsh-genui-badge dsh-genui-tone-neutral' }, card.tag) : null,
          card.owner ? h('span', { className: 'dsh-genui-stat-hint' }, card.owner) : null)
        : null))))));
}

export function RoadmapRenderer({ block, ctx }) {
  const h = React.createElement;
  const toneMap = { done: 'success', active: 'info', planned: 'neutral' };
  return h('div', { className: 'dsh-genui-roadmap' }, block.phases.map((phase, idx) => {
    const status = phase.status || 'planned';
    const tone = phase.tone || toneMap[status] || 'neutral';
    return h('div', { key: idx, className: `dsh-genui-roadmap-phase dsh-genui-tone-${tone}` },
      h('div', { className: 'dsh-genui-roadmap-head' },
        h('span', { className: `dsh-genui-badge dsh-genui-tone-${tone}` }, phase.period),
        h('strong', null, ctx.interpolate(phase.title))),
      h('ul', null, phase.items.map((item, iIdx) => h('li', { key: iIdx }, ctx.interpolate(item)))));
  }));
}

export function StatusRenderer({ block, ctx }) {
  const h = React.createElement;
  const toneMap = { operational: 'success', degraded: 'warn', outage: 'error', maintenance: 'info' };
  const labelMap = { operational: '正常', degraded: '降级', outage: '故障', maintenance: '维护中' };
  return h('ul', { className: 'dsh-genui-status-list' }, block.items.map((item, idx) => h('li', { key: idx },
    h('span', { className: `dsh-genui-status-dot dsh-genui-tone-${toneMap[item.state] || 'neutral'}`, 'aria-hidden': true }),
    h('strong', null, ctx.interpolate(item.name)),
    item.detail ? h('span', { className: 'dsh-genui-stat-hint' }, ctx.interpolate(item.detail)) : null,
    h('span', { className: `dsh-genui-badge dsh-genui-tone-${toneMap[item.state] || 'neutral'}` }, labelMap[item.state] || item.state))));
}

export function PlanRenderer({ block, ctx }) {
  const h = React.createElement;
  const [steps, setSteps] = ctx.useCardState('plan', block.steps.map((step) => ({ ...step })));
  const cycleStatus = (idx) => {
    const order = ['pending', 'active', 'done'];
    setSteps((current) => current.map((step, i) => (i === idx
      ? { ...step, status: order[(order.indexOf(step.status || 'pending') + 1) % order.length] }
      : step)));
  };
  const updateTitle = (idx, title) => {
    setSteps((current) => current.map((step, i) => (i === idx ? { ...step, title } : step)));
  };
  const glyph = { done: '✓', active: '●', pending: '○' };
  const tone = { done: 'success', active: 'info', pending: 'neutral' };
  return h('div', { className: 'dsh-genui-plan' },
    block.title ? h('div', { className: 'dsh-genui-section-title' }, ctx.interpolate(block.title)) : null,
    h('ol', { className: 'dsh-genui-plan-steps' }, steps.map((step, idx) => {
      const st = step.status || 'pending';
      return h('li', { key: step.id || idx, className: `dsh-genui-plan-item dsh-genui-tone-${tone[st]}` },
        h('button', {
          type: 'button',
          className: 'dsh-genui-plan-status-btn',
          'aria-label': `切换步骤状态：${step.title}`,
          onClick: () => cycleStatus(idx),
        }, glyph[st] || '○'),
        h('div', { className: 'dsh-genui-plan-body' },
          block.editable
            ? h('input', {
              type: 'text',
              className: 'dsh-genui-cell-input',
              value: step.title,
              onChange: (event) => updateTitle(idx, event.target.value),
            })
            : h('strong', null, ctx.interpolate(step.title)),
          step.detail ? h('div', { className: 'dsh-genui-stat-hint' }, ctx.interpolate(step.detail)) : null),
        block.commentable !== false
          ? h(CommentInlineTrigger, { sessionId: ctx.sessionId, targetLabel: step.title, source: 'plan' })
          : null);
    })));
}

export function DecisionRenderer({ block, ctx }) {
  const h = React.createElement;
  const [weights, setWeights] = ctx.useCardState(
    'decision-weights',
    Object.fromEntries(block.criteria.map((c) => [c.key, c.weight])),
  );
  const mode = block.mode || 'queue';
  const totalWeight = block.criteria.reduce((sum, c) => sum + (Number(weights[c.key]) || 0), 0) || 1;
  const ranked = block.options.map((option) => {
    const weighted = block.criteria.reduce((sum, c) => {
      const w = Number(weights[c.key]) || 0;
      const score = Number(option.scores?.[c.key]) || 0;
      return sum + (score * w) / totalWeight;
    }, 0);
    return { option, score: Number(weighted.toFixed(2)) };
  }).sort((a, b) => b.score - a.score);
  const topScore = ranked[0]?.score ?? 0;

  return h('div', { className: 'dsh-genui-decision' },
    block.title ? h('div', { className: 'dsh-genui-section-title' }, ctx.interpolate(block.title)) : null,
    h('div', { className: 'dsh-genui-decision-weights' }, block.criteria.map((c) => {
      const val = Number(weights[c.key]) ?? c.weight;
      return h('label', { key: c.key, className: 'dsh-genui-decision-weight' },
        h('span', null, `${c.label} (${val})`),
        h('input', {
          type: 'range',
          min: 0,
          max: 100,
          step: 5,
          value: val,
          onChange: (event) => setWeights((cur) => ({ ...cur, [c.key]: Number(event.target.value) })),
        }));
    })),
    h('div', { className: 'dsh-genui-table-wrap' },
      h('table', { className: 'dsh-genui-table' },
        h('thead', null, h('tr', null,
          h('th', { scope: 'col' }, '方案'),
          block.criteria.map((c) => h('th', { key: c.key, scope: 'col', className: 'dsh-genui-table-align-right' }, c.label)),
          h('th', { scope: 'col', className: 'dsh-genui-table-align-right' }, '加权总分'),
          h('th', { scope: 'col' }, '操作'))),
        h('tbody', null, ranked.map(({ option, score }) => h('tr', { key: option.name, className: score === topScore ? 'is-winner' : undefined },
          h('td', null,
            h('strong', null, option.name),
            score === topScore ? h('span', { className: 'dsh-genui-badge dsh-genui-tone-success' }, '推荐') : null,
            option.summary ? h('div', { className: 'dsh-genui-stat-hint' }, option.summary) : null),
          block.criteria.map((c) => h('td', { key: c.key, className: 'dsh-genui-table-align-right dsh-genui-numeric' }, String(option.scores?.[c.key] ?? '—'))),
          h('td', { className: 'dsh-genui-table-align-right dsh-genui-numeric' }, h('strong', null, score.toFixed(2))),
          h('td', null,
            h('div', { className: 'dsh-genui-decision-actions' },
              h('button', {
                type: 'button',
                className: 'dsh-genui-inline-chip is-primary',
                disabled: ctx.disabled && mode !== 'queue',
                onClick: () => ctx.runAction(`按当前权重选择「${option.name}」（加权得分 ${score.toFixed(2)}）`, mode, { label: '决策选择' }),
              }, '选择'),
              block.commentable ? h(CommentInlineTrigger, { sessionId: ctx.sessionId, targetLabel: option.name, source: 'decision' }) : null))))))));
}

export function EstimateRenderer({ block, ctx }) {
  const h = React.createElement;
  const [quantities, setQuantities] = ctx.useCardState('estimate-qty', block.items.map((item) => item.quantity));
  const editable = block.editable !== false;
  const prefix = block.currency || '';
  const suffix = block.unit ? ` ${block.unit}` : '';
  const rows = block.items.map((item, idx) => {
    const qty = Number.isFinite(Number(quantities[idx])) ? Number(quantities[idx]) : item.quantity;
    return { item, qty, subtotal: qty * item.rate };
  });
  const total = rows.reduce((sum, r) => sum + r.subtotal, 0);
  const fmt = (n) => Number(n.toFixed(2)).toString();
  return h('div', { className: 'dsh-genui-estimate' },
    block.title ? h('div', { className: 'dsh-genui-section-title' }, ctx.interpolate(block.title)) : null,
    h('div', { className: 'dsh-genui-table-wrap' },
      h('table', { className: 'dsh-genui-table' },
        h('thead', null, h('tr', null,
          h('th', { scope: 'col' }, '条目'),
          h('th', { scope: 'col', className: 'dsh-genui-table-align-right' }, '数量'),
          h('th', { scope: 'col', className: 'dsh-genui-table-align-right' }, '单价/系数'),
          h('th', { scope: 'col', className: 'dsh-genui-table-align-right' }, '小计'))),
        h('tbody', null, rows.map(({ item, qty, subtotal }, idx) => h('tr', { key: idx },
          h('td', null, ctx.interpolate(item.label), item.note ? h('div', { className: 'dsh-genui-stat-hint' }, item.note) : null),
          h('td', { className: 'dsh-genui-table-align-right dsh-genui-numeric' },
            editable
              ? h('input', {
                type: 'number',
                min: 0,
                step: 'any',
                className: 'dsh-genui-cell-input dsh-genui-num-input',
                value: qty,
                onChange: (event) => {
                  const val = Math.max(0, Number(event.target.value) || 0);
                  setQuantities((cur) => cur.map((q, i) => (i === idx ? val : q)));
                },
              })
              : fmt(qty)),
          h('td', { className: 'dsh-genui-table-align-right dsh-genui-numeric' }, `${prefix}${fmt(item.rate)}`),
          h('td', { className: 'dsh-genui-table-align-right dsh-genui-numeric' }, `${prefix}${fmt(subtotal)}${suffix}`)))),
        h('tfoot', null, h('tr', null,
          h('td', { colSpan: 3 }, h('strong', null, '合计')),
          h('td', { className: 'dsh-genui-table-align-right dsh-genui-numeric' }, h('strong', null, `${prefix}${fmt(total)}${suffix}`)))))));
}

export function EnvironmentsRenderer({ block }) {
  const h = React.createElement;
  const toneMap = { healthy: 'success', deploying: 'info', degraded: 'warn', paused: 'neutral' };
  return h('div', { className: 'dsh-genui-envs' }, block.items.map((env, idx) => {
    const status = env.status || 'healthy';
    return h('div', { key: idx, className: `dsh-genui-env dsh-genui-tone-${toneMap[status] || 'neutral'}` },
      h('div', { className: 'dsh-genui-env-head' },
        h('strong', null, env.name),
        h('span', { className: `dsh-genui-badge dsh-genui-tone-${toneMap[status] || 'neutral'}` }, status)),
      h('code', null, env.version),
      env.updatedAt ? h('div', { className: 'dsh-genui-stat-hint' }, env.updatedAt) : null);
  }));
}
