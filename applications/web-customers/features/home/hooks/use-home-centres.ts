import { useQuery } from "@tanstack/react-query";
import { toLoadable } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

const SHOWN = 4;

export function useHomeCentres() {
  return toLoadable(
    useQuery({
      queryKey: ["centres"],
      queryFn: () => services.centres.list(),
      select: ({ centres }) => ({
        centres: centres.slice(0, SHOWN).map((centre) => ({ ...centre, href: `/centres/${centre.id}` })),
        allLabel: centres.length > SHOWN ? `See all ${centres.length} centres` : "See them on the map",
      }),
    }),
  );
}
export type HomeCentresData = Extract<ReturnType<typeof useHomeCentres>, { status: "READY" }>["data"];
