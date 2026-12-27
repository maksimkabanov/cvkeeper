import Link from "next/link";
import { cn } from "@repo/ui/lib/utils";
import type { homeFunctions } from "../../lib/home-functions";

/**
 * One function: what it does in large letters, then a short question with its answer, and a picture beside them. The title
 * of the first one is at its top, to be seen under the first screen of a low laptop.
 */
export function FunctionSection({
  texts: { id, title, question, text, more },
  moreLabel,
  pictureFirst,
  children,
}: {
  texts: ReturnType<typeof homeFunctions>[number];
  moreLabel: string;
  /** On a wide screen the picture is on the left. */
  pictureFirst: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-7 border-t border-border px-4 py-10 first-of-type:items-start first-of-type:border-t-0 sm:first-of-type:pt-10 sm:px-6 sm:py-14 lg:grid-cols-2 lg:gap-16"
    >
      <div className={cn(pictureFirst && "lg:order-last")}>
        <h2 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
          {title}
        </h2>
        <p className="mt-4 font-medium">{question}</p>
        <p className="mt-1 text-lg leading-relaxed text-muted-foreground">
          {text}
        </p>
        <Link
          href={more}
          className="mt-4 inline-block font-medium text-primary underline underline-offset-4"
        >
          {moreLabel}
          <span className="sr-only">: {title}</span>
        </Link>
      </div>
      {children}
    </section>
  );
}
