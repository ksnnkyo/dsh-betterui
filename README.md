# dsh-betterui (`@local/dsh-genui-gallery`)

适配 **DeepSeek Harness `0.2.2-rc.5`** 的全量生成式 UI、实时交互画廊与图示渲染插件（`v0.2.0`）。

模型通过统一 JSON Schema 校验的 **10 大分组 91 个组件**输出交互卡片，或直接输出标准 ` ```mermaid ` 围栏渲染流程图、架构图、时序图等图示；支持**内置可视化 Gallery + 实时 Playground 调试面板**、**多项收集队列 + 逐条批注 + Other 自由补充**、**滑块与零 `eval` 本地公式实时重算**、**输入框快捷工具栏**、**可视化热更新配置页**以及 `render_ui` 同轮自修与 turn-end 一次性修复。

---

## 效果预览

### 1. 滑块 + 安全本地公式实时重算 + 多项收集队列与输入框工具栏（v0.2.0）

![滑块本地重算与多项批注队列回填效果](./docs/assets/preview-calculator-queue.png)

### 2. 内置可视化 Gallery、91 组件目录与实时 Playground 面板（v0.2.0）

![内置 Gallery 与实时 Playground 面板](./docs/assets/preview-gallery-playground.png)

### 3. 全新 10 大分组组件生态（深色主题：Pipeline / Donut / Radar / Waterfall / Treemap / 离线 Map / Diff）

![v0.2.0 全新组件生态展示](./docs/assets/preview-components-v2.png)

### 4. Mermaid 架构图与内嵌流程图卡片（按需懒加载 + 缩放 + 源码展开）

![Mermaid 架构图与流程图渲染效果](./docs/assets/preview-mermaid.png)

### 5. 数据洞察卡片（KPI 指标 + 折线 / 面积 / 堆叠柱状 / 散点图 + 可排序表格）

![数据洞察与统计图表渲染效果](./docs/assets/preview-dashboard.png)

### 6. 交互决策与受控表单卡片 + 深色主题自适应

![交互决策与表单卡片渲染效果](./docs/assets/preview-interactive.png)

![深色主题自适应效果](./docs/assets/preview-dark.png)

---

## 核心特性

- **10 大分组 · 91 个完整组件**：全量覆盖 Paseo GenUI 的 **88 个组件**（`layout` / `content` / `data` / `media` / `inputs` / `widgets` / `project` / `dev` / `manage` / `evidence`）并向后兼容保留 `stats`、`buttons`、`mermaid`，支持 Paseo PascalCase 别名自动归一化（如 `KeyValue` → `kv`、`OptionCards` → `option_cards`、`StackTrace` → `stack_trace`）与最长 6 层布局嵌套。
- **内置可视化 Gallery + 实时 Playground**：在对话输入框左侧点击 **`GenUI`** 按钮（或下拉菜单）即可打开内置浮层面板，包含 **示例画廊（8 张完整示例卡）**、**91 组件目录（搜索 + 分组筛选 + 实时渲染预览 + 字段契约）** 以及 **实时分屏 Playground（GUI JSON / Mermaid 实时校验、即时预览、一键插入围栏到输入框）**。
- **多项收集队列 + 逐条批注 + Other 补充回路**：
  - 支持 `mode: 'queue'` 与 `commentable: true`（`list` / `table` / `timeline` / `checklist` / `plan` / `steps` / `findings` / `decision` / `option_cards`）及 `allowOther: true`（`buttons` / `choice` / `radio` / `option_cards` / `checklist`）；
  - 用户可在同一张卡片上勾选多项、对特定条目写批注、补充未列出的 Other 选项，收集项实时汇总在输入框上方 `conversation.input.dock` 悬浮条中，支持 **汇总回填 / 立即发送 / 清空 / 单条移除**。
- **滑块 + 安全本地公式重算（零模型调用）**：内置零 `eval` / 零 `Function` 的纯递归下降 AST 公式求值器（[lib/formula.js](./lib/formula.js)），支持卡片级 `state` + `computed`、`slider`/`stepper`/`toggle`/`choice`/`rating`/`form` 双向绑定、`metric`/`stats`/`gauge` 动态表达式、`decision` 加权决策滑块、`estimate` 实时小计以及 `${expr}`/`{{expr}}` 文本与提示词模板插值。
- **原生官方扩展点，零侵入宿主**：仅注册 5 个官方插件槽位（`conversation.chat.markdown.fence`、`tool.call.toolview`、`plugins.row.config`、`conversation.input.dock`、`conversation.input.left`），不劫持 `conversation.chat.node`，完整保留宿主 Markdown、流式与推理视图。
- **Mermaid 按需懒加载 + 严格安全边界**：主包复用宿主 React，Mermaid 运行时拆分为同级懒加载 chunk `client.mermaid.js`；纯文本渲染禁止 `dangerouslySetInnerHTML`，零外部网络/图片代理请求，Mermaid 多层指令与 SVG/CSS/SMIL 净化，所有状态与队列按 `sessionId` 隔离并在 `connection/reset` 或卸载时清理。

---

## 10 大分组 91 组件完整目录

除独立 ` ```mermaid ` 围栏外，` ```gui ` 卡片 DSL 覆盖以下 **10 组 91 个组件**（所有字段契约由 [lib/catalog-spec.js](./lib/catalog-spec.js) 唯一生成并固化在 [dsl.schema.json](./dsl.schema.json)）：

| 分组 | 数量 | 组件列表 |
|---|---:|---|
| **1. Layout（布局）** | 8 | `card`, `row`, `stack`, `grid`, `tabs`, `details`, `divider`, `carousel` |
| **2. Content（内容）** | 13 | `text`, `callout`, `draft`, `metric`, `stats`, `badge`, `icon`, `kv` (`KeyValue`), `image`, `file`, `entity`, `sources`, `list` |
| **3. Data（数据与图示）** | 16 | `table`, `chart`（`line`/`area`/`bar`/`scatter`/`pie`/`donut`/`radar`/`funnel`/`heatmap`）, `sparkline`, `progress`, `gauge`, `segmented_bar`, `steps`, `timeline`, `calendar`, `calendar_heatmap`, `tree`, `code`, `snippet`, `diff`, `diagram`, `mermaid` |
| **4. Media（媒体与离线空间）** | 4 | `image_search`, `gallery`, `map`（离线 SVG 投影）, `hotspots` |
| **5. Inputs（交互输入与队列）** | 20 | `slider`, `stepper`, `toggle`, `choice`, `radio`, `select`, `checklist`, `list_editor`, `input`, `textarea`, `date_input`, `rating`, `option_cards`, `swatches`, `editable_table`, `button`, `buttons`, `form`（7 类字段含 `slider` + `computed[]`）, `follow_ups`, `other` |
| **6. Widgets（学习与小工具）** | 4 | `timer`, `quiz`, `flashcards`, `walkthrough` |
| **7. Project（代码仓与协作）** | 6 | `changes`, `commits`, `pull_request`, `threads`, `tests`, `json` |
| **8. Dev（研发诊断与性能）** | 9 | `logs`, `stack_trace`, `findings`, `coverage`, `dependencies`, `pipeline`, `benchmark`, `waterfall`, `treemap` |
| **9. Manage（项目与决策）** | 7 | `board`, `roadmap`, `status`, `plan`, `decision`（实时权重滑块）, `estimate`（实时估算表）, `environments` |
| **10. Evidence（验收与溯源）** | 4 | `acceptance`, `compare`, `transcript`, `provenance` |

- `tone` 枚举：`neutral | info | success | warn | error`
- `mode` 枚举：`draft`（默认）`| send | queue`
- `form.fields[].kind` 枚举：`text | textarea | number | slider | select | checkbox | date`
- 公式安全函数白名单：`round`, `floor`, `ceil`, `abs`, `min`, `max`, `clamp`, `sum`, `avg`, `fmt`, `pct`, `len`（支持算术、比较、逻辑与三元运算符，拦截 `__proto__` / `constructor` / `prototype` 与任意未授权函数）

---

## 安装指南

环境要求：**Node.js 24+** 与已安装的 **DeepSeek Harness (`0.2.2-rc.5`) CLI**。安装仅作用于指定 profile，不会修改 `/Applications/DeepSeek Harness.app`。

### 方式一：从源码克隆安装（推荐）

```sh
git clone https://github.com/ksnnkyo/dsh-betterui.git
cd dsh-betterui

