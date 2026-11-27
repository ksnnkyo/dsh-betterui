function useBoundState(ctx, key, bind, initial) {
  const [local, setLocal] = ctx.useCardState(key, initial);
  const hasBind = Boolean(bind && typeof ctx.setCardVar === 'function');
  const value = hasBind && ctx.cardVars && Object.hasOwn(ctx.cardVars, bind) ? ctx.cardVars[bind] : local;
  const setValue = (next) => {
    const resolved = typeof next === 'function' ? next(value) : next;
    setLocal(resolved);
    if (hasBind) ctx.setCardVar(bind, resolved);
  };
  return [value, setValue];
}

export function SliderRenderer({ block, ctx }) {
  const h = React.createElement;
  const id = React.useId().replace(/[^A-Za-z0-9_-]/g, '');
  const fallback = block.value !== undefined ? block.value : block.min;
  const [rawValue, setValue] = useBoundState(ctx, 'slider', block.bind, fallback);
  const numeric = Number.isFinite(Number(rawValue)) ? Number(rawValue) : block.min;
  const step = block.step || 1;
  return h('div', { className: 'dsh-genui-slider' },
    h('div', { className: 'dsh-genui-slider-head' },
      h('label', { htmlFor: id }, ctx.interpolate(block.label)),
      h('strong', { className: 'dsh-genui-slider-val' }, `${numeric}${block.unit || ''}`)),
    h('input', {
      id,
      type: 'range',
      min: block.min,
      max: block.max,
      step,
      value: numeric,
      onChange: (event) => setValue(Number(event.target.value)),
    }),
    h('div', { className: 'dsh-genui-slider-bounds' },
      h('span', null, `${block.min}${block.unit || ''}`),
      h('span', null, `${block.max}${block.unit || ''}`)));
}

export function StepperRenderer({ block, ctx }) {
  const h = React.createElement;
  const step = block.step || 1;
  const min = block.min !== undefined ? block.min : -Infinity;
  const max = block.max !== undefined ? block.max : Infinity;
  const [rawValue, setValue] = useBoundState(ctx, 'stepper', block.bind, block.value ?? (Number.isFinite(min) ? min : 0));
  const current = Number.isFinite(Number(rawValue)) ? Number(rawValue) : 0;
  const clamp = (n) => Math.max(min, Math.min(max, Number(n.toPrecision(12))));
  return h('div', { className: 'dsh-genui-stepper' },
    h('span', { className: 'dsh-genui-stepper-label' }, ctx.interpolate(block.label)),
    h('div', { className: 'dsh-genui-stepper-controls' },
      h('button', { type: 'button', className: 'dsh-genui-inline-chip', disabled: current <= min, 'aria-label': `减少${block.label}`, onClick: () => setValue(clamp(current - step)) }, '−'),
      h('strong', { className: 'dsh-genui-stepper-val' }, `${current}${block.unit || ''}`),
      h('button', { type: 'button', className: 'dsh-genui-inline-chip', disabled: current >= max, 'aria-label': `增加${block.label}`, onClick: () => setValue(clamp(current + step)) }, '+')));
}

export function ToggleRenderer({ block, ctx }) {
  const h = React.createElement;
  const id = React.useId().replace(/[^A-Za-z0-9_-]/g, '');
  const [checked, setChecked] = useBoundState(ctx, 'toggle', block.bind, Boolean(block.value));
  return h('label', { className: 'dsh-genui-toggle', htmlFor: id },
    h('span', { className: 'dsh-genui-toggle-text' },
      h('strong', null, ctx.interpolate(block.label)),
      block.hint ? h('span', { className: 'dsh-genui-stat-hint' }, ctx.interpolate(block.hint)) : null),
    h('input', {
      id,
      type: 'checkbox',
      role: 'switch',
      checked: Boolean(checked),
      onChange: (event) => setChecked(event.target.checked),
    }));
}

