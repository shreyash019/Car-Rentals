import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toUserError } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { toLoadable } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

/** A request is open for a minute, so look for one often. */
const ONLINE_MS = 3_000;
const OFFLINE_MS = 15_000;

export function useDriverHome() {
  const queryClient = useQueryClient();
  const reload = () => queryClient.invalidateQueries({ queryKey: ["driver"] });
  const home = toLoadable(
    useQuery({
      queryKey: ["driver", "home"],
      queryFn: () => services.driverTrips.getHome(),
      refetchInterval: ({ state }) => (state.data?.isOnline ? ONLINE_MS : OFFLINE_MS),
    }),
  );
  const online = useMutation({
    mutationFn: (isOnline: boolean) => services.driver.setOnline(isOnline),
    onSuccess: reload,
    onError(error) {
      toast.error("We couldn't change that", { description: toUserError(error).message });
      return reload();
    },
  });
  if (home.status !== "READY") return home;
  const { isOnline, isApproved, licence, blockedReason, request, current } = home.data;
  return {
    status: "READY",
    home: home.data,
    needsYou: licence?.needsYou
      ? [{ id: "licence", tone: "warning" as const, title: "You can't go online yet", message: licence.message, link: { href: "/driver/documents", label: "See your licence" } }]
      : [],
    /** Our team works on the licence, so the driver only has to wait. */
    checkNote: licence && !licence.needsYou ? licence.message : undefined,
    // Shows the choice at once, before the answer is there.
    isOnline: online.isPending ? online.variables : isOnline,
    canSwitch: isApproved && !blockedReason && !online.isPending,
    onSwitch: (value: boolean) => online.mutate(value),
    switchNote: !isOnline ? "You get no new requests. Your trips stay." : current ? "You get new requests again after this trip." : "You get requests for trips near you.",
    isWaiting: !request && !current,
  } as const;
}
export type DriverHomeState = Extract<ReturnType<typeof useDriverHome>, { status: "READY" }>;
