import api from "./client";
import type { Contact, PaginatedResponse } from "./types";

export interface ContactInput {
  name: string;
  email: string;
  phone?: string | null;
  company_name?: string | null;
  function_title?: string | null;
  priority?: string;
  is_flagged?: boolean;
}

export async function getContacts(params?: {
  search?: string;
  is_flagged?: boolean;
  page?: number;
  per_page?: number;
}): Promise<PaginatedResponse<Contact>> {
  const searchParams = new URLSearchParams();
  if (params?.search) {
    searchParams.append("filter[search]", params.search);
  }
  if (params?.is_flagged) {
    searchParams.append("filter[is_flagged]", "1");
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

export async function createContact(data: ContactInput): Promise<Contact> {
  const response = await api.post("/contacts", data);
  return response.data;
}

export async function updateContact(
  id: string,
  data: Partial<ContactInput>,
): Promise<Contact> {
  const response = await api.patch(`/contacts/${id}`, data);
  return response.data;
}

export async function deleteContact(id: string): Promise<void> {
  await api.delete(`/contacts/${id}`);
}

export async function restoreContact(id: string): Promise<Contact> {
  const response = await api.post(`/contacts/${id}/restore`);
  return response.data;
}
