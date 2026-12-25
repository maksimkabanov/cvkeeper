import { useState } from "react";
import { Button, Group, Radio, Stack, Text } from "@mantine/core";
import { useProfileT } from "../profile-data/i18n";
import type { ProfileDataSummary } from "../profile-data/model/types";
import { Modal } from "../windows/windows";

/** What the employee may do with a profile of them. */
export type Sharing = Pick<ProfileDataSummary, "visibility" | "employeeAccess">;

const SHARINGS = {
  hidden: { visibility: "INTERNAL", employeeAccess: "READ" },
  reads: { visibility: "SHARED_WITH_EMPLOYEE", employeeAccess: "READ" },
  proposes: { visibility: "SHARED_WITH_EMPLOYEE", employeeAccess: "EDIT" },
} as const satisfies Record<string, Sharing>;
export type SharingName = keyof typeof SHARINGS;

export const sharingOf = ({ visibility, employeeAccess }: Sharing): SharingName =>
  visibility === "INTERNAL" ? "hidden" : employeeAccess === "EDIT" ? "proposes" : "reads";

/** Asks what the employee may do with the profile; mounted while it is open. */
export function ShareWithEmployee({
  name,
  sharing,
  hasAccount,
  onSave,
  onClose,
}: {
  name: string;
  sharing: Sharing;
  hasAccount: boolean;
  onSave: (sharing: Sharing) => void;
  onClose: () => void;
}) {
  const { tr } = useProfileT();
  const current = sharingOf(sharing);
  const [chosen, setChosen] = useState<SharingName>(current);
  return (
    <Modal opened onClose={onClose} title={tr("company.sharing.title", { name })} transitionProps={{ duration: 0 }}>
      <Stack gap="md" className="wrap-anywhere">
        <Radio.Group value={chosen} onChange={(value) => setChosen(value as SharingName)} aria-label={tr("company.sharing.title", { name })}>
          <Stack gap="sm">
            {(Object.keys(SHARINGS) as SharingName[]).map((value) => (
              <Radio
                key={value}
                value={value}
                label={tr(`company.sharing.${value}`)}
                description={tr(`company.sharing.${value}Text`)}
              />
            ))}
          </Stack>
        </Radio.Group>
        {!hasAccount && chosen !== "hidden" && <Text size="sm">{tr("company.sharing.noAccount")}</Text>}
        <Group justify="flex-end" gap="xs">
          <Button variant="default" onClick={onClose}>
            {tr("company.cancel")}
          </Button>
          <Button
            disabled={chosen === current}
            onClick={() => {
              onSave(SHARINGS[chosen]);
              onClose();
            }}
          >
            {tr("profiles.save")}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
