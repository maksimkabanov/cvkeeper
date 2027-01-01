import { Button, Stack, Text, Title } from "@mantine/core";
import { Link } from "react-router";
import { useTranslation } from "@repo/i18n";
import { usePageTitle } from "../features/page-title/use-page-title";

/** Under an address the app has no page for. The menu stays around it. */
export function NotFoundPage() {
  const { t } = useTranslation();
  usePageTitle(t("notFoundPage.title"));

  return (
    <Stack align="center" gap="md" py={80} px="md" ta="center">
      <Title order={1} size="h2">{t("notFoundPage.title")}</Title>
      <Text maw={480}>{t("notFoundPage.text")}</Text>
      <Button component={Link} to="/profiles">
        {t("errorPage.profiles")}
      </Button>
    </Stack>
  );
}
