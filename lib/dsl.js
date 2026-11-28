import dslSchema from '../dsl.schema.json' with { type: 'json' };
import galleryOverview from '../gallery/overview.json' with { type: 'json' };
import galleryDecision from '../gallery/decision.json' with { type: 'json' };
import galleryProject from '../gallery/project.json' with { type: 'json' };
import galleryReference from '../gallery/reference.json' with { type: 'json' };
import galleryCharts from '../gallery/charts.json' with { type: 'json' };
import galleryForm from '../gallery/form.json' with { type: 'json' };
import galleryDiagram from '../gallery/diagram.json' with { type: 'json' };
import galleryCalculator from '../gallery/calculator.json' with { type: 'json' };
import {
  BLOCK_CATALOG_BY_TYPE,
  BLOCK_CATALOG_ENTRIES,
  BLOCK_GROUPS,
  canonicalizeBlockType,
} from './catalog-spec.js';
import {
  evaluateFormula,
  interpolateTemplate,
  safeEvaluateFormula,
} from './formula.js';

export const DSL_VERSION = 1;
export const DEFAULT_MAX_BLOCKS = 24;
export const DEFAULT_MAX_CARD_BYTES = 262144;
export const MAX_NESTING_DEPTH = 6;
export const CORE_PROMPT_BLOCKS = [
  'text', 'callout', 'stats', 'kv', 'list', 'chart', 'table',
  'form', 'buttons', 'progress', 'timeline', 'divider', 'code', 'mermaid',
];
export const galleryCards = [
  galleryOverview,
  galleryDecision,
  galleryProject,
  galleryReference,
  galleryCharts,
  galleryForm,
  galleryDiagram,
  galleryCalculator,
];

export {
  BLOCK_GROUPS,
  canonicalizeBlockType,
  evaluateFormula,
  interpolateTemplate,
  safeEvaluateFormula,
};

const blockRefs = dslSchema.$defs.block.oneOf;
const blockSchemas = blockRefs.map((ref) => resolveRef(dslSchema, ref.$ref));
const blockTypes = new Set(blockSchemas.map((block) => block.properties.type.const));
const encoder = new TextEncoder();

function resolveRef(root, ref) {
  if (!ref.startsWith('#/')) throw new Error(`Unsupported schema reference: ${ref}`);
  return ref.slice(2).split('/').reduce((value, key) => value[key.replace(/~1/g, '/').replace(/~0/g, '~')], root);
}

function childPath(path, key) {
  return `${path}.${key}`;
}

function typeMatches(value, type) {
  if (type === 'null') return value === null;
  if (type === 'array') return Array.isArray(value);
  if (type === 'object') return value !== null && typeof value === 'object' && !Array.isArray(value);
  if (type === 'integer') return typeof value === 'number' && Number.isInteger(value);
  if (type === 'number') return typeof value === 'number';
  return typeof value === type;
}

function expectedType(type) {
  return type === 'integer' ? 'a finite integer' : type === 'number' ? 'a finite number' : type;
}

function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

function branchAffinity(schema, value) {
  let score = 0;
  if (schema.$ref) schema = resolveRef(dslSchema, schema.$ref);
  const blockConst = schema.properties?.type?.const;
  if (blockConst !== undefined) {
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) return value.type === blockConst ? 100 : -1;
    return value === blockConst ? 100 : -1;
  }
  if (Object.hasOwn(schema, 'const')) return schema.const === value ? 100 : -1;
  if (schema.enum) return schema.enum.includes(value) ? 100 : -1;
  if (schema.type) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    return types.some((type) => typeMatches(value, type)) ? 50 : -1;
  }
  if (schema.oneOf) {
    const scores = schema.oneOf.map((branch) => branchAffinity(branch, value));
    return Math.max(...scores);
  }
  return score;
}

function isBlockListPath(currentPath) {
  return /\.blocks\[\d+\]$/.test(currentPath);
}

