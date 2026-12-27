import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PROBLEM_FILTERS, toUserError, type AdminProblemView } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { toLoadable, useReplyForm } from "@car-rentals/web-kit";
import { useAdminList } from "@/features/list";
import { toHref } from "@/lib/links";
import { services } from "@/lib/services";

export function useProblemList() {
  const list = useAdminList({ queryKey: ["problems"], load: () => services.adminSupport.list(), path: "/support", options: PROBLEM_FILTERS });
  if (list.status !== "READY") return list;
  return { ...list, items: list.items.map((problem) => ({ ...problem, href: toHref({ type: "PROBLEM", id: problem.id }) })) };
}
export type ProblemRow = Extract<ReturnType<typeof useProblemList>, { status: "READY" }>["items"][number];

export const useProblem = (problemId: string) => toLoadable(useQuery({ queryKey: ["admin", "problems", problemId], queryFn: () => services.adminSupport.get(problemId) }));

export function useProblemActions(problem: AdminProblemView) {
  const queryClient = useQueryClient();
  const reload = () => queryClient.invalidateQueries();
  const answer = useReplyForm({ send: (form) => services.adminSupport.answer(problem, form), onSent: reload });
  const close = useMutation({
    mutationFn: () => services.adminSupport.close(problem.id),
    onSuccess: reload,
    onError: (error) => toast.error("We couldn't close it", { description: toUserError(error).message }),
  });
  return {
    customerHref: toHref({ type: "CUSTOMER", id: problem.customer.id }),
    bookingHref: problem.bookingId && toHref({ type: "BOOKING", id: problem.bookingId }),
    answer,
    isClosing: close.isPending,
    onClose: () => close.mutate(),
  };
}
export type ProblemActions = ReturnType<typeof useProblemActions>;
