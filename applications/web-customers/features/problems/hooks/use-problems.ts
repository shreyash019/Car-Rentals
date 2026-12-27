import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toUserError, type SupportRequestView } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { toLoadable, useReplyForm } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

const KEY = ["problems"];

export const useProblemList = () => toLoadable(useQuery({ queryKey: KEY, queryFn: () => services.support.list() }));

export const useProblem = (problemId: string) => toLoadable(useQuery({ queryKey: [...KEY, problemId], queryFn: () => services.support.get(problemId) }));

/** Writing back, or saying that it is solved. */
export function useProblemActions(problem: SupportRequestView) {
  const queryClient = useQueryClient();
  // Everything, because an answer is also in the messages of the account.
  const reload = () => queryClient.invalidateQueries();
  const reply = useReplyForm({ send: (form) => services.support.reply(problem, form), onSent: reload });
  const close = useMutation({
    mutationFn: () => services.support.close(problem.id),
    onSuccess: reload,
    onError: (error) => toast.error("We couldn't close it", { description: toUserError(error).message }),
  });
  return { reply, isClosing: close.isPending, onClose: () => close.mutate() };
}
export type ProblemActions = ReturnType<typeof useProblemActions>;