export function validateSchemaValue(value, schema = dslSchema, path = '', root = dslSchema) {
  const errors = [];
  const visit = (current, node, currentPath) => {
    if (node === true) return;
    if (node === false) {
      errors.push({ path: currentPath || '$', message: 'Value is not allowed by the schema.' });
      return;
    }
    if (node.$ref) {
      visit(current, resolveRef(root, node.$ref), currentPath);
      return;
    }
    if (node.oneOf) {
      if (isBlockListPath(currentPath)) {
        const block = current;
        if (block !== null && typeof block === 'object' && !Array.isArray(block)) {
          if (!Object.hasOwn(block, 'type')) {
            errors.push({ path: childPath(currentPath, 'type'), message: 'Required field is missing.' });
            return;
          }
          if (typeof block.type === 'string' && !blockTypes.has(block.type)) {
            errors.push({ path: childPath(currentPath, 'type'), message: `Unknown block type "${block.type}".` });
            return;
          }
          const exactBranch = node.oneOf.find((branch) => branchAffinity(branch, block) === 100);
          if (exactBranch) {
            visit(current, exactBranch, currentPath);
            return;
          }
        }
      }
      const attempts = node.oneOf.map((branch) => {
        const branchErrors = [];
        const originalLength = errors.length;
        errors.length = originalLength;
        visit(current, branch, currentPath);
        branchErrors.push(...errors.splice(originalLength));
        return { branch, errors: branchErrors };
      });
      const valid = attempts.filter((attempt) => attempt.errors.length === 0);
      if (valid.length === 1) return;
      if (valid.length > 1) {
        errors.push({ path: currentPath || '$', message: 'Value matches more than one allowed schema.' });
        return;
      }
      const affinities = attempts.map((attempt) => branchAffinity(attempt.branch, current));
      const best = Math.max(...affinities);
      if (best >= 0) {
        attempts.filter((attempt) => branchAffinity(attempt.branch, current) === best).forEach((attempt) => {
          errors.push(...attempt.errors);
        });
      } else {
        errors.push({ path: currentPath || '$', message: 'Value does not match any allowed schema.' });
      }
      return;
    }
    if (Object.hasOwn(node, 'const') && current !== node.const) {
      errors.push({ path: currentPath || '$', message: `Must equal ${JSON.stringify(node.const)}.` });
    }
    if (node.enum && !node.enum.some((item) => stableStringify(item) === stableStringify(current))) {
      errors.push({ path: currentPath || '$', message: `Must be one of: ${node.enum.map((item) => JSON.stringify(item)).join(', ')}.` });
    }
    if (node.type) {
      const types = Array.isArray(node.type) ? node.type : [node.type];
      if (!types.some((type) => typeMatches(current, type))) {
        errors.push({ path: currentPath || '$', message: `Must be ${types.map(expectedType).join(' or ')}.` });
        return;
      }
    }
    if (typeof current === 'number') {
      if (!Number.isFinite(current)) errors.push({ path: currentPath || '$', message: 'Must be a finite number.' });
      if (node.minimum !== undefined && current < node.minimum) errors.push({ path: currentPath || '$', message: `Must be at least ${node.minimum}.` });
      if (node.maximum !== undefined && current > node.maximum) errors.push({ path: currentPath || '$', message: `Must be at most ${node.maximum}.` });
      if (node.exclusiveMinimum !== undefined && current <= node.exclusiveMinimum) errors.push({ path: currentPath || '$', message: `Must be greater than ${node.exclusiveMinimum}.` });
      if (node.exclusiveMaximum !== undefined && current >= node.exclusiveMaximum) errors.push({ path: currentPath || '$', message: `Must be less than ${node.exclusiveMaximum}.` });
    }
    if (typeof current === 'string') {
      const length = Array.from(current).length;
      if (node.minLength !== undefined && length < node.minLength) errors.push({ path: currentPath || '$', message: `Must contain at least ${node.minLength} character(s).` });
      if (node.maxLength !== undefined && length > node.maxLength) errors.push({ path: currentPath || '$', message: `Must contain at most ${node.maxLength} character(s).` });
      if (node.pattern && !new RegExp(node.pattern, 'u').test(current)) errors.push({ path: currentPath || '$', message: `Must match pattern ${node.pattern}.` });
    }
    if (Array.isArray(current)) {
      if (node.minItems !== undefined && current.length < node.minItems) errors.push({ path: currentPath || '$', message: `Must contain at least ${node.minItems} item(s).` });
      if (node.maxItems !== undefined && current.length > node.maxItems) errors.push({ path: currentPath || '$', message: `Must contain at most ${node.maxItems} item(s).` });
      if (node.uniqueItems) {
        const seen = new Set();
        current.forEach((item, index) => {
          const key = stableStringify(item);
          if (seen.has(key)) errors.push({ path: `${currentPath}[${index}]`, message: 'Duplicate item.' });
          seen.add(key);
        });
      }
      if (node.items) current.forEach((item, index) => visit(item, node.items, `${currentPath}[${index}]`));
    }
    if (current !== null && typeof current === 'object' && !Array.isArray(current)) {
      if (node.required) {
        node.required.forEach((key) => {
          if (!Object.hasOwn(current, key)) errors.push({ path: childPath(currentPath, key), message: 'Required field is missing.' });
        });
      }
      const properties = node.properties || {};
      Object.keys(current).forEach((key) => {
        if (Object.hasOwn(properties, key)) visit(current[key], properties[key], childPath(currentPath, key));
        else if (node.additionalProperties === false) {
          const blockType = typeof node.properties?.type?.const === 'string' ? node.properties.type.const : '';
          const allowed = blockType ? ` Allowed fields for ${blockType}: ${Object.keys(properties).join(', ')}.` : '';
          errors.push({ path: childPath(currentPath, key), message: `Unknown field "${key}".${allowed}` });
        } else if (node.additionalProperties && typeof node.additionalProperties === 'object') {
          visit(current[key], node.additionalProperties, childPath(currentPath, key));
        }
      });
    }
    if (node.allOf) node.allOf.forEach((part) => visit(current, part, currentPath));
    if (node.if) {
      const conditionErrors = [];
      const originalLength = errors.length;
      visit(current, node.if, currentPath);
      conditionErrors.push(...errors.splice(originalLength));
      if (conditionErrors.length === 0 && node.then) visit(current, node.then, currentPath);
      if (conditionErrors.length > 0 && node.else) visit(current, node.else, currentPath);
    }
  };
  visit(value, schema, path);
  return errors;
}

function defaultFor(blockType, field) {
  const block = blockSchemas.find((item) => item.properties.type.const === blockType);
  return block?.properties[field]?.default;
}

function duplicateKeyErrors(block, path, field) {
  const seen = new Set();
  const errors = [];
  block[field].forEach((item, index) => {
    if (!item || typeof item !== 'object' || typeof item.key !== 'string') return;
    if (seen.has(item.key)) errors.push({ path: `${path}.${field}[${index}].key`, message: `Duplicate key "${item.key}".` });
    seen.add(item.key);
  });
  return errors;
}

function visitNestedBlocks(block, path, depth, visitor) {
  visitor(block, path, depth);
  if (!block || typeof block !== 'object' || Array.isArray(block)) return;
  if (Array.isArray(block.blocks)) {
    block.blocks.forEach((child, idx) => visitNestedBlocks(child, `${path}.blocks[${idx}]`, depth + 1, visitor));
  }
  if ((block.type === 'tabs' || block.type === 'carousel') && Array.isArray(block.items)) {
    block.items.forEach((item, iIdx) => {
      if (Array.isArray(item?.blocks)) {
        item.blocks.forEach((child, idx) => visitNestedBlocks(child, `${path}.items[${iIdx}].blocks[${idx}]`, depth + 1, visitor));
      }
    });
  }
}

