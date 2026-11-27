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

const rendererFiles = ['primitives.js', 'chart.js', 'table.js', 'form.js', 'index.js'];
const renderers = (await Promise.all(rendererFiles.map((file) => read(`renderers/${file}`)))).map(stripExports).join('\n\n');
const dsl = await inlineDsl();
const styles = JSON.stringify(await read('styles.css'));
const client = stripExports(await read('client.source.js'))
  .replace("const GENUI_STYLES = '';", `const GENUI_STYLES = ${styles};`);

if (!client.includes(`const GENUI_STYLES = ${styles};`)) throw new Error('client style placeholder was not replaced');

const output = `window.__ModuleLoader__.load({
  id: '@local/dsh-genui-gallery',
  factory(require) {
    const React = require('react');
${dsl}

${renderers}

${client}
    return { ...ClientPlugin, GuiCard, RenderUiRow, clearCardSession };
  },
});
`;

await fs.writeFile(path.join(root, 'client.js'), output);

let loaded;
runInNewContext(output, {
  TextEncoder,
  window: { __ModuleLoader__: { load: (definition) => { loaded = definition; } } },
});
if (loaded?.id !== '@local/dsh-genui-gallery') throw new Error('client module id mismatch');
class Component {
  constructor(props) {
    this.props = props;
  }
}
const React = { Component, createElement: (type, props, ...children) => ({ type, props: { ...props, children } }) };
const plugin = loaded.factory(() => React);
const registrations = [];
const cleanup = plugin.apply({
  slots: {
    inject: (_name, setup) => setup(),
    register: (definition, component) => {
      registrations.push({ definition, component });
      return () => {};
    },
  },
  on: () => () => {},
});
if (registrations.length !== 2 || registrations[0].definition.key !== 'gui' || registrations[1].definition.key !== 'render_ui') {
  throw new Error('client slot registration smoke test failed');
}
for (const { definition } of registrations) {
  const injected = definition.inject('session-smoke');
  if (injected?.sessionId !== 'session-smoke') throw new Error('client session injection smoke test failed');
}
cleanup();
process.stdout.write(`Built client.js (${Buffer.byteLength(output)} bytes)\n`);
