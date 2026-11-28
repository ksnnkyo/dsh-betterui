import test from 'node:test';
import assert from 'node:assert/strict';
import { Config, apply, readConfig } from '../lib/index.js';
import * as DSL from '../lib/dsl.js';
import { KvRenderer } from '../renderers/primitives.js';
import { TableRenderer } from '../renderers/table.js';
import {
  MermaidDiagram,
  detectMermaidTheme,
  isSafeMermaidHref,
  renderMermaidSvg,
  sanitizeMermaidCss,
  sanitizeMermaidSvgElement,
  setMermaidLoader,
  setMermaidThemeHint,
  stripUnsafeMermaidDirectives,
} from '../renderers/mermaid.js';
import {
  PluginConfigPage,
  buildPluginConfigOps,
  validatePluginConfigDraft,
} from '../renderers/settings.js';
import {
  ComposerGenuiControls,
  ReplyQueueDock,
  clearAllSessionQueues,
  clearSessionQueue,
  enqueueReply,
  formatQueuedReplies,
  readSessionQueue,
  removeQueuedReply,
} from '../renderers/collector.js';
import {
  GenuiGalleryContent,
  closeGenuiGallery,
  openGenuiGallery,
} from '../renderers/gallery-panel.js';

class Component {
  constructor(props) {
    this.props = props;
  }
}

globalThis.React = {
  Component,
  createElement: (type, props, ...children) => ({ type, props: children.length ? { ...props, children } : { ...props } }),
};
globalThis.DSL = DSL;
globalThis.MermaidDiagram = MermaidDiagram;
globalThis.setMermaidThemeHint = setMermaidThemeHint;
globalThis.PluginConfigPage = PluginConfigPage;
globalThis.ReplyQueueDock = ReplyQueueDock;
globalThis.ComposerGenuiControls = ComposerGenuiControls;
globalThis.clearAllSessionQueues = clearAllSessionQueues;
globalThis.enqueueReply = enqueueReply;
globalThis.closeGenuiGallery = closeGenuiGallery;
globalThis.openGenuiGallery = openGenuiGallery;

const { ClientPlugin, GuiCard, RenderUiRow, WarningsPanel, clearCardSession, readCardState, writeCardState } = await import('../client.source.js');

function harness(snapshot) {
  const sections = [];
  const tools = [];
  const routes = [];
  const events = new Map();
  const disposers = [];
  const ctx = {
    effect(callback) {
      const dispose = callback();
      disposers.push(dispose);
      return dispose;
    },
    systemPrompt: {
      section(value) {
        sections.push(value);
        return () => {
          const index = sections.indexOf(value);
          if (index >= 0) sections.splice(index, 1);
        };
      },
    },
    tools: {
      register(value) {
        tools.push(value);
        return () => {
          const index = tools.indexOf(value);
          if (index >= 0) tools.splice(index, 1);
        };
      },
    },
    webServer: {
      register(value) {
        routes.push(value);
        return () => {
          const index = routes.indexOf(value);
          if (index >= 0) routes.splice(index, 1);
        };
      },
    },
    on(name, callback) {
      events.set(name, callback);
      return () => {
        if (events.get(name) === callback) events.delete(name);
      };
    },
    sessionQuery: { readSession: async () => snapshot },
  };
  return { ctx, sections, tools, routes, events, disposers };
}

const invalidFence = '```gui\n{"version":1,"blocks":[{"type":"text","text":42}]}\n```';

function snapshotWithInvalidCard(source = { kind: 'user' }) {
  return {
    session: { id: 'session-a' },
    events: [
      { type: 'turn/start', data: { turn: 1 } },
      { type: 'user/message', data: { id: 'user-a', source, content: [] } },
      {
        type: 'assistant/message',
        data: {
          turn: 1,
          step: 1,
          message: { content: [{ type: 'text', text: invalidFence }] },
        },
      },
    ],
  };
}

test('host config exposes volatile fields, validates defaults, and rejects unsupported modes', () => {
  for (const [key, field] of Object.entries(Config.dict)) {
    assert.equal(field.meta?.volatile, true, `${key} should be volatile`);
  }
  assert.deepEqual(readConfig(Config({})), {
    sectionOrder: 82,
    sectionName: 'genui:gallery',
    promptMode: 'standard',
    visualBias: 'balanced',
    repair: 'once',
    galleryRoute: true,
    maxBlocks: 24,
    maxCardBytes: 262144,
  });
  assert.throws(() => Config({ promptMode: 'unknown' }), /promptMode/);
  assert.throws(() => Config({ visualBias: 'aggressive' }), /visualBias/);
  assert.throws(() => Config({ maxBlocks: 25 }), /maxBlocks/);
});

