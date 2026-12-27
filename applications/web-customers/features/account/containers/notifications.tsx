"use client";

import { LoadError } from "@car-rentals/web-kit/views";
import { useNotificationList } from "../hooks/use-notification-list";
import { AccountListSkeleton } from "../views/account-list-skeleton";
import { NotificationsView } from "../views/notifications-view";
import { Preferences } from "./preferences";

export function Notifications() {
  const list = useNotificationList();
  return (
    <>
      {list.status === "LOADING" ? (
        <AccountListSkeleton />
      ) : list.status === "ERROR" ? (
        <LoadError title="We couldn't load your messages" {...list} />
      ) : (
        <NotificationsView {...list} />
      )}
      <Preferences />
    </>
  );
}
