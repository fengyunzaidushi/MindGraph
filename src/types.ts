export type NodeType =
  | "subgraph"
  | "module"
  | "data"
  | "interface"
  | "external"
  | "task"
  | "analysis"
  | "agent";

export const NODE_TYPES: NodeType[] = [
  "subgraph",
  "module",
  "data",
  "interface",
  "external",
  "task",
  "analysis",
  "agent",
];

export type LegacyNodeType =
  | "workflow_graph"
  | "structure_graph"
  | "prompt"
  | "memory"
  | "filescope"
  | "project_scan"
  | "code_analysis"
  | "code"
  | "api"
  | "asset"
  | "semantic";

export const LEGACY_NODE_TYPE_MAP: Record<LegacyNodeType, NodeType> = {
  workflow_graph: "subgraph",
  structure_graph: "subgraph",
  prompt: "agent",
  memory: "agent",
  filescope: "task",
  project_scan: "analysis",
  code_analysis: "analysis",
  code: "module",
  api: "interface",
  asset: "external",
  semantic: "module",
};

export type NodeStatus = "planned" | "in_progress" | "blocked" | "done" | "cancelled";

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

export interface DataPort {
  id: string;
  name: string;
  type: DataPortType;
}

export interface Position {
  x: number;
  y: number;
}

export interface FileScope {
  allow: string[];
  deny: string[];
}

export interface MindNode {
  id: string;
  type: NodeType;
  title: string;
  position: Position;
  purpose?: string;
  status?: NodeStatus;
  notes?: string;
  parentId?: string;
  inputs: DataPort[];
  outputs: DataPort[];
  fileScope: FileScope;
  metadata: Record<string, unknown>;
}

export interface MindEdge {
  id: string;
  source: string;
  sourceHandle?: string;
  target: string;
  targetHandle?: string;
  label?: string;
}

/**
 * MindGraph file format.
 * Layout convention: nodes MUST flow left-to-right (source.x < target.x).
 * See README.md "图布局规范".
 */
export interface MindGraphFile {
  version: "0.1.0";
  name: string;
  updatedAt: string;
  graph: {
    nodes: MindNode[];
    links: MindEdge[];
  };
}
