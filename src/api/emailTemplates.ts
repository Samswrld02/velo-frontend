import api from "./client";
import type { EmailTemplate } from "./types";

export interface EmailTemplateInput {
  name: string;
  subject: string;
  body_html: string;
  body_text?: string | null;
  available_variables?: string[];
}

export async function getEmailTemplates(): Promise<EmailTemplate[]> {
  const response = await api.get<EmailTemplate[]>("/email-templates");
  const data = response.data;
  return Array.isArray(data)
    ? data
    : (data as { data?: EmailTemplate[] }).data ?? [];
}

export async function createEmailTemplate(
  data: EmailTemplateInput,
): Promise<EmailTemplate> {
  const response = await api.post<EmailTemplate>("/email-templates", data);
  return response.data;
}

export async function updateEmailTemplate(
  id: string,
  data: Partial<EmailTemplateInput>,
): Promise<EmailTemplate> {
  const response = await api.patch<EmailTemplate>(
    `/email-templates/${id}`,
    data,
  );
  return response.data;
}

export async function deleteEmailTemplate(id: string): Promise<void> {
  await api.delete(`/email-templates/${id}`);
}
