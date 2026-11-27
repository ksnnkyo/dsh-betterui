window.__ModuleLoader__.load({
  id: '@local/dsh-genui-gallery',
  factory(require) {
    const React = require('react');
const DSL = (() => {
const dslSchema = {"$schema":"https://json-schema.org/draft/2020-12/schema","$id":"urn:dsh-genui-gallery:dsl:1","title":"dsh-genui-gallery card DSL","description":"Canonical machine-readable contract for version 1 GUI cards. Semantic checks that JSON Schema cannot express are implemented by lib/dsl.js.","$comment":"Semantic checks: duplicate table.columns/form.fields keys; finite numeric values; progress value <= max; configured maxBlocks and maxCardBytes; table maxRows truncation warning; send-mode warnings; stable-id warning for stateful cards.","type":"object","additionalProperties":false,"required":["version","blocks"],"properties":{"version":{"const":1},"title":{"type":"string","maxLength":200},"subtitle":{"type":"string","maxLength":300},"blocks":{"type":"array","minItems":1,"maxItems":24,"items":{"$ref":"#/$defs/block"}},"caption":{"type":"string","maxLength":500},"id":{"type":"string","minLength":1,"maxLength":128,"pattern":"^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$"}},"$defs":{"tone":{"type":"string","enum":["neutral","info","success","warn","error"],"default":"neutral"},"actionMode":{"type":"string","enum":["draft","send"],"default":"draft"},"key":{"type":"string","minLength":1,"maxLength":80,"pattern":"^[A-Za-z0-9][A-Za-z0-9._:-]{0,79}$"},"scalar":{"oneOf":[{"type":"string","maxLength":2000},{"type":"number"},{"type":"boolean"}]},"cell":{"oneOf":[{"$ref":"#/$defs/scalar"},{"type":"null"}]},"block":{"oneOf":[{"$ref":"#/$defs/text"},{"$ref":"#/$defs/callout"},{"$ref":"#/$defs/stats"},{"$ref":"#/$defs/kv"},{"$ref":"#/$defs/list"},{"$ref":"#/$defs/chart"},{"$ref":"#/$defs/table"},{"$ref":"#/$defs/form"},{"$ref":"#/$defs/buttons"},{"$ref":"#/$defs/progress"},{"$ref":"#/$defs/timeline"},{"$ref":"#/$defs/divider"},{"$ref":"#/$defs/code"},{"$ref":"#/$defs/mermaid"}]},"text":{"type":"object","additionalProperties":false,"required":["type","text"],"properties":{"type":{"const":"text"},"text":{"type":"string","minLength":1,"maxLength":4000},"tone":{"$ref":"#/$defs/tone"},"strong":{"type":"boolean","default":false}}},"callout":{"type":"object","additionalProperties":false,"required":["type","text"],"properties":{"type":{"const":"callout"},"title":{"type":"string","maxLength":200},"text":{"type":"string","minLength":1,"maxLength":4000},"tone":{"$ref":"#/$defs/tone"}}},"stats":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"stats"},"items":{"type":"array","minItems":2,"maxItems":4,"items":{"type":"object","additionalProperties":false,"required":["label","value"],"properties":{"label":{"type":"string","minLength":1,"maxLength":120},"value":{"oneOf":[{"type":"number"},{"type":"string","maxLength":80}]},"delta":{"oneOf":[{"type":"number"},{"type":"string","maxLength":80}]},"hint":{"type":"string","maxLength":240}}}}}},"kv":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"kv"},"items":{"type":"array","minItems":1,"maxItems":12,"items":{"type":"object","additionalProperties":false,"required":["k","v"],"properties":{"k":{"type":"string","minLength":1,"maxLength":120},"v":{"$ref":"#/$defs/scalar"}}}},"columns":{"type":"integer","minimum":1,"maximum":4,"default":2}}},"list":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"list"},"items":{"type":"array","minItems":1,"maxItems":20,"items":{"oneOf":[{"type":"string","minLength":1,"maxLength":500},{"type":"object","additionalProperties":false,"required":["text"],"properties":{"text":{"type":"string","minLength":1,"maxLength":500},"hint":{"type":"string","maxLength":240}}}]}},"ordered":{"type":"boolean","default":false}}},"chart":{"type":"object","additionalProperties":false,"required":["type","variant","series"],"properties":{"type":{"const":"chart"},"variant":{"type":"string","enum":["line","area","bar","scatter"]},"series":{"type":"array","minItems":1,"maxItems":6,"items":{"type":"object","additionalProperties":false,"required":["name","points"],"properties":{"name":{"type":"string","minLength":1,"maxLength":120},"points":{"type":"array","minItems":1,"maxItems":200,"items":{"type":"object","additionalProperties":false,"required":["x","y"],"properties":{"x":{"oneOf":[{"type":"number"},{"type":"string","maxLength":120}]},"y":{"type":"number"}}}}}}},"stacked":{"type":"boolean","default":false},"smooth":{"type":"boolean","default":true,"description":"Only applies to line and area variants."},"yMin":{"type":"number"},"yMax":{"type":"number"},"legend":{"type":"boolean","default":true}}},"table":{"type":"object","additionalProperties":false,"required":["type","columns","rows"],"properties":{"type":{"const":"table"},"columns":{"type":"array","minItems":1,"maxItems":12,"items":{"type":"object","additionalProperties":false,"required":["key","title"],"properties":{"key":{"$ref":"#/$defs/key"},"title":{"type":"string","minLength":1,"maxLength":120},"align":{"type":"string","enum":["left","center","right"]},"format":{"type":"string","enum":["text","number","integer","percent","date"]}}}},"rows":{"type":"array","maxItems":500,"items":{"type":"object","additionalProperties":{"$ref":"#/$defs/cell"}}},"sortable":{"type":"boolean","default":false},"caption":{"type":"string","maxLength":240},"maxRows":{"type":"integer","minimum":1,"maximum":500,"default":50}}},"form":{"type":"object","additionalProperties":false,"required":["type","fields","submitPrompt"],"properties":{"type":{"const":"form"},"fields":{"type":"array","minItems":1,"maxItems":12,"items":{"type":"object","additionalProperties":false,"required":["key","label","kind"],"properties":{"key":{"$ref":"#/$defs/key"},"label":{"type":"string","minLength":1,"maxLength":120},"kind":{"type":"string","enum":["text","textarea","number","select","checkbox","date"]},"options":{"type":"array","minItems":1,"maxItems":20,"uniqueItems":true,"items":{"type":"string","minLength":1,"maxLength":120}},"value":{"oneOf":[{"type":"string","maxLength":2000},{"type":"number"},{"type":"boolean"}]}},"allOf":[{"if":{"properties":{"kind":{"const":"select"}},"required":["kind"]},"then":{"required":["options"]}}]}},"submitLabel":{"type":"string","minLength":1,"maxLength":80,"default":"提交"},"submitPrompt":{"type":"string","minLength":1,"maxLength":2000},"mode":{"$ref":"#/$defs/actionMode"}}},"buttons":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"buttons"},"items":{"type":"array","minItems":1,"maxItems":4,"items":{"type":"object","additionalProperties":false,"required":["label","prompt"],"properties":{"label":{"type":"string","minLength":1,"maxLength":120},"prompt":{"type":"string","minLength":1,"maxLength":2000},"tone":{"$ref":"#/$defs/tone"},"hint":{"type":"string","maxLength":240}}}},"mode":{"$ref":"#/$defs/actionMode"},"layout":{"type":"string","enum":["row","wrap","stack"],"default":"row"}}},"progress":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"progress"},"items":{"type":"array","minItems":1,"maxItems":8,"items":{"type":"object","additionalProperties":false,"required":["label","value"],"properties":{"label":{"type":"string","minLength":1,"maxLength":120},"value":{"type":"number","minimum":0},"max":{"type":"number","exclusiveMinimum":0},"tone":{"$ref":"#/$defs/tone"}}}},"showValue":{"type":"boolean","default":true}}},"timeline":{"type":"object","additionalProperties":false,"required":["type","items"],"properties":{"type":{"const":"timeline"},"items":{"type":"array","minItems":1,"maxItems":20,"items":{"type":"object","additionalProperties":false,"required":["label"],"properties":{"label":{"type":"string","minLength":1,"maxLength":120},"at":{"type":"string","maxLength":100},"text":{"type":"string","maxLength":1000},"tone":{"$ref":"#/$defs/tone"}}}}}},"divider":{"type":"object","additionalProperties":false,"required":["type"],"properties":{"type":{"const":"divider"},"label":{"type":"string","maxLength":120}}},"code":{"type":"object","additionalProperties":false,"required":["type","text"],"properties":{"type":{"const":"code"},"language":{"type":"string","maxLength":32,"pattern":"^[A-Za-z0-9_+.-]*$"},"text":{"type":"string","minLength":1,"maxLength":20000},"caption":{"type":"string","maxLength":240}}},"mermaid":{"type":"object","additionalProperties":false,"required":["type","code"],"properties":{"type":{"const":"mermaid"},"code":{"type":"string","minLength":1,"maxLength":20000},"caption":{"type":"string","maxLength":240}}}}};
const galleryOverview = {"version":1,"id":"gallery-overview","title":"发布健康度","subtitle":"最近 7 天的错误率与请求量","blocks":[{"type":"stats","items":[{"label":"请求量","value":"1.28M","delta":"+12.4%","hint":"相比上周"},{"label":"错误率","value":0.42,"delta":"-0.18%","hint":"越低越好"},{"label":"P95 延迟","value":"184ms","delta":"+8ms"},{"label":"可用性","value":"99.95%","delta":"达标"}]},{"type":"chart","variant":"area","series":[{"name":"请求量","points":[{"x":"周一","y":120},{"x":"周二","y":168},{"x":"周三","y":151},{"x":"周四","y":203},{"x":"周五","y":188},{"x":"周六","y":164},{"x":"周日","y":182}]}],"legend":false},{"type":"table","columns":[{"key":"service","title":"服务"},{"key":"requests","title":"请求量","format":"integer","align":"right"},{"key":"errors","title":"错误率","format":"percent"},{"key":"latency","title":"P95","format":"number"}],"rows":[{"service":"gateway","requests":428000,"errors":0.31,"latency":142},{"service":"chat","requests":356000,"errors":0.48,"latency":184},{"service":"tools","requests":298000,"errors":0.62,"latency":231},{"service":"storage","requests":198000,"errors":0.12,"latency":76}],"sortable":true,"maxRows":50,"caption":"点击列头可在本地排序"}],"caption":"数据为示例，不代表真实服务。"};
const galleryDecision = {"version":1,"id":"gallery-decision","title":"选择迁移策略","subtitle":"两种路径都需要先做一次完整备份","blocks":[{"type":"callout","title":"建议","text":"如果停机窗口小于 30 分钟，优先选择原地迁移，并准备可重复执行的回滚脚本。","tone":"info"},{"type":"kv","columns":2,"items":[{"k":"预计停机","v":"18 分钟"},{"k":"数据搬迁","v":"在线"},{"k":"回滚窗口","v":"24 小时"},{"k":"需要审批","v":true}]},{"type":"buttons","layout":"wrap","items":[{"label":"原地迁移","prompt":"选择原地迁移。请给出完整迁移脚本、验证清单和回滚步骤。","tone":"success","hint":"停机时间更短"},{"label":"停机迁移","prompt":"选择停机迁移。请给出备份、切换、校验和回滚的完整步骤。","hint":"实现更简单"},{"label":"先看风险","prompt":"请比较原地迁移和停机迁移的主要风险，并给出决策建议。","tone":"info"}]}]};
const galleryProject = {"version":1,"id":"gallery-project","title":"迁移进度","blocks":[{"type":"progress","showValue":true,"items":[{"label":"资产盘点","value":100,"max":100,"tone":"success"},{"label":"数据迁移","value":68,"max":100,"tone":"info"},{"label":"联调验证","value":35,"max":100,"tone":"warn"},{"label":"上线准备","value":12,"max":100}]},{"type":"timeline","items":[{"label":"项目启动","at":"11 月 2 日","text":"确认范围与负责人","tone":"success"},{"label":"首次迁移","at":"11 月 12 日","text":"完成 68% 数据搬迁","tone":"info"},{"label":"全量验证","at":"11 月 20 日","text":"校验一致性与性能","tone":"warn"},{"label":"正式上线","at":"11 月 27 日","text":"切换流量并观察"}]},{"type":"list","ordered":true,"items":[{"text":"确认回滚责任人","hint":"发布负责人"},{"text":"完成压测基线","hint":"性能小组"},{"text":"通知业务方停机窗口"}]}]};
const galleryReference = {"version":1,"id":"gallery-reference","title":"本地运行配置","blocks":[{"type":"text","text":"以下配置适用于开发环境。生产环境请通过密钥管理服务注入凭据。","tone":"neutral","strong":true},{"type":"divider","label":"配置示例"},{"type":"code","language":"json","caption":"config.json","text":"{\n  \"profile\": \"desktop\",\n  \"port\": 5173,\n  \"charts\": true\n}"},{"type":"callout","title":"安全提示","text":"不要把访问令牌提交到版本库。","tone":"warn"}],"caption":"代码仅作为纯文本展示。"};
const galleryCharts = {"version":1,"id":"gallery-charts","title":"图表边界示例","subtitle":"折线、面积、柱状和散点","blocks":[{"type":"chart","variant":"line","smooth":true,"series":[{"name":"本周","points":[{"x":0,"y":-2},{"x":1,"y":0},{"x":2,"y":4},{"x":3,"y":2}]},{"name":"上周","points":[{"x":0,"y":-1},{"x":1,"y":1},{"x":2,"y":2},{"x":3,"y":5}]}]},{"type":"chart","variant":"bar","series":[{"name":"完成","points":[{"x":"设计","y":8},{"x":"开发","y":6},{"x":"测试","y":3}]},{"name":"剩余","points":[{"x":"设计","y":2},{"x":"开发","y":4},{"x":"测试","y":7}]}],"stacked":true},{"type":"chart","variant":"scatter","series":[{"name":"样本","points":[{"x":1,"y":2},{"x":2,"y":5},{"x":4,"y":3},{"x":7,"y":8}]}],"legend":false}]};
const galleryForm = {"version":1,"id":"gallery-form","title":"生成部署方案","subtitle":"填写后回填到输入框，不会直接发送","blocks":[{"type":"form","mode":"draft","submitLabel":"生成方案","submitPrompt":"请根据以下参数生成一套可执行的部署方案，包含 prerequisites、steps、verification 和 rollback：","fields":[{"key":"name","label":"项目名称","kind":"text","value":"dsh-my-plugin"},{"key":"profile","label":"运行环境","kind":"select","options":["desktop","server","edge"],"value":"desktop"},{"key":"port","label":"端口","kind":"number","value":5173},{"key":"charts","label":"启用图表","kind":"checkbox","value":true},{"key":"release","label":"发布日期","kind":"date","value":"2026-11-27"},{"key":"notes","label":"补充说明","kind":"textarea","value":"需要兼容 Node 24。"}]},{"type":"table","columns":[{"key":"item","title":"检查项"},{"key":"status","title":"状态"}],"rows":[{"item":"备份数据库","status":"pending"},{"item":"准备回滚镜像","status":"ready"}],"caption":"示例检查清单"}]};
const galleryDiagram = {"version":1,"id":"gallery-diagram","title":"请求处理架构与流程","subtitle":"网关鉴权、缓存与后端服务流转","blocks":[{"type":"mermaid","code":"flowchart LR\n  Client[客户端] --> Gateway[API 网关]\n  Gateway --> Auth{鉴权}\n  Auth -- 失败 --> Reject[401 拒绝]\n  Auth -- 通过 --> Cache[(Redis 缓存)]\n  Cache -- 命中 --> Resp[返回结果]\n  Cache -- 未命中 --> Service[业务服务] --> DB[(主数据库)] --> Resp","caption":"核心请求链路示意图"},{"type":"kv","columns":3,"items":[{"k":"缓存命中率","v":"92.4%"},{"k":"鉴权耗时","v":"4ms"},{"k":"降级策略","v":"只读回源"}]}]};

