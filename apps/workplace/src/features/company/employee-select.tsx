import { Text, type SelectProps } from "@mantine/core";
import { EmployeesService } from "@repo/api-client";
import { PagedSelect } from "../lists/paged-select";
import { useProfileT } from "../profile-data/i18n";
import { useCompany, type Employee } from "./use-company";

type Props = Omit<SelectProps, "value" | "onChange" | "data" | "filter" | "renderOption"> & {
  /** Null for nobody. */
  value: string | null;
  onChange: (employeeId: string | null) => void;
};

const PAGE = 50;

/** Chooses one of the employees of the company, or nobody, which the placeholder names. */
export function EmployeeSelect({ value, onChange, placeholder, ...props }: Props) {
  const { tr } = useProfileT();
  const { employees } = useCompany();
  const nobody = placeholder ?? tr("company.employees.nobody");

  return (
    <PagedSelect<Employee>
      {...props}
      placeholder={nobody}
      nobody={nobody}
      value={employees?.items.find(({ id }) => id === value)}
      onChange={(employee) => onChange(employee?.id ?? null)}
      labelOf={({ fullName }) => fullName}
      // The email tells namesakes apart
      renderItem={({ fullName, email }) => (
        <div className="min-w-0">
          <Text size="sm" className="wrap-anywhere">
            {fullName}
          </Text>
          {email && (
            <Text size="xs" c="dimmed" className="wrap-anywhere">
              {email}
            </Text>
          )}
        </div>
      )}
      keyOf={(search) => ["company", "employees", "found", { search }]}
      fetchPage={(search, cursor, signal) => EmployeesService.employeesControllerFindPage(PAGE, cursor, search, signal)}
      openOnFocus={false}
      notFound={tr("company.employees.notFound")}
    />
  );
}
