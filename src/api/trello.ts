import api from "./client";
import type {
  TrelloBoard,
  TrelloList,
  TicketTrelloConnection,
} from "./types";

export async function getTrelloOAuthUrl(): Promise<string> {
  const { data } = await api.get<{ url: string }>("/trello/oauth-url");
  return data.url;
}

export async function getTrelloBoards(): Promise<TrelloBoard[]> {
  const { data } = await api.get("/trello/boards");
  return data ?? [];
}

export async function getTrelloBoardLists(
  boardId: string,
): Promise<TrelloList[]> {
  const { data } = await api.get(`/trello/boards/${boardId}/lists`);
  return data ?? [];
}

export async function createTrelloCard(payload: {
  list_id: string;
  name: string;
  description?: string;
}): Promise<{ id: string; url: string }> {
  const { data } = await api.post("/trello/cards", payload);
  return data;
}

export async function getTicketTrelloConnection(
  ticketId: string,
): Promise<TicketTrelloConnection | null> {
  try {
    const { data } = await api.get(`/tickets/${ticketId}/trello`);
    return data;
  } catch {
    return null;
  }
}

export async function createTicketTrelloConnection(
  ticketId: string,
  payload: {
    board_id: string;
    board_name: string;
    board_url: string;
    card_id: string;
    card_url: string;
  },
): Promise<TicketTrelloConnection> {
  const { data } = await api.post(`/tickets/${ticketId}/trello`, payload);
  return data;
}

export async function deleteTicketTrelloConnection(
  ticketId: string,
): Promise<void> {
  await api.delete(`/tickets/${ticketId}/trello`);
}
