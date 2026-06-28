import { useCallback, useEffect, useMemo, useState } from "react";
import {
  applyNodeChanges,
  Background,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  type Connection,
  type Edge as RFEdge,
  type Node as RFNode,
  type NodeChange,
  type EdgeChange,
  type NodeProps,
  useReactFlow,
} from "@xyflow/react";
import { NODE_TYPES, type DataPortType, type MindNode, type NodeType } from "../types";
import { useGraphStore } from "../store/graphStore";

const typeColor: Record<NodeType, string> = {
  subgraph: "#14b8a6",
  module: "#ef6c8e",
  data: "#a78bfa",
  interface: "#efef6c",
  external: "#ef6cef",
  task: "#bcef6c",
  analysis: "#22d3ee",
  agent: "#6cefef",
};

const statusText: Record<string, string> = {
  planned: "Planned",
  in_progress: "Doing",
  blocked: "Blocked",
  done: "Done",
  cancelled: "Cancelled",
};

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

interface NodeData extends Record<string, unknown> {
  node: MindNode;
}

function GraphNode({ data, selected }: NodeProps<RFNode<NodeData>>) {
  const node = data.node;
  const rowCount = Math.max(node.inputs.length, node.outputs.length, 1);
  return (
    <div className={`graph-node status-${node.status ?? "planned"}`} style={{ borderTopColor: typeColor[node.type] }}>
      <div className="graph-node-title">{node.title}</div>
      <div className="graph-node-meta">{node.type} · {statusText[node.status ?? "planned"]}</div>
      {node.purpose ? <div className="graph-node-purpose">{node.purpose}</div> : null}
      <div className="graph-node-ports" style={{ gridTemplateRows: `repeat(${rowCount}, 24px)` }}>
        <div className="port-list">
          {node.inputs.map((port, index) => (
            <div className="port-row port-row-in" style={{ gridRow: index + 1 }} key={port.id}>
              <Handle
                id={port.id}
                type="target"
                position={Position.Left}
                className="typed-handle"
                style={{ background: portColor[port.type], borderColor: portColor[port.type] }}
              />
              <span className="port-name" title={`${port.name} (${port.type})`}>{port.name}</span>
            </div>
          ))}
        </div>
        <div className="port-list">
          {node.outputs.map((port, index) => (
            <div className="port-row port-row-out" style={{ gridRow: index + 1 }} key={port.id}>
              <span className="port-name port-name-out" title={`${port.name} (${port.type})`}>{port.name}</span>
              <Handle
                id={port.id}
                type="source"
                position={Position.Right}
                className="typed-handle"
                style={{ background: portColor[port.type], borderColor: portColor[port.type] }}
              />
            </div>
          ))}
        </div>
      </div>
      {selected ? <div className="selected-ring" /> : null}
    </div>
  );
}

function toRfNode(node: MindNode): RFNode<NodeData> {
  return {
    id: node.id,
    type: "graphNode",
    position: node.position,
    data: { node },
  };
}

