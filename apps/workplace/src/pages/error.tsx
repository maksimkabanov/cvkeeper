import { Button, Group, Stack, Text, Title } from "@mantine/core";
import { useHref } from "react-router-dom";
import { useTranslation } from "@repo/i18n";
import { usePageTitle } from "../features/page-title/use-page-title";

/**
 * Shown instead of the whole app when rendering a page fails. Both ways out
 * load the app anew, so nothing of the failed state stays.
 */
export function ErrorPage() {
  const { t } = useTranslation();
  usePageTitle(t("errorPage.title"));
  const profiles = useHref("/profiles");

  return (
    <Stack role="alert" align="center" justify="center" gap="md" mih="100dvh" p="md" ta="center">
      <Title order={1} size="h2">{t("errorPage.title")}</Title>
      <Text maw={480}>{t("errorPage.text")}</Text>
      <Group justify="center">
        <Button onClick={() => window.location.reload()}>{t("errorPage.reload")}</Button>
        <Button component="a" href={profiles} variant="default">
          {t("errorPage.profiles")}
        </Button>
      </Group>
    </Stack>
  );
}
