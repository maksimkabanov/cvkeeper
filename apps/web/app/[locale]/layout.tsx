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
  // `proxy.ts` puts a locale before every page; what still lacks one is a file that does not exist.
  if (!isLocale(locale)) notFound();

  return (
    <html lang={locale}>
      <body className="flex min-h-dvh flex-col antialiased">{children}</body>
    </html>
  );
}
