import test from 'node:test';
import assert from 'node:assert/strict';
import * as DSL from '../lib/dsl.js';
import * as FORMULA from '../lib/formula.js';
import { BLOCK_CATALOG_ENTRIES } from '../lib/catalog-spec.js';

let idSeq = 0;
class Component {
  constructor(props) {
    this.props = props;
    this.state = {};
  }
  setState(update) {
    this.state = { ...this.state, ...(typeof update === 'function' ? update(this.state) : update) };
  }
}

globalThis.React = {
  Component,
  createElement: (type, props, ...children) => ({
    type,
    props: children.length ? { ...(props || {}), children } : { ...(props || {}) },
  }),
  useId: () => `:r${++idSeq}:`,
  useState: (initial) => [typeof initial === 'function' ? initial() : initial, () => {}],
  useMemo: (fn) => fn(),
  useCallback: (fn) => fn,
  useRef: (initial) => ({ current: initial }),
  useEffect: () => {},
  useSyncExternalStore: (_sub, snap) => snap(),
};
globalThis.DSL = DSL;
globalThis.FORMULA = FORMULA;
globalThis.runtimeConfig = { maxBlocks: 24, maxCardBytes: 262144 };

// Load all renderer modules onto globalThis to match the built client.js closure
const rendererModules = [
  await import('../renderers/collector.js'),
  await import('../renderers/primitives.js'),
  await import('../renderers/chart.js'),
  await import('../renderers/table.js'),
  await import('../renderers/form.js'),
  await import('../renderers/mermaid.js'),
  await import('../renderers/layout.js'),
  await import('../renderers/content.js'),
  await import('../renderers/data.js'),
  await import('../renderers/media.js'),
  await import('../renderers/inputs.js'),
  await import('../renderers/widgets.js'),
  await import('../renderers/project.js'),
  await import('../renderers/dev.js'),
  await import('../renderers/manage.js'),
  await import('../renderers/evidence.js'),
  await import('../renderers/gallery-panel.js'),
  await import('../renderers/settings.js'),
];
for (const mod of rendererModules) {
  for (const [key, val] of Object.entries(mod)) {
    globalThis[key] = val;
  }
}
const { blockRenderers } = await import('../renderers/index.js');
globalThis.blockRenderers = blockRenderers;
const { GuiCard, RenderUiRow, clearAllCardStates } = await import('../client.source.js');
globalThis.GuiCard = GuiCard;

function walkTree(node, visit) {
  if (!node) return;
  if (Array.isArray(node)) {
    node.forEach((child) => walkTree(child, visit));
    return;
  }
  if (typeof node !== 'object') return;
  visit(node);
  if (typeof node.type === 'function') {
    if (node.type.prototype && typeof node.type.prototype.render === 'function') {
      const instance = new node.type(node.props || {});
      walkTree(instance.render(), visit);
    } else {
      walkTree(node.type(node.props || {}), visit);
    }
    return;
  }
  walkTree(node.props?.children, visit);
}

function makeCtx(overrides = {}) {
  const vars = { seats: 10, replicas: 3, plan: 'Pro', ha: true, monthlyCost: 725, slaScore: 99.9, ...(overrides.cardVars || {}) };
  const actions = [];
  const ctx = {
    sessionId: 'cov-session',
    stateKey: 'cov-session::card:test',
    disabled: false,
    disabledReason: '',
    cardVars: vars,
    actions,
    setCardVar: (k, v) => { vars[k] = v; },
    evalExpr: (expr) => FORMULA.safeEvaluateFormula(expr, vars, ''),
    interpolate: (str) => FORMULA.interpolateTemplate(str, vars),
    runAction: (text, mode, meta) => actions.push({ text, mode, meta }),
    useCardState: (_name, initial) => [typeof initial === 'function' ? initial() : initial, () => {}],
    renderBlocks: (blocks, scope = 'nested', depth = 2) => (blocks || []).map((child, idx) => {
      const Renderer = blockRenderers[child.type];
      return Renderer ? globalThis.React.createElement(Renderer, { key: `${scope}-${idx}`, block: child, ctx }) : null;
    }),
    ...overrides,
  };
  return ctx;
}