export function ChoiceRenderer({ block, ctx }) {
  const h = React.createElement;
  const multiple = Boolean(block.multiple);
  const initial = multiple ? (block.value ? [block.value] : []) : (block.value ?? block.options[0]);
  const [selected, setSelected] = useBoundState(ctx, 'choice', block.bind, initial);
  const isSelected = (option) => (multiple ? (Array.isArray(selected) && selected.includes(option)) : selected === option);
  const toggle = (option) => {
    if (!multiple) {
      setSelected(option);
      return;
    }
    const list = Array.isArray(selected) ? selected : [];
    setSelected(list.includes(option) ? list.filter((item) => item !== option) : [...list, option]);
  };
  return h('div', { className: 'dsh-genui-choice' },
    block.label ? h('div', { className: 'dsh-genui-input-label' }, ctx.interpolate(block.label)) : null,
    h('div', { className: 'dsh-genui-choice-group', role: 'group', 'aria-label': block.label || '选择项' },
      block.options.map((option) => h('button', {
        key: option,
        type: 'button',
        className: `dsh-genui-choice-pill${isSelected(option) ? ' is-active' : ''}`,
        'aria-pressed': isSelected(option),
        onClick: () => toggle(option),
      }, option))),
    block.allowOther ? h(OtherInlineBox, { label: '其他选项', mode: 'queue', promptPrefix: block.label ? `${block.label}：` : '', ctx }) : null);
}

export function RadioRenderer({ block, ctx }) {
  const h = React.createElement;
  const name = React.useId().replace(/[^A-Za-z0-9_-]/g, '');
  const normalized = block.options.map((option) => (typeof option === 'string' ? { value: option, label: option, hint: '' } : option));
  const [selected, setSelected] = useBoundState(ctx, 'radio', block.bind, block.value ?? normalized[0]?.value ?? '');
  return h('fieldset', { className: 'dsh-genui-radio-group' },
    block.label ? h('legend', null, ctx.interpolate(block.label)) : null,
    normalized.map((option) => h('label', { key: option.value, className: `dsh-genui-radio-item${selected === option.value ? ' is-active' : ''}` },
      h('input', {
        type: 'radio',
        name,
        checked: selected === option.value,
        onChange: () => setSelected(option.value),
      }),
      h('span', { className: 'dsh-genui-radio-body' },
        h('strong', null, option.label),
        option.hint ? h('span', { className: 'dsh-genui-stat-hint' }, option.hint) : null))),
    block.allowOther ? h(OtherInlineBox, { label: '其他选项', mode: 'queue', promptPrefix: block.label ? `${block.label}：` : '', ctx }) : null);
}

export function SelectRenderer({ block, ctx }) {
  const h = React.createElement;
  const id = React.useId().replace(/[^A-Za-z0-9_-]/g, '');
  const [value, setValue] = useBoundState(ctx, 'select', block.bind, block.value ?? block.options[0] ?? '');
  return h('div', { className: 'dsh-genui-field' },
    h('label', { htmlFor: id }, ctx.interpolate(block.label)),
    h('select', { id, value: String(value ?? ''), onChange: (event) => setValue(event.target.value) },
      block.options.map((option) => h('option', { key: option, value: option }, option))));
}

export function ChecklistRenderer({ block, ctx }) {
  const h = React.createElement;
  const [checkedMap, setCheckedMap] = ctx.useCardState(
    'checklist',
    Object.fromEntries(block.items.map((item, idx) => [item.id || String(idx), Boolean(item.checked)])),
  );
  const mode = block.mode || 'queue';
  const doneCount = block.items.filter((item, idx) => Boolean(checkedMap[item.id || String(idx)])).length;
  const toggle = (key) => setCheckedMap((current) => ({ ...current, [key]: !current[key] }));
  const submit = () => {
    const summary = block.items.map((item, idx) => {
      const key = item.id || String(idx);
      return `${checkedMap[key] ? '[x]' : '[ ]'} ${item.label}`;
    }).join('; ');
    const text = block.submitPrompt ? `${ctx.interpolate(block.submitPrompt)} ${summary}` : summary;
    ctx.runAction(text, mode, { kind: 'checklist', label: block.title || '检查清单' });
  };
  return h('div', { className: 'dsh-genui-checklist' },
    h('div', { className: 'dsh-genui-checklist-head' },
      h('strong', null, ctx.interpolate(block.title || '检查清单')),
      h('span', { className: 'dsh-genui-stat-hint' }, `${doneCount} / ${block.items.length}`)),
    h('ul', { className: 'dsh-genui-checklist-items' }, block.items.map((item, idx) => {
      const key = item.id || String(idx);
      const checked = Boolean(checkedMap[key]);
      return h('li', { key, className: checked ? 'is-done' : undefined },
        h('label', null,
          h('input', { type: 'checkbox', checked, onChange: () => toggle(key) }),
          h('span', null, ctx.interpolate(item.label)),
          item.hint ? h('span', { className: 'dsh-genui-list-hint' }, ctx.interpolate(item.hint)) : null),
        block.commentable ? h(CommentInlineTrigger, { sessionId: ctx.sessionId, targetLabel: item.label, source: 'checklist' }) : null);
    })),
    h('div', { className: 'dsh-genui-checklist-foot' },
      block.submitPrompt || block.mode
        ? h('button', { type: 'button', className: 'dsh-genui-inline-chip is-primary', disabled: ctx.disabled && mode !== 'queue', onClick: submit }, mode === 'queue' ? '汇总清单到待发送队列' : '提交清单状态')
        : null,
      block.allowOther ? h(OtherInlineBox, { label: '补充检查项', mode: 'queue', promptPrefix: '补充检查项：', ctx }) : null));
}

