# dsh-betterui (`@local/dsh-genui-gallery`)

适配 **DeepSeek Harness `0.2.2-rc.5`** 的生成式 UI 与图示渲染插件。

模型通过封闭的 **14 块 DSL** 输出交互卡片，或直接输出标准 ` ```mermaid ` 围栏渲染流程图、架构图、时序图等图示；服务端与客户端共用同一份 JSON Schema 校验契约，支持流式渐进渲染、本地表格排序、表单参数回填、`render_ui` 同轮自修与 turn-end 一次性修复。

---

## 效果预览

### 1. Mermaid 架构图与内嵌流程图卡片（按需懒加载 + 缩放 + 源码展开）

![Mermaid 架构图与流程图渲染效果](./docs/assets/preview-mermaid.png)

### 2. 数据洞察卡片（KPI 指标 + 折线 / 面积 / 堆叠柱状 / 散点图 + 可排序表格）

![数据洞察与统计图表渲染效果](./docs/assets/preview-dashboard.png)

### 3. 交互闭环卡片（决策按钮 + 6 类受控表单 + 进度条与里程碑时间线）

![交互决策与表单卡片渲染效果](./docs/assets/preview-interactive.png)

### 4. 深色主题自适应（Mermaid 图示与设计令牌同步切换）

![深色主题自适应效果](./docs/assets/preview-dark.png)

---

## 核心特性

- **原生官方扩展点，不劫持助手节点**：仅注册 `conversation.chat.markdown.fence`（无 `key` HOC 层）和 `tool.call.toolview`（`key: 'render_ui'`），不替换 `conversation.chat.node`，完整保留宿主 Markdown、工具卡、流式与推理视图。
- **主包轻量 + Mermaid 按需懒加载**：客户端复用宿主 React，不引入外部 UI 组件库；主入口 `client.js` 仅约 125 KB，Mermaid 运行时拆分为同级 chunk `client.mermaid.js`，仅在首次遇到流程图/架构图时通过宿主 `require.async("./client.mermaid.js")` 按需离线加载（兼容 Web 与 Electron Desktop）。
- **全量 Mermaid 图示渲染**：同时支持独立 ` ```mermaid ` 围栏与 `gui` 卡片内嵌 `mermaid` 块，覆盖 `flowchart`、`architecture-beta`、`sequenceDiagram`、`stateDiagram-v2`、`erDiagram`、`classDiagram` 等；提供缩放（50%–250%）、源码查看/复制、语法错误兜底与深浅色主题自动联动。
- **单一契约真相**：[dsl.schema.json](./dsl.schema.json) 是唯一字段契约来源，校验器、系统提示词字段表、`spec.json` 与 7 张 gallery 示例卡完全同源。
- **可控交互闭环**：表格排序与表单编辑纯本地执行不消耗模型调用；草稿回填使用 `captureInsertion()` + `insertText()` 追加而不覆盖已有输入；`send` 模式仅在空草稿、空附件且处于 `plain` 阶段才直接提交，否则自动降级为草稿。
- **严格安全边界**：模型文本一律纯文本渲染，禁止 `dangerouslySetInnerHTML`；Mermaid 渲染前后多层净化，无外部网络请求、无文件读取或图片代理；每张卡片和每张图示均有独立错误边界。

---

## 支持的能力与块目录

除独立 ` ```mermaid ` 围栏外，` ```gui ` 卡片 DSL 支持以下 **14 种封闭块**：

