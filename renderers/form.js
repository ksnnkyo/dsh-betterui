function initialFormValues(fields) {
  return Object.fromEntries(fields.map((field) => [field.key, field.value ?? (field.kind === 'checkbox' ? false : '')]));
}

export function FormRenderer({ block, ctx }) {
  const h = React.createElement;
  const formId = React.useId().replace(/[^A-Za-z0-9_-]/g, '');
  const [values, setValues] = ctx.useCardState('form-values', initialFormValues(block.fields));
  const updateValue = (key, value) => setValues((current) => ({ ...current, [key]: value }));
  const submit = (event) => {
    event.preventDefault();
    const lines = block.fields.map((field) => `- ${field.key}: ${String(values[field.key] ?? '')}`);
    ctx.runAction(`${block.submitPrompt}\n${lines.join('\n')}`, block.mode || 'draft');
  };
  return h('form', { className: 'dsh-genui-form', onSubmit: submit, 'aria-disabled': ctx.disabled },
    h('fieldset', { disabled: ctx.disabled },
      h('legend', { className: 'dsh-genui-sr-only' }, '填写参数'),
      block.fields.map((field) => {
        const id = `${formId}-${field.key}`;
        const value = values[field.key] ?? '';
        if (field.kind === 'checkbox') {
          return h('div', { className: 'dsh-genui-field dsh-genui-field-checkbox', key: field.key },
            h('label', { htmlFor: id }, h('input', { id, type: 'checkbox', checked: Boolean(value), onChange: (event) => updateValue(field.key, event.target.checked) }), field.label));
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
    h('button', { type: 'submit', className: 'dsh-genui-button dsh-genui-button-primary', disabled: ctx.disabled }, block.submitLabel || '提交'),
    ctx.disabledReason ? h('div', { className: 'dsh-genui-disabled-reason' }, ctx.disabledReason) : null);
}

export function ButtonsRenderer({ block, ctx }) {
  const h = React.createElement;
  return h('div', { className: `dsh-genui-buttons dsh-genui-buttons-${block.layout || 'row'}`, role: 'group', 'aria-label': '选择一个操作' },
    block.items.map((item, index) => h('button', {
      key: index,
      type: 'button',
      className: `dsh-genui-button dsh-genui-tone-${item.tone || 'neutral'}`,
      disabled: ctx.disabled,
      onClick: () => ctx.runAction(item.prompt, block.mode || 'draft'),
      title: item.hint,
    }, h('span', null, item.label), item.hint ? h('span', { className: 'dsh-genui-button-hint' }, item.hint) : null)),
    ctx.disabledReason ? h('div', { className: 'dsh-genui-disabled-reason', role: 'status' }, ctx.disabledReason) : null);
}
