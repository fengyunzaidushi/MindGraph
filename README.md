# MindGraph

MindGraph 是从 MindAgentGraph 收缩出来的纯前端节点图编辑器。

它不包含后端、不包含 AI provider、不运行节点、不调用 Claude Code。它只负责：

- 编辑节点和连线
- 修改节点标题、类型、目的、状态、备注
- 自动保存到浏览器 localStorage
- 导入/导出 JSON 图文件

## 启动

```bash
npm install
npm run dev
```

默认地址：`http://127.0.0.1:1421`

## 图布局规范

所有 MindGraph 图必须采用**从左到右的横向列布局**：

- 管线阶段从左到右排布，每列一个 x 坐标（列间距 ~360px）
- 同一列的节点 x 相同、y 错开，列内最多 3 个节点
- 共享资源节点放在最左侧列
- **所有连线方向必须 source.x < target.x**（左→右），不得回溯
- 禁止从上到下的纵向排列