# 1. 安装依赖（prepare 钩子会自动构建 client.js 与 client.mermaid.js）
npm ci

# 2. 运行完整测试、构建与冒烟校验
npm run verify

# 3. 链接插件到指定 profile（桌面客户端默认使用 desktop）
dsh plugin --profile desktop add "$PWD"
```

### 方式二：从 GitHub Release 安装包安装

从 [Releases](https://github.com/ksnnkyo/dsh-betterui/releases) 下载对应版本的 `.tgz` 安装包（已预构建 `client.js` 与 `client.mermaid.js`），直接添加：

```sh
dsh plugin --profile desktop add ./local-dsh-genui-gallery-0.2.0.tgz
```

### 验证与卸载

```sh
# 命令行 profile 可通过 --dump-config 核对（desktop profile 由桌面端托管）
dsh plugin --profile genui add "$PWD"
dsh --profile genui --dump-config

# 卸载插件
dsh plugin --profile desktop remove @local/dsh-genui-gallery
```

启动后可访问宿主同源的 `GET /dsh-genui-gallery/health`，确认返回 `"blocks": 91, "gallery": 8`。

---

## 使用说明

### 1. 自然语言直接触发（无需背诵组件名）

启用插件后，系统提示词会自动告知模型何时使用图示与交互卡片，**平时提问无需提及 `gui`、`mermaid`、`chart` 等技术词汇**。例如：

- 「帮我做一个带滑块的云服务器成本估算器，能切换套餐和高可用开关，实时算月费和年费」→ 自动生成带 `state`/`computed`/`slider`/`choice`/`metric` 的本地估算卡。
- 「把这 3 个重构方案做成可调权重的决策矩阵，并附带一份可逐条批注的迁移检查清单」→ 自动生成 `decision` + `checklist(commentable: true, allowOther: true)` 卡片。
- 「帮我画一下用户下单到支付回调的业务流程图，包含风控拦截和超时回滚分支」→ 自动输出 ` ```mermaid ` 流程图并渲染为 SVG。
- 「把这次 PR 的变更文件、单测结果和代码审查发现整理成研发面板」→ 自动生成 `pull_request` + `changes` + `tests` + `findings` 卡片。

