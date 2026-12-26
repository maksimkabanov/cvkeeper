import { ArrowDown } from "lucide-react";
import { cn } from "@repo/ui/lib/utils";
import type { resources } from "../../lib/i18n";

type Texts = (typeof resources)["en"]["business"]["style"];

/** Everybody writes a resume in a way of their own. */
const LOOKS = [
  {
    sheet: "-rotate-2 text-center font-serif",
    name: "text-foreground",
    line: "mx-auto bg-foreground/25",
    photo: "mx-auto rounded-full bg-foreground/25",
  },
  {
    sheet: "translate-y-2 rotate-1 border-l-[0.6rem] border-[#7c5cbf]",
    name: "text-[#5b3fa0] uppercase",
    line: "bg-[#7c5cbf]/30",
    photo: "bg-[#7c5cbf]/40",
  },
  {
    sheet: "rotate-2 bg-[#fff6ec] font-mono",
    name: "text-[#9a3d12] underline",
    line: "bg-[#c2571a]/30",
    photo: "ml-auto rounded-full bg-[#c2571a]/35",
  },
];

function Lines({ className }: { className: string }) {
  return ["w-full", "w-5/6", "w-full", "w-2/3"].map((width, index) => (
    <span
      key={index}
      className={cn("mt-1.5 block h-1 rounded", width, className)}
    />
  ));
}

/** Resumes as different as their authors, and the same ones as a client gets them: one look, codes instead of names. */
export function StyleMock({ texts }: { texts: Texts }) {
  return (
    <figure className="text-foreground">
      <p className="mb-3 text-sm font-medium text-white/70">{texts.before}</p>
      <ul className="grid grid-cols-3 gap-3 sm:gap-5">
        {texts.names.map((name, index) => {
          const look = LOOKS[index % LOOKS.length]!;
          return (
            <li
              key={name}
              className={cn("rounded-sm bg-white p-2.5 sm:p-4", look.sheet)}
            >
              <span
                className={cn("mb-2 block size-5 sm:size-7", look.photo)}
                aria-hidden
              />
              <span
                className={cn(
                  "block text-xs leading-tight font-semibold sm:text-sm",
                  look.name,
                )}
              >
                {name}
              </span>
              <Lines className={look.line} />
            </li>
          );
        })}
      </ul>
      <ArrowDown className="mx-auto my-5 size-6 text-marker" aria-hidden />
      <p className="mb-3 text-sm font-medium text-white/70">{texts.after}</p>
      <ul className="grid grid-cols-3 gap-3 sm:gap-5">
        {texts.people.map(({ code, role }) => (
          <li
            key={code}
            className="rounded-sm border-t-4 border-primary bg-white p-2.5 shadow-sheet sm:p-4"
          >
            <span
              className="mb-2 block size-5 rounded bg-pine sm:size-7"
              aria-hidden
            />
            <mark className="rounded-sm bg-marker px-1 font-mono text-xs font-semibold text-pine sm:text-sm">
              {code}
            </mark>
            <span className="mt-1 block text-xs leading-tight text-muted-foreground">
              {role}
            </span>
            <Lines className="bg-border" />
            <Lines className="bg-border" />
          </li>
        ))}
      </ul>
    </figure>
  );
}
