import { create } from "zustand";
import { DATA_PORT_TYPES, LEGACY_NODE_TYPE_MAP, NODE_TYPES, type DataPort, type DataPortType, type FileScope, type LegacyNodeType, type MindEdge, type MindGraphFile, type MindNode, type NodeStatus, type NodeType } from "../types";

const STORAGE_KEY = "mindgraph.graph.v1";
const LAST_IMPORT_KEY = "mindgraph.lastImport.v1";

function defaultScope(): FileScope {
  return { allow: [], deny: [] };
}

const NODE_TITLE_OVERRIDES: Partial<Record<NodeType, string>> = {
  subgraph: "Subgraph",
  interface: "Interface",
};

function nodeTitle(type: NodeType): string {
  return NODE_TITLE_OVERRIDES[type] ?? type.charAt(0).toUpperCase() + type.slice(1);
}

function migrateType(raw: unknown): NodeType {
  if (typeof raw !== "string") return "task";
  if (NODE_TYPES.includes(raw as NodeType)) return raw as NodeType;
  if (raw in LEGACY_NODE_TYPE_MAP) return LEGACY_NODE_TYPE_MAP[raw as LegacyNodeType];
  return "task";
}

const defaultPortsByType: Record<NodeType, { inputs: DataPort[]; outputs: DataPort[] }> = {
  subgraph: {
    inputs: [{ id: "context", name: "Context", type: "state" }],
    outputs: [{ id: "structure", name: "Structure", type: "graph" }],
  },
  module: {
    inputs: [{ id: "input", name: "Input", type: "request" }],
    outputs: [{ id: "output", name: "Output", type: "response" }],
  },
  data: {
    inputs: [{ id: "source", name: "Source", type: "record" }],
    outputs: [{ id: "data", name: "Data", type: "record" }],
  },
  interface: {
    inputs: [{ id: "request", name: "Request", type: "request" }],
    outputs: [{ id: "response", name: "Response", type: "response" }],
  },
  external: {
    inputs: [{ id: "request", name: "Request", type: "request" }],
    outputs: [{ id: "response", name: "Response", type: "response" }],
  },
  task: {
    inputs: [{ id: "context", name: "Context", type: "state" }],
    outputs: [{ id: "result", name: "Result", type: "response" }],
  },
  analysis: {
    inputs: [{ id: "project", name: "Project", type: "asset" }],
    outputs: [{ id: "analysis", name: "Analysis", type: "debug" }],
  },
  agent: {
    inputs: [{ id: "context", name: "Context", type: "state" }],
    outputs: [{ id: "result", name: "Result", type: "response" }],
  },
};

function normalizePortType(value: unknown): DataPortType {
  if (DATA_PORT_TYPES.includes(value as DataPortType)) return value as DataPortType;
  if (value === "point") return "record";
  if (value === "spline") return "event";
  if (value === "polygon") return "record";
  if (value === "bounds") return "config";
  return "unknown";
}

function normalizePorts(value: unknown, fallback: DataPort[]): DataPort[] {
  if (!Array.isArray(value)) return fallback;
  const ports = value.flatMap((raw, index): DataPort[] => {
    if (typeof raw === "string") {
      return [{ id: raw.toLowerCase().replace(/\s+/g, "_") || `port_${index}`, name: raw, type: "unknown" }];
    }
    if (!raw || typeof raw !== "object") return [];
    const candidate = raw as Partial<DataPort>;
    const name = typeof candidate.name === "string" && candidate.name.trim()
      ? candidate.name.trim()
      : typeof candidate.id === "string" && candidate.id.trim()
        ? candidate.id.trim()
        : `Port ${index + 1}`;
    return [{
      id: typeof candidate.id === "string" && candidate.id.trim()
        ? candidate.id.trim()
        : name.toLowerCase().replace(/\s+/g, "_"),
      name,
      type: normalizePortType(candidate.type),
    }];
  });
  return ports.length ? ports : fallback;
}

function normalizeNode(raw: Partial<MindNode>): MindNode {
  const type = migrateType(raw.type);
  const defaultPorts = defaultPortsByType[type];
  return {
    id: raw.id || crypto.randomUUID(),
    type,
    title: raw.title || nodeTitle(type),
    position: raw.position || { x: 200, y: 160 },
    purpose: raw.purpose || "",
    status: raw.status || "planned",
    notes: raw.notes || "",
    parentId: raw.parentId || undefined,
    inputs: normalizePorts(raw.inputs, defaultPorts.inputs),
    outputs: normalizePorts(raw.outputs, defaultPorts.outputs),
    fileScope: raw.fileScope || defaultScope(),
    metadata: raw.metadata || {},
  };
}

