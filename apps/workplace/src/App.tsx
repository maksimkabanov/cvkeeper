import { lazy, Suspense } from "react";
import { Routes, Route, Navigate, Outlet } from "react-router-dom";
import { Center, Loader } from "@mantine/core";
import { WorkplaceShell } from "./components/workplace-shell";
import { SaveFileProvider } from "./features/downloads/components/save-file-provider";
import { PlanOfferProvider } from "./features/plans/components/plan-offer-provider";
import { ResumeLinksProvider } from "./features/resume-links/components/resume-links-provider";
import { PrintsProvider } from "./features/resumes/components/prints-provider";
import { AccountPage } from "./pages/account";
import { ProfileReplacePage } from "./pages/profile-replace";
import { ProfilesPage } from "./pages/profiles";
import { ProfileEditorPage } from "./pages/profile-editor";
import { ResumeEditorPage } from "./pages/resume-editor";
import { ResumesPage } from "./pages/resumes";
import { TemplatesPage } from "./pages/templates";

/** Only admins open them, so the others never download its code. */
const AdminUsersPage = lazy(() => import("./pages/admin-users"));
const AdminPlanRequestsPage = lazy(() => import("./pages/admin-plan-requests"));
const AdminFeedbackPage = lazy(() => import("./pages/admin-feedback"));

function AdminPages() {
  return (
    <Suspense
      fallback={
        <Center py="xl">
          <Loader />
        </Center>
      }
    >
      <Outlet />
    </Suspense>
  );
}

export function App() {
  return (
    <WorkplaceShell>
      <PlanOfferProvider>
        <SaveFileProvider>
          <PrintsProvider>
            <ResumeLinksProvider>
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
                {/* Their menu items are in `AdminNav`, which only an admin downloads */}
                <Route element={<AdminPages />}>
                  <Route path="admin/users" element={<AdminUsersPage />} />
                  <Route path="admin/plan-requests" element={<AdminPlanRequestsPage />} />
                  <Route path="admin/feedback" element={<AdminFeedbackPage />} />
                </Route>
                {/* The app starts with the profiles; unknown paths lead there too */}
                <Route path="*" element={<Navigate to="/profiles" replace />} />
              </Routes>
            </ResumeLinksProvider>
          </PrintsProvider>
        </SaveFileProvider>
      </PlanOfferProvider>
    </WorkplaceShell>
  );
}

export default App;
