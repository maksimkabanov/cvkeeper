import { Link, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { Button, Stack } from "@mantine/core";
import { ArrowLeft } from "lucide-react";
import AdminPage from "../../pages/admin";
import { ADMIN_SECTIONS } from "./admin-sections";
import { useAdminT } from "./i18n";

function SectionLayout() {
  const { tr } = useAdminT();

  return (
    <Stack gap="sm">
      <Button
        component={Link}
        to="/admin"
        variant="subtle"
        color="gray"
        w="fit-content"
        ml={-12}
        px={12}
        leftSection={<ArrowLeft size={18} />}
      >
        {tr("admin.menu")}
      </Button>
      <Outlet />
    </Stack>
  );
}

/**
 * Everything under `/admin`, and what the app does with an unknown address. Import it only lazily, for an admin (see
 * `WorkplaceRoutes`).
 */
export default function AdminRoutes() {
  return (
    <Routes>
      <Route path="admin">
        <Route index element={<AdminPage />} />
        <Route element={<SectionLayout />}>
          {ADMIN_SECTIONS.map(({ path, Page }) => (
            <Route key={path} path={path} element={<Page />} />
          ))}
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/profiles" replace />} />
    </Routes>
  );
}
