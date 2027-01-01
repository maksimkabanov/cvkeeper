import type { Metadata } from "next";
import Link from "next/link";
import { ASK_AHEAD_SCRIPT } from "@repo/api-client/shared-resume-ahead";
import { ContactText } from "../../../components/contact-text";
import { Logo } from "@repo/ui/components/logo";
import { SiteFooter } from "../../../components/site-footer";
import { SiteHeader } from "../../../components/site-header";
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
 * The page of every link `/r/<code>` (`proxy.ts`): the same for all but for the link preview in its head. The browser
 * reads the code from the address and asks `api` for the resume.
 */
export default async function SharedResumePage({ params }: Props) {
  const locale = await localeOf(params);
  const { shared, nav, notFound, footer } = resources[locale];

  return (
    <>
      {/* Before the rest: the resume is on its way while the code of the page loads */}
      <script dangerouslySetInnerHTML={{ __html: ASK_AHEAD_SCRIPT }} />
      <SharedResume
        frame={{
          footer: (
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
          ),
          siteHeader: <SiteHeader locale={locale} />,
          siteFooter: <SiteFooter locale={locale} />,
        }}
        logo={
          <Link
            href={`/${locale}`}
            className="flex items-center gap-2 text-lg font-semibold tracking-tight"
          >
            <Logo />
            {SITE_NAME}
          </Link>
        }
        create={
          <a
            href={signUpPath(locale)}
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            {nav.create}
          </a>
        }
        texts={{ ...shared, signInButton: nav.signIn, home: notFound.button }}
        signIn={signInPath(locale)}
        home={`/${locale}`}
      />
    </>
  );
}