test('host apply reacts to live loader/volatile-update changes without remount', async () => {
  const host = harness(snapshotWithInvalidCard());
  let currentPromptMode = 'standard';
  let currentVisualBias = 'balanced';
  let currentMaxBlocks = 24;
  let currentGalleryRoute = true;
  let currentRepair = 'once';
  const liveConfig = {
    sectionOrder: { get: () => 82 },
    sectionName: { get: () => 'genui:gallery' },
    promptMode: { get: () => currentPromptMode },
    visualBias: { get: () => currentVisualBias },
    repair: { get: () => currentRepair },
    galleryRoute: { get: () => currentGalleryRoute },
    maxBlocks: { get: () => currentMaxBlocks },
    maxCardBytes: { get: () => 262144 },
  };
  apply(host.ctx, liveConfig);
  assert.equal(host.sections.length, 1);
  assert.equal(host.tools.length, 1);
  assert.equal(host.routes.length, 3);
  assert.equal(host.events.has('agent/turn-stopping'), true);

  currentPromptMode = 'off';
  currentGalleryRoute = false;
  currentRepair = 'off';
  host.events.get('loader/volatile-update')([['promptMode'], ['galleryRoute'], ['repair']]);
  assert.equal(host.sections.length, 0);
  assert.equal(host.tools.length, 0);
  assert.equal(host.routes.length, 0);
  assert.equal(host.events.has('agent/turn-stopping'), false);

  currentPromptMode = 'plus';
  currentVisualBias = 'proactive';
  currentGalleryRoute = true;
  currentMaxBlocks = 12;
  host.events.get('loader/volatile-update')([['promptMode'], ['visualBias'], ['galleryRoute'], ['maxBlocks']]);
  assert.equal(host.sections.length, 1);
  assert.ok(host.sections[0].text.includes('## Decision rule (proactive)'));
  assert.equal(host.tools.length, 1);
  assert.equal(host.routes.length, 3);
  const health = await (await host.routes[2].resource(new Request('http://localhost/health'))).json();
  assert.equal(health.promptMode, 'plus');
  assert.equal(health.visualBias, 'proactive');
  assert.equal(health.maxBlocks, 12);
  const table = [];
  host.events.get('webserver/index-inject')(table);
  assert.equal(table[0].value.maxBlocks, 12);
  for (const dispose of host.disposers) dispose();
});

test('host apply registers prompt tool routes config injection and one repair followup', async () => {
  const host = harness(snapshotWithInvalidCard());
  apply(host.ctx, Config({}));
  assert.equal(host.sections.length, 1);
  assert.equal(host.tools.length, 1);
  assert.deepEqual(host.routes.map((route) => route.path), [
    '/dsh-genui-gallery/gallery.json',
    '/dsh-genui-gallery/spec.json',
    '/dsh-genui-gallery/health',
  ]);

  const valid = await host.tools[0].execute({
    card: { version: 1, blocks: [{ type: 'text', text: 'ok' }] },
    summary: 'ok',
  });
  const invalid = await host.tools[0].execute({
    card: { version: 1, blocks: [{ type: 'text', text: 42 }] },
    summary: 'invalid',
  });
  assert.equal(valid.ok, true);
  assert.equal(invalid.ok, false);
  assert.deepEqual(host.tools[0].output.presentationMeta({}, invalid), invalid);
  assert.match(host.tools[0].output.render({}, valid)[0].text, /Card rendered/);
  assert.match(host.tools[0].output.render({}, { ...valid, warnings: [{ path: '.id', message: 'missing id' }] })[0].text, /Warnings:/);
  assert.match(host.tools[0].output.render({}, invalid)[0].text, /Card rejected/);

  const table = [];
  host.events.get('webserver/index-inject')(table);
  assert.deepEqual(table[0].value, { maxBlocks: 24, maxCardBytes: 262144 });

  const sent = [];
  const agent = {
    session: { id: 'session-a', header: {} },
    followup: (message) => sent.push(message),
  };
  const stopping = host.events.get('agent/turn-stopping');
  const signal = new AbortController().signal;
  await stopping({ agent, turn: 1, signal });
  await stopping({ agent, turn: 1, signal });
  assert.equal(sent.length, 1);
  assert.equal(sent[0].source.kind, 'genui-repair');
  assert.equal(sent[0].source.form, 'notice');
  assert.ok(sent[0].source.summary.length <= 120);
  assert.match(sent[0].content[0].text, /^\[genui\]/);

  const health = await (await host.routes[2].resource(new Request('http://localhost/health'))).json();
  assert.deepEqual(health, {
    version: 1,
    promptMode: 'standard',
    visualBias: 'balanced',
    blocks: 91,
    gallery: 8,
    maxBlocks: 24,
    maxCardBytes: 262144,
  });
  for (const dispose of host.disposers) dispose();
});

