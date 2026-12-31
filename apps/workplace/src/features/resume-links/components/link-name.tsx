import { useState } from "react";
import { Button, Group, Stack, Text, TextInput } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useMutation } from "@tanstack/react-query";
import { ResumeLinksService } from "@repo/api-client";
import { addressName } from "@repo/same-person";
import { statusOf } from "../../profile-data/api";
import { useProfileT } from "../../profile-data/i18n";
import { namedAddress, type ResumeLink } from "../api";

/** As the api allows. */
const MAX_LENGTH = 100;

/** A name for the address of a link, typed in any alphabet. Shows the address before it is saved. */
export function LinkName({
  link,
  handleName,
  onChange,
  onStale,
}: {
  link: ResumeLink;
  handleName: string;
  onChange: (link: ResumeLink) => void;
  onStale: () => void;
}) {
  const { tr } = useProfileT();
  const now = link.name ?? "";
  const [typed, setTyped] = useState(now);
  /** The name another link has. */
  const [taken, setTaken] = useState<string>();
  const name = addressName(typed);
  const unusable = typed.trim() !== "" && name === "";
  const changed = name !== now && !unusable;

  const { mutate: save, isPending: saving } = useMutation({
    mutationFn: () => ResumeLinksService.resumeLinksControllerUpdate(link.id, { name }),
    onSuccess: onChange,
    onError: (error) => {
      const status = statusOf(error);
      if (status === 409) return setTaken(name);
      // Deleted on another device
      if (status === 404) onStale();
      notifications.show({ color: "red", message: tr("share.changeFailed") });
    },
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (changed && !saving) save();
      }}
    >
      <Group gap="xs" align="flex-end">
        <TextInput
          label={tr("share.name.label")}
          description={tr(link.anonymous ? "share.name.anonymousHint" : "share.name.hint")}
          placeholder={tr("share.name.example")}
          name="link-name"
          autoComplete="off"
          maxLength={MAX_LENGTH}
          readOnly={saving}
          value={typed}
          onChange={({ currentTarget: { value } }) => setTyped(value)}
          error={unusable ? tr("share.name.unusable") : name !== "" && name === taken && tr("share.name.taken")}
          className="min-w-0 flex-[1_1_14rem]"
        />
        {changed && (
          <Button type="submit" loading={saving}>
            {tr("share.name.save")}
          </Button>
        )}
      </Group>
      <div role="status">
        {changed && (
          <Stack gap={4} mt="xs" className="wrap-anywhere">
            {name && <Text size="sm">{tr("share.name.address", { address: namedAddress(handleName, name) })}</Text>}
            {now && <Text size="sm">{tr("share.name.stops", { name: now })}</Text>}
          </Stack>
        )}
      </div>
    </form>
  );
}
