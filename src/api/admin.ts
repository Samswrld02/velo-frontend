import api from "./client";
import type { CronJob, CronExecutionLog, PaginatedResponse } from "./types";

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
