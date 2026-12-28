import { existsSync } from "node:fs";
import { join } from "node:path";

/** Our photos: `<name>.jpg` in public/images. The list with sizes is in the main README. */
const PHOTOS = {
  hero: "Travellers next to their car",
  "service-cab": "A passenger getting into a cab",
  "service-hourly": "A driver with a customer",
  "service-self-drive": "A person driving a rental car",
  partner: "A car owner with a car",
};

export type PhotoName = keyof typeof PHOTOS;

/** Undefined until the file is there. Server only: it looks on the disk. */
export function findPhoto(name: PhotoName): { src: string; alt: string } | undefined {
  const file = `images/${name}.jpg`;
  if (!existsSync(join(process.cwd(), "public", file))) return undefined;
  return { src: `/${file}`, alt: PHOTOS[name] };
}
