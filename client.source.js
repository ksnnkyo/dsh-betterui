const runtimeConfig = globalThis.__DSH_GENUI_GALLERY_CONFIG__ || {};
const GENUI_STYLES = '';
const cardStateStore = new Map();
const cardStateListeners = new Map();
const MAX_CARD_STATES = 1000;
const MAX_SESSION_CARD_STATES = 100;

function notifyCardState(key) {
  const listeners = cardStateListeners.get(key);
  if (listeners) listeners.forEach((listener) => listener());
}

export function readCardState(key, initial) {
  if (!key || !cardStateStore.has(key)) return initial;
  return cardStateStore.get(key);
}

function pruneCardStates(sessionPrefix) {
  while (cardStateStore.size > MAX_CARD_STATES) {
    const oldest = cardStateStore.keys().next().value;
    cardStateStore.delete(oldest);
  }
  let count = 0;
  for (const key of cardStateStore.keys()) if (key.startsWith(sessionPrefix)) count += 1;
  while (count > MAX_SESSION_CARD_STATES) {
    const oldest = [...cardStateStore.keys()].find((key) => key.startsWith(sessionPrefix));
    if (!oldest) break;
    cardStateStore.delete(oldest);
    count -= 1;
  }
}

export function writeCardState(key, value, sessionPrefix) {
  cardStateStore.delete(key);
  cardStateStore.set(key, value);
  pruneCardStates(sessionPrefix);
  notifyCardState(key);
}

export function clearCardSession(sessionId) {
  const prefix = `${encodeURIComponent(String(sessionId))}::`;
  for (const key of [...cardStateStore.keys()]) if (key.startsWith(prefix)) cardStateStore.delete(key);
  for (const key of [...cardStateListeners.keys()]) if (key.startsWith(prefix)) cardStateListeners.delete(key);
}

export function clearAllCardStates() {
  cardStateStore.clear();
  cardStateListeners.clear();
}

function cardStateKey(props, card) {
  const sessionId = String(props.sessionId || 'unknown-session');
  return card.id ? `${encodeURIComponent(sessionId)}::card:${card.id}` : null;
}

function useCardState(name, initial, stateKey) {
  const [fallback, setFallback] = React.useState(initial);
  const initialRef = React.useRef({ stateKey, value: initial });
  if (initialRef.current.stateKey !== stateKey) {
    initialRef.current = {
      stateKey,
      value: stateKey && initialRef.current.stateKey === null ? fallback : initial,
    };
  }
  const stableInitial = initialRef.current.value;
  const key = stateKey ? `${stateKey}::${name}` : null;
  const sessionPrefix = stateKey ? `${stateKey.split('::')[0]}::` : null;
  const subscribe = React.useCallback((listener) => {
    if (!key) return () => {};
    let listeners = cardStateListeners.get(key);
    if (!listeners) {
      listeners = new Set();
      cardStateListeners.set(key, listeners);
    }
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (!listeners.size) cardStateListeners.delete(key);
    };
  }, [key]);
  const getSnapshot = React.useCallback(() => key ? readCardState(key, stableInitial) : fallback, [key, stableInitial, fallback]);
  const stored = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const setStored = React.useCallback((update) => {
    if (!key) {
      setFallback(update);
      return;
    }
    const next = typeof update === 'function' ? update(readCardState(key, stableInitial)) : update;
    writeCardState(key, next, sessionPrefix);
  }, [key, stableInitial, sessionPrefix]);
  return key ? [stored, setStored] : [fallback, setFallback];
}

export function WarningsPanel({ warnings }) {
  const h = React.createElement;
  if (!warnings?.length) return null;
  return h('div', { className: 'dsh-genui-warnings', role: 'status', 'aria-live': 'polite' },
    h('details', null,
      h('summary', null, `${warnings.length} 条提示`),
      h('ul', null, warnings.map((warning, index) => h('li', { key: index }, h('code', null, warning.path), ' ', warning.message)))));
}