interface GraphState {
  name: string;
  nodes: MindNode[];
  links: MindEdge[];
  selectedNodeId: string | null;
  activeParentId: string | null;
  lastImportedGraph: MindGraphFile | null;
  fileHandle: FileSystemFileHandle | null;
  setName: (name: string) => void;
  addNode: (type: NodeType, position: { x: number; y: number }) => MindNode;
  updateNode: (id: string, patch: Partial<MindNode>) => void;
  removeNode: (id: string) => void;
  addLink: (source: string, target: string, label?: string) => void;
  addLinkWithHandles: (source: string, target: string, sourceHandle?: string | null, targetHandle?: string | null, label?: string) => void;
  removeLink: (id: string) => void;
  selectNode: (id: string | null) => void;
  enterSubgraph: (id: string) => void;
  exitSubgraph: () => void;
  layoutGraph: () => void;
  clear: () => void;
  importGraph: (file: MindGraphFile) => void;
  reimportGraph: () => boolean;
  exportGraph: () => MindGraphFile;
  setFileHandle: (handle: FileSystemFileHandle | null) => void;
}

function loadLastImport(): MindGraphFile | null {
  try {
    const raw = localStorage.getItem(LAST_IMPORT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as MindGraphFile;
  } catch {
    return null;
  }
}

function loadInitial(): Pick<GraphState, "name" | "nodes" | "links" | "lastImportedGraph"> {
  const lastImportedGraph = loadLastImport();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) throw new Error("empty");
    const parsed = JSON.parse(raw) as MindGraphFile;
    return {
      name: parsed.name || "Untitled MindGraph",
      nodes: (parsed.graph?.nodes || []).map(normalizeNode),
      links: parsed.graph?.links || [],
      lastImportedGraph,
    };
  } catch {
    return {
      name: "Untitled MindGraph",
      nodes: [
        normalizeNode({
          id: "start",
          type: "task",
          title: "开始规划",
          purpose: "右键画布添加节点，拖拽节点把任务组织成图。",
          position: { x: 180, y: 180 },
        }),
      ],
      links: [],
      lastImportedGraph,
    };
  }
}

function persist(state: Pick<GraphState, "name" | "nodes" | "links">): void {
  const file: MindGraphFile = {
    version: "0.1.0",
    name: state.name,
    updatedAt: new Date().toISOString(),
    graph: { nodes: state.nodes, links: state.links },
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(file));
}

const initial = loadInitial();

