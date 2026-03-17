import api from "./client";
import type { User } from "./types";

export async function getProfiles(): Promise<User[]> {
  const response = await api.get("/profiles");
  return response.data;
}

export async function updateProfile(
  userId: string,
  data: {
    name?: string;
    email_signature?: string;
    preferences?: Record<string, unknown>;
  },
): Promise<User> {
  const response = await api.patch(`/profiles/${userId}`, data);
  return response.data;
}
