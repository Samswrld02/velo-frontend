import api from "./client";
import type {
  DashboardStats,
  DashboardTrendPoint,
  DashboardAgentStat,
  DashboardActivity,
  MyDashboardStats,
} from "./types";

export async function getDashboardStats(): Promise<DashboardStats> {
  const { data } = await api.get<DashboardStats>("/dashboard/stats");
  return data;
}

export async function getDashboardTrend(): Promise<DashboardTrendPoint[]> {
  const { data } = await api.get<DashboardTrendPoint[]>("/dashboard/trend");
  return data;
}

export async function getDashboardAgentStats(): Promise<DashboardAgentStat[]> {
  const { data } = await api.get<DashboardAgentStat[]>(
    "/dashboard/agent-stats",
  );
  return data;
}

export async function getDashboardActivityFeed(): Promise<DashboardActivity[]> {
  const { data } = await api.get<DashboardActivity[]>(
    "/dashboard/activity-feed",
  );
  return data;
}

export async function getMyDashboardStats(): Promise<MyDashboardStats> {
  const { data } = await api.get<MyDashboardStats>("/dashboard/my-stats");
  return data;
}
