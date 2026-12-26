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

/** Asks what the employee may do with the profile, or each employee with theirs; mounted while it is open. */
export function ShareWithEmployee({
  title,
  sharing,
  note,
  onSave,
  onClose,
}: {
  title: string;
  /** As it is now; left out for many profiles. */
  sharing?: Sharing;
  /** What to know when they get to see it. */
  note?: string;
  onSave: (sharing: Sharing) => void;
  onClose: () => void;
}) {
  const { tr } = useProfileT();
  const current = sharing && sharingOf(sharing);
  const [chosen, setChosen] = useState<SharingName | undefined>(current);
  return (
    <Modal opened onClose={onClose} title={title} transitionProps={{ duration: 0 }}>
      <Stack gap="md" className="wrap-anywhere">
        <Radio.Group value={chosen ?? null} onChange={(value) => setChosen(value as SharingName)} aria-label={title}>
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
        {note && chosen !== "hidden" && <Text size="sm">{note}</Text>}
        <Group justify="flex-end" gap="xs">
          <Button variant="default" onClick={onClose}>
            {tr("company.cancel")}
          </Button>
          <Button
            disabled={!chosen || chosen === current}
            onClick={() => {
              if (!chosen) return;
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
