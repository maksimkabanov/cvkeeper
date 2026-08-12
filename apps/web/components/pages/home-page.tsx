import { getTranslations } from "next-intl/server";
import { Badge } from "@repo/ui/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/ui/card";
import type { Locale } from "@repo/i18n";
import {
  FileJson,
  Layers,
  Zap,
  Sliders,
  GitFork,
  Printer,
  Sparkles,
} from "lucide-react";

type HomePageProps = {
  locale: Locale;
};

export async function HomePage({ locale }: HomePageProps) {
  const tHome = await getTranslations({ locale, namespace: "home" });
  const tMeta = await getTranslations({ locale, namespace: "meta" });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-24">
      {/* 1. HERO SECTION */}
      <section className="mx-auto max-w-4xl text-center flex flex-col items-center">
        <Badge
          variant="secondary"
          className="mb-6 px-3 py-1 text-sm font-medium animate-fade-in"
        >
          ✨ {tMeta("tagline")}
        </Badge>
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl text-foreground max-w-3xl leading-tight">
          {tHome("heroTitle")}
        </h1>
        <p className="mt-6 text-xl text-muted-foreground max-w-2xl leading-relaxed">
          {tHome("heroSubtitle")}
        </p>
      </section>

      {/* 2. PRODUCT ANATOMY */}
      <section className="mt-32 bg-muted/30 border border-border/60 rounded-2xl p-8 sm:p-12">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-3xl font-bold tracking-tight text-foreground">
            {tHome("anatomyTitle")}
          </h2>
          <p className="mt-4 text-muted-foreground">
            {tHome("anatomySubtitle")}
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-3 relative">
          <div className="flex flex-col gap-4 bg-background p-6 rounded-xl border shadow-sm">
            <div className="flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FileJson className="size-6" />
            </div>
            <h3 className="text-xl font-bold">{tHome("anatomyDataTitle")}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {tHome("anatomyDataDesc")}
            </p>
          </div>

          <div className="flex flex-col gap-4 bg-background p-6 rounded-xl border shadow-sm">
            <div className="flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Layers className="size-6" />
            </div>
            <h3 className="text-xl font-bold">{tHome("anatomyDesignTitle")}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {tHome("anatomyDesignDesc")}
            </p>
          </div>

          <div className="flex flex-col gap-4 bg-primary text-primary-foreground p-6 rounded-xl border border-primary shadow-md lg:scale-105">
            <div className="flex size-12 items-center justify-center rounded-lg bg-background/20 text-primary-foreground">
              <Sparkles className="size-6" />
            </div>
            <h3 className="text-xl font-bold text-primary-foreground">
              {tHome("anatomyResultTitle")}
            </h3>
            <p className="text-sm text-primary-foreground/90 leading-relaxed">
              {tHome("anatomyResultDesc")}
            </p>
          </div>
        </div>
      </section>

      {/* 3. ASYMMETRIC FEATURES GRID */}
      <section id="features" className="mt-32 scroll-mt-12">
        <h2 className="text-center text-3xl font-bold tracking-tight text-foreground mb-16">
          {tHome("featuresTitle")}
        </h2>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="border-border/60 hover:border-border transition-colors">
            <CardHeader className="flex flex-row items-start gap-4 space-y-0">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/5 text-primary">
                <GitFork className="size-5" />
              </div>
              <div>
                <CardTitle className="text-lg">
                  {tHome("features.0.title")}
                </CardTitle>
                <CardContent className="p-0 mt-2 text-sm text-muted-foreground leading-relaxed">
                  {tHome("features.0.description")}
                </CardContent>
              </div>
            </CardHeader>
          </Card>

          <Card className="border-border/60 hover:border-border transition-colors">
            <CardHeader className="flex flex-row items-start gap-4 space-y-0">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/5 text-primary">
                <Sliders className="size-5" />
              </div>
              <div>
                <CardTitle className="text-lg">
                  {tHome("features.1.title")}
                </CardTitle>
                <CardContent className="p-0 mt-2 text-sm text-muted-foreground leading-relaxed">
                  {tHome("features.1.description")}
                </CardContent>
              </div>
            </CardHeader>
          </Card>

          <Card className="border-border/60 hover:border-border transition-colors">
            <CardHeader className="flex flex-row items-start gap-4 space-y-0">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/5 text-primary">
                <Zap className="size-5" />
              </div>
              <div>
                <CardTitle className="text-lg">
                  {tHome("features.2.title")}
                </CardTitle>
                <CardContent className="p-0 mt-2 text-sm text-muted-foreground leading-relaxed">
                  {tHome("features.2.description")}
                </CardContent>
              </div>
            </CardHeader>
          </Card>

          <Card className="border-border/60 hover:border-border transition-colors">
            <CardHeader className="flex flex-row items-start gap-4 space-y-0">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/5 text-primary">
                <Printer className="size-5" />
              </div>
              <div>
                <CardTitle className="text-lg">
                  {tHome("features.3.title")}
                </CardTitle>
                <CardContent className="p-0 mt-2 text-sm text-muted-foreground leading-relaxed">
                  {tHome("features.3.description")}
                </CardContent>
              </div>
            </CardHeader>
          </Card>
        </div>
      </section>
    </div>
  );
}
