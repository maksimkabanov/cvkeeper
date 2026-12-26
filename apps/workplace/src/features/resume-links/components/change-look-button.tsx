import { useState } from "react";
import { Button } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { SlidersHorizontal } from "lucide-react";
import { useProfileT } from "../../profile-data/i18n";
import type { LinkOptions, Look } from "../api";

/** Opens the choice of a template and its settings for a link. */
export function ChangeLookButton({
  disabled,
  ...props
}: {
  profileId: string;
  options: LinkOptions;
  look: Look;
  follows: boolean;
  onApply: (look: Look) => void;
  disabled?: boolean;
}) {
  const { tr } = useProfileT();
  /** Loaded on demand: the links are a part of the main bundle, the templates and the preview are not. */
  const [dialog, setDialog] = useState<typeof import("./link-look-dialog")>();
  const [opened, setOpened] = useState(false);
  const [loading, setLoading] = useState(false);

  const open = async () => {
    setLoading(true);
    try {
      setDialog(await import("./link-look-dialog"));
      setOpened(true);
    } catch {
      notifications.show({ color: "red", message: tr("templates.loadFailed") });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button
        size="xs"
        variant="light"
        className="pointer-coarse:min-h-10"
        leftSection={<SlidersHorizontal size={14} />}
        disabled={disabled}
        loading={loading}
        onClick={() => void open()}
      >
        {tr("print.changeLook")}
      </Button>
      {dialog && <dialog.LinkLookDialog {...props} opened={opened} onClose={() => setOpened(false)} />}
    </>
  );
}
