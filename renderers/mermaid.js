const MAX_MERMAID_CODE_CHARS = 20000;

const MERMAID_FORBIDDEN_TAGS = new Set([
  'script',
  'iframe',
  'object',
  'embed',
  'applet',
  'meta',
  'link',
  'base',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'audio',
  'video',
  'animate',
  'animatemotion',
  'animatetransform',
  'set',
  'mpath',
  'discard',
]);

const MERMAID_URL_ATTRS = new Set([
  'href',
  'src',
  'action',
  'formaction',
  'poster',
  'background',
  'srcset',
  'ping',
  'data',
]);

const MERMAID_CSS_URL_ATTRS = new Set([
  'style',
  'fill',
  'stroke',
  'filter',
  'clip-path',
  'mask',
  'marker-start',
  'marker-mid',
  'marker-end',
  'cursor',
  'shape-inside',
  'shape-subtract',
]);

const MERMAID_SECURE_KEYS = [
  'secure',
  'securityLevel',
  'startOnLoad',
  'maxTextSize',
  'suppressErrorRendering',
  'maxEdges',
  'themeCSS',
  'themeVariables',
  'fontFamily',
  'htmlLabels',
  'flowchart',
  'sequence',
  'architecture',
  'logLevel',
];

let mermaidLoader = null;
let mermaidPromise = null;
let mermaidInitTheme = null;
let mermaidRenderQueue = Promise.resolve();
let mermaidRenderSeq = 0;
let mermaidThemeHint = null;
const mermaidThemeListeners = new Set();

export function setMermaidLoader(loader) {
  mermaidLoader = typeof loader === 'function' ? loader : null;
  mermaidPromise = null;
  mermaidInitTheme = null;
}

export function setMermaidThemeHint(colorScheme) {
  const next = colorScheme === 'dark' || colorScheme === 'light' ? colorScheme : null;
  if (mermaidThemeHint === next) return;
  mermaidThemeHint = next;
  mermaidThemeListeners.forEach((listener) => listener());
}

export function detectMermaidTheme() {
  if (mermaidThemeHint === 'dark' || mermaidThemeHint === 'light') return mermaidThemeHint;
  if (typeof document !== 'undefined') {
    const body = document.body;
    if (body?.hasAttribute?.('data-ds-dark-theme')) return 'dark';
    const root = document.documentElement;
    if (root) {
      const attrTheme = (root.getAttribute('data-theme') || root.getAttribute('data-color-scheme') || '').toLowerCase();
      if (attrTheme.includes('dark') && !attrTheme.includes('light')) return 'dark';
      if (attrTheme.includes('light') && !attrTheme.includes('dark')) return 'light';
      if (root.classList?.contains('dark')) return 'dark';
      if (root.classList?.contains('light')) return 'light';
      if (typeof getComputedStyle === 'function') {
        const scheme = (getComputedStyle(root).colorScheme || '').trim().toLowerCase();
        if (scheme === 'dark') return 'dark';
        if (scheme === 'light') return 'light';
      }
    }
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
  }
  return 'light';
}

function useMermaidTheme() {
  const [theme, setTheme] = React.useState(detectMermaidTheme);
  React.useEffect(() => {
    const update = () => setTheme(detectMermaidTheme());
    mermaidThemeListeners.add(update);
    let observer;
    if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
      observer = new MutationObserver(update);
      if (document.documentElement) {
        observer.observe(document.documentElement, {
          attributes: true,
          attributeFilter: ['data-theme', 'data-color-scheme', 'class', 'style'],
        });
      }
      if (document.body) {
        observer.observe(document.body, {
          attributes: true,
          attributeFilter: ['data-ds-dark-theme', 'data-theme', 'class'],
        });
      }
    }
    const media = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null;
    if (media?.addEventListener) media.addEventListener('change', update);
    update();
    return () => {
      mermaidThemeListeners.delete(update);
      observer?.disconnect();
      if (media?.removeEventListener) media.removeEventListener('change', update);
    };
  }, []);
  return theme;
}