test('all 91 registered block renderers execute cleanly in Node with zero runtime errors', () => {
  assert.equal(Object.keys(blockRenderers).length, 91);
  for (const entry of BLOCK_CATALOG_ENTRIES) {
    const Renderer = blockRenderers[entry.type];
    assert.equal(typeof Renderer, 'function', `Missing renderer for ${entry.type}`);
    const ctx = makeCtx();
    const element = Renderer({ block: entry.example, ctx });
    assert.ok(element && typeof element === 'object', `Renderer ${entry.type} returned non-element`);
    let nodes = 0;
    walkTree(element, () => { nodes += 1; });
    assert.ok(nodes >= 1, `Renderer ${entry.type} produced empty tree`);
  }
});

test('ChartRenderer covers all 9 chart variants including stacked/grouped bars and special polar/radar/funnel/heatmap', () => {
  const { ChartRenderer } = globalThis;
  const variants = [
    { variant: 'line', smooth: true, series: [{ name: 'A', points: [{ x: 0, y: 1 }, { x: 1, y: 5 }, { x: 2, y: 3 }] }] },
    { variant: 'line', smooth: false, series: [{ name: 'Single', points: [{ x: 'P1', y: 4 }] }] },
    { variant: 'area', series: [{ name: 'A', points: [{ x: 'Jan', y: 10 }, { x: 'Feb', y: 20 }] }] },
    { variant: 'bar', stacked: false, series: [{ name: 'A', points: [{ x: 'Q1', y: 10 }, { x: 'Q2', y: 20 }] }, { name: 'B', points: [{ x: 'Q1', y: 5 }, { x: 'Q2', y: 15 }] }] },
    { variant: 'bar', stacked: true, series: [{ name: 'A', points: [{ x: 'Q1', y: 10 }, { x: 'Q2', y: -4 }] }, { name: 'B', points: [{ x: 'Q1', y: 5 }, { x: 'Q2', y: 8 }] }] },
    { variant: 'scatter', series: [{ name: 'Pts', points: [{ x: 1, y: 2 }, { x: 3, y: 4 }, { x: 5, y: 1 }] }] },
    { variant: 'pie', series: [{ name: 'Share', points: [{ x: 'A', y: 40 }, { x: 'B', y: 60 }] }] },
    { variant: 'donut', series: [{ name: 'Share', points: [{ x: 'A', y: 30 }, { x: 'B', y: 70 }] }] },
    { variant: 'radar', series: [{ name: 'Score', points: [{ x: 'S1', y: 8 }, { x: 'S2', y: 6 }, { x: 'S3', y: 9 }, { x: 'S4', y: 7 }] }] },
    { variant: 'funnel', series: [{ name: 'Conv', points: [{ x: 'Visit', y: 1000 }, { x: 'Trial', y: 300 }, { x: 'Paid', y: 90 }] }] },
    { variant: 'heatmap', series: [{ name: 'Mon', points: [{ x: 'AM', y: 2 }, { x: 'PM', y: 8 }] }, { name: 'Tue', points: [{ x: 'AM', y: 5 }, { x: 'PM', y: 1 }] }] },
  ];
  for (const spec of variants) {
    const el = ChartRenderer({ block: { type: 'chart', ...spec } });
    let svgCount = 0;
    walkTree(el, (n) => { if (n.type === 'svg') svgCount += 1; });
    assert.equal(svgCount, 1, `Expected 1 svg for variant ${spec.variant}`);
  }
});

