# dsh-genui-gallery — 设计文档

> 一个适配 DeepSeek Harness 的生成式 UI 插件设计。
> 对标参考:`anh-chu/paseo-plugin-genui` @ `cd50b2a6b86583eb48915a17d919fd319f0c30ec`(Paseo,88 组件、10 组、`ui`/`app` 双结构、`render_ui` 工具 + 修复回路;Apache-2.0)。
> 对照竞品:`dsh-genui@0.3.4`(Vue + OpenTiny,运行时 6.8 MB,劫持 `conversation.chat.node`)。
>
> 目标平台:DSH `0.2.2-rc.5`(hostProtocolVersion 4 / Node 24.21.0)。
> 宿主基线:`@deepseek-ai/dsh-desktop-runtime@0.2.2-rc.5`;本机发布包不含 git SHA,契约以该版本源码文件和行号为准。
> 文档状态:已实现并通过 Node、宿主契约与本地浏览器验收;真实 DSH profile 安装需由使用者执行。

---

## 1. 问题陈述

### 1.1 参考实现真正有价值的三件事

Paseo 的 GenUI 之所以好用,不是因为组件多(88 个反而是负担),而是三件结构性决策:

1. **流式生成即渲染**:模型在回复里写 `ui`/`app` 结构,助手时间线转换器**流式**编译成真实组件。它没有采用 Markdown fence,也不需要工具调用或二次往返。
2. **本地重算**:滑块、开关、可编辑表格、决策权重在前端本地重算,不花一次模型调用。这是"生成式 UI"相对"markdown 表格"的唯一硬优势。
3. **回路闭合**:按钮/表单不是装饰,点击后的结构化选择通过 `Send` 直接发送,或通过 `Queue` 进入该 agent 的回复队列。它不是 DeepSeek Harness 输入框的草稿回填。

参考仓库只作为结构对照,不复用其代码。本设计有意偏离参考实现:采用 DSH 官方 fence,并以 `captureInsertion()` + `insertText()` 回填草稿;参考实现的 assistant timeline transformer、`Send`/`Queue` 语义不直接移植。

### 1.2 dsh-genui@0.3.4 的三个结构性缺陷

| 缺陷 | 现状 | 代价 |
|---|---|---|
| **运行时过重** | `lib/genui-runtime.js` 6.33 MB,`lib/client.js` 63 KB,`lib/index.js` 429 KB;整体 Vue 3 + OpenTiny 材料库,靠 `<dsh-genui-card>` 自定义元素 + lazy script 注入桥接 React 宿主 | 首屏多一次 ~6.8 MB 的脚本拉取;两套响应式系统共存;样式被 `removeOwnedStyles('dsh-genui')` 清掉后要用 `globalThis.__dshGenuiCss` 注册表抢救 |
| **劫持助手节点** | 注册 `conversation.chat.node` / `key: 'assistant-step'` / `priority: -1` 顶掉官方助手视图,并且要 `borrowReasoningBody` hack 让官方的 `conversation.chat.reasoning.body` 声明仍能解析 | 和任何其它想改助手渲染的插件互斥;官方升级内部结构就崩;承担全部 markdown/工具卡/流式逻辑的再实现 |
| **无校验、无目录、无修复** | prompt 是 OpenTiny 的 `genPrompt` 加 `adjustAuthoringPrompt()` 打补丁;模型吐错 JSON 就静默失败或渲染出空白卡片;没有 `render_ui` 工具,没有 turn-end 修复回路;组件白名单靠 prompt 里一段长文本 | 一次错误 = 一条坏消息;模型没有可对照的最小样例;prompt 体积大且随组件数线性增长 |

### 1.3 本设计的三条反制

1. **原生 React + 按需懒加载 Mermaid chunk**:不引入通用 UI 组件库。统计图表用手写内联 SVG(折线/面积/柱/散点),表格/表单/进度条/时间线用 `h()` 直出;主入口 `client.js` 只 `require` 宿主的共享 `react`,首屏零额外请求。流程图/架构图等图示依赖 `mermaid` 拆分为同级懒加载 chunk `client.mermaid.js`,仅在首次遇到 `mermaid` 围栏或 `mermaid` 块时通过 `require.async('./client.mermaid.js')` 按需加载。
2. **只用官方围栏插槽**:注册 `conversation.chat.markdown.fence` 的一层无 `key` HOC,服务所有语言围栏。`gui` 直接进入流式卡片;`mermaid` 在流式结束后渲染为净化后的 SVG 图示;`json` 与无语言代码块仅在内容为完整合法 v1 卡片时自动渲染,其余代码块一律原样返回 `children`。不改 `conversation.chat.node`,不碰推理节点,markdown/工具卡/流式全部仍由官方实现负责。这是宿主**明确文档化**的扩展点。
3. **闭合的 DSL + 服务端校验 + 双通道输出**:一个 14 种块的封闭 DSL(而不是 88 个组件),服务端能在渲染前判定对错;`render_ui` 工具让模型在**同一轮内**拿到结构化错误并自修;turn-end 兜底做一次修复追问。

---

## 2. 平台事实(全部已在本机核实)

设计只依赖下列已验证的宿主契约,路径相对
`/Applications/DeepSeek Harness.app/Contents/Resources/app/dsh/node_modules/@deepseek-ai/`。