export function isSafeMermaidHref(value) {
  const trimmed = String(value || '').trim();
  return trimmed === '' || /^#[A-Za-z0-9_.:-]+$/.test(trimmed);
}

function decodeCssEscapes(text) {
  return String(text || '').replace(/\\([0-9a-fA-F]{1,6}[ \t\r\n\f]?|[^\r\n\f])/g, (_match, seq) => {
    if (/^[0-9a-fA-F]/.test(seq)) {
      const codePoint = Number.parseInt(seq.trim(), 16);
      if (Number.isFinite(codePoint) && codePoint > 0 && codePoint <= 0x10ffff) {
        try {
          return String.fromCodePoint(codePoint);
        } catch {
          return '';
        }
      }
      return '';
    }
    return seq;
  });
}

function skipCssQuoted(source, start) {
  const quote = source[start];
  let index = start + 1;
  while (index < source.length) {
    if (source[index] === '\\') {
      index += 2;
      continue;
    }
    if (source[index] === quote) return index + 1;
    index += 1;
  }
  return source.length;
}

function findCssCallEnd(source, openParenIndex) {
  let depth = 1;
  let index = openParenIndex + 1;
  while (index < source.length && depth > 0) {
    const ch = source[index];
    if (ch === '"' || ch === "'") {
      index = skipCssQuoted(source, index);
      continue;
    }
    if (ch === '\\') {
      index += 2;
      continue;
    }
    if (ch === '(') depth += 1;
    else if (ch === ')') depth -= 1;
    index += 1;
  }
  return index;
}

function stripCssAtImport(source) {
  let result = '';
  let index = 0;
  while (index < source.length) {
    const ch = source[index];
    if (ch === '"' || ch === "'") {
      const end = skipCssQuoted(source, index);
      result += source.slice(index, end);
      index = end;
      continue;
    }
    if (ch === '@' && /^@import(?![A-Za-z0-9_-])/i.test(source.slice(index))) {
      index += 7;
      while (index < source.length) {
        if (source[index] === '"' || source[index] === "'") {
          index = skipCssQuoted(source, index);
          continue;
        }
        if (source[index] === ';') {
          index += 1;
          break;
        }
        if (source[index] === '}') break;
        index += 1;
      }
      continue;
    }
    result += ch;
    index += 1;
  }
  return result;
}

export function sanitizeMermaidCss(cssText) {
  const normalized = stripCssAtImport(decodeCssEscapes(cssText))
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/-moz-binding\s*:[^;}\n]*/gi, '');
  let result = '';
  let index = 0;
  while (index < normalized.length) {
    const ch = normalized[index];
    if (ch === '"' || ch === "'") {
      const end = skipCssQuoted(normalized, index);
      result += normalized.slice(index, end);
      index = end;
      continue;
    }
    const rest = normalized.slice(index);
    const fnMatch = rest.match(/^(url|-webkit-image-set|image-set|expression)\s*\(/i);
    if (fnMatch) {
      const fnName = fnMatch[1].toLowerCase();
      const openParen = index + fnMatch[0].length - 1;
      const closeEnd = findCssCallEnd(normalized, openParen);
      if (fnName === 'url') {
        const inner = normalized.slice(openParen + 1, Math.max(openParen + 1, closeEnd - 1)).trim();
        const unquoted = (inner.startsWith('"') && inner.endsWith('"')) || (inner.startsWith("'") && inner.endsWith("'"))
          ? inner.slice(1, -1).trim()
          : inner;
        result += isSafeMermaidHref(unquoted) && unquoted.startsWith('#') ? `url(${unquoted})` : 'none';
      } else {
        result += 'none';
      }
      index = closeEnd;
      continue;
    }
    result += ch;
    index += 1;
  }
  return result;
}

