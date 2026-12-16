"use client";

import { useState } from "react";
import Image, { type StaticImageData } from "next/image";
import { cn } from "@repo/ui/lib/utils";

/**
 * A page of a resume as a sheet of paper. When the picture changes, the new
 * one fades in over the old one once it has loaded, so the sheet never blinks.
 * The pictures have their final size already, hence `unoptimized`.
 */
export function ResumeSheet({
  image,
  alt,
  className,
}: {
  image: StaticImageData;
  alt: string;
  className?: string;
}) {
  const [shown, setShown] = useState(image);

  return (
    <div
      className={cn(
        "relative aspect-[210/297] overflow-hidden rounded-[4px] bg-white shadow-sheet",
        className,
      )}
    >
      <Image
        src={shown}
        alt={alt}
        unoptimized
        className="absolute inset-0 size-full"
      />
      {image !== shown && (
        <Image
          key={image.src}
          src={image}
          alt=""
          unoptimized
          loading="eager"
          onLoad={(event) => {
            const picture = event.currentTarget;
            const fade = picture.animate(
              { opacity: [0, 1] },
              { duration: 220, fill: "forwards" },
            );
            fade.onfinish = () => setShown(image);
          }}
          className="absolute inset-0 size-full opacity-0"
        />
      )}
    </div>
  );
}