const DSL_VERSION = 1;
const DEFAULT_MAX_BLOCKS = 24;
const DEFAULT_MAX_CARD_BYTES = 262144;
const galleryCards = [
  galleryOverview,
  galleryDecision,
  galleryProject,
  galleryReference,
  galleryCharts,
  galleryForm,
  galleryDiagram,
];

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

function validateSchemaValue(value, schema = dslSchema, path = '', root = dslSchema) {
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
      if (path === '' && currentPath.startsWith('.blocks[')) {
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
          const exact = attempts.find((attempt) => branchAffinity(attempt.branch, block) === 100);
          if (exact) {
            errors.push(...exact.errors);
            return;
          }
        }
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
        }
        else if (node.additionalProperties && typeof node.additionalProperties === 'object') visit(current[key], node.additionalProperties, childPath(currentPath, key));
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

function validateCard(card, config = {}) {
  const errors = validateSchemaValue(card);
  const warnings = [];
  const maxBlocks = config.maxBlocks ?? DEFAULT_MAX_BLOCKS;
  const maxCardBytes = config.maxCardBytes ?? DEFAULT_MAX_CARD_BYTES;
  const blocks = card && Array.isArray(card.blocks) ? card.blocks : [];
  if (Array.isArray(card?.blocks) && card.blocks.length > maxBlocks) {
    errors.push({ path: '.blocks', message: `Configured maxBlocks is ${maxBlocks}; received ${card.blocks.length}.` });
  }
  blocks.forEach((block, index) => {
    if (!block || typeof block !== 'object' || Array.isArray(block)) return;
    const path = `.blocks[${index}]`;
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
      if (block.mode === 'send') warnings.push({ path: `${path}.mode`, message: 'Send mode submits immediately when the composer is empty.' });
      if (!card.id) warnings.push({ path: '.id', message: 'Stateful card has no stable id; local form values may reset on remount.' });
    }
    if (block.type === 'buttons' && block.mode === 'send') warnings.push({ path: `${path}.mode`, message: 'Send mode submits immediately when the composer is empty.' });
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

function normalizeCard(value) {
  if (Array.isArray(value)) return { version: DSL_VERSION, blocks: value };
  if (value !== null && typeof value === 'object' && blockTypes.has(value.type)) return { version: DSL_VERSION, blocks: [value] };
  return value;
}

function parseCard(input) {
  let value = input;
  if (typeof input === 'string') {
    const text = stripOuterFence(input.replace(/^\uFEFF/, '').trim());
    try {
      value = JSON.parse(text);
    } catch {
      try {
        value = JSON.parse(removeTrailingCommas(text));
      } catch (error) {
        return { ok: false, errors: [{ path: '$', message: `Invalid JSON: ${error.message}` }] };
      }
    }
  }
  const card = normalizeCard(value);
  if (card === null || typeof card !== 'object' || Array.isArray(card)) {
    return { ok: false, errors: [{ path: '$', message: 'Expected a card object, a block object, or an array of blocks.' }] };
  }
  return { ok: true, card };
}

function validateCardInput(input, config = {}) {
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
    return root.length ? { card: { version: DSL_VERSION, blocks: root }, title: '' } : { card: null, title: '' };
  }
  if (root !== null && typeof root === 'object' && !Array.isArray(root)) {
    if (typeof root.type === 'string' && blockTypes.has(root.type)) {
      if (!state.rootSet) return { card: null, title: '' };
      const validation = validateCard({ version: DSL_VERSION, blocks: [root] });
      return validation.ok
        ? { card: { version: DSL_VERSION, blocks: [root] }, title: '' }
        : { card: null, title: '', invalid: true, errors: validation.errors };
    }
    let blocks = Array.isArray(root.blocks) ? root.blocks : [];
    if (!blocks.length && !state.rootSet && state.stack[0]?.kind === 'object' && state.stack[0]?.pendingKey === 'blocks' && state.stack[1]?.kind === 'array') {
      blocks = state.stack[1].value;
    }
    const card = { ...root, version: root.version ?? DSL_VERSION, blocks };
    return {
      card: blocks.length ? card : null,
      title: typeof root.title === 'string' ? root.title : '',
      invalid: blocks.length > 0,
    };
  }
  return { card: null, title: '' };
}

function parseCardStream(code, previous, options = {}) {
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

function getBlockCatalog() {
  return blockSchemas.map((schema) => ({
    type: schema.properties.type.const,
    required: schema.required.filter((field) => field !== 'type'),
    fields: Object.entries(schema.properties).filter(([key]) => key !== 'type').map(([key, value]) => ({
      name: key,
      type: describeType(value),
      required: schema.required.includes(key),
      enum: value.enum,
      default: value.default,
    })),
  }));
}

function getSpec(config = {}) {
  return {
    version: DSL_VERSION,
    schema: dslSchema.$id,
    blockCount: blockSchemas.length,
    blocks: getBlockCatalog(),
    limits: { maxBlocks: config.maxBlocks ?? DEFAULT_MAX_BLOCKS, maxCardBytes: config.maxCardBytes ?? DEFAULT_MAX_CARD_BYTES },
    semantics: [
      'table column keys and form field keys must be unique',
      'all numbers must be finite',
      'progress item value must not exceed max',
      'select fields require options',
      'mermaid block code must contain non-whitespace text',
      'table rows beyond maxRows are truncated with a warning',
      'send mode and stateful cards without id produce warnings',
    ],
  };
}

function fieldTable() {
  return blockSchemas.map((schema) => {
    const fields = Object.entries(schema.properties).filter(([key]) => key !== 'type').map(([key, value]) => {
      const optional = schema.required.includes(key) ? '' : '?';
      return `${key}${optional}=${describeType(value)}`;
    });
    return `- ${schema.properties.type.const}: ${fields.join('; ')}`;
  }).join('\n');
}

function promptText(mode = 'standard', config = {}) {
  if (mode === 'off') return '';
  const maxBlocks = config.maxBlocks ?? DEFAULT_MAX_BLOCKS;
  const maxCardBytes = config.maxCardBytes ?? DEFAULT_MAX_CARD_BYTES;
  const rules = [
    'Prose remains the default. Use a card only when structure, local interaction, a chart, or a diagram materially helps; the default path is one JSON card object in a fenced ```gui block. For standalone flowcharts, architecture diagrams, sequence/state/ER/class diagrams, you may also write a standard ```mermaid fence directly (rendered as SVG) or embed a mermaid block inside a ```gui card.',
    `Card shape: {"version":1,"title":"optional","subtitle":"optional","blocks":[...],"caption":"optional","id":"optional"}. Use 1..${maxBlocks} blocks and at most ${maxCardBytes} normalized UTF-8 bytes.`,
    'Use render_ui only when you want same-turn validation before showing the card. A rejected card is not rendered.',
    'Use only documented fields and enum values. JSON must be valid with no comments or trailing commas, and all model-authored text is rendered literally.',
    'Place id only on the card object, never inside a block. Give form and sortable-table cards a stable card-level id when local state should survive remounts. Buttons and form submitPrompt must contain the complete next user message, including context.',
    'mode defaults to draft. Use send only for an unambiguous, reversible choice; it may be downgraded to draft.',
  ];
  const miniExample = '{"version":1,"title":"迁移方式","blocks":[{"type":"buttons","items":[{"label":"原地迁移","prompt":"选择原地迁移。请给出迁移脚本和回滚步骤。"}]}]}';
  let text = [
    '# GenUI Gallery',
    '',
    'Write cards as ```gui fenced JSON, and flowcharts/architecture diagrams as ```mermaid fences (or a mermaid block inside ```gui). Keep ordinary answers as prose.',
    '',
    '```gui',
    miniExample,
    '```',
    '',
    ...rules.map((rule, index) => `${index + 1}. ${rule}`),
  ].join('\n');
  if (mode === 'mini') return text;
  text += `\n\n## Block fields\n${fieldTable()}\n`;
  text += '\n## Interaction\nDraft inserts into the current composer without replacing it. Send submits only when the composer and attachments are empty; otherwise it becomes draft. Table sorting and form editing are local and do not call the model.\n';
  if (mode === 'plus') {
    text += '\n## Gallery examples\n';
    text += galleryCards.map((card) => `- ${card.id}: ${JSON.stringify(card)}`).join('\n');
    text += `\n\n## Stable card ids\n${galleryCards.map((card) => card.id).join(', ')}\n`;
  }
  return text;
}

return { DSL_VERSION, DEFAULT_MAX_BLOCKS, DEFAULT_MAX_CARD_BYTES, galleryCards, validateSchemaValue, validateCard, normalizeCard, parseCard, validateCardInput, parseCardStream, getBlockCatalog, getSpec, promptText };
})();

function TextRenderer({ block }) {
  const h = React.createElement;
  return h('p', { className: `dsh-genui-text dsh-genui-tone-${block.tone || 'neutral'}${block.strong ? ' dsh-genui-strong' : ''}` }, block.text);
}

function CalloutRenderer({ block }) {
  const h = React.createElement;
  return h('aside', { className: `dsh-genui-callout dsh-genui-tone-${block.tone || 'neutral'}`, 'data-tone': block.tone || 'neutral' },
    block.title ? h('div', { className: 'dsh-genui-callout-title' }, block.title) : null,
    h('div', null, block.text));
}

