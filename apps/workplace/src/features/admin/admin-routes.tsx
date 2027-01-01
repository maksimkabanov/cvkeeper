import type { ReactElement } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router";
import { NotFoundPage } from "../../pages/not-found";
import { ADMIN_SECTIONS } from "./admin-sections";
import { AdminShell } from "./admin-shell";

/** Keeps the state of the address, by which the switch takes the focus back. */
function FirstSection() {
  return <Navigate to={`/admin/${ADMIN_SECTIONS[0].path}`} state={useLocation().state} replace />;
}

/**
 * Everything under `/admin`, and what the app does with an unknown address. Import it only lazily, for an admin (see
 * `WorkplaceRoutes`). `shell` has the menu of the user, for an address that is not of the admin.
 */
export default function AdminRoutes({ shell }: { shell: ReactElement }) {
  return (
    <Routes>
      <Route path="admin">
        <Route element={<AdminShell />}>
          {ADMIN_SECTIONS.map(({ path, Page }) => (
            <Route key={path} path={path} element={<Page />} />
          ))}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        {/* Outside of the shell, or it would load its counts twice */}
        <Route index element={<FirstSection />} />
      </Route>
      <Route element={shell}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
