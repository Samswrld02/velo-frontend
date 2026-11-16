import api from "./client";
import type {
  Ticket,
  TicketTag,
  TicketNotepadEntry,
  TicketAssignee,
  TicketActivity,
  PaginatedResponse,
} from "./types";
import type { MentionableUser } from "@/lib/mentions";

export interface TicketQueryParams {
  inbox_id?: string;
  status?: string[];
  priority?: string[];
  assignee_id?: string;
  tag?: string;
  search?: string;
  sort?: string;
  page?: number;
  per_page?: number;
}

export interface CreateTicketData {
  inbox_id: string;
  requester_id: string;
  subject: string;
  description?: string;
  priority?: "low" | "normal" | "high" | "critical";
  type?: "incident" | "question" | "task" | "change";
  channel?: "email" | "portal" | "api" | "phone" | "chat";
  tags?: string[];
}

export interface UpdateTicketData {
  subject?: string;
  description?: string;
  status?: string;
  priority?: string;
  type?: string;
  channel?: string;
  category?: string | null;
  tags?: string[];
}

export function buildParams(params: TicketQueryParams): URLSearchParams {
  const searchParams = new URLSearchParams();

  if (params.inbox_id) {
    searchParams.append("filter[inbox_id]", params.inbox_id);
  }
  if (params.status && params.status.length > 0) {
    for (const s of params.status) {
      searchParams.append("filter[status][]", s);
    }
  }
  if (params.priority && params.priority.length > 0) {
    for (const p of params.priority) {
      searchParams.append("filter[priority][]", p);
    }
  }
  if (params.assignee_id) {
    searchParams.append("filter[assignee_id]", params.assignee_id);
  }
  if (params.tag) {
    searchParams.append("filter[tag]", params.tag);
  }
  if (params.search) {
    searchParams.append("filter[search]", params.search);
  }
  if (params.sort) {
    searchParams.append("sort", params.sort);
  }
  if (params.page) {
    searchParams.append("page", params.page.toString());
  }
  if (params.per_page) {
    searchParams.append("per_page", params.per_page.toString());
  }

  return searchParams;
}

export async function getTickets(
  params: TicketQueryParams,
): Promise<PaginatedResponse<Ticket>> {
  const searchParams = buildParams(params);
  const response = await api.get(`/tickets?${searchParams.toString()}`);
  return response.data;
}

export async function getTicket(id: string): Promise<Ticket> {
  const response = await api.get(`/tickets/${id}`);
  return response.data;
}

export async function createTicket(data: CreateTicketData): Promise<Ticket> {
  const response = await api.post("/tickets", data);
  return response.data;
}

export async function updateTicket(
  id: string,
  data: UpdateTicketData,
): Promise<Ticket> {
  const response = await api.patch(`/tickets/${id}`, data);
  return response.data;
}

export async function deleteTicket(id: string): Promise<void> {
  await api.delete(`/tickets/${id}`);
}

export async function restoreTicket(id: string): Promise<Ticket> {
  const response = await api.post(`/tickets/${id}/restore`);
  return response.data;
}

/**
 * Get count of open (new + in_progress) tickets for a single inbox.
 * Uses per_page=1 and reads meta.total from the paginator for efficiency.
 * Delegates to buildParams for consistent filter serialisation.
 */
export async function getOpenTicketCount(inboxId: string): Promise<number> {
  const searchParams = buildParams({
    inbox_id: inboxId,
    status: ["new", "in_progress"],
    per_page: 1,
  });

  const response = await api.get(`/tickets?${searchParams.toString()}`);
  return response.data?.meta?.total ?? 0;
}

// --- Tags ---

export async function getTags(): Promise<TicketTag[]> {
  const response = await api.get("/tags");
  const data = response.data;
  return Array.isArray(data) ? data : data.data ?? [];
}

export async function createTag(data: {
  name: string;
  color: string;
}): Promise<TicketTag> {
  const response = await api.post("/tags", data);
  return response.data;
}

// --- Notepad ---

export async function getTicketNotepadEntries(
  ticketId: string,
): Promise<TicketNotepadEntry[]> {
  const { data } = await api.get(`/tickets/${ticketId}/notepad`);
  return Array.isArray(data) ? data : data.data ?? [];
}

