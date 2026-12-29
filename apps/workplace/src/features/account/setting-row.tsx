import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, Stack, Text, Title } from "@mantine/core";

type Props = {
  title: string;
  /** 3 for a row of a section that has a title of its own. */
  order?: 2 | 3;
  children?: ReactNode;
  action?: ReactNode;
};

/** A setting with what it is now and its control beside it, or below where there is no room. */
export function SettingRow({ title, order = 2, children, action }: Props) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <Stack gap={4} className="min-w-0 flex-[1_1_16rem]">
        <Title order={order} size={order === 2 ? "h4" : "h5"}>{title}</Title>
        {children && <Text component="div" size="sm" className="break-words">{children}</Text>}
      </Stack>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/**
 * A way to sign in, whose form opens in place of the row. The form is mounted only while open, so nothing typed is kept,
 * and puts the focus into its first field itself. Closed, it gives the focus back to the button.
 */
export function SignInRow({
  title,
  value,
  open,
  form,
}: {
  title: string;
  value: ReactNode;
  /** The text of the button; without it there is nothing to change. */
  open?: string;
  form?: (close: () => void) => ReactNode;
}) {
  const [opened, setOpened] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const wasOpened = useRef(false);
  useEffect(() => {
    if (wasOpened.current && !opened) button.current?.focus();
    wasOpened.current = opened;
  }, [opened]);

  if (opened && form) {
    return (
      <Stack gap="sm">
        <Title order={3} size="h5">{title}</Title>
        {form(() => setOpened(false))}
      </Stack>
    );
  }
  return (
    <SettingRow
      title={title}
      order={3}
      action={
        open && (
          <Button ref={button} variant="default" onClick={() => setOpened(true)}>
            {open}
          </Button>
        )
      }
    >
      {value}
    </SettingRow>
  );
}