test('off mode keeps only client config injection and never schedules repairs', async () => {
  const host = harness(snapshotWithInvalidCard({ kind: 'genui-repair' }));
  apply(host.ctx, Config({ promptMode: 'off', repair: 'off', galleryRoute: false }));
  assert.equal(host.sections.length, 0);
  assert.equal(host.tools.length, 0);
  assert.equal(host.routes.length, 0);
  assert.equal(host.events.has('agent/turn-stopping'), false);
  const table = [];
  host.events.get('webserver/index-inject')(table);
  assert.equal(table.length, 1);
  for (const dispose of host.disposers) dispose();
});

test('client card state reads are pure and writes evict oldest entries', () => {
  const prefix = 'lru-session::';
  for (let index = 0; index < 100; index += 1) writeCardState(`${prefix}card:${index}`, index, prefix);
  // Pure read must not mutate insertion order.
  assert.equal(readCardState(`${prefix}card:0`, -1), 0);
  // Explicit write refreshes recency.
  writeCardState(`${prefix}card:1`, 11, prefix);
  writeCardState(`${prefix}card:100`, 100, prefix);
  assert.equal(readCardState(`${prefix}card:0`, -1), -1);
  assert.equal(readCardState(`${prefix}card:1`, -1), 11);
  clearCardSession('lru-session');
});

