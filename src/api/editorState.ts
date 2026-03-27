import api from "./client";

export interface EditorStateResponse {
  state: string | null;
  updated_at: string | null;
}

export async function getEditorState(
  ticketId: string,
  type: "reply" | "note",
): Promise<EditorStateResponse> {
  const { data } = await api.get(
    `/tickets/${ticketId}/editor-state/${type}`,
  );
  return data;
}

export async function updateEditorState(
  ticketId: string,
  type: "reply" | "note",
  state: string,
): Promise<EditorStateResponse> {
  const { data } = await api.patch(
    `/tickets/${ticketId}/editor-state/${type}`,
    { state },
  );
  return data;
}

export async function deleteEditorState(
  ticketId: string,
  type: "reply" | "note",
): Promise<void> {
  await api.delete(`/tickets/${ticketId}/editor-state/${type}`);
}
