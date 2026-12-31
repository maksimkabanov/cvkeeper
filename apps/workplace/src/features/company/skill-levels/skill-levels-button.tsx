import { useState } from "react";
import { Badge, Button } from "@mantine/core";
import { Gauge } from "lucide-react";
import { useProfileT } from "../../profile-data/i18n";
import { useSkillProposals } from "./skill-levels-query";
import { SkillLevelsWindow } from "./skill-levels-window";

/** Opens the levels of an employee, for a manager with the number of those that wait; without `employee` the user's own. */
export function SkillLevelsButton({
  employee,
  size,
}: {
  employee?: { id: string; fullName: string };
  size: "xs" | "sm";
}) {
  const { tr } = useProfileT();
  const [opened, setOpened] = useState(false);
  const { data: proposals } = useSkillProposals();
  const count = proposals?.find(({ employeeId }) => employeeId === employee?.id)?.count;
  return (
    <>
      <Button
        variant="default"
        size={size}
        leftSection={<Gauge size={14} />}
        rightSection={
          count && (
            <Badge size="sm" circle={count < 10} aria-label={tr("company.skillLevels.waiting", { count })}>
              {count}
            </Badge>
          )
        }
        onClick={() => setOpened(true)}
        className="max-md:min-w-0 max-md:px-1.5 pointer-coarse:h-10"
      >
        {tr("company.skillLevels.open")}
      </Button>
      {opened && <SkillLevelsWindow employee={employee} onClose={() => setOpened(false)} />}
    </>
  );
}
