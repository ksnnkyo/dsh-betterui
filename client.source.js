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

function readCardState(key, initial) {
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

function writeCardState(key, value, sessionPrefix) {
  cardStateStore.delete(key);
  cardStateStore.set(key, value);
  pruneCardStates(sessionPrefix);
  notifyCardState(key);
}

function clearCardSession(sessionId) {
  const prefix = `${encodeURIComponent(String(sessionId))}::`;
  for (const key of [...cardStateStore.keys()]) if (key.startsWith(prefix)) cardStateStore.delete(key);
  for (const key of [...cardStateListeners.keys()]) if (key.startsWith(prefix)) cardStateListeners.delete(key);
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

function WarningsPanel({ warnings }) {
  const h = React.createElement;
  if (!warnings?.length) return null;
  return h('details', { className: 'dsh-genui-warnings' },
    h('summary', null, `${warnings.length} 条提示`),
    h('ul', null, warnings.map((warning, index) => h('li', { key: index }, h('code', null, warning.path), ' ', warning.message))));
}

function ErrorPanel({ errors, code, title = '卡片未能渲染' }) {
  const h = React.createElement;
  const [copied, setCopied] = React.useState(false);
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

function CardView({ card, warnings, props, titleOverride }) {
  const h = React.createElement;
  const useInput = props.useInput || emptyUseInput;
  const inputState = useInput((state) => state);
  const phase = inputState?.phase || 'plain';
  const [feedback, setFeedback] = React.useState('');
  const disabled = phase !== 'plain' || typeof props.inputActions?.insertText !== 'function';
  const disabledReason = phase !== 'plain'
    ? '输入框正在提交，请稍后重试'
    : typeof props.inputActions?.insertText !== 'function' ? '当前宿主未提供输入框操作' : '';
  const runAction = (text, mode) => {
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
  const stateKey = cardStateKey(props, card);
  const ctx = {
    sessionId: props.sessionId,
    stateKey,
    disabled,
    disabledReason,
    runAction,
  };
  return h('article', { className: 'dsh-genui-card', 'data-card-id': card.id || undefined },
    card.title || titleOverride || card.subtitle ? h('header', { className: 'dsh-genui-header' },
      card.title || titleOverride ? h('h3', { className: 'dsh-genui-title' }, card.title || titleOverride) : null,
      card.subtitle ? h('div', { className: 'dsh-genui-subtitle' }, card.subtitle) : null) : null,
    h(WarningsPanel, { warnings }),
    h('div', { className: 'dsh-genui-blocks' }, card.blocks.map((block, index) => {
      const Renderer = blockRenderers[block.type];
      const blockCtx = {
        ...ctx,
        useCardState: (name, initial) => useCardState(`${block.type}:${index}:${name}`, initial, stateKey),
      };
      return Renderer ? h(Renderer, { key: index, block, ctx: blockCtx }) : null;
    })),
    card.caption ? h('div', { className: 'dsh-genui-caption' }, card.caption) : null,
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
  const parsed = React.useMemo(() => props.streaming ? null : DSL.parseCard(code), [code, props.streaming]);
  const validation = React.useMemo(() => parsed?.ok ? DSL.validateCard(parsed.card, config) : null, [parsed, config]);
  let content;
  if (props.streaming) {
    const result = DSL.parseCardStream(code, parser.current.state, config);
    parser.current.state = result.state;
    if (result.card) {
      const streamValidation = DSL.validateCard(result.card, config);
      content = h(GuiErrorBoundary, { code, resetKey: `${identity}:stream` }, h(CardView, { card: result.card, warnings: streamValidation.warnings, props, titleOverride: props.titleOverride }));
    } else {
      content = h(CardSkeleton, { title: result.title });
    }
  } else if (!parsed.ok) {
    content = h(ErrorPanel, { errors: parsed.errors, code });
  } else {
    content = validation.ok
      ? h(GuiErrorBoundary, { code, resetKey: `${identity}:final` }, h(CardView, { card: parsed.card, warnings: validation.warnings, props, titleOverride: props.titleOverride }))
      : h(ErrorPanel, { errors: validation.errors, code });
  }
  return h('div', { className: 'dsh-genui-toolview' }, content);
}

export function RenderUiRow(props) {
  const h = React.createElement;
  const block = props.block || {};
  const phase = props.phase || 'preparing';
  if (phase !== 'result') return h('div', { className: 'dsh-genui-toolrow', role: 'status' }, h('span', null, phase === 'start' ? '正在生成卡片…' : '正在准备卡片…'));
  const card = block.args?.value?.('card');
  const summary = block.args?.text?.('summary') || '';
  const result = block.meta;
  const code = JSON.stringify(card ?? {}, null, 2);
  if (props.block?.isError || result?.ok !== true) {
    const errors = result?.errors || [{ path: '$', message: '工具返回了错误。' }];
    return h(GuiErrorBoundary, { code },
      h('section', { className: 'dsh-genui-toolrow dsh-genui-toolrow-error', role: 'alert' },
        h('strong', null, '卡片被拒绝'),
        errors.map((error, index) => h('span', { key: index }, h('code', null, error.path), ' ', error.message))));
  }
  const validation = DSL.validateCard(card, props.config || runtimeConfig);
  if (!validation.ok) {
    return h(GuiErrorBoundary, { code }, h(ErrorPanel, { errors: validation.errors, code, title: '卡片结果未通过校验' }));
  }
  const displayCard = summary
    ? { ...card, title: card.title || summary, subtitle: card.subtitle || (card.title ? summary : '') }
    : card;
  return h(GuiErrorBoundary, { code, resetKey: props.callId },
    h(GuiCard, { ...props, card: displayCard, code: JSON.stringify(displayCard), streaming: false }));
}

function composerIsEmpty(state) {
  return !state?.draft?.trim() && !(state?.attachmentIds?.length);
}

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById('dsh-genui-gallery-styles')) return;
  const style = document.createElement('style');
  style.id = 'dsh-genui-gallery-styles';
  style.setAttribute('data-dsh-genui-gallery', '');
  style.textContent = GENUI_STYLES;
  document.head.appendChild(style);
}

export const ClientPlugin = {
  inject: ['slots'],
  apply(ctx) {
    ensureStyles();
    const disposers = [];
    disposers.push(ctx.slots.inject('conversation.chat.markdown.fence', () => ctx.slots.register({
      name: 'GenUI Gallery',
      id: 'genui-gallery/card',
      key: 'gui',
      order: 0,
      inject: (sessionId) => ({ sessionId }),
    }, (props) => React.createElement(GuiCard, { ...props, config: runtimeConfig }))));
    disposers.push(ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
      name: 'GenUI Gallery',
      id: 'genui-gallery/render-ui',
      key: 'render_ui',
      order: 0,
      inject: (sessionId) => ({ sessionId }),
    }, (props) => React.createElement(RenderUiRow, { ...props, config: runtimeConfig }))));
    if (typeof ctx.on === 'function') disposers.push(ctx.on('session/disposed', ({ session }) => clearCardSession(session.id)));
    return () => disposers.forEach((dispose) => dispose?.());
  },
};
