import { db } from "@/db/client";
import { notifications, type NotificationType } from "@/db/schema";

type CreateNotificationInput = {
  recipientId: string;
  type: NotificationType;
  actorId?: string;
  postId?: string;
  payload?: Record<string, unknown>;
};

export async function createNotification({
  recipientId,
  type,
  actorId,
  postId,
  payload,
}: CreateNotificationInput): Promise<void> {
  await db.insert(notifications).values({
    recipientId,
    type,
    actorId,
    postId,
    payload: payload ?? {},
  });
}
