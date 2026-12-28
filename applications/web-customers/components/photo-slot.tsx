import type { ReactNode } from "react";
import Image from "next/image";
import { findPhoto, type PhotoName } from "@/lib/photos";

type PhotoSlotProps = {
  name: PhotoName;
  /** How wide the photo is on each screen, e.g. "(min-width: 64rem) 60vw, 100vw". The browser picks a file size from it. */
  sizes: string;
  /** Shown until the photo exists. */
  fallback: ReactNode;
  /** For a photo at the top of the page: load it at once. */
  eager?: boolean;
};

/** A photo that fills its box, or a drawing when there is no photo yet. The box needs `relative` and a size. */
export function PhotoSlot({ name, sizes, fallback, eager = false }: PhotoSlotProps) {
  const photo = findPhoto(name);
  if (!photo) return fallback;
  return <Image src={photo.src} alt={photo.alt} fill sizes={sizes} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} className="object-cover" />;
}