test('client registrations use effects, scope json fallback, cap mermaid size, and clean up on reset/dispose', () => {
  const effects = [];
  const events = new Map();
  const registrations = [];
  const ctx = {
    effect(callback) {
      const dispose = callback();
      effects.push(dispose);
      return dispose;
    },
    get: (name) => (name === 'theme' ? { getTheme: () => ({ active: { colorScheme: 'dark' } }) } : undefined),
    slots: {
      inject: (_name, setup) => setup(),
      register: (definition, component) => {
        registrations.push({ definition, component });
        return () => {};
      },
    },
    on: (name, callback) => {
      events.set(name, callback);
      return () => {};
    },
  };
  ClientPlugin.apply(ctx);
  assert.equal(detectMermaidTheme(), 'dark');
  assert.equal(registrations.length, 5);
  assert.equal(registrations[0].definition.name, 'conversation.chat.markdown.fence');
  assert.equal(registrations[0].definition.key, undefined);
  assert.equal(registrations[1].definition.name, 'tool.call.toolview');
  assert.equal(registrations[1].definition.key, 'render_ui');
  assert.equal(registrations[2].definition.name, 'plugins.row.config');
  assert.equal(registrations[2].definition.key, '@local/dsh-genui-gallery#genui-gallery');
  assert.equal(registrations[3].definition.name, 'conversation.input.dock');
  assert.equal(registrations[3].definition.id, 'genui-gallery/reply-queue');
  assert.equal(registrations[4].definition.name, 'conversation.input.left');
  assert.equal(registrations[4].definition.id, 'genui-gallery/composer-tools');
  assert.equal(effects.length, 10);
  assert.equal(typeof PluginConfigPage({ view: 'summary' }), 'string');
  assert.deepEqual(Object.keys(validatePluginConfigDraft({
    promptMode: 'bad',
    visualBias: 'invalid',
    repair: 'once',
    galleryRoute: true,
    maxBlocks: 99,
    maxCardBytes: 512,
    sectionOrder: -1,
    sectionName: '   ',
  })).sort(), ['maxBlocks', 'maxCardBytes', 'promptMode', 'sectionName', 'sectionOrder', 'visualBias']);
  assert.deepEqual(buildPluginConfigOps(
    { promptMode: 'standard', visualBias: 'balanced', repair: 'once', galleryRoute: true, maxBlocks: 24, maxCardBytes: 262144, sectionOrder: 82, sectionName: 'genui:gallery' },
    { promptMode: 'plus', visualBias: 'proactive', repair: 'once', galleryRoute: false, maxBlocks: 12, maxCardBytes: 262144, sectionOrder: 82, sectionName: 'genui:gallery' },
    new Set(['repair']),
  ), [
    { op: 'set', path: ['promptMode'], value: 'plus' },
    { op: 'set', path: ['visualBias'], value: 'proactive' },
    { op: 'unset', path: ['repair'] },
    { op: 'set', path: ['galleryRoute'], value: false },
    { op: 'set', path: ['maxBlocks'], value: 12 },
  ]);
  const fence = registrations[0].component;
  const child = { type: 'code' };
  const validCard = { version: 1, blocks: [{ type: 'text', text: 'ok' }] };
  const renderFence = (props) => fence(props).type(fence(props).props);
  assert.equal(renderFence({ lang: 'json', code: JSON.stringify(validCard), streaming: false, children: child }).type, GuiCard);
  assert.equal(renderFence({ lang: '', code: JSON.stringify(validCard), streaming: false, children: child }).type, GuiCard);
  assert.equal(renderFence({ lang: 'text', code: JSON.stringify(validCard), streaming: false, children: child }), child);
  assert.equal(renderFence({ lang: 'markdown', code: JSON.stringify(validCard), streaming: false, children: child }), child);
  assert.equal(renderFence({ lang: 'javascript', code: JSON.stringify(validCard), streaming: false, children: child }), child);
  assert.equal(renderFence({ lang: 'json', code: '{"ordinary":true}', streaming: false, children: child }), child);
  assert.equal(renderFence({ lang: 'json', code: JSON.stringify({ version: 1, blocks: [{ type: 'text', text: 42 }] }), streaming: false, children: child }), child);
  assert.equal(renderFence({ lang: 'json', code: JSON.stringify(validCard), streaming: true, children: child }), child);
  assert.equal(renderFence({ lang: 'gui', code: JSON.stringify({ version: 1, blocks: [{ type: 'text', text: 42 }] }), streaming: false, children: child }).type, GuiCard);
  assert.equal(renderFence({ lang: 'mermaid', code: 'flowchart LR\n  A --> B', streaming: true, children: child }), child);
  assert.equal(renderFence({ lang: 'mermaid', code: '   ', streaming: false, children: child }), child);
  const oversizedMermaid = renderFence({ lang: 'mermaid', code: `flowchart LR\n${'A-->B\n'.repeat(4000)}`, streaming: false, children: child });
  assert.equal(oversizedMermaid.type, 'div');
  assert.equal(oversizedMermaid.props.children[0].type.name, 'ErrorPanel');
  const mermaidElement = renderFence({ lang: 'mermaid', code: 'flowchart LR\n  A --> B', streaming: false, children: child });
  assert.equal(mermaidElement.type, 'div');
  assert.equal(mermaidElement.props.children[0].type.name, 'GuiErrorBoundary');
  assert.equal(mermaidElement.props.children[0].props.children[0].props.children[0].type, MermaidDiagram);
  events.get('theme/change')({ active: { colorScheme: 'light' } });
  assert.equal(detectMermaidTheme(), 'light');
  events.get('theme/change')({ active: { colorScheme: 'dark' } });
  assert.equal(detectMermaidTheme(), 'dark');
  const firstCode = { type: 'code', props: { source: 'first' } };
  const secondCode = { type: 'code', props: { source: 'second' } };
  const firstCard = { version: 1, id: 'mixed-first', blocks: [{ type: 'text', text: 'first card' }] };
  const secondCard = { version: 1, id: 'mixed-second', blocks: [{ type: 'text', text: 'second card' }] };
  const mixed = [
    { type: 'text', value: 'before' },
    renderFence({ lang: 'js', code: 'const ok = true;', streaming: false, sessionId: 'turn-1', children: firstCode }),
    { type: 'text', value: 'between' },
    renderFence({ lang: 'gui', code: JSON.stringify(firstCard), streaming: false, sessionId: 'turn-1', children: firstCode }),
    renderFence({ lang: 'json', code: JSON.stringify(secondCard), streaming: false, sessionId: 'turn-2', children: secondCode }),
    renderFence({ lang: 'bash', code: 'echo ok', streaming: false, sessionId: 'turn-2', children: secondCode }),
    { type: 'text', value: 'after' },
  ];
  assert.equal(mixed[0].value, 'before');
  assert.equal(mixed[1], firstCode);
  assert.equal(mixed[2].value, 'between');
  assert.equal(mixed[3].type, GuiCard);
  assert.equal(JSON.parse(mixed[3].props.code).id, 'mixed-first');
  assert.equal(mixed[4].type, GuiCard);
  assert.equal(mixed[4].props.validatedCard.id, 'mixed-second');
  assert.equal(mixed[5], secondCode);
  assert.equal(mixed[6].value, 'after');
  writeCardState('effect-session::card:stable', 'value', 'effect-session::');
  enqueueReply('effect-session', { kind: 'comment', label: '步骤 1', text: '先做快照' });
  assert.equal(readSessionQueue('effect-session').length, 1);
  events.get('connection/reset')();
  assert.equal(readCardState('effect-session::card:stable', null), null);
  assert.equal(readSessionQueue('effect-session').length, 0);
  for (const dispose of effects) dispose();
  assert.equal(detectMermaidTheme(), 'light');
});

