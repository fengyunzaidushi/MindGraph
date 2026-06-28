# MindGraph 端口类型适配方案

## 背景

`data/batch_summary_current.json` 是从 `F:\code\github\02\pull-novels` 的“批量摘要”功能抽出来的 MindGraph 图。这个图表达的是一个软件系统的数据流：UI 选择、API 请求、后台任务、AI 调用、数据库记录、进度状态和刷新事件。

MindGraph 当前的 `DataPortType` 仍偏向图形/几何编辑场景：

```ts
export type DataPortType =
  | "spline"
  | "point"
  | "polygon"
  | "bounds"
  | "graph"
  | "debug"
  | "asset"
  | "unknown";
```

这些类型不适合描述 `batch_summary_current.json` 里的软件系统关系，所以导入后大量端口只能写成 `unknown`。要让这个项目真正适合架构规划、功能拆解和 AI 协作图，需要把端口类型改成更通用的软件工程数据流类型。

## 目标

1. 让 MindGraph 可以清楚表达前端、API、后台任务、数据库、AI 服务之间的数据流。
2. 保持现有 `0.1.0` JSON 文件可导入，不因为旧端口类型损坏已有图。
3. 让 Inspector 里能直接编辑新的端口类型。
4. 让 `batch_summary_current.json` 不再依赖大量 `unknown`，而是用类型说明每条线在传什么。
5. 不把 MindGraph 绑死到 `pull-novels`，端口类型必须对其他项目也成立。

## 推荐端口类型

```ts
export type DataPortType =
  | "request"   // 主动调用输入：HTTP body、command payload、表单提交、函数调用参数
  | "response"  // 调用返回值：API 响应、查询结果、DTO
  | "event"     // 无直接返回值的通知：浏览器事件、领域事件、pub/sub 消息
  | "state"     // 长期存在的状态：React state、任务状态、状态机快照、缓存
  | "record"    // 持久化记录：数据库行、ORM entity、领域记录集合
  | "config"    // 行为配置：模型参数、prompt 配置、feature flags、运行参数
  | "text"      // 自然语言内容：正文、摘要、prompt text、AI 输出
  | "stream"    // 增量传输：SSE、token stream、chunked response
  | "error"     // 错误与诊断：异常、issues、skipped、failed reason
  | "graph"     // MindGraph 自身或子图结构
  | "asset"     // 外部资产：文件、图片、静态资源、上传物
  | "debug"     // 调试信息：日志、trace、诊断输出
  | "unknown";  // 兼容未知或未分类端口
```

`graph / asset / debug / unknown` 建议保留，因为它们是 MindGraph 自身和旧图的通用能力。`spline / point / polygon / bounds` 更像几何编辑器概念，建议通过兼容迁移保留导入能力，但不再作为 Inspector 的首选类型展示。

## 类型语义

| 类型 | 用在什么地方 | 批量摘要图中的例子 |
| --- | --- | --- |
| `request` | 一次主动调用或命令输入 | `SelectionRequest`、`POST /batch-summaries` body、AI completion 请求 |
| `response` | 接口或模块返回给调用方的数据 | `{ jobId }`、`GET job` 返回的进度对象 |
| `event` | 无需同步返回值的通知 | `summaries:refresh`、任务终态刷新通知 |
| `state` | 会持续变化且被 UI/后台读取的状态 | `activeBatchSummaryJobId`、`BatchJobData`、`batch_summary_jobs.status` |
| `record` | 数据库或领域记录集合 | `chapter_summaries`、`chapter_summary_groups`、`batch_summary_jobs` |
| `config` | 改变行为的参数集合 | `promptId`、`model`、`instructions`、`hierarchyFanout`、`concurrency` |
| `text` | 自然语言文本内容 | 章节正文、一级摘要、二级摘要、prompt text、AI completion text |
| `stream` | 持续输出或增量传输 | SSE、token chunks、未来写作生成链路 |
| `error` | 错误、跳过项和失败原因 | `issues.skipped`、内容安全拦截、failed message |
| `graph` | MindGraph 文件或子图结构 | `MindGraphFile`、Subgraph 内部结构 |
| `asset` | 文件或外部资产 | 导入的 JSON 文件、导出的 graph 文件 |
| `debug` | 诊断信息 | 开发日志、trace、校验报告 |
| `unknown` | 暂时无法判断的端口 | 旧数据、草稿图、未细化节点 |

