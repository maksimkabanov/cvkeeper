import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Center, Loader } from "@mantine/core";
import { WorkplaceShell } from "./components/workplace-shell";
import { AccountPage } from "./pages/account";
import { ProfileReplacePage } from "./pages/profile-replace";
import { ProfilesPage } from "./pages/profiles";
import { ProfileEditorPage } from "./pages/profile-editor";
import { ResumeEditorPage } from "./pages/resume-editor";
import { ResumesPage } from "./pages/resumes";
import { TemplatesPage } from "./pages/templates";

/** Only admins open it, so the others never download its code. */
const AdminUsersPage = lazy(() => import("./pages/admin-users"));

export function App() {
  return (
    <WorkplaceShell>
      <Routes>
        <Route path="profiles" element={<ProfilesPage />} />
        <Route path="profiles/replace" element={<ProfileReplacePage />} />
        <Route path="profiles/:id" element={<ProfileEditorPage />} />
        <Route path="resumes" element={<ResumesPage />} />
        <Route path="resumes/replace" element={<ProfileReplacePage />} />
        <Route path="resumes/new" element={<ResumeEditorPage />} />
        <Route path="resumes/:id" element={<ResumeEditorPage />} />
        <Route path="templates" element={<TemplatesPage />} />
        <Route path="account" element={<AccountPage />} />
        {/* No menu item: an admin opens it by its address */}
        <Route
          path="admin/users"
          element={
            <Suspense
              fallback={
                <Center py="xl">
                  <Loader />
                </Center>
              }
            >
              <AdminUsersPage />
            </Suspense>
          }
        />
        {/* The app starts with the profiles; unknown paths lead there too */}
        <Route path="*" element={<Navigate to="/profiles" replace />} />
      </Routes>
    </WorkplaceShell>
  );
}

export default App;
