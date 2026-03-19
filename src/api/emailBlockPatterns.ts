import api from "./client";
import type { EmailBlockPattern } from "./types";

export interface EmailBlockPatternInput {
  pattern: string;
  match_type: "contains" | "starts_with" | "exact" | "regex";
  is_active?: boolean;
}

export async function getEmailBlockPatterns(): Promise<EmailBlockPattern[]> {
  const response = await api.get<EmailBlockPattern[]>("/email-block-patterns");
  const data = response.data;
  return Array.isArray(data)
    ? data
    : (data as { data?: EmailBlockPattern[] }).data ?? [];
}

export async function createEmailBlockPattern(
  data: EmailBlockPatternInput,
): Promise<EmailBlockPattern> {
  const response = await api.post<EmailBlockPattern>(
    "/email-block-patterns",
    data,
  );
  return response.data;
}

export async function updateEmailBlockPattern(
  id: string,
  data: Partial<EmailBlockPatternInput>,
): Promise<EmailBlockPattern> {
  const response = await api.patch<EmailBlockPattern>(
    `/email-block-patterns/${id}`,
    data,
  );
  return response.data;
}

export async function deleteEmailBlockPattern(id: string): Promise<void> {
  await api.delete(`/email-block-patterns/${id}`);
}
