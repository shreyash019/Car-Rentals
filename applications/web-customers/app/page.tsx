import { Suspense } from "react";
import { CarIllustration, CarScene } from "@car-rentals/ui";
import { PhotoSlot } from "@/components";
import { HomeView, PopularCars } from "@/features/home";
import { HomeSearch, HomeSearchSkeleton } from "@/features/search";

const HALF = "(min-width: 64rem) 50vw, 100vw";
const WIDE = "(min-width: 64rem) 60vw, 100vw";

export default function Page() {
  return (
    <main className="flex-1">
      <HomeView
        search={
          <Suspense fallback={<HomeSearchSkeleton />}>
            <HomeSearch />
          </Suspense>
        }
        popularCars={<PopularCars />}
        photos={{
          hero: <PhotoSlot name="hero" sizes={WIDE} eager fallback={<CarScene type="SEDAN" />} />,
          cab: <PhotoSlot name="service-cab" sizes={WIDE} fallback={<CarScene type="HATCHBACK" />} />,
          hourly: (
            <PhotoSlot
              name="service-hourly"
              sizes={HALF}
              fallback={<CarIllustration type="SUV" className="absolute inset-x-0 bottom-3 mx-auto w-4/5 max-w-88" />}
            />
          ),
          selfDrive: (
            <PhotoSlot
              name="service-self-drive"
              sizes={WIDE}
              fallback={
                <div className="absolute inset-0 grid grid-cols-2 items-end gap-3 md:grid-cols-3">
                  <CarIllustration type="HATCHBACK" />
                  <CarIllustration type="PREMIUM" />
                  <CarIllustration type="SUV" className="hidden md:block" />
                </div>
              }
            />
          ),
          partner: <PhotoSlot name="partner" sizes={HALF} fallback={<CarScene type="SUV" place="home" />} />,
        }}
      />
    </main>
  );
}
