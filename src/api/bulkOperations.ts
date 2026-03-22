import api from "./client";

export interface BulkOperation {
  id: string;
  operation_type: "bulk_update" | "bulk_merge";
  action: string | null;
  actor_name: string;
  ticket_ids: string[];
  ticket_count: number;
  is_undoable: boolean;
  can_undo: boolean;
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
