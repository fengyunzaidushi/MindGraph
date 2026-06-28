---
name: mindgraph-json
description: 生成 MindGraph 可导入的任务图/架构图 JSON（version 0.1.0 schema）。当用户在 MindGraph 项目中要求"生成 MindGraph JSON"、规划任务图、设计节点流程图、产出可导入的图文件，或描述需要把任务/模块/API/数据流转成节点连线结构时触发。使用当前软件系统端口类型 request/response/event/state/record/config/text/stream/error/graph/asset/debug/unknown，不要再生成旧的 point/spline/polygon/bounds 端口类型。MindGraph 是纯前端节点图编辑器，不需要后端调用，产出 JSON 后用户通过顶部 Import 按钮导入。
---

# MindGraph JSON 生成指南

本 skill 指导如何直接生成 MindGraph 可导入的 JSON 文件。

MindGraph 是纯前端节点图编辑器。你不需要调用后端，也不需要运行节点。你的任务是根据用户需求生成一个结构清晰的任务图 JSON，然后用户通过 MindGraph 顶部 `Import` 导入。

## 1. 输出格式

必须输出一个完整 JSON 对象，结构如下：

```json
{
  "version": "0.1.0",
  "name": "项目或图名称",
  "updatedAt": "2026-05-27T00:00:00.000Z",
  "graph": {
    "nodes": [],
    "links": []
  }
}
```

字段说明：

- `version`：固定为 `"0.1.0"`。
- `name`：图名称，简短描述这个规划。
- `updatedAt`：ISO 时间字符串。
- `graph.nodes`：节点数组。
- `graph.links`：连线数组。

## 2. 节点格式

每个节点必须符合：

```json
{
  "id": "unique_node_id",
  "type": "task",
  "title": "节点标题",
  "position": { "x": 120, "y": 120 },
  "purpose": "这个节点要解决什么问题",
  "status": "planned",
  "notes": "可选备注",
  "parentId": "optional_parent_subgraph_id",
  "inputs": [
    { "id": "context", "name": "Context", "type": "state" }
  ],
  "outputs": [
    { "id": "result", "name": "Result", "type": "response" }
  ],
  "fileScope": {
    "allow": [],
    "deny": []
  },
  "metadata": {}
}
```

### 2.1 必填字段

必须提供：

- `id`
- `type`
- `title`
- `position`
- `inputs`
- `outputs`
- `fileScope`
- `metadata`

建议提供：

- `purpose`
- `status`
- `notes`

### 2.2 节点 ID 规则

使用稳定、可读、唯一的 snake_case ID。

推荐：

```text
scan_project
design_mcp_tools
implement_graph_store
verify_import_flow
```

避免：

```text
node1
abc
随机长 UUID
```

## 3. 节点类型

`type` 只能使用以下 8 个值：

```text
subgraph
module
data
interface
external
task
analysis
agent
```

按视角分组的推荐用法：

**容器**

- `subgraph`：可进入的子图容器（双击节点进入）。架构视角下展开内部协作；任务视角下打包子流程。

**架构视角（默认）**

- `module`：类、组件、模块、领域概念。架构图里"它是什么"的核心节点。
- `data`：数据载体、结构体、中间数据流。区别于 `external`：在系统内部流动。
- `interface`：接口、契约、Pin 定义、协议、数据交换点。
- `external`：外部输入/输出端、第三方资源、上游素材、下游消费方。系统边界以外。

**任务视角（仅在用户明确要任务计划时使用）**

- `task`：普通任务、TODO、验证步骤。
- `analysis`：分析/扫描类任务（项目扫描、代码阅读、影响面分析、架构调研）。

**Agent / LLM**

- `agent`：角色、职责边界、Prompt + Memory 持有者。承载提示词与长期记忆作为属性，不再单列 `prompt`/`memory` 节点类型。

> 旧类型（`workflow_graph`、`structure_graph`、`prompt`、`memory`、`filescope`、`project_scan`、`code_analysis`、`code`、`api`、`asset`、`semantic`）在导入时会自动迁移到新类型，**不要在新生成的 JSON 里使用它们**。迁移映射：`workflow_graph`/`structure_graph` → `subgraph`，`code`/`semantic` → `module`，`api` → `interface`，`asset` → `external`，`project_scan`/`code_analysis` → `analysis`，`prompt`/`memory` → `agent`，`filescope` → `task`。

