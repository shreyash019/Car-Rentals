import { useQuery } from "@tanstack/react-query";
import { toLoadable } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

const ASK_WHILE_CHECKED_MS = 5_000;

export const useDriverAccount = () =>
  toLoadable(
    useQuery({
      queryKey: ["driver", "account"],
      queryFn: () => services.driver.getAccount(),
      refetchInterval: ({ state }) => (state.data?.check.isBeingChecked ? ASK_WHILE_CHECKED_MS : false),
    }),
  );
