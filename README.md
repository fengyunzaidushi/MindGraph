# MindGraph

> 用节点图代替纯文档，把"项目规划"这件事画清楚。

规划一个项目时，大多数人会写 Markdown、列大纲、画 Excalidraw、记 Notion——但当模块多起来、任务有依赖、有人协作有 AI 介入，**线性文字会迅速失控**：依赖关系藏在段落里、状态散落各处、改一个模块要翻十处文档。

MindGraph 把规划这件事换一种载体——**用一张可编辑的节点图**取代厚厚的文档。模块是节点、依赖是连线、状态是颜色、子模块是子图、文件作用域写在节点里。一眼看完，一处修改。

它是一个纯前端编辑器，不跑节点、不连后端，只做一件事：把你脑子里的项目结构落到画布上。

## 为什么用图来规划，而不是写文档

| 用文档规划 | 用 MindGraph 规划 |
| --- | --- |
| 模块依赖藏在段落和列表里，要靠脑补 | 连线就是依赖，**一眼看到上下游** |
| 任务状态散落在 checklist、看板、聊天记录 | 节点颜色就是状态，**整张图的进度一目了然** |
| 大项目嵌套层级靠标题 `###` 维护，越改越乱 | `subgraph` 节点双击钻入子图，**层级天然分形** |
| 改一个模块名要全文搜索 | 改节点标题，连线自动跟随 |
| 文档和代码各说各话 | 节点带 `fileScope.allow / deny`，**规划直接锚定到代码路径** |
| 给 AI 当上下文要复制粘贴拼凑 | 整张图就是一份 JSON，**喂给 Claude 一次说清** |

## 这个项目的优势

### 1. 为"规划"而生，不为"执行"而生
n8n、Dify、Make 这类工具的核心是**跑节点**，因此必须有后端、账号、运行时。但规划阶段你不需要这些——你需要的是**快速试错地画图**。MindGraph 砍掉所有执行能力，只做编辑器，因此：打开即用、零配置、零账号、不联网、数据全在本地。

### 2. 强类型节点，引导你想清楚
8 种节点类型不是装饰：`module`（要写的模块）/ `data`（数据）/ `interface`（API）/ `external`（外部资源）/ `task`（要做的事）/ `analysis`（分析产物）/ `agent`（AI 角色）/ `subgraph`（嵌套子图）。**选什么类型，就是在回答"这块到底是什么"**——比起在文档里随手写一段，节点类型逼你做出有意义的区分。

端口同样有类型（`request` / `response` / `event` / `state` / `record` / ...），颜色一致才好连，**避免随手乱接产生没意义的连线**。

### 3. 子图：让大项目不再变成一张乱麻
真实项目动辄几十个模块，平铺在一张图里必然成灾。MindGraph 把 `subgraph` 节点做成可双击进入的容器：**外层看架构，内层看实现**。每一层都干净，每一层都能独立喂给 AI 做规划。

### 4. JSON 是一等公民，可 diff、可版本化、可 AI 协作
图的本体就是一份 [0.1.0 schema](src/types.ts) 的 JSON 文件——

- 用 git 跟踪规划演进，`git diff` 直接看出"上周加了哪些模块"。
- 一份 JSON 走天下：扔进 Claude Code、贴进 issue、附在 PR 里都行。
- 内置 [`mindgraph-json` skill](.claude/skills/mindgraph-json/SKILL.md)：直接对 Claude 说"帮我规划 X"，它按 schema 产出 JSON，你 `Import` 进来在画布上修订，再 `Export` 喂回去做下一轮——**人 ↔ 图 ↔ AI 的闭环只用一份文件**。

### 5. 强制从左到右的管线布局
节点图最容易失控的地方是"想往哪连就往哪连"，最后变成蜘蛛网。MindGraph 在文档和 `Layout` 自动排版里都强制一条规则：**所有连线必须 `source.x < target.x`**。从左到右就是从因到果、从上游到下游，**图本身就是阅读顺序**。