export function validateCard(card, config = {}) {
  const errors = validateSchemaValue(card);
  const warnings = [];
  const maxBlocks = config.maxBlocks ?? DEFAULT_MAX_BLOCKS;
  const maxCardBytes = config.maxCardBytes ?? DEFAULT_MAX_CARD_BYTES;
  const blocks = card && Array.isArray(card.blocks) ? card.blocks : [];
  if (Array.isArray(card?.blocks) && card.blocks.length > maxBlocks) {
    errors.push({ path: '.blocks', message: `Configured maxBlocks is ${maxBlocks}; received ${card.blocks.length}.` });
  }
  if (card?.computed && typeof card.computed === 'object' && !Array.isArray(card.computed)) {
    const scope = { ...(card.state || {}) };
    for (const [key, expr] of Object.entries(card.computed)) {
      if (typeof expr !== 'string') continue;
      try {
        scope[key] = evaluateFormula(expr, scope);
      } catch (error) {
        errors.push({ path: `.computed.${key}`, message: `Invalid formula: ${error.message}` });
      }
    }
  }
  blocks.forEach((rootBlock, rootIndex) => {
    visitNestedBlocks(rootBlock, `.blocks[${rootIndex}]`, 1, (block, path, depth) => {
      if (!block || typeof block !== 'object' || Array.isArray(block)) return;
      if (depth > MAX_NESTING_DEPTH) {
        errors.push({ path, message: `Block nesting exceeds maximum depth of ${MAX_NESTING_DEPTH}.` });
        return;
      }
      if (block.type === 'table' && Array.isArray(block.columns) && Array.isArray(block.rows)) {
        errors.push(...duplicateKeyErrors(block, path, 'columns'));
        const maxRows = block.maxRows ?? defaultFor('table', 'maxRows');
        if (block.rows.length > maxRows) warnings.push({ path: `${path}.rows`, message: `Showing ${maxRows} of ${block.rows.length} rows.` });
        const keys = block.columns.map((column) => column?.key).filter((key) => typeof key === 'string');
        block.rows.forEach((row, rowIndex) => {
          if (!row || typeof row !== 'object' || Array.isArray(row)) return;
          const missing = keys.filter((key) => !Object.hasOwn(row, key));
          if (missing.length) warnings.push({ path: `${path}.rows[${rowIndex}]`, message: `Missing column(s): ${missing.join(', ')}.` });
        });
      }
      if (block.type === 'form' && Array.isArray(block.fields)) {
        errors.push(...duplicateKeyErrors(block, path, 'fields'));
        block.fields.forEach((field, fIdx) => {
          if (field?.kind === 'slider' && typeof field.min === 'number' && typeof field.max === 'number' && field.min >= field.max) {
            errors.push({ path: `${path}.fields[${fIdx}].min`, message: 'Slider min must be less than max.' });
          }
        });
        if (Array.isArray(block.computed)) {
          const scope = { ...(card.state || {}), ...Object.fromEntries(block.fields.map((f) => [f.key, f.value ?? 0])) };
          block.computed.forEach((item, cIdx) => {
            if (typeof item?.expr !== 'string') return;
            try {
              evaluateFormula(item.expr, scope);
            } catch (error) {
              errors.push({ path: `${path}.computed[${cIdx}].expr`, message: `Invalid formula: ${error.message}` });
            }
          });
        }
        if (block.mode === 'send') warnings.push({ path: `${path}.mode`, message: 'Send mode submits immediately when the composer is empty.' });
        if (!card.id) warnings.push({ path: '.id', message: 'Stateful card has no stable id; local form values may reset on remount.' });
      }
      if (block.type === 'slider' && typeof block.min === 'number' && typeof block.max === 'number' && block.min >= block.max) {
        errors.push({ path: `${path}.min`, message: 'Slider min must be less than max.' });
      }
      if ((block.type === 'buttons' || block.type === 'button' || block.type === 'option_cards' || block.type === 'checklist' || block.type === 'follow_ups') && block.mode === 'send') {
        warnings.push({ path: `${path}.mode`, message: 'Send mode submits immediately when the composer is empty.' });
      }
      if (block.type === 'table' && block.sortable && !card.id) warnings.push({ path: '.id', message: 'Stateful card has no stable id; local sorting may reset on remount.' });
      if (block.type === 'progress' && typeof block.value === 'number' && typeof block.max === 'number' && block.value > block.max) {
        errors.push({ path: `${path}.value`, message: `Must not exceed max (${block.max}).` });
      }
      if (block.type === 'progress' && Array.isArray(block.items)) {
        block.items.forEach((item, itemIndex) => {
          const max = item?.max ?? 100;
          if (typeof item?.value === 'number' && typeof max === 'number' && item.value > max) {
            errors.push({ path: `${path}.items[${itemIndex}].value`, message: `Must not exceed max (${max}).` });
          }
        });
      }
      if (block.type === 'mermaid' && typeof block.code === 'string' && !block.code.trim()) {
        errors.push({ path: `${path}.code`, message: 'Must not be empty or whitespace.' });
      }
      if (block.type === 'gauge' && block.value === undefined && !block.expr) {
        errors.push({ path: `${path}.value`, message: 'Gauge requires either "value" or "expr".' });
      }
      if (block.type === 'stats' && Array.isArray(block.items)) {
        block.items.forEach((item, itemIndex) => {
          if (item && typeof item === 'object' && item.value === undefined && !item.expr) {
            errors.push({ path: `${path}.items[${itemIndex}].value`, message: 'Stat item requires either "value" or "expr".' });
          }
        });
      }
    });
  });
  let bytes = 0;
  try {
    bytes = encoder.encode(JSON.stringify(card)).byteLength;
    if (bytes > maxCardBytes) errors.push({ path: '$', message: `Normalized card is ${bytes} UTF-8 bytes; configured maxCardBytes is ${maxCardBytes}.` });
  } catch {
    errors.push({ path: '$', message: 'Card cannot be serialized as JSON.' });
  }
  return { ok: errors.length === 0, errors, warnings, blockCount: blocks.length };
}

