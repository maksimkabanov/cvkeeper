import { useState } from "react";
import { Button, Stack, Text, Title } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { Download } from "lucide-react";
import { AuthService } from "@repo/api-client";
import { useSaveFile } from "../downloads/save-file-context";
import { useProfileT } from "../profile-data/i18n";
import { collectMyData } from "./my-data";

/** Gives the user a file with all their profiles, as the privacy policy promises. */
export function DownloadMyData() {
  const { tr } = useProfileT();
  const { saveFile } = useSaveFile();
  const [loading, setLoading] = useState(false);

  const download = async () => {
    setLoading(true);
    try {
      const data = await collectMyData(await AuthService.authControllerMe());
      const text = `${JSON.stringify(data, null, 2)}\n`;
      saveFile({ name: "cvkeeper-data.json", blob: new Blob([text], { type: "application/json" }) });
    } catch {
      notifications.show({ color: "red", message: tr("account.data.failed") });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Stack gap="sm" align="flex-start">
      <Title order={2} size="h4">{tr("account.data.title")}</Title>
      <Text size="sm">{tr("account.data.description")}</Text>
      <Button variant="default" leftSection={<Download size={16} />} loading={loading} onClick={() => void download()}>
        {tr("account.data.download")}
      </Button>
    </Stack>
  );
}
