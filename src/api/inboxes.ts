import api from "./client";
import type { Inbox, PaginatedResponse } from "./types";

interface GetInboxesParams {
  connection_type?: string;
  is_active?: boolean;
  per_page?: number;
}

export async function getInboxes(
  params?: GetInboxesParams,
): Promise<Inbox[]> {
  const searchParams = new URLSearchParams();
  if (params?.connection_type) {
    searchParams.append("filter[connection_type]", params.connection_type);
  }
  if (params?.is_active !== undefined) {
    searchParams.append("filter[is_active]", params.is_active ? "1" : "0");
  }
  searchParams.append("per_page", String(params?.per_page ?? 100));

  const { data } = await api.get<PaginatedResponse<Inbox> | Inbox[]>(
    `/inboxes?${searchParams}`,
  );
  if (Array.isArray(data)) return data;
  return data.data ?? [];
}

export async function syncGmailInbox(inboxId: string): Promise<void> {
  await api.post(`/inboxes/${inboxId}/sync-gmail`);
}
