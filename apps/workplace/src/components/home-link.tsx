import { useTranslation } from "@repo/i18n";
import { Logo } from "@repo/ui/components/logo";
import { homeAddress } from "../language";

/** The sign and the name, as in the header of the site, where it leads. */
export function HomeLink() {
  const { locale } = useTranslation();

  return (
    <a
      href={homeAddress(locale)}
      className="flex items-center gap-2 rounded-sm text-lg font-semibold tracking-tight text-foreground transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Logo />
      cvkeeper
    </a>
  );
}