function stripOuterFence(text) {
  const match = text.match(/^\s*```(?:gui|json|jsonc)?[^\n]*\n([\s\S]*?)\n```\s*$/i);
  return match ? match[1] : text;
}

function removeTrailingCommas(text) {
  let result = '';
  let inString = false;
  let escaped = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (inString) {
      result += char;
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') {
      inString = true;
      result += char;
      continue;
    }
    if (char === ',') {
      let next = index + 1;
      while (/\s/.test(text[next] || '')) next += 1;
      if (text[next] === '}' || text[next] === ']') continue;
    }
    result += char;
  }
  return result;
}

function repairMissingCommas(text) {
  let result = '';
  let inString = false;
  let escaped = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    result += char;
    if (inString) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') {
      inString = true;
      continue;
    }
    if (char === '}' || char === ']') {
      let next = index + 1;
      while (/\s/.test(text[next] || '')) next += 1;
      const upcoming = text[next];
      if (upcoming === '{' || upcoming === '[') {
        result += ',';
      }
    }
  }
  return result;
}

function repairBracketClosings(text) {
  const trimmed = text.trimEnd();
  if (!trimmed.endsWith('}') && !trimmed.endsWith(']')) return text;
  const stack = [];
  let result = '';
  let inString = false;
  let escaped = false;
  for (let index = 0; index < trimmed.length; index += 1) {
    const char = trimmed[index];
    if (inString) {
      result += char;
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') {
      inString = true;
      result += char;
      continue;
    }
    if (char === '{') {
      stack.push('}');
      result += char;
      continue;
    }
    if (char === '[') {
      stack.push(']');
      result += char;
      continue;
    }
    if (char === '}' || char === ']') {
      if (stack.length === 0) {
        const rest = trimmed.slice(index + 1).trim();
        if (!rest || /^[\s}\]]+$/.test(rest)) continue;
        result += char;
        continue;
      }
      const top = stack[stack.length - 1];
      if (char === top) {
        stack.pop();
        result += char;
        continue;
      }
      if (stack.length >= 2 && stack[stack.length - 2] === char) {
        result += stack.pop();
        result += stack.pop();
        continue;
      }
      const rest = trimmed.slice(index + 1).trim();
      if (!rest || /^[\s}\]]+$/.test(rest)) {
        result += stack.pop();
        continue;
      }
      result += char;
      continue;
    }
    result += char;
  }
  if (stack.length > 0 && stack.length <= 3) {
    while (stack.length) result += stack.pop();
  }
  return result;
}

function formatJsonError(text, error) {
  const msg = String(error?.message || 'Invalid JSON');
  const match = msg.match(/position\s+(\d+)/i);
  if (!match) return `Invalid JSON: ${msg}`;
  const pos = Number(match[1]);
  if (!Number.isFinite(pos)) return `Invalid JSON: ${msg}`;
  const start = Math.max(0, pos - 35);
  const end = Math.min(text.length, pos + 35);
  const snippet = `${text.slice(start, pos)}<<<HERE>>>${text.slice(pos, end)}`;
  return `Invalid JSON: ${msg} (near: ${JSON.stringify(snippet)})`;
}

const CHART_VARIANT_SHORTHANDS = new Set([
  'line', 'area', 'bar', 'scatter', 'pie', 'donut', 'radar', 'funnel', 'heatmap',
]);

const ITEMS_FIELD_ALIASES = {
  waterfall: 'spans',
  pipeline: 'stages',
  board: 'columns',
  changes: 'files',
  logs: 'entries',
  transcript: 'entries',
  acceptance: 'criteria',
  walkthrough: 'steps',
  plan: 'steps',
  quiz: 'questions',
  hotspots: 'points',
  map: 'pins',
  roadmap: 'phases',
  segmented_bar: 'segments',
  tree: 'nodes',
  calendar_heatmap: 'cells',
  diff: 'hunks',
};

function normalizeBlock(block, depth = 0) {
  if (!block || typeof block !== 'object' || Array.isArray(block) || depth > 10) return block;
  let working = block;
  let changed = false;
  if (typeof working.type === 'string') {
    const lowerType = working.type.trim().toLowerCase();
    if (CHART_VARIANT_SHORTHANDS.has(lowerType) && Array.isArray(working.series) && !Object.hasOwn(working, 'variant')) {
      working = { ...working, type: 'chart', variant: lowerType };
      changed = true;
    }
  }
  const canonical = typeof working.type === 'string' ? canonicalizeBlockType(working.type) : working.type;
  const nextType = (typeof canonical === 'string' && blockTypes.has(canonical)) ? canonical : working.type;
  if (nextType !== working.type) {
    working = { ...working, type: nextType };
    changed = true;
  }
  if (Object.hasOwn(ITEMS_FIELD_ALIASES, nextType)) {
    const targetField = ITEMS_FIELD_ALIASES[nextType];
    if (!Object.hasOwn(working, targetField) && Array.isArray(working.items)) {
      const { items, ...rest } = working;
      working = { ...rest, [targetField]: items };
      changed = true;
    }
  }
  let nextBlocks = working.blocks;
  if (Array.isArray(working.blocks)) {
    nextBlocks = working.blocks.map((child) => {
      const normalized = normalizeBlock(child, depth + 1);
      if (normalized !== child) changed = true;
      return normalized;
    });
  }
  let nextItems = working.items;
  if ((nextType === 'tabs' || nextType === 'carousel') && Array.isArray(working.items)) {
    nextItems = working.items.map((item) => {
      if (!item || typeof item !== 'object' || !Array.isArray(item.blocks)) return item;
      let itemChanged = false;
      const mapped = item.blocks.map((child) => {
        const normalized = normalizeBlock(child, depth + 1);
        if (normalized !== child) itemChanged = true;
        return normalized;
      });
      if (!itemChanged) return item;
      changed = true;
      return { ...item, blocks: mapped };
    });
  }
  if (!changed) return block;
  const copy = { ...working };
  if (nextBlocks !== working.blocks) copy.blocks = nextBlocks;
  if (nextItems !== working.items) copy.items = nextItems;
  return copy;
}

