import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toUserError, type AdminSubjectView, type ReasonForm } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { services } from "@/lib/services";

/** Yes or no to a check, and blocking. */
export function useDecisions({ id, type, name }: Pick<AdminSubjectView, "id" | "type" | "name">) {
  const queryClient = useQueryClient();
  const change = {
    onSuccess: () => queryClient.invalidateQueries(),
    onError: (error: Error) => toast.error("That didn't work", { description: toUserError(error).message }),
  };
  const approve = useMutation({
    mutationFn: () => services.adminPeople.approve(id),
    ...change,
    async onSuccess() {
      await change.onSuccess();
      toast.success(`${name} is approved`);
    },
  });
  const unblock = useMutation({
    mutationFn: async () => {
      if (type !== "VEHICLE") await services.adminPeople.unblock({ type, id });
    },
    ...change,
    async onSuccess() {
      await change.onSuccess();
      toast.success(`${name} isn't blocked any more`);
    },
  });
  return {
    onApprove: () => approve.mutate(),
    isApproving: approve.isPending,
    onReject: (form: ReasonForm) => services.adminPeople.reject(id, form),
    onBlock: async (form: ReasonForm) => {
      if (type !== "VEHICLE") await services.adminPeople.block({ type, id }, form);
    },
    onUnblock: () => unblock.mutate(),
    isUnblocking: unblock.isPending,
  };
}