export async function createNotepadEntry(
  ticketId: string,
  payload: Record<string, unknown> | FormData,
): Promise<TicketNotepadEntry> {
  const { data } = await api.post(`/tickets/${ticketId}/notepad`, payload);
  return data;
}

export async function updateNotepadEntry(
  ticketId: string,
  entryId: string,
  updates: { content?: string; language?: string; order_index?: number },
): Promise<TicketNotepadEntry> {
  const { data } = await api.patch(
    `/tickets/${ticketId}/notepad/${entryId}`,
    updates,
  );
  return data;
}

export async function deleteNotepadEntry(
  ticketId: string,
  entryId: string,
): Promise<void> {
  await api.delete(`/tickets/${ticketId}/notepad/${entryId}`);
}

export async function reorderNotepadEntries(
  ticketId: string,
  entryIds: string[],
): Promise<void> {
  await api.patch(`/tickets/${ticketId}/notepad/reorder`, {
    entries: entryIds,
  });
}

// --- Activity ---

export async function getTicketActivity(ticketId: string): Promise<TicketActivity[]> {
  const { data } = await api.get(`/tickets/${ticketId}/activity`);
  return Array.isArray(data) ? data : data.data ?? [];
}

/** Collega's die je op dit ticket mag @-vermelden: actief, zelfde organisatie, mogen het ticket zien, niet jezelf. */
export async function getMentionableUsers(ticketId: string): Promise<MentionableUser[]> {
  const { data } = await api.get(`/tickets/${ticketId}/mentionable-users`);
  return data;
}

// --- Assignees ---

export async function getTicketAssignees(
  ticketId: string,
): Promise<TicketAssignee[]> {
  const { data } = await api.get(`/tickets/${ticketId}/assignees`);
  return Array.isArray(data) ? data : data.data ?? [];
}

export async function addTicketAssignee(
  ticketId: string,
  userId: string,
): Promise<TicketAssignee> {
  const { data } = await api.post(`/tickets/${ticketId}/assignees`, {
    user_id: userId,
  });
  return data;
}

export async function removeTicketAssignee(
  ticketId: string,
  assigneeId: string,
): Promise<void> {
  await api.delete(`/tickets/${ticketId}/assignees/${assigneeId}`);
}

// --- Bulk Operations ---

export interface BulkUpdateData {
  ticket_ids: string[];
  action: "status" | "priority" | "assign" | "unassign" | "add_tags" | "remove_tags";
  status?: string;
  priority?: string;
  assignee_id?: string;
  tags?: string[];
}

export interface BulkUpdateResponse {
  message: string;
  updated: number;
  total: number;
  bulk_operation_id: string | null;
}

export interface MergeTicketsData {
  source_ticket_ids: string[];
  target_ticket_id: string;
}

export interface MergeTicketsResponse {
  message: string;
  target_ticket_id: string;
  merged_count: number;
}

export async function bulkUpdateTickets(
  data: BulkUpdateData,
): Promise<BulkUpdateResponse> {
  const response = await api.post("/tickets/bulk", data);
  return response.data;
}

export async function mergeTickets(
  data: MergeTicketsData,
): Promise<MergeTicketsResponse> {
  const response = await api.post("/tickets/merge", data);
  return response.data;
}

// --- CSV Export (via backend streaming endpoint) ---

export async function exportTickets(
  params: TicketQueryParams,
  filename?: string,
): Promise<void> {
  if (typeof document === "undefined") return;

  const exportParams: TicketQueryParams = { ...params };
  delete exportParams.page;
  delete exportParams.per_page;

  const searchParams = buildParams(exportParams);
  const response = await api.get(`/export/tickets?${searchParams.toString()}`, {
    responseType: "blob",
  });

  const contentDisposition = response.headers["content-disposition"] as
    | string
    | undefined;
  const match = contentDisposition?.match(
    /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/,
  );
  const headerFilename = match
    ? match[1].replace(/['"]/g, "")
    : null;
  const resolvedFilename =
    headerFilename ?? filename ?? "tickets-export.csv";

  const blob = new Blob([response.data as BlobPart], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = resolvedFilename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 100);
}
