import test from 'node:test';
import assert from 'node:assert/strict';
import { Config, apply } from '../lib/index.js';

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
        return () => {};
      },
    },
    tools: {
      register(value) {
        tools.push(value);
        return () => {};
      },
    },
    webServer: {
      register(value) {
        routes.push(value);
        return () => {};
      },
    },
    on(name, callback) {
      events.set(name, callback);
      return () => {};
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

test('host config validates defaults and rejects unsupported modes', () => {
  assert.deepEqual(Config({}), {
    sectionOrder: 82,
    sectionName: 'genui:gallery',
    promptMode: 'standard',
    repair: 'once',
    galleryRoute: true,
    maxBlocks: 24,
    maxCardBytes: 262144,
  });
  assert.throws(() => Config({ promptMode: 'unknown' }), /promptMode/);
  assert.throws(() => Config({ maxBlocks: 25 }), /maxBlocks/);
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
    blocks: 13,
    gallery: 6,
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
