import type { Metadata } from "next";
import Link from "next/link";
import { ContactText } from "../../../components/contact-text";
import { Logo } from "@repo/ui/components/logo";
import { SiteFooter } from "../../../components/site-footer";
import { SiteHeader } from "../../../components/site-header";
import { SharedOffer } from "../../../components/shared-offer";
import { resources } from "../../../lib/i18n";
import {
  localeOf,
  sharedOfferMetadata,
  signInPath,
  SITE_NAME,
  type LocaleParams,
} from "../../../lib/site";

type Props = { params: LocaleParams };

export const generateMetadata = ({ params }: Props): Promise<Metadata> =>
  sharedOfferMetadata(params);

/**
 * The page of every offer of a company, `/o/<code>` (`proxy.ts`): the same for all. The browser reads the code from the
 * address and asks `api` for the offer.
 */
export default async function SharedOfferPage({ params }: Props) {
  const locale = await localeOf(params);
  const { offer, shared, nav, notFound, footer } = resources[locale];
  const { underMinute, minutes, retry, pdf, report } = shared;

  return (
    <>
      <SharedOffer
        frame={{
          footer: (
            <footer className="border-t border-border px-4 py-5 text-center text-sm text-muted-foreground">
              <p>
                <ContactText text={report} />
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
        texts={{
          underMinute,
          minutes,
          retry,
          ...offer,
          // The prints of all offers and links of a company are counted together
          pdf: { ...pdf, limit: offer.archive.limit },
          signInButton: nav.signIn,
          home: notFound.button,
        }}
        locale={locale}
        signIn={signInPath(locale)}
        home={`/${locale}`}
      />
    </>
  );
}
