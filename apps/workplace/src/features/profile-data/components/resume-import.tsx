import { useCallback, type ReactNode } from "react";
import { Code, List, ScrollArea, Stack, Text, Title } from "@mantine/core";
import { modals } from "@mantine/modals";
import type { Repair } from "../model/repair";
import { foldPaths, parseResumeFile, type ImportedDocument } from "../model/transfer";
import type { JsonResume } from "../model/types";
import { useProfileT } from "../i18n";

/** Long values are cut in the report, so one cannot fill the dialog. */
const quote = (value: string) =>
  `“${value.length > 60 ? `${value.slice(0, 60)}…` : value}”`;

function PathList({ items }: { items: { path: string; text?: string }[] }) {
  return (
    <ScrollArea.Autosize mah={220}>
      <List size="sm" spacing={4}>
        {items.map((item, index) => (
          <List.Item key={`${item.path}-${index}`}>
            <Code>{item.path || "/"}</Code>
            {item.text && <Text span size="sm"> — {item.text}</Text>}
          </List.Item>
        ))}
      </List>
    </ScrollArea.Autosize>
  );
}

function ReportGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack gap={6}>
      <Title order={3} size="h6">{title}</Title>
      {children}
    </Stack>
  );
}

/**
 * Tells what had to be fixed or left out of an imported document, if
 * anything. Call it once no other dialog is open.
 */
export function useImportReport() {
  const { tr, issueText } = useProfileT();

  const repairText = useCallback(
    (repair: Repair) => {
      switch (repair.kind) {
        case "fixed":
          return `${quote(repair.from)} → ${quote(repair.to)}`;
        case "yearOnly":
          return tr("profileEditor.import.yearOnly", {
            from: quote(repair.from),
            to: quote(repair.to),
          });
        case "truncated":
          return tr("profileEditor.import.truncated", { limit: repair.limit });
        case "limited":
          return tr("profileEditor.import.limited", { limit: repair.limit });
        case "renamed":
          return tr("profileEditor.import.renamed", { to: repair.to });
        case "dropped":
          return [repair.from !== undefined && quote(repair.from), issueText(repair)]
            .filter(Boolean)
            .join(" — ");
      }
    },
    [tr, issueText],
  );

  return useCallback(
    (result: ImportedDocument) => {
      const fixed = result.repairs.filter((repair) => repair.kind !== "dropped");
      const dropped = result.repairs.filter((repair) => repair.kind === "dropped");
      const removed = foldPaths(result.removed);

      if (fixed.length + dropped.length + removed.length + result.linked === 0) return;
      const toItem = (repair: Repair) => ({ path: repair.path, text: repairText(repair) });
      modals.open({
        title: tr("profileEditor.import.reportTitle"),
        size: "lg",
        children: (
          <Stack gap="md">
            <Text size="sm">{tr("profileEditor.import.reportText")}</Text>
            {fixed.length > 0 && (
              <ReportGroup title={tr("profileEditor.import.fixedTitle", { count: fixed.length })}>
                <PathList items={fixed.map(toItem)} />
              </ReportGroup>
            )}
            {dropped.length > 0 && (
              <ReportGroup
                title={tr("profileEditor.import.droppedTitle", { count: dropped.length })}
              >
                <PathList items={dropped.map(toItem)} />
              </ReportGroup>
            )}
            {result.linked > 0 && (
              <ReportGroup title={tr("profileEditor.import.linkedTitle", { count: result.linked })}>
                <Text size="xs" c="dimmed">
                  {tr("profileEditor.import.linkedText")}
                </Text>
              </ReportGroup>
            )}
            {removed.length > 0 && (
              <ReportGroup
                title={tr("profileEditor.import.removedTitle", {
                  count: result.removed.length,
                })}
              >
                <Text size="xs" c="dimmed">
                  {tr("profileEditor.import.removedText")}
                </Text>
                <PathList
                  items={removed.map(({ path, count }) => ({
                    path,
                    text: count > 1 ? `×${count}` : undefined,
                  }))}
                />
              </ReportGroup>
            )}
          </Stack>
        ),
      });
    },
    [tr, repairText],
  );
}

/**
 * Reads a JSON Resume file chosen by the user. A file that is not JSON is
 * refused; otherwise `showReport` shows the report of `useImportReport`.
 * Resolves to `null` when nothing can be imported.
 */
export function useResumeImport() {
  const { tr } = useProfileT();
  const showReport = useImportReport();

  return useCallback(
    async (file: File): Promise<{ content: JsonResume; showReport: () => void } | null> => {
      const result = parseResumeFile(await file.text());
      if (result.status !== "ok") {
        modals.open({
          title: tr("profileEditor.import.failedTitle"),
          children: <Text size="sm">{tr(`profileEditor.import.${result.status}`)}</Text>,
        });
        return null;
      }
      return { content: result.content, showReport: () => showReport(result) };
    },
    [tr, showReport],
  );
}
