const PLUGIN_CONFIG_DEFAULTS = {
  promptMode: 'standard',
  visualBias: 'balanced',
  repair: 'once',
  galleryRoute: true,
  maxBlocks: 24,
  maxCardBytes: 262144,
  sectionOrder: 82,
  sectionName: 'genui:gallery',
};

const PLUGIN_CONFIG_FIELDS = [
  {
    key: 'promptMode',
    label: '提示词模式',
    description: '控制注入给模型的 DSL 指导深度；off 会同时停用 render_ui 工具，仅保留围栏渲染。',
    kind: 'select',
    options: [
      { value: 'off', label: 'off（仅渲染，不注入提示词）' },
      { value: 'mini', label: 'mini（触发规则 + 示例，适合长上下文）' },
      { value: 'standard', label: 'standard（去重 91 块紧凑目录，推荐）' },
      { value: 'plus', label: 'plus（91 块完整类型表 + 8 张示例卡）' },
    ],
  },
  {
    key: 'visualBias',
    label: '可视化主动程度',
    description: '控制日常代码/文档工作中未显式要求图表时，模型主动生成 Mermaid 图示与交互卡片的积极度。',
    kind: 'select',
    options: [
      { value: 'conservative', label: 'conservative（保守：仅明确要求或纯文本无法表达时）' },
      { value: 'balanced', label: 'balanced（平衡：命中架构/评审/选型/估算等场景自动画，推荐）' },
      { value: 'proactive', label: 'proactive（积极：有结构/步骤/对比/指标时优先视觉表达）' },
    ],
  },
  {
    key: 'repair',
    label: '回合末自动修复',
    description: '当模型直接输出的 ```gui 围栏校验失败时，是否自动发起一次修复追问。',
    kind: 'select',
    options: [
      { value: 'once', label: 'once（每条消息最多自动修复一次）' },
      { value: 'off', label: 'off（关闭自动修复）' },
    ],
  },
  {
    key: 'galleryRoute',
    label: 'HTTP 诊断与样例路由',
    description: '启用只读路由 /dsh-genui-gallery/{gallery.json, spec.json, health}。',
    kind: 'boolean',
  },
  {
    key: 'maxBlocks',
    label: '单卡最大块数',
    description: '限制每张卡片最多包含的块数量（范围 1–24）。',
    kind: 'integer',
    min: 1,
    max: 24,
  },
  {
    key: 'maxCardBytes',
    label: '单卡最大字节数（UTF-8）',
    description: '规范化卡片 JSON 的体积上限（范围 1024–1048576，默认 262144 即 256 KiB）。',
    kind: 'integer',
    min: 1024,
    max: 1048576,
  },
  {
    key: 'sectionOrder',
    label: '系统提示词排序权重',
    description: '决定 genui 提示词 section 在系统提示词中的位置（默认 82）。',
    kind: 'integer',
    min: 0,
    max: 10000,
  },
  {
    key: 'sectionName',
    label: '系统提示词 Section 名称',
    description: '在系统提示词中注册的唯一名称（非空字符串）。',
    kind: 'text',
  },
];

export function validatePluginConfigDraft(draft) {
  const errors = {};
  if (!['off', 'mini', 'standard', 'plus'].includes(draft.promptMode)) {
    errors.promptMode = '请选择合法的提示词模式。';
  }
  if (!['conservative', 'balanced', 'proactive'].includes(draft.visualBias)) {
    errors.visualBias = '请选择合法的可视化主动程度。';
  }
  if (!['off', 'once'].includes(draft.repair)) {
    errors.repair = '请选择合法的修复策略。';
  }
  if (typeof draft.galleryRoute !== 'boolean') {
    errors.galleryRoute = '必须是布尔开关值。';
  }
  const maxBlocks = Number(draft.maxBlocks);
  if (!Number.isInteger(maxBlocks) || maxBlocks < 1 || maxBlocks > 24) {
    errors.maxBlocks = '请输入 1 到 24 之间的整数。';
  }
  const maxCardBytes = Number(draft.maxCardBytes);
  if (!Number.isInteger(maxCardBytes) || maxCardBytes < 1024 || maxCardBytes > 1048576) {
    errors.maxCardBytes = '请输入 1024 到 1048576 之间的整数。';
  }
  const sectionOrder = Number(draft.sectionOrder);
  if (!Number.isInteger(sectionOrder) || sectionOrder < 0) {
    errors.sectionOrder = '请输入大于或等于 0 的整数。';
  }
  if (typeof draft.sectionName !== 'string' || !draft.sectionName.trim()) {
    errors.sectionName = 'Section 名称不能为空。';
  }
  return errors;
}