| 能力 | 契约 |
|---|---|
| 围栏渲染 | `conversation.chat.markdown.fence`,`kind: 'hoc'`,`scope: 'session'`。注册 `{ name, id, order }` 的无 `key` 层服务所有 dispatch;owner props:`{ lang, code, streaming, meta? }`;标准 session props 提供 `inputActions`、`useInput`。注册项用 `inject: (sessionId) => ({ sessionId })` 显式注入会话身份。**组件不渲染 `children` 即替换整块代码块**;渲染则包裹。`keyDomain` 已占用:`diff` / `math` / `patch`。声明见 `dsh-client-ui-chat/src/client/contract/slots.ts:433`,注册示例见 `dsh-cordis-client-runner/src/client/slot-catalog.ts:385-449` |
| 提示词注入 | `ctx.systemPrompt.section({ name, order, text, interpolate })`;`ctx.systemPrompt.variable(name, fn)`,文本内 `{{name}}` 插值。见 `dsh-system-prompt/README.md` |
| 工具注册 | `ctx.tools.register(defineTool({ name, description, parameters, output: { schema, render, presentationMeta }, execute }))`。schema DSL:`string/number/integer/boolean/null/array/object/json/oneOf`。`presentationMeta` 把规范结果写入 tool block 的 `meta`。见 `dsh-tools/README.md` |
| 工具卡渲染 | `tool.call.toolview`,`kind: 'keyed'`,`key` = 线上工具名。owner props 含 `phase: 'preparing'|'start'|'result'` 与 `callId`;参数按 `block.args.value()/text()` 读取,规范结果按 `block.meta` 读取,错误标记为 `block.isError`,没有顶层同名字段。见 `dsh-client-ui-tool/src/client/contract/slots.ts:23` |
| HTTP 路由 | `ctx.webServer.register({ kind: 'exact'|'prefix', path, handler })`,返回 disposer;`resource(request)` 形式只接 GET/HEAD。见 `dsh-host-webserver/README.md` |
| 输入框回填 | 会话作用域 slot 组件拿到标准 props `inputActions: InputActions`:`setDraft(text)`、`insertText(text, span)`、`submit()`、`insertQuote(text, summary?)`、`captureInsertion()`。见 `dsh-client-ui-conversation/src/client/contract/input.ts:186-282` |
| 客户端插槽 | `ctx.slots.inject(name, () => ctx.slots.register({ name, key, id, order, label }, Component))`;bundle 形式 `window.__ModuleLoader__.load({ id, factory: (require) => … })`,共享表提供 `react`、`react-dom`、`react/jsx-runtime` |
| 设计令牌 | `--dsw-alias-bg-base`、`--dsw-alias-bg-layer-1..3`、`--dsw-alias-label-primary/secondary/tertiary/caption`、`--dsw-alias-border-l1..l4`、`--dsw-alias-state-{success,warn,error,business,info}-primary`、`--dsw-alias-card-fill`、`--dsw-alias-markdown-code-block`、`--dsw-alias-link` |

**关键结论**:`fence` 组件虽然不从 owner props 获取 `inputActions`,但作为 session-scoped slot 可直接从标准 props 拿到 `inputActions` 和 `useInput`;`sessionId` 由注册项的 `inject` 显式提供。因此卡片动作直接调用当前会话的 `inputActions`,不需要动作总线或 composer 桥。

---

## 3. DSL 设计

### 3.1 为什么是封闭 DSL 而不是组件目录

Paseo 用 88 个组件、OpenTiny 用一整套 TinyVue 白名单。两者都是"给模型一个组件市场",代价是:

- prompt 随组件数线性膨胀(OpenTiny 的 `genPrompt` 本身就是长文);
- 模型对组件 props 的记忆永远是抽样,错误率高;
- 前端必须有完整的组件运行时来解释任意 props。

本设计反过来:**14 种块,字段固定**。好处是:

- prompt 常驻体积可控(mini 档 ~40 行);
- 服务端能**穷举校验**——不是"看起来像",而是"字段名/类型/必填/取值范围全对";
- 前端渲染器是纯函数,无运行时查表、无动态组件解析;
- 错误信息可以精确到 `blocks[2].series[0].points[4].y`,模型能定向修。

表达力的损失用两条补:块组合(`stats` + `chart` + `table` 表达 90% 的"展示"需求),以及 `code`/`text`/`callout` 兜底自由文本。

### 3.2 卡片结构

```jsonc
{
  "version": 1,
  "title": "可选标题",
  "subtitle": "可选副标题",
  "blocks": [ /* 1..24 个块 */ ],
  "caption": "可选脚注",
  "id": "可选稳定 id,用于本地状态持久化"
}
```

容错(解析层,不是宽容渲染):

- 顶层是**裸数组** → 视为 `{ version, blocks }`(模型常这么写);
- 顶层是**单个块对象**(含合法 `type`)→ 包成单块卡片;
- 尾随逗号、BOM、被二次围栏的 JSON → 一次宽松重试;
- 除此之外**不放宽**:结构错误一律进错误通道。

#### 流式解析契约

`streaming === true` 时不能等完整 JSON 再 `JSON.parse`。`parseCardStream` 接收宿主持续增长的完整 `code` 文本,维护一个增量 tokenizer/parser,输出“当前可渲染前缀”和解析状态;输入只追加,每次从上次消费位置继续。

- 只暴露已经完整闭合的字段和块。字符串、数字、`true/false/null` 未读到明确边界时一律不提前提交;不猜半个 token。
- 对未完成的数组/对象,只在最近一个合法值或字段边界后**有界合成闭合括号**,且绝不能合成在字符串、转义符、数字或字面量内部。例如 `"title":"x",` 后可补出卡片外壳,`"subti` 不能。
- 裸数组可逐块补成卡片;单个块对象只有在 `type` 已完整且该块自身通过完整校验后才包成卡片。
- 每个候选前缀仍过同一份 `dsl.schema.json` 和语义校验。已完成但非法的块终止当前可渲染前缀,不越过错误去捞后面的块;不完整的最后一个块被忽略。
- 同一围栏实例内保留 `lastGood`(最近一次通过校验的前缀)及已渲染身份。新前缀较差时沿用 `lastGood`,不把卡片清空;每次只提交一次前缀结果,由 React 做后续渲染。
- `streaming` 转 `false` 后重新执行完整解析。完整且合法才提交最终卡;仍不合法则**丢弃前缀,改渲染 §6.3 的最终错误态**,不能把半张卡伪装成成功。
- 解析状态按 `sessionId` + React `useId()` 的挂载身份隔离;重新挂载或新生成时重置,不复用旧流。交互状态则按 `sessionId` + `card.id` 持久化,没有稳定 `card.id` 时退化为组件挂载期状态。

