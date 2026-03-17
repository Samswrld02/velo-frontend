import api from "./client";
import type { Organization } from "./types";

export async function getOrganizations(): Promise<Organization[]> {
  const { data } = await api.get<Organization[]>("/organizations");
  return data;
}

export async function updateOrganization(
  id: string,
  payload: Partial<
    Pick<Organization, "name" | "email" | "logo_url" | "brand_colors">
  >,
): Promise<Organization> {
  const { data } = await api.patch<Organization>(
    `/organizations/${id}`,
    payload,
  );
  return data;
}

export async function uploadLogo(
  id: string,
  file: File,
): Promise<Organization> {
  const form = new FormData();
  form.append("logo", file);
  const { data } = await api.post<Organization>(
    `/organizations/${id}/logo`,
    form,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  return data;
}