function StatsRenderer({ block }) {
  const h = React.createElement;
  return h('dl', { className: 'dsh-genui-stats' }, block.items.map((item, index) =>
    h('div', { className: 'dsh-genui-stat', key: index },
      h('dt', null, item.label),
      h('dd', null, item.value),
      item.delta !== undefined ? h('span', { className: 'dsh-genui-stat-delta' }, item.delta) : null,
      item.hint ? h('span', { className: 'dsh-genui-stat-hint' }, item.hint) : null)));
}

function KvRenderer({ block }) {
  const h = React.createElement;
  const columns = block.columns || 2;
  return h('dl', { className: `dsh-genui-kv dsh-genui-kv-columns-${columns}` }, block.items.map((item, index) =>
    h('div', { className: 'dsh-genui-kv-item', key: index }, h('dt', null, item.k), h('dd', null, String(item.v)))));
}

function ListRenderer({ block }) {
  const h = React.createElement;
  const Tag = block.ordered ? 'ol' : 'ul';
  return h(Tag, { className: 'dsh-genui-list' }, block.items.map((item, index) => {
    const text = typeof item === 'string' ? item : item.text;
    const hint = typeof item === 'string' ? null : item.hint;
    return h('li', { key: index }, h('span', null, text), hint ? h('span', { className: 'dsh-genui-list-hint' }, hint) : null);
  }));
}

function ProgressRenderer({ block }) {
  const h = React.createElement;
  return h('div', { className: 'dsh-genui-progress-list' }, block.items.map((item, index) => {
    const max = item.max ?? 100;
    const value = Math.min(item.value, max);
    return h('div', { className: 'dsh-genui-progress-item', key: index },
      h('div', { className: 'dsh-genui-progress-label' },
        h('span', null, item.label),
        block.showValue !== false ? h('span', { className: 'dsh-genui-progress-value' }, `${item.value} / ${max}`) : null),
      h('progress', {
        className: `dsh-genui-progress dsh-genui-tone-${item.tone || 'neutral'}`,
        max,
        value,
        'aria-label': `${item.label}: ${item.value} / ${max}`,
      }));
  }));
}

function TimelineRenderer({ block }) {
  const h = React.createElement;
  return h('ol', { className: 'dsh-genui-timeline' }, block.items.map((item, index) =>
    h('li', { className: `dsh-genui-timeline-item dsh-genui-tone-${item.tone || 'neutral'}`, key: index, 'data-tone': item.tone || 'neutral' },
      h('span', { className: 'dsh-genui-timeline-dot', 'aria-hidden': true }),
      h('div', null,
        h('div', { className: 'dsh-genui-timeline-heading' }, h('strong', null, item.label), item.at ? h('time', null, item.at) : null),
        item.text ? h('div', { className: 'dsh-genui-timeline-text' }, item.text) : null))));
}

function DividerRenderer({ block }) {
  const h = React.createElement;
  return h('div', { className: 'dsh-genui-divider', role: 'separator' },
    h('span', null, block.label || ''),
    h('span', { className: 'dsh-genui-divider-line', 'aria-hidden': true }));
}

function CodeRenderer({ block }) {
  const h = React.createElement;
  return h('figure', { className: 'dsh-genui-code' },
    block.caption ? h('figcaption', null, block.caption) : null,
    h('pre', null, h('code', { 'data-language': block.language || 'text' }, block.text)));
}


function tickScale(min, max, step, expand) {
  const first = (expand ? Math.floor(min / step) : Math.ceil(min / step)) * step;
  const last = (expand ? Math.ceil(max / step) : Math.floor(max / step)) * step;
  const intervals = last < first ? -1 : Math.round((last - first) / step);
  return { min: first, max: last, count: intervals + 1 };
}

function materializeTicks(scale, step) {
  return Array.from({ length: scale.count }, (_, index) => Number((scale.min + index * step).toPrecision(12)));
}

function niceScale(min, max, targetTicks = 5) {
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) return { min, max, ticks: min === max ? [min] : [] };
  const range = max - min;
  const rough = range / Math.max(1, targetTicks - 1);
  if (!Number.isFinite(rough) || rough <= 0) return { min, max, ticks: [min, max] };
  const power = 10 ** Math.floor(Math.log10(rough));
  const steps = [1, 2, 2.5, 5, 10].map((factor) => factor * power);
  let best = null;
  for (const expand of [false, true]) {
    for (const step of steps) {
      const scale = tickScale(min, max, step, expand);
      if (scale.count < 4 || scale.count > 6) continue;
      const expansion = expand ? (min - scale.min) + (scale.max - max) : 0;
      const score = Math.abs(scale.count - targetTicks) + expansion / range;
      if (!best || score < best.score) best = { ...scale, step, score };
    }
    if (best) return { min: expand ? best.min : min, max: expand ? best.max : max, ticks: materializeTicks(best, best.step) };
  }
  return { min, max, ticks: [min, max] };
}

function niceTicks(min, max, targetTicks = 5) {
  return niceScale(min, max, targetTicks).ticks;
}

function formatTick(value) {
  if (Math.abs(value) >= 1e6) return `${Number((value / 1e6).toPrecision(3))}m`;
  if (Math.abs(value) >= 1e3) return `${Number((value / 1e3).toPrecision(3))}k`;
  return Number(value.toPrecision(6)).toString();
}

function smoothPath(points) {
  if (!points.length) return '';
  if (points.length === 1) return `M ${points[0][0]} ${points[0][1]}`;
  let path = `M ${points[0][0]} ${points[0][1]}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[Math.max(0, index - 1)];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[Math.min(points.length - 1, index + 2)];
    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
    path += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2[0]} ${p2[1]}`;
  }
  return path;
}

function linearPath(points) {
  return points.map((point, index) => `${index ? 'L' : 'M'} ${point[0]} ${point[1]}`).join(' ');
}

function getChartYDomain(block) {
  const allPoints = block.series.flatMap((series) => series.points);
  let values = allPoints.map((point) => point.y);
  if (block.variant === 'bar') {
    values = [0, ...values];
    if (block.stacked) {
      const totals = new Map();
      for (const point of allPoints) {
        const key = String(point.x);
        const total = totals.get(key) || { positive: 0, negative: 0 };
        if (point.y >= 0) total.positive += point.y;
        else total.negative += point.y;
        totals.set(key, total);
      }
      values = [0, ...[...totals.values()].flatMap((total) => [total.positive, total.negative])];
    }
  }
  let dataMin = Math.min(...values);
  let dataMax = Math.max(...values);
  if (dataMin === dataMax) {
    const padding = dataMin === 0 ? 1 : Math.abs(dataMin) * 0.08 || 1;
    dataMin -= padding;
    dataMax += padding;
  } else {
    const padding = (dataMax - dataMin) * 0.08;
    dataMin -= padding;
    dataMax += padding;
  }
  return { dataMin, dataMax };
}

function useChartWidth() {
  const ref = React.useRef(null);
  const [width, setWidth] = React.useState(720);
  React.useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const update = (entries) => {
      const entry = Array.isArray(entries) ? entries[0] : entries;
      const next = Math.round(entry?.contentRect?.width ?? element.getBoundingClientRect().width);
      if (next > 0) setWidth(Math.max(240, next));
    };
    update();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

function ChartRenderer({ block }) {
  const h = React.createElement;
  const clipId = `dsh-genui-clip-${React.useId().replace(/[^A-Za-z0-9_-]/g, '')}`;
  const [figureRef, width] = useChartWidth();
  const height = Math.max(180, Math.min(220, Math.round(width * 0.3)));
  const margin = { top: 14, right: 16, bottom: 38, left: 54 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const allPoints = block.series.flatMap((series) => series.points);
  const allX = [...new Set(allPoints.map((point) => point.x))];
  const numericX = allX.length > 0 && allX.every((value) => typeof value === 'number');
  const xLabels = allX.map((value) => String(value));
  let xMin = 0;
  let xMax = 1;
  if (numericX && allX.length) {
    xMin = Math.min(...allX);
    xMax = Math.max(...allX);
    if (xMin === xMax) {
      xMin -= 0.5;
      xMax += 0.5;
    }
  }
  const { dataMin, dataMax } = getChartYDomain(block);
  const yMin = block.yMin ?? dataMin;
  const yMax = block.yMax ?? dataMax;
  const safeYMin = Number.isFinite(yMin) ? yMin : dataMin;
  const safeYMax = Number.isFinite(yMax) && yMax > safeYMin ? yMax : dataMax;
  const yDomain = niceScale(safeYMin, safeYMax, 5);
  const xDomain = numericX ? niceScale(xMin, xMax, 6) : null;
  const xScale = (value) => {
    if (!numericX) {
      const index = Math.max(0, xLabels.indexOf(String(value)));
      return margin.left + (allX.length <= 1 ? plotWidth / 2 : (index + 0.5) * (plotWidth / allX.length));
    }
    return margin.left + ((value - xDomain.min) / (xDomain.max - xDomain.min)) * plotWidth;
  };
  const yScale = (value) => margin.top + ((yDomain.max - value) / (yDomain.max - yDomain.min)) * plotHeight;
  const yTicks = yDomain.ticks;
  const maxXTicks = Math.max(2, Math.min(8, Math.floor(plotWidth / 64)));
  const tickLabels = numericX
    ? xDomain.ticks.map((value) => ({ value, label: formatTick(value) }))
    : xLabels.map((label, index) => ({ value: index, label }));
  const xTicks = tickLabels.length <= maxXTicks
    ? tickLabels
    : Array.from({ length: maxXTicks }, (_, index) => tickLabels[Math.round(index * (tickLabels.length - 1) / (maxXTicks - 1))]);
  const zeroY = yScale(0);
  const baseline = Math.max(margin.top, Math.min(margin.top + plotHeight, zeroY));
  const seriesPaths = block.series.map((series) => series.points.map((point) => [xScale(point.x), yScale(point.y)]));
  const groups = [...new Set(allX.map((value) => String(value)))];
  const bandWidth = numericX
    ? Math.max(10, Math.min(90, plotWidth / Math.max(1, groups.length) * 0.68))
    : plotWidth / Math.max(1, groups.length) * 0.72;
  const stacked = new Map();
  const summary = `${block.variant} chart with ${block.series.length} series and ${allPoints.length} points.`;
  const rows = block.series.flatMap((series) => series.points.map((point) => ({ series: series.name, x: point.x, y: point.y })));
  const children = [];
  const marks = [];

  children.push(h('defs', { key: 'defs' }, h('clipPath', { id: clipId }, h('rect', { x: margin.left, y: margin.top, width: plotWidth, height: plotHeight }))));
  yTicks.forEach((tick) => children.push(h('g', { key: `y-${tick}`, className: 'dsh-genui-chart-grid' },
    h('line', { x1: margin.left, x2: margin.left + plotWidth, y1: yScale(tick), y2: yScale(tick) }),
    h('text', { x: margin.left - 10, y: yScale(tick) + 4, textAnchor: 'end' }, formatTick(tick)))));
  children.push(h('line', { key: 'x-axis', className: 'dsh-genui-chart-axis', x1: margin.left, x2: margin.left + plotWidth, y1: margin.top + plotHeight, y2: margin.top + plotHeight }));
  children.push(h('line', { key: 'y-axis', className: 'dsh-genui-chart-axis', x1: margin.left, x2: margin.left, y1: margin.top, y2: margin.top + plotHeight }));
  xTicks.forEach((tick, index) => {
    const x = numericX ? xScale(tick.value) : margin.left + (tick.value + 0.5) * (plotWidth / allX.length);
    children.push(h('text', { key: `x-${index}`, className: 'dsh-genui-chart-tick', x, y: margin.top + plotHeight + 24, textAnchor: 'middle' }, tick.label));
  });

  if (block.variant === 'line' || block.variant === 'area') {
    seriesPaths.forEach((points, seriesIndex) => {
      const path = block.smooth === false ? linearPath(points) : smoothPath(points);
      if (block.variant === 'area') {
        const area = points.length ? `${path} L ${points[points.length - 1][0]} ${baseline} L ${points[0][0]} ${baseline} Z` : '';
        marks.push(h('path', { key: `area-${seriesIndex}`, className: `dsh-genui-chart-area dsh-genui-series-${seriesIndex}`, d: area }));
      }
      marks.push(h('path', { key: `line-${seriesIndex}`, className: `dsh-genui-chart-line dsh-genui-series-${seriesIndex}`, d: path, fill: 'none' }));
      if (points.length === 1) marks.push(h('circle', { key: `point-${seriesIndex}`, className: `dsh-genui-chart-point dsh-genui-series-${seriesIndex}`, cx: points[0][0], cy: points[0][1], r: 4 }));
    });
  } else if (block.variant === 'scatter') {
    seriesPaths.forEach((points, seriesIndex) => points.forEach((point, pointIndex) => {
      marks.push(h('circle', { key: `scatter-${seriesIndex}-${pointIndex}`, className: `dsh-genui-chart-point dsh-genui-series-${seriesIndex}`, cx: point[0], cy: point[1], r: 4.5 }));
    }));
  } else if (block.variant === 'bar') {
    groups.forEach((group) => {
      const groupIndex = groups.indexOf(group);
      const center = numericX
        ? xScale(block.series.find((series) => series.points.some((point) => String(point.x) === group))?.points.find((point) => String(point.x) === group)?.x ?? groupIndex)
        : margin.left + (groupIndex + 0.5) * (plotWidth / groups.length);
      if (block.stacked) {
        let positive = 0;
        let negative = 0;
        block.series.forEach((series, seriesIndex) => {
          const point = series.points.find((item) => String(item.x) === group);
          if (!point) return;
          const from = point.y >= 0 ? positive : negative;
          const to = from + point.y;
          if (point.y >= 0) positive = to;
          else negative = to;
          const top = Math.min(yScale(from), yScale(to));
          const barHeight = Math.abs(yScale(from) - yScale(to));
          marks.push(h('rect', { key: `bar-${group}-${seriesIndex}`, className: `dsh-genui-chart-bar dsh-genui-series-${seriesIndex}`, x: center - bandWidth / 2, y: top, width: bandWidth, height: barHeight, rx: 2 }));
        });
      } else {
        const slot = bandWidth / block.series.length;
        block.series.forEach((series, seriesIndex) => {
          const point = series.points.find((item) => String(item.x) === group);
          if (!point) return;
          const top = Math.min(yScale(0), yScale(point.y));
          const barHeight = Math.abs(yScale(0) - yScale(point.y));
          marks.push(h('rect', { key: `bar-${group}-${seriesIndex}`, className: `dsh-genui-chart-bar dsh-genui-series-${seriesIndex}`, x: center - bandWidth / 2 + seriesIndex * slot, y: top, width: Math.max(1, slot - 2), height: barHeight, rx: 2 }));
        });
      }
    });
  }

  return h('figure', { className: 'dsh-genui-chart', ref: figureRef },
    h('svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': summary, className: 'dsh-genui-chart-svg' },
      children,
      h('g', { clipPath: `url(#${clipId})` }, marks)),
    h('figcaption', null,
      h('span', { className: 'dsh-genui-sr-only' }, summary),
      block.legend !== false ? h('ul', { className: 'dsh-genui-chart-legend', 'aria-label': '图表系列' }, block.series.map((series, index) =>
        h('li', { key: index, className: `dsh-genui-series-${index}` }, h('span', { className: 'dsh-genui-legend-swatch', 'aria-hidden': true }), series.name))) : null,
      h('details', { className: 'dsh-genui-chart-data' },
        h('summary', null, '查看图表数据'),
        h('div', { className: 'dsh-genui-table-wrap' },
          h('table', null,
            h('thead', null, h('tr', null, h('th', { scope: 'col' }, '系列'), h('th', { scope: 'col' }, 'X'), h('th', { scope: 'col' }, 'Y'))),
            h('tbody', null, rows.map((row, index) => h('tr', { key: index }, h('td', null, row.series), h('td', null, String(row.x)), h('td', null, String(row.y))))))))));
}


function compareValues(left, right) {
  if (left === right) return 0;
  if (left === null || left === undefined) return 1;
  if (right === null || right === undefined) return -1;
  if (typeof left === 'number' && typeof right === 'number') return left - right;
  return String(left).localeCompare(String(right), 'zh-CN', { numeric: true, sensitivity: 'base' });
}

function formatCell(value, format) {
  if (value === null || value === undefined || value === '') return '—';
  if (format === 'percent' && typeof value === 'number') return new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 2 }).format(value);
  if ((format === 'number' || format === 'integer') && typeof value === 'number') {
    return new Intl.NumberFormat('zh-CN', { maximumFractionDigits: format === 'integer' ? 0 : 6 }).format(value);
  }
  if (format === 'date') {
    const date = new Date(typeof value === 'number' ? value : `${value}T00:00:00`);
    if (!Number.isNaN(date.getTime())) return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  }
  return String(value);
}

