const replyQueueStore = new Map();
const replyQueueListeners = new Map();
const EMPTY_QUEUE = Object.freeze([]);
const MAX_QUEUED_PER_SESSION = 50;
let queueItemSeq = 0;

function notifyReplyQueue(sessionKey) {
  const listeners = replyQueueListeners.get(sessionKey);
  if (listeners) listeners.forEach((listener) => listener());
}

function normalizeQueueSession(sessionId) {
  return String(sessionId || 'unknown-session');
}

export function readSessionQueue(sessionId) {
  const key = normalizeQueueSession(sessionId);
  return replyQueueStore.get(key) || EMPTY_QUEUE;
}

export function enqueueReply(sessionId, entry) {
  const key = normalizeQueueSession(sessionId);
  const text = String(entry?.text || '').trim();
  if (!text) return null;
  const current = replyQueueStore.get(key) || [];
  const item = {
    id: entry.id || `q-${++queueItemSeq}`,
    kind: entry.kind || 'choice',
    source: String(entry.source || '').trim(),
    label: String(entry.label || '').trim(),
    text,
  };
  const existingIndex = entry.id ? current.findIndex((existing) => existing.id === entry.id) : -1;
  let next;
  if (existingIndex >= 0) {
    next = [...current];
    next[existingIndex] = item;
  } else {
    next = [...current, item].slice(-MAX_QUEUED_PER_SESSION);
  }
  replyQueueStore.set(key, next);
  notifyReplyQueue(key);
  return item;
}

export function removeQueuedReply(sessionId, itemId) {
  const key = normalizeQueueSession(sessionId);
  const current = replyQueueStore.get(key);
  if (!current?.length) return;
  const next = current.filter((item) => item.id !== itemId);
  if (next.length) replyQueueStore.set(key, next);
  else replyQueueStore.delete(key);
  notifyReplyQueue(key);
}

export function clearSessionQueue(sessionId) {
  const key = normalizeQueueSession(sessionId);
  replyQueueStore.delete(key);
  notifyReplyQueue(key);
}

export function clearAllSessionQueues() {
  const keys = [...replyQueueListeners.keys()];
  replyQueueStore.clear();
  for (const key of keys) notifyReplyQueue(key);
}

export function formatQueuedReplies(items) {
  if (!items?.length) return '';
  if (items.length === 1 && items[0].kind === 'choice' && !items[0].source) return items[0].text;
  const lines = ['基于卡片反馈整理如下：'];
  for (const item of items) {
    const prefix = item.kind === 'comment'
      ? `[批注${item.label ? ` · ${item.label}` : ''}] `
      : item.kind === 'other'
        ? '[补充说明] '
        : item.kind === 'checklist'
          ? `[清单${item.label ? ` · ${item.label}` : ''}] `
          : item.label
            ? `[${item.label}] `
            : '';
    lines.push(`- ${prefix}${item.text}`);
  }
  return lines.join('\n');
}

