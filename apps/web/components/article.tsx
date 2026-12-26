export type ArticleSection = {
  id: string;
  title: string;
  content: React.ReactNode;
};

/** Sections with addresses of their own, the same in every language, and the contents at their side that link to them. */
export function Article({
  contents,
  sections,
}: {
  contents: string;
  sections: ArticleSection[];
}) {
  return (
    <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[17rem_1fr] lg:gap-16">
      <nav
        aria-label={contents}
        className="self-start rounded-2xl bg-mist p-5 lg:sticky lg:top-24"
      >
        <p className="text-sm font-semibold">{contents}</p>
        <ol className="mt-3 space-y-2 text-sm leading-snug">
          {sections.map(({ id, title }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className="text-muted-foreground transition-colors hover:text-primary"
              >
                {title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <article className="min-w-0 space-y-12">
        {sections.map(({ id, title, content }) => (
          <section
            key={id}
            id={id}
            className="text-lg leading-relaxed text-muted-foreground"
          >
            <h2 className="text-2xl font-semibold tracking-[-0.02em] text-foreground sm:text-3xl">
              {title}
            </h2>
            {content}
          </section>
        ))}
      </article>
    </div>
  );
}
