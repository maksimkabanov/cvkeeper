import { WorkplaceShell } from "./components/workplace-shell";
import { DashboardPage } from "./pages/dashboard";
import { ProfilesPage } from "./pages/profiles";
import { ResumesPage } from "./pages/resumes";
import { TemplatesPage } from "./pages/templates";

import { useLocation } from "react-router-dom";
import { useTranslation } from "@repo/i18n";
import { getWorkspacePath } from "@repo/ui/lib/utils";

export function App() {
  const { pathname } = useLocation();
  const { locale } = useTranslation();

  const prefix = getWorkspacePath(locale, "");
  let relativePath = pathname.substring(prefix.length) || "/";

  if (!relativePath.startsWith("/")) {
    relativePath = `/${relativePath}`;
  }

  return (
    <WorkplaceShell>
      {relativePath === "/profiles" ? (
        <ProfilesPage />
      ) : relativePath === "/templates" ? (
        <TemplatesPage />
      ) : relativePath === "/resumes" ? (
        <ResumesPage />
      ) : (
        <DashboardPage />
      )}
    </WorkplaceShell>
  );
}

export default App;