| 类型 | 用途 | 关键字段 |
|---|---|---|
| `text` | 正文段落，支持语义色调与加粗 | `text` / `tone?` / `strong?` |
| `callout` | 结论、提示、警告或错误框 | `title?` / `text` / `tone?` |
| `stats` | 2–4 个核心指标卡片 + 变化量 | `items[{label, value, delta?, hint?}]` |
| `kv` | 1–4 列紧凑键值定义列表 | `items[{k, v}]` / `columns?` |
| `list` | 有序/无序列表，支持副文本提示 | `items[string \| {text, hint?}]` / `ordered?` |
| `chart` | 折线 / 面积 / 柱状（支持堆叠）/ 散点内联 SVG 图表 | `variant` / `series[{name, points:[{x,y}]}]` / `stacked?` / `smooth?` / `yMin?` / `yMax?` / `legend?` |
| `mermaid` | 卡片内嵌 Mermaid 流程图 / 架构图 / 时序图等 | `code` / `caption?` |
| `table` | 本地排序数据表，数字列自动右对齐 + 等宽数字 | `columns[{key, title, align?, format?}]` / `rows[]` / `sortable?` / `caption?` / `maxRows?` |
| `form` | 6 种受控字段表单，提交拼装为结构化消息 | `fields[{key, label, kind, options?, value?}]` / `submitLabel?` / `submitPrompt` / `mode?` |
| `buttons` | 单行 / 自动换行 / 纵排决策按钮组 | `items[{label, prompt, tone?, hint?}]` / `mode?` / `layout?` |
| `progress` | 完成度 / 配额进度条 | `items[{label, value, max?, tone?}]` / `showValue?` |
| `timeline` | 竖向里程碑 / 事件时间线 | `items[{label, at?, text?, tone?}]` |
| `divider` | 带可选标题的分隔线 | `label?` |
| `code` | 等宽纯文本代码 / 配置展示 | `language?` / `text` / `caption?` |

- `tone` 枚举：`neutral | info | success | warn | error`
- `form.fields[].kind` 枚举：`text | textarea | number | select | checkbox | date`
- `mode` 枚举：`draft`（默认）`| send`；`buttons.layout` 枚举：`row`（默认）`| wrap | stack`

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

# 3. 链接插件到指定 profile（例如 genui）
dsh plugin --profile genui add "$PWD"

# 4. 启动该 profile
dsh --profile genui
```

### 方式二：从 GitHub Release 安装包安装

从 [Releases](https://github.com/ksnnkyo/dsh-betterui/releases) 下载对应版本的 `.tgz` 安装包（已预构建 `client.js` 与 `client.mermaid.js`），直接添加：

```sh
dsh plugin --profile genui add ./local-dsh-genui-gallery-0.1.1.tgz
dsh --profile genui
```

### 验证与卸载

```sh
# 确认配置层已挂载 genui-gallery
dsh --profile genui --dump-config

# 卸载插件
dsh plugin --profile genui remove @local/dsh-genui-gallery
```

启动后可访问宿主同源的 `GET /dsh-genui-gallery/health`，确认返回 `"blocks": 14, "gallery": 7`。

---

## 使用说明

### 自然语言直接触发

启用插件后，系统提示词会自动告知模型何时使用图示与交互卡片，**平时提问无需提及 `gui`、`mermaid`、`chart` 等技术词汇**。例如：

- 「帮我画一下用户下单到支付回调的业务流程图，包含风控拦截和超时回滚分支」→ 自动输出 ` ```mermaid ` 流程图并渲染为 SVG。
- 「画一张微服务网关、鉴权、缓存和主从数据库的系统架构图」→ 自动渲染架构图。
- 「把这 5 天的 QPS 和 P99 延迟画成趋势图，并做一张可按延迟排序的对比表」→ 自动渲染带 `chart` + `table` 的 ` ```gui ` 卡片。
- 「给我做一份上线参数单，填完灰度比例和回滚开关后生成发布脚本」→ 自动渲染带 `form` 的交互卡片。
- 普通问答（如概念解释）默认保持纯文本散文，不会被强行套卡片。

### 独立 Mermaid 围栏

模型可直接输出标准 ` ```mermaid ` 代码块。流式输出期间保持源码显示不闪烁，结束后自动渲染为可缩放 SVG；语法出错时局部降级为错误卡片并展开原始源码：

````markdown
```mermaid
flowchart LR
  Client[客户端] --> Gateway[API 网关]
  Gateway --> Auth{鉴权}
  Auth -- 失败 --> Reject[401 拒绝]
  Auth -- 通过 --> Service[业务服务]
```
````

### `gui` 交互卡片与双通道校验

