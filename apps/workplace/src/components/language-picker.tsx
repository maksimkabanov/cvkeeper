import { Button, Group, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslation, type Locale } from "@repo/i18n";
import { LanguageSelector } from "@repo/ui/components/language-selector";
import { chooseLanguage } from "../language";

const FAILED = "language-failed";

/** The choice of the language of the interface, with another try when its texts do not load. */
export function LanguagePicker() {
  const { t, setLocale } = useTranslation();

  const choose = (locale: Locale) => {
    notifications.hide(FAILED);
    // Before its texts are there: who signs in or closes the page meanwhile has chosen it all the same
    chooseLanguage(locale);
    setLocale(locale).catch(() => offerRetry(locale));
  };

  // Without a reload, which would lose what is typed into the form
  const offerRetry = (locale: Locale) =>
    notifications.show({
      id: FAILED,
      color: "red",
      autoClose: false,
      message: (
        <Group justify="space-between" wrap="nowrap">
          <Text size="sm">{t("account.language.loadFailed")}</Text>
          <Button variant="light" size="xs" className="shrink-0" onClick={() => choose(locale)}>
            {t("templates.retry")}
          </Button>
        </Group>
      ),
    });

  return <LanguageSelector label={t("account.language.title")} onSelect={choose} />;
}
