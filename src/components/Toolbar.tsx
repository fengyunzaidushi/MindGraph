import { useRef, useState } from "react";
import { useGraphStore } from "../store/graphStore";
import type { MindGraphFile } from "../types";

function downloadJson(filename: string, value: unknown): void {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const supportsFsAccess = typeof window !== "undefined" && "showSaveFilePicker" in window;

async function writeHandle(handle: FileSystemFileHandle, value: unknown): Promise<void> {
  const writable = await handle.createWritable();
  await writable.write(JSON.stringify(value, null, 2));
  await writable.close();
}

interface ToolbarProps {
  leftVisible: boolean;
  rightVisible: boolean;
  onToggleLeft: () => void;
  onToggleRight: () => void;
}

export default function Toolbar({ leftVisible, rightVisible, onToggleLeft, onToggleRight }: ToolbarProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const name = useGraphStore((s) => s.name);
  const setName = useGraphStore((s) => s.setName);
  const clear = useGraphStore((s) => s.clear);
  const exportGraph = useGraphStore((s) => s.exportGraph);
  const importGraph = useGraphStore((s) => s.importGraph);
  const reimportGraph = useGraphStore((s) => s.reimportGraph);
  const lastImportedGraph = useGraphStore((s) => s.lastImportedGraph);
  const layoutGraph = useGraphStore((s) => s.layoutGraph);
  const fileHandle = useGraphStore((s) => s.fileHandle);
  const setFileHandle = useGraphStore((s) => s.setFileHandle);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  async function pickAndImport() {
    if (!supportsFsAccess) {
      inputRef.current?.click();
      return;
    }
    try {
      const [handle] = await window.showOpenFilePicker({
        types: [{ description: "MindGraph JSON", accept: { "application/json": [".json"] } }],
        multiple: false,
      });
      const file = await handle.getFile();
      const parsed = JSON.parse(await file.text()) as MindGraphFile;
      importGraph(parsed);
      setFileHandle(handle);
    } catch (err) {
      if ((err as DOMException)?.name === "AbortError") return;
      throw err;
    }
  }

  async function saveToFile() {
    const data = exportGraph();
    try {
      const handle = fileHandle ?? await window.showSaveFilePicker({
        suggestedName: `${name || "mindgraph"}.json`,
        types: [{ description: "MindGraph JSON", accept: { "application/json": [".json"] } }],
      });
      if (handle !== fileHandle) setFileHandle(handle);
      await writeHandle(handle, data);
      setSavedAt(Date.now());
    } catch (err) {
      if ((err as DOMException)?.name === "AbortError") return;
      throw err;
    }
  }

  const saveLabel = savedAt && Date.now() - savedAt < 1500
    ? "已保存"
    : fileHandle ? `Save · ${fileHandle.name}` : "Save…";

  return (
    <header className="toolbar">
      <div className="brand">MindGraph</div>
      <div className="toolbar-left">
        <button onClick={() => layoutGraph()}>Layout</button>
        <button
          className={`panel-toggle ${leftVisible ? "is-active" : ""}`}
          onClick={onToggleLeft}
          title={leftVisible ? "隐藏左侧栏" : "显示左侧栏"}
          aria-pressed={leftVisible}
        >
          ◧
        </button>
        <button
          className={`panel-toggle ${rightVisible ? "is-active" : ""}`}
          onClick={onToggleRight}
          title={rightVisible ? "隐藏右侧栏" : "显示右侧栏"}
          aria-pressed={rightVisible}
        >
          ◨
        </button>
      </div>
      <input
        className="project-name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        aria-label="项目名称"
      />
      <div className="toolbar-actions">
        <button onClick={() => clear()}>New</button>
        <button onClick={() => { void pickAndImport(); }}>Import</button>
        <button
          disabled={!lastImportedGraph}
          onClick={() => { if (!reimportGraph()) alert("请先导入文件"); }}
        >
          Re-import
        </button>
        <button
          onClick={() => { void saveToFile(); }}
          disabled={!supportsFsAccess}
          title={supportsFsAccess
            ? (fileHandle ? `覆盖 ${fileHandle.name}` : "选择保存位置")
            : "当前浏览器不支持，请用 Export 下载"}
        >
          {saveLabel}
        </button>
        <button onClick={() => downloadJson(`${name || "mindgraph"}.json`, exportGraph())}>Export</button>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const parsed = JSON.parse(await file.text()) as MindGraphFile;
          importGraph(parsed);
          e.target.value = "";
        }}
      />
    </header>
  );
}
