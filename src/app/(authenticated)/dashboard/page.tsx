"use client";

import { useEffect, useMemo, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { format, parseISO, formatDistanceToNow } from "date-fns";
import { nl } from "date-fns/locale";
import {
  Ticket,
  Clock,
  CheckCircle,
  XCircle,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Zap,
  Mail,
  Bot,
  MessageSquare,
  User,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { useOrganization } from "@/contexts/OrganizationContext";
import {
  getDashboardStats,
  getDashboardTrend,
  getDashboardAgentStats,
  getDashboardActivityFeed,
} from "@/api/dashboard";
import type {
  DashboardActivity,
  DashboardTrendPoint,
} from "@/api/types";

const EVENT_LABELS: Record<string, string> = {
  status_changed: "Status gewijzigd",
  priority_changed: "Prioriteit gewijzigd",
  assignee_added: "Agent toegewezen",
  assignee_removed: "Agent verwijderd",
  tag_added: "Tag toegevoegd",
  tag_removed: "Tag verwijderd",
  reply_sent: "Reactie verzonden",
  contact_changed: "Contact gewijzigd",
  trello_board_connected: "Trello board gekoppeld",
  trello_board_disconnected: "Trello board ontkoppeld",
  trello_card_created: "Trello kaart aangemaakt",
};

const TYPE_COLORS: Record<string, { bg: string; icon: string }> = {
  status: { bg: "bg-yellow-500/10", icon: "text-yellow-500" },
  priority: { bg: "bg-orange-500/10", icon: "text-orange-500" },
  assignee: { bg: "bg-blue-500/10", icon: "text-blue-500" },
  tag: { bg: "bg-purple-500/10", icon: "text-purple-500" },
  message: { bg: "bg-green-500/10", icon: "text-green-500" },
  trello: { bg: "bg-violet-500/10", icon: "text-violet-500" },
  contact: { bg: "bg-cyan-500/10", icon: "text-cyan-500" },
  other: { bg: "bg-muted", icon: "text-muted-foreground" },
};

function getActivityType(eventType: string): string {
  if (eventType.includes("trello")) return "trello";
  if (eventType === "reply_sent") return "message";
  if (eventType.includes("assignee")) return "assignee";
  if (eventType.includes("tag")) return "tag";
  if (eventType.includes("status")) return "status";
  if (eventType.includes("priority")) return "priority";
  if (eventType.includes("contact")) return "contact";
  return "other";
}

function getActivityDescription(activity: DashboardActivity): string {
  const d = (activity.details ?? {}) as Record<string, unknown>;
  switch (activity.event_type) {
    case "status_changed":
      return `${d.oldStatus ?? "?"} → ${d.newStatus ?? "?"}`;
    case "priority_changed":
      return `${d.oldPriority ?? "?"} → ${d.newPriority ?? "?"}`;
    case "assignee_added":
      return `${d.assigneeName ?? "Agent"} toegevoegd`;
    case "assignee_removed":
      return `${d.assigneeName ?? "Agent"} verwijderd`;
    case "tag_added":
      return `Tag: ${d.tagName ?? "?"}`;
    case "tag_removed":
      return `Tag: ${d.tagName ?? "?"}`;
    case "reply_sent":
      return d.isInternal ? "Interne notitie" : "Publieke reactie";
    case "contact_changed":
      return `Nieuw contact: ${d.newContactName ?? "?"}`;
    case "trello_board_connected":
      return `Board: ${d.boardName ?? "?"}`;
    case "trello_board_disconnected":
      return `Board: ${d.boardName ?? "?"}`;
    case "trello_card_created":
      return `Kaart: ${d.cardTitle ?? "?"} in ${d.listName ?? "?"}`;
    default:
      return JSON.stringify(d).substring(0, 50);
  }
}

function ActivityIcon({
  type,
  className,
}: {
  type: string;
  className?: string;
}) {
  const colors = TYPE_COLORS[type] ?? TYPE_COLORS.other;
  const iconClass = `h-5 w-5 ${colors.icon} ${className ?? ""}`;

  switch (type) {
    case "status":
      return <CheckCircle className={iconClass} />;
    case "priority":
      return <AlertTriangle className={iconClass} />;
    case "assignee":
      return <User className={iconClass} />;
    case "tag":
      return <Ticket className={iconClass} />;
    case "message":
      return <MessageSquare className={iconClass} />;
    case "trello":
      return <Bot className={iconClass} />;
    case "contact":
      return <User className={iconClass} />;
    default:
      return <Mail className={iconClass} />;
  }
}

export default function DashboardPage() {
  const { currentOrganization } = useOrganization();
  const orgId = currentOrganization?.id;

  const {
    data: stats,
    isLoading: statsLoading,
    error: statsError,
  } = useQuery({
    queryKey: ["dashboard-stats", orgId],
    queryFn: getDashboardStats,
    enabled: !!orgId,
    staleTime: 60_000,
  });

  const {
    data: trend,
    isLoading: trendLoading,
    error: trendError,
  } = useQuery({
    queryKey: ["dashboard-trend", orgId],
    queryFn: getDashboardTrend,
    enabled: !!orgId,
    staleTime: 60_000,
  });

  const {
    data: agentStats,
    isLoading: agentsLoading,
    error: agentsError,
  } = useQuery({
    queryKey: ["dashboard-agent-stats", orgId],
    queryFn: getDashboardAgentStats,
    enabled: !!orgId,
    staleTime: 60_000,
  });

  const {
    data: activities,
    isLoading: activitiesLoading,
    error: activitiesError,
  } = useQuery({
    queryKey: ["dashboard-activity", orgId],
    queryFn: getDashboardActivityFeed,
    enabled: !!orgId,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (statsError) toast.error("Fout bij ophalen van statistieken");
  }, [statsError]);

  useEffect(() => {
    if (trendError) toast.error("Fout bij ophalen van trendgegevens");
  }, [trendError]);

  useEffect(() => {
    if (agentsError) toast.error("Fout bij ophalen van agentstatistieken");
  }, [agentsError]);

  useEffect(() => {
    if (activitiesError) toast.error("Fout bij ophalen van activiteiten");
  }, [activitiesError]);

  const isLoading =
    statsLoading || trendLoading || agentsLoading || activitiesLoading;

  const totalTickets = useMemo(() => {
    if (!stats) return 0;
    return (
      stats.new_count +
      stats.in_progress_count +
      stats.resolved_count +
      stats.closed_count
    );
  }, [stats]);

  const trendChartData = useMemo(() => {
    if (!trend) return [];
    return trend.map((point: DashboardTrendPoint) => ({
      ...point,
      label: format(parseISO(point.date), "d MMM", { locale: nl }),
    }));
  }, [trend]);

  const formatHours = useCallback((value: number | null | undefined) => {
    return value != null ? `${value.toFixed(1)}u` : "—";
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <main className="container mx-auto p-6">
          <div className="mb-6">
            <Skeleton className="h-9 w-48 mb-2" />
            <Skeleton className="h-5 w-80" />
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-4 rounded" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-8 w-16 mb-1" />
                  <Skeleton className="h-3 w-20" />
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-4 w-4 rounded" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-8 w-16 mb-1" />
                  <Skeleton className="h-3 w-20" />
                </CardContent>
              </Card>
            ))}
          </div>
          <Card className="mb-6">
            <CardHeader>
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-56" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-[300px] w-full" />
            </CardContent>
          </Card>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-64" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-[420px] w-full" />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <Skeleton className="h-5 w-36" />
                <Skeleton className="h-4 w-48" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-[372px] w-full" />
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto p-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">
            Overzicht van alle tickets en statistieken
          </p>
        </div>

        {/* KPI Cards Row 1 */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Nieuw</CardTitle>
              <Ticket className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.new_count ?? 0}</div>
              <p className="text-xs text-muted-foreground">
                Wachten op agent
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                In behandeling
              </CardTitle>
              <Clock className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats?.in_progress_count ?? 0}
              </div>
              <p className="text-xs text-muted-foreground">Actief bezig</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Opgelost</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats?.resolved_count ?? 0}
              </div>
              <p className="text-xs text-muted-foreground">Afgehandeld</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Gesloten</CardTitle>
              <XCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats?.closed_count ?? 0}
              </div>
              <p className="text-xs text-muted-foreground">
                Definitief afgesloten
              </p>
            </CardContent>
          </Card>
        </div>

        {/* KPI Cards Row 2 */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Gem. Responstijd
              </CardTitle>
              <Zap className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatHours(stats?.avg_response_time_hours)}
              </div>
              <p className="text-xs text-muted-foreground">Eerste reactie</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Gem. Oplostijd
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatHours(stats?.avg_resolution_time_hours)}
              </div>
              <p className="text-xs text-muted-foreground">Tot oplossing</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Deze week</CardTitle>
              <TrendingDown className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats?.this_week_count ?? 0}
              </div>
              <p className="text-xs text-muted-foreground">Nieuwe tickets</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                SLA Overschreden
              </CardTitle>
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-500">
                {stats?.sla_breached_count ?? 0}
              </div>
              <p className="text-xs text-muted-foreground">
                {totalTickets > 0
                  ? (
                      ((stats?.sla_breached_count ?? 0) / totalTickets) *
                      100
                    ).toFixed(1)
                  : "0.0"}
                % van totaal
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Ticket Trend Chart */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Ticket Trend</CardTitle>
            <CardDescription>
              Aangemaakt vs opgelost (laatste 14 dagen)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendChartData}>
                  <defs>
                    <linearGradient
                      id="colorCreated"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="hsl(var(--primary))"
                        stopOpacity={0.3}
                      />
                      <stop
                        offset="95%"
                        stopColor="hsl(var(--primary))"
                        stopOpacity={0}
                      />
                    </linearGradient>
                    <linearGradient
                      id="colorResolved"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="hsl(142, 76%, 36%)"
                        stopOpacity={0.3}
                      />
                      <stop
                        offset="95%"
                        stopColor="hsl(142, 76%, 36%)"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-border"
                  />
                  <XAxis
                    dataKey="label"
                    className="text-xs"
                    tick={{ fill: "hsl(var(--muted-foreground))" }}
                  />
                  <YAxis
                    className="text-xs"
                    tick={{ fill: "hsl(var(--muted-foreground))" }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                    labelStyle={{ color: "hsl(var(--foreground))" }}
                  />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="created"
                    name="Aangemaakt"
                    stroke="hsl(var(--primary))"
                    fillOpacity={1}
                    fill="url(#colorCreated)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="resolved"
                    name="Opgelost"
                    stroke="hsl(142, 76%, 36%)"
                    fillOpacity={1}
                    fill="url(#colorResolved)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Activity Feed + Agent Performance */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Activity Feed */}
          <Card>
            <CardHeader>
              <CardTitle>Activiteiten Feed</CardTitle>
              <CardDescription>
                Recente gebeurtenissen en automatiseringen
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[420px]">
                <div className="divide-y divide-border">
                  {activities && activities.length > 0 ? (
                    activities.map((activity) => {
                      const type = getActivityType(activity.event_type);
                      const colors =
                        TYPE_COLORS[type] ?? TYPE_COLORS.other;

                      return (
                        <div
                          key={activity.id}
                          className="flex items-start gap-4 p-4 hover:bg-muted/50 transition-colors"
                        >
                          <div
                            className={`flex items-center justify-center w-10 h-10 rounded-full shrink-0 ${colors.bg}`}
                          >
                            <ActivityIcon type={type} />
                          </div>
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-semibold">
                                  {EVENT_LABELS[activity.event_type] ??
                                    activity.event_type}
                                </p>
                                {activity.actor_name && (
                                  <span className="text-xs text-muted-foreground">
                                    door {activity.actor_name}
                                  </span>
                                )}
                              </div>
                              {activity.ticket_number && (
                                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                                  #{activity.ticket_number}
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground line-clamp-2">
                              {getActivityDescription(activity)}
                            </p>
                            <p className="text-xs text-muted-foreground/70">
                              {formatDistanceToNow(
                                new Date(activity.created_at),
                                {
                                  addSuffix: true,
                                  locale: nl,
                                },
                              )}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                      <Mail className="h-10 w-10 mb-3 opacity-40" />
                      <p className="text-sm">Geen recente activiteiten</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Agent Performance */}
          <Card>
            <CardHeader>
              <CardTitle>Agent Prestaties</CardTitle>
              <CardDescription>Overzicht per teamlid</CardDescription>
            </CardHeader>
            <CardContent>
              {agentStats && agentStats.length > 0 ? (
                <ScrollArea className="h-[372px]">
                  <div className="grid gap-3">
                    {agentStats.map((agent) => {
                      const resolvedPercent =
                        agent.assigned_count > 0
                          ? Math.round(
                              (agent.resolved_count / agent.assigned_count) *
                                100,
                            )
                          : 0;

                      return (
                        <div
                          key={agent.agent_id}
                          className="flex items-center gap-4 p-4 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 shrink-0">
                            <User className="h-5 w-5 text-primary" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold truncate">
                              {agent.agent_name}
                            </p>
                            <div className="flex items-center gap-4 mt-1">
                              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                <Ticket className="h-3 w-3" />
                                <span>{agent.assigned_count} totaal</span>
                              </div>
                              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                <CheckCircle className="h-3 w-3" />
                                <span>{agent.resolved_count} opgelost</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <div className="flex items-center gap-1.5">
                              <CheckCircle className="h-4 w-4 text-green-500" />
                              <span className="text-sm font-medium">
                                {agent.resolved_count}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                opgelost
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              <Zap className="h-3 w-3" />
                              <span>
                                {agent.avg_response_time_hours != null
                                  ? `${agent.avg_response_time_hours.toFixed(1)}u resp.`
                                  : "—"}
                              </span>
                              <span className="ml-1 px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium">
                                {resolvedPercent}%
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </ScrollArea>
              ) : (
                <div className="flex flex-col items-center justify-center h-[372px] text-muted-foreground">
                  <User className="h-10 w-10 mb-3 opacity-40" />
                  <p className="text-sm">Geen toegewezen tickets</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
