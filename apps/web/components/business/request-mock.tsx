import { ArrowRight } from "lucide-react";
import type { resources } from "../../lib/i18n";

type Texts = (typeof resources)["en"]["business"];

/** A request of a client and the answer to it: people with codes instead of names, behind one link. */
export function RequestMock({
  texts: { request, offer },
}: {
  texts: Pick<Texts, "request" | "offer">;
}) {
  return (
    <div className="space-y-4">
      <div className="mr-8 sm:mr-14">
        <p className="mb-1.5 text-sm text-white/70">{request.client}</p>
        <p className="rounded-2xl rounded-tl-sm bg-white/10 px-5 py-4 leading-relaxed">
          {request.message}
        </p>
      </div>
      <div className="ml-4 sm:ml-14">
        <p className="mb-1.5 text-right text-sm text-white/70">
          {request.answer}
        </p>
        <div className="rounded-2xl rounded-tr-sm bg-white px-5 py-4 text-foreground shadow-sheet">
          <p className="leading-snug font-semibold">{offer.title}</p>
          <ul className="mt-3 space-y-1.5">
            {offer.people.map(({ code, role }) => (
              <li
                key={code}
                className="grid grid-cols-[4.25rem_1fr] items-baseline gap-x-2"
              >
                <span>
                  <mark className="rounded-sm bg-marker px-1.5 py-0.5 font-mono text-sm text-pine">
                    {code}
                  </mark>
                </span>
                {role}
              </li>
            ))}
          </ul>
          <p className="mt-4 flex items-center gap-2 border-t border-border pt-3 font-medium text-primary">
            {request.open}
            <ArrowRight className="size-4" />
          </p>
        </div>
      </div>
    </div>
  );
}
