import { type Locale } from "@repo/i18n";
import { getRawTranslations, getTranslations } from "../../lib/i18n";
import { Badge } from "@repo/ui/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/ui/card";
import { Code2, Cpu, AlertTriangle, Blocks, CheckCircle2 } from "lucide-react";

type AboutPageProps = {
  locale: Locale;
};

export async function AboutPage({ locale }: AboutPageProps) {
  const tRaw = getRawTranslations({ locale, namespace: "about" });
  const t = getTranslations({ locale, namespace: "about" });

  const features = tRaw("features") as string[];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-24">
      {/* HEADER MANIFESTO */}
      <header className="max-w-3xl">
        <Badge
          variant="secondary"
          className="mb-4 px-3 py-1 text-xs font-medium"
        >
          🚀 Manifesto & Architecture
        </Badge>
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl text-foreground">
          {t("title")}
        </h1>
        <p className="mt-6 text-xl text-muted-foreground leading-relaxed">
          {t("intro")}
        </p>
      </header>

      {/* SECTION 1: THE CORE PROBLEM */}
      <section className="mt-20 grid gap-8 md:grid-cols-3 items-start border-t border-border/40 pt-16">
        <div className="md:col-span-1">
          <div className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive mb-4">
            <AlertTriangle className="size-5" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            {t("problemTitle")}
          </h2>
        </div>
        <div className="md:col-span-2 text-base text-muted-foreground leading-relaxed space-y-4">
          <p>{t("problemText")}</p>
        </div>
      </section>

      {/* SECTION 2: THE PARADIGM SHIFT (THE SOLUTION) */}
      <section className="mt-20 grid gap-8 md:grid-cols-3 items-start border-t border-border/40 pt-16">
        <div className="md:col-span-1">
          <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary mb-4">
            <Cpu className="size-5" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            {t("solutionTitle")}
          </h2>
        </div>
        <div className="md:col-span-2 text-base text-muted-foreground leading-relaxed">
          <p>{t("solutionText")}</p>

          {/* THE ADVANTAGE LIST */}
          <h3 className="text-lg font-semibold text-foreground mt-8 mb-4">
            {t("featuresTitle")}
          </h3>
          <ul className="space-y-3.5">
            {features.map((feature, index) => (
              <li
                key={index}
                className="flex items-start gap-3 text-sm text-muted-foreground"
              >
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* SECTION 3: OPEN STANDARD FOCUS */}
      <section className="mt-24">
        <Card className="bg-muted/30 border border-border/60 shadow-sm relative overflow-hidden">
          <div className="absolute right-0 top-0 -mt-4 -mr-4 size-32 text-muted-foreground/5 pointer-events-none">
            <Code2 className="w-full h-full" />
          </div>
          <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-4">
            <div className="flex size-8 items-center justify-center rounded-md bg-foreground text-background">
              <Blocks className="size-4" />
            </div>
            <CardTitle className="text-xl font-bold tracking-tight">
              {t("jsonResumeTitle")}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-base text-muted-foreground leading-relaxed">
            <p>{t("jsonResume")}</p>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