function TableRenderer({ block, ctx }) {
  const h = React.createElement;
  const [sort, setSort] = ctx.useCardState('table-sort', null);
  const maxRows = block.maxRows ?? 50;
  const rows = [...block.rows];
  if (sort) {
    rows.sort((left, right) => {
      const result = compareValues(left[sort.key], right[sort.key]);
      return sort.dir === 'asc' ? result : -result;
    });
  }
  const visibleRows = rows.slice(0, maxRows);
  const toggleSort = (key) => {
    setSort((current) => current?.key === key
      ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' }
      : { key, dir: 'asc' });
  };
  return h('figure', { className: 'dsh-genui-table-figure' },
    block.caption ? h('figcaption', null, block.caption) : null,
    h('div', { className: 'dsh-genui-table-wrap' },
      h('table', { className: 'dsh-genui-table' },
        h('thead', null, h('tr', null, block.columns.map((column) => {
          const numeric = column.format === 'number' || column.format === 'integer' || column.format === 'percent';
          const align = column.align || (numeric ? 'right' : 'left');
          const active = sort?.key === column.key;
          return h('th', {
            key: column.key,
            scope: 'col',
            className: `dsh-genui-table-align-${align}`,
            'aria-sort': block.sortable ? (active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none') : undefined,
          }, block.sortable
            ? h('button', { type: 'button', className: 'dsh-genui-sort', onClick: () => toggleSort(column.key), 'aria-label': `按${column.title}${active && sort.dir === 'asc' ? '降序' : '升序'}排序` },
                column.title,
                h('span', { className: 'dsh-genui-sort-indicator', 'aria-hidden': true }, active ? (sort.dir === 'asc' ? ' ↑' : ' ↓') : ''))
            : column.title);
        }))),
        h('tbody', null, visibleRows.map((row, rowIndex) => h('tr', { key: rowIndex }, block.columns.map((column) => {
          const numeric = column.format === 'number' || column.format === 'integer' || column.format === 'percent';
          const align = column.align || (numeric ? 'right' : 'left');
          return h('td', { key: column.key, className: `dsh-genui-table-align-${align}${numeric ? ' dsh-genui-numeric' : ''}` }, formatCell(row[column.key], column.format));
        }))))),
    block.rows.length > maxRows ? h('div', { className: 'dsh-genui-table-note' }, `显示 ${visibleRows.length} / ${block.rows.length} 行`) : null));
}


function initialFormValues(fields) {
  return Object.fromEntries(fields.map((field) => [field.key, field.value ?? (field.kind === 'checkbox' ? false : '')]));
}

function FormRenderer({ block, ctx }) {
  const h = React.createElement;
  const formId = React.useId().replace(/[^A-Za-z0-9_-]/g, '');
  const [values, setValues] = ctx.useCardState('form-values', initialFormValues(block.fields));
  const updateValue = (key, value) => setValues((current) => ({ ...current, [key]: value }));
  const submit = (event) => {
    event.preventDefault();
    const lines = block.fields.map((field) => `- ${field.key}: ${String(values[field.key] ?? '')}`);
    ctx.runAction(`${block.submitPrompt}\n${lines.join('\n')}`, block.mode || 'draft');
  };
  return h('form', { className: 'dsh-genui-form', onSubmit: submit, 'aria-disabled': ctx.disabled },
    h('fieldset', { disabled: ctx.disabled },
      h('legend', { className: 'dsh-genui-sr-only' }, '填写参数'),
      block.fields.map((field) => {
        const id = `${formId}-${field.key}`;
        const value = values[field.key] ?? '';
        if (field.kind === 'checkbox') {
          return h('div', { className: 'dsh-genui-field dsh-genui-field-checkbox', key: field.key },
            h('label', { htmlFor: id }, h('input', { id, type: 'checkbox', checked: Boolean(value), onChange: (event) => updateValue(field.key, event.target.checked) }), field.label));
        }
        return h('div', { className: 'dsh-genui-field', key: field.key },
          h('label', { htmlFor: id }, field.label),
          field.kind === 'textarea'
            ? h('textarea', { id, rows: 4, value, onChange: (event) => updateValue(field.key, event.target.value) })
            : field.kind === 'select'
              ? h('select', { id, value, onChange: (event) => updateValue(field.key, event.target.value) },
                  h('option', { value: '' }, '请选择'),
                  field.options.map((option) => h('option', { value: option, key: option }, option)))
              : h('input', { id, type: field.kind, value, onChange: (event) => updateValue(field.key, field.kind === 'number' ? (event.target.value === '' ? '' : Number(event.target.value)) : event.target.value) }));
      })),
    h('button', { type: 'submit', className: 'dsh-genui-button dsh-genui-button-primary', disabled: ctx.disabled }, block.submitLabel || '提交'),
    ctx.disabledReason ? h('div', { className: 'dsh-genui-disabled-reason' }, ctx.disabledReason) : null);
}

function ButtonsRenderer({ block, ctx }) {
  const h = React.createElement;
  return h('div', { className: `dsh-genui-buttons dsh-genui-buttons-${block.layout || 'row'}`, role: 'group', 'aria-label': '选择一个操作' },
    block.items.map((item, index) => h('button', {
      key: index,
      type: 'button',
      className: `dsh-genui-button dsh-genui-tone-${item.tone || 'neutral'}`,
      disabled: ctx.disabled,
      onClick: () => ctx.runAction(item.prompt, block.mode || 'draft'),
      title: item.hint,
    }, h('span', null, item.label), item.hint ? h('span', { className: 'dsh-genui-button-hint' }, item.hint) : null)),
    ctx.disabledReason ? h('div', { className: 'dsh-genui-disabled-reason', role: 'status' }, ctx.disabledReason) : null);
}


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

function setMermaidLoader(loader) {
  mermaidLoader = typeof loader === 'function' ? loader : null;
  mermaidPromise = null;
  mermaidInitTheme = null;
}

function setMermaidThemeHint(colorScheme) {
  const next = colorScheme === 'dark' || colorScheme === 'light' ? colorScheme : null;
  if (mermaidThemeHint === next) return;
  mermaidThemeHint = next;
  mermaidThemeListeners.forEach((listener) => listener());
}

function detectMermaidTheme() {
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

function isSafeMermaidHref(value) {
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

function sanitizeMermaidCss(cssText) {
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

function sanitizeMermaidSvgElement(svgElement) {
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

function stripUnsafeMermaidDirectives(code) {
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

function renderMermaidSvg(code, theme = 'light') {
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

function MermaidDiagram({ code, caption }) {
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

function MermaidRenderer({ block }) {
  return React.createElement(MermaidDiagram, { code: block.code, caption: block.caption });
}


const PLUGIN_CONFIG_DEFAULTS = {
  promptMode: 'standard',
  repair: 'once',
  galleryRoute: true,
  maxBlocks: 24,
  maxCardBytes: 262144,
  sectionOrder: 82,
  sectionName: 'genui:gallery',
};

const PLUGIN_CONFIG_FIELDS = [
  {
    key: 'promptMode',
    label: '提示词模式',
    description: '控制注入给模型的 DSL 指导深度；off 会同时停用 render_ui 工具，仅保留围栏渲染。',
    kind: 'select',
    options: [
      { value: 'off', label: 'off（仅渲染，不注入提示词）' },
      { value: 'mini', label: 'mini（精简规则，适合长上下文）' },
      { value: 'standard', label: 'standard（标准 14 块字段表，推荐）' },
      { value: 'plus', label: 'plus（含 7 张完整示例卡）' },
    ],
  },
  {
    key: 'repair',
    label: '回合末自动修复',
    description: '当模型直接输出的 ```gui 围栏校验失败时，是否自动发起一次修复追问。',
    kind: 'select',
    options: [
      { value: 'once', label: 'once（每条消息最多自动修复一次）' },
      { value: 'off', label: 'off（关闭自动修复）' },
    ],
  },
  {
    key: 'galleryRoute',
    label: 'HTTP 诊断与样例路由',
    description: '启用只读路由 /dsh-genui-gallery/{gallery.json, spec.json, health}。',
    kind: 'boolean',
  },
  {
    key: 'maxBlocks',
    label: '单卡最大块数',
    description: '限制每张卡片最多包含的块数量（范围 1–24）。',
    kind: 'integer',
    min: 1,
    max: 24,
  },
  {
    key: 'maxCardBytes',
    label: '单卡最大字节数（UTF-8）',
    description: '规范化卡片 JSON 的体积上限（范围 1024–1048576，默认 262144 即 256 KiB）。',
    kind: 'integer',
    min: 1024,
    max: 1048576,
  },
  {
    key: 'sectionOrder',
    label: '系统提示词排序权重',
    description: '决定 genui 提示词 section 在系统提示词中的位置（默认 82）。',
    kind: 'integer',
    min: 0,
    max: 10000,
  },
  {
    key: 'sectionName',
    label: '系统提示词 Section 名称',
    description: '在系统提示词中注册的唯一名称（非空字符串）。',
    kind: 'text',
  },
];

function validatePluginConfigDraft(draft) {
  const errors = {};
  if (!['off', 'mini', 'standard', 'plus'].includes(draft.promptMode)) {
    errors.promptMode = '请选择合法的提示词模式。';
  }
  if (!['off', 'once'].includes(draft.repair)) {
    errors.repair = '请选择合法的修复策略。';
  }
  if (typeof draft.galleryRoute !== 'boolean') {
    errors.galleryRoute = '必须是布尔开关值。';
  }
  const maxBlocks = Number(draft.maxBlocks);
  if (!Number.isInteger(maxBlocks) || maxBlocks < 1 || maxBlocks > 24) {
    errors.maxBlocks = '请输入 1 到 24 之间的整数。';
  }
  const maxCardBytes = Number(draft.maxCardBytes);
  if (!Number.isInteger(maxCardBytes) || maxCardBytes < 1024 || maxCardBytes > 1048576) {
    errors.maxCardBytes = '请输入 1024 到 1048576 之间的整数。';
  }
  const sectionOrder = Number(draft.sectionOrder);
  if (!Number.isInteger(sectionOrder) || sectionOrder < 0) {
    errors.sectionOrder = '请输入大于或等于 0 的整数。';
  }
  if (typeof draft.sectionName !== 'string' || !draft.sectionName.trim()) {
    errors.sectionName = 'Section 名称不能为空。';
  }
  return errors;
}

function buildPluginConfigOps(effective, draft, unsetKeys = new Set()) {
  const ops = [];
  for (const field of PLUGIN_CONFIG_FIELDS) {
    const key = field.key;
    if (unsetKeys.has(key)) {
      ops.push({ op: 'unset', path: [key] });
      continue;
    }
    const rawNext = draft[key];
    const nextValue = field.kind === 'integer'
      ? Number(rawNext)
      : field.kind === 'text'
        ? String(rawNext).trim()
        : rawNext;
    if (nextValue !== effective[key]) {
      ops.push({ op: 'set', path: [key], value: nextValue });
    }
  }
  return ops;
}

function resolveEffectiveValues(state) {
  const value = state?.value && typeof state.value === 'object' ? state.value : {};
  const result = {};
  for (const field of PLUGIN_CONFIG_FIELDS) {
    result[field.key] = value[field.key] !== undefined ? value[field.key] : PLUGIN_CONFIG_DEFAULTS[field.key];
  }
  return result;
}

function resolveBaseValue(state, key) {
  const base = state?.base && typeof state.base === 'object' ? state.base : {};
  return base[key] !== undefined ? base[key] : PLUGIN_CONFIG_DEFAULTS[key];
}

function PluginConfigPage({ view, form }) {
  const h = React.createElement;
  if (view === 'summary') {
    return '配置提示词档位、回合末自动修复、HTTP 路由与卡片体积上限';
  }
  const state = form?.state;
  const revision = state?.revision;
  const effective = resolveEffectiveValues(state);
  const userOverrides = state?.user && typeof state.user === 'object' ? state.user : {};
  const [draft, setDraft] = React.useState(effective);
  const [unsetKeys, setUnsetKeys] = React.useState(() => new Set());
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState(null);
  const lastSyncRef = React.useRef({ revision, snapshot: JSON.stringify(effective) });

  React.useEffect?.(() => {
    const snapshot = JSON.stringify(effective);
    if (lastSyncRef.current.revision !== revision || lastSyncRef.current.snapshot !== snapshot) {
      lastSyncRef.current = { revision, snapshot };
      setDraft(effective);
      setUnsetKeys(new Set());
    }
  }, [revision, effective.promptMode, effective.repair, effective.galleryRoute, effective.maxBlocks, effective.maxCardBytes, effective.sectionOrder, effective.sectionName]);

  if (!form || !state || state.status === 'unavailable') {
    return h('div', { className: 'dsh-genui-settings-notice', role: 'status' },
      '当前环境未提供可编辑的插件配置通道（可在当前 profile 的 cordis.patch.yml 中修改配置）。');
  }
  if (state.status === 'loading') {
    return h('div', { className: 'dsh-genui-settings-notice', role: 'status' }, '正在读取插件配置…');
  }

  const writable = Boolean(state.writable);
  const disabled = !writable || saving;
  const errors = validatePluginConfigDraft(draft);
  const hasErrors = Object.keys(errors).length > 0;
  const ops = buildPluginConfigOps(effective, draft, unsetKeys);
  const isDirty = ops.length > 0;

  const updateField = (key, value) => {
    setNotice(null);
    setUnsetKeys((previous) => {
      if (!previous.has(key)) return previous;
      const next = new Set(previous);
      next.delete(key);
      return next;
    });
    setDraft((previous) => ({ ...previous, [key]: value }));
  };

  const resetField = (key) => {
    setNotice(null);
    const baseValue = resolveBaseValue(state, key);
    setDraft((previous) => ({ ...previous, [key]: baseValue }));
    setUnsetKeys((previous) => {
      const next = new Set(previous);
      next.add(key);
      return next;
    });
  };

  const discard = () => {
    setDraft(effective);
    setUnsetKeys(new Set());
    setNotice(null);
  };

  const save = async (event) => {
    event.preventDefault();
    if (disabled || !isDirty || hasErrors) return;
    setSaving(true);
    setNotice(null);
    try {
      const accepted = await form.mutate(ops, state.revision);
      if (accepted) {
        if (typeof runtimeConfig === 'object' && runtimeConfig) {
          const nextMaxBlocks = Number(draft.maxBlocks);
          const nextMaxCardBytes = Number(draft.maxCardBytes);
          if (Number.isInteger(nextMaxBlocks)) runtimeConfig.maxBlocks = nextMaxBlocks;
          if (Number.isInteger(nextMaxCardBytes)) runtimeConfig.maxCardBytes = nextMaxCardBytes;
        }
        setUnsetKeys(new Set());
        setNotice({ tone: 'success', text: '配置已保存并即时生效。' });
      } else {
        setNotice({ tone: 'error', text: '保存未生效：字段可能被更高配置层覆盖或存在并发修改，请检查后重试。' });
      }
    } catch (error) {
      setNotice({ tone: 'error', text: error?.message || '保存配置时发生错误。' });
    } finally {
      setSaving(false);
    }
  };

  return h('form', { className: 'dsh-genui-settings', onSubmit: save, noValidate: true },
    !writable
      ? h('div', { className: 'dsh-genui-settings-notice', role: 'status' }, '当前配置为只读状态，仅支持查看生效值。')
      : null,
    h('div', { className: 'dsh-genui-settings-list' }, PLUGIN_CONFIG_FIELDS.map((field) => {
      const inputId = `dsh-genui-cfg-${field.key}`;
      const overridden = Object.hasOwn(userOverrides, field.key) && !unsetKeys.has(field.key);
      const fieldError = errors[field.key];
      let control;
      if (field.kind === 'select') {
        control = h('select', {
          id: inputId,
          value: String(draft[field.key] ?? ''),
          disabled,
          onChange: (event) => updateField(field.key, event.target.value),
        }, field.options.map((option) => h('option', { key: option.value, value: option.value }, option.label)));
      } else if (field.kind === 'boolean') {
        control = h('label', { className: 'dsh-genui-settings-toggle', htmlFor: inputId },
          h('input', {
            id: inputId,
            type: 'checkbox',
            checked: Boolean(draft[field.key]),
            disabled,
            onChange: (event) => updateField(field.key, event.target.checked),
          }),
          h('span', null, draft[field.key] ? '已启用' : '已关闭'));
      } else if (field.kind === 'integer') {
        control = h('input', {
          id: inputId,
          type: 'number',
          step: 1,
          min: field.min,
          max: field.max,
          value: String(draft[field.key] ?? ''),
          disabled,
          onChange: (event) => updateField(field.key, event.target.value === '' ? '' : Number(event.target.value)),
        });
      } else {
        control = h('input', {
          id: inputId,
          type: 'text',
          value: String(draft[field.key] ?? ''),
          disabled,
          onChange: (event) => updateField(field.key, event.target.value),
        });
      }
      return h('div', { key: field.key, className: 'dsh-genui-settings-row' },
        h('div', { className: 'dsh-genui-settings-meta' },
          h('div', { className: 'dsh-genui-settings-label-row' },
            h('label', { htmlFor: inputId, className: 'dsh-genui-settings-label' }, field.label),
            overridden ? h('span', { className: 'dsh-genui-settings-badge' }, '已覆盖') : null,
            overridden && writable
              ? h('button', {
                type: 'button',
                className: 'dsh-genui-settings-reset',
                disabled,
                onClick: () => resetField(field.key),
              }, '恢复默认')
              : null),
          h('p', { className: 'dsh-genui-settings-desc' }, field.description),
          fieldError ? h('p', { className: 'dsh-genui-settings-error', role: 'alert' }, fieldError) : null),
        h('div', { className: 'dsh-genui-settings-control' }, control));
    })),
    h('div', { className: 'dsh-genui-settings-actions' },
      h('button', {
        type: 'submit',
        className: 'dsh-genui-button dsh-genui-button-primary',
        disabled: disabled || !isDirty || hasErrors,
      }, saving ? '正在保存…' : '保存配置'),
      h('button', {
        type: 'button',
        className: 'dsh-genui-button',
        disabled: disabled || !isDirty,
        onClick: discard,
      }, '放弃修改')),
    notice
      ? h('div', {
        className: `dsh-genui-settings-feedback dsh-genui-tone-${notice.tone}`,
        role: notice.tone === 'error' ? 'alert' : 'status',
      }, notice.text)
      : null);
}


const blockRenderers = {
  text: TextRenderer,
  callout: CalloutRenderer,
  stats: StatsRenderer,
  kv: KvRenderer,
  list: ListRenderer,
  chart: ChartRenderer,
  table: TableRenderer,
  form: FormRenderer,
  buttons: ButtonsRenderer,
  progress: ProgressRenderer,
  timeline: TimelineRenderer,
  divider: DividerRenderer,
  code: CodeRenderer,
  mermaid: MermaidRenderer,
};


    setMermaidLoader(typeof require.async === 'function' ? () => require.async('./client.mermaid.js') : null);
const runtimeConfig = globalThis.__DSH_GENUI_GALLERY_CONFIG__ || {};
const GENUI_STYLES = ".dsh-genui-card {\n  --dsh-genui-tone: var(--dsw-alias-label-secondary, #667085);\n  box-sizing: border-box;\n  width: 100%;\n  margin: 12px 0;\n  padding: 16px;\n  overflow: hidden;\n  color: var(--dsw-alias-label-primary, #1d2939);\n  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1, #fff));\n  border: 1px solid var(--dsw-alias-border-l2, #e4e7ec);\n  border-radius: 14px;\n  font: inherit;\n  line-height: 1.55;\n}\n\n.dsh-genui-card *, .dsh-genui-card *::before, .dsh-genui-card *::after { box-sizing: border-box; }\n.dsh-genui-card button, .dsh-genui-card input, .dsh-genui-card select, .dsh-genui-card textarea { font: inherit; }\n.dsh-genui-card :focus-visible { outline: 2px solid var(--dsw-alias-state-info-primary, #1570ef); outline-offset: 2px; }\n.dsh-genui-header { display: flex; flex-direction: column; gap: 3px; margin-bottom: 14px; }\n.dsh-genui-title { margin: 0; font-size: 17px; font-weight: 650; line-height: 1.35; }\n.dsh-genui-subtitle { color: var(--dsw-alias-label-secondary, #667085); font-size: 13px; }\n.dsh-genui-blocks { display: flex; flex-direction: column; gap: 13px; }\n.dsh-genui-caption { margin-top: 14px; color: var(--dsw-alias-label-tertiary, #98a2b3); font-size: 12px; }\n.dsh-genui-strong { font-weight: 650; }\n.dsh-genui-text { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }\n.dsh-genui-tone-neutral { --dsh-genui-tone: var(--dsw-alias-label-secondary, #667085); }\n.dsh-genui-tone-info { --dsh-genui-tone: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-tone-success { --dsh-genui-tone: var(--dsw-alias-state-success-primary, #12b76a); }\n.dsh-genui-tone-warn { --dsh-genui-tone: var(--dsw-alias-state-warn-primary, #dc6803); }\n.dsh-genui-tone-error { --dsh-genui-tone: var(--dsw-alias-state-error-primary, #d92d20); }\n\n.dsh-genui-warnings { margin-bottom: 12px; padding: 9px 11px; color: var(--dsw-alias-state-warn-primary, #dc6803); background: var(--dsw-alias-bg-layer-2, #fffaeb); border: 1px solid var(--dsw-alias-border-l3, #fec84b); border-radius: 9px; font-size: 12px; }\n.dsh-genui-warnings summary { cursor: pointer; font-weight: 600; }\n.dsh-genui-warnings ul { margin: 8px 0 0; padding-left: 18px; }\n.dsh-genui-warnings code { overflow-wrap: anywhere; }\n.dsh-genui-callout { display: flex; flex-direction: column; gap: 4px; padding: 11px 13px; color: var(--dsh-genui-tone); background: var(--dsw-alias-bg-layer-2, #f9fafb); border-inline-start: 3px solid var(--dsh-genui-tone); border-radius: 7px; white-space: pre-wrap; overflow-wrap: anywhere; }\n.dsh-genui-callout-title { font-weight: 650; }\n.dsh-genui-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px; margin: 0; }\n.dsh-genui-stat { min-width: 0; padding: 12px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 10px; }\n.dsh-genui-stat dt { color: var(--dsw-alias-label-secondary, #667085); font-size: 12px; }\n.dsh-genui-stat dd { margin: 3px 0 0; font-size: 23px; font-weight: 680; line-height: 1.2; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }\n.dsh-genui-stat-delta { display: block; margin-top: 5px; color: var(--dsw-alias-state-success-primary, #12b76a); font-size: 12px; }\n.dsh-genui-stat-hint { display: block; color: var(--dsw-alias-label-tertiary, #98a2b3); font-size: 11px; }\n.dsh-genui-kv { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1px; margin: 0; overflow: hidden; background: var(--dsw-alias-border-l2, #e4e7ec); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 9px; }\n.dsh-genui-kv-columns-1 { grid-template-columns: 1fr; }\n.dsh-genui-kv-columns-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }\n.dsh-genui-kv-columns-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }\n.dsh-genui-kv-columns-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }\n.dsh-genui-kv-item { min-width: 0; padding: 10px 12px; background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1, #fff)); }\n.dsh-genui-kv dt { color: var(--dsw-alias-label-secondary, #667085); font-size: 12px; }\n.dsh-genui-kv dd { margin: 2px 0 0; font-weight: 550; overflow-wrap: anywhere; }\n.dsh-genui-list { display: flex; flex-direction: column; gap: 6px; margin: 0; padding-left: 22px; }\n.dsh-genui-list li { padding-left: 2px; }\n.dsh-genui-list-hint { margin-left: 8px; color: var(--dsw-alias-label-tertiary, #98a2b3); font-size: 12px; }\n.dsh-genui-divider { display: flex; align-items: center; gap: 10px; color: var(--dsw-alias-label-tertiary, #98a2b3); font-size: 12px; }\n.dsh-genui-divider-line { flex: 1; height: 1px; background: var(--dsw-alias-border-l2, #e4e7ec); }\n.dsh-genui-code { margin: 0; }\n.dsh-genui-code figcaption { margin-bottom: 5px; color: var(--dsw-alias-label-secondary, #667085); font-size: 12px; }\n.dsh-genui-code pre { max-height: 320px; margin: 0; padding: 13px; overflow: auto; color: var(--dsw-alias-label-primary, #1d2939); background: var(--dsw-alias-markdown-code-block, var(--dsw-alias-bg-layer-2, #f2f4f7)); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 9px; white-space: pre; tab-size: 2; }\n.dsh-genui-code code { font: 12px/1.6 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }\n.dsh-genui-progress-list { display: flex; flex-direction: column; gap: 11px; }\n.dsh-genui-progress-label { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 5px; font-size: 13px; }\n.dsh-genui-progress-value { color: var(--dsw-alias-label-secondary, #667085); font-variant-numeric: tabular-nums; }\n.dsh-genui-progress { display: block; width: 100%; height: 8px; overflow: hidden; accent-color: var(--dsh-genui-tone); border: 0; border-radius: 999px; background: var(--dsw-alias-bg-layer-3, #eaecf0); }\n.dsh-genui-progress::-webkit-progress-bar { background: var(--dsw-alias-bg-layer-3, #eaecf0); border-radius: 999px; }\n.dsh-genui-progress::-webkit-progress-value { background: var(--dsh-genui-tone); border-radius: 999px; }\n.dsh-genui-progress::-moz-progress-bar { background: var(--dsh-genui-tone); border-radius: 999px; }\n.dsh-genui-timeline { display: flex; flex-direction: column; gap: 0; margin: 0; padding: 0; list-style: none; }\n.dsh-genui-timeline-item { position: relative; display: grid; grid-template-columns: 16px minmax(0, 1fr); gap: 10px; padding-bottom: 15px; }\n.dsh-genui-timeline-item:not(:last-child)::before { position: absolute; top: 13px; bottom: 0; left: 5px; width: 1px; content: ''; background: var(--dsw-alias-border-l3, #d0d5dd); }\n.dsh-genui-timeline-dot { position: relative; z-index: 1; width: 11px; height: 11px; margin-top: 5px; background: var(--dsh-genui-tone); border: 2px solid var(--dsw-alias-card-fill, #fff); border-radius: 50%; box-shadow: 0 0 0 1px var(--dsh-genui-tone); }\n.dsh-genui-timeline-heading { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px; }\n.dsh-genui-timeline-heading time { color: var(--dsw-alias-label-tertiary, #98a2b3); font-size: 12px; }\n.dsh-genui-timeline-text { margin-top: 2px; color: var(--dsw-alias-label-secondary, #667085); font-size: 13px; white-space: pre-wrap; overflow-wrap: anywhere; }\n\n.dsh-genui-table-figure { margin: 0; }\n.dsh-genui-table-figure > figcaption { margin-bottom: 6px; color: var(--dsw-alias-label-secondary, #667085); font-size: 12px; }\n.dsh-genui-table-wrap { max-width: 100%; overflow-x: auto; }\n.dsh-genui-table { width: 100%; border-collapse: collapse; font-size: 13px; }\n.dsh-genui-table th, .dsh-genui-table td { padding: 9px 11px; border-bottom: 1px solid var(--dsw-alias-border-l2, #e4e7ec); vertical-align: top; }\n.dsh-genui-table th { color: var(--dsw-alias-label-secondary, #667085); background: var(--dsw-alias-bg-layer-2, #f9fafb); font-weight: 600; white-space: nowrap; }\n.dsh-genui-table tbody tr:last-child td { border-bottom: 0; }\n.dsh-genui-table td { overflow-wrap: anywhere; }\n.dsh-genui-table-align-left { text-align: left; }\n.dsh-genui-table-align-center { text-align: center; }\n.dsh-genui-table-align-right { text-align: right; }\n.dsh-genui-numeric { font-variant-numeric: tabular-nums; }\n.dsh-genui-sort { display: inline-flex; align-items: center; gap: 2px; padding: 0; color: inherit; background: none; border: 0; cursor: pointer; }\n.dsh-genui-sort-indicator { min-width: 10px; }\n.dsh-genui-table-note { margin-top: 6px; color: var(--dsw-alias-label-tertiary, #98a2b3); font-size: 12px; }\n.dsh-genui-form { display: flex; flex-direction: column; gap: 12px; }\n.dsh-genui-form fieldset { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; min-width: 0; margin: 0; padding: 0; border: 0; }\n.dsh-genui-field { display: flex; flex-direction: column; gap: 5px; min-width: 0; }\n.dsh-genui-field > label { color: var(--dsw-alias-label-secondary, #667085); font-size: 12px; font-weight: 550; }\n.dsh-genui-field input, .dsh-genui-field select, .dsh-genui-field textarea { width: 100%; min-width: 0; padding: 8px 10px; color: var(--dsw-alias-label-primary, #1d2939); background: var(--dsw-alias-bg-base, #fff); border: 1px solid var(--dsw-alias-border-l3, #d0d5dd); border-radius: 8px; }\n.dsh-genui-field textarea { resize: vertical; }\n.dsh-genui-field-checkbox { flex-direction: row; align-items: center; align-self: end; min-height: 36px; }\n.dsh-genui-field-checkbox > label { display: inline-flex; align-items: center; gap: 7px; color: var(--dsw-alias-label-primary, #1d2939); font-size: 13px; }\n.dsh-genui-field-checkbox input { width: 16px; height: 16px; margin: 0; accent-color: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-buttons { display: flex; gap: 8px; padding: 10px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 10px; }\n.dsh-genui-buttons-row { flex-direction: row; flex-wrap: nowrap; overflow-x: auto; }\n.dsh-genui-buttons-wrap { flex-direction: row; flex-wrap: wrap; }\n.dsh-genui-buttons-stack { flex-direction: column; align-items: stretch; }\n.dsh-genui-button { display: inline-flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 6px; min-height: 36px; padding: 8px 14px; color: var(--dsh-genui-tone); background: var(--dsw-alias-card-fill, #fff); border: 1px solid var(--dsh-genui-tone); border-radius: 8px; box-shadow: 0 1px 2px rgb(16 24 40 / 5%); cursor: pointer; font-size: 13px; font-weight: 600; }\n.dsh-genui-card .dsh-genui-button { border-width: 1px; border-style: solid; font-size: 13px; font-weight: 600; line-height: 1.35; }\n.dsh-genui-card .dsh-genui-button.dsh-genui-tone-neutral { color: var(--dsw-alias-bg-base, #fff); background: var(--dsw-alias-label-primary, #1d2939); border-color: var(--dsw-alias-label-primary, #1d2939); }\n.dsh-genui-card .dsh-genui-button.dsh-genui-tone-neutral:hover:not(:disabled) { background: var(--dsw-alias-label-primary, #1d2939); border-color: var(--dsw-alias-label-primary, #1d2939); filter: brightness(.92); }\n.dsh-genui-button:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-1, #fff); border-color: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-button:disabled { cursor: not-allowed; opacity: .55; }\n.dsh-genui-button-primary { color: #fff; background: var(--dsw-alias-state-info-primary, #1570ef); border-color: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-button-primary:hover:not(:disabled) { background: var(--dsw-alias-state-info-primary, #1570ef); filter: brightness(.95); }\n.dsh-genui-button-hint { color: var(--dsw-alias-label-secondary, #667085); font-size: 11px; }\n.dsh-genui-card .dsh-genui-button.dsh-genui-tone-neutral .dsh-genui-button-hint { color: var(--dsw-alias-bg-base, #fff); opacity: .78; }\n.dsh-genui-disabled-reason { color: var(--dsw-alias-label-secondary, #667085); font-size: 12px; }\n.dsh-genui-feedback { margin-top: 10px; padding: 8px 10px; color: var(--dsw-alias-label-secondary, #667085); background: var(--dsw-alias-bg-layer-2, #f9fafb); border-radius: 7px; font-size: 12px; }\n\n.dsh-genui-chart { width: 100%; margin: 0; }\n.dsh-genui-chart-svg { display: block; width: 100%; height: auto; overflow: visible; color: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-chart-grid line { stroke: var(--dsw-alias-border-l2, #e4e7ec); stroke-width: 1; }\n.dsh-genui-chart-axis { stroke: var(--dsw-alias-border-l3, #d0d5dd); stroke-width: 1; }\n.dsh-genui-chart-svg text { fill: var(--dsw-alias-label-tertiary, #98a2b3); font: 11px/1.2 inherit; }\n.dsh-genui-chart-line { stroke: currentColor; stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; }\n.dsh-genui-chart-area { fill: currentColor; fill-opacity: .14; stroke: none; }\n.dsh-genui-chart-point { fill: currentColor; stroke: var(--dsw-alias-card-fill, #fff); stroke-width: 1.5; }\n.dsh-genui-chart-bar { fill: currentColor; fill-opacity: .82; }\n.dsh-genui-series-0 { color: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-series-1 { color: var(--dsw-alias-state-success-primary, #12b76a); }\n.dsh-genui-series-2 { color: var(--dsw-alias-state-warn-primary, #dc6803); }\n.dsh-genui-series-3 { color: var(--dsw-alias-state-error-primary, #d92d20); }\n.dsh-genui-series-4 { color: var(--dsw-alias-state-business-primary, #7a5af8); }\n.dsh-genui-series-5 { color: var(--dsw-alias-label-secondary, #667085); }\n.dsh-genui-chart figcaption { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 4px; }\n.dsh-genui-chart-legend { display: flex; flex-wrap: wrap; gap: 12px; margin: 0; padding: 0; list-style: none; color: var(--dsw-alias-label-secondary, #667085); font-size: 12px; }\n.dsh-genui-chart-legend li { display: inline-flex; align-items: center; gap: 5px; }\n.dsh-genui-legend-swatch { width: 10px; height: 10px; background: currentColor; border-radius: 2px; }\n.dsh-genui-chart-data { width: 100%; color: var(--dsw-alias-label-secondary, #667085); font-size: 12px; }\n.dsh-genui-chart-data summary { cursor: pointer; }\n.dsh-genui-chart-data .dsh-genui-table-wrap { margin-top: 7px; }\n\n.dsh-genui-mermaid-card { padding: 14px; }\n.dsh-genui-mermaid { display: flex; flex-direction: column; gap: 10px; width: 100%; margin: 0; }\n.dsh-genui-mermaid-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 8px; }\n.dsh-genui-mermaid-badge { color: var(--dsw-alias-label-tertiary, #98a2b3); font-size: 11px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; }\n.dsh-genui-mermaid-controls { display: inline-flex; align-items: center; gap: 4px; }\n.dsh-genui-mermaid-btn { min-width: 28px; height: 26px; padding: 0 7px; color: var(--dsw-alias-label-secondary, #667085); background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 6px; cursor: pointer; font-size: 12px; font-variant-numeric: tabular-nums; line-height: 1; }\n.dsh-genui-mermaid-btn:hover:not(:disabled) { color: var(--dsw-alias-label-primary, #1d2939); border-color: var(--dsw-alias-border-l3, #d0d5dd); }\n.dsh-genui-mermaid-btn:disabled { cursor: not-allowed; opacity: .45; }\n.dsh-genui-mermaid-viewport { width: 100%; max-height: 640px; padding: 12px; overflow: auto; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 10px; }\n.dsh-genui-mermaid-canvas { display: flex; justify-content: center; width: 100%; }\n.dsh-genui-mermaid-canvas-zoomed { width: max-content; min-width: 100%; }\n.dsh-genui-mermaid-svg { display: block; max-width: 100%; max-height: 520px; height: auto; }\n.dsh-genui-mermaid-loading { padding: 14px; }\n.dsh-genui-mermaid-footer { display: flex; flex-direction: column; gap: 6px; color: var(--dsw-alias-label-secondary, #667085); font-size: 12px; }\n.dsh-genui-mermaid-caption { color: var(--dsw-alias-label-secondary, #667085); }\n.dsh-genui-mermaid-source summary { cursor: pointer; }\n.dsh-genui-mermaid-source pre { max-height: 280px; margin: 7px 0 0; padding: 11px; overflow: auto; color: var(--dsw-alias-label-primary, #1d2939); background: var(--dsw-alias-markdown-code-block, var(--dsw-alias-bg-layer-2, #f2f4f7)); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 8px; white-space: pre; tab-size: 2; }\n.dsh-genui-mermaid-source code { font: 12px/1.55 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }\n\n.dsh-genui-skeleton { display: flex; flex-direction: column; gap: 10px; padding: 16px; color: var(--dsw-alias-label-tertiary, #98a2b3); background: var(--dsw-alias-bg-layer-1, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 12px; }\n.dsh-genui-skeleton-title { color: var(--dsw-alias-label-secondary, #667085); font-weight: 600; }\n.dsh-genui-skeleton-line { width: 72%; height: 10px; background: var(--dsw-alias-bg-layer-3, #eaecf0); border-radius: 999px; animation: dsh-genui-pulse 1.4s ease-in-out infinite; }\n.dsh-genui-skeleton-line:nth-child(3) { width: 88%; }\n@keyframes dsh-genui-pulse { 50% { opacity: .45; } }\n.dsh-genui-error { padding: 13px 14px; color: var(--dsw-alias-state-error-primary, #d92d20); background: var(--dsw-alias-bg-layer-1, #fff); border: 1px solid var(--dsw-alias-state-error-primary, #d92d20); border-radius: 10px; }\n.dsh-genui-error-title { display: flex; align-items: center; gap: 7px; font-weight: 650; }\n.dsh-genui-error-list { margin: 8px 0 10px; padding-left: 18px; }\n.dsh-genui-error-list code { overflow-wrap: anywhere; }\n.dsh-genui-error details { margin-top: 8px; }\n.dsh-genui-error summary, .dsh-genui-copy { cursor: pointer; }\n.dsh-genui-error pre { max-height: 320px; padding: 10px; overflow: auto; color: var(--dsw-alias-label-primary, #1d2939); background: var(--dsw-alias-markdown-code-block, #f2f4f7); border-radius: 7px; white-space: pre-wrap; overflow-wrap: anywhere; }\n.dsh-genui-copy { margin-top: 7px; padding: 4px 8px; color: inherit; background: transparent; border: 1px solid currentColor; border-radius: 6px; }\n.dsh-genui-toolview { width: 100%; margin: 7px auto; }\n.dsh-genui-toolrow { display: flex; flex-direction: column; gap: 4px; padding: 9px 11px; color: var(--dsw-alias-label-secondary, #667085); background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 9px; font-size: 12px; }\n.dsh-genui-toolrow-error { color: var(--dsw-alias-state-error-primary, #d92d20); }\n.dsh-genui-toolrow code { overflow-wrap: anywhere; }\n.dsh-genui-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }\n\n.dsh-genui-settings { display: flex; flex-direction: column; gap: 16px; width: 100%; color: var(--dsw-alias-label-primary, #1d2939); font: inherit; }\n.dsh-genui-settings *, .dsh-genui-settings *::before, .dsh-genui-settings *::after { box-sizing: border-box; }\n.dsh-genui-settings-list { display: flex; flex-direction: column; border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 12px; background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1, #fff)); overflow: hidden; }\n.dsh-genui-settings-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(200px, 280px); gap: 16px; align-items: start; padding: 14px 16px; border-bottom: 1px solid var(--dsw-alias-border-l2, #e4e7ec); }\n.dsh-genui-settings-row:last-child { border-bottom: 0; }\n.dsh-genui-settings-meta { display: flex; flex-direction: column; gap: 4px; min-width: 0; }\n.dsh-genui-settings-label-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }\n.dsh-genui-settings-label { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary, #1d2939); }\n.dsh-genui-settings-badge { padding: 1px 6px; font-size: 11px; font-weight: 550; color: var(--dsw-alias-state-info-primary, #1570ef); background: var(--dsw-alias-bg-layer-2, #f2f4f7); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); border-radius: 999px; }\n.dsh-genui-settings-reset { padding: 0; color: var(--dsw-alias-link, var(--dsw-alias-state-info-primary, #1570ef)); background: none; border: 0; cursor: pointer; font-size: 12px; }\n.dsh-genui-settings-reset:hover:not(:disabled) { text-decoration: underline; }\n.dsh-genui-settings-reset:disabled { opacity: .5; cursor: not-allowed; }\n.dsh-genui-settings-desc { margin: 0; font-size: 12px; color: var(--dsw-alias-label-secondary, #667085); line-height: 1.5; }\n.dsh-genui-settings-error { margin: 2px 0 0; font-size: 12px; color: var(--dsw-alias-state-error-primary, #d92d20); }\n.dsh-genui-settings-control { display: flex; align-items: center; justify-content: flex-end; min-width: 0; }\n.dsh-genui-settings-control input[type=\"text\"], .dsh-genui-settings-control input[type=\"number\"], .dsh-genui-settings-control select { width: 100%; padding: 7px 10px; color: var(--dsw-alias-label-primary, #1d2939); background: var(--dsw-alias-bg-base, #fff); border: 1px solid var(--dsw-alias-border-l3, #d0d5dd); border-radius: 8px; font: inherit; font-size: 13px; }\n.dsh-genui-settings-toggle { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; font-size: 13px; color: var(--dsw-alias-label-primary, #1d2939); }\n.dsh-genui-settings-toggle input { width: 16px; height: 16px; margin: 0; accent-color: var(--dsw-alias-state-info-primary, #1570ef); }\n.dsh-genui-settings-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }\n.dsh-genui-settings-notice, .dsh-genui-settings-feedback { padding: 10px 12px; border-radius: 9px; font-size: 12px; background: var(--dsw-alias-bg-layer-2, #f9fafb); border: 1px solid var(--dsw-alias-border-l2, #e4e7ec); color: var(--dsw-alias-label-secondary, #667085); }\n.dsh-genui-settings-feedback.dsh-genui-tone-success { color: var(--dsw-alias-state-success-primary, #12b76a); border-color: var(--dsw-alias-state-success-primary, #12b76a); }\n.dsh-genui-settings-feedback.dsh-genui-tone-error { color: var(--dsw-alias-state-error-primary, #d92d20); border-color: var(--dsw-alias-state-error-primary, #d92d20); }\n\n@media (max-width: 560px) {\n  .dsh-genui-card { padding: 14px; }\n  .dsh-genui-kv, .dsh-genui-kv-columns-1, .dsh-genui-kv-columns-2, .dsh-genui-kv-columns-3, .dsh-genui-kv-columns-4 { grid-template-columns: 1fr; }\n  .dsh-genui-buttons-row { flex-direction: column; align-items: stretch; }\n  .dsh-genui-form fieldset { grid-template-columns: 1fr; }\n  .dsh-genui-settings-row { grid-template-columns: 1fr; gap: 10px; }\n  .dsh-genui-settings-control { justify-content: flex-start; }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .dsh-genui-skeleton-line { animation: none; }\n}\n";
const cardStateStore = new Map();
const cardStateListeners = new Map();
const MAX_CARD_STATES = 1000;
const MAX_SESSION_CARD_STATES = 100;

function notifyCardState(key) {
  const listeners = cardStateListeners.get(key);
  if (listeners) listeners.forEach((listener) => listener());
}

function readCardState(key, initial) {
  if (!key || !cardStateStore.has(key)) return initial;
  return cardStateStore.get(key);
}

function pruneCardStates(sessionPrefix) {
  while (cardStateStore.size > MAX_CARD_STATES) {
    const oldest = cardStateStore.keys().next().value;
    cardStateStore.delete(oldest);
  }
  let count = 0;
  for (const key of cardStateStore.keys()) if (key.startsWith(sessionPrefix)) count += 1;
  while (count > MAX_SESSION_CARD_STATES) {
    const oldest = [...cardStateStore.keys()].find((key) => key.startsWith(sessionPrefix));
    if (!oldest) break;
    cardStateStore.delete(oldest);
    count -= 1;
  }
}

function writeCardState(key, value, sessionPrefix) {
  cardStateStore.delete(key);
  cardStateStore.set(key, value);
  pruneCardStates(sessionPrefix);
  notifyCardState(key);
}

function clearCardSession(sessionId) {
  const prefix = `${encodeURIComponent(String(sessionId))}::`;
  for (const key of [...cardStateStore.keys()]) if (key.startsWith(prefix)) cardStateStore.delete(key);
  for (const key of [...cardStateListeners.keys()]) if (key.startsWith(prefix)) cardStateListeners.delete(key);
}

function clearAllCardStates() {
  cardStateStore.clear();
  cardStateListeners.clear();
}

function cardStateKey(props, card) {
  const sessionId = String(props.sessionId || 'unknown-session');
  return card.id ? `${encodeURIComponent(sessionId)}::card:${card.id}` : null;
}

function useCardState(name, initial, stateKey) {
  const [fallback, setFallback] = React.useState(initial);
  const initialRef = React.useRef({ stateKey, value: initial });
  if (initialRef.current.stateKey !== stateKey) {
    initialRef.current = {
      stateKey,
      value: stateKey && initialRef.current.stateKey === null ? fallback : initial,
    };
  }
  const stableInitial = initialRef.current.value;
  const key = stateKey ? `${stateKey}::${name}` : null;
  const sessionPrefix = stateKey ? `${stateKey.split('::')[0]}::` : null;
  const subscribe = React.useCallback((listener) => {
    if (!key) return () => {};
    let listeners = cardStateListeners.get(key);
    if (!listeners) {
      listeners = new Set();
      cardStateListeners.set(key, listeners);
    }
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (!listeners.size) cardStateListeners.delete(key);
    };
  }, [key]);
  const getSnapshot = React.useCallback(() => key ? readCardState(key, stableInitial) : fallback, [key, stableInitial, fallback]);
  const stored = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const setStored = React.useCallback((update) => {
    if (!key) {
      setFallback(update);
      return;
    }
    const next = typeof update === 'function' ? update(readCardState(key, stableInitial)) : update;
    writeCardState(key, next, sessionPrefix);
  }, [key, stableInitial, sessionPrefix]);
  return key ? [stored, setStored] : [fallback, setFallback];
}

function WarningsPanel({ warnings }) {
  const h = React.createElement;
  if (!warnings?.length) return null;
  return h('div', { className: 'dsh-genui-warnings', role: 'status', 'aria-live': 'polite' },
    h('details', null,
      h('summary', null, `${warnings.length} 条提示`),
      h('ul', null, warnings.map((warning, index) => h('li', { key: index }, h('code', null, warning.path), ' ', warning.message)))));
}

function ErrorPanel({ errors, code, title = '卡片未能渲染' }) {
  const h = React.createElement;
  const [copied, setCopied] = React.useState(false);
  React.useEffect?.(() => {
    setCopied(false);
  }, [code]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code || '');
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return h('section', { className: 'dsh-genui-error', role: 'alert' },
    h('div', { className: 'dsh-genui-error-title' }, h('span', { 'aria-hidden': true }, '!'), title),
    h('ul', { className: 'dsh-genui-error-list' }, (errors || []).slice(0, 12).map((error, index) => h('li', { key: index }, h('code', null, error.path || '$'), ' ', error.message || 'Unknown error'))),
    h('details', null, h('summary', null, '查看源码'), h('pre', null, code || ''), h('button', { type: 'button', className: 'dsh-genui-copy', onClick: copy }, copied ? '已复制' : '复制源码')),
    copied ? h('div', { className: 'dsh-genui-feedback', role: 'status' }, '源码已复制') : null);
}

class GuiErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidUpdate(previous) {
    if (this.state.error && previous.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    if (this.state.error) return React.createElement(ErrorPanel, {
      errors: [{ path: '$', message: this.state.error.message || 'Renderer failed.' }],
      code: this.props.code,
      title: '卡片组件发生错误',
    });
    return this.props.children;
  }
}

const emptyUseInput = (selector) => selector(null);

function CardView({ card, warnings, props }) {
  const h = React.createElement;
  const useInput = props.useInput || emptyUseInput;
  const inputState = useInput((state) => state);
  const phase = inputState?.phase || 'plain';
  const [feedback, setFeedback] = React.useState('');
  const disabled = phase !== 'plain' || typeof props.inputActions?.insertText !== 'function';
  const disabledReason = phase !== 'plain'
    ? '输入框正在提交，请稍后重试'
    : typeof props.inputActions?.insertText !== 'function' ? '当前宿主未提供输入框操作' : '';
  const runAction = (text, mode) => {
    if (disabled) return;
    const actions = props.inputActions;
    const canSend = mode === 'send' && composerIsEmpty(inputState);
    const span = actions.captureInsertion?.();
    const inserted = actions.insertText(text, span);
    if (inserted === false) {
      setFeedback('输入框正在提交，请稍后重试');
      return;
    }
    if (canSend) actions.submit();
    else if (mode === 'send') setFeedback('已有未发送内容，已改为回填草稿');
    else setFeedback('已回填到输入框');
  };
  const stateKey = cardStateKey(props, card);
  const ctx = {
    sessionId: props.sessionId,
    stateKey,
    disabled,
    disabledReason,
    runAction,
  };
  return h('article', { className: 'dsh-genui-card', 'data-card-id': card.id || undefined },
    card.title || card.subtitle ? h('header', { className: 'dsh-genui-header' },
      card.title ? h('h3', { className: 'dsh-genui-title' }, card.title) : null,
      card.subtitle ? h('div', { className: 'dsh-genui-subtitle' }, card.subtitle) : null) : null,
    h(WarningsPanel, { warnings }),
    h('div', { className: 'dsh-genui-blocks' }, card.blocks.map((block, index) => {
      const Renderer = blockRenderers[block.type];
      if (!Renderer) return null;
      const blockCtx = {
        ...ctx,
        useCardState: (name, initial) => useCardState(`${block.type}:${index}:${name}`, initial, stateKey),
      };
      const node = h(Renderer, { key: index, block, ctx: blockCtx });
      if (block.type === 'mermaid') {
        return h(GuiErrorBoundary, {
          key: index,
          code: block.code,
          resetKey: `${stateKey || 'card'}:mermaid:${index}:${block.code}`,
        }, node);
      }
      return node;
    })),
    card.caption ? h('div', { className: 'dsh-genui-caption' }, card.caption) : null,
    feedback ? h('div', { className: 'dsh-genui-feedback', role: 'status' }, feedback) : null);
}

function CardSkeleton({ title }) {
  const h = React.createElement;
  return h('div', { className: 'dsh-genui-skeleton', role: 'status', 'aria-live': 'polite' },
    title ? h('div', { className: 'dsh-genui-skeleton-title' }, title) : null,
    h('div', { className: 'dsh-genui-skeleton-line' }),
    h('div', { className: 'dsh-genui-skeleton-line' }),
    h('span', { className: 'dsh-genui-sr-only' }, '正在生成卡片…'));
}

function GuiCard(props) {
  const h = React.createElement;
  const reactId = React.useId();
  const identity = `${props.sessionId || 'unknown-session'}:${reactId}`;
  const parser = React.useRef({ identity, state: null });
  if (parser.current.identity !== identity) parser.current = { identity, state: null };
  const code = typeof props.code === 'string' ? props.code : '';
  const config = props.config || runtimeConfig;
  const hasPrevalidated = !props.streaming && Boolean(props.validatedCard);
  const parsed = React.useMemo(
    () => (props.streaming || hasPrevalidated ? null : DSL.parseCard(code)),
    [code, props.streaming, hasPrevalidated],
  );
  const validation = React.useMemo(
    () => (hasPrevalidated ? null : (parsed?.ok ? DSL.validateCard(parsed.card, config) : null)),
    [parsed, config, hasPrevalidated],
  );
  let content;
  if (hasPrevalidated) {
    content = h(GuiErrorBoundary, { code, resetKey: `${identity}:prevalidated` },
      h(CardView, { card: props.validatedCard, warnings: props.validatedWarnings || [], props }));
  } else if (props.streaming) {
    const result = DSL.parseCardStream(code, parser.current.state, config);
    parser.current.state = result.state;
    if (result.card) {
      const streamValidation = DSL.validateCard(result.card, config);
      content = h(GuiErrorBoundary, { code, resetKey: `${identity}:stream` }, h(CardView, { card: result.card, warnings: streamValidation.warnings, props }));
    } else {
      content = h(CardSkeleton, { title: result.title });
    }
  } else if (!parsed.ok) {
    content = h(ErrorPanel, { errors: parsed.errors, code });
  } else {
    content = validation.ok
      ? h(GuiErrorBoundary, { code, resetKey: `${identity}:final` }, h(CardView, { card: parsed.card, warnings: validation.warnings, props }))
      : h(ErrorPanel, { errors: validation.errors, code });
  }
  return h('div', { className: 'dsh-genui-toolview' }, content);
}

const STANDALONE_MERMAID_MAX_CHARS = 20000;

function evaluateJsonFallbackCard(lang, code, streaming, config) {
  if (streaming || typeof code !== 'string' || (lang !== 'json' && lang !== '')) return null;
  const maxBytes = config?.maxCardBytes ?? DSL.DEFAULT_MAX_CARD_BYTES;
  if (code.length > maxBytes) return null;
  let card;
  try {
    const value = JSON.parse(code);
    if (value?.version === 1 && Array.isArray(value.blocks)) card = value;
  } catch {
    return null;
  }
  if (!card) return null;
  const validation = DSL.validateCard(card, config);
  return validation.ok ? { card, warnings: validation.warnings } : null;
}

function FenceLayer(props) {
  const h = React.createElement;
  const config = props.config || runtimeConfig;
  const lang = String(props.lang || '').trim().toLowerCase();
  const fallback = typeof React.useMemo === 'function'
    ? React.useMemo(() => evaluateJsonFallbackCard(lang, props.code, props.streaming, config), [lang, props.code, props.streaming, config])
    : evaluateJsonFallbackCard(lang, props.code, props.streaming, config);
  if (lang === 'gui') return h(GuiCard, { ...props, config });
  if (lang === 'mermaid') {
    if (props.streaming || typeof props.code !== 'string' || !props.code.trim()) return props.children;
    if (Array.from(props.code).length > STANDALONE_MERMAID_MAX_CHARS) {
      return h('div', { className: 'dsh-genui-toolview' },
        h(ErrorPanel, {
          errors: [{ path: 'mermaid', message: `Mermaid diagram exceeds the ${STANDALONE_MERMAID_MAX_CHARS}-character limit.` }],
          code: props.code,
          title: '图示未能渲染',
        }));
    }
    return h('div', { className: 'dsh-genui-toolview' },
      h(GuiErrorBoundary, { code: props.code, resetKey: `mermaid:${props.code}` },
        h('article', { className: 'dsh-genui-card dsh-genui-mermaid-card' },
          h(MermaidDiagram, { code: props.code }))));
  }
  if (!fallback) return props.children;
  return h(GuiCard, {
    ...props,
    validatedCard: fallback.card,
    validatedWarnings: fallback.warnings,
    streaming: false,
    config,
  });
}

function safeToolCardCode(block) {
  try {
    const card = block?.args?.value?.('card');
    return card === undefined ? '' : JSON.stringify(card, null, 2);
  } catch {
    return '';
  }
}

function RenderUiRow(props) {
  const h = React.createElement;
  const fallbackCode = safeToolCardCode(props.block);
  return h(GuiErrorBoundary, { resetKey: props.callId, code: fallbackCode }, h(RenderUiRowContent, props));
}

function RenderUiRowContent(props) {
  const h = React.createElement;
  const block = props.block || {};
  const phase = props.phase || 'preparing';
  if (phase !== 'result') return h('div', { className: 'dsh-genui-toolrow', role: 'status' }, h('span', null, phase === 'start' ? '正在生成卡片…' : '正在准备卡片…'));
  const card = block.args?.value?.('card');
  const summary = block.args?.text?.('summary') || '';
  const result = block.meta;
  const code = JSON.stringify(card ?? {}, null, 2);
  if (block.isError || result?.ok !== true) {
    const errors = result?.errors || [{ path: '$', message: '工具返回了错误。' }];
    return h('section', { className: 'dsh-genui-toolrow dsh-genui-toolrow-error', role: 'alert' },
      h('strong', null, '卡片被拒绝'),
      errors.map((error, index) => h('span', { key: index }, h('code', null, error.path), ' ', error.message)));
  }
  const validation = DSL.validateCard(card, props.config || runtimeConfig);
  if (!validation.ok) return h(ErrorPanel, { errors: validation.errors, code, title: '卡片结果未通过校验' });
  const displayCard = summary
    ? { ...card, title: card.title || summary, subtitle: card.subtitle || (card.title ? summary : '') }
    : card;
  return h(GuiCard, {
    ...props,
    validatedCard: displayCard,
    validatedWarnings: validation.warnings,
    code,
    streaming: false,
  });
}

function composerIsEmpty(state) {
  return !state?.draft?.trim() && !(state?.attachmentIds?.length);
}

function ensureStyles() {
  if (typeof document === 'undefined') return () => {};
  const existing = document.getElementById('dsh-genui-gallery-styles');
  if (existing) {
    existing.textContent = GENUI_STYLES;
    return () => {
      if (existing.parentNode) existing.remove();
    };
  }
  const style = document.createElement('style');
  style.id = 'dsh-genui-gallery-styles';
  style.setAttribute('data-dsh-genui-gallery', '');
  style.textContent = GENUI_STYLES;
  document.head.appendChild(style);
  return () => {
    if (style.parentNode) style.remove();
  };
}

const ClientPlugin = {
  inject: ['slots'],
  apply(ctx) {
    ctx.effect(() => ensureStyles());
    ctx.effect(() => () => clearAllCardStates());
    ctx.effect(() => ctx.slots.inject('conversation.chat.markdown.fence', () => ctx.slots.register({
      name: 'conversation.chat.markdown.fence',
      id: 'genui-gallery/card',
      order: 0,
      inject: (sessionId) => ({ sessionId }),
    }, (props) => React.createElement(FenceLayer, { ...props, config: runtimeConfig }))));
    ctx.effect(() => ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
      name: 'tool.call.toolview',
      id: 'genui-gallery/render-ui',
      key: 'render_ui',
      order: 0,
      inject: (sessionId) => ({ sessionId }),
    }, (props) => React.createElement(RenderUiRow, { ...props, config: runtimeConfig }))));
    if (typeof PluginConfigPage === 'function') {
      ctx.effect(() => ctx.slots.inject('plugins.row.config', () => ctx.slots.register({
        name: 'plugins.row.config',
        key: '@local/dsh-genui-gallery#genui-gallery',
      }, (props) => React.createElement(PluginConfigPage, props))));
    }
    const initialScheme = ctx.get?.('theme')?.getTheme?.()?.active?.colorScheme ?? ctx.theme?.getTheme?.()?.active?.colorScheme;
    if ((initialScheme === 'dark' || initialScheme === 'light') && typeof setMermaidThemeHint === 'function') {
      setMermaidThemeHint(initialScheme);
    }
    ctx.effect(() => () => {
      if (typeof setMermaidThemeHint === 'function') setMermaidThemeHint(null);
    });
    if (typeof ctx.on === 'function') {
      ctx.effect(() => ctx.on('connection/reset', () => clearAllCardStates()));
      ctx.effect(() => ctx.on('theme/change', (snapshot) => {
        const scheme = snapshot?.active?.colorScheme;
        if ((scheme === 'dark' || scheme === 'light') && typeof setMermaidThemeHint === 'function') {
          setMermaidThemeHint(scheme);
        }
      }));
    }
  },
};

    return { ...ClientPlugin, GuiCard, RenderUiRow, MermaidDiagram, PluginConfigPage, clearCardSession, clearAllCardStates };
  },
});
