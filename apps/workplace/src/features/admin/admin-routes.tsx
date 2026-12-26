import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ADMIN_SECTIONS } from "./admin-sections";
import { AdminShell } from "./admin-shell";

/** Keeps the state of the address, by which the switch takes the focus back. */
function FirstSection() {
  return <Navigate to={`/admin/${ADMIN_SECTIONS[0].path}`} state={useLocation().state} replace />;
}

/**
 * Everything under `/admin`, and what the app does with an unknown address. Import it only lazily, for an admin (see
 * `WorkplaceRoutes`).
 */
export default function AdminRoutes() {
  return (
    <Routes>
      <Route path="admin">
        <Route element={<AdminShell />}>
          {ADMIN_SECTIONS.map(({ path, Page }) => (
            <Route key={path} path={path} element={<Page />} />
          ))}
        </Route>
        {/* Outside of the shell, or it would load its counts twice */}
        <Route index element={<FirstSection />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/profiles" replace />} />
    </Routes>
  );
}
