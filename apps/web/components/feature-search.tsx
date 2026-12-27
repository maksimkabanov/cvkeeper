"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Feature, featureGroups } from "../content/features";
import { searchFeatures } from "../lib/search-features";
import { ContactText } from "./contact-text";
import { Disclosure } from "./disclosure";

type Texts = {
  search: string;
  placeholder: string;
  nothing: string;
  found: string;
  more: string;
};

function FeatureList({
  features,
  more,
}: {
  features: Feature[];
  more: string;
}) {
  return (
    <div className="divide-y divide-border border-y border-border">
      {features.map((feature) => (
        <Disclosure
          key={feature.id}
          id={feature.id}
          title={feature.title}
          note={feature.question}
        >
          {feature.answer}
          {feature.more && (
            <>
              {" "}
              <Link
                href={feature.more}
                className="font-medium text-primary underline underline-offset-4"
              >
                {more}
                <span className="sr-only">: {feature.title}</span>
              </Link>
            </>
          )}
        </Disclosure>
      ))}
    </div>
  );
}

/** Opens the feature the address names (`/faq#tailor`), as a browser only scrolls to it. */
function openFromAddress() {
  const element = document.getElementById(window.location.hash.slice(1));
  if (element instanceof HTMLDetailsElement) {
    element.open = true;
    // At once: gliding over the whole page is no way to arrive.
    element.scrollIntoView({ behavior: "instant" });
  }
}

/** All features by groups, or those that fit what was typed. Without scripts the whole list is there. */
export function FeatureSearch({
  groups,
  texts,
}: {
  groups: ReturnType<typeof featureGroups>;
  texts: Texts;
}) {
  const [query, setQuery] = useState("");
  const asked = query.trim() !== "";
  const found = searchFeatures(
    groups.flatMap(({ features }) => features),
    query,
  );

  useEffect(() => {
    openFromAddress();
    window.addEventListener("hashchange", openFromAddress);
    return () => window.removeEventListener("hashchange", openFromAddress);
  }, []);

  return (
    <>
      <div className="relative max-w-2xl">
        <Search
          className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label={texts.search}
          placeholder={texts.placeholder}
          className="h-14 w-full rounded-xl border border-input bg-white pr-4 pl-12 text-lg outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </div>
      <p role="status" className="mt-4 text-muted-foreground">
        {asked &&
          (found.length > 0 ? (
            texts.found.replace("{count}", String(found.length))
          ) : (
            <ContactText text={texts.nothing} />
          ))}
      </p>

      {asked ? (
        <div className="mt-4">
          {found.length > 0 && (
            <FeatureList features={found} more={texts.more} />
          )}
        </div>
      ) : (
        <div className="mt-6 space-y-10">
          {groups.map(({ title, features }) => (
            <section
              key={title}
              className="grid gap-3 lg:grid-cols-[1fr_3fr] lg:gap-10"
            >
              <h2 className="text-2xl font-semibold tracking-[-0.02em] lg:pt-4">
                {title}
              </h2>
              <FeatureList features={features} more={texts.more} />
            </section>
          ))}
        </div>
      )}
    </>
  );
}
