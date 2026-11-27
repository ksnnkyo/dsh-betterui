const GALLERY_DEFAULT_PLAYGROUND_GUI = JSON.stringify({
  version: 1,
  id: 'playground-demo',
  title: 'GenUI Playground 示例',
  subtitle: '修改左侧 JSON 即时校验并预览',
  blocks: [
    {
      type: 'stats',
      items: [
        { label: '组件覆盖', value: '91', delta: '10 组' },
        { label: '本地重算', value: '0ms', delta: '免模型调用' },
      ],
    },
    {
      type: 'callout',
      title: '提示',
      text: '支持实时编辑任意 DSL 卡片 JSON 或切换到 Mermaid 模式调试流程图与架构图。',
      tone: 'info',
    },
  ],
}, null, 2);

const GALLERY_DEFAULT_PLAYGROUND_MERMAID = [
  'flowchart LR',
  '  User[用户提问] --> Agent[DeepSeek Agent]',
  '  Agent --> Card[GenUI 卡片 / Mermaid 图示]',
  '  Card --> Loop[本地交互 / 批注汇总] --> User',
].join('\n');

const galleryOverlayListeners = new Set();
let galleryOverlayOpen = false;
let galleryInitialTab = 'gallery';
let galleryInitialPlayground = '';

export function openGenuiGallery(options = {}) {
  galleryInitialTab = options.tab || 'gallery';
  if (typeof options.code === 'string') galleryInitialPlayground = options.code;
  galleryOverlayOpen = true;
  galleryOverlayListeners.forEach((listener) => listener());
}

export function closeGenuiGallery() {
  galleryOverlayOpen = false;
  galleryOverlayListeners.forEach((listener) => listener());
}

function useGalleryOverlayState() {
  const [tick, setTick] = React.useState(0);
  React.useEffect?.(() => {
    const listener = () => setTick((n) => n + 1);
    galleryOverlayListeners.add(listener);
    return () => galleryOverlayListeners.delete(listener);
  }, []);
  return { open: galleryOverlayOpen, initialTab: galleryInitialTab, initialCode: galleryInitialPlayground, tick };
}

function buildStarterBlockExample(blockType) {
  if (typeof DSL !== 'undefined' && typeof DSL.getBlockExample === 'function') {
    const sample = DSL.getBlockExample(blockType);
    if (sample) return sample;
  }
  const cards = (typeof DSL !== 'undefined' && Array.isArray(DSL.galleryCards)) ? DSL.galleryCards : [];
  for (const card of cards) {
    const match = (card.blocks || []).find((b) => b.type === blockType);
    if (match) return match;
  }
  return { type: 'text', text: `示例块：${blockType}` };
}

