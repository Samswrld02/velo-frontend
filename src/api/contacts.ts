import api from "./client";
import type { Contact, PaginatedResponse } from "./types";

export async function getContacts(params?: {
  search?: string;
  page?: number;
  per_page?: number;
}): Promise<PaginatedResponse<Contact>> {
  const searchParams = new URLSearchParams();
  if (params?.search) {
    searchParams.append("filter[search]", params.search);
  }
  if (params?.page) {
    searchParams.append("page", params.page.toString());
  }
  if (params?.per_page) {
    searchParams.append("per_page", params.per_page.toString());
  }
  const response = await api.get(`/contacts?${searchParams.toString()}`);
  return response.data;
}