function sanitizeMermaidAttributes(element) {
  const attrs = Array.from(element.attributes || []);
  for (const attr of attrs) {
    const name = String(attr.name || '').toLowerCase();
    const local = String(attr.localName || name.split(':').pop() || '').toLowerCase();
    const value = attr.value || '';
    if (name.startsWith('on') || local.startsWith('on')) {
      element.removeAttribute(attr.name);
    } else if (MERMAID_URL_ATTRS.has(local)) {
      if (local !== 'href' || !isSafeMermaidHref(value)) element.removeAttribute(attr.name);
    } else if (MERMAID_CSS_URL_ATTRS.has(local)) {
      const cleaned = sanitizeMermaidCss(value);
      if (cleaned !== value) element.setAttribute(attr.name, cleaned);
    }
  }
}

export function sanitizeMermaidSvgElement(svgElement) {
  if (!svgElement) return null;
  sanitizeMermaidAttributes(svgElement);
  const walk = (node) => {
    const children = Array.from(node.childNodes || []);
    for (const child of children) {
      if (child.nodeType !== 1) continue;
      const tag = String(child.localName || child.tagName || '').toLowerCase();
      if (MERMAID_FORBIDDEN_TAGS.has(tag)) {
        child.remove();
        continue;
      }
      if (tag === 'style') {
        child.textContent = sanitizeMermaidCss(child.textContent);
      }
      sanitizeMermaidAttributes(child);
      walk(child);
    }
  };
  walk(svgElement);
  return svgElement;
}

function parseSanitizedSvg(svgMarkup, ariaLabel) {
  if (typeof DOMParser === 'undefined') throw new Error('DOMParser is unavailable in this environment.');
  const parser = new DOMParser();
  let doc = parser.parseFromString(svgMarkup, 'image/svg+xml');
  let svg = doc.documentElement;
  if (!svg || String(svg.localName || svg.tagName || '').toLowerCase() !== 'svg' || doc.querySelector('parsererror')) {
    doc = parser.parseFromString(svgMarkup, 'text/html');
    svg = doc.querySelector('svg');
  }
  if (!svg) throw new Error('Mermaid did not return an SVG element.');
  sanitizeMermaidSvgElement(svg);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', ariaLabel || 'Mermaid diagram');
  svg.classList.add('dsh-genui-mermaid-svg');
  return svg;
}

function readSvgBaseWidth(svg) {
  const viewBox = svg.getAttribute('viewBox');
  if (viewBox) {
    const parts = viewBox.trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && Number.isFinite(parts[2]) && parts[2] > 0) return parts[2];
  }
  const attrWidth = Number.parseFloat(svg.getAttribute('width') || '');
  if (Number.isFinite(attrWidth) && attrWidth > 0) return attrWidth;
  if (typeof svg.getBoundingClientRect === 'function') {
    const rectWidth = svg.getBoundingClientRect().width;
    if (Number.isFinite(rectWidth) && rectWidth > 0) return rectWidth;
  }
  return 0;
}

function applySvgZoom(container, zoom) {
  const svg = container?.querySelector?.('svg.dsh-genui-mermaid-svg');
  if (!svg) return;
  let baseWidth = Number.parseFloat(svg.dataset?.baseWidth || '');
  if (!Number.isFinite(baseWidth) || baseWidth <= 0) {
    baseWidth = readSvgBaseWidth(svg);
    if (baseWidth > 0 && svg.dataset) svg.dataset.baseWidth = String(baseWidth);
  }
  if (zoom === 1) {
    svg.style.width = '';
    svg.style.maxWidth = '100%';
    svg.style.maxHeight = '520px';
    svg.style.height = 'auto';
    return;
  }
  if (baseWidth > 0) {
    svg.style.width = `${Math.round(baseWidth * zoom)}px`;
    svg.style.maxWidth = 'none';
    svg.style.maxHeight = 'none';
    svg.style.height = 'auto';
  }
}

export function stripUnsafeMermaidDirectives(code) {
  return String(code || '').replace(/%%\{[\s\S]*?\}%%/g, '');
}

