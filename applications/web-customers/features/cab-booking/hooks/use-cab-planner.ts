import { useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { OfferView } from "@car-rentals/core";
import { toSearchHref } from "@car-rentals/web-kit";
import { CAB_MODE, readForm, useSearchResults } from "@/features/search";
import { services } from "@/lib/services";

/** The cab page: the search in the link, its car types, and the one that is chosen. */
export function useCabPlanner() {
  const params = useSearchParams();
  const results = useSearchResults(CAB_MODE, { find: services.search.findCabOffers, isUsedOnce: true });
  const [chosenType, setChosenType] = useState<OfferView["id"]>();
  const [isEditing, setIsEditing] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);

  const common = {
    titleRef,
    isEditing,
    onToggleEdit: () => setIsEditing(!isEditing),
    onSearch() {
      setIsEditing(false);
      // The form goes away, and the focus would go with it.
      titleRef.current?.focus();
    },
  };
  if (results.status !== "READY") return { ...common, ...results };

  const { offers, map, distance } = results.data;
  const [pickup = "", drop = ""] = map.markers.map((marker) => marker.label);
  const chosen = offers.find((offer) => offer.id === chosenType) ?? offers[0];
  return {
    ...common,
    status: "READY",
    trip: { pickup, drop, distance },
    map,
    offers,
    chosen: chosen && {
      ...chosen,
      href: toSearchHref("/cab/confirm", { quote: chosen.quoteId, ...readForm(params, CAB_MODE.empty) }),
    },
    onChoose: (type: string) => setChosenType(offers.find((offer) => offer.id === type)?.id),
  } as const;
}