export function buildPluginConfigOps(effective, draft, unsetKeys = new Set()) {
  const ops = [];
  for (const field of PLUGIN_CONFIG_FIELDS) {
    const key = field.key;
    if (unsetKeys.has(key)) {
      ops.push({ op: 'unset', path: [key] });
      continue;
    }
    const rawNext = draft[key];
    const nextValue = field.kind === 'integer'
      ? Number(rawNext)
      : field.kind === 'text'
        ? String(rawNext).trim()
        : rawNext;
    if (nextValue !== effective[key]) {
      ops.push({ op: 'set', path: [key], value: nextValue });
    }
  }
  return ops;
}

function resolveEffectiveValues(state) {
  const value = state?.value && typeof state.value === 'object' ? state.value : {};
  const result = {};
  for (const field of PLUGIN_CONFIG_FIELDS) {
    result[field.key] = value[field.key] !== undefined ? value[field.key] : PLUGIN_CONFIG_DEFAULTS[field.key];
  }
  return result;
}

function resolveBaseValue(state, key) {
  const base = state?.base && typeof state.base === 'object' ? state.base : {};
  return base[key] !== undefined ? base[key] : PLUGIN_CONFIG_DEFAULTS[key];
}

export function PluginConfigPage({ view, form }) {
  const h = React.createElement;
  if (view === 'summary') {
    return '配置提示词档位、可视化主动程度、自动修复、HTTP 路由与卡片体积上限';
  }
  const state = form?.state;
  const revision = state?.revision;
  const effective = resolveEffectiveValues(state);
  const userOverrides = state?.user && typeof state.user === 'object' ? state.user : {};
  const [draft, setDraft] = React.useState(effective);
  const [unsetKeys, setUnsetKeys] = React.useState(() => new Set());
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState(null);
  const lastSyncRef = React.useRef({ revision, snapshot: JSON.stringify(effective) });

  React.useEffect?.(() => {
    const snapshot = JSON.stringify(effective);
    if (lastSyncRef.current.revision !== revision || lastSyncRef.current.snapshot !== snapshot) {
      lastSyncRef.current = { revision, snapshot };
      setDraft(effective);
      setUnsetKeys(new Set());
    }
  }, [revision, effective.promptMode, effective.visualBias, effective.repair, effective.galleryRoute, effective.maxBlocks, effective.maxCardBytes, effective.sectionOrder, effective.sectionName]);

  if (!form || !state || state.status === 'unavailable') {
    return h('div', { className: 'dsh-genui-settings-notice', role: 'status' },
      '当前环境未提供可编辑的插件配置通道（可在当前 profile 的 cordis.patch.yml 中修改配置）。');
  }
  if (state.status === 'loading') {
    return h('div', { className: 'dsh-genui-settings-notice', role: 'status' }, '正在读取插件配置…');
  }

  const writable = Boolean(state.writable);
  const disabled = !writable || saving;
  const errors = validatePluginConfigDraft(draft);
  const hasErrors = Object.keys(errors).length > 0;
  const ops = buildPluginConfigOps(effective, draft, unsetKeys);
  const isDirty = ops.length > 0;

  const updateField = (key, value) => {
    setNotice(null);
    setUnsetKeys((previous) => {
      if (!previous.has(key)) return previous;
      const next = new Set(previous);
      next.delete(key);
      return next;
    });
    setDraft((previous) => ({ ...previous, [key]: value }));
  };

  const resetField = (key) => {
    setNotice(null);
    const baseValue = resolveBaseValue(state, key);
    setDraft((previous) => ({ ...previous, [key]: baseValue }));
    setUnsetKeys((previous) => {
      const next = new Set(previous);
      next.add(key);
      return next;
    });
  };

  const discard = () => {
    setDraft(effective);
    setUnsetKeys(new Set());
    setNotice(null);
  };

  const save = async (event) => {
    event.preventDefault();
    if (disabled || !isDirty || hasErrors) return;
    setSaving(true);
    setNotice(null);
    try {
      const accepted = await form.mutate(ops, state.revision);
      if (accepted) {
        if (typeof runtimeConfig === 'object' && runtimeConfig) {
          const nextMaxBlocks = Number(draft.maxBlocks);
          const nextMaxCardBytes = Number(draft.maxCardBytes);
          if (Number.isInteger(nextMaxBlocks)) runtimeConfig.maxBlocks = nextMaxBlocks;
          if (Number.isInteger(nextMaxCardBytes)) runtimeConfig.maxCardBytes = nextMaxCardBytes;
        }
        setUnsetKeys(new Set());
        setNotice({ tone: 'success', text: '配置已保存并即时生效。' });
      } else {
        setNotice({ tone: 'error', text: '保存未生效：字段可能被更高配置层覆盖或存在并发修改，请检查后重试。' });
      }
    } catch (error) {
      setNotice({ tone: 'error', text: error?.message || '保存配置时发生错误。' });
    } finally {
      setSaving(false);
    }
  };

  return h('form', { className: 'dsh-genui-settings', onSubmit: save, noValidate: true },
    !writable
      ? h('div', { className: 'dsh-genui-settings-notice', role: 'status' }, '当前配置为只读状态，仅支持查看生效值。')
      : null,
    h('div', { className: 'dsh-genui-settings-list' }, PLUGIN_CONFIG_FIELDS.map((field) => {
      const inputId = `dsh-genui-cfg-${field.key}`;
      const overridden = Object.hasOwn(userOverrides, field.key) && !unsetKeys.has(field.key);
      const fieldError = errors[field.key];
      let control;
      if (field.kind === 'select') {
        control = h('select', {
          id: inputId,
          value: String(draft[field.key] ?? ''),
          disabled,
          onChange: (event) => updateField(field.key, event.target.value),
        }, field.options.map((option) => h('option', { key: option.value, value: option.value }, option.label)));
      } else if (field.kind === 'boolean') {
        control = h('label', { className: 'dsh-genui-settings-toggle', htmlFor: inputId },
          h('input', {
            id: inputId,
            type: 'checkbox',
            checked: Boolean(draft[field.key]),
            disabled,
            onChange: (event) => updateField(field.key, event.target.checked),
          }),
          h('span', null, draft[field.key] ? '已启用' : '已关闭'));
      } else if (field.kind === 'integer') {
        control = h('input', {
          id: inputId,
          type: 'number',
          step: 1,
          min: field.min,
          max: field.max,
          value: String(draft[field.key] ?? ''),
          disabled,
          onChange: (event) => updateField(field.key, event.target.value === '' ? '' : Number(event.target.value)),
        });
      } else {
        control = h('input', {
          id: inputId,
          type: 'text',
          value: String(draft[field.key] ?? ''),
          disabled,
          onChange: (event) => updateField(field.key, event.target.value),
        });
      }
      return h('div', { key: field.key, className: 'dsh-genui-settings-row' },
        h('div', { className: 'dsh-genui-settings-meta' },
          h('div', { className: 'dsh-genui-settings-label-row' },
            h('label', { htmlFor: inputId, className: 'dsh-genui-settings-label' }, field.label),
            overridden ? h('span', { className: 'dsh-genui-settings-badge' }, '已覆盖') : null,
            overridden && writable
              ? h('button', {
                type: 'button',
                className: 'dsh-genui-settings-reset',
                disabled,
                onClick: () => resetField(field.key),
              }, '恢复默认')
              : null),
          h('p', { className: 'dsh-genui-settings-desc' }, field.description),
          fieldError ? h('p', { className: 'dsh-genui-settings-error', role: 'alert' }, fieldError) : null),
        h('div', { className: 'dsh-genui-settings-control' }, control));
    })),
    h('div', { className: 'dsh-genui-settings-actions' },
      h('button', {
        type: 'submit',
        className: 'dsh-genui-button dsh-genui-button-primary',
        disabled: disabled || !isDirty || hasErrors,
      }, saving ? '正在保存…' : '保存配置'),
      h('button', {
        type: 'button',
        className: 'dsh-genui-button',
        disabled: disabled || !isDirty,
        onClick: discard,
      }, '放弃修改')),
    notice
      ? h('div', {
        className: `dsh-genui-settings-feedback dsh-genui-tone-${notice.tone}`,
        role: notice.tone === 'error' ? 'alert' : 'status',
      }, notice.text)
      : null);
}