### 3.3 块目录

| type | 用途 | 关键字段 |
|---|---|---|
| `text` | 一段正文,可带语气 | `text` / `tone` / `strong` |
| `callout` | 结论、警告、错误框 | `title` / `text` / `tone` |
| `stats` | 2–4 个头条数字 + delta | `items[{label,value,delta?,hint?}]` |
| `kv` | 紧凑键值定义列表 | `items[{k,v}]` / `columns` |
| `list` | 无序/有序列表,可带 hint | `items[string \| {text,hint?}]` / `ordered` |
| `chart` | **折线/面积/柱/散点**,内联 SVG | `variant` / `series[{name,points:[{x,y}]}]` / `stacked` / `yMin` / `yMax` / `legend` |
| `table` | 数据表,本地排序,数字列右对齐 | `columns[{key,title,align?,format?}]` / `rows[]` / `sortable` / `caption` / `maxRows` |
| `form` | 类型化字段,提交拼成下一条消息 | `fields[{key,label,kind,options?,value?}]` / `submitLabel` / `submitPrompt` / `mode` |
| `buttons` | 一行选择,每个带自己的 prompt | `items[{label,prompt,tone?,hint?}]` / `mode` / `layout` |
| `progress` | 完成度/配额条 | `items[{label,value,max?,tone?}]` / `showValue` |
| `timeline` | 竖向事件轨 | `items[{label,at?,text?,tone?}]` |
| `divider` | 分隔线,可带标签 | `label` |
| `code` | 纯文本代码/配置兜底,不做语法高亮运行时 | `language?` / `text` / `caption?` |
| `mermaid` | 流程图/架构图/时序图/状态图/ER 图等 Mermaid 图示 | `code` / `caption?` |

`tone` 统一取 `neutral|info|success|warn|error`。
`form.fields[].kind` 取 `text|textarea|number|select|checkbox|date`。
`form.mode` / `buttons.mode` 取 `draft|send`,默认 `draft`;`buttons.layout` 取 `row|wrap|stack`,默认 `row`。
`chart.smooth` 是可选布尔值,默认 `true`,只对 `line`/`area` 生效。

### 3.4 校验规则(服务端与客户端共用一份)

机器可读契约见根目录 `dsl.schema.json`(JSON Schema 2020-12)。schema 定义规范化卡片的字段、类型、枚举和绝对上限;`lib/dsl.js` 只补 schema 无法表达的语义校验,两者不得各维护一份字段表。

产出 `{ ok, errors[], warnings[], blockCount }`:

- **errors**(阻断渲染 → 走修复链路):未知 `type` 或未知字段;缺必填字段;类型不符;枚举越界;`table.columns[].key` 重复;`form.fields[].key` 重复;`select` 无 `options`;任何 number 非有限值(包括 JSON 指数溢出);`progress.value > max`;`blocks` 为空、非数组或超过 `maxBlocks`;规范化卡片的 UTF-8 字节数超过 `maxCardBytes`;`version` 不匹配。schema 的绝对上限是 24 块,配置可把 `maxBlocks` 收紧到 1..24。
- **warnings**(渲染并显示提示):`table.rows` 超过 `maxRows`(只渲染前 `maxRows` 行,并显示“显示 X / Y 行”);`form.mode === 'send'` 或 `buttons.mode === 'send'`;状态卡(`form` 或 `sortable table`)缺稳定身份;行缺列。

`maxCardBytes` 在规范化后、渲染前对 `JSON.stringify(card)` 的结果按 UTF-8 字节计算,默认 256 KiB,防止超长 `code`/表格绕过字段级上限。schema 无法表达跨字段总预算,因此由语义校验和 prompt 共同使用。

`warnings` 的展示路径固定为:卡片顶部一条摘要“N 条提示”,可展开查看全部 `path/message`;toolview 在回执行展示同样内容。不能只存在于返回值。模型把 `lable` 写成 `label` 时,会同时得到缺必填字段和未知字段两个 error,定位精准。

---

## 4. 运行时架构

```
┌──────────────────────── Host (Node, ESM) ────────────────────────┐
│ lib/index.js                                                     │
│  ├─ inject: ['systemPrompt', 'tools', 'webServer', 'sessionQuery'] │
│  ├─ apply(ctx, config)                                           │
│  │   ├─ systemPrompt.section({ name, order, text })  ← promptText(mode)
│  │   ├─ tools.register(defineTool(render_ui))        ← 校验闸门    │
│  │   ├─ webServer.register({ kind:'exact', path, handler })       │
│  │   ├─ webserver/index-inject                   ← client config │
│  │   └─ ctx.on('agent/turn-stopping')              ← repair      │
│  └─ Config (Schemastery): sectionOrder, sectionName, promptMode,  │
│                    repair, galleryRoute, maxBlocks, maxCardBytes  │
└──────────────────────────────────────────────────────────────────┘
                              │  HTTP + 事件
┌──────────────────────── Client (React, web) ─────────────────────┐
│ client.js  （window.__ModuleLoader__ 工厂）                       │
│  ├─ slots.inject('conversation.chat.markdown.fence')             │
│  │    └─ register({ name, id:'genui-gallery/card' })             │
│  │         → <FenceLayer> → gui 流式卡片 / 合法 JSON 自动渲染    │
│  │                         → 其他代码块原样 children             │
│  ├─ slots.inject('tool.call.toolview')                            │
│  │    └─ register({ key:'render_ui' }) → <RenderUiRow />          │
│  └─ renderers/  chart(SVG) table form buttons stats kv list      │
│                 progress timeline code callout text divider      │
└──────────────────────────────────────────────────────────────────┘
```

### 4.1 分层职责

