import api from "./client";
import type { SavedView, SavedViewFilterConfig } from "./types";

export async function getSavedViews(): Promise<SavedView[]> {
  const response = await api.get<SavedView[] | { data: SavedView[] }>(
    "/saved-views"
  );
  const data = response.data;
  return Array.isArray(data) ? data : data.data ?? [];
}

export async function createSavedView(payload: {
  name: string;
  filter_config: SavedViewFilterConfig;
  is_default?: boolean;
  default_inbox_id?: string | null;
}): Promise<SavedView> {
  const response = await api.post<SavedView>("/saved-views", payload);
  return response.data;
}

export async function updateSavedView(
  id: string,
  payload: {
    name?: string;
    filter_config?: SavedViewFilterConfig;
    is_default?: boolean;
    default_inbox_id?: string | null;
  }
): Promise<SavedView> {
  const response = await api.put<SavedView>(`/saved-views/${id}`, payload);
  return response.data;
}

export async function deleteSavedView(id: string): Promise<void> {
  await api.delete(`/saved-views/${id}`);
}

export async function shareSavedView(id: string): Promise<SavedView> {
  const response = await api.post<SavedView>(`/saved-views/${id}/share`);
  return response.data;
}

export async function unshareSavedView(id: string): Promise<SavedView> {
  const response = await api.delete<SavedView>(`/saved-views/${id}/share`);
  return response.data;
}

export async function getSharedViews(): Promise<SavedView[]> {
  const response = await api.get<SavedView[] | { data: SavedView[] }>(
    "/shared-views"
  );
  const data = response.data;
  return Array.isArray(data) ? data : data.data ?? [];
}
