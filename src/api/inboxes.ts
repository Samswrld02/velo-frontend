import api from "./client";
import type { Inbox, User } from "./types";

export interface InboxInput {
  name: string;
  email_address: string;
  reply_from_email?: string | null;
  connection_type: "gmail" | "dns";
  is_active?: boolean;
}

export interface UpdateDiscordHookInput {
  discord_webhook_url?: string | null;
  discord_log_webhook_url?: string | null;
}

export async function getInboxes(): Promise<Inbox[]> {
  const response = await api.get<Inbox[]>("/inboxes");
  const data = response.data;
  return Array.isArray(data) ? data : (data as { data?: Inbox[] }).data ?? [];
}

export async function createInbox(data: InboxInput): Promise<Inbox> {
  const response = await api.post<Inbox>("/inboxes", data);
  return response.data;
}

export async function updateInbox(
  id: string,
  data: Partial<InboxInput>,
): Promise<Inbox> {
  const response = await api.patch<Inbox>(`/inboxes/${id}`, data);
  return response.data;
}

export async function deleteInbox(id: string): Promise<void> {
  await api.delete(`/inboxes/${id}`);
}

export async function getInboxUsers(inboxId: string): Promise<User[]> {
  const response = await api.get<User[]>(`/inboxes/${inboxId}/users`);
  const data = response.data;
  return Array.isArray(data) ? data : (data as { data?: User[] }).data ?? [];
}

export async function addInboxUser(
  inboxId: string,
  userId: string,
): Promise<void> {
  await api.post(`/inboxes/${inboxId}/users`, { user_id: userId });
}

export async function removeInboxUser(
  inboxId: string,
  userId: string,
): Promise<void> {
  await api.delete(`/inboxes/${inboxId}/users/${userId}`);
}

export async function syncGmailInbox(inboxId: string): Promise<void> {
  await api.post(`/inboxes/${inboxId}/sync-gmail`);
}

export async function updateDiscordHook(
  inboxId: string,
  data: UpdateDiscordHookInput,
): Promise<Inbox> {
  const response = await api.patch<Inbox>(
    `/inboxes/${inboxId}/discord`,
    data,
  );
  return response.data;
}
