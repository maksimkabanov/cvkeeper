import type { Metadata } from "next";
import Link from "next/link";
import { ContactText } from "../../../components/contact-text";
import { Logo } from "../../../components/logo";
import { SharedResume } from "../../../components/shared-resume";
import { resources } from "../../../lib/i18n";
import {
  localeOf,
  sharedResumeMetadata,
  signInPath,
  signUpPath,
  SITE_NAME,
  type LocaleParams,
} from "../../../lib/site";

type Props = { params: LocaleParams };

export const generateMetadata = ({ params }: Props): Promise<Metadata> =>
  sharedResumeMetadata(params);

/**
 * The page of every link `/r/<code>` (`proxy.ts`): the same for all, built ahead. The browser reads the code from the
 * address and asks `api` for the resume.
 */
export default async function SharedResumePage({ params }: Props) {
  const locale = await localeOf(params);
  const { shared, nav, notFound, footer } = resources[locale];

  return (
    <>
      <header className="border-b border-border/70">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            href={`/${locale}`}
            className="flex items-center gap-2 text-lg font-semibold tracking-tight"
          >
            <Logo />
            {SITE_NAME}
          </Link>
          <a
            href={signUpPath(locale)}
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            {nav.create}
          </a>
        </div>
      </header>
      <main className="flex flex-1 flex-col">
        <SharedResume
          texts={{ ...shared, signInButton: nav.signIn, home: notFound.button }}
          signIn={signInPath(locale)}
          home={`/${locale}`}
        />
      </main>
      <footer className="border-t border-border px-4 py-5 text-center text-sm text-muted-foreground">
        <p>
          <ContactText text={shared.report} />
        </p>
        <Link
          href={`/${locale}/privacy`}
          className="mt-2 inline-block underline underline-offset-4"
        >
          {footer.privacy}
        </Link>
      </footer>
    </>
  );
}
