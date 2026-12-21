import { type Locale } from "@repo/i18n";
import { resources } from "../lib/i18n";
import { SITE_NAME } from "../lib/site";

/** A document against cvkeeper, row by row. On a phone each row becomes a block, as three columns do not fit. */
export function Comparison({
  locale,
  rows,
}: {
  locale: Locale;
  rows?: number;
}) {
  const { compare } = resources[locale].about;
  const cell = "block py-1 md:table-cell md:px-5 md:py-4";

  return (
    <table className="mt-7 block w-full text-left md:table">
      <thead className="sr-only md:not-sr-only md:table-header-group">
        <tr>
          <td className="w-[26%]" />
          <th
            scope="col"
            className="px-5 py-3 font-medium text-muted-foreground"
          >
            {compare.document}
          </th>
          <th
            scope="col"
            className="rounded-t-2xl bg-mist px-5 py-3 font-semibold text-primary"
          >
            {SITE_NAME}
          </th>
        </tr>
      </thead>
      <tbody className="block md:table-row-group">
        {compare.rows.slice(0, rows).map((row) => (
          <tr
            key={row.label}
            className="block border-t border-border py-3 md:table-row md:py-0"
          >
            <th
              scope="row"
              className="block font-semibold text-foreground md:table-cell md:py-4 md:pr-5"
            >
              {row.label}
            </th>
            <td
              className={`${cell} text-muted-foreground line-through decoration-muted-foreground/40 md:no-underline`}
            >
              {row.document}
            </td>
            <td
              className={`${cell} font-medium text-primary md:bg-mist md:text-foreground`}
            >
              {row.cvkeeper}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
