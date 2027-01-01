import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { isLocale, locales } from "@repo/i18n";
import { SITE_URL } from "../../lib/site";
import "../globals.css";

export const metadata: Metadata = { metadataBase: new URL(SITE_URL) };
export const viewport: Viewport = { themeColor: "#eff5f3" };

/** Every page is the same for everyone, so all languages are built ahead. */
export const generateStaticParams = () => locales.map((locale) => ({ locale }));

type RootLayoutProps = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export default async function RootLayout({
  children,
  params,
}: RootLayoutProps) {
  const { locale } = await params;
  // `proxy.ts` and `MISSING_FILE` of `next.config.mjs` find a locale for every address but a few of files
  if (!isLocale(locale)) notFound();

  return (
    // The attribute lets Next.js open a new page at its top at once, without the smooth scrolling of `globals.css`.
    <html lang={locale} data-scroll-behavior="smooth">
      <body className="flex min-h-dvh flex-col antialiased">{children}</body>
    </html>
  );
}
