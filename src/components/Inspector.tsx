import { DATA_PORT_TYPES, NODE_TYPES, type DataPort, type DataPortType, type NodeStatus, type NodeType } from "../types";
import { NODE_STATUS_LABEL, useGraphStore } from "../store/graphStore";

const statuses: NodeStatus[] = ["planned", "in_progress", "blocked", "done", "cancelled"];
const portTypes: DataPortType[] = DATA_PORT_TYPES;

function splitList(value: string): string[] {
  return value.split(/[\n,]/).map((item) => item.trim()).filter(Boolean);
}

function parsePorts(value: string, fallbackPrefix: "input" | "output"): DataPort[] {
  return value
    .split(/\n/)
    .map((line, index): DataPort | null => {
      const trimmed = line.trim();
      if (!trimmed) return null;
      const [namePart, typePart] = trimmed.split(":").map((part) => part.trim());
      const type = portTypes.includes(typePart as DataPortType) ? typePart as DataPortType : "unknown";
      return {
        id: namePart.toLowerCase().replace(/[^a-z0-9_]+/gi, "_") || `${fallbackPrefix}_${index}`,
        name: namePart,
        type,
      };
    })
    .filter((port): port is DataPort => port !== null);
}

function formatPorts(ports: DataPort[]): string {
  return ports.map((port) => `${port.name}:${port.type}`).join("\n");
}

export default function Inspector() {
  const selectedId = useGraphStore((s) => s.selectedNodeId);
  const node = useGraphStore((s) => s.nodes.find((n) => n.id === selectedId));
  const updateNode = useGraphStore((s) => s.updateNode);
  const removeNode = useGraphStore((s) => s.removeNode);

  if (!node) {
    return (
      <aside className="inspector empty">
        <div className="panel-title">属性</div>
        <p>选择一个节点查看和编辑属性。</p>
      </aside>
    );
  }

  return (
    <aside className="inspector">
      <div className="panel-title">属性</div>
      <label>
        标题
        <input value={node.title} onChange={(e) => updateNode(node.id, { title: e.target.value })} />
      </label>
      <label>
        类型
        <select value={node.type} onChange={(e) => updateNode(node.id, { type: e.target.value as NodeType })}>
          {NODE_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
        </select>
      </label>
      <label>
        状态
        <select value={node.status ?? "planned"} onChange={(e) => updateNode(node.id, { status: e.target.value as NodeStatus })}>
          {statuses.map((status) => <option key={status} value={status}>{NODE_STATUS_LABEL[status]}</option>)}
        </select>
      </label>
      <label>
        目的
        <textarea rows={5} value={node.purpose ?? ""} onChange={(e) => updateNode(node.id, { purpose: e.target.value })} />
      </label>
      <label>
        备注
        <textarea rows={6} value={node.notes ?? ""} onChange={(e) => updateNode(node.id, { notes: e.target.value })} />
      </label>
      <label>
        FileScope Allow
        <textarea rows={3} value={node.fileScope.allow.join("\n")} onChange={(e) => updateNode(node.id, { fileScope: { ...node.fileScope, allow: splitList(e.target.value) } })} />
      </label>
      <label>
        FileScope Deny
        <textarea rows={3} value={node.fileScope.deny.join("\n")} onChange={(e) => updateNode(node.id, { fileScope: { ...node.fileScope, deny: splitList(e.target.value) } })} />
      </label>
      <label>
        Inputs
        <textarea
          rows={4}
          value={formatPorts(node.inputs)}
          onChange={(e) => updateNode(node.id, { inputs: parsePorts(e.target.value, "input") })}
        />
        <span className="field-hint">每行一个端口：名称:类型，例如 Request:request、JobProgress:state、SummaryRecords:record</span>
      </label>
      <label>
        Outputs
        <textarea
          rows={4}
          value={formatPorts(node.outputs)}
          onChange={(e) => updateNode(node.id, { outputs: parsePorts(e.target.value, "output") })}
        />
        <span className="field-hint">类型支持：unknown、request、response、event、state、record、config、text、stream、error、graph、asset、debug</span>
      </label>
      <div className="inspector-actions">
        <button className="danger" onClick={() => removeNode(node.id)}>删除节点</button>
      </div>
    </aside>
  );
}