function ErrorPanel({ errors, code, title = '卡片未能渲染' }) {
  const h = React.createElement;
  const [copied, setCopied] = React.useState(false);
  React.useEffect?.(() => {
    setCopied(false);
  }, [code]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code || '');
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return h('section', { className: 'dsh-genui-error', role: 'alert' },
    h('div', { className: 'dsh-genui-error-title' }, h('span', { 'aria-hidden': true }, '!'), title),
    h('ul', { className: 'dsh-genui-error-list' }, (errors || []).slice(0, 12).map((error, index) => h('li', { key: index }, h('code', null, error.path || '$'), ' ', error.message || 'Unknown error'))),
    h('details', null, h('summary', null, '查看源码'), h('pre', null, code || ''), h('button', { type: 'button', className: 'dsh-genui-copy', onClick: copy }, copied ? '已复制' : '复制源码')),
    copied ? h('div', { className: 'dsh-genui-feedback', role: 'status' }, '源码已复制') : null);
}

class GuiErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidUpdate(previous) {
    if (this.state.error && previous.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    if (this.state.error) return React.createElement(ErrorPanel, {
      errors: [{ path: '$', message: this.state.error.message || 'Renderer failed.' }],
      code: this.props.code,
      title: '卡片组件发生错误',
    });
    return this.props.children;
  }
}

const emptyUseInput = (selector) => selector(null);

function computeCardVars(card, localVars) {
  const merged = { ...(card.state || {}), ...(localVars || {}) };
  if (card.computed && typeof card.computed === 'object' && typeof FORMULA !== 'undefined') {
    for (const [key, expr] of Object.entries(card.computed)) {
      if (typeof expr === 'string') {
        merged[key] = FORMULA.safeEvaluateFormula(expr, merged, '');
      }
    }
  }
  return merged;
}

function CardView({ card, warnings, props }) {
  const h = React.createElement;
  const useInput = props.useInput || emptyUseInput;
  const inputState = useInput((state) => state);
  const phase = inputState?.phase || 'plain';
  const [feedback, setFeedback] = React.useState('');
  const disabled = phase !== 'plain' || typeof props.inputActions?.insertText !== 'function';
  const disabledReason = phase !== 'plain'
    ? '输入框正在提交，请稍后重试'
    : typeof props.inputActions?.insertText !== 'function' ? '当前宿主未提供输入框操作' : '';
  const stateKey = cardStateKey(props, card);
  const [localVars, setLocalVars] = useCardState('__vars__', card.state || {}, stateKey);
  const cardVars = computeCardVars(card, localVars);
  const setCardVar = (key, value) => {
    setLocalVars((current) => ({ ...(current || {}), [key]: value }));
  };
  const evalExpr = (expr) => (typeof FORMULA !== 'undefined' ? FORMULA.safeEvaluateFormula(expr, cardVars, '') : '');
  const interpolate = (text) => (typeof FORMULA !== 'undefined' ? FORMULA.interpolateTemplate(text, cardVars) : String(text ?? ''));
  const runAction = (text, mode, meta = {}) => {
    if (mode === 'queue' && typeof enqueueReply === 'function') {
      enqueueReply(props.sessionId, {
        kind: meta.kind || 'choice',
        label: meta.label || '',
        source: card.id || card.title || 'card',
        text,
      });
      setFeedback('已加入待发送回复队列');
      return;
    }
    if (disabled) return;
    const actions = props.inputActions;
    const canSend = mode === 'send' && composerIsEmpty(inputState);
    const span = actions.captureInsertion?.();
    const inserted = actions.insertText(text, span);
    if (inserted === false) {
      setFeedback('输入框正在提交，请稍后重试');
      return;
    }
    if (canSend) actions.submit();
    else if (mode === 'send') setFeedback('已有未发送内容，已改为回填草稿');
    else setFeedback('已回填到输入框');
  };
  const baseCtx = {
    sessionId: props.sessionId,
    stateKey,
    disabled,
    disabledReason,
    runAction,
    cardVars,
    setCardVar,
    evalExpr,
    interpolate,
  };
  const renderBlocks = (blocks, scopePrefix = 'root', depth = 1) => {
    if (depth > (DSL.MAX_NESTING_DEPTH || 6)) {
      return [h('div', { key: `${scopePrefix}-depth`, className: 'dsh-genui-disabled-reason' }, '组件嵌套超过最大深度限制（6 层）')];
    }
    return (blocks || []).map((block, index) => {
      const Renderer = blockRenderers[block.type];
      if (!Renderer) return null;
      const scope = `${scopePrefix}:${block.type}:${index}`;
      const blockCtx = {
        ...baseCtx,
        useCardState: (name, initial) => useCardState(`${scope}:${name}`, initial, stateKey),
        renderBlocks: (nested, childScope = 'child') => renderBlocks(nested, `${scope}:${childScope}`, depth + 1),
      };
      const node = h(Renderer, { key: `${scope}`, block, ctx: blockCtx });
      if (block.type === 'mermaid' || (block.type === 'diagram' && block.mermaid)) {
        const diagramCode = block.type === 'mermaid' ? block.code : block.mermaid;
        return h(GuiErrorBoundary, {
          key: `${scope}`,
          code: diagramCode,
          resetKey: `${stateKey || 'card'}:${scope}:${diagramCode}`,
        }, node);
      }
      return node;
    });
  };
  return h('article', { className: 'dsh-genui-card', 'data-card-id': card.id || undefined },
    card.title || card.subtitle ? h('header', { className: 'dsh-genui-header' },
      card.title ? h('h3', { className: 'dsh-genui-title' }, interpolate(card.title)) : null,
      card.subtitle ? h('div', { className: 'dsh-genui-subtitle' }, interpolate(card.subtitle)) : null) : null,
    h(WarningsPanel, { warnings }),
    h('div', { className: 'dsh-genui-blocks' }, renderBlocks(card.blocks, 'root', 1)),
    card.caption ? h('div', { className: 'dsh-genui-caption' }, interpolate(card.caption)) : null,
    feedback ? h('div', { className: 'dsh-genui-feedback', role: 'status' }, feedback) : null);
}

