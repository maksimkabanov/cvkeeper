import { useCallback, useMemo, useState, type ReactNode } from "react";
import { Button, Group, Stack, Text } from "@mantine/core";
import { Link } from "react-router-dom";
import { useProfileT } from "../profile-data/i18n";
import { Modal } from "../windows/windows";
import { LimitContext, type NameRefusal } from "./name-limit-context";

/** Above the dialogs the limit may be reached in, such as the one that prints. */
const Z_INDEX = 300;

/** Holds the window about the limit of different names, which any page opens with `useNameLimit`. */
export function NameLimitProvider({ children }: { children: ReactNode }) {
  const { tr } = useProfileT();
  const [opened, setOpened] = useState(false);
  /** Stays while the window closes, so its text does not change on the way. */
  const [told, setTold] = useState<{ limit: number; refusal: NameRefusal }>({ limit: 0, refusal: "save" });

  const tellNameLimit = useCallback(
    (limit: number, refusal: NameRefusal) => {
      setTold({ limit, refusal });
      setOpened(true);
      return tr(`nameLimit.${refusal}`, { limit });
    },
    [tr],
  );
  const context = useMemo(() => ({ tellNameLimit }), [tellNameLimit]);
  const close = () => setOpened(false);

  return (
    <LimitContext.Provider value={context}>
      {children}
      <Modal
        opened={opened}
        onClose={close}
        title={tr("nameLimit.title")}
        zIndex={Z_INDEX}
        closeButtonProps={{ "aria-label": tr("nameLimit.close") }}
      >
        <Stack gap="md">
          <Text size="sm">{tr(`nameLimit.${told.refusal}`, { limit: told.limit })}</Text>
          <Text size="sm">{tr("nameLimit.company")}</Text>
          <Group justify="flex-end">
            <Button variant="default" component={Link} to="/account" onClick={close}>
              {tr("nameLimit.account")}
            </Button>
            <Button onClick={close} data-autofocus>
              {tr("nameLimit.close")}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </LimitContext.Provider>
  );
}
