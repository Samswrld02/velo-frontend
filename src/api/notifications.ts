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