function CardSkeleton({ title }) {
  const h = React.createElement;
  return h('div', { className: 'dsh-genui-skeleton', role: 'status', 'aria-live': 'polite' },
    title ? h('div', { className: 'dsh-genui-skeleton-title' }, title) : null,
    h('div', { className: 'dsh-genui-skeleton-line' }),
    h('div', { className: 'dsh-genui-skeleton-line' }),
    h('span', { className: 'dsh-genui-sr-only' }, '正在生成卡片…'));
}

export function GuiCard(props) {
  const h = React.createElement;
  const reactId = React.useId();
  const identity = `${props.sessionId || 'unknown-session'}:${reactId}`;
  const parser = React.useRef({ identity, state: null });
  if (parser.current.identity !== identity) parser.current = { identity, state: null };
  const code = typeof props.code === 'string' ? props.code : '';
  const config = props.config || runtimeConfig;
  const hasPrevalidated = !props.streaming && Boolean(props.validatedCard);
  const parsed = React.useMemo(
    () => (props.streaming || hasPrevalidated ? null : DSL.parseCard(code)),
    [code, props.streaming, hasPrevalidated],
  );
  const validation = React.useMemo(
    () => (hasPrevalidated ? null : (parsed?.ok ? DSL.validateCard(parsed.card, config) : null)),
    [parsed, config, hasPrevalidated],
  );
  let content;
  if (hasPrevalidated) {
    content = h(GuiErrorBoundary, { code, resetKey: `${identity}:prevalidated` },
      h(CardView, { card: props.validatedCard, warnings: props.validatedWarnings || [], props }));
  } else if (props.streaming) {
    const result = DSL.parseCardStream(code, parser.current.state, config);
    parser.current.state = result.state;
    if (result.card) {
      const streamValidation = DSL.validateCard(result.card, config);
      content = h(GuiErrorBoundary, { code, resetKey: `${identity}:stream` }, h(CardView, { card: result.card, warnings: streamValidation.warnings, props }));
    } else {
      content = h(CardSkeleton, { title: result.title });
    }
  } else if (!parsed.ok) {
    content = h(ErrorPanel, { errors: parsed.errors, code });
  } else {
    content = validation.ok
      ? h(GuiErrorBoundary, { code, resetKey: `${identity}:final` }, h(CardView, { card: parsed.card, warnings: validation.warnings, props }))
      : h(ErrorPanel, { errors: validation.errors, code });
  }
  return h('div', { className: 'dsh-genui-toolview' }, content);
}

