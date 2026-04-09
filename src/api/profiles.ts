import api from "./client";
import type { User } from "./types";

export async function getProfiles(): Promise<User[]> {
  const response = await api.get("/profiles");
  const data = response.data;
  return Array.isArray(data) ? data : data.data ?? [];
}

export async function updateProfile(
  userId: string,
  data: {
    name?: string;
    email_signature?: string | null;
    function_title?: string | null;
    phone?: string | null;
    organization_email_signature?: string | null;
    preferences?: Record<string, unknown>;
  },
): Promise<User> {
  const response = await api.patch(`/profiles/${userId}`, data);
  return response.data;
}