默认引导模型输出 ` ```gui ` 围栏（支持流式渐进更新）；如果模型误用 `json` 或无语言代码块且内容为完整合法的 v1 卡片，也会自动渲染，普通 JSON 及 `text`/`markdown`/`javascript` 等其他语言代码块原样保留：

````gui
{
  "version": 1,
  "id": "release-check",
  "title": "发布检查",
  "blocks": [
    {
      "type": "table",
      "sortable": true,
      "columns": [
        { "key": "name", "title": "服务" },
        { "key": "errors", "title": "错误数", "format": "integer" }
      ],
      "rows": [
        { "name": "gateway", "errors": 12 },
        { "name": "storage", "errors": 3 }
      ]
    },
    {
      "type": "buttons",
      "items": [
        { "label": "检查失败项", "prompt": "请展开错误数最高的服务，给出排查步骤。" }
      ]
    }
  ]
}
````

- **`render_ui` 工具（同轮自修）**：模型需要确保卡片无误时可调用 `render_ui({ card, summary })`，服务端先校验并返回 `{ ok, blockCount, errors, warnings }`；非法卡不渲染，模型可在同一轮定向修复。
- **turn-end 修复（兜底）**：当 `repair: 'once'` 且模型直接输出非法 ` ```gui ` 围栏时，回合结束自动追加一次带精确路径报错的修复追问（每个原始用户消息最多一次，不原地替换原消息）。
- **动作语义**：
  - `mode: 'draft'`（默认）：通过 `captureInsertion()` + `insertText()` 追加到输入框，不覆盖已有草稿。
  - `mode: 'send'`：仅在空草稿、空附件、`plain` 阶段立即提交，否则自动降级为草稿并给出卡片内提示。
  - 非 `plain` 阶段自动禁用动作，并在卡片内明示原因。

---

## 配置项

所有配置项均已声明为 `.volatile()` 并注册到 DeepSeek Harness 官方插件配置插槽 `plugins.row.config`（`@local/dsh-genui-gallery#genui-gallery`），支持**在图形界面直接修改并即时热生效（无需重启插件）**：

- **图形界面入口**：在 DeepSeek Harness 左侧边栏打开 **Plugins（插件）** → 点击 `@local/dsh-genui-gallery` → 在组件列表点击 `genui-gallery` 右侧的 **Configure（配置）**，即可修改下列全部 7 项配置或点击「恢复默认」。
- **配置文件方式**：也可在 `<DSH_HOME>/profiles/genui/cordis.patch.yml` 中手工覆盖。

| 字段 | 默认值 | 说明 |
|---|---|---|
| `sectionOrder` | `82` | 系统提示词 section 排序权重 |
| `sectionName` | `genui:gallery` | 系统提示词 section 名称 |
| `promptMode` | `standard` | 提示词档位：`off` / `mini` / `standard` / `plus` |
| `repair` | `once` | turn-end 自动修复：`off` / `once` |
| `galleryRoute` | `true` | 是否注册三个只读 HTTP 路由 |
| `maxBlocks` | `24` | 单卡块数上限（可收紧至 `1..24`） |
| `maxCardBytes` | `262144` | 规范化卡片 UTF-8 字节上限（`1024..1048576`） |

`promptMode` 档位对比：

| 档位 | 内容 | 适用场景 |
|---|---|---|
| `off` | 不注入提示词、不注册 `render_ui`，保留围栏渲染器 | 只想渲染既有 `gui` / `mermaid` 围栏 |
| `mini` | 精简说明 + 最小示例 + 6 条规则 | 长上下文 / 小模型 |
| `standard` | `mini` + 14 块字段表 + 交互说明（**默认**） | 日常主力使用 |
| `plus` | `standard` + 7 张完整 gallery 示例卡 | 需要最高格式遵循率 |

在 `<DSH_HOME>/profiles/genui/cordis.patch.yml` 中覆盖配置（未写字段由 Schema 自动补默认值）：

```yaml
- id: genui-gallery
  name: '@local/dsh-genui-gallery'
  config:
    promptMode: standard
    repair: once
    galleryRoute: true
    maxBlocks: 24
    maxCardBytes: 262144
```

---

## HTTP 路由

在宿主 origin 下提供三个只读端点：

| 路径 | 返回内容 |
|---|---|
| `GET /dsh-genui-gallery/gallery.json` | 7 张内置 gallery 示例卡（含统计图、决策、进度、表单、参考配置与架构/流程图） |
| `GET /dsh-genui-gallery/spec.json` | 14 块机器可读目录、字段类型与当前运行时限制 |
| `GET /dsh-genui-gallery/health` | 版本、提示词档位、块数（14）、gallery 数（7）与限制 |

