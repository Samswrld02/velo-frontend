import api from "./client";
import type {
  CrmPipeline,
  CrmDeal,
  CrmActivity,
  PaginatedResponse,
} from "./types";

// --- Input types ---

export interface CreateDealInput {
  title: string;
  pipeline_id: string;
  stage_id: string;
  contact_id?: string | null;
  owner_id?: string | null;
  value?: number | null;
  currency?: string;
  expected_close_date?: string | null;
  probability?: number;
  notes?: string | null;
  rotting_days?: number | null;
}

export interface CreateActivityInput {
  activity_type: "task" | "call" | "meeting" | "follow_up" | "email";
  title: string;
  description?: string | null;
  priority?: string;
  due_date?: string | null;
  deal_id?: string | null;
  contact_id?: string | null;
  assigned_to?: string | null;
  is_completed?: boolean;
}

export interface GetDealsParams {
  pipeline_id?: string;
  stage_id?: string;
  contact_id?: string;
  owner_id?: string;
  search?: string;
  sort?: string;
  per_page?: number;
  page?: number;
}

export interface GetActivitiesParams {
  deal_id?: string;
  contact_id?: string;
  type?: string;
  is_completed?: boolean;
  sort?: string;
  per_page?: number;
  page?: number;
}

// --- Pipelines ---

export async function getPipelines(): Promise<CrmPipeline[]> {
  const response = await api.get("/crm/pipelines");
  const data = response.data;
  return Array.isArray(data) ? data : data.data ?? [];
}

export async function getPipeline(id: string): Promise<CrmPipeline> {
  const response = await api.get(`/crm/pipelines/${id}`);
  return response.data;
}

export async function createPipeline(data: {
  name: string;
  description?: string | null;
  is_default?: boolean;
}): Promise<CrmPipeline> {
  const response = await api.post("/crm/pipelines", data);
  return response.data;
}

// --- Deals ---

function buildDealParams(params: GetDealsParams): URLSearchParams {
  const searchParams = new URLSearchParams();
  if (params.pipeline_id) {
    searchParams.append("filter[pipeline_id]", params.pipeline_id);
  }
  if (params.stage_id) {
    searchParams.append("filter[stage_id]", params.stage_id);
  }
  if (params.contact_id) {
    searchParams.append("filter[contact_id]", params.contact_id);
  }
  if (params.owner_id) {
    searchParams.append("filter[owner_id]", params.owner_id);
  }
  if (params.search) {
    searchParams.append("filter[search]", params.search);
  }
  if (params.sort) {
    searchParams.append("sort", params.sort);
  }
  if (params.page) {
    searchParams.append("page", params.page.toString());
  }
  if (params.per_page) {
    searchParams.append("per_page", params.per_page.toString());
  }
  return searchParams;
}

export async function getDeals(
  params: GetDealsParams = {},
): Promise<PaginatedResponse<CrmDeal>> {
  const searchParams = buildDealParams(params);
  const response = await api.get(`/crm/deals?${searchParams.toString()}`);
  return response.data;
}

export async function getDeal(id: string): Promise<CrmDeal> {
  const response = await api.get(`/crm/deals/${id}`);
  return response.data;
}

export async function createDeal(data: CreateDealInput): Promise<CrmDeal> {
  const response = await api.post("/crm/deals", data);
  return response.data;
}

export async function updateDeal(
  id: string,
  data: Partial<CreateDealInput>,
): Promise<CrmDeal> {
  const response = await api.patch(`/crm/deals/${id}`, data);
  return response.data;
}

export async function deleteDeal(id: string): Promise<void> {
  await api.delete(`/crm/deals/${id}`);
}

export async function moveDeal(
  id: string,
  data: { stage_id: string },
): Promise<CrmDeal> {
  const response = await api.patch(`/crm/deals/${id}/move`, data);
  return response.data;
}

// --- Activities ---

function buildActivityParams(params: GetActivitiesParams): URLSearchParams {
  const searchParams = new URLSearchParams();
  if (params.deal_id) {
    searchParams.append("filter[deal_id]", params.deal_id);
  }
  if (params.contact_id) {
    searchParams.append("filter[contact_id]", params.contact_id);
  }
  if (params.type) {
    searchParams.append("filter[type]", params.type);
  }
  if (params.is_completed !== undefined) {
    searchParams.append(
      "filter[is_completed]",
      params.is_completed ? "1" : "0",
    );
  }
  if (params.sort) {
    searchParams.append("sort", params.sort);
  }
  if (params.page) {
    searchParams.append("page", params.page.toString());
  }
  if (params.per_page) {
    searchParams.append("per_page", params.per_page.toString());
  }
  return searchParams;
}

export async function getActivities(
  params: GetActivitiesParams = {},
): Promise<PaginatedResponse<CrmActivity>> {
  const searchParams = buildActivityParams(params);
  const response = await api.get(`/crm/activities?${searchParams.toString()}`);
  return response.data;
}

export async function createActivity(
  data: CreateActivityInput,
): Promise<CrmActivity> {
  const response = await api.post("/crm/activities", data);
  return response.data;
}

export async function updateActivity(
  id: string,
  data: Partial<CreateActivityInput>,
): Promise<CrmActivity> {
  const response = await api.patch(`/crm/activities/${id}`, data);
  return response.data;
}

export async function deleteActivity(id: string): Promise<void> {
  await api.delete(`/crm/activities/${id}`);
}