test('FormRenderer, ButtonsRenderer, TableRenderer, and Primitives exercise interactive branches', () => {
  const { FormRenderer, ButtonsRenderer, TableRenderer, ListRenderer, TimelineRenderer, StatsRenderer, TextRenderer, CalloutRenderer, ProgressRenderer, DividerRenderer, CodeRenderer } = globalThis;
  const ctx = makeCtx();
  const formBlock = {
    type: 'form',
    fields: [
      { key: 'svc', label: '服务', kind: 'text', value: 'pay' },
      { key: 'desc', label: '说明', kind: 'textarea', value: 'hi' },
      { key: 'env', label: '环境', kind: 'select', options: ['prod', 'staging'], value: 'prod' },
      { key: 'qps', label: 'QPS', kind: 'slider', min: 10, max: 100, step: 10, value: 40, unit: 'req/s' },
      { key: 'nodes', label: '节点', kind: 'number', value: 3 },
      { key: 'date', label: '日期', kind: 'date', value: '2026-11-28' },
      { key: 'dry', label: '演练', kind: 'checkbox', value: true },
    ],
    computed: [{ label: '总吞吐', expr: 'qps * nodes', suffix: ' req/s', hint: '本地计算' }],
    submitPrompt: '提交压测配置',
    mode: 'queue',
  };
  const formEl = FormRenderer({ block: formBlock, ctx });
  formEl.props.onSubmit({ preventDefault() {} });
  assert.equal(ctx.actions.length, 1);
  assert.ok(ctx.actions[0].text.includes('总吞吐: 120 req/s'));

  const buttonsEl = ButtonsRenderer({
    block: { type: 'buttons', allowOther: true, mode: 'queue', items: [{ label: '选 ${plan}', prompt: '采用 ${plan}', tone: 'info', hint: '提示' }] },
    ctx,
  });
  let buttonClicks = 0;
  walkTree(buttonsEl, (n) => {
    if (n.type === 'button' && typeof n.props?.onClick === 'function' && n.props.title === '提示') {
      n.props.onClick();
      buttonClicks += 1;
    }
  });
  assert.equal(buttonClicks, 1);
  assert.equal(ctx.actions.at(-1).text, '采用 Pro');

  const sortedCtx = makeCtx({ useCardState: () => [{ key: 'rate', dir: 'desc' }, () => {}] });
  const tableEl = TableRenderer({
    block: {
      type: 'table',
      sortable: true,
      commentable: true,
      caption: '指标表',
      maxRows: 2,
      columns: [
        { key: 'name', title: '服务' },
        { key: 'rate', title: '成功率', format: 'percent' },
        { key: 'cnt', title: '数量', format: 'integer' },
        { key: 'at', title: '日期', format: 'date' },
      ],
      rows: [
        { name: 'A', rate: 0.99, cnt: 1200, at: '2026-11-27' },
        { name: 'B', rate: 0.95, cnt: 800, at: '2026-11-28' },
        { name: 'C', rate: null, cnt: '', at: '2026-11-29' },
      ],
    },
    ctx: sortedCtx,
  });
  let commentButtons = 0;
  walkTree(tableEl, (n) => {
    if (n.type === 'button' && n.props?.className === 'dsh-genui-inline-chip') commentButtons += 1;
  });
  assert.equal(commentButtons, 2);

  walkTree(TextRenderer({ block: { type: 'text', text: 'Plan: ${plan}', strong: true, tone: 'info' }, ctx }), () => {});
  walkTree(CalloutRenderer({ block: { type: 'callout', title: '标题', text: '费用 ${monthlyCost}', tone: 'warn' }, ctx }), () => {});
  walkTree(StatsRenderer({ block: { type: 'stats', items: [{ label: 'Cost', expr: 'monthlyCost', delta: '+1%', hint: 'h' }, { label: 'Plan', value: '${plan}' }] }, ctx }), () => {});
  walkTree(ListRenderer({ block: { type: 'list', ordered: true, commentable: true, items: ['A', { text: 'B', hint: 'h' }] }, ctx }), () => {});
  walkTree(TimelineRenderer({ block: { type: 'timeline', commentable: true, items: [{ label: 'L1', at: 'Now', text: 'T', tone: 'success' }] }, ctx }), () => {});
  walkTree(ProgressRenderer({ block: { type: 'progress', items: [{ label: 'P', value: 50, max: 100, tone: 'info' }] }, ctx }), () => {});
  walkTree(DividerRenderer({ block: { type: 'divider', label: 'D' }, ctx }), () => {});
  walkTree(CodeRenderer({ block: { type: 'code', language: 'js', caption: 'c', text: '1+1' }, ctx }), () => {});
});

