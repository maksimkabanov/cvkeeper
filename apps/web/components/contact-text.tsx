import { Fragment } from "react";
import { CONTACT_EMAIL, SITE_OWNER } from "../lib/legal";

/** A paragraph with `{owner}` filled in and `{email}` as a link. */
export function ContactText({ text }: { text: string }) {
  return text
    .replace("{owner}", SITE_OWNER)
    .split("{email}")
    .map((part, index) => (
      <Fragment key={index}>
        {index > 0 && (
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="text-foreground underline underline-offset-4"
          >
            {CONTACT_EMAIL}
          </a>
        )}
        {part}
      </Fragment>
    ));
}
