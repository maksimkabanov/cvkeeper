import { useCallback } from "react";
import { Code, List, ScrollArea, Stack, Text } from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { parseResumeFile, titleForImport } from "../model/transfer";
import type { JsonResume } from "../model/types";
import { useProfileT } from "../i18n";

const SHOWN = 12;

function PathList({ items }: { items: { path: string; text?: string }[] }) {
  return (
    <ScrollArea.Autosize mah={280}>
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

/**
 * Reads a JSON Resume file chosen by the user. Problems that block the
 * import are shown in a dialog; fields that were dropped are listed in a
 * notification. Resolves to `null` when nothing can be imported.
 */
export function useResumeImport() {
  const { tr, issueText } = useProfileT();

  return useCallback(
    async (file: File): Promise<{ content: JsonResume; title: string } | null> => {
      const result = parseResumeFile(await file.text());

      if (result.status !== "ok") {
        modals.open({
          title: tr("profileEditor.import.failedTitle"),
          size: "lg",
          children:
            result.status === "invalid" ? (
              <Stack gap="sm">
                <Text size="sm">
                  {tr("profileEditor.import.invalid", { count: result.issues.length })}
                </Text>
                <PathList
                  items={result.issues.map((issue) => ({
                    path: issue.path,
                    text: issueText(issue),
                  }))}
                />
              </Stack>
            ) : (
              <Text size="sm">{tr(`profileEditor.import.${result.status}`)}</Text>
            ),
        });
        return null;
      }

      if (result.removed.length > 0) {
        const shown = result.removed.slice(0, SHOWN);
        const more = result.removed.length - shown.length;
        notifications.show({
          color: "yellow",
          autoClose: 12000,
          title: tr("profileEditor.import.removedTitle", { count: result.removed.length }),
          message: (
            <Stack gap={4}>
              <Text size="xs">{tr("profileEditor.import.removedText")}</Text>
              <PathList items={shown.map((path) => ({ path }))} />
              {more > 0 && (
                <Text size="xs" c="dimmed">
                  {tr("profileEditor.import.andMore", { count: more })}
                </Text>
              )}
            </Stack>
          ),
        });
      }

      return { content: result.content, title: titleForImport(file.name, result.content) };
    },
    [tr, issueText],
  );
}
