import Schema from '@deepseek-ai/schemastery';
import { boundContextSummary, createUserMessage } from '@deepseek-ai/dsh-llm';
import { defineTool } from '@deepseek-ai/dsh-tools';
import {
  DEFAULT_MAX_BLOCKS,
  DEFAULT_MAX_CARD_BYTES,
  DSL_VERSION,
  galleryCards,
  getBlockCatalog,
  getSpec,
  normalizeCard,
  promptText,
  validateCard,
} from './dsl.js';
import { createRepairLedger, planTurnRepair } from './repair.js';

export const name = 'genui-gallery';
export const inject = ['systemPrompt', 'tools', 'webServer', 'sessionQuery'];

const choice = (...values) => Schema.union(values.map((value) => Schema.const(value)));

export const Config = Schema.object({
  sectionOrder: Schema.number().step(1).min(0).default(82).volatile().description('System prompt section order.'),
  sectionName: Schema.string().min(1).default('genui:gallery').volatile().description('System prompt section name.'),
  promptMode: choice('off', 'mini', 'standard', 'plus').default('standard').volatile().description('System prompt verbosity tier (off disables prompt and render_ui tool).'),
  visualBias: choice('conservative', 'balanced', 'proactive').default('balanced').volatile().description('How proactively the model renders diagrams and interactive cards in everyday tasks.'),
  repair: choice('off', 'once').default('once').volatile().description('Turn-end repair followup mode for invalid gui fences.'),
  galleryRoute: Schema.boolean().default(true).volatile().description('Register read-only /dsh-genui-gallery/* HTTP routes.'),
  maxBlocks: Schema.number().step(1).min(1).max(DEFAULT_MAX_BLOCKS).default(DEFAULT_MAX_BLOCKS).volatile().description('Maximum blocks per card (1..24).'),
  maxCardBytes: Schema.number().step(1).min(1024).max(1048576).default(DEFAULT_MAX_CARD_BYTES).volatile().description('Maximum normalized UTF-8 bytes per card.'),
});

function unwrapVolatile(value) {
  return value && typeof value === 'object' && typeof value.get === 'function' ? value.get() : value;
}

export function readConfig(config = {}) {
  return {
    sectionOrder: unwrapVolatile(config.sectionOrder) ?? 82,
    sectionName: unwrapVolatile(config.sectionName) ?? 'genui:gallery',
    promptMode: unwrapVolatile(config.promptMode) ?? 'standard',
    visualBias: unwrapVolatile(config.visualBias) ?? 'balanced',
    repair: unwrapVolatile(config.repair) ?? 'once',
    galleryRoute: unwrapVolatile(config.galleryRoute) ?? true,
    maxBlocks: unwrapVolatile(config.maxBlocks) ?? DEFAULT_MAX_BLOCKS,
    maxCardBytes: unwrapVolatile(config.maxCardBytes) ?? DEFAULT_MAX_CARD_BYTES,
  };
}

const issueSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    path: { type: 'string', required: true },
    message: { type: 'string', required: true },
  },
};

const resultSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    ok: { type: 'boolean', required: true },
    blockCount: { type: 'integer', required: true },
    errors: { type: 'array', required: true, items: issueSchema },
    warnings: { type: 'array', required: true, items: issueSchema },
  },
};

function renderResult(_args, value) {
  if (value.ok) {
    const warnings = value.warnings.length
      ? `\nWarnings:\n${value.warnings.map((issue) => `- ${issue.path}: ${issue.message}`).join('\n')}`
      : '';
    return [{ type: 'text', text: `Card rendered (${value.blockCount} blocks).${warnings}` }];
  }
  return [{
    type: 'text',
    text: `Card rejected:\n${value.errors.map((issue) => `- ${issue.path}: ${issue.message}`).join('\n')}`,
  }];
}