async function resolveMermaidApi() {
  if (mermaidLoader) {
    const loaded = await mermaidLoader();
    const api = loaded?.default || loaded?.mermaid || loaded;
    if (api && typeof api.render === 'function') return api;
  }
  if (globalThis.mermaid && typeof globalThis.mermaid.render === 'function') return globalThis.mermaid;
  throw new Error('Mermaid runtime chunk is unavailable.');
}

function loadMermaid() {
  if (!mermaidPromise) {
    mermaidPromise = resolveMermaidApi().catch((error) => {
      mermaidPromise = null;
      throw error;
    });
  }
  return mermaidPromise;
}

function removeMermaidTempNode(renderId) {
  if (typeof document === 'undefined') return;
  const temp = document.getElementById(`d${renderId}`) || document.getElementById(renderId);
  if (temp && temp.parentElement === document.body) temp.remove();
}

export function renderMermaidSvg(code, theme = 'light') {
  const task = mermaidRenderQueue.then(async () => {
    const raw = String(code || '');
    if (Array.from(raw).length > MAX_MERMAID_CODE_CHARS) {
      throw new Error(`Mermaid diagram exceeds ${MAX_MERMAID_CODE_CHARS} characters.`);
    }
    const cleaned = stripUnsafeMermaidDirectives(raw).trim();
    if (!cleaned) throw new Error('Mermaid diagram source is empty.');
    const api = await loadMermaid();
    const mermaidTheme = theme === 'dark' ? 'dark' : 'default';
    if (mermaidInitTheme !== mermaidTheme && typeof api.initialize === 'function') {
      api.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        suppressErrorRendering: true,
        maxTextSize: MAX_MERMAID_CODE_CHARS,
        secure: MERMAID_SECURE_KEYS,
        theme: mermaidTheme,
        fontFamily: 'inherit',
        htmlLabels: false,
        flowchart: { useMaxWidth: true },
        sequence: { useMaxWidth: true },
        architecture: { useMaxWidth: true },
      });
      mermaidInitTheme = mermaidTheme;
    }
    mermaidRenderSeq += 1;
    const renderId = `dsh-genui-mermaid-${mermaidRenderSeq}`;
    try {
      const rendered = await api.render(renderId, cleaned);
      return typeof rendered === 'string' ? rendered : rendered?.svg || '';
    } finally {
      removeMermaidTempNode(renderId);
    }
  });
  mermaidRenderQueue = task.catch(() => {});
  return task;
}