export function useSessionQueue(sessionId) {
  const key = normalizeQueueSession(sessionId);
  const subscribe = React.useCallback((listener) => {
    let set = replyQueueListeners.get(key);
    if (!set) {
      set = new Set();
      replyQueueListeners.set(key, set);
    }
    set.add(listener);
    return () => {
      set.delete(listener);
      if (!set.size) replyQueueListeners.delete(key);
    };
  }, [key]);
  const getSnapshot = React.useCallback(() => readSessionQueue(key), [key]);
  return React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function CommentInlineTrigger({ sessionId, targetLabel, source }) {
  const h = React.createElement;
  const [open, setOpen] = React.useState(false);
  const [text, setText] = React.useState('');
  const [saved, setSaved] = React.useState(false);

  const submit = (event) => {
    event?.preventDefault?.();
    const trimmed = text.trim();
    if (!trimmed) return;
    enqueueReply(sessionId, {
      kind: 'comment',
      source: source || 'card',
      label: targetLabel || '',
      text: trimmed,
    });
    setText('');
    setOpen(false);
    setSaved(true);
  };

  return h('span', { className: 'dsh-genui-comment-wrap' },
    h('button', {
      type: 'button',
      className: 'dsh-genui-inline-chip',
      onClick: () => {
        setOpen((v) => !v);
        setSaved(false);
      },
      'aria-expanded': open,
    }, saved ? '已批注' : '批注'),
    open
      ? h('span', { className: 'dsh-genui-comment-editor' },
        h('input', {
          type: 'text',
          value: text,
          placeholder: `对「${targetLabel || '该项'}」写一条批注…`,
          onChange: (event) => setText(event.target.value),
          onKeyDown: (event) => {
            if (event.key === 'Enter') submit(event);
            if (event.key === 'Escape') setOpen(false);
          },
        }),
        h('button', { type: 'button', className: 'dsh-genui-inline-chip is-primary', onClick: submit, disabled: !text.trim() }, '加入回复'),
        h('button', { type: 'button', className: 'dsh-genui-inline-chip', onClick: () => setOpen(false) }, '取消'))
      : null);
}

export function OtherInlineBox({ label = '其他', placeholder = '输入未列出的选项或补充要求…', mode = 'queue', promptPrefix = '', ctx }) {
  const h = React.createElement;
  const [open, setOpen] = React.useState(false);
  const [text, setText] = React.useState('');
  const [done, setDone] = React.useState('');

  const submit = (event) => {
    event?.preventDefault?.();
    const trimmed = text.trim();
    if (!trimmed) return;
    const fullText = promptPrefix ? `${promptPrefix}${trimmed}` : trimmed;
    if (mode === 'queue') {
      enqueueReply(ctx?.sessionId, { kind: 'other', label, text: trimmed });
      setDone('已加入待发送回复');
    } else {
      ctx?.runAction?.(fullText, mode);
      setDone(mode === 'send' ? '已提交' : '已回填到输入框');
    }
    setText('');
    setOpen(false);
  };

  return h('div', { className: 'dsh-genui-other-box' },
    !open
      ? h('button', {
        type: 'button',
        className: 'dsh-genui-inline-chip',
        onClick: () => {
          setOpen(true);
          setDone('');
        },
      }, `+ ${label}`)
      : h('div', { className: 'dsh-genui-other-row' },
        h('input', {
          type: 'text',
          value: text,
          placeholder,
          onChange: (event) => setText(event.target.value),
          onKeyDown: (event) => {
            if (event.key === 'Enter') submit(event);
            if (event.key === 'Escape') setOpen(false);
          },
        }),
        h('button', { type: 'button', className: 'dsh-genui-inline-chip is-primary', onClick: submit, disabled: !text.trim() }, mode === 'queue' ? '加入队列' : '确定'),
        h('button', { type: 'button', className: 'dsh-genui-inline-chip', onClick: () => setOpen(false) }, '取消')),
    done ? h('span', { className: 'dsh-genui-other-note', role: 'status' }, done) : null);
}

export function ReplyQueueDock(props) {
  const h = React.createElement;
  const sessionId = props?.sessionId || 'unknown-session';
  const items = useSessionQueue(sessionId);
  const [expanded, setExpanded] = React.useState(false);
  const useInput = props?.useInput || ((selector) => selector(null));
  const inputState = useInput((state) => state);
  const phase = inputState?.phase || 'plain';
  if (!items.length) return null;

  const canAct = phase === 'plain' && typeof props?.inputActions?.insertText === 'function';
  const flush = (mode) => {
    if (!canAct) return;
    const text = formatQueuedReplies(items);
    const actions = props.inputActions;
    const isEmpty = !inputState?.draft?.trim() && !(inputState?.attachmentIds?.length);
    const span = actions.captureInsertion?.();
    const ok = actions.insertText(text, span);
    if (ok === false) return;
    clearSessionQueue(sessionId);
    setExpanded(false);
    if (mode === 'send' && isEmpty) actions.submit?.();
  };

  return h('div', { className: 'dsh-genui-queue-dock', role: 'region', 'aria-label': 'GenUI 待发送卡片反馈' },
    h('div', { className: 'dsh-genui-queue-bar' },
      h('button', {
        type: 'button',
        className: 'dsh-genui-queue-summary',
        onClick: () => setExpanded((v) => !v),
        'aria-expanded': expanded,
      }, `GenUI 已收集 ${items.length} 条回复/批注 ${expanded ? '▾' : '▸'}`),
      h('div', { className: 'dsh-genui-queue-actions' },
        h('button', { type: 'button', className: 'dsh-genui-inline-chip is-primary', disabled: !canAct, onClick: () => flush('draft') }, '汇总回填'),
        h('button', { type: 'button', className: 'dsh-genui-inline-chip', disabled: !canAct, onClick: () => flush('send') }, '立即发送'),
        h('button', { type: 'button', className: 'dsh-genui-inline-chip', onClick: () => clearSessionQueue(sessionId) }, '清空'))),
    expanded
      ? h('ul', { className: 'dsh-genui-queue-list' }, items.map((item) => h('li', { key: item.id },
        h('span', null,
          item.label && !item.text.startsWith(item.label) ? h('strong', null, `${item.label}：`) : null,
          item.text),
        h('button', {
          type: 'button',
          className: 'dsh-genui-queue-remove',
          'aria-label': '移除该条',
          onClick: () => removeQueuedReply(sessionId, item.id),
        }, '✕'))))
      : null);
}

const QUICK_PROMPTS = [
  { label: '架构 / 流程图', text: '请用清晰的架构图和流程图展示：' },
  { label: '交互对比决策卡', text: '请用交互式对比卡片和可点选方案展示：' },
  { label: '滑块估算计算器', text: '请用带滑块和实时本地重算指标的交互估算卡片展示：' },
  { label: '发布检查清单', text: '请用可勾选检查清单与进度时间线卡片展示：' },
];

export function ComposerGenuiControls(props) {
  const h = React.createElement;
  const [menuOpen, setMenuOpen] = React.useState(false);

  const insertPrompt = (text) => {
    const actions = props?.inputActions;
    if (typeof actions?.insertText === 'function') {
      const span = actions.captureInsertion?.();
      actions.insertText(text, span);
    }
    setMenuOpen(false);
  };

  return h('div', { className: 'dsh-genui-composer-tools' },
    h('button', {
      type: 'button',
      className: 'dsh-genui-composer-btn',
      title: '打开 GenUI 组件画廊与实时 Playground',
      onClick: () => {
        setMenuOpen(false);
        if (typeof openGenuiGallery === 'function') openGenuiGallery({ tab: 'gallery' });
      },
    }, 'GenUI'),
    h('button', {
      type: 'button',
      className: 'dsh-genui-composer-btn dsh-genui-composer-caret',
      'aria-label': 'GenUI 快捷菜单',
      'aria-expanded': menuOpen,
      onClick: () => setMenuOpen((v) => !v),
    }, '▾'),
    menuOpen
      ? h('div', { className: 'dsh-genui-composer-menu', role: 'menu' },
        h('button', {
          type: 'button',
          role: 'menuitem',
          onClick: () => {
            setMenuOpen(false);
            if (typeof openGenuiGallery === 'function') openGenuiGallery({ tab: 'gallery' });
          },
        }, '打开示例画廊 (Gallery)'),
        h('button', {
          type: 'button',
          role: 'menuitem',
          onClick: () => {
            setMenuOpen(false);
            if (typeof openGenuiGallery === 'function') openGenuiGallery({ tab: 'catalog' });
          },
        }, '浏览 88+ 组件目录'),
        h('button', {
          type: 'button',
          role: 'menuitem',
          onClick: () => {
            setMenuOpen(false);
            if (typeof openGenuiGallery === 'function') openGenuiGallery({ tab: 'playground' });
          },
        }, '打开实时 Playground'),
        h('div', { className: 'dsh-genui-composer-divider' }),
        QUICK_PROMPTS.map((item) => h('button', {
          key: item.label,
          type: 'button',
          role: 'menuitem',
          onClick: () => insertPrompt(item.text),
        }, `快捷提示：${item.label}`)))
      : null,
    typeof GenuiGalleryPortal === 'function' ? h(GenuiGalleryPortal, props) : null);
}
