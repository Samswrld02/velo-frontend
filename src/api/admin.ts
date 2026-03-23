import api from "./client";
import type {
  CronJob,
  CronExecutionLog,
  PaginatedResponse,
  User,
  Organization,
} from "./types";

// --- User Management ---

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  role?: "admin" | "user";
}

export interface UpdateUserInput {
  name?: string;
  email_signature?: string | null;
  active?: boolean;
  role?: "admin" | "user" | null;
}

export async function getAdminUsers(
  page = 1,
  perPage?: number,
  search?: string,
): Promise<PaginatedResponse<User>> {
  const searchParams = new URLSearchParams();
  searchParams.append("page", page.toString());
  if (perPage) {
    searchParams.append("per_page", perPage.toString());
  }
  if (search) {
    searchParams.append("filter[search]", search);
  }
  const response = await api.get<PaginatedResponse<User>>(
    `/admin/users?${searchParams.toString()}`,
  );
  return response.data;
}

export async function createAdminUser(data: CreateUserInput): Promise<User> {
  const response = await api.post<User>("/admin/users", data);
  return response.data;
}

export async function updateAdminUser(
  id: string,
  data: UpdateUserInput,
): Promise<User> {
  const response = await api.patch<User>(`/admin/users/${id}`, data);
  return response.data;
}

export async function deactivateAdminUser(id: string): Promise<void> {
  await api.delete(`/admin/users/${id}`);
}

export async function restoreAdminUser(id: string): Promise<User> {
  const response = await api.post<User>(`/admin/users/${id}/restore`);
  return response.data;
}

// --- Organization Management (Admin) ---

export interface AdminOrgInput {
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  external_ref?: string | null;
  brand_colors?: { primary: string; secondary: string };
  default_email_template_id?: string | null;
  discord_critical_role_id?: string | null;
}

export async function getAdminOrganizations(
  page = 1,
  perPage?: number,
): Promise<PaginatedResponse<Organization>> {
  const response = await api.get<PaginatedResponse<Organization>>(
    "/admin/organizations",
    { params: { page, ...(perPage ? { per_page: perPage } : {}) } },
  );
  return response.data;
}

export async function createAdminOrganization(
  data: AdminOrgInput,
): Promise<Organization> {
  const response = await api.post<Organization>(
    "/admin/organizations",
    data,
  );
  return response.data;
}

export async function updateAdminOrganization(
  id: string,
  data: Partial<AdminOrgInput>,
): Promise<Organization> {
  const response = await api.patch<Organization>(
    `/admin/organizations/${id}`,
    data,
  );
  return response.data;
}

export async function deleteAdminOrganization(id: string): Promise<void> {
  await api.delete(`/admin/organizations/${id}`);
}

export async function uploadAdminOrganizationLogo(
  id: string,
  file: File,
): Promise<Organization> {
  const formData = new FormData();
  formData.append("logo", file);
  const response = await api.post<Organization>(
    `/admin/organizations/${id}/logo`,
    formData,
  );
  return response.data;
}

export async function addUserToOrganization(
  orgId: string,
  userId: string,
): Promise<void> {
  await api.post(`/admin/organizations/${orgId}/users`, { user_id: userId });
}

export async function removeUserFromOrganization(
  orgId: string,
  userId: string,
): Promise<void> {
  await api.delete(`/admin/organizations/${orgId}/users/${userId}`);
}

export async function getOrganizationUsers(
  orgId: string,
): Promise<User[]> {
  const response = await api.get<User[]>(
    `/admin/organizations/${orgId}/users`,
  );
  const data = response.data;
  return Array.isArray(data) ? data : (data as unknown as { data: User[] }).data ?? [];
}

// --- Cron Jobs ---

export async function getCronJobs(): Promise<CronJob[]> {
  const response = await api.get<CronJob[]>("/admin/cron-jobs");
  return response.data;
}

export async function getCronJobLogs(
  jobId: string,
  page = 1,
): Promise<PaginatedResponse<CronExecutionLog>> {
  const response = await api.get<PaginatedResponse<CronExecutionLog>>(
    `/admin/cron-jobs/${jobId}/logs`,
    { params: { page } },
  );
  return response.data;
}

export async function triggerCronJob(
  jobId: string,
): Promise<{ message: string }> {
  const response = await api.post<{ message: string }>(
    `/admin/cron-jobs/${jobId}/trigger`,
  );
  return response.data;
}

export async function updateCronJob(
  jobId: string,
  data: { is_active?: boolean; interval_minutes?: number },
): Promise<CronJob> {
  const response = await api.patch<CronJob>(
    `/admin/cron-jobs/${jobId}`,
    data,
  );
  return response.data;
}
