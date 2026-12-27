import type { ReactNode } from "react";
import { Button, Group, Menu, Text } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { ChevronUp } from "lucide-react";
import { useProfileT } from "../profile-data/i18n";

export type SelectionAction = {
  key: string;
  label: string;
  icon: ReactNode;
  /** How many of the selected it can be done with. */
  fits: number;
  /** How many it takes at once. */
  max?: number;
  danger?: boolean;
  onStart: () => void;
};

/** How many actions have a button of their own; the others are in a menu. */
const BUTTONS = { wide: 3, narrow: 1 };

/** How many items of a list are selected and what can be done with them, always in sight. */
export function SelectionBar({
  count,
  hidden,
  actions,
  busy = false,
  onClear,
  onCancel,
}: {
  count: number;
  /** How many of them a search or a filter hides. */
  hidden: number;
  actions: SelectionAction[];
  busy?: boolean;
  onClear: () => void;
  /** Left out where the boxes are always there. */
  onCancel?: () => void;
}) {
  const { tr } = useProfileT();
  const wide = useMediaQuery("(min-width: 64rem)", true, { getInitialValueInEffect: false });
  const shown = wide ? BUTTONS.wide : BUTTONS.narrow;
  // A menu with one action would only hide it
  const buttons = actions.length === shown + 1 && wide ? actions : actions.slice(0, shown);
  const others = actions.slice(buttons.length);

  const textOf = ({ label, fits, max = Infinity }: SelectionAction) => {
    if (count === 0) return label;
    if (fits > max) return `${label} · ${tr("lists.max", { max })}`;
    return fits < count ? `${label} · ${tr("lists.fits", { fits, count })}` : label;
  };
  const isOff = ({ fits, max = Infinity }: SelectionAction) => busy || fits === 0 || fits > max;

  return (
    // The feedback button has the corner, beside the lowest line
    <div className="sticky bottom-0 z-10 border-t border-border/60 bg-background py-3 lg:pr-14">
      <Group justify="space-between" gap="xs">
        <Group gap="xs">
          <Text size="sm" fw={500} role="status">
            {tr("lists.selected", { count })}
            {hidden > 0 && ` · ${tr("lists.hidden", { count: hidden })}`}
          </Text>
          {count > 0 && (
            <Button size="compact-sm" variant="subtle" disabled={busy} onClick={onClear} className="pointer-coarse:h-10">
              {tr("lists.clear")}
            </Button>
          )}
          {/* On phones the actions have a line of their own */}
          {!wide && onCancel && (
            <Button size="compact-sm" variant="subtle" disabled={busy} onClick={onCancel} className="pointer-coarse:h-10">
              {tr("profiles.cancel")}
            </Button>
          )}
        </Group>
        <Group gap="xs" className="max-lg:pr-14">
          {wide && onCancel && (
            <Button variant="default" onClick={onCancel} disabled={busy}>
              {tr("profiles.cancel")}
            </Button>
          )}
          {buttons.map((action, index) => (
            <Button
              key={action.key}
              variant={index === 0 ? "filled" : "light"}
              color={action.danger ? "red" : undefined}
              leftSection={action.icon}
              loading={busy && index === 0}
              disabled={isOff(action)}
              onClick={action.onStart}
            >
              {textOf(action)}
            </Button>
          ))}
          {others.length > 0 && (
            <Menu position="top-end" withinPortal shadow="md">
              <Menu.Target>
                <Button variant="light" disabled={busy || count === 0} rightSection={<ChevronUp size={16} />}>
                  {tr("lists.more")}
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                {others.map((action) => (
                  <Menu.Item
                    key={action.key}
                    color={action.danger ? "red" : undefined}
                    leftSection={action.icon}
                    disabled={isOff(action)}
                    onClick={action.onStart}
                  >
                    {textOf(action)}
                  </Menu.Item>
                ))}
              </Menu.Dropdown>
            </Menu>
          )}
        </Group>
      </Group>
    </div>
  );
}
