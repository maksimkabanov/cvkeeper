import { Button } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { Download } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { AuthService } from "@repo/api-client";
import { useSaveFile } from "../downloads/save-file-context";
import { useProfileT } from "../profile-data/i18n";
import { collectMyData } from "./my-data";
import { SettingRow } from "./setting-row";

/** Gives the user a file with all their profiles, as the privacy policy promises. */
export function DownloadMyData() {
  const { tr } = useProfileT();
  const { saveFile } = useSaveFile();

  const { mutate: download, isPending: loading } = useMutation({
    mutationFn: async () => collectMyData(await AuthService.authControllerMe()),
    onSuccess: (data) => {
      const text = `${JSON.stringify(data, null, 2)}\n`;
      saveFile({ name: "cvkeeper-data.json", blob: new Blob([text], { type: "application/json" }) });
    },
    onError: () => notifications.show({ color: "red", message: tr("account.data.failed") }),
  });

  return (
    <SettingRow
      title={tr("account.data.title")}
      action={
        <Button variant="default" leftSection={<Download size={16} />} loading={loading} onClick={() => download()}>
          {tr("account.data.download")}
        </Button>
      }
    >
      {tr("account.data.description")}
    </SettingRow>
  );
}
