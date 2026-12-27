import { Check } from "lucide-react";
import type { resources } from "../../lib/i18n";

type Texts = Omit<
  (typeof resources)["en"]["business"]["versions"]["replace"],
  "title" | "text"
>;

const FIND = "K8s";
const REPLACEMENT = "Kubernetes";

/** Find and replace as the app shows it: every match, the copies ticked and the original left as it is. */
export function ReplaceMock({ texts }: { texts: Texts }) {
  return (
    <div className="rounded-2xl border border-border bg-white p-4 text-sm shadow-sm sm:p-6">
      <dl className="grid grid-cols-2 gap-3">
        {[
          { label: texts.find, value: FIND },
          { label: texts.replacement, value: REPLACEMENT },
        ].map(({ label, value }) => (
          <div key={label}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 rounded-lg border border-border px-2.5 py-1.5 font-medium">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <ul className="mt-4 divide-y divide-border border-y border-border">
        {texts.rows.map(({ who, before, after }, index) => {
          const chosen = index < texts.rows.length - 1;
          return (
            <li key={who} className="flex gap-3 py-3">
              <span
                className={
                  chosen
                    ? "mt-0.5 grid size-4 shrink-0 place-items-center rounded bg-primary text-white"
                    : "mt-0.5 size-4 shrink-0 rounded border border-muted-foreground/50"
                }
                aria-hidden
              >
                {chosen && <Check className="size-3" />}
              </span>
              <span className="min-w-0">
                <span className="block text-xs text-muted-foreground">
                  {who}
                </span>
                {before}{" "}
                {chosen ? (
                  <>
                    <del className="text-muted-foreground">{FIND}</del>{" "}
                    <ins className="rounded-sm bg-marker px-1 text-pine no-underline">
                      {REPLACEMENT}
                    </ins>
                  </>
                ) : (
                  FIND
                )}{" "}
                {after}
              </span>
            </li>
          );
        })}
      </ul>
      <p
        aria-hidden
        className="mt-4 inline-block rounded-lg bg-primary px-3 py-1.5 font-medium text-white"
      >
        {texts.button}
      </p>
    </div>
  );
}
