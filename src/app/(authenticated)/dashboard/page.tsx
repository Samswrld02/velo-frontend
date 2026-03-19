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
  status: { bg: "dashboard__activity-icon--status", icon: "dashboard__activity-icon-svg--status" },
  priority: { bg: "dashboard__activity-icon--priority", icon: "dashboard__activity-icon-svg--priority" },
  assignee: { bg: "dashboard__activity-icon--assignee", icon: "dashboard__activity-icon-svg--assignee" },
  tag: { bg: "dashboard__activity-icon--tag", icon: "dashboard__activity-icon-svg--tag" },
  message: { bg: "dashboard__activity-icon--message", icon: "dashboard__activity-icon-svg--message" },
  trello: { bg: "dashboard__activity-icon--trello", icon: "dashboard__activity-icon-svg--trello" },
  contact: { bg: "dashboard__activity-icon--contact", icon: "dashboard__activity-icon-svg--contact" },
  other: { bg: "dashboard__activity-icon--other", icon: "dashboard__activity-icon-svg--other" },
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
  const iconClass = `dashboard__activity-icon-svg ${colors.icon} ${className ?? ""}`;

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
      <div className="page">
        <main className="page__content">
          <div style={{ marginBottom: "1.5rem" }}>
            <Skeleton style={{ height: "2.25rem", width: "12rem", marginBottom: "0.5rem" }} />
            <Skeleton style={{ height: "1.25rem", width: "20rem" }} />
          </div>
          <div className="bento-grid bento-grid--cols-4" style={{ marginBottom: "1.5rem" }}>
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}>
                <CardHeader className="card__header row row--between">
                  <Skeleton style={{ height: "1rem", width: "6rem" }} />
                  <Skeleton style={{ height: "1rem", width: "1rem", borderRadius: "0.25rem" }} />
                </CardHeader>
                <CardContent>
                  <Skeleton style={{ height: "2rem", width: "4rem", marginBottom: "0.25rem" }} />
                  <Skeleton style={{ height: "0.75rem", width: "5rem" }} />
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="bento-grid bento-grid--cols-4" style={{ marginBottom: "1.5rem" }}>
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}>
                <CardHeader className="card__header row row--between">
                  <Skeleton style={{ height: "1rem", width: "7rem" }} />
                  <Skeleton style={{ height: "1rem", width: "1rem", borderRadius: "0.25rem" }} />
                </CardHeader>
                <CardContent>
                  <Skeleton style={{ height: "2rem", width: "4rem", marginBottom: "0.25rem" }} />
                  <Skeleton style={{ height: "0.75rem", width: "5rem" }} />
                </CardContent>
              </Card>
            ))}
          </div>
          <Card style={{ marginBottom: "1.5rem" }}>
            <CardHeader>
              <Skeleton style={{ height: "1.25rem", width: "8rem" }} />
              <Skeleton style={{ height: "1rem", width: "14rem" }} />
            </CardHeader>
            <CardContent>
              <Skeleton style={{ height: "300px", width: "100%" }} />
            </CardContent>
          </Card>
          <div className="bento-grid bento-grid--cols-2">
            <Card>
              <CardHeader>
                <Skeleton style={{ height: "1.25rem", width: "10rem" }} />
                <Skeleton style={{ height: "1rem", width: "16rem" }} />
              </CardHeader>
              <CardContent>
                <Skeleton style={{ height: "420px", width: "100%" }} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <Skeleton style={{ height: "1.25rem", width: "9rem" }} />
                <Skeleton style={{ height: "1rem", width: "12rem" }} />
              </CardHeader>
              <CardContent>
                <Skeleton style={{ height: "372px", width: "100%" }} />
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="page">
      <main className="page__content">
        <div className="page__header">
          <h1 className="page__title">Dashboard</h1>
          <p className="page__description">
            Overzicht van alle tickets en statistieken
          </p>
        </div>

        {/* KPI Cards Row 1 */}
        <div className="bento-grid bento-grid--cols-4" style={{ marginBottom: "1.5rem" }}>
          <Card>
            <CardHeader className="card__header row row--between">
              <CardTitle className="dashboard__kpi-label">Nieuw</CardTitle>
              <Ticket className="dashboard__kpi-icon dashboard__kpi-icon--blue" />
            </CardHeader>
            <CardContent>
              <div className="dashboard__kpi-value">{stats?.new_count ?? 0}</div>
              <p className="text-muted text-caption">
                Wachten op agent
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="card__header row row--between">
              <CardTitle className="dashboard__kpi-label">
                In behandeling
              </CardTitle>
              <Clock className="dashboard__kpi-icon dashboard__kpi-icon--yellow" />
            </CardHeader>
            <CardContent>
              <div className="dashboard__kpi-value">
                {stats?.in_progress_count ?? 0}
              </div>
              <p className="text-muted text-caption">Actief bezig</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="card__header row row--between">
              <CardTitle className="dashboard__kpi-label">Opgelost</CardTitle>
              <CheckCircle className="dashboard__kpi-icon dashboard__kpi-icon--green" />
            </CardHeader>
            <CardContent>
              <div className="dashboard__kpi-value">
                {stats?.resolved_count ?? 0}
              </div>
              <p className="text-muted text-caption">Afgehandeld</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="card__header row row--between">
              <CardTitle className="dashboard__kpi-label">Gesloten</CardTitle>
              <XCircle className="dashboard__kpi-icon dashboard__kpi-icon--muted" />
            </CardHeader>
            <CardContent>
              <div className="dashboard__kpi-value">
                {stats?.closed_count ?? 0}
              </div>
              <p className="text-muted text-caption">
                Definitief afgesloten
              </p>
            </CardContent>
          </Card>
        </div>

        {/* KPI Cards Row 2 */}
        <div className="bento-grid bento-grid--cols-4" style={{ marginBottom: "1.5rem" }}>
          <Card>
            <CardHeader className="card__header row row--between">
              <CardTitle className="dashboard__kpi-label">
                Gem. Responstijd
              </CardTitle>
              <Zap className="dashboard__kpi-icon dashboard__kpi-icon--primary" />
            </CardHeader>
            <CardContent>
              <div className="dashboard__kpi-value">
                {formatHours(stats?.avg_response_time_hours)}
              </div>
              <p className="text-muted text-caption">Eerste reactie</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="card__header row row--between">
              <CardTitle className="dashboard__kpi-label">
                Gem. Oplostijd
              </CardTitle>
              <TrendingUp className="dashboard__kpi-icon dashboard__kpi-icon--green" />
            </CardHeader>
            <CardContent>
              <div className="dashboard__kpi-value">
                {formatHours(stats?.avg_resolution_time_hours)}
              </div>
              <p className="text-muted text-caption">Tot oplossing</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="card__header row row--between">
              <CardTitle className="dashboard__kpi-label">Deze week</CardTitle>
              <TrendingDown className="dashboard__kpi-icon dashboard__kpi-icon--blue" />
            </CardHeader>
            <CardContent>
              <div className="dashboard__kpi-value">
                {stats?.this_week_count ?? 0}
              </div>
              <p className="text-muted text-caption">Nieuwe tickets</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="card__header row row--between">
              <CardTitle className="dashboard__kpi-label">
                SLA Overschreden
              </CardTitle>
              <AlertTriangle className="dashboard__kpi-icon dashboard__kpi-icon--red" />
            </CardHeader>
            <CardContent>
              <div className="dashboard__kpi-value dashboard__kpi-value--danger">
                {stats?.sla_breached_count ?? 0}
              </div>
              <p className="text-muted text-caption">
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
        <Card style={{ marginBottom: "1.5rem" }}>
          <CardHeader>
            <CardTitle>Ticket Trend</CardTitle>
            <CardDescription>
              Aangemaakt vs opgelost (laatste 14 dagen)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div style={{ height: "300px" }}>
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
                    className="dashboard__chart-grid"
                  />
                  <XAxis
                    dataKey="label"
                    className="dashboard__chart-axis"
                    tick={{ fill: "hsl(var(--muted-foreground))" }}
                  />
                  <YAxis
                    className="dashboard__chart-axis"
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
        <div className="bento-grid bento-grid--cols-2">
          {/* Activity Feed */}
          <Card>
            <CardHeader>
              <CardTitle>Activiteiten Feed</CardTitle>
              <CardDescription>
                Recente gebeurtenissen en automatiseringen
              </CardDescription>
            </CardHeader>
            <CardContent style={{ padding: 0 }}>
              <ScrollArea style={{ height: "420px" }}>
                <div className="dashboard__activity-list">
                  {activities && activities.length > 0 ? (
                    activities.map((activity) => {
                      const type = getActivityType(activity.event_type);
                      const colors =
                        TYPE_COLORS[type] ?? TYPE_COLORS.other;

                      return (
                        <div
                          key={activity.id}
                          className="dashboard__activity-item"
                        >
                          <div
                            className={`dashboard__activity-icon ${colors.bg}`}
                          >
                            <ActivityIcon type={type} />
                          </div>
                          <div className="dashboard__activity-body">
                            <div className="row row--between">
                              <div className="row" style={{ gap: "0.5rem" }}>
                                <p className="dashboard__activity-label">
                                  {EVENT_LABELS[activity.event_type] ??
                                    activity.event_type}
                                </p>
                                {activity.actor_name && (
                                  <span className="text-muted text-caption">
                                    door {activity.actor_name}
                                  </span>
                                )}
                              </div>
                              {activity.ticket_number && (
                                <span className="dashboard__activity-ticket-badge">
                                  #{activity.ticket_number}
                                </span>
                              )}
                            </div>
                            <p className="dashboard__activity-description text-muted">
                              {getActivityDescription(activity)}
                            </p>
                            <p className="dashboard__activity-time">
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
                    <div className="dashboard__empty-state">
                      <Mail className="dashboard__empty-icon" />
                      <p className="text-caption">Geen recente activiteiten</p>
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
                <ScrollArea style={{ height: "372px" }}>
                  <div className="stack" style={{ gap: "0.75rem" }}>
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
                          className="dashboard__agent-card"
                        >
                          <div className="dashboard__agent-avatar">
                            <User className="dashboard__agent-avatar-icon" />
                          </div>
                          <div className="dashboard__agent-info">
                            <p className="dashboard__agent-name">
                              {agent.agent_name}
                            </p>
                            <div className="row" style={{ gap: "1rem", marginTop: "0.25rem" }}>
                              <div className="row text-muted text-caption" style={{ gap: "0.25rem" }}>
                                <Ticket style={{ height: "0.75rem", width: "0.75rem" }} />
                                <span>{agent.assigned_count} totaal</span>
                              </div>
                              <div className="row text-muted text-caption" style={{ gap: "0.25rem" }}>
                                <CheckCircle style={{ height: "0.75rem", width: "0.75rem" }} />
                                <span>{agent.resolved_count} opgelost</span>
                              </div>
                            </div>
                          </div>
                          <div className="dashboard__agent-stats">
                            <div className="row" style={{ gap: "0.375rem" }}>
                              <CheckCircle style={{ height: "1rem", width: "1rem", color: "var(--color-green-500)" }} />
                              <span className="dashboard__agent-resolved-count">
                                {agent.resolved_count}
                              </span>
                              <span className="text-muted text-caption">
                                opgelost
                              </span>
                            </div>
                            <div className="row text-muted text-caption" style={{ gap: "0.375rem" }}>
                              <Zap style={{ height: "0.75rem", width: "0.75rem" }} />
                              <span>
                                {agent.avg_response_time_hours != null
                                  ? `${agent.avg_response_time_hours.toFixed(1)}u resp.`
                                  : "—"}
                              </span>
                              <span className="dashboard__agent-percent-badge">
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
                <div className="dashboard__empty-state" style={{ height: "372px" }}>
                  <User className="dashboard__empty-icon" />
                  <p className="text-caption">Geen toegewezen tickets</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
