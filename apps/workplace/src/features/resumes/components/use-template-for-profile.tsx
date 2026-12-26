import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, Button, Center, Loader, Stack, Text } from "@mantine/core";
import { ProfileDataService } from "@repo/api-client";
import type { NamedProfile } from "../../profile-data/components/profile-heading";
import { useProfileT } from "../../profile-data/i18n";
import { preferenceOf, setPreference } from "../../preferences/preferences";
import { Modal } from "../../windows/windows";
import { ProfilePicker } from "./profile-picker";

/**
 * Opens the page of a profile with a template on it, not saved yet: that of the only profile at once, else of the one
 * picked in a window.
 */
export function useTemplateForProfile() {
  const { tr } = useProfileT();
  const navigate = useNavigate();
  const [templateId, setTemplateId] = useState<string>();
  const [opened, setOpened] = useState(false);
  const [state, setState] = useState<"loading" | "empty" | "failed" | "many">("loading");
  const [picked, setPicked] = useState<NamedProfile>();

  const show = (profileId: string, template: string) =>
    navigate(`/profiles/${encodeURIComponent(profileId)}?view=page&template=${encodeURIComponent(template)}`);

  const open = async (template: string) => {
    setTemplateId(template);
    setPicked(undefined);
    setState("loading");
    setOpened(true);
    try {
      const { items } = await ProfileDataService.profileDataControllerFindPage(2);
      const [first] = items;
      if (first && items.length === 1) return show(first.id, template);
      // The first profile starts with it
      if (!first) setPreference("print", { ...preferenceOf("print"), templateId: template });
      setState(first ? "many" : "empty");
    } catch {
      setState("failed");
    }
  };

  const dialog = (
    <Modal
      opened={opened}
      onClose={() => setOpened(false)}
      title={tr("templates.use")}
      closeButtonProps={{ "aria-label": tr("print.close") }}
    >
      {state === "loading" ? (
        <Center py="md">
          <Loader />
        </Center>
      ) : state === "failed" ? (
        <Alert color="red" title={tr("resumeEditor.profileFailed")}>
          <Button size="xs" variant="light" color="red" onClick={() => templateId && void open(templateId)}>
            {tr("templates.retry")}
          </Button>
        </Alert>
      ) : state === "empty" ? (
        <Alert color="yellow" title={tr("resumeEditor.noProfiles")}>
          <Text size="sm">{tr("resumeEditor.noProfilesText")}</Text>
          <Button size="xs" variant="light" mt="sm" onClick={() => navigate("/profiles")}>
            {tr("resumeEditor.toProfiles")}
          </Button>
        </Alert>
      ) : (
        <Stack gap="md">
          <ProfilePicker value={picked} onChange={setPicked} />
          <Button
            disabled={!picked}
            onClick={() => picked && templateId && show(picked.id, templateId)}
            className="self-start"
          >
            {tr("templates.openProfile")}
          </Button>
        </Stack>
      )}
    </Modal>
  );

  return { open: (template: string) => void open(template), dialog };
}
