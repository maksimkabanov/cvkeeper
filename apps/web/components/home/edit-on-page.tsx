import Image from "next/image";
import { type Locale } from "@repo/i18n";
import { resources } from "../../lib/i18n";
import { templateShot } from "../../lib/template-shots";
import { Points } from "./points";

/**
 * The mode "Page" of the profile editor: the top of a real page with the form of its job title open. The line stands at
 * the same place in every language, so the frame is set in percent of the picture (`assets/templates/*-highlight-*`).
 */
export function EditOnPage({ locale }: { locale: Locale }) {
  const { editing, pdf } = resources[locale].home;

  return (
    <section id="editing" className="bg-mist">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-2 lg:gap-16">
        <div
          aria-hidden
          className="relative aspect-[1/0.72] overflow-hidden rounded-xl bg-white shadow-sheet"
        >
          <div className="absolute inset-x-0 top-0">
            <Image
              src={templateShot(locale, "highlight", "teal")}
              alt=""
              unoptimized
              className="w-full"
            />
            <div className="absolute top-[8.1%] left-[5.7%] h-[2.4%] w-[33%] rounded-sm bg-primary/10 ring-2 ring-primary" />
            <div className="absolute top-[11.6%] left-[5.7%] w-[72%] max-w-80 rounded-xl border border-border bg-white p-3 shadow-sheet sm:p-4">
              <p className="text-xs text-muted-foreground">{editing.field}</p>
              <p className="mt-1 truncate rounded-lg border border-primary px-2.5 py-1.5 text-sm ring-3 ring-primary/15">
                {pdf.mock.positionValue}
                <span className="ml-px inline-block h-4 w-px bg-foreground align-text-bottom" />
              </p>
              <p className="mt-3 ml-auto w-fit rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white">
                {editing.done}
              </p>
            </div>
          </div>
        </div>

        <div className="order-first lg:order-last">
          <Points
            title={editing.title}
            text={editing.text}
            points={editing.points}
          />
        </div>
      </div>
    </section>
  );
}