const STANDALONE_MERMAID_MAX_CHARS = 20000;

function evaluateJsonFallbackCard(lang, code, streaming, config) {
  if (streaming || typeof code !== 'string' || (lang !== 'json' && lang !== '')) return null;
  const maxBytes = config?.maxCardBytes ?? DSL.DEFAULT_MAX_CARD_BYTES;
  if (code.length > maxBytes) return null;
  let card;
  try {
    const value = JSON.parse(code);
    if (value?.version === 1 && Array.isArray(value.blocks)) card = DSL.normalizeCard(value);
  } catch {
    return null;
  }
  if (!card) return null;
  const validation = DSL.validateCard(card, config);
  return validation.ok ? { card, warnings: validation.warnings } : null;
}

function FenceLayer(props) {
  const h = React.createElement;
  const config = props.config || runtimeConfig;
  const lang = String(props.lang || '').trim().toLowerCase();
  const fallback = typeof React.useMemo === 'function'
    ? React.useMemo(() => evaluateJsonFallbackCard(lang, props.code, props.streaming, config), [lang, props.code, props.streaming, config])
    : evaluateJsonFallbackCard(lang, props.code, props.streaming, config);
  if (lang === 'gui') return h(GuiCard, { ...props, config });
  if (lang === 'mermaid') {
    if (props.streaming || typeof props.code !== 'string' || !props.code.trim()) return props.children;
    if (Array.from(props.code).length > STANDALONE_MERMAID_MAX_CHARS) {
      return h('div', { className: 'dsh-genui-toolview' },
        h(ErrorPanel, {
          errors: [{ path: 'mermaid', message: `Mermaid diagram exceeds the ${STANDALONE_MERMAID_MAX_CHARS}-character limit.` }],
          code: props.code,
          title: '图示未能渲染',
        }));
    }
    return h('div', { className: 'dsh-genui-toolview' },
      h(GuiErrorBoundary, { code: props.code, resetKey: `mermaid:${props.code}` },
        h('article', { className: 'dsh-genui-card dsh-genui-mermaid-card' },
          h(MermaidDiagram, { code: props.code }))));
  }
  if (!fallback) return props.children;
  return h(GuiCard, {
    ...props,
    validatedCard: fallback.card,
    validatedWarnings: fallback.warnings,
    streaming: false,
    config,
  });
}

function safeToolCardCode(block) {
  try {
    const card = block?.args?.value?.('card');
    return card === undefined ? '' : JSON.stringify(card, null, 2);
  } catch {
    return '';
  }
}

export function RenderUiRow(props) {
  const h = React.createElement;
  const fallbackCode = safeToolCardCode(props.block);
  return h(GuiErrorBoundary, { resetKey: props.callId, code: fallbackCode }, h(RenderUiRowContent, props));
}

function RenderUiRowContent(props) {
  const h = React.createElement;
  const block = props.block || {};
  const phase = props.phase || 'preparing';
  if (phase !== 'result') return h('div', { className: 'dsh-genui-toolrow', role: 'status' }, h('span', null, phase === 'start' ? '正在生成卡片…' : '正在准备卡片…'));
  const card = block.args?.value?.('card');
  const summary = block.args?.text?.('summary') || '';
  const result = block.meta;
  const code = JSON.stringify(card ?? {}, null, 2);
  if (block.isError || result?.ok !== true) {
    const errors = result?.errors || [{ path: '$', message: '工具返回了错误。' }];
    return h('section', { className: 'dsh-genui-toolrow dsh-genui-toolrow-error', role: 'alert' },
      h('strong', null, '卡片被拒绝'),
      errors.map((error, index) => h('span', { key: index }, h('code', null, error.path), ' ', error.message)));
  }
  const normalizedCard = DSL.normalizeCard(card);
  const validation = DSL.validateCard(normalizedCard, props.config || runtimeConfig);
  if (!validation.ok) return h(ErrorPanel, { errors: validation.errors, code, title: '卡片结果未通过校验' });
  const displayCard = summary
    ? { ...normalizedCard, title: normalizedCard.title || summary, subtitle: normalizedCard.subtitle || (normalizedCard.title ? summary : '') }
    : normalizedCard;
  return h(GuiCard, {
    ...props,
    validatedCard: displayCard,
    validatedWarnings: validation.warnings,
    code,
    streaming: false,
  });
}