export function MermaidDiagram({ code, caption }) {
  const h = React.createElement;
  const theme = useMermaidTheme();
  const containerRef = React.useRef(null);
  const [state, setState] = React.useState({ status: 'loading', svgMarkup: '', error: '' });
  const [zoom, setZoom] = React.useState(1);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    setCopied(false);
  }, [code]);

  React.useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading', svgMarkup: '', error: '' });
    renderMermaidSvg(code, theme)
      .then((svgMarkup) => {
        if (cancelled) return;
        setState({ status: 'ready', svgMarkup, error: '' });
      })
      .catch((error) => {
        if (cancelled) return;
        setState({ status: 'error', svgMarkup: '', error: error?.message || 'Failed to render Mermaid diagram.' });
      });
    return () => {
      cancelled = true;
    };
  }, [code, theme]);

  React.useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    if (state.status !== 'ready' || !state.svgMarkup) {
      container.replaceChildren();
      return;
    }
    try {
      const svg = parseSanitizedSvg(state.svgMarkup, caption || 'Mermaid diagram');
      const imported = typeof document !== 'undefined' && typeof document.importNode === 'function'
        ? document.importNode(svg, true)
        : svg;
      container.replaceChildren(imported);
      applySvgZoom(container, zoom);
    } catch (error) {
      container.replaceChildren();
      setState({ status: 'error', svgMarkup: '', error: error?.message || 'Failed to mount Mermaid diagram.' });
    }
  }, [state.status, state.svgMarkup]);

  React.useEffect(() => {
    const svg = containerRef.current?.querySelector?.('svg.dsh-genui-mermaid-svg');
    if (svg) svg.setAttribute('aria-label', caption || 'Mermaid diagram');
  }, [caption]);

  React.useEffect(() => {
    if (state.status === 'ready') applySvgZoom(containerRef.current, zoom);
  }, [zoom, state.status]);

  const copySource = async () => {
    try {
      await navigator.clipboard.writeText(code || '');
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  if (state.status === 'error') {
    return h('section', { className: 'dsh-genui-error', role: 'alert' },
      h('div', { className: 'dsh-genui-error-title' }, h('span', { 'aria-hidden': true }, '!'), '图示未能渲染'),
      h('ul', { className: 'dsh-genui-error-list' }, h('li', null, h('code', null, 'mermaid'), ' ', state.error)),
      h('details', { open: true },
        h('summary', null, '查看 Mermaid 源码'),
        h('pre', null, code || ''),
        h('button', { type: 'button', className: 'dsh-genui-copy', onClick: copySource }, copied ? '已复制' : '复制源码')),
      copied ? h('div', { className: 'dsh-genui-feedback', role: 'status' }, '源码已复制') : null);
  }

  const adjustZoom = (delta) => setZoom((current) => Math.max(0.5, Math.min(2.5, Math.round((current + delta) * 10) / 10)));
  const zoomPercent = `${Math.round(zoom * 100)}%`;

  return h('figure', { className: 'dsh-genui-mermaid' },
    h('div', { className: 'dsh-genui-mermaid-toolbar' },
      h('span', { className: 'dsh-genui-mermaid-badge' }, 'Mermaid'),
      h('div', { className: 'dsh-genui-mermaid-controls', role: 'group', 'aria-label': '图示缩放控制' },
        h('button', { type: 'button', className: 'dsh-genui-mermaid-btn', onClick: () => adjustZoom(-0.2), disabled: zoom <= 0.5, 'aria-label': '缩小' }, '−'),
        h('button', { type: 'button', className: 'dsh-genui-mermaid-btn', onClick: () => setZoom(1), 'aria-label': '重置缩放' }, zoomPercent),
        h('button', { type: 'button', className: 'dsh-genui-mermaid-btn', onClick: () => adjustZoom(0.2), disabled: zoom >= 2.5, 'aria-label': '放大' }, '+'))),
    state.status === 'loading'
      ? h('div', { className: 'dsh-genui-skeleton dsh-genui-mermaid-loading', role: 'status', 'aria-live': 'polite' },
        h('div', { className: 'dsh-genui-skeleton-line' }),
        h('div', { className: 'dsh-genui-skeleton-line' }),
        h('span', { className: 'dsh-genui-sr-only' }, '正在渲染图示…'))
      : null,
    h('div', { className: 'dsh-genui-mermaid-viewport', hidden: state.status !== 'ready' },
      h('div', {
        ref: containerRef,
        className: zoom === 1 ? 'dsh-genui-mermaid-canvas' : 'dsh-genui-mermaid-canvas dsh-genui-mermaid-canvas-zoomed',
      })),
    h('figcaption', { className: 'dsh-genui-mermaid-footer' },
      caption ? h('span', { className: 'dsh-genui-mermaid-caption' }, caption) : null,
      h('details', { className: 'dsh-genui-mermaid-source' },
        h('summary', null, '查看 Mermaid 源码'),
        h('pre', null, h('code', { 'data-language': 'mermaid' }, code || '')),
        h('button', { type: 'button', className: 'dsh-genui-copy', onClick: copySource }, copied ? '已复制' : '复制源码')),
      copied ? h('div', { className: 'dsh-genui-feedback', role: 'status' }, '源码已复制') : null));
}

export function MermaidRenderer({ block }) {
  return React.createElement(MermaidDiagram, { code: block.code, caption: block.caption });
}