test('reply queue collects multi-item choices, comments, and Other text and formats cleanly', () => {
  clearSessionQueue('q-session');
  const first = enqueueReply('q-session', { kind: 'choice', label: '方案', text: '原地灰度升级' });
  enqueueReply('q-session', { kind: 'comment', label: '步骤 2', text: '放量间隔改成 15 分钟' });
  enqueueReply('q-session', { kind: 'other', text: '需提前通知值班 SRE' });
  const queued = readSessionQueue('q-session');
  assert.equal(queued.length, 3);
  const formatted = formatQueuedReplies(queued);
  assert.ok(formatted.includes('[方案] 原地灰度升级'));
  assert.ok(formatted.includes('[批注 · 步骤 2] 放量间隔改成 15 分钟'));
  assert.ok(formatted.includes('[补充说明] 需提前通知值班 SRE'));
  removeQueuedReply('q-session', first.id);
  assert.equal(readSessionQueue('q-session').length, 2);
  clearSessionQueue('q-session');
  assert.equal(readSessionQueue('q-session').length, 0);
  assert.equal(typeof GenuiGalleryContent, 'function');
});

test('mermaid sanitizer blocks directive injection, CSS escapes/functions, SMIL, and external attributes', async () => {
  assert.equal(isSafeMermaidHref('#arrow-head'), true);
  assert.equal(isSafeMermaidHref(''), true);
  assert.equal(isSafeMermaidHref('javascript:alert(1)'), false);
  assert.equal(isSafeMermaidHref('https://evil.example/x'), false);
  assert.equal(stripUnsafeMermaidDirectives('%%{init: {"themeCSS": "svg { background: url(https://evil.example/x); }"}}%%\nflowchart LR\nA-->B').trim(), 'flowchart LR\nA-->B');

  const css = sanitizeMermaidCss([
    '@import url("https://evil.example/a;b.css");',
    '.a { marker-end: url(#arrow); background: url("https://evil.example/a\'b)c"); }',
    '.b { background-image: image-set("https://evil.example/a.png" 1x); }',
    '.c { background: \\75 rl(https://evil.example/escaped.png); }',
  ].join(' '));
  assert.ok(!css.includes('@import'));
  assert.ok(css.includes('url(#arrow)'));
  assert.ok(!css.includes('evil.example'));
  assert.ok(!css.includes('image-set'));

  const makeEl = (tag, attrs = {}, children = []) => {
    const attrMap = new Map(Object.entries(attrs));
    const el = {
      nodeType: 1,
      localName: tag,
      tagName: tag,
      textContent: '',
      childNodes: children,
      removed: false,
      get attributes() {
        return [...attrMap.entries()].map(([name, value]) => ({ name, localName: name.split(':').pop(), value }));
      },
      removeAttribute(name) { attrMap.delete(name); },
      setAttribute(name, value) { attrMap.set(name, value); },
      getAttribute(name) { return attrMap.get(name); },
      remove() { this.removed = true; },
    };
    return el;
  };
  const badScript = makeEl('script');
  const badSet = makeEl('set', { attributeName: 'href', to: 'javascript:alert(1)' });
  const badAnimate = makeEl('animate', { attributeName: 'fill' });
  const linkNode = makeEl('a', { 'x:href': 'javascript:alert(1)', onclick: 'alert(1)', srcset: 'https://evil.example/x.png 1x' });
  const safeUse = makeEl('use', {
    href: '#marker-1',
    'marker-end': 'url(#arrow)',
    filter: 'url(https://evil.example/filter.svg#f)',
    style: 'fill:url(#grad);background:url(https://evil.example/x)',
  });
  const rootSvg = makeEl('svg', { onload: 'alert(1)', filter: 'url(https://evil.example/root)' }, [badScript, badSet, badAnimate, linkNode, safeUse]);
  sanitizeMermaidSvgElement(rootSvg);
  assert.equal(badScript.removed, true);
  assert.equal(badSet.removed, true);
  assert.equal(badAnimate.removed, true);
  assert.equal(rootSvg.getAttribute('onload'), undefined);
  assert.equal(rootSvg.getAttribute('filter'), 'none');
  assert.equal(linkNode.getAttribute('x:href'), undefined);
  assert.equal(linkNode.getAttribute('onclick'), undefined);
  assert.equal(linkNode.getAttribute('srcset'), undefined);
  assert.equal(safeUse.getAttribute('href'), '#marker-1');
  assert.equal(safeUse.getAttribute('marker-end'), 'url(#arrow)');
  assert.equal(safeUse.getAttribute('filter'), 'none');
  assert.ok(safeUse.getAttribute('style').includes('url(#grad)'));
  assert.ok(!safeUse.getAttribute('style').includes('evil.example'));

  const calls = [];
  setMermaidLoader(async () => ({
    default: {
      initialize(opts) { calls.push(['init', opts]); },
      async render(id, code) {
        calls.push(['render', id, code]);
        return { svg: `<svg id="${id}"></svg>` };
      },
    },
  }));
  const lightSvg = await renderMermaidSvg('%%{init: {"themeCSS":"body{}"}}%%\nflowchart LR\nA-->B', 'light');
  const darkSvg = await renderMermaidSvg('flowchart LR\nA-->C', 'dark');
  assert.match(lightSvg, /^<svg id="dsh-genui-mermaid-/);
  assert.match(darkSvg, /^<svg id="dsh-genui-mermaid-/);
  assert.equal(calls[0][1].theme, 'default');
  assert.equal(calls[0][1].securityLevel, 'strict');
  assert.equal(calls[0][1].suppressErrorRendering, true);
  assert.equal(calls[0][1].htmlLabels, false);
  assert.equal(calls[0][1].flowchart.htmlLabels, undefined);
  assert.ok(calls[0][1].secure.includes('themeCSS'));
  assert.equal(calls[1][2], 'flowchart LR\nA-->B');
  assert.equal(calls[2][1].theme, 'dark');
  await assert.rejects(() => renderMermaidSvg('   ', 'light'), /empty/);
  await assert.rejects(() => renderMermaidSvg('a'.repeat(20001), 'light'), /exceeds 20000/);
  setMermaidLoader(null);
});

test('client warnings announce updates and every toolview phase has an error boundary with source code', () => {
  const warnings = WarningsPanel({ warnings: [{ path: '$.id', message: 'Missing id' }] });
  assert.equal(warnings.props.role, 'status');
  assert.equal(warnings.props['aria-live'], 'polite');
  const block = { args: { value: (name) => (name === 'card' ? { version: 1, blocks: [] } : undefined) } };
  for (const phase of ['start', 'preparing', 'result']) {
    const row = RenderUiRow({ phase, callId: `call-${phase}`, block });
    assert.equal(row.type.name, 'GuiErrorBoundary');
    assert.match(row.props.code, /"version": 1/);
    assert.equal(row.props.children[0].type.name, 'RenderUiRowContent');
  }
});

test('key-value columns and table alignment use static classes instead of model-derived styles', () => {
  for (const columns of [1, 2, 3, 4]) {
    const element = KvRenderer({ block: { type: 'kv', columns, items: [{ k: 'A', v: 1 }] } });
    assert.equal(element.props.className, `dsh-genui-kv dsh-genui-kv-columns-${columns}`);
    assert.equal(element.props.style, undefined);
  }
  const table = TableRenderer({
    block: { type: 'table', columns: [{ key: 'n', title: 'N', format: 'integer' }], rows: [{ n: 1 }] },
    ctx: { useCardState: () => [null, () => {}] },
  });
  const cells = [];
  const visit = (node) => {
    if (Array.isArray(node)) return node.forEach(visit);
    if (!node || typeof node !== 'object') return;
    if (node.type === 'th' || node.type === 'td') cells.push(node);
    visit(node.props?.children);
  };
  visit(table);
  assert.equal(cells.length, 2);
  for (const cell of cells) assert.equal(cell.props.style, undefined);
  assert.equal(cells[0].props.className, 'dsh-genui-table-align-right');
  assert.equal(cells[1].props.className, 'dsh-genui-table-align-right dsh-genui-numeric');
});
