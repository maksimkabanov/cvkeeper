"use client";

import { useId, useState } from "react";
import { cn } from "@repo/ui/lib/utils";
import type { resources } from "../../lib/i18n";
import { MATCHED, VERSION_ORDER } from "../../lib/version-example";

type Texts = (typeof resources)["en"]["home"]["hero"]["example"];

function Sheet({
  texts,
  index,
  shown,
}: {
  texts: Texts;
  index: number;
  shown: boolean;
}) {
  const job = texts.jobs[index]!;
  const order = VERSION_ORDER[index]!;
  const heading =
    "text-xs font-semibold tracking-wide text-primary uppercase sm:text-[0.8rem]";

  return (
    // All versions lie on one another, so the tallest sets the height and nothing jumps
    <div
      className={cn(
        "col-start-1 row-start-1 rounded-md bg-white p-5 text-foreground shadow-sheet sm:p-7",
        shown ? "marked" : "invisible",
      )}
    >
      <p className="text-xl font-semibold tracking-tight sm:text-2xl">
        {texts.person}
      </p>
      <p className="mt-0.5 sm:text-lg">
        <mark className="marker">{job.title}</mark>
      </p>
      <p className={cn(heading, "mt-4")}>{texts.skillsTitle}</p>
      <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm sm:text-base">
        {order.skills.map((skill, place) =>
          place < MATCHED ? (
            <mark key={skill} className="marker">
              {texts.skills[skill]}
            </mark>
          ) : (
            <span key={skill}>{texts.skills[skill]}</span>
          ),
        )}
      </p>
      <p className={cn(heading, "mt-4")}>{texts.experienceTitle}</p>
      <p className="mt-1 text-sm text-muted-foreground">{texts.place}</p>
      <ul className="mt-2 list-disc space-y-1.5 pl-4 text-sm leading-snug marker:text-primary sm:text-base sm:leading-snug">
        {order.facts.map((fact, place) => (
          <li key={fact}>
            {place < MATCHED ? (
              <mark className="marker">{texts.facts[fact]}</mark>
            ) : (
              texts.facts[fact]
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One resume and what becomes of it for each of three jobs: the visitor picks the job, the highlighter shows the change. */
export function LiveExample({ texts }: { texts: Texts }) {
  const [chosen, setChosen] = useState(0);
  const group = useId();

  return (
    <div>
      <fieldset>
        <legend className="text-sm font-medium text-white/75">
          {texts.label}
        </legend>
        <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-xl bg-white/10 p-1">
          {texts.jobs.map(({ name }, index) => (
            <label
              key={name}
              htmlFor={`${group}-${index}`}
              className="cursor-pointer rounded-lg px-2 py-2 text-center text-sm font-medium transition-colors hover:bg-white/10 has-checked:bg-white has-checked:text-pine has-focus-visible:ring-3 has-focus-visible:ring-marker sm:text-base"
            >
              <input
                id={`${group}-${index}`}
                type="radio"
                name={group}
                checked={chosen === index}
                onChange={() => setChosen(index)}
                className="sr-only"
              />
              {name}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="mt-3 text-sm text-white/75">
        {texts.asks}:{" "}
        <span className="font-medium text-marker">
          {texts.jobs[chosen]!.asks.join(", ")}
        </span>
      </p>
      <div className="mt-3 grid">
        {texts.jobs.map(({ name }, index) => (
          <Sheet
            key={name}
            texts={texts}
            index={index}
            shown={index === chosen}
          />
        ))}
      </div>
      <p className="mt-3 text-sm text-white/75">{texts.note}</p>
    </div>
  );
}
