import { cn } from "@repo/ui/lib/utils";
import type { resources } from "../../lib/i18n";

type Texts = (typeof resources)["en"]["business"]["features"]["comparison"];

const LEVELS = [1, 2, 3, 4, 5];

/** People in rows, technologies in columns, as a manager compares them. */
export function ComparisonMock({ texts }: { texts: Texts }) {
  // A phone has room for two technologies
  const narrow = (index: number) => index > 1 && "hidden sm:table-cell";

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-white text-xs shadow-sm sm:text-sm">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-border">
            <th scope="col" className="px-2 py-3 sm:px-3 font-semibold sm:px-5">
              {texts.person}
            </th>
            {texts.skills.map((skill, index) => (
              <th
                key={skill}
                scope="col"
                className={cn("px-2 py-3 sm:px-3 font-semibold", narrow(index))}
              >
                {skill}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {texts.people.map(({ name, cells }) => (
            <tr key={name}>
              <th
                scope="row"
                className="px-2 py-3 sm:px-3 align-top font-semibold sm:px-5"
              >
                {name}
              </th>
              {cells.map(({ level, label, time }, index) => (
                <td
                  key={texts.skills[index]}
                  className={cn("px-2 py-3 sm:px-3 align-top", narrow(index))}
                >
                  <span className="flex flex-wrap items-center gap-x-1.5">
                    {level > 0 && (
                      <span aria-hidden className="inline-flex gap-0.5">
                        {LEVELS.map((one) => (
                          <span
                            key={one}
                            className={cn(
                              "size-1.5 rounded-full",
                              one <= level ? "bg-primary" : "bg-border",
                            )}
                          />
                        ))}
                      </span>
                    )}
                    {label}
                  </span>
                  <span className="text-muted-foreground">{time}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
