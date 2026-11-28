import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import schema from '../dsl.schema.json' with { type: 'json' };
import { BLOCK_CATALOG_ENTRIES, BLOCK_GROUPS, buildDslSchema, canonicalizeBlockType } from '../lib/catalog-spec.js';
import {
  CORE_PROMPT_BLOCKS,
  DEFAULT_MAX_CARD_BYTES,
  DSL_VERSION,
  evaluateFormula,
  galleryCards,
  getBlockCatalog,
  getBlockExample,
  getSpec,
  interpolateTemplate,
  normalizeCard,
  parseCard,
  parseCardStream,
  promptText,
  safeEvaluateFormula,
  validateCard,
  validateCardInput,
  validateSchemaValue,
} from '../lib/dsl.js';
import { createRepairLedger, extractClosedGuiFences, planTurnRepair } from '../lib/repair.js';
import { getChartYDomain, niceScale, niceTicks } from '../renderers/chart.js';

const examples = Object.fromEntries(BLOCK_CATALOG_ENTRIES.map((entry) => [entry.type, entry.example]));

function card(block, extra = {}) {
  return { version: 1, blocks: [block], ...extra };
}

function feed(code, options = {}) {
  let state;
  let result;
  for (let end = 1; end <= code.length; end += 1) {
    result = parseCardStream(code.slice(0, end), state, options);
    state = result.state;
  }
  return result;
}

test('schema is a version 1 contract with the complete 91-block 10-group catalog', () => {
  assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.equal(schema.properties.version.const, DSL_VERSION);
  assert.deepEqual(schema, buildDslSchema());
  assert.equal(BLOCK_GROUPS.length, 10);
  assert.equal(schema.$defs.block.oneOf.length, 91);
  assert.equal(getBlockCatalog().length, 91);
  assert.equal(getSpec().blockCount, 91);
  assert.deepEqual(getBlockCatalog().map((block) => block.type).sort(), Object.keys(examples).sort());
  for (const block of getBlockCatalog()) {
    const definition = schema.$defs[block.type];
    assert.ok(BLOCK_GROUPS.includes(block.group), block.type);
    assert.deepEqual(block.required, definition.required.filter((field) => field !== 'type'));
    assert.deepEqual(block.fields.map((field) => field.name), Object.keys(definition.properties).filter((field) => field !== 'type'));
    assert.ok(getBlockExample(block.type), `missing example for ${block.type}`);
  }
});

test('all eight gallery cards validate without errors', () => {
  assert.equal(galleryCards.length, 8);
  for (const example of galleryCards) {
    const result = validateCard(example);
    assert.equal(result.ok, true, `${example.id}: ${JSON.stringify(result.errors)}`);
    assert.equal(result.blockCount, example.blocks.length);
  }
  const diskCards = fs.readdirSync(new URL('../gallery/', import.meta.url)).filter((file) => file.endsWith('.json')).map((file) => JSON.parse(fs.readFileSync(new URL(`../gallery/${file}`, import.meta.url), 'utf8')));
  assert.equal(diskCards.length, 8);
});

test('chart ticks use 4-6 nice values and stacked domains include totals', () => {
  for (const [min, max] of [[0, 1], [0, 100], [-2.64, 5.64], [1.01, 1.19], [-100, -1]]) {
    const ticks = niceTicks(min, max);
    assert.ok(ticks.length >= 4 && ticks.length <= 6, `${min}..${max}: ${ticks.join(', ')}`);
  }
  const padded = niceScale(-0.08, 1.08);
  assert.equal(padded.min, -0.08);
  assert.equal(padded.max, 1.08);
  const minimalExpansion = niceScale(2.01, 9.99);
  assert.equal(minimalExpansion.min, 2);
  assert.equal(minimalExpansion.max, 10);
  assert.deepEqual(minimalExpansion.ticks, [2, 4, 6, 8, 10]);
  const stacked = galleryCards.find((example) => example.id === 'gallery-charts').blocks.find((block) => block.type === 'chart' && block.stacked);
  const domain = getChartYDomain(stacked);
  assert.ok(domain.dataMin <= 0);
  assert.ok(domain.dataMax >= 10);
  assert.equal(domain.dataMax, 10.8);
});