## 4. 节点状态

`status` 可选值：

```text
planned
in_progress
blocked
done
cancelled
```

新生成的规划通常使用 `planned`。

如果你在更新已有图，可以把已完成项标为 `done`，阻塞项标为 `blocked`。

## 5. 端口格式

MindGraph 支持多输入、多输出端口。

端口格式：

```json
{
  "id": "context",
  "name": "Context",
  "type": "state"
}
```

### 5.1 端口类型

`type` 只能使用：

```text
request
response
event
state
record
config
text
stream
error
graph
asset
debug
unknown
```

推荐用法：

- `request`：主动调用输入、HTTP body、命令参数、函数调用参数。
- `response`：接口或模块返回值、查询结果、DTO。
- `event`：浏览器事件、领域事件、pub/sub 通知。
- `state`：React state、任务状态、状态机快照、缓存状态。
- `record`：数据库行、ORM entity、持久化领域记录集合。
- `config`：模型配置、prompt 配置、feature flags、运行参数。
- `text`：正文、摘要、prompt text、AI 输出等自然语言内容。
- `stream`：SSE、token stream、chunked response 等增量输出。
- `error`：异常、issues、skipped、failed reason。
- `graph`：MindGraph 文件、子图结构、流程结构。
- `asset`：资源、文件、图片、静态素材、上传物。
- `debug`：日志、诊断信息。
- `unknown`：暂时无法判断的草稿端口。新图里尽量少用。

> 旧端口类型（`point`、`spline`、`polygon`、`bounds`）在当前 MindGraph 导入时会做兼容迁移，但**不要在新生成的 JSON 里使用它们**。

### 5.2 默认端口建议

普通任务：

```json
"inputs": [{ "id": "context", "name": "Context", "type": "state" }],
"outputs": [{ "id": "result", "name": "Result", "type": "response" }]
```

结构图：

```json
"inputs": [{ "id": "context", "name": "Context", "type": "state" }],
"outputs": [{ "id": "structure", "name": "Structure", "type": "graph" }]
```

数据节点：

```json
"inputs": [{ "id": "source", "name": "Source", "type": "record" }],
"outputs": [{ "id": "data", "name": "Data", "type": "record" }]
```

接口节点：

```json
"inputs": [{ "id": "request", "name": "Request", "type": "request" }],
"outputs": [{ "id": "response", "name": "Response", "type": "response" }]
```

## 6. 连线格式

每条连线必须符合：

```json
{
  "id": "edge_scan_to_design",
  "source": "scan_project",
  "sourceHandle": "result",
  "target": "design_solution",
  "targetHandle": "context",
  "label": "Result"
}
```

字段说明：

- `id`：唯一边 ID。
- `source`：起点节点 ID。
- `sourceHandle`：起点输出端口 ID。
- `target`：终点节点 ID。
- `targetHandle`：终点输入端口 ID。
- `label`：可选，通常使用起点端口名称。

所有连线必须满足：

```text
source 节点存在
target 节点存在
sourceHandle 是 source.outputs 中的端口 id
targetHandle 是 target.inputs 中的端口 id
```

## 7. 布局规范

MindGraph 采用从左到右的 DAG 布局。

### 7.1 坐标规则

推荐：

```text
第一列 x = 120
第二列 x = 460
第三列 x = 800
第四列 x = 1140
```

同一列的 y 坐标间隔：

```text
y = 120, 290, 460, 630
```

所有主要依赖连线必须从左到右：

```text
source.position.x < target.position.x
```

不要生成从右到左的回边。

### 7.2 AI 是否必须输出坐标

如果用户要求"直接生成可导入 JSON"，你应该输出合理坐标。

如果坐标不完美，MindGraph 顶部有 `Layout` 按钮，用户可以重新自动布局。

## 8. Subgraph / 子图

`subgraph` 节点可以作为子图容器。

要把节点放进某个 subgraph 内部，给子节点设置：

```json
"parentId": "subgraph_node_id"
```

规则：

- 顶层节点不写 `parentId`。
- 子图内部节点必须写 `parentId`。
- 子图内部连线只能连接同一个 `parentId` 下的节点。
- 不要创建跨越父图和子图内部的连线。

