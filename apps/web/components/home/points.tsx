import { Check } from "lucide-react";

/** Heading, one sentence and short ticked facts: the text side of a section with a picture. */
export function Points({
  title,
  text,
  points,
  children,
}: {
  title: string;
  text: string;
  points: string[];
  children?: React.ReactNode;
}) {
  return (
    <div>
      <h2 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
        {title}
      </h2>
      <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
        {text}
      </p>
      <ul className="mt-5 space-y-2.5">
        {points.map((point) => (
          <li key={point} className="flex gap-3">
            <Check
              className="mt-0.5 size-5 shrink-0 text-primary"
              aria-hidden
            />
            {point}
          </li>
        ))}
      </ul>
      {children}
    </div>
  );
}