export function ListEditorRenderer({ block, ctx }) {
  const h = React.createElement;
  const [items, setItems] = useBoundState(ctx, 'list-editor', block.bind, Array.isArray(block.items) ? block.items : []);
  const [draft, setDraft] = React.useState('');
  const list = Array.isArray(items) ? items : [];
  const mode = block.mode || 'queue';

  const add = () => {
    const trimmed = draft.trim();
    if (!trimmed || list.length >= 30) return;
    setItems([...list, trimmed]);
    setDraft('');
  };
  const remove = (idx) => setItems(list.filter((_, i) => i !== idx));
  const move = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    const next = [...list];
    const [picked] = next.splice(idx, 1);
    next.splice(target, 0, picked);
    setItems(next);
  };

  return h('div', { className: 'dsh-genui-list-editor' },
    h('div', { className: 'dsh-genui-input-label' }, ctx.interpolate(block.label)),
    h('ul', { className: 'dsh-genui-list-editor-items' }, list.map((item, idx) => h('li', { key: `${item}-${idx}` },
      h('span', null, item),
      h('span', { className: 'dsh-genui-list-editor-btns' },
        h('button', { type: 'button', className: 'dsh-genui-inline-chip', disabled: idx === 0, 'aria-label': '上移', onClick: () => move(idx, -1) }, '↑'),
        h('button', { type: 'button', className: 'dsh-genui-inline-chip', disabled: idx === list.length - 1, 'aria-label': '下移', onClick: () => move(idx, 1) }, '↓'),
        h('button', { type: 'button', className: 'dsh-genui-inline-chip', 'aria-label': '删除', onClick: () => remove(idx) }, '✕'))))),
    h('div', { className: 'dsh-genui-other-row' },
      h('input', {
        type: 'text',
        value: draft,
        placeholder: block.placeholder || '新增条目后回车…',
        onChange: (event) => setDraft(event.target.value),
        onKeyDown: (event) => { if (event.key === 'Enter') { event.preventDefault(); add(); } },
      }),
      h('button', { type: 'button', className: 'dsh-genui-inline-chip', disabled: !draft.trim(), onClick: add }, '添加'),
      block.mode
        ? h('button', {
          type: 'button',
          className: 'dsh-genui-inline-chip is-primary',
          disabled: (ctx.disabled && mode !== 'queue') || !list.length,
          onClick: () => ctx.runAction(`${block.label}：${list.join(', ')}`, mode, { label: block.label }),
        }, mode === 'queue' ? '加入队列' : '回填列表')
        : null));
}

export function InputRenderer({ block, ctx }) {
  const h = React.createElement;
  const id = React.useId().replace(/[^A-Za-z0-9_-]/g, '');
  const [value, setValue] = useBoundState(ctx, 'input', block.bind, block.value ?? '');
  const isNumber = block.kind === 'number';
  return h('div', { className: 'dsh-genui-field' },
    h('label', { htmlFor: id }, ctx.interpolate(block.label)),
    h('input', {
      id,
      type: isNumber ? 'number' : 'text',
      value: value ?? '',
      placeholder: block.placeholder || undefined,
      onChange: (event) => setValue(isNumber ? (event.target.value === '' ? '' : Number(event.target.value)) : event.target.value),
    }));
}

export function TextareaRenderer({ block, ctx }) {
  const h = React.createElement;
  const id = React.useId().replace(/[^A-Za-z0-9_-]/g, '');
  const [value, setValue] = useBoundState(ctx, 'textarea', block.bind, block.value ?? '');
  return h('div', { className: 'dsh-genui-field' },
    h('label', { htmlFor: id }, ctx.interpolate(block.label)),
    h('textarea', {
      id,
      rows: block.rows || 3,
      value: String(value ?? ''),
      placeholder: block.placeholder || undefined,
      onChange: (event) => setValue(event.target.value),
    }));
}

export function DateInputRenderer({ block, ctx }) {
  const h = React.createElement;
  const id = React.useId().replace(/[^A-Za-z0-9_-]/g, '');
  const [value, setValue] = useBoundState(ctx, 'date-input', block.bind, block.value ?? '');
  return h('div', { className: 'dsh-genui-field' },
    h('label', { htmlFor: id }, ctx.interpolate(block.label)),
    h('input', { id, type: 'date', value: String(value ?? ''), onChange: (event) => setValue(event.target.value) }));
}