### 8.1 子图必须包含显式 Input / Output Pin 节点

参照 UE5 PCG 的 subgraph 编辑体验：双击进入子图后，第一眼应该看到与外层端口一一对应的 **Input 节点列**和 **Output 节点列**，所有内部模块通过连线显式从 Input 节点取数据、把结果送到 Output 节点。

**禁止**让内部模块"悬空"——即内部节点的 input 端口没有上游连入、或最终输出没有汇入对应输出 Pin 节点。

每个 subgraph 必须满足：

- 对外层 subgraph 的**每一个** input 端口，在子图内部创建一个对应的"输入 Pin 节点"。
- 对外层 subgraph 的**每一个** output 端口，在子图内部创建一个对应的"输出 Pin 节点"。
- 内部模块原本要使用某个外部输入时，从对应的输入 Pin 节点连线过来，而不是悬空。
- 内部最终结果模块的输出必须连到对应的输出 Pin 节点。

Pin 节点规范：

| 字段 | 输入 Pin | 输出 Pin |
| --- | --- | --- |
| `type` | `interface` | `interface` |
| `id` 前缀 | `sg_in_xxx` | `sg_out_xxx` |
| `title` | `Input · <PortName>` | `Output · <PortName>` |
| `parentId` | 必须指向所属 subgraph | 必须指向所属 subgraph |
| `inputs` | `[]` | 单一端口，与外层 output 端口完全一致 |
| `outputs` | 单一端口，与外层 input 端口完全一致 | `[]` |
| 布局 | 子图最左列（x 最小） | 子图最右列（x 最大） |

示例（外层 subgraph 有 `context` 输入和 `result` 输出）：

```json
{
  "id": "data_pipeline",
  "type": "subgraph",
  "title": "数据管线结构",
  "position": { "x": 460, "y": 120 },
  "inputs": [{ "id": "context", "name": "Context", "type": "state" }],
  "outputs": [{ "id": "result", "name": "Result", "type": "graph" }],
  "fileScope": { "allow": [], "deny": [] },
  "metadata": {}
}
```

子图内部对应的 Pin 节点：

```json
{
  "id": "sg_in_context",
  "type": "interface",
  "title": "Input · Context",
  "parentId": "data_pipeline",
  "position": { "x": 120, "y": 120 },
  "inputs": [],
  "outputs": [{ "id": "context", "name": "Context", "type": "state" }],
  "fileScope": { "allow": [], "deny": [] },
  "metadata": {}
}
```

```json
{
  "id": "sg_out_result",
  "type": "interface",
  "title": "Output · Result",
  "parentId": "data_pipeline",
  "position": { "x": 1140, "y": 120 },
  "inputs": [{ "id": "result", "name": "Result", "type": "graph" }],
  "outputs": [],
  "fileScope": { "allow": [], "deny": [] },
  "metadata": {}
}
```

中间模块（普通 module/task）的 input 应该通过 link 从 `sg_in_context` 接过来，最终输出 link 到 `sg_out_result`。

## 9. FileScope

如果节点涉及代码或文件范围，请填写：

```json
"fileScope": {
  "allow": ["src/**", "docs/**"],
  "deny": ["node_modules/**", ".env", "dist/**"]
}
```

如果没有明确范围，使用：

```json
"fileScope": {
  "allow": [],
  "deny": []
}
```

## 10. 生成图的建议流程

当用户要求你生成 MindGraph JSON 时：

1. 明确目标。
2. 拆成 4-10 个主要节点。
3. 选择合适节点类型。
4. 为每个节点写清晰 `purpose`。
5. 为所有节点补齐 `inputs`、`outputs`、`fileScope`、`metadata`。
6. 建立从左到右的依赖连线。
7. 如果某个节点内部复杂，使用 `subgraph` 并创建带 `parentId` 的内部子节点。
8. 输出完整 JSON，不要输出注释。

## 11. 完整示例