test('every one of the 91 blocks has a positive and negative schema case', () => {
  for (const [type, block] of Object.entries(examples)) {
    const positive = validateCard(card(block));
    assert.equal(positive.ok, true, `${type}: ${JSON.stringify(positive.errors)}`);
    const invalid = structuredClone(block);
    const firstRequired = schema.$defs[type].required.find((field) => field !== 'type');
    if (!firstRequired) invalid.unknownField = true;
    else delete invalid[firstRequired];
    const result = validateCard(card(invalid));
    assert.equal(result.ok, false, type);
    assert.ok(result.errors.length > 0, type);
  }
});

test('PascalCase Paseo aliases normalize recursively and nesting depth > 6 is rejected', () => {
  assert.equal(canonicalizeBlockType('KeyValue'), 'kv');
  assert.equal(canonicalizeBlockType('OptionCards'), 'option_cards');
  assert.equal(canonicalizeBlockType('StackTrace'), 'stack_trace');
  assert.equal(canonicalizeBlockType('PullRequest'), 'pull_request');
  assert.equal(canonicalizeBlockType('CalendarHeatmap'), 'calendar_heatmap');
  const aliasCard = parseCard({
    version: 1,
    blocks: [{
      type: 'Card',
      title: '外层',
      blocks: [{ type: 'KeyValue', items: [{ k: 'Engine', v: 'DSH' }] }],
    }],
  });
  assert.equal(aliasCard.ok, true);
  assert.equal(aliasCard.card.blocks[0].type, 'card');
  assert.equal(aliasCard.card.blocks[0].blocks[0].type, 'kv');
  assert.equal(validateCard(aliasCard.card).ok, true);

  let nested = { type: 'text', text: 'deep' };
  for (let i = 0; i < 6; i += 1) nested = { type: 'stack', blocks: [nested] };
  const tooDeep = validateCard(card(nested));
  assert.equal(tooDeep.ok, false);
  assert.ok(tooDeep.errors.some((e) => /maximum depth/.test(e.message)));

  const radarShorthand = parseCard({
    version: 1,
    blocks: [{ type: 'radar', series: [{ name: 'A', points: [{ x: '速度', y: 9 }, { x: '成本', y: 7 }, { x: '安全', y: 8 }] }] }],
  });
  assert.equal(radarShorthand.ok, true);
  assert.equal(radarShorthand.card.blocks[0].type, 'chart');
  assert.equal(radarShorthand.card.blocks[0].variant, 'radar');
  assert.equal(validateCard(radarShorthand.card).ok, true);

  const waterfallItemsAlias = parseCard({
    version: 1,
    blocks: [{ type: 'waterfall', title: 'Trace', items: [{ label: 'DB', start: 0, duration: 12 }] }],
  });
  assert.equal(waterfallItemsAlias.ok, true);
  assert.equal(Array.isArray(waterfallItemsAlias.card.blocks[0].spans), true);
  assert.equal(validateCard(waterfallItemsAlias.card).ok, true);

  const missingComma = parseCard('{"version":1,"blocks":[{"type":"text","text":"a"} {"type":"text","text":"b"}]}');
  assert.equal(missingComma.ok, true);
  assert.equal(missingComma.card.blocks.length, 2);

  const mismatchedClose = parseCard('{"version":1,"blocks":[{"type":"roadmap","phases":[{"period":"W1","title":"P1","tone":"success","items":["done"]}}]}');
  assert.equal(mismatchedClose.ok, true);
  assert.equal(validateCard(mismatchedClose.card).ok, true);

  const extraTrailingClose = parseCard('{"version":1,"blocks":[{"type":"gauge","label":"SLA","expr":"slaScore","min":98,"max":100}]}]}');
  assert.equal(extraTrailingClose.ok, true);
  assert.equal(validateCard({ ...extraTrailingClose.card, state: { slaScore: 99.9 } }).ok, true);

  const badJson = parseCard('{"version":1,"blocks":[{"type":"text","text":"bad "quote""}]}');
  assert.equal(badJson.ok, false);
  assert.match(badJson.errors[0].message, /near:/);
});

