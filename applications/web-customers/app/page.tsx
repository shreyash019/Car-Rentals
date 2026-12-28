import { Suspense } from "react";
import { CarIllustration, CarScene, type CarType } from "@car-rentals/ui";
import { PhotoSlot } from "@/components";
import { HomeCentres, HomeOffers, HomeView, PopularCars, StartingPrice } from "@/features/home";
import { CommonQuestions } from "@/features/info";
import { HomeSearch, HomeSearchSkeleton } from "@/features/search";

const HALF = "(min-width: 64rem) 50vw, 100vw";
const WIDE = "(min-width: 64rem) 60vw, 100vw";
const THIRD = "(min-width: 64rem) 33vw, 100vw";

const serviceCar = (type: CarType) => <CarIllustration type={type} className="absolute inset-x-0 bottom-4 mx-auto w-4/5 max-w-72" />;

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
        prices={{ cab: <StartingPrice mode="cab" />, hourly: <StartingPrice mode="hourly" />, selfDrive: <StartingPrice mode="selfDrive" /> }}
        offers={<HomeOffers />}
        centres={<HomeCentres />}
        questions={<CommonQuestions />}
        photos={{
          // The street goes on to the left of its box, behind the search.
          hero: <PhotoSlot name="hero" sizes={WIDE} eager fallback={<CarScene type="SEDAN" drive className="overflow-visible" />} />,
          cab: <PhotoSlot name="service-cab" sizes={THIRD} fallback={serviceCar("HATCHBACK")} />,
          hourly: <PhotoSlot name="service-hourly" sizes={THIRD} fallback={serviceCar("SUV")} />,
          selfDrive: <PhotoSlot name="service-self-drive" sizes={THIRD} fallback={serviceCar("PREMIUM")} />,
          partner: <PhotoSlot name="partner" sizes={HALF} fallback={<CarScene type="SUV" place="home" />} />,
        }}
      />
    </main>
  );
}
