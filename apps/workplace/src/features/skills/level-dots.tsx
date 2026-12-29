import { cn } from "@repo/ui/lib/utils";
import { SKILL_LEVELS } from "./model";

/** A level at a glance; its name stands beside it or in the name of the button. */
export function LevelDots({ level }: { level: number }) {
  return (
    <span aria-hidden className="inline-flex shrink-0 gap-0.5">
      {SKILL_LEVELS.map((one) => (
        <span key={one} className={cn("size-1.5 rounded-full", one <= level ? "bg-primary" : "bg-border")} />
      ))}
    </span>
  );
}
