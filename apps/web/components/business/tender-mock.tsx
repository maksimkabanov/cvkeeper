import { ArrowDown, Check } from "lucide-react";
import type { resources } from "../../lib/i18n";

type Texts = (typeof resources)["en"]["business"];

/** What a client requires, and the resumes of the team made for it: the marked line is what was brought forward. */
export function TenderMock({
  texts: { tender, offer, style },
}: {
  texts: Pick<Texts, "tender" | "offer" | "style">;
}) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium text-white/70">{tender.label}</p>
      <ul className="space-y-1.5 rounded-2xl bg-white/10 px-5 py-4">
        {tender.items.map((item) => (
          <li key={item} className="flex items-start gap-2.5 leading-snug">
            <Check className="mt-0.5 size-4 shrink-0 text-white/60" />
            {item}
          </li>
        ))}
      </ul>
      <ArrowDown className="mx-auto my-2.5 size-5 text-marker" />
      <p className="mb-2 text-sm font-medium text-white/70">{tender.answer}</p>
      <ul className="space-y-2 text-foreground">
        {offer.people.map(({ code, role, fit }, index) => (
          <li
            key={code}
            className="rounded-md border-l-4 border-primary bg-white px-4 py-2.5 leading-snug shadow-sheet"
          >
            <span className="font-semibold">{style.names[index]}</span>
            <span className="block text-sm text-muted-foreground">{role}</span>
            <span className="mt-1 block text-sm">
              <mark className="rounded-sm bg-marker box-decoration-clone px-1 text-pine">
                {fit}
              </mark>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
