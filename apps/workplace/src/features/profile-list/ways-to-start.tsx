import type { ReactNode } from "react";
import { Loader, SimpleGrid, Text, UnstyledButton } from "@mantine/core";
import { Plus } from "lucide-react";
import { PickFile } from "../../components/pick-file";
import type { usePdfImport } from "../profile-data/components/pdf-import";
import { useProfileT } from "../profile-data/i18n";
import { useJsonTools } from "../profile-json/use-json-tools";

/** One way to make the first profile, in the panel of an empty list. */
function StartOption({
  icon,
  title,
  text,
  loading = false,
  onClick,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  loading?: boolean;
  onClick: () => void;
}) {
  return (
    <UnstyledButton
      onClick={onClick}
      disabled={loading}
      className="flex h-full items-start gap-3 rounded-xl border border-border p-4 text-left transition-colors hover:bg-muted"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {loading ? <Loader size={16} /> : icon}
      </span>
      <span className="min-w-0">
        <Text span display="block" fw={600}>
          {title}
        </Text>
        <Text span display="block" size="sm" c="dimmed">
          {text}
        </Text>
      </span>
    </UnstyledButton>
  );
}

/** The ways to make the first profile. */
export function WaysToStart({
  pdf,
  starting,
  onBlank,
  onJson,
}: {
  pdf: ReturnType<typeof usePdfImport>["action"] | undefined;
  /** A blank one is being made. */
  starting: boolean;
  onBlank: () => void;
  onJson: (file: File) => Promise<void>;
}) {
  const { tr, locale } = useProfileT();
  const jsonTools = useJsonTools();
  const jsonText = jsonTools?.jsonTexts(locale);

  return (
    <SimpleGrid cols={{ base: 1, md: 1 + (jsonTools ? 1 : 0) + (pdf ? 1 : 0) }} spacing="md">
      {pdf && (
        <StartOption
          icon={pdf.icon}
          // Also tells how a reading goes
          title={pdf.label}
          text={tr(`profiles.start.pdf.${pdf.ready ? "readyText" : "text"}`)}
          loading={pdf.loading}
          onClick={pdf.open}
        />
      )}
      <StartOption
        icon={<Plus size={18} />}
        title={tr("profiles.start.blank.title")}
        text={tr("profiles.start.blank.text")}
        loading={starting}
        onClick={onBlank}
      />
      {jsonTools && jsonText && (
        <PickFile onPick={onJson} accept={jsonTools.JSON_FILES}>
          {(props) => (
            <StartOption
              {...props}
              icon={<jsonTools.JsonIcon size={18} />}
              title={jsonText("menu.start")}
              text={jsonText("menu.startText")}
            />
          )}
        </PickFile>
      )}
    </SimpleGrid>
  );
}
