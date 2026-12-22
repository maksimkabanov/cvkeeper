import { useCallback, useMemo, useState, type ReactNode } from "react";
import { Button, Modal, Stack, Text } from "@mantine/core";
import { useClipboard } from "@mantine/hooks";
import { Check, Copy, ExternalLink, Share } from "lucide-react";
import { useProfileT } from "../../profile-data/i18n";
import { downloadBlob } from "../download-blob";
import { handoverOf, isFileGone, isShareCancelled, shareOf, type ReadyFile } from "../model/handover";
import { isInAppBrowser } from "../model/in-app-browser";
import { FileContext } from "../save-file-context";

/** Above the dialog that prints. */
const Z_INDEX = 300;

/**
 * Saves files for any page (`useSaveFile`). In a browser inside an app, which
 * cannot download them, it shows a window with what works there. The share menu
 * needs a tap of its own: the one that asked for the file is too old by the
 * time a print is ready.
 */
export function SaveFileProvider({ children }: { children: ReactNode }) {
  const { tr } = useProfileT();
  const [opened, setOpened] = useState(false);
  const [handing, setHanding] = useState(false);
  /** Stays while the window closes, so its content does not change on the way. */
  const [ready, setReady] = useState<{ file: ReadyFile; key: number }>();

  const saveFile = useCallback((file: ReadyFile) => {
    if (!isInAppBrowser(navigator.userAgent)) {
      downloadBlob(file.name, file.blob);
      return;
    }
    setReady((last) => ({ file, key: (last?.key ?? 0) + 1 }));
    setOpened(true);
    setHanding(true);
  }, []);
  const close = () => {
    setOpened(false);
    // Later than the key press that closes it: a dialog under it hears the same Escape
    setTimeout(() => setHanding(false));
  };
  const context = useMemo(() => ({ saveFile, handing }), [saveFile, handing]);

  return (
    <FileContext.Provider value={context}>
      {children}
      <Modal
        opened={opened}
        onClose={close}
        title={tr("saveFile.title")}
        zIndex={Z_INDEX}
        // The file may have cost a print: a stray tap must not lose it
        closeOnClickOutside={false}
        closeButtonProps={{ "aria-label": tr("saveFile.close") }}
      >
        {ready && <Handover key={ready.key} file={ready.file} onDone={close} />}
      </Modal>
    </FileContext.Provider>
  );
}

function Handover({ file, onDone }: { file: ReadyFile; onDone: () => void }) {
  const { tr } = useProfileT();
  // An app may offer the menu and then refuse to open it
  const [shareFailed, setShareFailed] = useState(false);
  const [openProblem, setOpenProblem] = useState<"openFailed" | "openGone">();
  const [busy, setBusy] = useState(false);
  const clipboard = useClipboard();
  const address = window.location.href;
  const way = handoverOf(file, shareFailed ? {} : navigator);

  const share = async () => {
    setBusy(true);
    try {
      await navigator.share(shareOf(file));
      onDone();
    } catch (error) {
      if (!isShareCancelled(error)) setShareFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const open = async () => {
    setBusy(true);
    setOpenProblem(undefined);
    try {
      await file.open?.();
    } catch (error) {
      setOpenProblem(isFileGone(error) ? "openGone" : "openFailed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Stack gap="md">
      <Text size="sm" className="break-words">
        {file.name}
      </Text>
      {way === "share" && (
        <Button leftSection={<Share size={16} />} onClick={() => void share()} disabled={busy}>
          {tr("saveFile.share")}
        </Button>
      )}
      {way === "open" && (
        <Button leftSection={<ExternalLink size={16} />} onClick={() => void open()} loading={busy}>
          {tr("saveFile.open")}
        </Button>
      )}
      {openProblem && (
        <Text size="sm" c="red" role="alert">
          {tr(`saveFile.${openProblem}`)}
        </Text>
      )}
      <Text size="sm" c="dimmed">
        {tr(way === "none" ? "saveFile.onlyBrowser" : "saveFile.otherwise")}
      </Text>
      <Button
        variant="default"
        leftSection={clipboard.copied ? <Check size={16} /> : <Copy size={16} />}
        onClick={() => clipboard.copy(address)}
      >
        {tr(clipboard.copied ? "saveFile.copied" : "saveFile.copy")}
      </Button>
      {/* The app may keep the clipboard to itself: then it is copied by hand */}
      {clipboard.error && (
        <Text size="sm" className="break-all select-all">
          {address}
        </Text>
      )}
    </Stack>
  );
}
