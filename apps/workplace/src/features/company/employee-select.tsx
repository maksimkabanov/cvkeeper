import { Text, type SelectProps } from "@mantine/core";
import { useQueryClient } from "@tanstack/react-query";
import { EmployeesService } from "@repo/api-client";
import { PagedSelect } from "../lists/paged-select";
import { useProfileT } from "../profile-data/i18n";
import { employeeQuery, useEmployee } from "./employee-queries";
import type { Employee } from "./use-company";

type Choice = Pick<Employee, "id" | "fullName"> & Partial<Pick<Employee, "email">>;

type Props = Omit<SelectProps, "value" | "onChange" | "data" | "filter" | "renderOption"> & {
  /** Null for nobody. */
  value: string | null;
  onChange: (employeeId: string | null) => void;
  /** Employees the caller has already, so that nobody asks for the chosen one again. */
  known?: Choice[];
};

const PAGE = 50;

/** Chooses one of the employees of the company, or nobody, which the placeholder names. */
export function EmployeeSelect({ value, onChange, placeholder, known, ...props }: Props) {
  const { tr } = useProfileT();
  const client = useQueryClient();
  const given = known?.find(({ id }) => id === value);
  const asked = useEmployee(given ? null : value);
  // Somebody is chosen though their name is not known, or never comes: the field must not say "nobody"
  const unnamed = value !== null && asked !== null ? { id: value, fullName: "…" } : undefined;
  const nobody = placeholder ?? tr("company.employees.nobody");

  return (
    <PagedSelect<Choice>
      {...props}
      placeholder={nobody}
      nobody={nobody}
      value={given ?? asked ?? unnamed}
      onChange={(employee) => {
        // The field names them at once
        if (employee && "hasAccount" in employee) client.setQueryData(employeeQuery(employee.id).queryKey, employee as Employee);
        onChange(employee?.id ?? null);
      }}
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
      fetchPage={(search, cursor, signal) => EmployeesService.employeesControllerFindPage(PAGE, cursor, search, undefined, signal)}
      openOnFocus={false}
      notFound={tr("company.employees.notFound")}
    />
  );
}
