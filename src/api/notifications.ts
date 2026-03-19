import api from "./client";
import type { Notification } from "./types";

export interface NotificationsResponse {
  data: Notification[];
  unread_count: number;
}

export async function getNotifications(): Promise<NotificationsResponse> {
  const response = await api.get<NotificationsResponse>("/notifications");
  return response.data;
}

export async function markNotificationRead(id: string): Promise<Notification> {
  const response = await api.patch<Notification>(`/notifications/${id}/read`);
  return response.data;
}

export async function markAllNotificationsRead(): Promise<void> {
  await api.post("/notifications/read-all");
}

export async function deleteNotification(id: string): Promise<void> {
  await api.delete(`/notifications/${id}`);
}
