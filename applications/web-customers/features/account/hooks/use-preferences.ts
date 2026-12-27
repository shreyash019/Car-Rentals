import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toUserError, type NotificationPreferences } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { toLoadable } from "@car-rentals/web-kit";
import { useSession } from "@/features/auth";
import { services } from "@/lib/services";

/** Each switch is saved at once. */
export function usePreferences() {
  const queryClient = useQueryClient();
  const { user } = useSession();
  const queryKey = ["preferences", user?.id];
  const preferences = toLoadable(useQuery({ queryKey, queryFn: () => services.notifications.getPreferences() }));
  const save = useMutation({
    mutationFn: (next: NotificationPreferences) => services.notifications.savePreferences(next),
    onSuccess(saved) {
      queryClient.setQueryData(queryKey, saved);
      toast.success("Your choice is saved");
    },
    onError: (error) => toast.error("We couldn't save your choice", { description: toUserError(error).message }),
  });
  if (preferences.status !== "READY") return preferences;
  // Shows the new choice while it is being saved.
  const shown = save.isPending ? save.variables : preferences.data;
  return {
    status: "READY",
    preferences: shown,
    isBusy: save.isPending,
    onChange: (name: keyof NotificationPreferences, isOn: boolean) => save.mutate({ ...shown, [name]: isOn }),
  } as const;
}
export type PreferencesState = Extract<ReturnType<typeof usePreferences>, { status: "READY" }>;
