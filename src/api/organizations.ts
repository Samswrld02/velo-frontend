import api from "./client";
import type { Organization } from "./types";

export async function getOrganizations(): Promise<Organization[]> {
  const response = await api.get("/organizations");
  return response.data;
}

export async function updateOrganization(
  id: string,
  data: Partial<Pick<Organization, "name" | "email" | "brand_colors">>,
): Promise<Organization> {
  const response = await api.patch(`/organizations/${id}`, data);
  return response.data;
}

export async function uploadLogo(id: string, file: File): Promise<Organization> {
  const formData = new FormData();
  formData.append("logo", file);
  const response = await api.post(`/organizations/${id}/logo`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
}
