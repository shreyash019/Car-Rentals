import { useSearchParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { pageSchema, toPage, toUserError, type NotificationView } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { toSearchHref, useScrollToList } from "@car-rentals/web-kit";
import { services } from "@/lib/services";
import { NOTIFICATIONS_HREF } from "./account-items";
import { useNotifications } from "./use-notifications";

const PAGE_SIZE = 8;

function toHref({ about }: NotificationView): string {
  if (about.type === "LICENCE") return "/account/documents";
  return about.type === "SUPPORT" ? `/account/problems/${about.requestId}` : `/bookings/${about.bookingId}`;
}

export function useNotificationList() {
  const queryClient = useQueryClient();
  const { page: chosen } = pageSchema.parse(Object.fromEntries(useSearchParams()));
  const listRef = useScrollToList(chosen);
  const notifications = useNotifications();
  const markRead = useMutation({
    mutationFn: (ids: string[]) => services.notifications.markRead(ids),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });
  if (notifications.status !== "READY") return notifications;

  const newIds = notifications.data.filter((n) => n.isNew).map((n) => n.id);
  const { items, ...page } = toPage(notifications.data, chosen, PAGE_SIZE);
  return {
    status: "READY",
    listRef,
    ...page,
    messages: items.map((message) => ({
      ...message,
      href: toHref(message),
      // Nobody has to know when this fails: the message just stays new.
      onOpen: () => void (message.isNew && markRead.mutate([message.id])),
    })),
    newCount: newIds.length,
    isMarking: markRead.isPending,
    onMarkAll: () => markRead.mutate(newIds, { onError: (error) => toast.error("We couldn't mark them as read", { description: toUserError(error).message }) }),
    getPageHref: (number: number) => toSearchHref(NOTIFICATIONS_HREF, { page: number === 1 ? "" : number }),
  } as const;
}
export type NotificationListState = Extract<ReturnType<typeof useNotificationList>, { status: "READY" }>;