---

## 安全边界

- **纯文本渲染**：`text`、`callout`、`code` 和所有标签均走 React 文本节点，禁止 `dangerouslySetInnerHTML`。
- **Mermaid 多层防注入**：
  1. 渲染前剥离 `%%{...}%%` 指令，初始化锁定 `securityLevel: 'strict'`、`htmlLabels: false`、`maxTextSize: 20000` 及 `secure` 指令键列表（阻止 `themeCSS` 等注入）；
  2. 渲染后经 `DOMParser` 递归剥离 `<script>`/`<iframe>`/SMIL（`<set>`/`<animate>` 等）标签、`on*` 事件属性、`@import`、`image-set()`、CSS 转义绕过、外部 `url()` 与非 `#` 锚点链接，再通过 `replaceChildren(importNode(...))` 安全挂载；
  3. 独立 ` ```mermaid ` 围栏同样受 20,000 字符上限保护。
- **零外部 IO 入口**：不提供文件读取、网络抓取或图片代理。
- **隔离与清理**：所有宿主槽位、事件监听与 `<style>` 注入均纳入 `ctx.effect()` 清理；卡片交互状态按 `sessionId` 隔离并受 LRU 上限保护，在浏览器 `connection/reset` 或插件卸载时清理（服务端 `session/disposed` 清理修复账本）。

---

## 项目结构与开发

```text
dsh-betterui/
├── dsl.schema.json         # JSON Schema 2020-12 唯一字段契约（14 块）
├── cordis.patch.yml        # DSH bundle 插件补丁
├── lib/
│   ├── index.js            # 宿主接线：prompt / render_ui / 路由 / Config / repair
│   ├── dsl.js              # Schema 消费、语义校验、流式解析、gallery 与 prompt 生成
│   └── repair.js           # 闭合围栏扫描、修复计划与一次性 ledger
├── client.source.js        # 客户端源：双插槽注册、错误边界、交互动作与主题联动
├── client.js               # 构建产物：__ModuleLoader__ 主入口（~125 KB）
├── client.mermaid.js       # 构建产物：按需懒加载 Mermaid chunk（gitignored，npm prepare/build 生成）
├── docs/assets/            # README 真实渲染效果截图（浅色 / 深色 / 图表 / 交互 / Mermaid）
├── styles.css              # 设计令牌与响应式样式
├── renderers/
│   ├── index.js            # 14 块静态映射
│   ├── primitives.js       # text/callout/stats/kv/list/progress/timeline/divider/code
│   ├── chart.js            # 内联 SVG 统计图（line/area/bar/scatter）
│   ├── mermaid.js          # 懒加载 Mermaid 渲染、严格净化与缩放
│   ├── settings.js         # Plugins 页面 plugins.row.config 可视化配置表单
│   ├── table.js            # 本地排序数据表
│   └── form.js             # 受控表单与按钮交互
├── gallery/*.json          # 7 张内置示例卡
├── scripts/
│   ├── build.mjs           # 零打包器构建脚本 + 双工厂 vm 冒烟验证
│   ├── check.mjs           # DSL / gallery / 流式 / 修复单测
│   └── check-host.mjs      # 宿主契约、围栏隔离与 Mermaid 安全净化单测
└── DESIGN.md               # 完整架构设计与决策记录
```

开发命令：

```sh
npm run check   # 运行 28 项 Node / 宿主契约测试与全量源文件语法检查
npm run build   # 构建 client.js 与懒加载 chunk client.mermaid.js（npm install/ci 自动执行）
npm run verify  # 完整测试 + 构建 + 双模块工厂 vm 冒烟 + 产物语法检查
```

> `client.js` 与 `client.mermaid.js` 均为构建产物，请勿直接手工编辑。更详尽的架构动机、平台契约核实记录与决策日志请参阅 [DESIGN.md](./DESIGN.md)。

---

## 与 `dsh-genui` 的关系

两者在围栏层可以技术共存，但同时启用会向系统提示词注入两套 DSL 说明，容易造成模型混淆，建议按需二选一。本插件强调封闭可校验契约、同轮/回合末自修、原生插槽无侵入接入以及主包轻量 + Mermaid 懒加载架构。