| 层 | 职责 | 不做什么 |
|---|---|---|
| `dsl.schema.json` | 机器可读 DSL 契约:字段、类型、枚举、绝对上限 | 不包含宿主接线和渲染 |
| `lib/dsl.js` | 消费 schema,补语义校验,负责解析、gallery 数据和 prompt 文本 | 不碰 IO、不碰 React |
| `lib/index.js` | 宿主接线:prompt section、`render_ui` 工具、HTTP 路由、配置、turn-stopping 修复监听 | 不渲染 |
| `client.js` | 两个插槽注册 + 全部渲染;卡片动作直接使用标准 props 的 `inputActions` | 不维护第二份校验逻辑 |
| `renderers/*` | 展示组件,`{block, ctx}` → SVG/DOM;可持有本地交互状态 | 不发请求、不持有跨卡片状态 |

`dsl.schema.json` 是字段契约的唯一真相;`lib/dsl.js` 同时被 host(ESM import)与 client bundle(构建期内联)使用,schema 也在构建期内联。**校验逻辑只有一份**,prompt 字段表与 `spec.json` 必须从同一契约生成或由 `check.mjs` 校验一致性。

### 4.2 渲染器要点

- **图表**:`viewBox` + 手算比例尺,容器宽度通过 `ResizeObserver` 同步,窗口变化时重算,流式内容更新不触发重新测量。图表高度限制在 180–220px,横轴标签按可用宽度抽稀。折线用 `<path d>`(Catmull-Rom 平滑,由 `smooth` 控制,默认 `true`),面积用同路径 + 基线闭合,柱用 `<rect>`,散点用 `<circle>`。轴刻度用 `nice numbers` 算法取 4–6 个刻度。`yMin/yMax` 缺省时留 8% 余量。所有颜色取 `currentColor` 或 `--dsw-alias-state-*`,自动跟随深浅色主题。
- **表格**:`sortable` 是**本地排序**(点击列头,`useState` 存 `{key, dir}`),不重算模型。数字列自动右对齐 + `tabular-nums`。
- **表单**:受控 `useState`;提交时按 `submitPrompt` 模板 + `key: value` 逐行拼 Markdown,直接调用当前会话的 `inputActions`。
- **流式**:`streaming === true` 时使用 §3.2 的 `parseCardStream` 增量解析并保留 `lastGood`。尚无有效块时渲染淡色“正在生成卡片…”骨架及已完整解析的 `title`;已有有效前缀时在原位更新,不用骨架替换。结束后再走一次完整校验:合法提交最终卡,非法则整体切换到 §6.3 错误态并保留源码查看。

### 4.3 可访问性与渲染隔离

- **纯文本与 SVG 净化边界**:`text`、`callout`、标签、prompt、代码块一律作为纯文本渲染;禁止 `dangerouslySetInnerHTML`,也不解析模型提供的 HTML/Markdown。`mermaid` 块与 ` ```mermaid ` 围栏使用 `securityLevel: 'strict'` + `htmlLabels: false` + 锁定 `secure` 指令键(阻止 `themeCSS` 等指令注入)并先剥离 `%%{...}%%` 指令,返回 SVG 后再经 `DOMParser` 剥离脚本/SMIL/事件属性/外链与 CSS `url()`/`@import`/`image-set`,最后通过 `replaceChildren(importNode(...))` 挂载。
- **语义与键盘**:动作使用原生 `<button type="button">`,表单使用 `<form>`、`<label>`、`<fieldset>/<legend>`;排序按钮支持 Enter/Space,并设置 `aria-sort`。所有交互必须有可见 `:focus-visible` 样式,禁用原因在卡片内可见,不只放在 `title`。
- **图表替代文本**:每张图用 `<figure>/<figcaption>` 包裹,SVG 设置 `role="img"` 和摘要 `aria-label`,统计图另提供屏幕阅读器可读的数据表,Mermaid 图示提供可展开源码与缩放控件;状态不能只靠颜色区分。
- **进度与反馈**:进度条优先使用带标签的 `<progress>`;warning/动作反馈使用 `role="status"` 或 `aria-live="polite"`,最终错误使用 `role="alert"`。
- **故障隔离**:每张 fence 卡、每张独立/内嵌 Mermaid 图示和每个 `render_ui` toolview 独立包 React error boundary(类组件)。单个 renderer 崩溃只切换到局部错误态,不拖垮整条助手消息;错误态仍可查看原始源码。

---

## 5. 交互回路

### 5.1 为什么必须有回路

卡片如果是只读的,它只是"更好看的 markdown"。回路的三个层次:

1. **本地重算**(不花模型调用):表格排序、表单填写。MVP 不做 tab 切换,也不把 `progress` 做成可拖动控件。
2. **回填草稿**(一次确认):`mode: 'draft'` —— 点击后把 prompt 写进输入框,用户可改可取消。
3. **直接发送**(零确认):`mode: 'send'` —— 仅用于无歧义、可逆的选择。

默认 `draft`。`send` 必须在 `form`/`buttons` 上显式声明,且校验器会打 warning。

### 5.2 动作直达 `inputActions`

`fence` 是 session-scoped slot,标准 props 直接提供 `inputActions`、`useInput` 和 `sessionId`。因此不引入动作总线,也不注册 `conversation.input.left` 桥;卡片天然只操作自己所属的会话。

- **draft**:先 `captureInsertion()` 获取当前选区与草稿 revision,再 `insertText(text, span)`。这样是追加/插入,不会覆盖已有草稿或引用芯片,并进入一次 undo。返回 `false` 时在卡片内显示“输入框正在提交,请稍后重试”。
- **send**:仅当 `useInput(s => s.phase) === 'plain'` 且当前 draft 与 attachments 都为空时,插入文本后调用 `submit()`。若草稿或附件非空,自动降级为 draft 插入,并提示“已有未发送内容,已改为回填草稿”,绝不覆盖或丢弃用户输入。
- 所有动作在非 `plain` 阶段禁用;按钮禁用状态直接订阅 `useInput`,不需要跨组件同步。
- `InputActions` 没有公开 `focus()`/`notify()`;MVP 不调用这两个 API,反馈保留在卡片内。

`submit()` 仍走完整提交生命周期(adjudication → claim → sink),失败由宿主回滚并呈现 notice;插件不自行实现重试。

### 5.3 卡片内状态与"再次生成"

同一张卡片在会话回放时会重新渲染。为了让本地状态(排序、表单草稿)不丢,状态 key 必须以 `sessionId` 为第一段,第二段使用 `card.id`。`code` hash 在流式期间会变化,不能作为状态卡 key;缺少稳定 `card.id` 时,状态卡退化为组件挂载期 `useState`,并给出 warning,不写入模块级 Map。

状态保存在模块级 `Map`,用 `useSyncExternalStore` 订阅(`getSnapshot` 保持纯读取,写操作维护按写序淘汰);全局最多 1000 条、每会话最多 100 条,并在宿主浏览器 `connection/reset` 事件或插件卸载时清理(宿主 `session/disposed` 仅在 Node 侧派发,用于清理服务端 repair ledger)。刻意**不**写 `localStorage`:一个会话的临时交互不该跨会话泄漏。

### 5.4 回填文本的写法(重要)

`buttons[].prompt` 和 `form.submitPrompt` 是**字面量**。prompt 文本里明确规定:"写成用户会发出的那条消息,包含下一轮需要的一切上下文"。反例:`prompt: "A"`。正例:`prompt: "选择路径 A(in-place 迁移)。给出迁移脚本和回滚步骤。"`

表单提交拼装:

```
{submitPrompt}
- name: dsh-my-plugin
- profile: desktop
- charts: true
- port: 5173
```

---

## 6. 校验与修复

### 6.1 双通道

| 通道 | 触发 | 模型看到什么 |
|---|---|---|
| **`render_ui` 工具**(主动) | 模型想"确认无误地出卡" | 工具结果:`{ ok: true, blockCount, warnings[] }` 或 `{ ok: false, errors[{path,message}] }`。**失败时保留错误回执但不渲染卡片**,模型在同一轮内改。 |
| **`[genui]` 修复追问**(兜底) | 模型直接写了 ` ```gui ` 围栏但内容非法 | turn 结束后,宿主收到一条以 `[genui]` 开头的注入消息,含每个坏围栏的 `path/message` |

