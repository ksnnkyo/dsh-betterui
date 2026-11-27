# dsh-genui-gallery

适配 DeepSeek Harness `0.2.2-rc.5` 的生成式 UI 插件。模型输出封闭的 14 块 DSL，宿主在渲染前校验；卡片支持流式更新、统计图表、Mermaid 流程图/架构图、表格排序、表单和按钮回填，并提供 `render_ui` 同轮自修与 turn-end 一次性修复。

## 能力

- 只使用官方 `conversation.chat.markdown.fence` 和 `tool.call.toolview` 扩展点，不替换助手节点。
- `dsl.schema.json` 是字段契约唯一来源，validator、prompt、spec 与 gallery 同源。
- 客户端复用宿主 React；Mermaid 运行时拆分为独立懒加载 chunk（`client.mermaid.js`），仅在首次渲染流程图/架构图时通过宿主 `require.async` 按需加载。
- 支持独立 ` ```mermaid ` 围栏与 `gui` 卡片内的 `mermaid` 块，支持缩放、源码查看/复制、深浅色主题联动，以及严格的 SVG 净化。
- 模型文本始终作为纯文本渲染；每张卡和每张图示均有独立错误边界。
- 草稿动作使用 `captureInsertion()` + `insertText()`；`send` 只在空草稿、空附件且输入框处于 `plain` 时提交。

## 本地安装

需要 Node.js 24 和已安装的 DSH CLI。以下命令会链接当前 checkout 到名为 `genui` 的 profile，不会修改 `/Applications/DeepSeek Harness.app`。

1. 安装依赖并验证构建：

   ```sh
   npm ci
   npm run verify
   ```

2. 把插件安装到 profile：

   ```sh
   dsh plugin --profile genui add "$PWD"
   ```

3. 启动该 profile：

   ```sh
   dsh --profile genui
   ```

启动前可用 `dsh --profile genui --dump-config` 确认存在 `genui-gallery` 配置层。Desktop 使用由该 CLI 创建的 profile。

卸载：

```sh
dsh plugin --profile genui remove @local/dsh-genui-gallery
```

## 配置

默认值：

| 字段 | 默认值 | 说明 |
|---|---|---|
| `sectionOrder` | `82` | 系统提示词 section 顺序 |
| `sectionName` | `genui:gallery` | section 名称 |
| `promptMode` | `standard` | `off` / `mini` / `standard` / `plus` |
| `repair` | `once` | `off` / `once`，控制 turn-end 修复 |
| `galleryRoute` | `true` | 是否注册三个只读 HTTP 路由 |
| `maxBlocks` | `24` | 运行时块数上限，可收紧到 1–24 |
| `maxCardBytes` | `262144` | 规范化卡片 UTF-8 字节上限，范围 1024–1048576 |

在 `<DSH_HOME>/profiles/genui/cordis.patch.yml` 覆盖插件行。Patch 会替换整行配置，未写字段仍由 schema 补默认值：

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

`promptMode: 'off'` 同时关闭系统提示和 `render_ui` 注册，但围栏渲染器仍保留。

## 使用

默认提示模型在适合结构化展示时输出 `gui` 围栏；这也是流式卡片和错误态的首选格式。如果模型误用了 `json` 或无语言代码块，只要内容是完整且合法的 v1 卡片，也会自动渲染；普通 JSON 仍保持代码块：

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

需要确认时，模型也可调用 `render_ui`，参数为 `card` 对象和一句话 `summary`。工具返回 `{ ok, blockCount, errors, warnings }`；非法卡不会渲染，错误会在同一轮返回给模型。

直接输出非法 `gui` 围栏时，默认的 turn-end 修复会追加一个独立后续轮次。原始错误卡保留在对话中，修正卡出现在后续消息；修复不会原地替换原消息。

动作语义：

- `mode: 'draft'`：追加到当前输入框，不覆盖已有草稿。
- `mode: 'send'`：仅在空草稿、空附件、`plain` 阶段立即提交；否则自动降级为草稿并提示。
- 非 `plain` 阶段禁用动作，禁用原因在卡片内可见。

## HTTP 路由

宿主 origin 下提供：

- `GET /dsh-genui-gallery/gallery.json`：7 张 gallery 卡。
- `GET /dsh-genui-gallery/spec.json`：块目录、字段与当前限制。
- `GET /dsh-genui-gallery/health`：版本、prompt 模式、块数、gallery 数和限制。

## 开发

```sh
npm run check   # Node / 宿主契约与全量源文件语法检查
npm run build   # 从 client.source.js 生成 client.js 与懒加载 chunk client.mermaid.js（npm install/ci 通过 prepare 自动执行）
npm run verify  # 测试 + 构建 + 双模块工厂冒烟 + 产物语法检查
```

`client.js` 和 `client.mermaid.js` 是构建产物，不要直接编辑。客户端源是 `client.source.js`，渲染器在 `renderers/`，样式在 `styles.css`，宿主接线在 `lib/index.js`，纯修复策略在 `lib/repair.js`。

本地浏览器验收已覆盖既有 gallery 渲染、深浅色、流式、toolview 三种结果状态、表格排序、表单回填、send 降级、会话隔离和纯文本安全；Mermaid 渲染、安全净化与 `client.mermaid.js` 工厂导出已通过 Node 契约与 `vm` 沙箱测试，真实 DSH profile 桌面端到端渲染验收需在宿主内执行。

## 安全边界

- 禁止模型提供 HTML、脚本、样式或外部 URL 渲染入口；`text`、`callout`、`code` 和标签均为纯文本；Mermaid 使用 `securityLevel: 'strict'`、`htmlLabels: false`、锁定 `secure` 指令键并预先剥离 `%%{...}%%` 指令，挂载前再通过 `DOMParser` 剥离脚本/SMIL/事件属性、外部 `url()`、`@import`、`image-set()` 与非锚点链接。
- 不提供文件读取、网络抓取或图片代理。
- 所有宿主注册与样式注入均通过 `ctx.effect()` 清理；卡片交互状态按会话隔离并受 LRU 上限约束，在宿主浏览器 `connection/reset` 或插件卸载时清理（服务端 `session/disposed` 清理修复账本）。

## 与 dsh-genui 的关系

两者可以使用不同的围栏 key 技术共存，但同时启用会重复注入两套 DSL 提示，容易让模型困惑。建议按用途二选一；本插件强调封闭契约、校验、修复和零额外 UI 运行时。
