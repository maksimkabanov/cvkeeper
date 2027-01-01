import Link from "next/link";
import { buttonClass } from "./button-link";

/** What every page of the site says under an address that shows nothing. */
export function NotFoundSheet({
  title,
  text,
  button,
  home,
}: {
  title: string;
  text: string;
  button: string;
  home: string;
}) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center sm:py-32">
      <p
        aria-hidden
        className="flex aspect-[210/297] w-36 -rotate-6 items-center justify-center rounded-sm bg-white text-5xl font-semibold tracking-tighter text-primary shadow-sheet"
      >
        404
      </p>
      <h1 className="mt-12 text-4xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-4 text-lg text-muted-foreground">{text}</p>
      <Link href={home} className={buttonClass("primary", "mt-8")}>
        {button}
      </Link>
    </div>
  );
}
