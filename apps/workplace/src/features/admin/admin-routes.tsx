import { Link, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { Button, Stack } from "@mantine/core";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "@repo/i18n";
import AdminPage from "../../pages/admin";
import { ADMIN_SECTIONS } from "./admin-sections";

function SectionLayout() {
  const { t } = useTranslation();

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
        {t("admin.menu")}
      </Button>
      <Outlet />
    </Stack>
  );
}

/** Everything under `/admin`. Import it only lazily, for an admin (see `WorkplaceRoutes`). */
export default function AdminRoutes() {
  return (
    <Routes>
      <Route index element={<AdminPage />} />
      <Route element={<SectionLayout />}>
        {ADMIN_SECTIONS.map(({ path, Page }) => (
          <Route key={path} path={path} element={<Page />} />
        ))}
      </Route>
      <Route path="*" element={<Navigate to="/profiles" replace />} />
    </Routes>
  );
}
