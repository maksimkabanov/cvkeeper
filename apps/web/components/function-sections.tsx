import type { ShownFunction } from "../lib/functions";
import { FunctionSection } from "./function-section";

/** The sections a `FunctionList` leads to, with a picture for each. */
export function FunctionSections<Id extends string>({
  functions,
  pictures,
  moreLabel,
}: {
  functions: ShownFunction<Id>[];
  pictures: Record<Id, React.ReactNode>;
  moreLabel: string;
}) {
  return (
    <div>
      {functions.map((texts, index) => (
        <FunctionSection
          key={texts.id}
          texts={texts}
          moreLabel={moreLabel}
          pictureFirst={index % 2 === 1}
        >
          {pictures[texts.id]}
        </FunctionSection>
      ))}
    </div>
  );
}

/** A drawing of what the text beside it says; decoration for a screen reader. */
export function Drawing({
  dark,
  children,
}: {
  dark?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      aria-hidden
      className={`min-w-0 rounded-3xl p-5 sm:p-8 ${dark ? "bg-pine" : "bg-mist"}`}
    >
      {children}
    </div>
  );
}