function composerIsEmpty(state) {
  return !state?.draft?.trim() && !(state?.attachmentIds?.length);
}

function ensureStyles() {
  if (typeof document === 'undefined') return () => {};
  const existing = document.getElementById('dsh-genui-gallery-styles');
  if (existing) {
    existing.textContent = GENUI_STYLES;
    return () => {
      if (existing.parentNode) existing.remove();
    };
  }
  const style = document.createElement('style');
  style.id = 'dsh-genui-gallery-styles';
  style.setAttribute('data-dsh-genui-gallery', '');
  style.textContent = GENUI_STYLES;
  document.head.appendChild(style);
  return () => {
    if (style.parentNode) style.remove();
  };
}

export const ClientPlugin = {
  inject: ['slots'],
  apply(ctx) {
    ctx.effect(() => ensureStyles());
    ctx.effect(() => () => {
      clearAllCardStates();
      if (typeof clearAllSessionQueues === 'function') clearAllSessionQueues();
      if (typeof closeGenuiGallery === 'function') closeGenuiGallery();
    });
    ctx.effect(() => ctx.slots.inject('conversation.chat.markdown.fence', () => ctx.slots.register({
      name: 'conversation.chat.markdown.fence',
      id: 'genui-gallery/card',
      order: 0,
      inject: (sessionId) => ({ sessionId }),
    }, (props) => React.createElement(FenceLayer, { ...props, config: runtimeConfig }))));
    ctx.effect(() => ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
      name: 'tool.call.toolview',
      id: 'genui-gallery/render-ui',
      key: 'render_ui',
      order: 0,
      inject: (sessionId) => ({ sessionId }),
    }, (props) => React.createElement(RenderUiRow, { ...props, config: runtimeConfig }))));
    if (typeof PluginConfigPage === 'function') {
      ctx.effect(() => ctx.slots.inject('plugins.row.config', () => ctx.slots.register({
        name: 'plugins.row.config',
        key: '@local/dsh-genui-gallery#genui-gallery',
      }, (props) => React.createElement(PluginConfigPage, props))));
    }
    if (typeof ReplyQueueDock === 'function') {
      ctx.effect(() => ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
        name: 'conversation.input.dock',
        id: 'genui-gallery/reply-queue',
        order: 0,
        inject: (sessionId) => ({ sessionId }),
      }, (props) => React.createElement(ReplyQueueDock, { ...props, config: runtimeConfig }))));
    }
    if (typeof ComposerGenuiControls === 'function') {
      ctx.effect(() => ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
        name: 'conversation.input.left',
        id: 'genui-gallery/composer-tools',
        order: 20,
        inject: (sessionId) => ({ sessionId }),
      }, (props) => React.createElement(ComposerGenuiControls, { ...props, config: runtimeConfig }))));
    }
    const initialScheme = ctx.get?.('theme')?.getTheme?.()?.active?.colorScheme ?? ctx.theme?.getTheme?.()?.active?.colorScheme;
    if ((initialScheme === 'dark' || initialScheme === 'light') && typeof setMermaidThemeHint === 'function') {
      setMermaidThemeHint(initialScheme);
    }
    ctx.effect(() => () => {
      if (typeof setMermaidThemeHint === 'function') setMermaidThemeHint(null);
    });
    if (typeof ctx.on === 'function') {
      ctx.effect(() => ctx.on('connection/reset', () => {
        clearAllCardStates();
        if (typeof clearAllSessionQueues === 'function') clearAllSessionQueues();
      }));
      ctx.effect(() => ctx.on('theme/change', (snapshot) => {
        const scheme = snapshot?.active?.colorScheme;
        if ((scheme === 'dark' || scheme === 'light') && typeof setMermaidThemeHint === 'function') {
          setMermaidThemeHint(scheme);
        }
      }));
    }
  },
};