### 6. 数据在你自己的机器上
`localStorage` 自动保存 + File System Access API 直接覆盖本地 JSON 文件（Chromium 系浏览器一键 `Save`），不存在"服务下线规划就丢了"的风险。要分享时再决定要不要把 JSON 提交到仓库。

### 7. 极轻量
React + React Flow + Zustand + Vite，没有别的。`npm install` 几秒钟，`npm run dev` 秒开，要部署就是一个静态站，丢到 GitHub Pages 或任意 CDN 都行。

## 适合什么场景

- **架构设计**：把"系统由哪些模块组成、谁依赖谁"画清楚，比写架构文档更直观。
- **任务拆解**：把一个大需求拆成可追踪状态的小节点，每个节点带 `fileScope` 锚定到代码路径。
- **AI agent 工作流设计**：用 `agent` 节点表达 AI 角色、用端口表达数据流，再让 Claude 帮你完善。
- **把脑子里的草图沉淀成可版本化的产物**：不再是"上次会议白板上画过但已经擦了"。

**不适合**：执行节点、调用 API、定时任务、协作多人实时编辑——那些是别的工具的领域。

## 功能一览

- **节点类型**：`subgraph` / `module` / `data` / `interface` / `external` / `task` / `analysis` / `agent`，每种自带默认端口与配色。
- **端口数据类型**：`request` / `response` / `event` / `state` / `record` / `config` / `text` / `stream` / `error` / `graph` / `asset` / `debug` / `unknown`，按颜色区分。
- **节点状态**：`planned` / `in_progress` / `blocked` / `done` / `cancelled`，在 Inspector 切换。
- **Inspector 面板**：编辑标题、类型、目的、状态、备注、端口列表、FileScope（allow / deny）。
- **Project Explorer**：拓扑顺序节点树并标记环引用；FileScope、Agent 节点分页查看。
- **持久化**：编辑动作自动写入 `localStorage`，刷新不丢；可绑定本地文件直接覆盖保存。

## 技术栈

