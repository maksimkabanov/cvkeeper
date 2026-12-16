import { Routes, Route, Navigate } from "react-router-dom";
import { WorkplaceShell } from "./components/workplace-shell";
import { AccountPage } from "./pages/account";
import { DashboardPage } from "./pages/dashboard";
import { ProfileReplacePage } from "./pages/profile-replace";
import { ProfilesPage } from "./pages/profiles";
import { ProfileEditorPage } from "./pages/profile-editor";
import { ResumeEditorPage } from "./pages/resume-editor";
import { ResumesPage } from "./pages/resumes";
import { TemplatesPage } from "./pages/templates";

export function App() {
  return (
    <WorkplaceShell>
      <Routes>
        <Route index element={<DashboardPage />} />
        <Route path="profiles" element={<ProfilesPage />} />
        <Route path="profiles/replace" element={<ProfileReplacePage />} />
        <Route path="profiles/:id" element={<ProfileEditorPage />} />
        <Route path="resumes" element={<ResumesPage />} />
        <Route path="resumes/replace" element={<ProfileReplacePage />} />
        <Route path="resumes/new" element={<ResumeEditorPage />} />
        <Route path="resumes/:id" element={<ResumeEditorPage />} />
        <Route path="templates" element={<TemplatesPage />} />
        <Route path="account" element={<AccountPage />} />
        {/* Unknown paths go back to the dashboard */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </WorkplaceShell>
  );
}

export default App;