export function RatingRenderer({ block, ctx }) {
  const h = React.createElement;
  const max = Math.max(3, Math.min(10, Number(block.max) || 5));
  const [score, setScore] = useBoundState(ctx, 'rating', block.bind, Number(block.value) || 0);
  return h('div', { className: 'dsh-genui-rating' },
    h('span', { className: 'dsh-genui-input-label' }, ctx.interpolate(block.label)),
    h('div', { className: 'dsh-genui-rating-stars', role: 'radiogroup', 'aria-label': block.label },
      Array.from({ length: max }, (_, idx) => {
        const n = idx + 1;
        const active = n <= Number(score);
        return h('button', {
          key: n,
          type: 'button',
          className: `dsh-genui-star${active ? ' is-active' : ''}`,
          'aria-label': `${n} / ${max}`,
          'aria-pressed': active,
          onClick: () => setScore(n),
        }, '★');
      }),
      h('span', { className: 'dsh-genui-stat-hint' }, `${Number(score) || 0} / ${max}`)));
}

export function OptionCardsRenderer({ block, ctx }) {
  const h = React.createElement;
  const multiple = Boolean(block.multiple);
  const mode = block.mode || 'queue';
  const [selected, setSelected] = ctx.useCardState('option-cards', []);
  const toggle = (item, idx) => {
    const id = item.id || item.title || String(idx);
    if (!multiple) {
      setSelected([id]);
      const prompt = item.prompt ? ctx.interpolate(item.prompt) : `选择方案：${item.title}`;
      ctx.runAction(prompt, mode, { kind: 'choice', label: item.title });
      return;
    }
    const next = selected.includes(id) ? selected.filter((v) => v !== id) : [...selected, id];
    setSelected(next);
  };
  const submitMultiple = () => {
    const chosen = block.items.filter((item, idx) => selected.includes(item.id || item.title || String(idx)));
    if (!chosen.length) return;
    ctx.runAction(`已选方案：${chosen.map((item) => item.title).join('、')}`, mode, { kind: 'choice', label: '多选方案' });
  };
  return h('div', { className: 'dsh-genui-option-cards-wrap' },
    h('div', { className: 'dsh-genui-option-cards' }, block.items.map((item, idx) => {
      const id = item.id || item.title || String(idx);
      const active = selected.includes(id);
      return h('div', { key: id, className: `dsh-genui-option-card dsh-genui-tone-${item.tone || 'neutral'}${active ? ' is-active' : ''}` },
        h('button', {
          type: 'button',
          className: 'dsh-genui-option-card-btn',
          disabled: ctx.disabled && mode !== 'queue',
          onClick: () => toggle(item, idx),
        },
        h('div', { className: 'dsh-genui-option-card-head' },
          h('strong', null, ctx.interpolate(item.title)),
          item.badge ? h('span', { className: `dsh-genui-badge dsh-genui-tone-${item.tone || 'info'}` }, item.badge) : null),
        item.description ? h('p', null, ctx.interpolate(item.description)) : null),
        block.commentable ? h('div', { className: 'dsh-genui-option-card-foot' }, h(CommentInlineTrigger, { sessionId: ctx.sessionId, targetLabel: item.title, source: 'option_cards' })) : null);
    })),
    multiple
      ? h('button', { type: 'button', className: 'dsh-genui-inline-chip is-primary', disabled: !selected.length || (ctx.disabled && mode !== 'queue'), onClick: submitMultiple }, `提交已选 (${selected.length})`)
      : null,
    block.allowOther ? h(OtherInlineBox, { label: '其他方案', mode: 'queue', promptPrefix: '补充方案：', ctx }) : null);
}

export function SwatchesRenderer({ block, ctx }) {
  const h = React.createElement;
  const [selected, setSelected] = useBoundState(ctx, 'swatches', block.bind, block.value ?? block.items[0]?.name ?? '');
  return h('div', { className: 'dsh-genui-swatches' },
    block.label ? h('div', { className: 'dsh-genui-input-label' }, ctx.interpolate(block.label)) : null,
    h('div', { className: 'dsh-genui-swatches-row', role: 'group', 'aria-label': block.label || '色板' }, block.items.map((item) => h('button', {
      key: item.name,
      type: 'button',
      className: `dsh-genui-swatch${selected === item.name ? ' is-active' : ''}`,
      'aria-pressed': selected === item.name,
      onClick: () => setSelected(item.name),
    },
    h('span', { className: 'dsh-genui-swatch-dot', style: { backgroundColor: item.color }, 'aria-hidden': true }),
    h('span', null, item.name)))));
}

