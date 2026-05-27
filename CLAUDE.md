# MindGraph

MindGraph 是纯前端节点图编辑器（React Flow + 自定义图状态）。无后端、不执行节点，使用方式是把 JSON 通过顶部 `Import` 按钮导入。

## 生成 MindGraph JSON

当用户要求生成 MindGraph 可导入的任务图 JSON 时，使用 `mindgraph-json` skill —— 它定义了 schema、节点/端口类型枚举、布局规范和子图规则。