test('GuiCard, RenderUiRow, ReplyQueueDock, ComposerGenuiControls, GalleryPanel, and PluginConfigPage render all states', () => {
  const {
    ReplyQueueDock,
    ComposerGenuiControls,
    GenuiGalleryContent,
    GenuiGalleryPortal,
    openGenuiGallery,
    closeGenuiGallery,
    enqueueReply,
    clearSessionQueue,
    PluginConfigPage,
  } = globalThis;

  const inserted = [];
  let submitted = 0;
  const inputActions = {
    captureInsertion: () => ({ start: 0, end: 0 }),
    insertText: (text) => { inserted.push(text); return true; },
    submit: () => { submitted += 1; },
  };
  const useInput = (sel) => sel({ phase: 'plain', draft: '', attachmentIds: [] });
  const sharedProps = { sessionId: 'ui-cov', inputActions, useInput };

  // GuiCard across valid (calculator), invalid JSON, invalid schema, streaming partial, streaming card, prevalidated
  const calcJson = JSON.stringify(DSL.galleryCards.find((c) => c.id === 'gallery-calculator'));
  walkTree(GuiCard({ ...sharedProps, code: calcJson, streaming: false }), () => {});
  walkTree(GuiCard({ ...sharedProps, code: '{bad json', streaming: false }), () => {});
  walkTree(GuiCard({ ...sharedProps, code: JSON.stringify({ version: 1, blocks: [{ type: 'text', text: 123 }] }), streaming: false }), () => {});
  walkTree(GuiCard({ ...sharedProps, code: '{"version":1,"title":"Loading","blocks":[', streaming: true }), () => {});
  walkTree(GuiCard({ ...sharedProps, code: calcJson, streaming: true }), () => {});
  walkTree(GuiCard({ ...sharedProps, validatedCard: DSL.galleryCards[0], validatedWarnings: [{ path: '.id', message: 'hint' }], streaming: false }), () => {});

  // RenderUiRow error & success
  const okBlock = { args: { value: () => DSL.galleryCards[0], text: () => 'Summary' }, meta: { ok: true } };
  const errBlock = { args: { value: () => ({}), text: () => '' }, isError: true, meta: { ok: false, errors: [{ path: '$', message: 'bad' }] } };
  walkTree(RenderUiRow({ ...sharedProps, phase: 'result', callId: 'c1', block: okBlock }), () => {});
  walkTree(RenderUiRow({ ...sharedProps, phase: 'result', callId: 'c2', block: errBlock }), () => {});

  // ReplyQueueDock empty -> populated -> flush draft + send
  clearSessionQueue('ui-cov');
  assert.equal(ReplyQueueDock(sharedProps), null);
  enqueueReply('ui-cov', { kind: 'choice', label: 'A', text: 'Pick A' });
  enqueueReply('ui-cov', { kind: 'comment', label: 'B', text: 'Fix B' });
  const dockEl = ReplyQueueDock(sharedProps);
  assert.ok(dockEl);
  walkTree(dockEl, (n) => {
    if (n.type === 'button' && n.props?.children?.[0] === '立即发送') n.props.onClick();
  });
  assert.equal(inserted.length, 1);
  assert.equal(submitted, 1);

  // ComposerGenuiControls + GalleryPanel across all 3 tabs + Portal open/close
  walkTree(ComposerGenuiControls(sharedProps), () => {});
  for (const tab of ['gallery', 'catalog', 'playground']) {
    walkTree(GenuiGalleryContent({ props: sharedProps, onClose: () => {}, initialTab: tab }), () => {});
  }
  openGenuiGallery({ tab: 'playground', code: calcJson });
  assert.ok(GenuiGalleryPortal(sharedProps));
  closeGenuiGallery();
  assert.equal(GenuiGalleryPortal(sharedProps), null);

  // PluginConfigPage across unavailable, loading, ready (writable & readonly)
  walkTree(PluginConfigPage({ view: 'page', form: { state: { status: 'unavailable' } } }), () => {});
  walkTree(PluginConfigPage({ view: 'page', form: { state: { status: 'loading' } } }), () => {});
  walkTree(PluginConfigPage({
    view: 'page',
    form: {
      state: {
        status: 'ready',
        revision: 1,
        writable: true,
        value: { promptMode: 'standard', visualBias: 'balanced', repair: 'once', galleryRoute: true, maxBlocks: 24, maxCardBytes: 262144, sectionOrder: 82, sectionName: 'genui:gallery' },
        base: { promptMode: 'standard', visualBias: 'balanced', repair: 'once', galleryRoute: true, maxBlocks: 24, maxCardBytes: 262144, sectionOrder: 82, sectionName: 'genui:gallery' },
        user: { visualBias: 'proactive' },
      },
      mutate: async () => true,
    },
  }), () => {});

  clearAllCardStates();
  clearSessionQueue('ui-cov');
});