### 2. 输入框快捷入口与 Gallery / Playground

- 点击对话框输入框左下角的 **`GenUI`** 按钮直接打开内置 **示例画廊**；
- 点击右侧 **`▾`** 快捷菜单可直达 **浏览 88+ 组件目录**、**打开实时 Playground**，或一键插入常用提示模板（架构图 / 交互对比决策卡 / 滑块估算计算器 / 发布检查清单）。

### 3. 反应式本地公式卡片示例

````gui
{
  "version": 1,
  "id": "cost-estimator",
  "title": "资源估算器",
  "state": { "seats": 12, "plan": "Pro", "ha": true },
  "computed": {
    "unitPrice": "plan == 'Enterprise' ? 68 : (plan == 'Pro' ? 29 : 12)",
    "monthlyCost": "round(seats * unitPrice * (ha ? 1.5 : 1), 0)"
  },
  "blocks": [
    { "type": "metric", "label": "预估月成本", "expr": "monthlyCost", "prefix": "$", "tone": "info" },
    { "type": "choice", "label": "套餐", "bind": "plan", "options": ["Basic", "Pro", "Enterprise"], "value": "Pro" },
    { "type": "slider", "label": "团队席位", "bind": "seats", "min": 1, "max": 100, "value": 12, "unit": "人" },
    { "type": "toggle", "label": "启用高可用 (×1.5)", "bind": "ha", "value": true },
    { "type": "button", "label": "加入待发送回复", "mode": "queue", "prompt": "采用 ${plan} 套餐（${seats} 人），预计月费 $${monthlyCost}。" }
  ]
}
````

