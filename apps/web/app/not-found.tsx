import Link from "next/link";
import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { defaultLocale, type Locale } from "@/i18n/config";
import { getRootPath } from "@/lib/utils";

export default async function NotFound() {
  const headersList = await headers();
  const locale = (headersList.get("X-NEXT-INTL-LOCALE") ||
    defaultLocale) as Locale;
  const homePath = getRootPath(locale);

  let title = "Page not found";
  let description =
    "Sorry, we couldn’t find the page you’re looking for. It might have been moved or deleted.";
  let buttonText = "Go back home";

  try {
    const t = await getTranslations({ locale, namespace: "notFound" });
    title = t("title");
    description = t("description");
    buttonText = t("button");
  } catch (error) {
    console.log("Not Found rendered in global fallback mode");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
      <h1 className="text-6xl font-extrabold tracking-tight text-primary">
        404
      </h1>

      <h2 className="mt-4 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        {title}
      </h2>

      <p className="mt-3 text-base text-muted-foreground max-w-md">
        {description}
      </p>

      <div className="mt-8">
        <Link
          href={homePath}
          className="rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
        >
          {buttonText}
        </Link>
      </div>
    </div>
  );
}