test('safe formula engine evaluates expressions, interpolates templates, and blocks unsafe access', () => {
  const vars = { seats: 10, price: 29, ha: true, plan: 'Pro', nested: { tax: 0.1 } };
  assert.equal(evaluateFormula('seats * price * (ha ? 1.5 : 1)', vars), 435);
  assert.equal(evaluateFormula("plan == 'Pro' ? round(seats * 2.55, 1) : 0", vars), 25.5);
  assert.equal(evaluateFormula('clamp(150, 0, 100) + min(4, 2, 9) + max(1, 5)', vars), 107);
  assert.equal(evaluateFormula('sum(1, 2, 3, 4) / avg(2, 4)', vars), 10 / 3);
  assert.equal(evaluateFormula('pct(0.256, 1)', vars), '25.6%');
  assert.equal(evaluateFormula('fmt(12345.6, 0)', vars), '12,346');
  assert.equal(evaluateFormula('nested.tax * 100', vars), 10);
  assert.equal(evaluateFormula('(false || true) && (1 < 2) && (2 <= 2) && (3 > 2) && (3 >= 3) && (5 - 2 == 3) && (7 % 4 == 3)', vars), true);
  assert.equal(evaluateFormula('-(-5) + (+3) + (!false ? 2 : 0) + floor(2.9) + ceil(2.1) + abs(-4) + len("abc")', vars), 22);
  assert.equal(evaluateFormula('"a\\"b" + "c"', vars), 'a"bc');
  assert.equal(evaluateFormula('constructor', vars), undefined);
  assert.equal(evaluateFormula('__proto__', vars), undefined);
  assert.throws(() => evaluateFormula('eval("1+1")', vars), /Unknown formula function/);
  assert.throws(() => evaluateFormula('1 + ; 2', vars), /Unexpected token/);
  assert.equal(safeEvaluateFormula('badFn(1)', vars, 'N/A'), 'N/A');
  assert.equal(interpolateTemplate('费用 $${seats * price} ({{plan}})', vars), '费用 $290 (Pro)');

  const badComputed = validateCard({
    version: 1,
    state: { a: 1 },
    computed: { x: 'eval(a)' },
    blocks: [{ type: 'text', text: 'hi' }],
  });
  assert.equal(badComputed.ok, false);
  assert.ok(badComputed.errors.some((e) => e.path === '.computed.x'));

  const badSlider = validateCard(card({ type: 'slider', label: 'Bad', min: 10, max: 5 }));
  assert.equal(badSlider.ok, false);
  assert.ok(badSlider.errors.some((e) => e.path === '.blocks[0].min'));
});

test('unknown fields, missing fields, wrong types and enum values have precise paths', () => {
  const typo = validateCard(card({ type: 'text', lable: 'y' }));
  assert.equal(typo.ok, false);
  assert.ok(typo.errors.some((error) => error.path === '.blocks[0].lable'));
  assert.ok(typo.errors.some((error) => error.path === '.blocks[0].text'));
  assert.match(typo.errors.find((error) => error.path === '.blocks[0].lable').message,
    /Allowed fields for text: type, text, tone, strong\./);

  const tableExtra = validateCard(card({ ...examples.table, title: '表格', interactive: true }));
  assert.ok(tableExtra.errors.some((error) => error.path === '.blocks[0].title'
    && /Allowed fields for table: type, columns, rows, sortable, commentable, caption, maxRows\./.test(error.message)));
  assert.ok(tableExtra.errors.some((error) => error.path === '.blocks[0].interactive'));

  const wrongType = validateCard(card({ type: 'chart', variant: 'line', series: [{ name: 'A', points: [{ x: 0, y: 'n/a' }] }] }));
  assert.ok(wrongType.errors.some((error) => error.path === '.blocks[0].series[0].points[0].y'));

  const enumError = validateCard(card({ type: 'callout', text: 'x', tone: 'purple' }));
  assert.ok(enumError.errors.some((error) => error.path === '.blocks[0].tone'));

  const unknownType = validateCard(card({ type: 'nonexistent_widget', src: 'x' }));
  assert.ok(unknownType.errors.some((error) => error.path === '.blocks[0].type' && /Unknown block type/.test(error.message)));

  const missingType = validateCard(card({ text: 'x' }));
  assert.ok(missingType.errors.some((error) => error.path === '.blocks[0].type'));
});

