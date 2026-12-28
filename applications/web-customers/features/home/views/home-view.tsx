import type { ReactNode } from "react";
import Link from "next/link";
import type { ServiceMode } from "../hooks/use-starting-price";
import { HomeSection } from "./home-section";
import { HowItWorks } from "./how-it-works";
import { PartnerBand } from "./partner-band";
import { Promises } from "./promises";
import { Services } from "./services";

export type HomeViewProps = {
  search: ReactNode;
  popularCars: ReactNode;
  prices: Record<ServiceMode, ReactNode>;
  offers: ReactNode;
  centres: ReactNode;
  questions: ReactNode;
  /** Each one fills its box. */
  photos: Record<"hero" | "partner" | ServiceMode, ReactNode>;
};

export function HomeView({ search, popularCars, prices, offers, centres, questions, photos }: HomeViewProps) {
  return (
    <>
      <section className="relative overflow-clip bg-sky">
        <div className="page-container relative z-10 py-4 sm:py-6 lg:py-8">
          <div className="flex w-full flex-col gap-4 rounded-card bg-surface p-4 text-surface-foreground shadow-overlay sm:p-5 lg:w-112">
            <h1 className="text-display">Ride, hire or drive yourself</h1>
            {search}
          </div>
        </div>
        {/* Under the search on small screens, next to it on large ones. The road goes on behind the search. */}
        <div className="relative h-44 sm:h-60 lg:absolute lg:inset-y-0 lg:end-0 lg:h-auto lg:w-3/5">{photos.hero}</div>
      </section>

      <Promises />
      <Services photos={photos} prices={prices} />

      <HomeSection id="popular-cars" title="Popular cars" intro="The best rated car of each type, to drive yourself." band="bg-primary-subtle">
        {popularCars}
      </HomeSection>

      <HowItWorks>
        {offers}

        <HomeSection id="centres" title="Collect your car near you" intro="Staff hand over the car, and check it when you bring it back." band="bg-sky">
          {centres}
        </HomeSection>

        <HomeSection
          id="questions"
          title="Common questions"
          intro={
            <Link href="/help" className="link">
              See all answers
            </Link>
          }
        >
          {questions}
        </HomeSection>

        <PartnerBand photo={photos.partner} />
      </HowItWorks>
    </>
  );
}
