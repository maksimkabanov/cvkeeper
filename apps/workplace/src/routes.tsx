import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Center, Loader } from "@mantine/core";
import { loadPage } from "./features/lazy-pages/load-page";
import { AccountPage } from "./pages/account";
import { ProfileReplacePage } from "./pages/profile-replace";
import { ProfilesPage } from "./pages/profiles";
import { ProfileEditorPage } from "./pages/profile-editor";
import { TemplatesPage } from "./pages/templates";

/** One chunk with all the admin pages, which only an admin downloads. */
const AdminRoutes = lazy(() => loadPage(() => import("./features/admin/admin-routes")));

/** The pages of the app. The server decides what an admin may see; `isAdmin` only keeps the pages out of sight. */
export function WorkplaceRoutes({ isAdmin }: { isAdmin: boolean }) {
  return (
    <Routes>
      <Route path="profiles" element={<ProfilesPage />} />
      <Route path="profiles/replace" element={<ProfileReplacePage />} />
      <Route path="profiles/:id" element={<ProfileEditorPage />} />
      <Route path="templates" element={<TemplatesPage />} />
      <Route path="account" element={<AccountPage />} />
      {/* The app starts with the profiles */}
      <Route index element={<Navigate to="/profiles" replace />} />
      {/* Unknown paths lead there too. For an admin the chunk decides, so that no address of its pages is named here,
          in what everyone downloads */}
      <Route
        path="*"
        element={
          isAdmin ? (
            <Suspense
              fallback={
                <Center py="xl">
                  <Loader />
                </Center>
              }
            >
              <AdminRoutes />
            </Suspense>
          ) : (
            <Navigate to="/profiles" replace />
          )
        }
      />
    </Routes>
  );
}