export const useGraphStore = create<GraphState>((set, get) => ({
  ...initial,
  selectedNodeId: null,
  activeParentId: null,
  fileHandle: null,
  setName: (name) => set((s) => {
    const next = { ...s, name };
    persist(next);
    return next;
  }),
  addNode: (type, position) => {
    const activeParentId = get().activeParentId;
    const node = normalizeNode({ type, position, parentId: activeParentId || undefined });
    set((s) => {
      const next = { ...s, nodes: [...s.nodes, node], selectedNodeId: node.id };
      persist(next);
      return next;
    });
    return node;
  },
  updateNode: (id, patch) => set((s) => {
    const next = { ...s, nodes: s.nodes.map((n) => n.id === id ? normalizeNode({ ...n, ...patch, id: n.id }) : n) };
    persist(next);
    return next;
  }),
  removeNode: (id) => set((s) => {
    const next = {
      ...s,
      nodes: s.nodes.filter((n) => n.id !== id),
      links: s.links.filter((e) => e.source !== id && e.target !== id),
      selectedNodeId: s.selectedNodeId === id ? null : s.selectedNodeId,
    };
    persist(next);
    return next;
  }),
  addLink: (source, target, label) => get().addLinkWithHandles(source, target, undefined, undefined, label),
  addLinkWithHandles: (source, target, sourceHandle, targetHandle, label) => set((s) => {
    if (source === target) return s;
    if (s.links.some((e) => e.source === source && e.target === target && e.sourceHandle === (sourceHandle || undefined) && e.targetHandle === (targetHandle || undefined))) return s;
    const next = {
      ...s,
      links: [...s.links, {
        id: crypto.randomUUID(),
        source,
        target,
        sourceHandle: sourceHandle || undefined,
        targetHandle: targetHandle || undefined,
        label,
      }],
    };
    persist(next);
    return next;
  }),
  removeLink: (id) => set((s) => {
    const next = { ...s, links: s.links.filter((e) => e.id !== id) };
    persist(next);
    return next;
  }),
  selectNode: (id) => set({ selectedNodeId: id }),
  enterSubgraph: (id) => set({ activeParentId: id, selectedNodeId: null }),
  exitSubgraph: () => set({ activeParentId: null, selectedNodeId: null }),
  layoutGraph: () => set((s) => {
    const activeParentId = s.activeParentId;
    const visibleNodes = s.nodes.filter((node) => (node.parentId ?? null) === activeParentId);
    const visibleIds = new Set(visibleNodes.map((node) => node.id));
    const visibleLinks = s.links.filter((link) => visibleIds.has(link.source) && visibleIds.has(link.target));
    if (visibleNodes.length === 0) return s;

    const incoming = new Map(visibleNodes.map((node) => [node.id, 0]));
    const outgoing = new Map(visibleNodes.map((node) => [node.id, [] as string[]]));
    for (const link of visibleLinks) {
      incoming.set(link.target, (incoming.get(link.target) ?? 0) + 1);
      outgoing.get(link.source)?.push(link.target);
    }

    const queue = visibleNodes
      .filter((node) => (incoming.get(node.id) ?? 0) === 0)
      .sort((a, b) => a.position.y - b.position.y || a.position.x - b.position.x)
      .map((node) => node.id);
    const rank = new Map(visibleNodes.map((node) => [node.id, 0]));
    const remainingIncoming = new Map(incoming);

    while (queue.length) {
      const id = queue.shift()!;
      for (const target of outgoing.get(id) ?? []) {
        rank.set(target, Math.max(rank.get(target) ?? 0, (rank.get(id) ?? 0) + 1));
        remainingIncoming.set(target, (remainingIncoming.get(target) ?? 0) - 1);
        if ((remainingIncoming.get(target) ?? 0) === 0) queue.push(target);
      }
    }

    const ranked = new Map<number, MindNode[]>();
    for (const node of visibleNodes) {
      const nodeRank = rank.get(node.id) ?? 0;
      ranked.set(nodeRank, [...(ranked.get(nodeRank) ?? []), node]);
    }

    const rankGap = 340;
    const rowGap = 170;
    const originX = 120;
    const originY = 120;
    const positions = new Map<string, { x: number; y: number }>();
    for (const [nodeRank, rankNodes] of ranked) {
      const ordered = [...rankNodes].sort((a, b) => a.position.y - b.position.y || a.position.x - b.position.x || a.title.localeCompare(b.title));
      ordered.forEach((node, index) => {
        positions.set(node.id, {
          x: originX + nodeRank * rankGap,
          y: originY + index * rowGap,
        });
      });
    }

    const next = {
      ...s,
      nodes: s.nodes.map((node) => {
        const position = positions.get(node.id);
        return position ? { ...node, position } : node;
      }),
    };
    persist(next);
    return next;
  }),
  clear: () => set(() => {
    const next = { name: "Untitled MindGraph", nodes: [], links: [], selectedNodeId: null, activeParentId: null, fileHandle: null };
    persist(next);
    return next;
  }),
  importGraph: (file) => set(() => {
    const next = {
      name: file.name || "Imported MindGraph",
      nodes: (file.graph?.nodes || []).map(normalizeNode),
      links: file.graph?.links || [],
      selectedNodeId: null,
      activeParentId: null,
      lastImportedGraph: file,
    };
    persist(next);
    try { localStorage.setItem(LAST_IMPORT_KEY, JSON.stringify(file)); } catch { /* ignore quota */ }
    return next;
  }),
  reimportGraph: () => {
    const last = get().lastImportedGraph;
    if (!last) return false;
    get().importGraph(last);
    return true;
  },
  exportGraph: () => {
    const s = get();
    return {
      version: "0.1.0",
      name: s.name,
      updatedAt: new Date().toISOString(),
      graph: { nodes: s.nodes, links: s.links },
    };
  },
  setFileHandle: (handle) => set({ fileHandle: handle }),
}));

export const NODE_STATUS_LABEL: Record<NodeStatus, string> = {
  planned: "Planned",
  in_progress: "In Progress",
  blocked: "Blocked",
  done: "Done",
  cancelled: "Cancelled",
};