### 6.2 `render_ui` 工具契约

```ts
const issueSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    path: { type: 'string', required: true },
    message: { type: 'string', required: true },
  },
}

defineTool({
  name: 'render_ui',
  description: 'Render a validated UI card in the reply. Use when the user asks for a chart, '
             + 'a comparison table, a choice, or fill-in parameters. The card is validated '
             + 'before it is shown; on failure the errors come back for you to fix in this turn.',
  parameters: {
    card:    { type: 'json', required: true, description: 'The card object (see the DSL in the system prompt)' },
    summary: { type: 'string', required: true, description: 'One sentence: the takeaway the card shows' },
  },
  output: {
    schema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        ok: { type: 'boolean', required: true },
        blockCount: { type: 'integer', required: true },
        errors: { type: 'array', required: true, items: issueSchema },
        warnings: { type: 'array', required: true, items: issueSchema },
      },
    },
    render: (_args, value) => value.ok
      ? [{ type: 'text', text: `Card rendered (${value.blockCount} blocks).` }]
      : [{ type: 'text', text: 'Card rejected:\n' + value.errors.map(e => `- ${e.path}: ${e.message}`).join('\n') }],
    presentationMeta: (_args, value) => value,
  },
  async execute({ card }) {
    return validateCard(card)
  },
})
```

**为什么用 `card: { type: 'json' }` 而不是 `string`**:`json` 是 schema DSL 里授权的"作者类型",模型直接给对象,省掉一层字符串转义。

**结果记录语义**:返回 `{ ok: false }` 或抛错都会留下工具调用/结果记录。`output.presentationMeta` 让规范结果进入 `block.meta`,toolview 不依赖已投影的 `block.content`。插件只能保证“非法卡不渲染”,不能保证“不进会话”;错误记录保留用于审计和模型自修。

#### toolview 渲染闸门

`tool.call.toolview` 的 props 没有顶层 `args/meta/isError`,必须按阶段读取 `block`:

- `preparing`/`start`:只显示 preparing 状态,不渲染卡片。
- `result`:通过 `block.args.value('card')` 和 `block.args.text('summary')` 读取参数,通过 `block.meta` 与 `block.isError` 读取规范结果;只有 `!block.isError && block.meta.ok` 才继续用客户端校验并渲染 `<GuiCard>`。
- 失败时渲染错误行,展示 `block.meta.errors`;绝不因为 `block.args.card` 存在就直接画卡。
- `output.render` 负责模型/native 内容投影,真正卡片由 toolview 渲染;`summary` 用作卡片标题或回执副标题。

### 6.3 围栏层的错误态

围栏路径没有模型反馈(模型已经说完话了)。所以错误态是**给人看的**,但要有用:

```
┌─────────────────────────────────────────┐
│ ⚠ 卡片未能渲染                            │
│ blocks[2].series[0].points[3].y          │
│ 必须是有限数字,收到 "n/a"                  │
│                              [查看源码]   │
└─────────────────────────────────────────┘
```

`查看源码` 展开原始围栏文本(等宽、可复制)。**绝不**把裸 JSON 直接铺在主流程里——那是当前 dsh-genui 在解析失败时最糟的体验。

### 6.4 turn-end 修复回路

- 监听 `ctx.on('agent/turn-stopping', ({ agent, turn, signal }) => …)`;该事件在 turn 关闭边界触发,此时没有未完成的工具调用或新 steering。
- 先检查 live header 的 `origin`,再通过 `ctx.sessionQuery.readSession(agent.session.id)` 读取快照并复核 `snapshot.session.origin`,跳过 subagent,只处理 root agent;读取失败不阻断当前 turn。
- 扫本轮 assistant 消息里的 ` ```gui ` 围栏,逐个 `parseCard` + `validateCard`;只扫描已闭合围栏。
- 有错 → 用 `createUserMessage` 创建**一条**以 `[genui]` 开头的用户可见提示,source 标记为 `{ kind: 'genui-repair', form: 'notice', summary: boundContextSummary(...) }`,再调用 `agent.followup(message)` 发起独立修复轮次。
- 每个原始用户消息最多修复一次;source 为 `genui-repair` 的轮次不再扫描,防止修复失败后无限自我触发。
- 提示形如:
  ```
  [genui] 你的回复里有 1 张卡片无法渲染:
  blocks[0].series[0].points[2]: y must be a finite number
  请只重发修正后的 ```gui 围栏,不要重复其它内容。
  ```