test('semantic validation enforces keys, finite numbers, progress and select options', () => {
  const duplicateTable = validateCard(card({ type: 'table', columns: [{ key: 'a', title: 'A' }, { key: 'a', title: 'Again' }], rows: [] }));
  assert.ok(duplicateTable.errors.some((error) => error.path === '.blocks[0].columns[1].key'));

  const duplicateForm = validateCard(card({ type: 'form', fields: [{ key: 'a', label: 'A', kind: 'text' }, { key: 'a', label: 'Again', kind: 'text' }], submitPrompt: 'Go' }));
  assert.ok(duplicateForm.errors.some((error) => error.path === '.blocks[0].fields[1].key'));

  const select = validateCard(card({ type: 'form', fields: [{ key: 'a', label: 'A', kind: 'select' }], submitPrompt: 'Go' }));
  assert.ok(select.errors.some((error) => error.path === '.blocks[0].fields[0].options'));

  const progress = validateCard(card({ type: 'progress', items: [{ label: 'Done', value: 101, max: 100 }] }));
  assert.ok(progress.errors.some((error) => error.path === '.blocks[0].items[0].value'));

  const infinite = validateCard(card({ type: 'stats', items: [{ label: 'A', value: Infinity }, { label: 'B', value: 1 }] }));
  assert.ok(infinite.errors.some((error) => /finite/.test(error.message)));

  const overflow = validateCardInput('{"version":1,"blocks":[{"type":"stats","items":[{"label":"A","value":1e400},{"label":"B","value":1}]}]}');
  assert.equal(overflow.ok, false);
  assert.ok(overflow.errors.some((error) => /finite/.test(error.message)));

  const blankMermaid = validateCard(card({ type: 'mermaid', code: '   \n\t  ' }));
  assert.equal(blankMermaid.ok, false);
  assert.ok(blankMermaid.errors.some((error) => error.path === '.blocks[0].code'));
});

test('configured block and normalized UTF-8 byte limits are enforced', () => {
  const blocks = Array.from({ length: 3 }, () => structuredClone(examples.text));
  assert.equal(validateCard({ version: 1, blocks }, { maxBlocks: 2 }).ok, false);
  assert.equal(validateCard({ version: 1, blocks }, { maxBlocks: 3 }).ok, true);
  const large = card({ type: 'text', text: '字'.repeat(400) });
  assert.equal(validateCard(large, { maxCardBytes: 1024 }).ok, false);
  assert.equal(validateCard(large, { maxCardBytes: DEFAULT_MAX_CARD_BYTES }).ok, true);
});

test('warnings cover truncation, send mode, missing stable identity and missing cells', () => {
  const table = { type: 'table', columns: [{ key: 'a', title: 'A' }], rows: [{ a: 1 }, { a: 2 }], maxRows: 1, sortable: true };
  const result = validateCard(card(table));
  assert.equal(result.ok, true);
  assert.ok(result.warnings.some((warning) => warning.path === '.blocks[0].rows' && /Showing 1 of 2/.test(warning.message)));
  assert.ok(result.warnings.some((warning) => warning.path === '.id'));

  const send = validateCard(card({ type: 'buttons', mode: 'send', items: [{ label: 'Go', prompt: 'Go' }] }, { id: 'stable' }));
  assert.ok(send.warnings.some((warning) => warning.path === '.blocks[0].mode'));

  const missing = validateCard(card({ type: 'table', columns: [{ key: 'a', title: 'A' }, { key: 'b', title: 'B' }], rows: [{ a: 1 }] }));
  assert.ok(missing.warnings.some((warning) => warning.path === '.blocks[0].rows[0]' && /Missing column/.test(warning.message)));
});

