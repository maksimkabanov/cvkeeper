"use client";

import { cn } from "@repo/ui/lib/utils";
import { COLOR_IDS, SHOT_COLORS, type ShotColor } from "../lib/template-shots";

export type ColorNames = Record<ShotColor, string>;

export function ColorSwatches({
  label,
  names,
  value,
  onChange,
}: {
  label: string;
  names: ColorNames;
  value: ShotColor;
  onChange: (color: ShotColor) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-3">
      {COLOR_IDS.map((color) => (
        <button
          key={color}
          type="button"
          aria-label={names[color]}
          aria-pressed={color === value}
          title={names[color]}
          onClick={() => onChange(color)}
          style={{ backgroundColor: SHOT_COLORS[color] }}
          className={cn(
            "size-9 cursor-pointer rounded-full ring-offset-2 ring-offset-white transition-shadow outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            color === value
              ? "ring-2 ring-foreground"
              : "hover:ring-2 hover:ring-border",
          )}
        />
      ))}
    </div>
  );
}
