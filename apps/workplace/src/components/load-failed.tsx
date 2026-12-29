import { Alert, Button, type AlertProps } from "@mantine/core";
import { useProfileT } from "../features/profile-data/i18n";

/** In place of what could not be loaded, with a button to try again. */
export function LoadFailed({
  title,
  onRetry,
  ...props
}: { title: string; onRetry: () => void } & Pick<AlertProps, "maw">) {
  const { tr } = useProfileT();
  return (
    <Alert color="red" title={title} {...props}>
      <Button size="xs" variant="light" color="red" onClick={onRetry}>
        {tr("lists.retry")}
      </Button>
    </Alert>
  );
}