- 配置开关 `repair: 'off' | 'once'`(默认 `once`)。做成可关,因为每次修复都是一次额外模型调用。

---

## 7. Prompt 分级

`promptMode: 'off' | 'mini' | 'standard' | 'plus'`,默认 `standard`。

| 档 | 内容 | 体积 |
|---|---|---|
| `off` | 不注册 section,同时不注册 `render_ui` 工具;围栏渲染器仍保留 | 0 |
| `mini` | 一段说明 + 一个最小示例 + 6 条规则 | ~40 行 |
| `standard` | mini + 14 块字段表 + 交互说明 | ~95 行 |
| `plus` | standard + 7 个完整 gallery 示例 + 全部 id 列表 | ~270 行 |

设计取舍:

- **默认 `standard`**,因为字段表是模型唯一可靠的记忆锚点;`mini` 留给长会话/小模型。
- **`plus` 的示例用一行 JSON**(不 pretty-print):pretty-print 的示例 token 数翻倍,而模型对压缩 JSON 的模仿能力足够。
- **prompt 里不写"总是出卡"**。这是 dsh-genui 用 `adjustAuthoringPrompt()` 打补丁修的问题:原始 OpenTiny prompt 会劫持所有普通回答。本设计从源头就把"卡片是给结构用的,散文仍是默认"写进规则第一条。

---

## 8. 设置项

```js
const choice = (...values) => Schema.union(values.map((value) => Schema.const(value)));

export const Config = Schema.object({
  sectionOrder: Schema.number().step(1).min(0).default(82).volatile(),
  sectionName: Schema.string().min(1).default('genui:gallery').volatile(),
  promptMode: choice('off', 'mini', 'standard', 'plus').default('standard').volatile(),
  repair: choice('off', 'once').default('once').volatile(),
  galleryRoute: Schema.boolean().default(true).volatile(),   // 是否挂 /dsh-genui-gallery/*
  maxBlocks: Schema.number().step(1).min(1).max(24).default(24).volatile(),
  maxCardBytes: Schema.number().step(1).min(1024).max(1048576).default(262144).volatile(),
})
```

全部 7 个字段均标记 `.volatile()`,由宿主 `dsh-settings` 暴露并在 `loader/volatile-update` 触发时原地重载 prompt/工具/路由/修复监听;客户端通过 `plugins.row.config`(`key: '@local/dsh-genui-gallery#genui-gallery'`)向侧边栏 **Plugins** 页面注册可视化配置表单(`renderers/settings.js`),利用宿主传入的 `{ view, form }` 直接持久化到当前 profile 的 `cordis.patch.yml`。`maxBlocks` 是运行时收紧值:校验器和 prompt 都使用配置值,schema 的 24 是绝对上限。`maxCardBytes` 是规范化卡片的 UTF-8 字节预算,默认 256 KiB,最大 1 MiB;校验器与 prompt 使用同一配置。`promptMode: 'off'` 同时关闭 `render_ui` 注册,避免工具描述引用不存在的系统 prompt。

`sectionOrder` 默认 82:排在 dsh-genui 的 80 之后。两个插件可以共存(不同的围栏 `key`:`gui` vs `schemaJson`),但**同时开启会让 prompt 重复讲两套 DSL**。README 里明确写:二选一。

---

## 9. HTTP 路由

全部 `kind: 'exact'`,只读,不写盘:

| 路径 | 用途 |
|---|---|
| `GET /dsh-genui-gallery/gallery.json` | 全部 gallery 卡片(前端"插入示例"面板 / 自检) |
| `GET /dsh-genui-gallery/spec.json` | 块目录 + 校验规则的机器可读投影(给外部工具/测试) |
| `GET /dsh-genui-gallery/health` | `{ version, promptMode, blocks: 14, gallery: 7, maxBlocks, maxCardBytes }` |

**不做**文件读取、不做网络抓取。paseo 的 `Load(path)` / `Image(path)` / Photon 地理编码 / OSM 瓦片 / 图片代理是它最重的一块攻击面;本设计把"卡片里要图"降级为 `code`/`text` 之外的**不做**,理由:DSH 已有 `read` 工具与附件管线,卡片不该成为第二条文件通道。

---

## 10. 与 dsh-genui 的对比

