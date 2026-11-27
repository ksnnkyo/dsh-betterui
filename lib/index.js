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
  promptText,
  validateCard,
} from './dsl.js';
import { createRepairLedger, planTurnRepair } from './repair.js';

export const name = 'genui-gallery';
export const inject = ['systemPrompt', 'tools', 'webServer', 'sessionQuery'];

const choice = (...values) => Schema.union(values.map((value) => Schema.const(value)));

export const Config = Schema.object({
  sectionOrder: Schema.number().step(1).min(0).default(82),
  sectionName: Schema.string().min(1).default('genui:gallery'),
  promptMode: choice('off', 'mini', 'standard', 'plus').default('standard'),
  repair: choice('off', 'once').default('once'),
  galleryRoute: Schema.boolean().default(true),
  maxBlocks: Schema.number().step(1).min(1).max(DEFAULT_MAX_BLOCKS).default(DEFAULT_MAX_BLOCKS),
  maxCardBytes: Schema.number().step(1).min(1024).max(1048576).default(DEFAULT_MAX_CARD_BYTES),
});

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

function renderUiTool(config) {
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
      const result = validateCard(card, config);
      return {
        ok: result.ok,
        blockCount: result.blockCount,
        errors: result.errors,
        warnings: result.warnings,
      };
    },
  });
}

function registerGalleryRoutes(ctx, config) {
  const root = '/dsh-genui-gallery';
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: `${root}/gallery.json`,
    resource: async () => Response.json({ version: DSL_VERSION, cards: galleryCards }),
  }));
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: `${root}/spec.json`,
    resource: async () => Response.json(getSpec(config)),
  }));
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: `${root}/health`,
    resource: async () => Response.json({
      version: DSL_VERSION,
      promptMode: config.promptMode,
      blocks: getBlockCatalog().length,
      gallery: galleryCards.length,
      maxBlocks: config.maxBlocks,
      maxCardBytes: config.maxCardBytes,
    }),
  }));
}

function registerRepair(ctx, config) {
  const ledger = createRepairLedger();
  ctx.effect(() => ctx.on('session/disposed', (session) => ledger.clearSession(session.id)));
  ctx.effect(() => ctx.on('agent/turn-stopping', async ({ agent, turn, signal }) => {
    if (signal.aborted || agent.session.header.origin === 'subagent') return;
    let snapshot;
    try {
      snapshot = await ctx.sessionQuery.readSession(agent.session.id);
    } catch {
      return;
    }
    if (signal.aborted || snapshot.session.origin === 'subagent') return;
    const plan = planTurnRepair(snapshot, turn, config);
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
  }));
}

export function apply(ctx, config) {
  if (config.promptMode !== 'off') {
    ctx.effect(() => ctx.systemPrompt.section({
      name: config.sectionName,
      order: config.sectionOrder,
      text: promptText(config.promptMode, config),
    }));
    ctx.effect(() => ctx.tools.register(renderUiTool(config)));
  }

  if (config.galleryRoute) registerGalleryRoutes(ctx, config);

  ctx.effect(() => ctx.on('webserver/index-inject', (table) => {
    table.push({
      kind: 'global',
      name: '__DSH_GENUI_GALLERY_CONFIG__',
      value: { maxBlocks: config.maxBlocks, maxCardBytes: config.maxCardBytes },
    });
  }));

  if (config.repair === 'once') registerRepair(ctx, config);
}
