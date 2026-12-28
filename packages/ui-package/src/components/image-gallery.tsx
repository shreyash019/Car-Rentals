/* eslint-disable @next/next/no-img-element -- this package doesn't depend on Next.js */
"use client";

import { useState, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { Button } from "./button";
import { ChevronLeftIcon, ChevronRightIcon } from "./icons";

export type GalleryImage = { src: string; alt: string };

export type ImageGalleryProps = {
  images: GalleryImage[];
  /** Read by screen readers, e.g. "Photos of Honda City". */
  label: string;
  /** Shown when there are no images, e.g. a drawing that fills its box. */
  fallback?: ReactNode;
  /** Text when there are no images and no `fallback`. Default "No photos yet". */
  emptyText?: string;
  className?: string;
  classNames?: Partial<Record<"root" | "main" | "thumbnails" | "thumbnail", string>>;
};

/** One large photo with previous/next buttons and small photos to jump to. */
export function ImageGallery({ images, label, fallback, emptyText = "No photos yet", className, classNames = {} }: ImageGalleryProps) {
  const [index, setIndex] = useState(0);
  // The list may get shorter while the page is open.
  const current = Math.min(index, images.length - 1);
  const image = images[current];

  if (!image && fallback) {
    return <div className={cn("aspect-video w-full overflow-hidden rounded-card", className, classNames.root)}>{fallback}</div>;
  }
  if (!image) {
    return (
      <div className={cn("tone-muted grid aspect-video w-full place-items-center rounded-card text-small", className, classNames.root)}>
        {emptyText}
      </div>
    );
  }

  const step = (by: number) => setIndex((current + by + images.length) % images.length);

  return (
    <section aria-label={label} className={cn("flex min-w-0 flex-col gap-3", className, classNames.root)}>
      <div className={cn("relative overflow-hidden rounded-card bg-muted", classNames.main)}>
        <img src={image.src} alt={image.alt} className="aspect-video w-full object-cover" />
        {images.length > 1 && (
          <>
            <Button variant="secondary" size="icon" aria-label="Previous photo" onClick={() => step(-1)} className="absolute start-3 top-1/2 -translate-y-1/2 rounded-full">
              <ChevronLeftIcon />
            </Button>
            <Button variant="secondary" size="icon" aria-label="Next photo" onClick={() => step(1)} className="absolute end-3 top-1/2 -translate-y-1/2 rounded-full">
              <ChevronRightIcon />
            </Button>
            <p aria-live="polite" className="tone-strong absolute end-3 bottom-3 rounded-full px-2 py-0.5 text-caption tabular-nums">
              <span className="sr-only">Photo </span>
              {current + 1} / {images.length}
            </p>
          </>
        )}
      </div>
      {images.length > 1 && (
        <ul className={cn("flex gap-2 overflow-x-auto p-1", classNames.thumbnails)}>
          {images.map((thumb, i) => (
            <li key={thumb.src} className="shrink-0">
              <button
                type="button"
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === current ? "true" : undefined}
                onClick={() => setIndex(i)}
                className={cn(
                  "block cursor-pointer overflow-hidden rounded-control border-2",
                  i === current ? "border-primary" : "border-transparent opacity-70 hover:opacity-100",
                  classNames.thumbnail,
                )}
              >
                <img src={thumb.src} alt="" loading="lazy" className="h-14 w-20 object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
