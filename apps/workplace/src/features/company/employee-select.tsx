import { Select, Text, type SelectProps } from "@mantine/core";
import { useProfileT } from "../profile-data/i18n";
import { findEmployees } from "./employees";
import { useCompany } from "./use-company";

type Props = Omit<SelectProps, "value" | "onChange" | "data"> & {
  /** Null for nobody. */
  value: string | null;
  onChange: (employeeId: string | null) => void;
};

/** The option for nobody: Mantine's button that clears a field is out of reach of the keyboard. */
const NOBODY = "";

/** Chooses one of the employees of the company, or nobody, which the placeholder names. */
export function EmployeeSelect({ value, onChange, placeholder, ...props }: Props) {
  const { tr } = useProfileT();
  const nobody = placeholder ?? tr("company.employees.nobody");
  const { employees } = useCompany();
  const items = employees?.items ?? [];
  const byId = new Map(items.map((employee) => [employee.id, employee]));

  return (
    <Select
      placeholder={nobody}
      data={[
        ...(value === null ? [] : [{ value: NOBODY, label: nobody }]),
        ...items.map(({ id, fullName }) => ({ value: id, label: fullName })),
      ]}
      value={value}
      onChange={(chosen) => onChange(chosen || null)}
      allowDeselect={false}
      searchable
      openOnFocus={false}
      filter={({ options, search }) => {
        // The field holds the name of the chosen one: that is no search
        if (!search.trim() || (value !== null && search === byId.get(value)?.fullName)) return options;
        const found = new Set(findEmployees(items, search).map(({ id }) => id));
        return options.filter((option) => "value" in option && found.has(option.value));
      }}
      nothingFoundMessage={tr("company.employees.notFound")}
      // The email tells namesakes apart
      renderOption={({ option }) => (
        <div className="min-w-0">
          <Text size="sm" c={option.value === NOBODY ? "dimmed" : undefined} className="wrap-anywhere">
            {option.label}
          </Text>
          {byId.get(option.value)?.email && (
            <Text size="xs" c="dimmed" className="wrap-anywhere">{byId.get(option.value)?.email}</Text>
          )}
        </div>
      )}
      {...props}
    />
  );
}
