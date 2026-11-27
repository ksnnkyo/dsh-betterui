function initialFormValues(fields) {
  return Object.fromEntries(fields.map((field) => {
    if (field.value !== undefined) return [field.key, field.value];
    if (field.kind === 'checkbox') return [field.key, false];
    if (field.kind === 'slider') return [field.key, field.min ?? 0];
    return [field.key, ''];
  }));
}

export function FormRenderer({ block, ctx }) {
  const h = React.createElement;
  const formId = React.useId().replace(/[^A-Za-z0-9_-]/g, '');
  const [values, setValues] = ctx.useCardState('form-values', initialFormValues(block.fields));
  const mode = block.mode || 'draft';
  const evalScope = { ...(ctx.cardVars || {}), ...values };
  const computedRows = (block.computed || []).map((item) => {
    const raw = typeof FORMULA !== 'undefined' ? FORMULA.safeEvaluateFormula(item.expr, evalScope, '—') : '—';
    return { ...item, value: raw };
  });
  const updateValue = (key, value) => {
    setValues((current) => ({ ...current, [key]: value }));
    if (typeof ctx.setCardVar === 'function') ctx.setCardVar(key, value);
  };
  const submit = (event) => {
    event.preventDefault();
    const lines = block.fields.map((field) => `- ${field.key}: ${String(values[field.key] ?? '')}`);
    computedRows.forEach((item) => lines.push(`- ${item.label}: ${item.prefix || ''}${item.value}${item.suffix || ''}`));
    const prompt = ctx.interpolate ? ctx.interpolate(block.submitPrompt) : block.submitPrompt;
    ctx.runAction(`${prompt}\n${lines.join('\n')}`, mode, { label: block.submitLabel || '表单提交' });
  };
  return h('form', { className: 'dsh-genui-form', onSubmit: submit, 'aria-disabled': ctx.disabled && mode !== 'queue' },
    h('fieldset', { disabled: ctx.disabled && mode !== 'queue' },
      h('legend', { className: 'dsh-genui-sr-only' }, '填写参数'),
      block.fields.map((field) => {
        const id = `${formId}-${field.key}`;
        const value = values[field.key] ?? '';
        if (field.kind === 'checkbox') {
          return h('div', { className: 'dsh-genui-field dsh-genui-field-checkbox', key: field.key },
            h('label', { htmlFor: id }, h('input', { id, type: 'checkbox', checked: Boolean(value), onChange: (event) => updateValue(field.key, event.target.checked) }), field.label));
        }
        if (field.kind === 'slider') {
          const min = field.min ?? 0;
          const max = field.max ?? 100;
          const step = field.step ?? 1;
          const numeric = Number.isFinite(Number(value)) ? Number(value) : min;
          return h('div', { className: 'dsh-genui-field dsh-genui-slider', key: field.key },
            h('div', { className: 'dsh-genui-slider-head' },
              h('label', { htmlFor: id }, field.label),
              h('strong', { className: 'dsh-genui-slider-val' }, `${numeric}${field.unit || ''}`)),
            h('input', {
              id,
              type: 'range',
              min,
              max,
              step,
              value: numeric,
              onChange: (event) => updateValue(field.key, Number(event.target.value)),
            }));
        }
        return h('div', { className: 'dsh-genui-field', key: field.key },
          h('label', { htmlFor: id }, field.label),
          field.kind === 'textarea'
            ? h('textarea', { id, rows: 4, value, onChange: (event) => updateValue(field.key, event.target.value) })
            : field.kind === 'select'
              ? h('select', { id, value, onChange: (event) => updateValue(field.key, event.target.value) },
                  h('option', { value: '' }, '请选择'),
                  field.options.map((option) => h('option', { value: option, key: option }, option)))
              : h('input', { id, type: field.kind, value, onChange: (event) => updateValue(field.key, field.kind === 'number' ? (event.target.value === '' ? '' : Number(event.target.value)) : event.target.value) }));
      })),
    computedRows.length
      ? h('dl', { className: 'dsh-genui-stats dsh-genui-computed-stats' }, computedRows.map((item, idx) => h('div', { key: idx, className: 'dsh-genui-stat' },
        h('dt', null, item.label),
        h('dd', null, `${item.prefix || ''}${item.value}${item.suffix || ''}`),
        item.hint ? h('span', { className: 'dsh-genui-stat-hint' }, item.hint) : null)))
      : null,
    h('button', { type: 'submit', className: 'dsh-genui-button dsh-genui-button-primary', disabled: ctx.disabled && mode !== 'queue' }, block.submitLabel || '提交'),
    ctx.disabledReason && mode !== 'queue' ? h('div', { className: 'dsh-genui-disabled-reason' }, ctx.disabledReason) : null);
}

export function ButtonsRenderer({ block, ctx }) {
  const h = React.createElement;
  const mode = block.mode || 'draft';
  return h('div', { className: 'dsh-genui-buttons-wrap' },
    h('div', { className: `dsh-genui-buttons dsh-genui-buttons-${block.layout || 'row'}`, role: 'group', 'aria-label': '选择一个操作' },
      block.items.map((item, index) => h('button', {
        key: index,
        type: 'button',
        className: `dsh-genui-button dsh-genui-tone-${item.tone || 'neutral'}`,
        disabled: ctx.disabled && mode !== 'queue',
        onClick: () => ctx.runAction(ctx.interpolate ? ctx.interpolate(item.prompt) : item.prompt, mode, { label: item.label }),
        title: item.hint,
      }, h('span', null, ctx.interpolate ? ctx.interpolate(item.label) : item.label), item.hint ? h('span', { className: 'dsh-genui-button-hint' }, item.hint) : null))),
    block.allowOther && typeof OtherInlineBox === 'function'
      ? h(OtherInlineBox, { label: '其他选项', mode: mode === 'queue' ? 'queue' : mode, ctx })
      : null,
    ctx.disabledReason && mode !== 'queue' ? h('div', { className: 'dsh-genui-disabled-reason', role: 'status' }, ctx.disabledReason) : null);
}
