import api from "./client";
import type { TicketMessage } from "./types";

export async function getMessages(ticketId: string): Promise<TicketMessage[]> {
  const { data } = await api.get(`/tickets/${ticketId}/messages`);
  return Array.isArray(data) ? data : data.data ?? [];
}

export async function sendReply(
  ticketId: string,
  body: string,
  inReplyToMessageId?: string,
): Promise<TicketMessage> {
  const { data } = await api.post(`/tickets/${ticketId}/reply`, {
    body,
    in_reply_to_message_id: inReplyToMessageId ?? null,
  });
  return data;
}

export async function createInternalNote(
  ticketId: string,
  body: string,
): Promise<TicketMessage> {
  const { data } = await api.post(`/tickets/${ticketId}/messages`, {
    body,
    visibility: "internal",
    author_type: "agent",
  });
  return data;
}

export async function deleteMessage(
  ticketId: string,
  messageId: string,
): Promise<void> {
  await api.delete(`/tickets/${ticketId}/messages/${messageId}`);
}
