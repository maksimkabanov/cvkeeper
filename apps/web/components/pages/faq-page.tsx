import { type Locale } from "@repo/i18n";
import { getRawTranslations, getTranslations } from "../../lib/i18n";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@repo/ui/components/ui/accordion";
import { Badge } from "@repo/ui/components/ui/badge";

type FaqPageProps = {
  locale: Locale;
};

export async function FaqPage({ locale }: FaqPageProps) {
  const t = getTranslations({ locale, namespace: "faq" });
  const tRaw = getRawTranslations({ locale, namespace: "faq" });

  const items = tRaw("items") as Array<{ question: string; answer: string }>;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-20">
      <Badge variant="secondary" className="mb-4">
        FAQ
      </Badge>
      <h1 className="text-4xl font-bold tracking-tight">{t("title")}</h1>
      <p className="mt-4 text-lg text-muted-foreground">{t("subtitle")}</p>

      <Accordion className="mt-10">
        {items.map((item, index) => (
          <AccordionItem key={item.question} value={`item-${index}`}>
            <AccordionTrigger>{item.question}</AccordionTrigger>
            <AccordionContent>{item.answer}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