---

## 配置项（支持桌面端图形界面实时热更新）

所有配置项均已声明为 `.volatile()` 并注册到 DeepSeek Harness 官方配置插槽 `plugins.row.config`（`@local/dsh-genui-gallery#genui-gallery`），修改后通过 `loader/volatile-update` 即时生效：

- **图形界面入口**：在 DeepSeek Harness 左侧边栏打开 **Plugins（插件）** → 点击 `@local/dsh-genui-gallery` → 点击 `genui-gallery` 右侧 **Configure（配置）**。
- **配置文件方式**：也可在 `<DSH_HOME>/profiles/<profile>/cordis.patch.yml` 中手工覆盖。

| 字段 | 默认值 | 说明 |
|---|---|---|
| `sectionOrder` | `82` | 系统提示词 section 排序权重 |
| `sectionName` | `genui:gallery` | 系统提示词 section 名称 |
| `promptMode` | `standard` | 提示词档位：`off` / `mini` / `standard` / `plus` |
| `visualBias` | `balanced` | 可视化主动程度：`conservative`（保守）/ `balanced`（平衡，默认）/ `proactive`（积极） |
| `repair` | `once` | turn-end 自动修复：`off` / `once` |
| `galleryRoute` | `true` | 是否注册三个只读 HTTP 路由 |
| `maxBlocks` | `24` | 单卡块数上限（`1..24`） |
| `maxCardBytes` | `262144` | 规范化卡片 UTF-8 字节上限（`1024..1048576`） |

`promptMode` 档位对比：

| 档位 | 内容 | 适用场景 |
|---|---|---|
| `off` | 不注入提示词、不注册 `render_ui`，保留渲染器与 Gallery/Playground | 只想渲染既有卡片或手动使用 Playground |
| `mini` | 精简说明 + 最小示例 + 6 条规则 | 长上下文 / 小模型 |
| `standard` | `mini` + 14 核心块字段表 + 全量 10 组 91 组件索引 + 反应式/队列说明（**默认**） | 日常主力使用（兼顾发现率与 token 成本） |
| `plus` | 全量 91 组件完整字段表 + 8 张完整 gallery 示例卡 | 需要最高复杂卡片遵循率 |

---

## HTTP 路由

| 路径 | 返回内容 |
|---|---|
| `GET /dsh-genui-gallery/gallery.json` | 8 张内置 gallery 示例卡（含估算器、决策、图表、表单、项目、参考与 Mermaid） |
| `GET /dsh-genui-gallery/spec.json` | 10 组 91 组件机器可读目录、字段类型与运行时限制 |
| `GET /dsh-genui-gallery/health` | 版本、提示词档位、块数（`91`）、gallery 数（`8`）与限制 |

---

## 安全边界

- **纯文本渲染**：所有文本均走 React 文本节点，禁止 `dangerouslySetInnerHTML`。
- **零 `eval` 公式引擎**：[lib/formula.js](./lib/formula.js) 采用有界递归下降词法/语法求值器（上限 160 token、嵌套深度 20），变量查找严格使用 `Object.hasOwn` 且显式拦截 `__proto__` / `constructor` / `prototype`。
- **离线安全媒体与地图**：`image` 仅允许 `data:image/*` 内联图片（否则渲染安全离线占位）；`image_search` 与 `map` 均纯本地离线渲染，零外部图片代理或地图瓦片请求。
- **Mermaid 多层防注入**：剥离 `%%{...}%%` 指令、锁定 `securityLevel: 'strict'` / `htmlLabels: false` / `secure` 键表；渲染后经 `DOMParser` 剥离 `<script>` / `<iframe>` / SMIL / `on*` / `@import` / `image-set()` / CSS 转义 / 外部 `url()`。
- **隔离与清理**：全部 5 个宿主槽位、事件监听与 `<style>` 注入均纳入 `ctx.effect()` 清理；卡片状态与待发送回复队列按 `sessionId` 隔离，在 `connection/reset` 或卸载时彻底清空。