export function normalizeCard(value) {
  if (Array.isArray(value)) return { version: DSL_VERSION, blocks: value.map((b) => normalizeBlock(b)) };
  if (value !== null && typeof value === 'object') {
    const lowerType = typeof value.type === 'string' ? value.type.trim().toLowerCase() : '';
    const canonical = typeof value.type === 'string' ? canonicalizeBlockType(value.type) : null;
    if ((canonical && blockTypes.has(canonical)) || (CHART_VARIANT_SHORTHANDS.has(lowerType) && Array.isArray(value.series))) {
      return { version: DSL_VERSION, blocks: [normalizeBlock(value)] };
    }
    if (Array.isArray(value.blocks)) {
      let changed = false;
      const blocks = value.blocks.map((b) => {
        const normalized = normalizeBlock(b);
        if (normalized !== b) changed = true;
        return normalized;
      });
      return changed ? { ...value, blocks } : value;
    }
  }
  return value;
}

export function parseCard(input) {
  let value = input;
  if (typeof input === 'string') {
    const text = stripOuterFence(input.replace(/^\uFEFF/, '').trim());
    try {
      value = JSON.parse(text);
    } catch {
      try {
        value = JSON.parse(removeTrailingCommas(text));
      } catch {
        try {
          value = JSON.parse(removeTrailingCommas(repairMissingCommas(text)));
        } catch {
          try {
            value = JSON.parse(removeTrailingCommas(repairBracketClosings(repairMissingCommas(text))));
          } catch (error) {
            return { ok: false, errors: [{ path: '$', message: formatJsonError(text, error) }] };
          }
        }
      }
    }
  }
  const card = normalizeCard(value);
  if (card === null || typeof card !== 'object' || Array.isArray(card)) {
    return { ok: false, errors: [{ path: '$', message: 'Expected a card object, a block object, or an array of blocks.' }] };
  }
  return { ok: true, card };
}

export function validateCardInput(input, config = {}) {
  const parsed = parseCard(input);
  if (!parsed.ok) return { ok: false, errors: parsed.errors, warnings: [], blockCount: 0 };
  return validateCard(parsed.card, config);
}

function streamError(message) {
  return { path: '$', message };
}

function createStreamState() {
  return { text: '', pos: 0, rootSet: false, root: undefined, stack: [], done: false, error: null, lastGood: null, lastGoodText: '' };
}

function scanString(text, start) {
  let escaped = false;
  let unicodeRemaining = 0;
  for (let index = start + 1; index < text.length; index += 1) {
    const char = text[index];
    if (unicodeRemaining > 0) {
      if (!/[0-9A-Fa-f]/.test(char)) return { error: 'Invalid Unicode escape in string.' };
      unicodeRemaining -= 1;
      continue;
    }
    if (escaped) {
      escaped = false;
      if (char === 'u') unicodeRemaining = 4;
      else if (!'"\\/bfnrt'.includes(char)) return { error: 'Invalid escape in string.' };
      continue;
    }
    if (char === '\\') {
      escaped = true;
      continue;
    }
    if (char === '"') {
      try {
        return { end: index + 1, value: JSON.parse(text.slice(start, index + 1)) };
      } catch {
        return { error: 'Invalid string value.' };
      }
    }
    if (char === '\n' || char === '\r') return { error: 'Unterminated string.' };
  }
  return { incomplete: true };
}

function isValueDelimiter(char) {
  return char !== undefined && /[\s,\]}]/.test(char);
}

function readStreamValue(state) {
  const text = state.text;
  const start = state.pos;
  const char = text[start];
  if (char === '{') {
    state.pos += 1;
    state.stack.push({ kind: 'object', value: {}, state: 'keyOrEnd', key: null, pendingKey: null });
    return { frame: true };
  }
  if (char === '[') {
    state.pos += 1;
    state.stack.push({ kind: 'array', value: [], state: 'valueOrEnd', key: null });
    return { frame: true };
  }
  if (char === '"') {
    const scanned = scanString(text, start);
    if (scanned.incomplete) return { incomplete: true };
    if (scanned.error) return { error: scanned.error };
    state.pos = scanned.end;
    return { value: scanned.value };
  }
  for (const [literal, value] of [['true', true], ['false', false], ['null', null]]) {
    if (text.startsWith(literal, start)) {
      const next = text[start + literal.length];
      if (next === undefined) return { incomplete: true };
      if (!isValueDelimiter(next)) return { error: `Invalid character after ${literal}.` };
      state.pos += literal.length;
      return { value };
    }
    if (literal.startsWith(text.slice(start)) && start < text.length) return { incomplete: true };
  }
  if (char === '-' || /[0-9]/.test(char || '')) {
    const match = text.slice(start).match(/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/);
    if (!match) {
      if (/^-?(?:0|[1-9]\d*)?(?:\.\d*)?(?:[eE][+-]?\d*)?$/.test(text.slice(start))) return { incomplete: true };
      return { error: 'Invalid number.' };
    }
    const remainder = text.slice(start + match[0].length);
    if (remainder === '.' || /^[eE][+-]?$/.test(remainder)) return { incomplete: true };
    const next = text[start + match[0].length];
    if (next === undefined) return { incomplete: true };
    if (!isValueDelimiter(next)) return { error: 'Invalid character after number.' };
    state.pos += match[0].length;
    return { value: Number(match[0]) };
  }
  if (char === undefined) return { incomplete: true };
  return { error: `Unexpected character ${JSON.stringify(char)}.` };
}

