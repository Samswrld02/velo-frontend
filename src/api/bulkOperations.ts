import api from "./client";

export interface BulkOperation {
  id: string;
  operation_type: string;
  action: string | null;
  actor_name: string;
  ticket_ids: string[];
  is_undoable: boolean;
  reverted_at: string | null;
  expires_at: string;
  created_at: string;
}

export async function getBulkOperations(): Promise<BulkOperation[]> {
  const { data } = await api.get("/bulk-operations");
  return Array.isArray(data) ? data : data.data ?? [];
}

export async function undoBulkOperation(
  id: string,
): Promise<{ message: string }> {
  const { data } = await api.delete(`/bulk-operations/${id}`);
  return data;
}
