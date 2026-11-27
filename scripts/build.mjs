import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (relative) => fs.readFile(path.join(root, relative), 'utf8');

function exportedNames(source) {
  return [...source.matchAll(/\bexport\s+(?:const|let|function|class)\s+(\w+)/g)].map((match) => match[1]);
}

function stripExports(source) {
  return source.replace(/\bexport\s+(?=(?:const|let|function|class)\b)/g, '');
}

async function inlineDsl() {
  const source = await read('lib/dsl.js');
  const names = exportedNames(source);
  const imports = [...source.matchAll(/import\s+(\w+)\s+from\s+'([^']+\.json)'\s+with\s*\{\s*type:\s*'json'\s*\};/g)];
  const replacements = await Promise.all(imports.map(async (match) => {
    const jsonPath = fileURLToPath(new URL(match[2], pathToFileURL(path.join(root, 'lib/dsl.js'))));
    const value = JSON.parse(await fs.readFile(jsonPath, 'utf8'));
    return [match[0], `const ${match[1]} = ${JSON.stringify(value)};`];
  }));
  let body = source;
  for (const [from, to] of replacements) body = body.replace(from, to);
  if (/\bimport\s/.test(body)) throw new Error('lib/dsl.js contains an unsupported import');
  return `const DSL = (() => {\n${stripExports(body)}\nreturn { ${names.join(', ')} };\n})();`;
}

const rendererFiles = ['primitives.js', 'chart.js', 'table.js', 'form.js', 'mermaid.js', 'settings.js', 'index.js'];
const renderers = (await Promise.all(rendererFiles.map((file) => read(`renderers/${file}`)))).map(stripExports).join('\n\n');
const dsl = await inlineDsl();
const styles = JSON.stringify(await read('styles.css'));
const client = stripExports(await read('client.source.js'))
  .replace("const GENUI_STYLES = '';", `const GENUI_STYLES = ${styles};`);

if (!client.includes(`const GENUI_STYLES = ${styles};`)) throw new Error('client style placeholder was not replaced');

const mermaidSource = await read('node_modules/mermaid/dist/mermaid.min.js');
const mermaidChunk = `window.__ModuleLoader__.load({
  id: '@local/dsh-genui-gallery',
  chunk: 'client.mermaid.js',
  factory() {
    "use strict";
    var prevNm = globalThis.__esbuild_esm_mermaid_nm;
    var hadPrevNm = Object.prototype.hasOwnProperty.call(globalThis, '__esbuild_esm_mermaid_nm');
    var prevMermaid = globalThis.mermaid;
    var hadPrevMermaid = Object.prototype.hasOwnProperty.call(globalThis, 'mermaid');
    var __esbuild_esm_mermaid_nm = {};
    globalThis.__esbuild_esm_mermaid_nm = __esbuild_esm_mermaid_nm;
    try {
${mermaidSource}
      var api = (__esbuild_esm_mermaid_nm.mermaid && (__esbuild_esm_mermaid_nm.mermaid.default || __esbuild_esm_mermaid_nm.mermaid)) || globalThis.mermaid;
      if (api && typeof api === 'object') api.startOnLoad = false;
      return { default: api, mermaid: api };
    } finally {
      if (hadPrevNm) globalThis.__esbuild_esm_mermaid_nm = prevNm;
      else delete globalThis.__esbuild_esm_mermaid_nm;
      if (hadPrevMermaid) globalThis.mermaid = prevMermaid;
      else delete globalThis.mermaid;
    }
  },
});
`;

const output = `window.__ModuleLoader__.load({
  id: '@local/dsh-genui-gallery',
  factory(require) {
    const React = require('react');
${dsl}

${renderers}

    setMermaidLoader(typeof require.async === 'function' ? () => require.async('./client.mermaid.js') : null);
${client}
    return { ...ClientPlugin, GuiCard, RenderUiRow, MermaidDiagram, PluginConfigPage, clearCardSession, clearAllCardStates };
  },
});
`;

// Write sibling chunks before client.js so client.js's mtime/rev always reflects chunk rebuilds.
await fs.writeFile(path.join(root, 'client.mermaid.js'), mermaidChunk);
await fs.writeFile(path.join(root, 'client.js'), output);

