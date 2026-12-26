import { Suspense } from "react";
import { Card } from "@car-rentals/ui";
import { HomeView } from "@/features/home";
import { HomeSearch, SearchFormSkeleton } from "@/features/search";

export default function Page() {
  return (
    <main className="flex-1">
      <HomeView
        search={
          <Suspense
            fallback={
              <Card className="w-full max-w-3xl pt-16">
                <SearchFormSkeleton fields={2} />
              </Card>
            }
          >
            <HomeSearch />
          </Suspense>
        }
      />
    </main>
  );
}
