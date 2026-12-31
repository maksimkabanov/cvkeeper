import { useState } from "react";
import { Button, Group, Title } from "@mantine/core";
import { LoadFailed } from "../../../components/load-failed";
import { useProfileT } from "../../profile-data/i18n";
import { useSkillProposals } from "./skill-levels-query";
import { SkillLevelsWindow } from "./skill-levels-window";

/** Employees whose levels wait for a manager: nobody would open every profile to look for them. */
export function SkillProposalsSection() {
  const { tr } = useProfileT();
  const { data: proposals, isError, refetch } = useSkillProposals();
  const [opened, setOpened] = useState<{ id: string; fullName: string }>();

  if (!proposals) {
    return isError ? <LoadFailed title={tr("company.skillLevels.loadFailed")} onRetry={() => void refetch()} /> : null;
  }
  return (
    <>
      {proposals.length > 0 && (
        <section>
          <Title order={2} size="h4" mb="sm">
            {tr("company.skillLevels.listTitle")}
          </Title>
          <Group gap="xs">
            {proposals.map(({ employeeId: id, fullName, count }) => (
              <Button
                key={id}
                variant="default"
                className="max-w-full pointer-coarse:h-10"
                onClick={() => setOpened({ id, fullName })}
              >
                {fullName} · {count}
              </Button>
            ))}
          </Group>
        </section>
      )}
      {/* Apart: the last decision empties the section, and the window must stay */}
      {opened && <SkillLevelsWindow employee={opened} onClose={() => setOpened(undefined)} />}
    </>
  );
}