---

## 项目结构与开发

```text
dsh-betterui/
├── dsl.schema.json           # JSON Schema 2020-12 唯一字段契约（10 组 91 块）
├── cordis.patch.yml          # DSH bundle 插件补丁
├── lib/
│   ├── catalog-spec.js       # 10 组 91 组件规范、别名映射与示例真相源
│   ├── formula.js            # 零 eval 安全递归下降公式求值与模板插值引擎
│   ├── dsl.js                # Schema 校验、递归嵌套深度检查、流式解析与分层提示词
│   ├── repair.js             # 闭合围栏扫描、修复计划与一次性 ledger
│   └── index.js              # 宿主接线：prompt / render_ui / 路由 / volatile Config / repair
├── client.source.js          # 客户端源：5 槽位注册、反应式状态上下文、错误边界与主题联动
├── client.js                 # 构建产物：__ModuleLoader__ 主入口（~440 KB）
├── client.mermaid.js         # 构建产物：按需懒加载 Mermaid chunk（gitignored，npm build 生成）
├── styles.css                # 宿主主题令牌（--dsw-alias-*）与全量响应式样式
├── renderers/
│   ├── collector.js          # ReplyQueueDock / CommentInlineTrigger / OtherInlineBox / ComposerGenuiControls
│   ├── gallery-panel.js      # 内置 Gallery / 91 组件目录 / 实时分屏 Playground 浮层
│   ├── layout.js             # Group 1: card/row/stack/grid/tabs/details/carousel
│   ├── content.js            # Group 2: draft/metric/badge/icon/image/file/entity/sources
│   ├── data.js               # Group 3: sparkline/gauge/segmented_bar/steps/calendar/heatmap/tree/snippet/diff/diagram
│   ├── media.js              # Group 4: image_search/gallery/map/hotspots
│   ├── inputs.js             # Group 5: slider/stepper/toggle/choice/radio/select/checklist/list_editor/input/textarea/date_input/rating/option_cards/swatches/editable_table/button/follow_ups/other
│   ├── widgets.js            # Group 6: timer/quiz/flashcards/walkthrough
│   ├── project.js            # Group 7: changes/commits/pull_request/threads/tests/json
│   ├── dev.js                # Group 8: logs/stack_trace/findings/coverage/dependencies/pipeline/benchmark/waterfall/treemap
│   ├── manage.js             # Group 9: board/roadmap/status/plan/decision/estimate/environments
│   ├── evidence.js           # Group 10: acceptance/compare/transcript/provenance
│   ├── primitives.js         # text/callout/stats/kv/list/progress/timeline/divider/code
│   ├── chart.js              # 9 类内联 SVG 图表（line/area/bar/scatter/pie/donut/radar/funnel/heatmap）
│   ├── table.js              # 本地排序与行级批注数据表
│   ├── form.js               # 7 类字段受控表单（含 slider 与 computed[] 本地公式）与按钮组
│   ├── mermaid.js            # 懒加载 Mermaid 渲染、严格净化与缩放
│   ├── settings.js           # Plugins 页面 plugins.row.config 可视化配置表单
│   └── index.js              # 91 块静态映射
├── gallery/*.json            # 8 张内置示例卡（含交互式估算器 calculator.json）
├── docs/assets/              # README 真实渲染效果截图
└── scripts/
    ├── gen-schema.mjs        # 从 lib/catalog-spec.js 生成 dsl.schema.json
    ├── build.mjs             # 零打包器构建脚本 + 双工厂 vm 冒烟验证
    ├── check.mjs             # 91 块正反例、别名、嵌套深度、公式引擎与流式单测
    └── check-host.mjs        # 宿主契约、5 槽位、队列回填、热更新与 Mermaid 净化单测
```

开发命令：

```sh
npm run check   # 运行 32 项 Node / 宿主契约测试与全量源文件语法检查
npm run build   # 构建 client.js 与懒加载 chunk client.mermaid.js（npm install/ci 自动执行）
npm run verify  # 完整测试 + 构建 + 双模块工厂 vm 冒烟 + 产物语法检查
```