## 源码改动点

### 1. `src/types.ts`

把 `DataPortType` 更新为新的软件系统类型集合。建议保留 `graph / asset / debug / unknown`：

```ts
export type DataPortType =
  | "request"
  | "response"
  | "event"
  | "state"
  | "record"
  | "config"
  | "text"
  | "stream"
  | "error"
  | "graph"
  | "asset"
  | "debug"
  | "unknown";
```

如果想让列表复用更稳定，可以新增常量：

```ts
export const DATA_PORT_TYPES: DataPortType[] = [
  "unknown",
  "request",
  "response",
  "event",
  "state",
  "record",
  "config",
  "text",
  "stream",
  "error",
  "graph",
  "asset",
  "debug",
];
```

### 2. `src/store/graphStore.ts`

`isPortType()` 不要手写旧数组，改用 `DATA_PORT_TYPES.includes(...)`。

默认端口建议同步调整：

| NodeType | inputs | outputs |
| --- | --- | --- |
| `subgraph` | `Context:state` | `Structure:graph` |
| `module` | `Input:request` | `Output:response` |
| `data` | `Source:record` | `Data:record` |
| `interface` | `Request:request` | `Response:response` |
| `external` | `Request:request` | `Response:response` |
| `task` | `Context:state` | `Result:response` |
| `analysis` | `Project:asset` | `Analysis:debug` |
| `agent` | `Context:state` | `Result:response` |

建议增加旧端口类型迁移，避免旧 JSON 导入后全部变成 `unknown`：

| 旧类型 | 新类型 |
| --- | --- |
| `point` | `record` |
| `spline` | `event` |
| `polygon` | `record` |
| `bounds` | `config` |
| `graph` | `graph` |
| `debug` | `debug` |
| `asset` | `asset` |
| `unknown` | `unknown` |

这个迁移可以放在 `normalizePorts()` 调用的 `normalizePortType()` 里：

```ts
function normalizePortType(value: unknown): DataPortType {
  if (DATA_PORT_TYPES.includes(value as DataPortType)) return value as DataPortType;
  if (value === "point") return "record";
  if (value === "spline") return "event";
  if (value === "polygon") return "record";
  if (value === "bounds") return "config";
  return "unknown";
}
```

### 3. `src/components/Canvas.tsx`

`portColor` 需要覆盖所有新类型：

```ts
const portColor: Record<DataPortType, string> = {
  request: "#38bdf8",
  response: "#22c55e",
  event: "#f59e0b",
  state: "#a78bfa",
  record: "#60a5fa",
  config: "#f472b6",
  text: "#eab308",
  stream: "#14b8a6",
  error: "#ef4444",
  graph: "#818cf8",
  asset: "#e879f9",
  debug: "#94a3b8",
  unknown: "#64748b",
};
```

颜色原则：

- `request/response` 用一组容易区分的冷暖色，方便看 API 往返。
- `event` 用橙色，表示异步通知。
- `state/config/record` 分开，避免把运行状态、配置和数据库记录混在一起。
- `error` 必须醒目。
- `unknown` 降低视觉权重，鼓励后续补全。

### 4. `src/components/Inspector.tsx`

`portTypes` 改用 `DATA_PORT_TYPES`，字段提示也要改：

```tsx
<span className="field-hint">
  每行一个端口：名称:类型，例如 Request:request、JobProgress:state、SummaryRecords:record
</span>
```

```tsx
<span className="field-hint">
  类型支持：unknown、request、response、event、state、record、config、text、stream、error、graph、asset、debug
</span>
```

## `batch_summary_current.json` 端口映射

下面是这份图应该采用的端口类型。改完类型系统后，可以把 JSON 里的 `unknown` 按这个表替换。

