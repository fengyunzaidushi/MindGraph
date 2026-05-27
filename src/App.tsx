import { useState } from "react";
import Canvas from "./components/Canvas";
import Inspector from "./components/Inspector";
import Sidebar from "./components/Sidebar";
import Toolbar from "./components/Toolbar";

export default function App() {
  const [leftVisible, setLeftVisible] = useState(true);
  const [rightVisible, setRightVisible] = useState(true);

  const workspaceClass = [
    "workspace",
    leftVisible ? "" : "hide-left",
    rightVisible ? "" : "hide-right",
  ].filter(Boolean).join(" ");

  return (
    <div className="app-shell">
      <Toolbar
        leftVisible={leftVisible}
        rightVisible={rightVisible}
        onToggleLeft={() => setLeftVisible((v) => !v)}
        onToggleRight={() => setRightVisible((v) => !v)}
      />
      <div className={workspaceClass}>
        {leftVisible ? <Sidebar /> : null}
        <main className="canvas-panel">
          <Canvas />
        </main>
        {rightVisible ? <Inspector /> : null}
      </div>
    </div>
  );
}