```json
{
  "version": "0.1.0",
  "name": "Project-level MCP Planning",
  "updatedAt": "2026-05-27T00:00:00.000Z",
  "graph": {
    "nodes": [
      {
        "id": "scan_existing_project",
        "type": "analysis",
        "title": "扫描现有项目",
        "position": { "x": 120, "y": 120 },
        "purpose": "梳理当前项目结构、技术栈和可复用模块。",
        "status": "planned",
        "notes": "",
        "inputs": [{ "id": "project", "name": "Project", "type": "asset" }],
        "outputs": [{ "id": "scan", "name": "Scan", "type": "debug" }],
        "fileScope": { "allow": [], "deny": [] },
        "metadata": {}
      },
      {
        "id": "design_graph_tools",
        "type": "task",
        "title": "设计图编辑工具",
        "position": { "x": 460, "y": 120 },
        "purpose": "定义创建节点、更新节点、创建连线和批量 patch 的 JSON 协议。",
        "status": "planned",
        "notes": "",
        "inputs": [{ "id": "context", "name": "Context", "type": "debug" }],
        "outputs": [{ "id": "request_spec", "name": "RequestSpec", "type": "request" }],
        "fileScope": { "allow": ["docs/**", "src/**"], "deny": ["node_modules/**"] },
        "metadata": {}
      },
      {
        "id": "implementation_structure",
        "type": "subgraph",
        "title": "实现结构",
        "position": { "x": 800, "y": 120 },
        "purpose": "展开前端导入、图状态和画布渲染的内部实现步骤。",
        "status": "planned",
        "notes": "",
        "inputs": [{ "id": "request_spec", "name": "RequestSpec", "type": "request" }],
        "outputs": [{ "id": "structure", "name": "Structure", "type": "graph" }],
        "fileScope": { "allow": ["src/**"], "deny": ["node_modules/**"] },
        "metadata": {}
      },
      {
        "id": "verify_import",
        "type": "task",
        "title": "验证导入流程",
        "position": { "x": 1140, "y": 120 },
        "purpose": "确认 Claude Code 生成的 JSON 可以被 MindGraph 正确导入和显示。",
        "status": "planned",
        "notes": "",
        "inputs": [{ "id": "structure", "name": "Structure", "type": "graph" }],
        "outputs": [{ "id": "result", "name": "Result", "type": "response" }],
        "fileScope": { "allow": [], "deny": [] },
        "metadata": {}
      },
      {
        "id": "sg_in_request_spec",
        "type": "interface",
        "title": "Input · RequestSpec",
        "parentId": "implementation_structure",
        "position": { "x": 120, "y": 120 },
        "purpose": "子图输入：外层传入的图编辑协议设计。",
        "status": "planned",
        "notes": "",
        "inputs": [],
        "outputs": [{ "id": "request_spec", "name": "RequestSpec", "type": "request" }],
        "fileScope": { "allow": [], "deny": [] },
        "metadata": {}
      },
      {
        "id": "parse_json",
        "type": "task",
        "title": "解析 JSON",
        "parentId": "implementation_structure",
        "position": { "x": 460, "y": 120 },
        "purpose": "读取用户导入的 JSON 并校验基础结构。",
        "status": "planned",
        "notes": "",
        "inputs": [{ "id": "request_spec", "name": "RequestSpec", "type": "request" }],
        "outputs": [{ "id": "parsed_graph", "name": "ParsedGraph", "type": "graph" }],
        "fileScope": { "allow": ["src/**"], "deny": [] },
        "metadata": {}
      },
      {
        "id": "render_canvas",
        "type": "task",
        "title": "渲染画布",
        "parentId": "implementation_structure",
        "position": { "x": 800, "y": 120 },
        "purpose": "把解析后的节点和连线渲染到 React Flow 画布。",
        "status": "planned",
        "notes": "",
        "inputs": [{ "id": "parsed_graph", "name": "ParsedGraph", "type": "graph" }],
        "outputs": [{ "id": "render_state", "name": "RenderState", "type": "state" }],
        "fileScope": { "allow": ["src/**"], "deny": [] },
        "metadata": {}
      },
      {
        "id": "sg_out_structure",
        "type": "interface",
        "title": "Output · Structure",
        "parentId": "implementation_structure",
        "position": { "x": 1140, "y": 120 },
        "purpose": "子图输出：内部实现结构。",
        "status": "planned",
        "notes": "",
        "inputs": [{ "id": "structure", "name": "Structure", "type": "graph" }],
        "outputs": [],
        "fileScope": { "allow": [], "deny": [] },
        "metadata": {}
      }
    ],
    "links": [
      {
        "id": "edge_scan_to_design",
        "source": "scan_existing_project",
        "sourceHandle": "scan",
        "target": "design_graph_tools",
        "targetHandle": "context",
        "label": "Scan"
      },
      {
        "id": "edge_design_to_structure",
        "source": "design_graph_tools",
        "sourceHandle": "request_spec",
        "target": "implementation_structure",
        "targetHandle": "request_spec",
        "label": "RequestSpec"
      },
      {
        "id": "edge_structure_to_verify",
        "source": "implementation_structure",
        "sourceHandle": "structure",
        "target": "verify_import",
        "targetHandle": "structure",
        "label": "Structure"
      },
      {
        "id": "edge_sg_input_to_parse",
        "source": "sg_in_request_spec",
        "sourceHandle": "request_spec",
        "target": "parse_json",
        "targetHandle": "request_spec",
        "label": "RequestSpec"
      },
      {
        "id": "edge_parse_to_render",
        "source": "parse_json",
        "sourceHandle": "parsed_graph",
        "target": "render_canvas",
        "targetHandle": "parsed_graph",
        "label": "ParsedGraph"
      },
      {
        "id": "edge_render_to_sg_output",
        "source": "render_canvas",
        "sourceHandle": "render_state",
        "target": "sg_out_structure",
        "targetHandle": "structure",
        "label": "RenderState"
      }
    ]
  }
}
```

