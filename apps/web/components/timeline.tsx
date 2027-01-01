type Step = { title: string; text: string; time?: string };

/** Steps one after another along a line, with a picture of each. */
export function Timeline({
  steps,
  pictures,
}: {
  steps: Step[];
  /** In the order of the steps. */
  pictures: React.ReactNode[];
}) {
  return (
    <ol className="mt-8 border-l-2 border-primary/25">
      {steps.map(({ time, title, text }, index) => (
        <li
          key={title}
          className="relative grid grid-cols-1 items-center gap-x-14 gap-y-6 pb-10 pl-6 before:absolute before:top-2 before:-left-[7px] before:size-3 before:rounded-full before:bg-primary last:pb-0 sm:pb-14 sm:pl-10 sm:last:pb-0 lg:grid-cols-[1fr_1.2fr]"
        >
          <div className="lg:self-start">
            {time && (
              <p className="mb-1 text-lg font-semibold text-primary">{time}</p>
            )}
            <h3 className="text-2xl font-semibold tracking-[-0.02em] sm:text-[1.75rem]">
              {title}
            </h3>
            <p className="mt-3 text-lg leading-relaxed text-muted-foreground">
              {text}
            </p>
          </div>
          {pictures[index]}
        </li>
      ))}
    </ol>
  );
}