test('parseCard tolerates only the documented input shapes and syntax retries', () => {
  assert.deepEqual(normalizeCard([examples.text]), card(examples.text));
  assert.deepEqual(normalizeCard(examples.text), card(examples.text));
  assert.equal(parseCard(JSON.stringify([examples.text])).ok, true);
  assert.equal(parseCard(JSON.stringify(examples.text)).ok, true);
  assert.equal(parseCard('{"version":1,"blocks":[{"type":"text","text":"x",},],}').ok, true);
  assert.equal(parseCard('\uFEFF```gui\n{"version":1,"blocks":[{"type":"text","text":"x"}]}\n```').ok, true);
  assert.equal(parseCard('{"version":1,"blocks":[').ok, false);
  assert.equal(parseCard('null').ok, false);
  assert.equal(validateCardInput([examples.text]).ok, true);
});

test('streaming exposes only complete fields and blocks', () => {
  const code = JSON.stringify(card({ type: 'text', text: 'Hello' }, { title: 'My card' }));
  const partialTitle = parseCardStream('{"version":1,"title":"My card","blocks":[');
  assert.equal(partialTitle.title, 'My card');
  assert.equal(partialTitle.card, null);

  const partialString = parseCardStream('{"version":1,"title":"My');
  assert.equal(partialString.title, '');
  assert.equal(partialString.card, null);

  const partialBlock = parseCardStream('{"version":1,"blocks":[{"type":"text","text":"Hel');
  assert.equal(partialBlock.card, null);

  const complete = feed(code);
  assert.equal(complete.status, 'card');
  assert.equal(complete.card.title, 'My card');
  assert.equal(complete.card.blocks[0].text, 'Hello');
});

test('streaming waits for number boundaries and supports arrays and single blocks', () => {
  const numberCode = '{"version":1,"blocks":[{"type":"stats","items":[{"label":"N","value":12';
  assert.equal(parseCardStream(numberCode).card, null);
  const finished = parseCardStream(`${numberCode}3},{"label":"M","value":1}]}]}`);
  assert.equal(finished.status, 'card');
  assert.equal(finished.card.blocks[0].items[0].value, 123);
  assert.equal(feed(JSON.stringify([examples.text, examples.divider])).card.blocks.length, 2);
  assert.equal(parseCardStream('{"type":"text","text":"x"').card, null);
  assert.equal(parseCardStream('{"type":"text","text":"x"}').card.blocks.length, 1);
  assert.equal(feed(JSON.stringify(examples.text)).card.blocks.length, 1);
  const invalidSingle = parseCardStream('{"type":"text","text":42}');
  assert.equal(invalidSingle.status, 'error');
  assert.equal(invalidSingle.card, null);
  assert.ok(invalidSingle.errors.some((error) => error.path === '.blocks[0].text'));
});

test('streaming keeps lastGood, stops at an invalid completed block and resets replaced input', () => {
  const first = JSON.stringify(examples.text);
  const prefix = `{"version":1,"blocks":[${first},`;
  const good = parseCardStream(prefix);
  assert.equal(good.status, 'card');
  assert.equal(good.card.blocks.length, 1);

  const invalidBlock = JSON.stringify({ type: 'chart', variant: 'line', series: [{ name: 'A', points: [{ x: 0, y: 'bad' }] }] });
  const invalid = parseCardStream(`${prefix}${invalidBlock},${JSON.stringify(examples.divider)}]`, good.state);
  assert.equal(invalid.status, 'error');
  assert.equal(invalid.card.blocks.length, 1);
  assert.ok(invalid.errors.some((error) => error.path.endsWith('.y')));

  const stillInvalid = parseCardStream(`${prefix}${invalidBlock},${JSON.stringify(examples.divider)}]}`, invalid.state);
  assert.equal(stillInvalid.status, 'error');
  assert.equal(stillInvalid.card.blocks.length, 1);

  const reset = parseCardStream(JSON.stringify(card(examples.code)), invalid.state);
  assert.equal(reset.status, 'card');
  assert.equal(reset.card.blocks[0].type, 'code');
});

