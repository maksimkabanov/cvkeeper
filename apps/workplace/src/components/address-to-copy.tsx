import type { ReactNode } from "react";
import { Button, Group, TextInput } from "@mantine/core";
import { useClipboard } from "@mantine/hooks";
import { Check, Copy } from "lucide-react";
import { useProfileT } from "../features/profile-data/i18n";

/** The address of a page made for others, to be copied; `children` are more buttons next to it. */
export function AddressToCopy({ address, children }: { address: string; children?: ReactNode }) {
  const { tr } = useProfileT();
  const clipboard = useClipboard();

  return (
    <Group gap="xs" align="flex-end">
      <TextInput
        label={tr("share.address")}
        value={address}
        readOnly
        onFocus={(event) => event.currentTarget.select()}
        className="min-w-0 flex-[1_1_14rem]"
      />
      <Button
        leftSection={clipboard.copied ? <Check size={16} /> : <Copy size={16} />}
        onClick={() => clipboard.copy(address)}
      >
        {tr(clipboard.copied ? "share.copied" : "share.copy")}
      </Button>
      {children}
    </Group>
  );
}
