import api from "./client";
import type { SlaPolicy } from "./types";

export interface SlaPolicyInput {
  name: string;
  response_time_hours: number | null;
  resolution_time_hours: number | null;
  priority_overrides?: Record<
    string,
    {
      response_time_hours: number | null;
      resolution_time_hours: number | null;
    }
  > | null;
  is_active?: boolean;
  business_hours_start?: string | null;
  business_hours_end?: string | null;
  working_days?: number[] | null;
}

export async function getSlaPolicies(): Promise<SlaPolicy[]> {
  const { data } = await api.get<SlaPolicy[]>("/sla-policies");
  return Array.isArray(data) ? data : ((data as { data: SlaPolicy[] }).data ?? []);
}

export async function createSlaPolicy(
  input: SlaPolicyInput,
): Promise<SlaPolicy> {
  const { data } = await api.post<SlaPolicy>("/sla-policies", input);
  return data;
}

export async function updateSlaPolicy(
  id: string,
  input: Partial<SlaPolicyInput>,
): Promise<SlaPolicy> {
  const { data } = await api.patch<SlaPolicy>(`/sla-policies/${id}`, input);
  return data;
}

export async function deleteSlaPolicy(id: string): Promise<void> {
  await api.delete(`/sla-policies/${id}`);
}