test('final streaming parse commits only a fully valid card', () => {
  const valid = card(examples.text);
  assert.equal(parseCardStream(JSON.stringify(valid), undefined, { final: true }).status, 'card');
  const invalid = card({ type: 'text', text: 42 });
  const result = parseCardStream(JSON.stringify(invalid), undefined, { final: true });
  assert.equal(result.status, 'error');
  assert.equal(result.card, null);
  assert.ok(result.errors.length > 0);
});

test('prompt modes and machine-readable spec stay aligned with the schema', () => {
  assert.equal(promptText('off'), '');
  for (const mode of ['mini', 'standard', 'plus']) {
    const text = promptText(mode, { maxBlocks: 7, maxCardBytes: 4096 });
    assert.ok(text.includes('```gui'));
    assert.ok(text.includes('```mermaid'));
    assert.ok(text.includes('1..7'));
    assert.ok(text.includes('4096'));
  }
  const standard = promptText('standard');
  assert.ok(!standard.includes('## Core block fields'), 'standard should not duplicate the 14 core blocks');
  for (const type of CORE_PROMPT_BLOCKS) {
    const occurrences = standard.split(`- ${type}:`).length - 1;
    assert.equal(occurrences, 1, `standard should list ${type} exactly once, got ${occurrences}`);
  }
  for (const block of getBlockCatalog()) {
    assert.ok(standard.includes(`- ${block.type}:`), `standard catalog should list ${block.type}`);
  }
  assert.ok(standard.includes('spans[{label,start,duration}]'));
  assert.ok(standard.includes('## Decision rule (balanced)'));
  assert.ok(standard.includes('## Quick example'));
  assert.ok(promptText('standard', { visualBias: 'conservative' }).includes('## Decision rule (conservative)'));
  assert.ok(promptText('standard', { visualBias: 'proactive' }).includes('## Decision rule (proactive)'));
  assert.ok(promptText('standard', { visualBias: 'unknown' }).includes('## Decision rule (balanced)'));
  const mini = promptText('mini');
  assert.equal(mini.match(/^\d+\. /gm).length, 6);
  const plus = promptText('plus');
  for (const block of getBlockCatalog()) {
    assert.ok(plus.includes(`- ${block.type}:`), block.type);
  }
  const gallerySection = plus.split('## Gallery examples\n')[1].split('\n\n## Stable card ids')[0];
  const exampleLines = gallerySection.split('\n');
  assert.equal(exampleLines.length, 8);
  for (const [index, example] of galleryCards.entries()) {
    assert.equal(exampleLines[index], `- ${example.id}: ${JSON.stringify(example)}`);
  }
  const spec = getSpec({ maxBlocks: 5, maxCardBytes: 2048 });
  assert.deepEqual(spec.limits, { maxBlocks: 5, maxCardBytes: 2048, maxNestingDepth: 6 });
  assert.equal(validateSchemaValue(card(examples.text)).length, 0);
});

test('prompt keeps card identity fields at the top level', () => {
  for (const mode of ['mini', 'standard', 'plus']) {
    const text = promptText(mode);
    assert.match(text, /id only on the card object/, mode);
    assert.match(text, /never inside a block/, mode);
  }
});

function sessionEvent(type, data) {
  return { type, data };
}

function repairSnapshot({ turn = 2, source = { kind: 'user' }, texts = [], origin } = {}) {
  return {
    session: { id: 'session-a', ...(origin ? { origin } : {}) },
    events: [
      sessionEvent('turn/start', { turn: 1 }),
      sessionEvent('user/message', { id: 'old-user', source: { kind: 'user' }, content: [] }),
      sessionEvent('assistant/message', { turn: 1, step: 1, message: { content: [{ type: 'text', text: '```gui\n{"version":1,"blocks":[{"type":"text","text":42}]}\n```' }] } }),
      sessionEvent('turn/end', { turn: 1, reason: { kind: 'completed' } }),
      sessionEvent('turn/start', { turn }),
      sessionEvent('user/message', { id: 'current-user', source, content: [] }),
      ...texts.map((text) => sessionEvent('assistant/message', {
        turn,
        step: 1,
        message: { content: [{ type: 'text', text }] },
      })),
    ],
  };
}