function attachValue(state, frame, value) {
  if (frame.kind === 'array') frame.value.push(value);
  else frame.value[frame.pendingKey] = value;
}

function closeFrame(state, frame) {
  state.stack.pop();
  state.pos += 1;
  const parent = state.stack[state.stack.length - 1];
  if (parent) attachValue(state, parent, frame.value);
  else {
    state.root = frame.value;
    state.rootSet = true;
  }
}

function consumeStream(state) {
  while (true) {
    while (/\s/.test(state.text[state.pos] || '')) state.pos += 1;
    if (state.stack.length === 0) {
      if (!state.rootSet) {
        const read = readStreamValue(state);
        if (read.incomplete) return;
        if (read.error) throw new Error(read.error);
        if (read.frame) continue;
        state.root = read.value;
        state.rootSet = true;
        continue;
      }
      if (state.pos < state.text.length) throw new Error('Unexpected content after the JSON value.');
      state.done = true;
      return;
    }
    const frame = state.stack[state.stack.length - 1];
    if (frame.kind === 'object') {
      if (frame.state === 'keyOrEnd' || frame.state === 'key') {
        if (state.text[state.pos] === '}') {
          if (frame.state === 'key') throw new Error('Trailing comma in object.');
          closeFrame(state, frame);
          continue;
        }
        if (state.text[state.pos] === undefined) return;
        if (state.text[state.pos] !== '"') throw new Error('Expected an object key.');
        const scanned = scanString(state.text, state.pos);
        if (scanned.incomplete) return;
        if (scanned.error) throw new Error(scanned.error);
        frame.pendingKey = scanned.value;
        state.pos = scanned.end;
        frame.state = 'colon';
        continue;
      }
      if (frame.state === 'colon') {
        if (state.text[state.pos] === undefined) return;
        if (state.text[state.pos] !== ':') throw new Error('Expected ":" after object key.');
        state.pos += 1;
        frame.state = 'value';
        continue;
      }
      if (frame.state === 'value') {
        const read = readStreamValue(state);
        if (read.incomplete) return;
        if (read.error) throw new Error(read.error);
        frame.state = 'commaOrEnd';
        if (read.frame) continue;
        attachValue(state, frame, read.value);
        continue;
      }
      if (frame.state === 'commaOrEnd') {
        if (state.text[state.pos] === '}') {
          closeFrame(state, frame);
          continue;
        }
        if (state.text[state.pos] === ',') {
          state.pos += 1;
          frame.state = 'key';
          continue;
        }
        if (state.text[state.pos] === undefined) return;
        throw new Error('Expected "," or "}" in object.');
      }
    } else {
      if (frame.state === 'valueOrEnd' || frame.state === 'value') {
        if (frame.state === 'valueOrEnd' && state.text[state.pos] === ']') {
          closeFrame(state, frame);
          continue;
        }
        const read = readStreamValue(state);
        if (read.incomplete) return;
        if (read.error) throw new Error(read.error);
        frame.state = 'commaOrEnd';
        if (read.frame) continue;
        attachValue(state, frame, read.value);
        continue;
      }
      if (frame.state === 'commaOrEnd') {
        if (state.text[state.pos] === ']') {
          closeFrame(state, frame);
          continue;
        }
        if (state.text[state.pos] === ',') {
          state.pos += 1;
          frame.state = 'value';
          continue;
        }
        if (state.text[state.pos] === undefined) return;
        throw new Error('Expected "," or "]" in array.');
      }
    }
  }
}

function streamCandidate(state) {
  if (!state.rootSet && state.stack.length === 0) return { card: null, title: '' };
  const root = state.rootSet ? state.root : state.stack[0]?.value;
  if (Array.isArray(root)) {
    return root.length ? { card: normalizeCard(root), title: '' } : { card: null, title: '' };
  }
  if (root !== null && typeof root === 'object' && !Array.isArray(root)) {
    const canonical = typeof root.type === 'string' ? canonicalizeBlockType(root.type) : null;
    if (canonical && blockTypes.has(canonical)) {
      if (!state.rootSet) return { card: null, title: '' };
      const normalized = normalizeCard(root);
      const validation = validateCard(normalized);
      return validation.ok
        ? { card: normalized, title: '' }
        : { card: null, title: '', invalid: true, errors: validation.errors };
    }
    let blocks = Array.isArray(root.blocks) ? root.blocks : [];
    if (!blocks.length && !state.rootSet && state.stack[0]?.kind === 'object' && state.stack[0]?.pendingKey === 'blocks' && state.stack[1]?.kind === 'array') {
      blocks = state.stack[1].value;
    }
    const card = normalizeCard({ ...root, version: root.version ?? DSL_VERSION, blocks });
    return {
      card: blocks.length ? card : null,
      title: typeof root.title === 'string' ? root.title : '',
      invalid: blocks.length > 0,
    };
  }
  return { card: null, title: '' };
}

export function parseCardStream(code, previous, options = {}) {
  if (options.final) {
    const parsed = parseCard(code);
    if (!parsed.ok) return { status: 'error', card: null, title: '', errors: parsed.errors, state: previous || createStreamState() };
    const validation = validateCard(parsed.card, options);
    if (!validation.ok) return { status: 'error', card: null, title: '', errors: validation.errors, state: previous || createStreamState() };
    return { status: 'card', card: parsed.card, title: parsed.card.title || '', errors: [], state: previous || createStreamState() };
  }
  let state = previous;
  if (!state || !code.startsWith(state.text)) state = createStreamState();
  if (state.error) return { status: 'error', card: state.lastGood, title: '', errors: [state.error], state };
  state.text = code;
  try {
    consumeStream(state);
  } catch (error) {
    state.error = streamError(error.message);
    return { status: 'error', card: state.lastGood, title: '', errors: [state.error], state };
  }
  const candidate = streamCandidate(state);
  if (candidate.invalid) {
    const candidateErrors = candidate.errors?.length ? candidate.errors : validateCard(candidate.card, options).errors;
    if (candidateErrors.length) {
      state.error = candidateErrors[0];
      return { status: 'error', card: state.lastGood, title: candidate.title || '', errors: candidateErrors, state };
    }
  }
  if (candidate.card) {
    const validation = validateCard(candidate.card, options);
    if (validation.ok) {
      const text = JSON.stringify(candidate.card);
      const changed = text !== state.lastGoodText;
      state.lastGood = JSON.parse(text);
      state.lastGoodText = text;
      return { status: 'card', card: state.lastGood, title: candidate.title || '', errors: [], changed, state };
    }
    state.error = validation.errors[0];
    return { status: 'error', card: state.lastGood, title: candidate.title || '', errors: validation.errors, state };
  }
  return { status: state.done ? 'error' : 'partial', card: state.lastGood, title: candidate.title || '', errors: state.done ? [streamError('Card is empty or incomplete.')] : [], state };
}

