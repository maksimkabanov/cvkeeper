import Image from "next/image";
import { FileText, FileX2, Link2, Sparkles } from "lucide-react";
import { type Locale } from "@repo/i18n";
import { resources } from "../../lib/i18n";
import { templateShot } from "../../lib/template-shots";
import { Drawing } from "../function-sections";
import { SuggestedEdit } from "../suggested-edit";

type Texts = (typeof resources)["en"]["home"]["story"];

const CARD = "rounded-2xl border border-border bg-white p-4 shadow-sm sm:p-6";

/** The text of a vacancy in its field. What it asks for, every second part, is in bold. */
function PasteMock({ texts }: { texts: Texts["paste"] }) {
  return (
    <div className={CARD}>
      <p className="text-sm font-medium">{texts.label}</p>
      <p className="mt-2 rounded-lg border border-border p-3 leading-relaxed text-muted-foreground">
        {texts.parts.map((part, index) =>
          index % 2 === 1 ? (
            <strong key={part} className="font-semibold text-foreground">
              {part}
            </strong>
          ) : (
            part
          ),
        )}
      </p>
      <p className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-white">
        <Sparkles className="size-4" />
        {texts.button}
      </p>
    </div>
  );
}

/** The version for the vacancy and the letter, side by side. */
function ReadyMock({
  texts,
  locale,
}: {
  texts: Texts["ready"];
  locale: Locale;
}) {
  const chip =
    "inline-flex items-center gap-1.5 rounded-lg border border-border bg-white px-2.5 py-1 text-sm font-medium";
  return (
    <div className="grid items-start gap-5 sm:grid-cols-[2fr_3fr] sm:gap-6">
      <div className="flex items-center gap-4 sm:block">
        <Image
          src={templateShot(locale, "classic", "teal")}
          alt=""
          unoptimized
          className="w-28 rounded-[3px] shadow-sheet sm:w-full"
        />
        <div className="sm:mt-3">
          <p className="text-sm font-medium">{texts.resume}</p>
          <p className="mt-2 flex flex-wrap gap-2">
            <span className={chip}>
              <FileText className="size-4 text-primary" />
              {texts.pdf}
            </span>
            <span className={chip}>
              <Link2 className="size-4 text-primary" />
              {texts.link}
            </span>
          </p>
        </div>
      </div>
      <div className={CARD}>
        <p className="text-sm font-medium">{texts.letter}</p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {texts.letterText}
        </p>
      </div>
    </div>
  );
}

/** What is left of the vacancy on its site, and what is kept here. */
function CallMock({
  texts,
  vacancy: { title, company },
}: {
  texts: Texts["call"];
  vacancy: { title: string; company: string };
}) {
  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-sm text-muted-foreground">{texts.site}</p>
        <p className="flex items-center gap-3 rounded-2xl border border-dashed border-muted-foreground/40 p-4 text-muted-foreground">
          <FileX2 className="size-5 shrink-0" />
          {texts.gone}
        </p>
      </div>
      <div>
        <p className="mb-2 text-sm text-muted-foreground">{texts.here}</p>
        <div className={CARD}>
          <p className="font-semibold">{title}</p>
          <p className="text-sm text-muted-foreground">{company}</p>
          <ul className="mt-4 divide-y divide-border border-t border-border font-medium text-primary">
            {[texts.text, texts.sent].map((name) => (
              <li
                key={name}
                className="flex items-center gap-3 pt-3 pb-3 last:pb-0"
              >
                <FileText className="size-5 shrink-0" />
                {name}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/** What happens with one vacancy, by the clock. */
export function Story({ locale }: { locale: Locale }) {
  const { story, tailoring, vacancies } = resources[locale].home;
  const pictures = [
    <PasteMock key="paste" texts={story.paste} />,
    <SuggestedEdit key="edit" texts={tailoring.mock} />,
    <ReadyMock key="ready" texts={story.ready} locale={locale} />,
    <CallMock key="call" texts={story.call} vacancy={vacancies.rows[0]!} />,
  ];

  return (
    <section id="job" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <h2 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
        {story.title}
      </h2>
      <ol className="mt-8 border-l-2 border-primary/25">
        {story.steps.map(({ time, title, text }, index) => (
          <li
            key={time}
            className="relative grid grid-cols-1 items-center gap-x-14 gap-y-6 pb-10 pl-6 last:pb-0 before:absolute before:top-1.5 before:-left-[7px] before:size-3 before:rounded-full before:bg-primary sm:pb-14 sm:pl-10 sm:last:pb-0 lg:grid-cols-[1fr_1.2fr]"
          >
            <div className="lg:self-start">
              <p className="text-lg font-semibold text-primary">{time}</p>
              <h3 className="mt-1 text-2xl font-semibold tracking-[-0.02em] sm:text-[1.75rem]">
                {title}
              </h3>
              <p className="mt-3 text-lg leading-relaxed text-muted-foreground">
                {text}
              </p>
            </div>
            <Drawing>{pictures[index]}</Drawing>
          </li>
        ))}
      </ol>
    </section>
  );
}