## 12. 输出要求

当用户要求"生成 MindGraph JSON"时：

- 只输出 JSON，除非用户要求解释。
- 不要在 JSON 中写注释。
- 不要省略必填字段。
- 不要使用未定义的节点类型、端口类型或状态。
- 不要创建指向不存在节点的连线。
- 不要创建跨父子图的连线。
- 尽量让图保持 4-10 个顶层节点；复杂细节放进 `subgraph`。

## 13. 保存位置

默认把生成的 JSON 文件直接写入当前 MindGraph 项目根目录，使用与图主题相关的 snake_case 文件名（例如 `pcg_merge.json`、`mcp_planning.json`）。

- 用 Write 工具落盘，不要只在聊天里输出 JSON 让用户复制。
- 不需要询问保存路径，除非用户明确指定其他位置。
- 文件名简短、可读、和 `name` 字段语义对应即可。

## 14. 默认采用架构视角

生成 MindGraph JSON 时，**默认只产出架构视角**，不要再附带任务计划视角。

理由：用户在 MindGraph 里看图主要是为了**理解模块/节点/系统的结构与协作**，而不是跟踪工作进度。把"先设计再实现"这种工作顺序连线和"A 调用 B"这种数据流连线混在一起，会让图的语义不清。

### 14.1 架构视角（data flow + collaboration）

文件名直接用主题名，无需 `_architecture` 后缀（例如 `pcg_interleave_node.json`）。

- **外层**展示**对外接口拓扑和数据流**：
  - 上游数据源用 `external` 节点表示（K 路输入就画 K 个 external 节点）。
  - 被设计的模块/节点本身用 `subgraph`，对外的端口数量和类型必须**真实反映其接口**（调用输入用 `request`，返回值用 `response`，持久化数据用 `record`，结构图用 `graph`）。
  - 下游消费方用 `external` 节点。
  - 连线表示**真实数据流**，端口名贴近真实变量/Pin 名。
- **内层**（subgraph 子图）展示**类/模块协作**：
  - 每个核心类/接口/数据载体一个节点（如 `UPCGSettings`、`IPCGElement`、`FPCGContext`、关键 Asset）。
  - 类型用 `module` 表示类、`data` 表示内部数据载体、`interface` 表示接口契约。
  - 连线表示协作关系：`CreateElement`、`ContextRef`、`WritesOutput` 等，端口名直接写关系动词。
  - 不画工作顺序，不画"先做 A 再做 B"。
- 用途：理解"它**是什么**、各部分**怎么协作**"，而不是"怎么造它"。

### 14.2 例外：用户明确要任务计划

只有当用户**明确**要求"做个计划"、"拆任务"、"规划工作流"、"列 TODO"时，才生成任务计划视角；其余情况一律用架构视角。

任务计划视角的特征（仅在被明确请求时使用）：节点表示要做的事，类型偏向 `task`/`analysis`，连线表示工作先后顺序，文件名加 `_plan` 后缀。