export function EditableTableRenderer({ block, ctx }) {
  const h = React.createElement;
  const [rows, setRows] = ctx.useCardState('editable-table', block.rows.map((row) => ({ ...row })));
  const mode = block.mode || 'queue';
  const updateCell = (rowIdx, key, raw, kind) => {
    setRows((current) => current.map((row, idx) => (idx === rowIdx
      ? { ...row, [key]: kind === 'number' ? (raw === '' ? 0 : Number(raw)) : raw }
      : row)));
  };
  const totals = Object.fromEntries(block.columns.filter((c) => c.kind === 'number').map((c) => [
    c.key,
    rows.reduce((sum, row) => sum + (Number.isFinite(Number(row[c.key])) ? Number(row[c.key]) : 0), 0),
  ]));
  const submit = () => {
    const lines = rows.map((row) => block.columns.map((c) => `${c.title}=${row[c.key] ?? ''}`).join(', '));
    const prefix = block.submitPrompt ? `${ctx.interpolate(block.submitPrompt)}\n` : '更新后的表格数据：\n';
    ctx.runAction(`${prefix}${lines.join('\n')}`, mode, { label: '可编辑表格' });
  };
  return h('div', { className: 'dsh-genui-editable-table' },
    h('div', { className: 'dsh-genui-table-wrap' },
      h('table', { className: 'dsh-genui-table' },
        h('thead', null, h('tr', null, block.columns.map((col) => h('th', { key: col.key, scope: 'col' }, col.title)))),
        h('tbody', null, rows.map((row, rowIdx) => h('tr', { key: rowIdx }, block.columns.map((col) => h('td', { key: col.key },
          h('input', {
            type: col.kind === 'number' ? 'number' : 'text',
            className: 'dsh-genui-cell-input',
            value: row[col.key] ?? '',
            onChange: (event) => updateCell(rowIdx, col.key, event.target.value, col.kind),
          })))))),
        Object.keys(totals).length
          ? h('tfoot', null, h('tr', null, block.columns.map((col, idx) => h('td', { key: col.key, className: 'dsh-genui-numeric' },
            Object.hasOwn(totals, col.key) ? h('strong', null, String(Number(totals[col.key].toPrecision(10)))) : (idx === 0 ? '合计' : '')))))
          : null)),
    block.submitPrompt || block.mode
      ? h('button', { type: 'button', className: 'dsh-genui-inline-chip is-primary', disabled: ctx.disabled && mode !== 'queue', onClick: submit }, mode === 'queue' ? '加入待发送回复' : '提交表格修改')
      : null);
}

export function ButtonRenderer({ block, ctx }) {
  const h = React.createElement;
  const mode = block.mode || 'draft';
  return h('button', {
    type: 'button',
    className: `dsh-genui-button dsh-genui-tone-${block.tone || 'neutral'}`,
    disabled: ctx.disabled && mode !== 'queue',
    title: block.hint || undefined,
    onClick: () => ctx.runAction(ctx.interpolate(block.prompt), mode, { label: ctx.interpolate(block.label) }),
  },
  h('span', null, ctx.interpolate(block.label)),
  block.hint ? h('span', { className: 'dsh-genui-button-hint' }, ctx.interpolate(block.hint)) : null);
}

export function FollowUpsRenderer({ block, ctx }) {
  const h = React.createElement;
  const mode = block.mode || 'draft';
  return h('div', { className: 'dsh-genui-followups', role: 'group', 'aria-label': '推荐下一步' },
    block.items.map((item, idx) => {
      const label = typeof item === 'string' ? item : item.label;
      const prompt = typeof item === 'string' ? item : item.prompt;
      return h('button', {
        key: idx,
        type: 'button',
        className: 'dsh-genui-followup-chip',
        disabled: ctx.disabled && mode !== 'queue',
        onClick: () => ctx.runAction(ctx.interpolate(prompt), mode, { label: ctx.interpolate(label) }),
      }, `↳ ${ctx.interpolate(label)}`);
    }));
}

export function OtherRenderer({ block, ctx }) {
  const h = React.createElement;
  return h(OtherInlineBox, {
    label: block.label || '其他补充',
    placeholder: block.placeholder || '输入未列出的要求或选项…',
    mode: block.mode || 'queue',
    promptPrefix: block.promptPrefix || '',
    ctx,
  });
}