- [React 18](https://react.dev/) + TypeScript
- [@xyflow/react 12](https://reactflow.dev/) — 画布、节点、连线、MiniMap、Controls
- [Zustand 5](https://github.com/pmndrs/zustand) — 图状态管理
- [Vite 5](https://vitejs.dev/) — 开发服务器与构建

## 快速开始

```bash
npm install
npm run dev
```

默认地址：`http://127.0.0.1:1421`

Windows 用户可以直接双击 [start.bat](start.bat)：脚本会自动检测 Node.js、安装依赖、打开浏览器并启动 dev server。

### 可用脚本

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 启动 Vite 开发服务器（端口 1421） |
| `npm run build` | TypeScript 项目检查 + Vite 生产构建 |
| `npm run lint` | 仅运行 `tsc --noEmit` 做类型检查 |
| `npm run preview` | 预览 `dist/` 产物 |

## 使用指南

### 画布操作

- **添加节点**：在画布空白处 **右键** 弹出菜单，选择节点类型。
- **连线**：拖拽端口到目标端口；端口颜色一致时建议连接。
- **移动**：拖拽节点；松开时位置写入图状态。
- **进入子图**：双击 `subgraph` 节点；点击画布顶部 `Back` 返回。
- **选中**：单击节点；在右侧 Inspector 编辑属性。

### 工具栏

| 按钮 | 行为 |
| --- | --- |
| `Layout` | 按从左到右的列布局自动排版当前可见节点 |
| `◧ / ◨` | 显示/隐藏左侧 Sidebar、右侧 Inspector |
| 项目名称输入框 | 修改图名称（会写入导出文件的 `name` 字段） |
| `New` | 清空当前图 |
| `Import` | 选择 JSON 文件导入；支持 File System Access 直接绑定文件句柄 |
| `Re-import` | 重新加载上一次导入的内容（来自 `localStorage`） |
| `Save…` | 直接保存到已绑定的文件，或弹窗选择保存路径（仅 Chromium 系浏览器） |
| `Export` | 触发浏览器下载 `<name>.json` |

### 侧栏

- **节点**：按拓扑顺序列出节点树，环引用会标记 `cycle`。
- **文件**：列出每个节点的 FileScope 摘要（allow / deny）。
- **Agent**：仅展示 `agent` 类型节点。

## 文件格式

完整 schema 见 [src/types.ts](src/types.ts)。最小示例：

```json
{
  "version": "0.1.0",
  "name": "Example Graph",
  "updatedAt": "2026-05-27T00:00:00.000Z",
  "graph": {
    "nodes": [
      {
        "id": "n1",
        "type": "task",
        "title": "Plan",
        "position": { "x": 120, "y": 120 },
        "purpose": "拆解需求",
        "status": "planned",
        "inputs":  [{ "id": "context", "name": "Context", "type": "state" }],
        "outputs": [{ "id": "result",  "name": "Result",  "type": "response" }],
        "fileScope": { "allow": [], "deny": [] },
        "metadata": {}
      }
    ],
    "links": []
  }
}
```

### 字段速查

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `version` | `"0.1.0"` | Schema 版本，必须固定 |
| `name` | `string` | 图名称 |
| `updatedAt` | ISO 时间字符串 | 最后更新时间 |
| `graph.nodes[]` | `MindNode[]` | 节点列表 |
| `graph.links[]` | `MindEdge[]` | 连线列表，包含 `source` / `target` 与可选 `sourceHandle` / `targetHandle` |

历史导入数据中的旧节点类型（`workflow_graph` / `prompt` / `code` / `api` 等）会自动迁移到当前 8 种类型，映射规则见 [src/types.ts:35](src/types.ts#L35)。

历史导入数据中的旧端口类型（`point` / `spline` / `polygon` / `bounds`）也会在导入时迁移到新的软件系统数据流类型。

## 图布局规范

所有 MindGraph 图必须采用**从左到右的横向列布局**：

- 管线阶段从左到右排布，每列一个 x 坐标，列间距约 360px。
- 同一列的节点 x 相同、y 错开，列内最多 3 个节点。
- 共享资源节点放在最左侧列。
- **所有连线方向必须 `source.x < target.x`**，不得回溯。
- 禁止从上到下的纵向排列。

工具栏的 `Layout` 按钮会自动按此规范排版。

## 项目结构

```
src/
├── App.tsx                    # 应用外壳，控制左右栏可见性
├── main.tsx                   # React 入口
├── types.ts                   # 节点/端口/文件格式类型与旧类型迁移表
├── components/
│   ├── Canvas.tsx             # React Flow 画布、节点渲染、右键菜单
│   ├── Toolbar.tsx            # 顶部工具栏：Import/Export/Save/Layout
│   ├── Sidebar.tsx            # 左侧节点树 / FileScope / Agent 列表
│   └── Inspector.tsx          # 右侧属性编辑面板
└── store/
    └── graphStore.ts          # Zustand store：节点、连线、子图、持久化、布局
```

## 与 Claude Code 的协作

仓库内置 [`.claude/skills/mindgraph-json`](.claude/skills/mindgraph-json/SKILL.md) 技能：让 Claude Code 直接产出符合 0.1.0 schema 的 JSON 文件。在 MindGraph 项目中向 Claude Code 提出"规划某个任务图"或"生成 MindGraph JSON"时会自动触发，产出后通过顶部 `Import` 导入即可。

详细的 schema、字段约束和布局约定见 skill 文档与 [CLAUDE.md](CLAUDE.md)。

## 浏览器兼容性

- **Chrome / Edge / Opera**：完整支持，`Save…` 按钮可用 File System Access API 直接覆盖文件。
- **Firefox / Safari**：编辑、Import、Export 正常；`Save…` 按钮被禁用，请改用 `Export` 下载。

## License

未指定。