export function GenuiGalleryContent({ props, onClose, initialTab = 'gallery', initialCode = '' }) {
  const h = React.createElement;
  const catalog = (typeof DSL !== 'undefined' && typeof DSL.getBlockCatalog === 'function') ? DSL.getBlockCatalog() : [];
  const cards = (typeof DSL !== 'undefined' && Array.isArray(DSL.galleryCards)) ? DSL.galleryCards : [];
  const groups = ['all', ...new Set(catalog.map((item) => item.group || 'core'))];
  const [activeTab, setActiveTab] = React.useState(initialTab);
  const [selectedGroup, setSelectedGroup] = React.useState('all');
  const [search, setSearch] = React.useState('');
  const [selectedCardId, setSelectedCardId] = React.useState(cards[0]?.id || '');
  const [selectedBlockType, setSelectedBlockType] = React.useState(catalog[0]?.type || 'text');
  const [playMode, setPlayMode] = React.useState('gui');
  const [playCode, setPlayCode] = React.useState(initialCode || GALLERY_DEFAULT_PLAYGROUND_GUI);
  const [feedback, setFeedback] = React.useState('');

  React.useEffect?.(() => {
    if (initialTab) setActiveTab(initialTab);
    if (initialCode) {
      setPlayMode('gui');
      setPlayCode(initialCode);
    }
  }, [initialTab, initialCode]);

  const query = search.trim().toLowerCase();
  const filteredBlocks = catalog.filter((item) => {
    if (selectedGroup !== 'all' && (item.group || 'core') !== selectedGroup) return false;
    if (!query) return true;
    return item.type.toLowerCase().includes(query)
      || String(item.group || '').toLowerCase().includes(query)
      || String(item.description || '').toLowerCase().includes(query);
  });

  const activeCard = cards.find((card) => card.id === selectedCardId) || cards[0] || null;
  const activeBlockMeta = catalog.find((item) => item.type === selectedBlockType) || filteredBlocks[0] || null;
  const activeBlockExample = activeBlockMeta
    ? {
      version: 1,
      id: `catalog-${activeBlockMeta.type}`,
      title: activeBlockMeta.type,
      subtitle: activeBlockMeta.description || `分组：${activeBlockMeta.group || 'core'}`,
      blocks: [buildStarterBlockExample(activeBlockMeta.type)],
    }
    : null;

  const insertIntoComposer = (text, label = '已插入到输入框') => {
    const actions = props?.inputActions;
    if (typeof actions?.insertText === 'function') {
      const span = actions.captureInsertion?.();
      const ok = actions.insertText(text, span);
      if (ok !== false) {
        setFeedback(label);
        return;
      }
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(
        () => setFeedback('已复制到剪贴板'),
        () => setFeedback('当前环境不支持直接插入'),
      );
    } else {
      setFeedback('当前环境不支持直接插入');
    }
  };

  const openInPlayground = (codeText, mode = 'gui') => {
    setPlayMode(mode);
    setPlayCode(codeText);
    setActiveTab('playground');
    setFeedback('');
  };

  const playValidation = React.useMemo
    ? React.useMemo(() => {
      if (playMode !== 'gui' || typeof DSL === 'undefined') return null;
      return DSL.validateCardInput(playCode, props?.config || runtimeConfig);
    }, [playMode, playCode, props?.config])
    : (playMode === 'gui' && typeof DSL !== 'undefined' ? DSL.validateCardInput(playCode, props?.config || runtimeConfig) : null);

  return h('div', { className: 'dsh-genui-gallery-shell', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'GenUI Gallery 与 Playground' },
    h('header', { className: 'dsh-genui-gallery-header' },
      h('div', { className: 'dsh-genui-gallery-brand' },
        h('strong', null, 'GenUI Gallery'),
        h('span', { className: 'dsh-genui-gallery-count' }, `${catalog.length} 组件 · ${cards.length} 示例卡`)),
      h('nav', { className: 'dsh-genui-gallery-tabs', role: 'tablist' },
        h('button', {
          type: 'button',
          role: 'tab',
          'aria-selected': activeTab === 'gallery',
          className: `dsh-genui-gallery-tab${activeTab === 'gallery' ? ' is-active' : ''}`,
          onClick: () => setActiveTab('gallery'),
        }, '示例画廊'),
        h('button', {
          type: 'button',
          role: 'tab',
          'aria-selected': activeTab === 'catalog',
          className: `dsh-genui-gallery-tab${activeTab === 'catalog' ? ' is-active' : ''}`,
          onClick: () => setActiveTab('catalog'),
        }, `组件目录 (${catalog.length})`),
        h('button', {
          type: 'button',
          role: 'tab',
          'aria-selected': activeTab === 'playground',
          className: `dsh-genui-gallery-tab${activeTab === 'playground' ? ' is-active' : ''}`,
          onClick: () => setActiveTab('playground'),
        }, '实时 Playground')),
      onClose
        ? h('button', { type: 'button', className: 'dsh-genui-gallery-close', onClick: onClose, 'aria-label': '关闭' }, '✕')
        : null),
    feedback ? h('div', { className: 'dsh-genui-feedback dsh-genui-gallery-toast', role: 'status' }, feedback) : null,
    activeTab === 'gallery'
      ? h('div', { className: 'dsh-genui-gallery-body' },
        h('aside', { className: 'dsh-genui-gallery-sidebar' },
          cards.map((card) => h('button', {
            key: card.id,
            type: 'button',
            className: `dsh-genui-gallery-item${activeCard?.id === card.id ? ' is-active' : ''}`,
            onClick: () => setSelectedCardId(card.id),
          },
          h('strong', null, card.title || card.id),
          h('span', null, `${card.blocks.length} 块 · ${card.id}`)))),
        h('div', { className: 'dsh-genui-gallery-preview' },
          activeCard
            ? h('div', { className: 'dsh-genui-gallery-preview-inner' },
              h('div', { className: 'dsh-genui-gallery-actions' },
                h('button', {
                  type: 'button',
                  className: 'dsh-genui-button dsh-genui-button-primary',
                  onClick: () => openInPlayground(JSON.stringify(activeCard, null, 2), 'gui'),
                }, '在 Playground 编辑'),
                h('button', {
                  type: 'button',
                  className: 'dsh-genui-button',
                  onClick: () => insertIntoComposer(`请参考以下结构，为当前任务生成类似的交互卡片：\n\`\`\`gui\n${JSON.stringify(activeCard)}\n\`\`\``),
                }, '插入参考到输入框'),
                h('button', {
                  type: 'button',
                  className: 'dsh-genui-button',
                  onClick: () => insertIntoComposer(JSON.stringify(activeCard, null, 2), '已复制/插入 JSON'),
                }, '复制 JSON')),
              h(GuiCard, {
                ...props,
                code: JSON.stringify(activeCard),
                streaming: false,
                sessionId: props?.sessionId || 'gallery-preview',
              }))
            : h('p', { className: 'dsh-genui-settings-notice' }, '暂无内置示例卡。')))
      : null,
    activeTab === 'catalog'
      ? h('div', { className: 'dsh-genui-gallery-body' },
        h('aside', { className: 'dsh-genui-gallery-sidebar' },
          h('input', {
            type: 'search',
            className: 'dsh-genui-gallery-search',
            placeholder: '搜索组件名或分组…',
            value: search,
            onChange: (event) => setSearch(event.target.value),
          }),
          h('div', { className: 'dsh-genui-gallery-groups' }, groups.map((group) => h('button', {
            key: group,
            type: 'button',
            className: `dsh-genui-gallery-chip${selectedGroup === group ? ' is-active' : ''}`,
            onClick: () => setSelectedGroup(group),
          }, group))),
          h('div', { className: 'dsh-genui-gallery-list' }, filteredBlocks.map((item) => h('button', {
            key: item.type,
            type: 'button',
            className: `dsh-genui-gallery-item${activeBlockMeta?.type === item.type ? ' is-active' : ''}`,
            onClick: () => setSelectedBlockType(item.type),
          },
          h('strong', null, item.type),
          h('span', null, item.group || 'core'))))),
        h('div', { className: 'dsh-genui-gallery-preview' },
          activeBlockMeta && activeBlockExample
            ? h('div', { className: 'dsh-genui-gallery-preview-inner' },
              h('div', { className: 'dsh-genui-gallery-actions' },
                h('button', {
                  type: 'button',
                  className: 'dsh-genui-button dsh-genui-button-primary',
                  onClick: () => openInPlayground(JSON.stringify(activeBlockExample, null, 2), 'gui'),
                }, '在 Playground 打开'),
                h('button', {
                  type: 'button',
                  className: 'dsh-genui-button',
                  onClick: () => insertIntoComposer(`请用 ${activeBlockMeta.type} 组件来展示接下来回复中的关键信息。`),
                }, `提示模型使用 ${activeBlockMeta.type}`)),
              h(GuiCard, {
                ...props,
                code: JSON.stringify(activeBlockExample),
                streaming: false,
                sessionId: props?.sessionId || 'catalog-preview',
              }),
              h('div', { className: 'dsh-genui-gallery-spec' },
                h('h4', null, `字段契约（${activeBlockMeta.type}）`),
                h('ul', null, (activeBlockMeta.fields || []).map((field) => h('li', { key: field.name },
                  h('code', null, `${field.name}${field.required ? '' : '?'}`),
                  ' : ',
                  h('span', null, field.type))))))
            : h('p', { className: 'dsh-genui-settings-notice' }, '没有匹配的组件。')))
      : null,
    activeTab === 'playground'
      ? h('div', { className: 'dsh-genui-playground' },
        h('div', { className: 'dsh-genui-playground-editor' },
          h('div', { className: 'dsh-genui-gallery-actions' },
            h('button', {
              type: 'button',
              className: `dsh-genui-gallery-chip${playMode === 'gui' ? ' is-active' : ''}`,
              onClick: () => {
                setPlayMode('gui');
                if (!playCode.trim().startsWith('{') && !playCode.trim().startsWith('[')) {
                  setPlayCode(GALLERY_DEFAULT_PLAYGROUND_GUI);
                }
              },
            }, 'GUI JSON'),
            h('button', {
              type: 'button',
              className: `dsh-genui-gallery-chip${playMode === 'mermaid' ? ' is-active' : ''}`,
              onClick: () => {
                setPlayMode('mermaid');
                if (playCode.trim().startsWith('{') || playCode.trim().startsWith('[')) {
                  setPlayCode(GALLERY_DEFAULT_PLAYGROUND_MERMAID);
                }
              },
            }, 'Mermaid'),
            h('button', {
              type: 'button',
              className: 'dsh-genui-gallery-chip',
              onClick: () => insertIntoComposer(playMode === 'gui' ? `\`\`\`gui\n${playCode}\n\`\`\`` : `\`\`\`mermaid\n${playCode}\n\`\`\``),
            }, '插入围栏到输入框')),
          h('textarea', {
            className: 'dsh-genui-playground-textarea',
            'aria-label': 'Playground 代码编辑器',
            spellCheck: false,
            value: playCode,
            onChange: (event) => setPlayCode(event.target.value),
          }),
          playMode === 'gui' && playValidation
            ? h('div', {
              className: `dsh-genui-settings-feedback ${playValidation.ok ? 'dsh-genui-tone-success' : 'dsh-genui-tone-error'}`,
              role: 'status',
            }, playValidation.ok
              ? `校验通过（${playValidation.blockCount} 块${playValidation.warnings?.length ? `，${playValidation.warnings.length} 条提示` : ''}）`
              : `校验失败（${playValidation.errors.length} 处错误）：${playValidation.errors[0]?.path || '$'} ${playValidation.errors[0]?.message || ''}`)
            : null),
        h('div', { className: 'dsh-genui-playground-preview' },
          playMode === 'gui'
            ? h(GuiCard, {
              ...props,
              code: playCode,
              streaming: false,
              sessionId: props?.sessionId || 'playground-preview',
            })
            : h('article', { className: 'dsh-genui-card dsh-genui-mermaid-card' },
              h(MermaidDiagram, { code: playCode }))))
      : null);
}

export function GenuiGalleryPortal(props) {
  const h = React.createElement;
  const overlay = useGalleryOverlayState();
  React.useEffect?.(() => {
    if (!overlay.open || typeof window === 'undefined') return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') closeGenuiGallery();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [overlay.open]);
  if (!overlay.open) return null;
  const modal = h('div', {
    className: 'dsh-genui-gallery-backdrop',
    onClick: (event) => {
      if (event.target === event.currentTarget) closeGenuiGallery();
    },
  }, h(GenuiGalleryContent, {
    props,
    onClose: closeGenuiGallery,
    initialTab: overlay.initialTab,
    initialCode: overlay.initialCode,
  }));
  if (typeof ReactDOM !== 'undefined' && typeof ReactDOM?.createPortal === 'function' && typeof document !== 'undefined' && document.body) {
    return ReactDOM.createPortal(modal, document.body);
  }
  return modal;
}
