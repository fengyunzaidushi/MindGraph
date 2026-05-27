import { useMemo, useState } from "react";
import { useGraphStore } from "../store/graphStore";
import type { MindEdge, MindNode, NodeType } from "../types";

type Tab = "nodes" | "files" | "agents";

interface TreeItem {
  id: string;
  title: string;
  type: NodeType;
  depth: number;
  status?: string;
  hasCycle?: boolean;
}

function buildNodeTree(nodes: MindNode[], links: MindEdge[]): TreeItem[] {
  const ids = new Set(nodes.map((node) => node.id));
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const indegree = new Map(nodes.map((node) => [node.id, 0]));
  const children = new Map(nodes.map((node) => [node.id, [] as string[]]));

  for (const link of links) {
    if (!ids.has(link.source) || !ids.has(link.target)) continue;
    indegree.set(link.target, (indegree.get(link.target) ?? 0) + 1);
    children.get(link.source)?.push(link.target);
  }

  const roots = nodes
    .filter((node) => (indegree.get(node.id) ?? 0) === 0)
    .sort((a, b) => a.position.x - b.position.x || a.position.y - b.position.y);
  const items: TreeItem[] = [];
  const emitted = new Set<string>();

  const visit = (id: string, depth: number, path: Set<string>) => {
    const node = byId.get(id);
    if (!node) return;
    const hasCycle = path.has(id);
    if (!emitted.has(id)) {
      items.push({
        id,
        title: node.title || "Untitled",
        type: node.type,
        depth,
        status: node.status,
        hasCycle,
      });
      emitted.add(id);
    }
    if (hasCycle) return;
    const nextPath = new Set(path);
    nextPath.add(id);
    const orderedChildren = [...(children.get(id) ?? [])].sort((left, right) => {
      const a = byId.get(left);
      const b = byId.get(right);
      if (!a || !b) return left.localeCompare(right);
      return a.position.x - b.position.x || a.position.y - b.position.y;
    });
    for (const childId of orderedChildren) visit(childId, depth + 1, nextPath);
  };

  for (const root of roots) visit(root.id, 0, new Set());
  for (const node of nodes) {
    if (!emitted.has(node.id)) visit(node.id, 0, new Set());
  }

  return items;
}

function scopeSummary(node: MindNode): string {
  const allow = node.fileScope?.allow ?? [];
  const deny = node.fileScope?.deny ?? [];
  if (allow.length === 0 && deny.length === 0) return "未限制";
  const parts: string[] = [];
  if (allow.length) parts.push(`allow ${allow.length}: ${allow.slice(0, 2).join(", ")}`);
  if (deny.length) parts.push(`deny ${deny.length}: ${deny.slice(0, 2).join(", ")}`);
  return parts.join(" | ");
}

function Empty({ children }: { children: string }) {
  return <div className="empty-list">{children}</div>;
}

function TabButton({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button className={`sidebar-tab ${active ? "active" : ""}`} onClick={onClick}>
      {label}
    </button>
  );
}

export default function Sidebar() {
  const [activeTab, setActiveTab] = useState<Tab>("nodes");
  const nodes = useGraphStore((s) => s.nodes);
  const links = useGraphStore((s) => s.links);
  const selected = useGraphStore((s) => s.selectedNodeId);
  const activeParentId = useGraphStore((s) => s.activeParentId);
  const selectNode = useGraphStore((s) => s.selectNode);

  const visibleNodes = useMemo(
    () => nodes.filter((node) => (node.parentId ?? null) === activeParentId),
    [nodes, activeParentId],
  );
  const visibleNodeIds = useMemo(() => new Set(visibleNodes.map((node) => node.id)), [visibleNodes]);
  const visibleLinks = useMemo(
    () => links.filter((link) => visibleNodeIds.has(link.source) && visibleNodeIds.has(link.target)),
    [links, visibleNodeIds],
  );
  const tree = useMemo(() => buildNodeTree(visibleNodes, visibleLinks), [visibleNodes, visibleLinks]);
  const agentNodes = visibleNodes.filter((node) => node.type === "agent");

  return (
    <aside className="sidebar">
      <div className="panel-title">Project Explorer</div>
      <div className="stats">
        <span>{visibleNodes.length} nodes</span>
        <span>{visibleLinks.length} links</span>
      </div>
      <div className="sidebar-tabs">
        <TabButton label="节点" active={activeTab === "nodes"} onClick={() => setActiveTab("nodes")} />
        <TabButton label="文件" active={activeTab === "files"} onClick={() => setActiveTab("files")} />
        <TabButton label="Agent" active={activeTab === "agents"} onClick={() => setActiveTab("agents")} />
      </div>

      {activeTab === "nodes" ? (
        <div className="tree-list">
          {tree.length === 0 ? (
            <Empty>暂无节点</Empty>
          ) : tree.map((item) => (
            <button
              key={item.id}
              className={`tree-item ${selected === item.id ? "selected" : ""}`}
              style={{ paddingLeft: 8 + item.depth * 16 }}
              title={`${item.title} [${item.type}]`}
              onClick={() => selectNode(item.id)}
            >
              <span className="tree-prefix">{item.depth > 0 ? "└" : ""}</span>
              <span className="tree-title">{item.title}</span>
              <span className="tree-type">[{item.type}]</span>
              {item.status ? <span className={`tree-status status-dot-${item.status}`} /> : null}
              {item.hasCycle ? <span className="tree-cycle">cycle</span> : null}
            </button>
          ))}
        </div>
      ) : null}

      {activeTab === "files" ? (
        <div className="node-list">
          {visibleNodes.length === 0 ? (
            <Empty>暂无 FileScope</Empty>
          ) : visibleNodes.map((node) => (
            <button
              key={node.id}
              className={`node-list-item ${selected === node.id ? "selected" : ""}`}
              onClick={() => selectNode(node.id)}
            >
              <span className="node-list-title">{node.title}</span>
              <span className="node-list-meta">{scopeSummary(node)}</span>
            </button>
          ))}
        </div>
      ) : null}

      {activeTab === "agents" ? (
        <div className="node-list">
          {agentNodes.length === 0 ? (
            <Empty>暂无 Agent 节点</Empty>
          ) : agentNodes.map((node) => (
            <button
              key={node.id}
              className={`node-list-item ${selected === node.id ? "selected" : ""}`}
              onClick={() => selectNode(node.id)}
            >
              <span className="node-list-title">{node.title}</span>
              <span className="node-list-meta">{node.status ?? "planned"}</span>
            </button>
          ))}
        </div>
      ) : null}
    </aside>
  );
}