| 端口名 | 推荐类型 | 原因 |
| --- | --- | --- |
| `Work` | `record` | 作品是已有领域记录 |
| `SourceCatalog` | `record` | 章节、一级摘要、二级摘要来源集合，本质是领域记录目录 |
| `PromptConfig` | `config` | `promptId / model / instructions / extraReq` 等运行参数 |
| `SelectionRequest` | `request` | 用户选择后提交给批量任务 API 的请求 |
| `PromptMarket` | `record` | 可选提示词来自提示词市场记录 |
| `Prompt` | `text` | AI 调用的自然语言提示词内容 |
| `AICompletionAccess` | `request` | 当前批量摘要是后台普通调用，不是流式输出 |
| `JobRecord` | `record` | 创建出的 `batch_summary_jobs` 行 |
| `JobState` | `state` | 任务状态和进度会持续变化 |
| `OrderedSources` | `record` | 按作品结构重排后的来源记录集合 |
| `LevelOneWork` | `request` | 分派给一级摘要 worker 的工作请求 |
| `GroupWork` | `request` | 分派给二/三级摘要 worker 的聚合请求 |
| `LevelOneRecords` | `record` | 写入 `chapter_summaries` 的记录 |
| `GroupRecords` | `record` | 写入 `chapter_summary_groups` 的记录 |
| `ProgressPatch` | `state` | 后台处理过程中的进度状态更新 |
| `JobProgress` | `state` | 给 dock/modal 展示的任务进度状态 |
| `SummaryRecords` | `record` | 汇总后的摘要记录 |
| `SummaryStore` | `record` | 持久化摘要数据源 |
| `RefreshEvent` | `event` | `summaries:refresh` 浏览器事件 |
| `ProgressView` | `state` | UI 展示当前任务状态 |
| `RefreshedSummaryUI` | `state` | 左侧摘要列表刷新后的 UI 状态 |

## 当前图的建议补充节点

`batch_summary_current.json` 已经覆盖主体闭环，但为了适应 MindGraph 的“规划图”定位，可以补两个节点，让图更容易被后续 AI 或开发者理解。

### 1. 导入兼容层

- `id`: `mindgraph_import_normalizer`
- `type`: `module`
- `title`: `MindGraph 导入与端口规范化`
- `purpose`: `导入 JSON 时标准化节点、端口、旧类型和默认值，让业务图能稳定进入 MindGraph。`
- `inputs`: `ImportedGraph:graph`
- `outputs`: `NormalizedGraph:graph`
- `fileScope.allow`:
  - `src/store/graphStore.ts`
  - `src/types.ts`

### 2. 端口类型编辑体验

- `id`: `mindgraph_port_type_editor`
- `type`: `module`
- `title`: `端口类型编辑体验`
- `purpose`: `在 Inspector 与 Canvas 中展示软件系统端口类型、颜色和编辑提示。`
- `inputs`: `NodePorts:state`
- `outputs`: `TypedPortView:state`
- `fileScope.allow`:
  - `src/components/Inspector.tsx`
  - `src/components/Canvas.tsx`

这两个节点不属于 `pull-novels` 的业务闭环，而是 MindGraph 为了正确承载这类图所需要的项目自身能力。

## 验收标准

完成适配后应该满足：

1. `npm run lint` 通过。
2. `npm run build` 通过。
3. `data/batch_summary_current.json` 导入后端口不再大量显示 `unknown`。
4. Inspector 可以编辑新端口类型，输入格式仍是 `Name:type`。
5. Canvas 中不同端口类型有稳定颜色，鼠标悬停仍显示 `name (type)`。
6. 旧图里如果还有 `point / spline / polygon / bounds`，导入时不会报错，并能迁移到新类型或降级为 `unknown`。
7. README 的“端口数据类型”段落同步更新，避免文档继续宣传旧几何类型。

## 推荐实施顺序

1. 改 `src/types.ts`：新增 `DATA_PORT_TYPES`，更新 `DataPortType`。
2. 改 `src/store/graphStore.ts`：默认端口、`isPortType()`、旧类型迁移。
3. 改 `src/components/Canvas.tsx`：新颜色表。
4. 改 `src/components/Inspector.tsx`：端口类型列表和提示。
5. 批量替换 `data/batch_summary_current.json` 中明确可判断的 `unknown`。
6. 更新 README 中端口类型说明。
7. 运行 `npm run lint` 和 `npm run build`。