let loaded;
runInNewContext(output, {
  TextEncoder,
  window: { __ModuleLoader__: { load: (definition) => { loaded = definition; } } },
});
if (loaded?.id !== '@local/dsh-genui-gallery') throw new Error('client module id mismatch');
let loadedChunk;
const chunkSandbox = {
  console,
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval,
  queueMicrotask,
  URL,
  URLSearchParams,
  TextEncoder,
  TextDecoder,
  navigator: { userAgent: 'Mozilla/5.0' },
  document: {
    createElement: () => ({ style: {}, setAttribute() {}, appendChild() {}, getContext: () => null }),
    createElementNS: () => ({ style: {}, setAttribute() {}, appendChild() {} }),
    head: { appendChild() {} },
    body: { appendChild() {} },
    querySelectorAll: () => [],
    addEventListener() {},
  },
  location: { href: 'http://localhost/', protocol: 'http:', host: 'localhost', hostname: 'localhost', pathname: '/' },
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
  addEventListener() {},
  removeEventListener() {},
  DOMParser: class {},
  Element: class {},
  HTMLElement: class {},
  SVGElement: class {},
  Node: { ELEMENT_NODE: 1 },
  performance: globalThis.performance,
  crypto: globalThis.crypto,
  structuredClone: globalThis.structuredClone,
  atob: globalThis.atob,
  btoa: globalThis.btoa,
  fetch: globalThis.fetch,
};
chunkSandbox.window = chunkSandbox;
chunkSandbox.self = chunkSandbox;
chunkSandbox.globalThis = chunkSandbox;
chunkSandbox.__ModuleLoader__ = { load: (definition) => { loadedChunk = definition; } };
runInNewContext(mermaidChunk, chunkSandbox);
if (loadedChunk?.id !== '@local/dsh-genui-gallery' || loadedChunk?.chunk !== 'client.mermaid.js' || typeof loadedChunk?.factory !== 'function') {
  throw new Error('client.mermaid.js chunk registration smoke test failed');
}
const chunkExports = loadedChunk.factory();
if (typeof chunkExports?.default?.initialize !== 'function'
  || typeof chunkExports?.default?.render !== 'function'
  || chunkExports.default.startOnLoad !== false) {
  throw new Error('client.mermaid.js factory export smoke test failed');
}
if ('mermaid' in chunkSandbox || '__esbuild_esm_mermaid_nm' in chunkSandbox) {
  throw new Error('client.mermaid.js leaked globals onto globalThis');
}
class Component {
  constructor(props) {
    this.props = props;
  }
}
const React = { Component, createElement: (type, props, ...children) => ({ type, props: { ...props, children } }) };
const mockRequire = () => React;
mockRequire.async = async () => ({ default: {} });
const plugin = loaded.factory(mockRequire);
const registrations = [];
const effects = [];
plugin.apply({
  effect(callback) {
    const dispose = callback();
    effects.push(dispose);
    return dispose;
  },
  slots: {
    inject: (_name, setup) => setup(),
    register: (definition, component) => {
      registrations.push({ definition, component });
      return () => {};
    },
  },
  on: () => () => {},
});
if (registrations.length !== 3
  || registrations[0].definition.name !== 'conversation.chat.markdown.fence'
  || registrations[0].definition.key !== undefined
  || registrations[1].definition.name !== 'tool.call.toolview'
  || registrations[1].definition.key !== 'render_ui'
  || registrations[2].definition.name !== 'plugins.row.config'
  || registrations[2].definition.key !== '@local/dsh-genui-gallery#genui-gallery') {
  throw new Error('client slot registration smoke test failed');
}
for (const { definition } of registrations.slice(0, 2)) {
  const injected = definition.inject('session-smoke');
  if (injected?.sessionId !== 'session-smoke') throw new Error('client session injection smoke test failed');
}
if (effects.length !== 8) throw new Error('client effect registration smoke test failed');
for (const dispose of effects) dispose();
process.stdout.write(`Built client.js (${Buffer.byteLength(output)} bytes) + client.mermaid.js (${Buffer.byteLength(mermaidChunk)} bytes)\n`);
