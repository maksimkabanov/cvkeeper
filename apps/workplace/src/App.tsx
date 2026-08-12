import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { WorkspaceEditor } from "./pages/editor";
import { WorkspaceTemplates } from "./pages/templates";

export function App() {
  return (
    <BrowserRouter basename="/workspace">
      <Routes>
        <Route path="/" element={<Navigate to="/editor" replace />} />
        <Route path="/editor" element={<WorkspaceEditor />} />
        <Route path="/templates" element={<WorkspaceTemplates />} />
        <Route path="/:slug" element={<WorkspaceEditor />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