test('repair scans only closed gui fences with matching marker lengths', () => {
  const text = [
    '```json',
    '{"ignored":true}',
    '```',
    '````gui',
    '{"version":1,"blocks":[]}',
    '````',
    '~~~gui',
    '[{"type":"text","text":"ok"}]',
    '~~~',
    '```gui',
    '{"unclosed":true}',
  ].join('\n');
  assert.deepEqual(extractClosedGuiFences(text), [
    '{"version":1,"blocks":[]}',
    '[{"type":"text","text":"ok"}]',
  ]);
});

test('repair plans one prompt from invalid cards in only the current root-agent turn', () => {
  const invalid = '```gui\n{"version":1,"blocks":[{"type":"text","text":42}]}\n```';
  const snapshot = repairSnapshot({ texts: [invalid, invalid] });
  const plan = planTurnRepair(snapshot, 2);
  assert.equal(plan.cardCount, 2);
  assert.equal(plan.userMessages.length, 1);
  assert.match(plan.prompt, /^\[genui\]/);
  assert.match(plan.prompt, /fence 1 \.blocks\[0\]\.text/);
  const unknownField = '```gui\n{"version":1,"blocks":[{"type":"text","text":"ok","interactive":true}]}\n```';
  const unknownPlan = planTurnRepair(repairSnapshot({ texts: [unknownField] }), 2);
  assert.match(unknownPlan.prompt, /Allowed fields for text: type, text, tone, strong\./);
  assert.equal(planTurnRepair(snapshot, 1), null);
  assert.equal(planTurnRepair({ ...snapshot, session: { ...snapshot.session, origin: 'subagent' } }, 2), null);
});

test('repair skips valid cards, repair-source turns and non-user context turns', () => {
  const valid = '```gui\n{"version":1,"blocks":[{"type":"text","text":"ok"}]}\n```';
  const invalid = '```gui\n{"version":1,"blocks":[{"type":"text","text":42}]}\n```';
  assert.equal(planTurnRepair(repairSnapshot({ texts: [valid] }), 2), null);
  assert.equal(planTurnRepair(repairSnapshot({ texts: [invalid], source: { kind: 'genui-repair' } }), 2), null);
  assert.equal(planTurnRepair(repairSnapshot({ texts: [invalid], source: { kind: 'agent-context' } }), 2), null);
});

test('repair moves form identity from the block to the card object', () => {
  const invalidCard = card({ ...examples.form, id: 'form-state' }, { id: 'promo-release-plan' });
  const invalid = `\`\`\`gui\n${JSON.stringify(invalidCard)}\n\`\`\``;
  const plan = planTurnRepair(repairSnapshot({ texts: [invalid] }), 2);
  assert.match(plan.prompt, /fence 1 \.blocks\[0\]\.id/);
  assert.match(plan.prompt, /Allowed fields for form: type, fields, computed, submitLabel, submitPrompt, mode\./);
  const corrected = structuredClone(invalidCard);
  delete corrected.blocks[0].id;
  assert.equal(validateCard(corrected).ok, true);
  const valid = `\`\`\`gui\n${JSON.stringify(corrected)}\n\`\`\``;
  assert.equal(planTurnRepair(repairSnapshot({ texts: [valid] }), 2), null);
});

test('repair ledger admits each original user message once and clears released sessions', () => {
  const ledger = createRepairLedger(2);
  const messages = [{ id: 'a' }, { id: 'b' }];
  assert.equal(ledger.has('session-a', messages), false);
  ledger.mark('session-a', messages);
  assert.equal(ledger.has('session-a', messages), true);
  ledger.mark('session-a', [{ id: 'c' }]);
  assert.equal(ledger.has('session-a', [{ id: 'a' }]), false);
  ledger.clearSession('session-a');
  assert.equal(ledger.has('session-a', [{ id: 'b' }]), false);
});
