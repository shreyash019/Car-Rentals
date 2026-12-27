import type { NotificationPreferences } from "@car-rentals/contracts";
import type { NotificationGateway } from "../gateways";
import { toNotificationView, type NotificationView } from "../mappers/notification";

export type { NotificationPreferences } from "@car-rentals/contracts";

/** Messages for the current customer. */
export function createNotificationService(gateway: NotificationGateway) {
  return {
    async list(): Promise<NotificationView[]> {
      return (await gateway.listNotifications()).map(toNotificationView);
    },
    async markRead(notificationIds: string[]): Promise<void> {
      if (notificationIds.length > 0) await gateway.markRead({ notificationIds });
    },
    getPreferences: (): Promise<NotificationPreferences> => gateway.getPreferences(),
    savePreferences: (preferences: NotificationPreferences): Promise<NotificationPreferences> => gateway.savePreferences(preferences),
  };
}
export type NotificationService = ReturnType<typeof createNotificationService>;
