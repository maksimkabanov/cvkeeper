import { cn } from "@repo/ui/lib/utils";

/** What something gives, point by point: a few words, then a sentence. `dark` is for a dark background. */
export function PointList({
  items,
  dark,
  className,
}: {
  items: { title: string; text: string }[];
  dark?: boolean;
  className?: string;
}) {
  return (
    <dl className={className}>
      {items.map(({ title, text }) => (
        <div
          key={title}
          className={cn(
            "border-t py-4",
            dark ? "border-white/20" : "border-border",
          )}
        >
          <dt className="text-lg font-semibold tracking-tight">{title}</dt>
          <dd
            className={cn(
              "mt-1 leading-relaxed",
              dark ? "text-white/75" : "text-muted-foreground",
            )}
          >
            {text}
          </dd>
        </div>
      ))}
    </dl>
  );
}