function describeType(schema, depth = 0, seen = new Set()) {
  if (!schema || depth > 4) return 'value';
  if (schema.$ref) {
    const name = schema.$ref.split('/').pop();
    if (name === 'block') return 'block';
    if (name === 'treeNode') return 'treeNode';
    if (seen.has(name)) return name.toLowerCase();
    const nextSeen = new Set(seen).add(name);
    return describeType(resolveRef(dslSchema, schema.$ref), depth + 1, nextSeen);
  }
  if (Object.hasOwn(schema, 'const')) return JSON.stringify(schema.const);
  if (schema.enum) return schema.enum.map((value) => JSON.stringify(value)).join('|');
  if (schema.oneOf) return schema.oneOf.map((branch) => describeType(branch, depth + 1, seen)).join('|');
  if (schema.type === 'array') return `array<${describeType(schema.items, depth + 1, seen)}>`;
  if (schema.type === 'object') {
    const fields = Object.entries(schema.properties || {}).map(([key, value]) => `${key}${schema.required?.includes(key) ? '' : '?'}: ${describeType(value, depth + 1, seen)}`);
    return `{${fields.join(', ')}}`;
  }
  return schema.type || 'value';
}

export function getBlockExample(type) {
  const canonical = canonicalizeBlockType(type);
  const entry = BLOCK_CATALOG_BY_TYPE[canonical];
  return entry?.example ? structuredClone(entry.example) : null;
}

export function getBlockCatalog() {
  return blockSchemas.map((schema) => {
    const type = schema.properties.type.const;
    const meta = BLOCK_CATALOG_BY_TYPE[type];
    return {
      type,
      group: meta?.group || 'content',
      description: meta?.description || '',
      required: schema.required.filter((field) => field !== 'type'),
      fields: Object.entries(schema.properties).filter(([key]) => key !== 'type').map(([key, value]) => ({
        name: key,
        type: describeType(value),
        required: schema.required.includes(key),
        enum: value.enum,
        default: value.default,
      })),
    };
  });
}

export function getSpec(config = {}) {
  return {
    version: DSL_VERSION,
    schema: dslSchema.$id,
    groups: BLOCK_GROUPS,
    blockCount: blockSchemas.length,
    blocks: getBlockCatalog(),
    limits: {
      maxBlocks: config.maxBlocks ?? DEFAULT_MAX_BLOCKS,
      maxCardBytes: config.maxCardBytes ?? DEFAULT_MAX_CARD_BYTES,
      maxNestingDepth: MAX_NESTING_DEPTH,
    },
    semantics: [
      'table column keys and form field keys must be unique',
      'all numbers must be finite',
      'progress item value must not exceed max',
      'slider min must be less than max',
      'nested layout blocks may not exceed depth 6',
      'computed formula expressions must use safe arithmetic/function syntax',
      'select fields require options',
      'mermaid block code must contain non-whitespace text',
      'table rows beyond maxRows are truncated with a warning',
      'send mode and stateful cards without id produce warnings',
    ],
  };
}

function fieldTable(filterTypes = null) {
  const target = filterTypes
    ? blockSchemas.filter((schema) => filterTypes.includes(schema.properties.type.const))
    : blockSchemas;
  return target.map((schema) => {
    const fields = Object.entries(schema.properties).filter(([key]) => key !== 'type').map(([key, value]) => {
      const optional = schema.required.includes(key) ? '' : '?';
      return `${key}${optional}=${describeType(value)}`;
    });
    return `- ${schema.properties.type.const}: ${fields.join('; ')}`;
  }).join('\n');
}

function compactFieldHint(schema) {
  const required = new Set(schema.required || []);
  return Object.entries(schema.properties || {})
    .filter(([key]) => key !== 'type')
    .map(([key, prop]) => {
      const req = required.has(key) ? '' : '?';
      if (prop.type === 'array' && prop.items?.properties) {
        const itemReq = new Set(prop.items.required || []);
        const sub = Object.keys(prop.items.properties)
          .filter((k) => itemReq.has(k))
          .join(',');
        return sub ? `${key}${req}[{${sub}}]` : `${key}${req}[]`;
      }
      if (prop.enum && prop.enum.length <= 9) return `${key}${req}(${prop.enum.join('|')})`;
      return `${key}${req}`;
    })
    .join(', ');
}

function groupDirectory() {
  const schemaByType = Object.fromEntries(blockSchemas.map((s) => [s.properties.type.const, s]));
  return BLOCK_GROUPS.map((group) => {
    const entries = BLOCK_CATALOG_ENTRIES.filter((entry) => entry.group === group);
    const lines = entries.map((entry) => {
      const s = schemaByType[entry.type];
      return `  - ${entry.type}: ${compactFieldHint(s)}`;
    });
    return `### ${group} (${entries.length})\n${lines.join('\n')}`;
  }).join('\n');
}