export default function Canvas() {
  const nodes = useGraphStore((s) => s.nodes);
  const links = useGraphStore((s) => s.links);
  const activeParentId = useGraphStore((s) => s.activeParentId);
  const updateNode = useGraphStore((s) => s.updateNode);
  const addNode = useGraphStore((s) => s.addNode);
  const addLinkWithHandles = useGraphStore((s) => s.addLinkWithHandles);
  const removeLink = useGraphStore((s) => s.removeLink);
  const selectNode = useGraphStore((s) => s.selectNode);
  const enterSubgraph = useGraphStore((s) => s.enterSubgraph);
  const exitSubgraph = useGraphStore((s) => s.exitSubgraph);
  const { screenToFlowPosition } = useReactFlow();
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);

  const visibleNodes = useMemo(
    () => nodes.filter((node) => (node.parentId ?? null) === activeParentId),
    [nodes, activeParentId],
  );
  const visibleNodeIds = useMemo(() => new Set(visibleNodes.map((node) => node.id)), [visibleNodes]);
  const visibleLinks = useMemo(
    () => links.filter((edge) => visibleNodeIds.has(edge.source) && visibleNodeIds.has(edge.target)),
    [links, visibleNodeIds],
  );
  const activeParentNode = activeParentId ? nodes.find((node) => node.id === activeParentId) : undefined;

  const [rfNodes, setRfNodes] = useState<RFNode<NodeData>[]>(() => visibleNodes.map(toRfNode));
  useEffect(() => {
    setRfNodes((prev) => {
      const prevById = new Map(prev.map((n) => [n.id, n]));
      return visibleNodes.map((node) => {
        const existing = prevById.get(node.id);
        if (existing && existing.position.x === node.position.x && existing.position.y === node.position.y) {
          return { ...existing, data: { node } };
        }
        return toRfNode(node);
      });
    });
  }, [visibleNodes]);

  const rfEdges: RFEdge[] = useMemo(() => visibleLinks.map((edge) => ({
    id: edge.id,
    source: edge.source,
    sourceHandle: edge.sourceHandle,
    target: edge.target,
    targetHandle: edge.targetHandle,
  })), [visibleLinks]);

  const nodeTypes = useMemo(() => ({ graphNode: GraphNode }), []);

  const onConnect = useCallback((conn: Connection) => {
    if (!conn.source || !conn.target) return;
    const sourceNode = nodes.find((node) => node.id === conn.source);
    const sourcePort = sourceNode?.outputs.find((port) => port.id === conn.sourceHandle);
    addLinkWithHandles(conn.source, conn.target, conn.sourceHandle, conn.targetHandle, sourcePort?.name);
  }, [addLinkWithHandles, nodes]);

  return (
    <div className="canvas" onClick={() => setMenu(null)}>
      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        nodeTypes={nodeTypes}
        onConnect={onConnect}
        onNodeClick={(_, node) => selectNode(node.id)}
        onNodeDoubleClick={(_, node) => {
          const graphNode = nodes.find((item) => item.id === node.id);
          if (graphNode?.type === "subgraph") enterSubgraph(graphNode.id);
        }}
        onPaneClick={() => selectNode(null)}
        onPaneContextMenu={(event) => {
          event.preventDefault();
          setMenu({ x: event.clientX, y: event.clientY });
        }}
        onNodesChange={(changes: NodeChange<RFNode<NodeData>>[]) => {
          setRfNodes((nds) => applyNodeChanges<RFNode<NodeData>>(changes, nds));
          for (const change of changes) {
            if (change.type === "position" && change.position && change.dragging === false) {
              updateNode(change.id, { position: { x: Math.round(change.position.x), y: Math.round(change.position.y) } });
            }
          }
        }}
        onEdgesChange={(changes: EdgeChange[]) => {
          for (const change of changes) {
            if (change.type === "remove") removeLink(change.id);
          }
        }}
        fitView
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#242938" gap={22} />
        <Controls />
        <MiniMap nodeColor={(node) => typeColor[(node.data as NodeData).node.type]} />
        {activeParentNode ? (
          <div className="subgraph-bar">
            <button onClick={(event) => { event.stopPropagation(); exitSubgraph(); }}>Back</button>
            <span>Inside</span>
            <strong>{activeParentNode.title}</strong>
          </div>
        ) : null}
      </ReactFlow>

      {menu ? (
        <div className="add-menu" style={{ left: menu.x, top: menu.y }} onClick={(event) => event.stopPropagation()}>
          <div className="add-menu-title">添加节点</div>
          {NODE_TYPES.map((type) => (
            <button key={type} onClick={() => {
              const pos = screenToFlowPosition({ x: menu.x, y: menu.y });
              addNode(type, pos);
              setMenu(null);
            }}>
              + {type}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
