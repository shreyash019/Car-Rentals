import type { ReactNode } from "react";
import { HowItWorks } from "./how-it-works";
import { PartnerBand } from "./partner-band";
import { Services } from "./services";

export type HomeViewProps = {
  search: ReactNode;
  popularCars: ReactNode;
  /** Each one fills its box. */
  photos: Record<"hero" | "cab" | "hourly" | "selfDrive" | "partner", ReactNode>;
};

export function HomeView({ search, popularCars, photos }: HomeViewProps) {
  return (
    <>
      <section className="page-container grid gap-gutter py-6 lg:grid-cols-[28rem_minmax(0,1fr)] lg:gap-12 lg:py-8">
        <div className="flex flex-col gap-5">
          <h1 className="text-display">Ride, hire or drive yourself</h1>
          {search}
        </div>
        <div className="relative aspect-4/3 overflow-hidden rounded-card sm:aspect-video lg:aspect-auto lg:h-120">{photos.hero}</div>
      </section>

      <Services photos={photos} />

      <section aria-labelledby="popular-cars" className="bg-muted/50">
        <div className="page-container section flex flex-col gap-6">
          <div>
            <h2 id="popular-cars">Popular cars</h2>
            <p className="mt-1 text-muted-foreground">The best rated car of each type, to drive yourself.</p>
          </div>
          {popularCars}
        </div>
      </section>

      <HowItWorks />
      <PartnerBand photo={photos.partner} />
    </>
  );
}
