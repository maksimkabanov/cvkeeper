import { Routes, Route, Navigate } from "react-router-dom";
import { WorkplaceShell } from "./components/workplace-shell";
import { DashboardPage } from "./pages/dashboard";
import { ProfilesPage } from "./pages/profiles";
import { ProfileEditorPage } from "./pages/profile-editor";
import { ResumesPage } from "./pages/resumes";
import { TemplatesPage } from "./pages/templates";

export function App() {
  return (
    <WorkplaceShell>
      <Routes>
        <Route index element={<DashboardPage />} />
        <Route path="profiles" element={<ProfilesPage />} />
        <Route path="profiles/:id" element={<ProfileEditorPage />} />
        <Route path="templates" element={<TemplatesPage />} />
        <Route path="resumes" element={<ResumesPage />} />
        {/* Редирект или 404 для неизвестных путей */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </WorkplaceShell>
  );
}

export default App;
