import { Button, Group, Menu, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { locales, useTranslation, type Locale } from "@repo/i18n";
import { chooseLanguage } from "../language";

const FAILED = "language-failed";

/** Each in its own language, for who does not read the one on the screen. */
const NAMES: Record<Locale, string> = {
  en: "English",
  ru: "Русский",
  es: "Español",
};

/** The choice of the language of the interface, with another try when its texts do not load. */
export function LanguagePicker() {
  const { t, locale: shown, setLocale } = useTranslation();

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

  return (
    <Menu width="target" position="bottom-start" shadow="md">
      <Menu.Target>
        <button
          type="button"
          className="flex h-9 w-[140px] cursor-pointer items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:outline-none"
          aria-label={`${t("account.language.title")}: ${NAMES[shown]}`}
        >
          <span>{NAMES[shown]}</span>
          <span aria-hidden="true" className="text-xs text-muted-foreground">
            ▼
          </span>
        </button>
      </Menu.Target>
      <Menu.Dropdown>
        {locales.map((locale) => (
          <Menu.Item
            key={locale}
            // Not disabled: a language that was only guessed becomes a choice with a click
            aria-current={locale === shown ? "true" : undefined}
            className={locale === shown ? "font-bold text-primary" : undefined}
            onClick={() => choose(locale)}
          >
            {NAMES[locale]}
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  );
}
