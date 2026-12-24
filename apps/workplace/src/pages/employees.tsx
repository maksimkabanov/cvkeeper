import { Navigate } from "react-router-dom";
import { Alert, Button, Center, Loader } from "@mantine/core";
import { EmployeeList } from "../features/company/employee-list";
import { useCompany } from "../features/company/use-company";
import { useProfileT } from "../features/profile-data/i18n";

/** The employees of a company, for its managers. For the others it acts as an unknown address. */
export function EmployeesPage() {
  const { tr } = useProfileT();
  const { manages, checking, reload } = useCompany();
  if (manages) return <EmployeeList />;
  if (checking === "done") return <Navigate to="/profiles" replace />;
  return checking === "loading" ? (
    <Center py="xl">
      <Loader />
    </Center>
  ) : (
    <Alert color="red" title={tr("profiles.errorGeneric")} maw={600}>
      <Button size="xs" variant="light" color="red" onClick={reload}>
        {tr("profiles.retry")}
      </Button>
    </Alert>
  );
}
