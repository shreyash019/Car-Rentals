"use client";

import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { toUserError } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { services } from "@/lib/services";
import { useSetSession } from "./use-session";

export function useLogout() {
  const router = useRouter();
  const setSession = useSetSession();
  const logout = useMutation({
    mutationFn: () => services.session.logout(),
    onSuccess() {
      setSession(null);
      toast.success("You're logged out");
      router.push("/login");
    },
    onError: (error) => toast.error("We couldn't log you out", { description: toUserError(error).message }),
  });
  return { onLogout: () => logout.mutate(), isLoggingOut: logout.isPending };
}