const VISUAL_BIAS_LEADS = {
  conservative: 'Default to prose. Render a diagram or card only when explicitly requested or when raw text clearly fails (charts, complex flows, forms):',
  balanced: 'Before answering, check whether your response hits any trigger below. When it does, render the visual directly alongside a brief takeaway instead of writing a wall of plain Markdown:',
  proactive: 'Default to visual-first answers whenever the response contains structure, steps, comparisons, metrics, or choices — pair a short takeaway with a Mermaid diagram or gui card, and use plain text only for trivial 1–2 sentence replies:',
};

const QUICK_EXAMPLE_JSON = JSON.stringify({
  version: 1,
  id: 'migration-pick',
  title: '迁移方案选择',
  blocks: [
    {
      type: 'option_cards',
      commentable: true,
      allowOther: true,
      mode: 'queue',
      items: [
        { title: '双活原地灰度', description: '零停机，需双写校验', badge: '推荐', tone: 'success' },
        { title: '低峰停机割接', description: '实现简单，停机约 15 分钟', tone: 'warn' },
      ],
    },
  ],
}, null, 2);

const TRIGGER_MAP = [
  '- **Explain how something works** (architecture, request flow, call chain, state machine, ER/class diagram, module tree) → ```mermaid diagram (or `tree` for file/module hierarchies).',
  '- **Code review, debugging, CI, or PR summary** (2+ review issues, stack trace, filtered logs, test/coverage/diff report, latency trace) → `findings(commentable:true)`, `diff`, `stack_trace`, `logs`, `tests`, `coverage`, `changes`, `pull_request`, `pipeline`, `waterfall`, `benchmark`.',
  '- **Ask user to approve a plan or give multi-point feedback** (multi-step refactor, release checklist, risky edits) → `plan` or `checklist` with `commentable:true`, `allowOther:true`, `mode:"queue"`.',
  '- **Compare 2–4 options or ask user to pick a direction** (tech choice, architecture trade-off, design review) → `option_cards`, `decision` (weighted sliders), or `compare` with `allowOther:true` and `mode:"queue"|"draft"`.',
  '- **Track progress, schedule, or editable copy** → `roadmap`, `timeline`, `board`, `status`, `acceptance`, `draft`.',
  '- **Present numbers, trends, proportions, or sortable data** → `chart`, `treemap`, `stats`/`metric`, or `table(sortable:true)`.',
  '- **Cost, capacity, or multi-parameter "what-if" estimation** → `state` + `computed` + `slider`/`stepper`/`choice`/`toggle` + live `metric`/`gauge`(`expr`) so users tune numbers locally with zero model calls.',
  '- **Teach or onboard** → `walkthrough`, `flashcards`, `quiz`.',
];

export function promptText(mode = 'standard', config = {}) {
  if (mode === 'off') return '';
  const maxBlocks = config.maxBlocks ?? DEFAULT_MAX_BLOCKS;
  const maxCardBytes = config.maxCardBytes ?? DEFAULT_MAX_CARD_BYTES;
  const visualBias = Object.hasOwn(VISUAL_BIAS_LEADS, config.visualBias) ? config.visualBias : 'balanced';
  const rules = [
    `Default path: one focused \`\`\`gui JSON card (1..${maxBlocks} blocks, nesting depth <= ${MAX_NESTING_DEPTH}, at most ${maxCardBytes} normalized UTF-8 bytes), or standalone \`\`\`mermaid. Prefer 1–2 concise cards over one huge deeply nested card.`,
    'Card shape: {"version":1,"id?":"stable","title?":"","subtitle?":"","state?":{},"computed?":{},"blocks":[...],"caption?":""}. Place id only on the card object, never inside a block. Give stateful cards (form, slider, sortable table, tabs) a stable card-level id.',
    'Call render_ui for same-turn validation on complex or multi-tab cards; rejected cards are not rendered.',
    'Valid pretty-printed JSON only (no comments, no trailing commas; use 「」 instead of unescaped " in Chinese text). All chart variants (line|area|bar|scatter|pie|donut|radar|funnel|heatmap) use type:"chart" (never type:"radar").',
    'Local reactivity: bind inputs via bind:"var" to state; derive live values in computed (round/min/max/clamp/sum/avg/fmt/pct + arithmetic/ternary) and interpolate ${var} in text/prompts with zero model calls.',
    'mode: "draft" (default, appends to composer); "queue" (recommended whenever users may select multiple items, add inline comments, or use Other in the reply dock); "send" (only for unambiguous reversible single choices). Prompts must be self-contained next user messages.',
  ];
  let text = [
    '# GenUI Gallery',
    '',
    'You have a live visual UI renderer supporting ```mermaid diagrams (zoomable SVG) and ```gui JSON cards (91 blocks across 10 groups). Users do NOT need to mention "gui", "chart", "card", or "mermaid".',
    '',
    `## Decision rule (${visualBias})`,
    VISUAL_BIAS_LEADS[visualBias],
    '',
    ...TRIGGER_MAP,
    '',
    'Skip visuals for short factual Q&A, single-paragraph explanations, trivial edits, or raw source code the user asked you to write (use normal code fences).',
    '',
    '## Quick example',
    '```gui',
    QUICK_EXAMPLE_JSON,
    '```',
    '',
    '## Rules',
    ...rules.map((rule, index) => `${index + 1}. ${rule}`),
  ].join('\n');
  if (mode === 'mini') return text;
  if (mode === 'standard') {
    text += `\n\n## Block catalog (${blockSchemas.length} blocks, required fields without ?)\n${groupDirectory()}\n`;
    return text;
  }
  text += `\n\n## All block fields (${blockSchemas.length} blocks)\n${fieldTable()}\n`;
  text += '\n## Gallery examples\n';
  text += galleryCards.map((card) => `- ${card.id}: ${JSON.stringify(card)}`).join('\n');
  text += `\n\n## Stable card ids\n${galleryCards.map((card) => card.id).join(', ')}\n`;
  return text;
}