| 维度 | dsh-genui 0.3.4 | 本设计 |
|---|---|---|
| 运行时 | Vue 3 + OpenTiny,6.8 MB 额外脚本 | 主包复用宿主 `react`(~115 KB);Mermaid 拆为按需懒加载 chunk `client.mermaid.js` |
| 挂载点 | 劫持 `conversation.chat.node`(assistant-step)+ reasoning-body hack | 官方 `conversation.chat.markdown.fence` 一层 |
| 组件模型 | 88+ 组件的 schemaJson 白名单 | 14 个封闭块 + 独立 ` ```mermaid ` 围栏 |
| 校验 | 无 | 服务端 + 客户端共用 schema 与语义校验 |
| 错误 | 静默 / 空白卡 | 精确到点位的错误态 + `render_ui` 同轮自修 + turn-end 兜底 |
| 交互 | 自定义元素 + `continueChat` customAction | fence 直连 `inputActions.insertText/submit`,走官方提交生命周期 |
| 文件/网络 | 有(含图片代理) | 无 |
| prompt | 第三方 genPrompt + 事后打补丁 | 原生按档位生成,从源头不劫持普通回答 |
| 与其它插件 | 与改助手渲染者互斥 | 只占一个未使用的围栏 key |

---

## 11. 文件布局

```
dsh-genui-gallery/
├── dsl.schema.json         # JSON Schema 2020-12:机器可读 DSL 契约
├── package.json            # dsh.bundle.patch + dsh.client{platform:'web'}
├── cordis.patch.yml        # insert: genui-gallery
├── lib/
│   ├── index.js            # 宿主接线:prompt / render_ui / 路由 / Config / repair
│   ├── dsl.js              # 消费 schema + 语义校验 + 解析 + gallery + promptText
│   └── repair.js           # 闭合围栏扫描、修复计划与一次性 ledger
├── client.source.js       # 客户端源:2 个插槽注册、状态、错误边界与动作
├── client.js               # 生成的 __ModuleLoader__ 主入口工厂
├── client.mermaid.js       # 生成的懒加载 Mermaid chunk(gitignored,npm prepare/build 生成)
├── styles.css              # 设计令牌与响应式样式(构建时内联)
├── renderers/
│   ├── index.js            # block type → 组件 的静态映射
│   ├── chart.js            # 内联 SVG:line/area/bar/scatter + 刻度
│   ├── mermaid.js          # 懒加载 Mermaid 渲染、严格净化与缩放
│   ├── table.js            # 本地排序
│   ├── form.js             # 受控字段 + 拼装
│   └── primitives.js       # stats/kv/list/callout/progress/timeline/code/text/divider
├── gallery/*.json          # 7 张示例卡(同时是 plus 档 prompt 的来源)
├── scripts/
│   ├── build.mjs           # 拼 client.js 与 client.mermaid.js:内联 schema + dsl.js + renderers/*
│   ├── check.mjs           # DSL/gallery/streaming/repair 自检
│   └── check-host.mjs      # Config、宿主注册、tool 结果与修复接线自检
├── README.md
└── DESIGN.md               # 本文档
```

### 11.1 构建策略

不引入打包器。`scripts/build.mjs` 做五件事:

1. 读 `dsl.schema.json`、7 张 gallery 与 `lib/dsl.js`,把 JSON 作为构建期常量内联,并剥掉 `lib/dsl.js` 的 `export` 关键字后包进 IIFE 得到 `DSL` 命名空间;
2. 按固定顺序拼接 `renderers/*.js`(它们只依赖 `react` 与 `DSL`);
3. 把 `styles.css` 作为字符串内联,由客户端在 `ctx.effect()` 中注入带固定 id 的 `<style>` 并在卸载时移除;
4. 把 `node_modules/mermaid/dist/mermaid.min.js` 包成独立 `client.mermaid.js` chunk(`chunk: 'client.mermaid.js'`,隔离全局污染、禁用 `startOnLoad`)先写盘,再输出 `client.js`(确保主入口 revision 晚于 chunk);
5. 在 Node `vm` 中对 `client.js` 与 `client.mermaid.js` 双方做注册与工厂导出冒烟检查。`package.json` 的 `prepare` 钩子自动执行构建。

理由:`client.js` 与 `client.mermaid.js` 是**产物**,必须是这条固定形状;用 bundler 反而要额外配置外部化(`react`、`react/jsx-runtime`)和 CJS 包装。手写生成器可读、可 diff、可控。

### 11.2 自检与验收

#### Node 自检

`npm run check` 在 node 里跑,不依赖浏览器:

- `dsl.schema.json` 自身是合法 JSON Schema;7 张 gallery 卡全部通过 schema 与 `validateCard().ok`;
- 14 个块各至少一个正例和一个负例(缺必填、类型错、枚举越界、重复 key、纯空白 `mermaid.code`);
- `maxBlocks`、`maxCardBytes`、非有限 number、`progress.value > max`、`select` 缺 `options` 的边界用例;
- `parseCard` 的容错分支:裸数组、单块、尾随逗号、二次围栏;
- `parseCardStream` 的截断用例:字段/块/字符串/数字边界、有界合成闭合、非法已完成块(含单块精确路径)、`lastGood` 保留、结束后合法提交与非法转错误态;
- schema、块目录、prompt 字段表、`spec.json` 投影的块数量与字段集合一致;
- `promptText` 四档中除 `off` 外都非空且包含 `gui` 与 `mermaid` 围栏示例;`off` 不注册工具;
- root-agent/source 判定与“每个原始用户消息最多修复一次”的纯策略用例;
- `scripts/check-host.mjs` 验证 Schemastery 默认值/非法值、prompt/tool/三路由/config 注入、`presentationMeta`、health、一次性 followup、off 模式、`FenceLayer` 语言范围限制与 Mermaid 净化/渲染队列。

当前 `npm run verify` 会执行全部 Node/宿主契约测试、全量源文件语法检查、重建 `client.js` 与 `client.mermaid.js`、执行双工厂冒烟并检查产物语法。

#### 浏览器验收记录(2026-11-27)

使用临时 React 19 宿主模拟 `useInput`/`inputActions`/`sessionId`,直接加载生成的 `client.js`,通过 Qoder 内建浏览器完成:

- 6 张 gallery、非法卡、纯文本 HTML/脚本、6 个 SVG 图表、表单与 toolview preparing/rejected/accepted-with-warning 状态;
- 表格数字排序、表单填写并追加到已有草稿、send 在空 composer 立即提交、附件存在时降级为草稿、非 plain 阶段禁用;
- 相同 `card.id` 在两个会话间排序隔离、流式骨架到完整表单的更新且保留已填 `Name`、深浅色主题;
- 页面无横向溢出,控制台无 error/warn,脚本资源均返回 200。

尚未执行:真实 DSH profile 安装、宿主桌面内的最终端到端验收、LRU 压测、键盘读屏人工验收和 renderer 故障注入。这些不应由本地模拟宿主的结果替代。

---

## 12. 里程碑

| 阶段 | 交付 | 验收 |
|---|---|---|
| **M1 DSL** | `dsl.schema.json` + `lib/dsl.js` + `scripts/check.mjs` | 正/负例全绿;13 块目录、schema 与 prompt 文本同源 |
| **M2 宿主** | `lib/index.js`:section + 三路由 + Config | `health` 返回预期;prompt 出现在系统提示里 |
| **M3 渲染** | `client.js` + 全部 renderers + ErrorBoundary | 6 张卡、深浅色和图表边界通过;流式保留 `lastGood`,最终非法整体转错误态;键盘/文本替代/纯文本安全验收通过 |
| **M4 交互** | fence 直连 `inputActions` | draft 不覆盖已有内容;send 在非空草稿/附件时降级为 draft;非 plain 阶段禁用;多会话状态隔离 |
| **M5 工具** | `render_ui` + `tool.call.toolview` 行 | 非法卡保留错误回执但不渲染;toolview 按 `block.meta/isError` 闸门渲染;warnings 可见 |
| **M6 修复** | turn-stopping 扫描 + `[genui]` followup | root agent 每次原始用户消息最多修复一次;连续两次失败不再触发;修复来源轮次不再触发 |
| **M7 文档** | README(安装/与 dsh-genui 共存说明)+ 对比表 | 新用户按 README 的 3 步本地链接安装 |

**实现状态**:M1–M7 代码与文档已落地,Node/宿主/本地浏览器验收通过;真实 DSH profile 安装未在本次开发中执行,需由使用者按 README 操作。

---

## 13. 风险与对策

| 风险 | 影响 | 对策 |
|---|---|---|
| 宿主升级改 `fence` props | 渲染或动作失效 | owner 只用 `lang/code/streaming/meta`;标准 props 只依赖 `inputActions/useInput/sessionId`;`streaming` 缺失时按 `false` 兜底 |
| 输入框繁忙或已有未发送内容 | 点击无效或覆盖草稿 | 非 `plain` 禁用;draft 用 `captureInsertion + insertText`;send 在草稿/附件非空时降级为 draft |
| 修复再次生成坏卡 | 无限额外模型调用 | 修复消息使用独立 source;每个原始用户消息最多一次;`genui-repair` 来源轮次不再扫描 |
| 状态卡跨会话串数据 | 表单/排序互相污染 | state key 以 `sessionId` 开头,第二段使用 `card.id`,流式 code hash 不作 key;无稳定 id 时退化为挂载态;全局/每会话 LRU 上限并在 session 释放时清理 |
| 模型不写围栏、永远走 `render_ui` | 失去流式 | prompt 里 `render_ui` 定位为"需要确认时";围栏是默认路径 |
| 13 块表达力不足 | 用户要的东西画不出 | `code`/`text` 兜底;真需要新块时先升 DSL version,不改旧字段 |
| 与 dsh-genui 同时启用 | prompt 重复、模型困惑 | README 明确二选一;`sectionName` 不同便于在设置里识别 |
| 手写 SVG 的刻度/空数据边界 | 图表崩 | schema/语义校验覆盖数据边界;浏览器验收覆盖单点、全 0、负值、混合 x、不等长 series |
| 流式 JSON 半截被当成完整值 | 卡片闪烁或展示错值 | 增量 tokenizer + 有界闭合;已完成非法块终止前缀;`lastGood` 保留;结束后完整校验 |
| 模型产出超长卡片 | 解析/渲染占用失控 | schema 字段与数量上限 + `maxBlocks` + 规范化后 `maxCardBytes`,在渲染前阻断 |
| 模型文本夹带 HTML/脚本 | XSS 或布局破坏 | 所有模型文本走 React 文本节点;禁止 `dangerouslySetInnerHTML` 和动态样式 |
| 单个 renderer 抛错 | 拖垮助手消息 | 每卡 ErrorBoundary,局部降级到 §6.3 错误态 |

---

## 14. 设计决策记录

- **D1 不用组件目录,用 13 块封闭 DSL** —— 因为可穷举校验;表达力换可靠性。
- **D2 用 `fence` 而不是 `chat.node`** —— 官方扩展点,layer 组合而非节点替换,避免助手节点级互斥。
- **D3 图表手写 SVG,不引图表库** —— 6.8 MB 的教训;卡片图表的复杂度远低于通用图表库。
- **D4 `render_ui` 用 `json` 参数** —— 模型直接给对象,减少一层字符串转义。
- **D5 动作由 fence 直连 `inputActions`** —— 标准 props 已提供当前会话能力;draft 用 `insertText` 保留用户输入,submit 复用官方生命周期。
- **D6 不做文件/网络读取** —— 攻击面换不来必要能力,DSH 已有 `read` 与附件管线。
- **D7 prompt 分四档且默认 `standard`** —— 长会话可降档;字段表是模型唯一可靠锚点。
- **D8 修复回路可关** —— 每次修复是一次额外模型调用,用户应能付/不付这个代价。
- **D9 `dsl.schema.json` 是字段契约唯一真相** —— validator、prompt、spec 投影和 gallery 自检必须保持一致。
- **D10 状态按会话隔离,修复按来源去重** —— 相同卡片不跨会话共享状态;修复失败也不能无限触发新轮次。
- **D11 流式采用最长有效前缀 + `lastGood`** —— 不用完整 JSON 解析模拟流式,也不猜测半个 token;最终仍以完整校验为准。
- **D12 模型内容纯文本渲染 + 每卡故障隔离** —— 不引入 HTML/Markdown 执行面;可访问性和 ErrorBoundary 是 renderer 的验收条件,不是后续装饰。
- **D13 参考实现只借结构,不借运行时** —— 固定上游 commit 与许可证;DSH fence 和 draft 回填是有意偏离,避免把 Paseo 的 timeline/queue 语义误带到宿主。
- **D14 Mermaid 作为 v1 增量块 + 按需懒加载 chunk** —— 仅向 v1 新增向后兼容的 `mermaid` 块(不破坏任何既有 v1 字段),并同步接管独立 ` ```mermaid ` 围栏;运行时拆为 `client.mermaid.js` 避免拖慢主入口,通过锁定 `secure` 指令键、`htmlLabels: false` 与 `DOMParser` 严格净化维持纯文本与无外部请求的安全边界。