function renderUiTool(getConfig) {
  return defineTool({
    name: 'render_ui',
    description: 'Render a validated UI card in the reply. Use when the user asks for a chart, '
      + 'a diagram, a comparison table, a choice, or fill-in parameters. The card is validated before it is shown; '
      + 'on failure the errors come back for you to fix in this turn.',
    parameters: {
      card: { type: 'json', required: true, description: 'The card object (see the DSL in the system prompt)' },
      summary: { type: 'string', required: true, description: 'One sentence: the takeaway the card shows' },
    },
    output: {
      schema: resultSchema,
      render: renderResult,
      presentationMeta: (_args, value) => value,
    },
    async execute({ card }) {
      const result = validateCard(normalizeCard(card), getConfig());
      return {
        ok: result.ok,
        blockCount: result.blockCount,
        errors: result.errors,
        warnings: result.warnings,
      };
    },
  });
}

function registerGalleryRoutes(ctx, getConfig) {
  const root = '/dsh-genui-gallery';
  const disposers = [
    ctx.webServer.register({
      kind: 'exact',
      path: `${root}/gallery.json`,
      resource: async () => Response.json({ version: DSL_VERSION, cards: galleryCards }),
    }),
    ctx.webServer.register({
      kind: 'exact',
      path: `${root}/spec.json`,
      resource: async () => Response.json(getSpec(getConfig())),
    }),
    ctx.webServer.register({
      kind: 'exact',
      path: `${root}/health`,
      resource: async () => {
        const current = getConfig();
        return Response.json({
          version: DSL_VERSION,
          promptMode: current.promptMode,
          visualBias: current.visualBias,
          blocks: getBlockCatalog().length,
          gallery: galleryCards.length,
          maxBlocks: current.maxBlocks,
          maxCardBytes: current.maxCardBytes,
        });
      },
    }),
  ];
  return () => {
    for (const dispose of disposers.splice(0)) dispose?.();
  };
}

function registerRepair(ctx, getConfig) {
  const ledger = createRepairLedger();
  const disposers = [
    ctx.on('session/disposed', (session) => ledger.clearSession(session.id)),
    ctx.on('agent/turn-stopping', async ({ agent, turn, signal }) => {
      if (signal.aborted || agent.session.header.origin === 'subagent') return;
      let snapshot;
      try {
        snapshot = await ctx.sessionQuery.readSession(agent.session.id);
      } catch {
        return;
      }
      if (signal.aborted || snapshot.session.origin === 'subagent') return;
      const plan = planTurnRepair(snapshot, turn, getConfig());
      if (!plan || ledger.has(agent.session.id, plan.userMessages)) return;
      const message = createUserMessage({
        content: [{ type: 'text', text: plan.prompt }],
        source: {
          kind: 'genui-repair',
          form: 'notice',
          summary: boundContextSummary(`修复 ${plan.cardCount} 张无法渲染的 GenUI 卡片`),
        },
      });
      try {
        agent.followup(message);
      } catch {
        return;
      }
      ledger.mark(agent.session.id, plan.userMessages);
    }),
  ];
  return () => {
    for (const dispose of disposers.splice(0)) dispose?.();
  };
}

function mountFeatures(ctx, getConfig) {
  const current = getConfig();
  const disposers = [];
  if (current.promptMode !== 'off') {
    disposers.push(ctx.systemPrompt.section({
      name: current.sectionName,
      order: current.sectionOrder,
      text: promptText(current.promptMode, current),
    }));
    disposers.push(ctx.tools.register(renderUiTool(getConfig)));
  }
  if (current.galleryRoute) disposers.push(registerGalleryRoutes(ctx, getConfig));
  if (current.repair === 'once') disposers.push(registerRepair(ctx, getConfig));
  return () => {
    for (const dispose of disposers.splice(0).reverse()) dispose?.();
  };
}

export function apply(ctx, config) {
  const getConfig = () => readConfig(config);
  let disposeFeatures = mountFeatures(ctx, getConfig);
  ctx.effect(() => () => {
    disposeFeatures();
    disposeFeatures = () => {};
  });

  ctx.effect(() => ctx.on('webserver/index-inject', (table) => {
    const current = getConfig();
    table.push({
      kind: 'global',
      name: '__DSH_GENUI_GALLERY_CONFIG__',
      value: { maxBlocks: current.maxBlocks, maxCardBytes: current.maxCardBytes },
    });
  }));

  ctx.effect(() => ctx.on('loader/volatile-update', () => {
    disposeFeatures();
    disposeFeatures = mountFeatures(ctx, getConfig);
  }));
}
