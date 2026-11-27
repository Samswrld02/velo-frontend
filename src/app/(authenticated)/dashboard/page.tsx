"use client";

import { useEffect, useMemo, useCallback, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { format, parseISO, formatDistanceToNow } from "date-fns";
import { nl } from "date-fns/locale";
import {
  Ticket,
  Clock,
  CheckCircle,
  TrendingUp,
  AlertTriangle,
  Zap,
  Mail,
  Bot,
  MessageSquare,
  User,
  Activity,
} from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { SetupChecklist } from "@/components/dashboard/SetupChecklist";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "@/contexts/OrganizationContext";
import {
  getDashboardStats,
  getDashboardTrend,
  getDashboardAgentStats,
  getDashboardActivityFeed,
  getMyDashboardStats,
} from "@/api/dashboard";
import type { DashboardActivity, DashboardTrendPoint } from "@/api/types";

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
  status: {
    bg: "dash-activity__icon--status",
    icon: "dash-activity__icon-svg--status",
  },
  priority: {
    bg: "dash-activity__icon--priority",
    icon: "dash-activity__icon-svg--priority",
  },
  assignee: {
    bg: "dash-activity__icon--assignee",
    icon: "dash-activity__icon-svg--assignee",
  },
  tag: { bg: "dash-activity__icon--tag", icon: "dash-activity__icon-svg--tag" },
  message: {
    bg: "dash-activity__icon--message",
    icon: "dash-activity__icon-svg--message",
  },
  trello: {
    bg: "dash-activity__icon--trello",
    icon: "dash-activity__icon-svg--trello",
  },
  contact: {
    bg: "dash-activity__icon--contact",
    icon: "dash-activity__icon-svg--contact",
  },
  other: {
    bg: "dash-activity__icon--other",
    icon: "dash-activity__icon-svg--other",
  },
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
      return `${d.old_value ?? "?"} → ${d.new_value ?? "?"}`;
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
  const iconClass = `dash-activity__icon-svg ${colors.icon} ${className ?? ""}`;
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
  const router = useRouter();
  const { isAdmin, user } = useAuth();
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

  const {
    data: myStats,
    isLoading: myStatsLoading,
    error: myStatsError,
  } = useQuery({
    queryKey: ["dashboard-my-stats", orgId],
    queryFn: getMyDashboardStats,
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
  useEffect(() => {
    if (myStatsError)
      toast.error("Fout bij ophalen van persoonlijke statistieken");
  }, [myStatsError]);

  const isLoading =
    statsLoading ||
    trendLoading ||
    agentsLoading ||
    activitiesLoading ||
    myStatsLoading;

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

  const myStatsChartData = useMemo(() => {
    if (!myStats) return [];
    return myStats.weekly_trend.map((d) => ({
      ...d,
      label: format(parseISO(d.date), "EEEEEE", { locale: nl }),
    }));
  }, [myStats]);

  const tooltipContentStyle = useMemo<CSSProperties>(
    () => ({
      backgroundColor: "var(--color-surface-container)",
      border: "1px solid var(--glass-border-white)",
      borderRadius: "var(--radius-lg)",
      color: "var(--color-foreground)",
    }),
    [],
  );

  const tooltipLabelStyle = useMemo<CSSProperties>(
    () => ({
      color: "var(--color-foreground)",
    }),
    [],
  );

  const formatHours = useCallback((value: number | null | undefined) => {
    return value != null ? `${value.toFixed(1)}u` : "—";
  }, []);

  const handleViewAllActivities = useCallback(() => {
    router.push("/tickets");
  }, [router]);

  const handleManageAgents = useCallback(() => {
    router.push("/admin");
  }, [router]);

  if (isLoading) {
    return (
      <div className="dash-page">
        <div className="dash">
          <div className="dash__header">
            <Skeleton className="dash__skel-title" />
            <Skeleton className="dash__skel-subtitle" />
          </div>
          <div className="dash__grid">
            <div className="dash__cell dash__cell--8 dash__cell--row-2">
              <Skeleton className="dash__skel-fill" />
            </div>
            <div className="dash__cell dash__cell--4">
              <Skeleton className="dash__skel-fill" />
            </div>
            <div className="dash__cell dash__cell--4">
              <Skeleton className="dash__skel-fill" />
            </div>
            <div className="dash__cell dash__cell--4">
              <Skeleton className="dash__skel-fill" />
            </div>
            <div className="dash__cell dash__cell--8">
              <Skeleton className="dash__skel-fill" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const slaPercent =
    totalTickets > 0
      ? (((stats?.sla_breached_count ?? 0) / totalTickets) * 100).toFixed(1)
      : "0.0";

  const slaBreachingSoon = stats?.sla_breaching_soon_count ?? 0;
  const slaComplianceRate = stats?.sla_compliance_rate;
  const slaProjectedRate = stats?.sla_projected_compliance_rate;
  const complianceDrop =
    slaComplianceRate != null && slaProjectedRate != null
      ? Math.round((slaComplianceRate - slaProjectedRate) * 10) / 10
      : null;
  const showLossAversion =
    slaBreachingSoon > 0 && complianceDrop != null && complianceDrop > 0;

  const hour = new Date().getHours();
  const dayPart = hour < 12 ? "Goedemorgen" : hour < 18 ? "Goedemiddag" : "Goedenavond";
  const firstName = user?.name?.split(" ")[0];
  const greeting = firstName ? `${dayPart}, ${firstName}` : dayPart;
  const todayLabel = format(new Date(), "EEEE d MMMM", { locale: nl }).replace(/^./, (c) => c.toUpperCase());

  return (
    <div className="dash-page">
      <div className="dash">
        {/* Header */}
        <div className="dash__header">
          <h1 className="dash__title">{greeting}</h1>
          <p className="dash__subtitle">
            {todayLabel}. Dit speelt er vandaag in je helpdesk.
          </p>
        </div>

        <SetupChecklist />

        {/* Loss-Aversion SLA Warning */}
        {showLossAversion && (
          <section className="dash__loss-aversion">
            <div className="dash__loss-aversion-icon">
              <AlertTriangle className="dash__loss-aversion-icon-svg" />
            </div>
            <div className="dash__loss-aversion-body">
              <h3 className="dash__loss-aversion-title">
                {slaBreachingSoon}{" "}
                {slaBreachingSoon === 1 ? "ticket dreigt" : "tickets dreigen"}{" "}
                de SLA te overschrijden
              </h3>
              <p className="dash__loss-aversion-desc">
                Zonder actie daalt je SLA-nalevingspercentage van{" "}
                <strong>{slaComplianceRate}%</strong> naar{" "}
                <strong>{slaProjectedRate}%</strong> (−{complianceDrop}{" "}
                procentpunt) binnen 2 uur.
              </p>
            </div>
          </section>
        )}

        {/* Bento Grid */}
        <div className="dash__grid">
          {/* ── Mijn Prestaties (col-span-12) ── */}
          <section className="dash__cell dash__cell--12 dash__card dash__card--personal">
            <header className="dash__card-header">
              <div>
                <h3 className="dash__card-title">Mijn Prestaties</h3>
                <p className="dash__card-desc">
                  Jouw persoonlijke statistieken deze week
                </p>
              </div>
              <div className="dash__badge dash__badge--personal">
                <Activity className="dash__badge-icon" />
                Persoonlijk
              </div>
            </header>
            <div className="dash__personal-body">
              <div className="dash__personal-kpis">
                <div className="dash__kpi-tile dash__kpi-tile--assigned">
                  <Ticket className="dash__kpi-tile-icon" />
                  <span className="dash__kpi-tile-value">
                    {myStats?.assigned_this_week ?? 0}
                  </span>
                  <span className="dash__kpi-tile-label">
                    Toegewezen deze week
                  </span>
                </div>
                <div className="dash__kpi-tile dash__kpi-tile--resolved">
                  <CheckCircle className="dash__kpi-tile-icon" />
                  <span className="dash__kpi-tile-value">
                    {myStats?.resolved_this_week ?? 0}
                  </span>
                  <span className="dash__kpi-tile-label">
                    Opgelost deze week
                  </span>
                </div>
                <div className="dash__kpi-tile dash__kpi-tile--rate">
                  <TrendingUp className="dash__kpi-tile-icon" />
                  <span className="dash__kpi-tile-value">
                    {myStats?.resolution_rate != null
                      ? `${myStats.resolution_rate}%`
                      : "—"}
                  </span>
                  <span className="dash__kpi-tile-label">Oplossingsgraad</span>
                </div>
                <div className="dash__kpi-tile dash__kpi-tile--response">
                  <Clock className="dash__kpi-tile-icon" />
                  <span className="dash__kpi-tile-value">
                    {formatHours(myStats?.avg_response_time_hours)}
                  </span>
                  <span className="dash__kpi-tile-label">Gem. responstijd</span>
                </div>
              </div>
              <div className="dash__personal-chart">
                <h4 className="dash__personal-chart-title">
                  Toegewezen vs opgelost deze week
                </h4>
                <div className="dash__personal-chart-wrap">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={myStatsChartData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--color-border)"
                      />
                      <XAxis
                        dataKey="label"
                        tick={{
                          fill: "var(--color-muted-foreground)",
                          fontSize: 11,
                        }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{
                          fill: "var(--color-muted-foreground)",
                          fontSize: 11,
                        }}
                        axisLine={false}
                        tickLine={false}
                        allowDecimals={false}
                      />
                      <Tooltip
                        contentStyle={tooltipContentStyle}
                        labelStyle={tooltipLabelStyle}
                      />
                      <Legend />
                      <Bar
                        dataKey="assigned"
                        name="Toegewezen"
                        fill="var(--color-primary)"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="resolved"
                        name="Opgelost"
                        fill="var(--color-success)"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </section>

          {/* ── Ticket Trend (large, col-span-8, row-span-2) ── */}
          <section className="dash__cell dash__cell--8 dash__cell--row-2 dash__card dash__card--glow">
            <div className="dash__card-glow" />
            <div className="dash__card-inner">
              <header className="dash__card-header">
                <div>
                  <h3 className="dash__card-title">Ticket Trend</h3>
                  <p className="dash__card-desc">
                    Aangemaakt vs opgelost — laatste 14 dagen
                  </p>
                </div>
                <div className="dash__badge dash__badge--live">
                  <span className="dash__badge-dot dash__badge-dot--pulse" />
                  Live Data
                </div>
              </header>
              <div className="dash__chart-wrap">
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
                          stopColor="var(--color-primary)"
                          stopOpacity={0.3}
                        />
                        <stop
                          offset="95%"
                          stopColor="var(--color-primary)"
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
                          stopColor="var(--color-secondary)"
                          stopOpacity={0.3}
                        />
                        <stop
                          offset="95%"
                          stopColor="var(--color-secondary)"
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--color-border)"
                    />
                    <XAxis
                      dataKey="label"
                      tick={{
                        fill: "var(--color-muted-foreground)",
                        fontSize: 11,
                      }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{
                        fill: "var(--color-muted-foreground)",
                        fontSize: 11,
                      }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={tooltipContentStyle}
                      labelStyle={tooltipLabelStyle}
                    />
                    <Legend />
                    <Area
                      type="monotone"
                      dataKey="created"
                      name="Aangemaakt"
                      stroke="var(--color-primary)"
                      fillOpacity={1}
                      fill="url(#colorCreated)"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="resolved"
                      name="Opgelost"
                      stroke="var(--color-secondary)"
                      fillOpacity={1}
                      fill="url(#colorResolved)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* ── Active Tickets (col-span-4) ── */}
          <section className="dash__cell dash__cell--4 dash__card">
            <h3 className="dash__card-title">Actieve Tickets</h3>
            <div className="dash__kpi-grid">
              <div className="dash__kpi-tile dash__kpi-tile--critical">
                <span className="dash__kpi-tile-label">Kritiek</span>
                <span className="dash__kpi-tile-value">
                  {String(stats?.sla_breached_count ?? 0).padStart(2, "0")}
                </span>
              </div>
              <div className="dash__kpi-tile dash__kpi-tile--high">
                <span className="dash__kpi-tile-label">Nieuw</span>
                <span className="dash__kpi-tile-value">
                  {String(stats?.new_count ?? 0).padStart(2, "0")}
                </span>
              </div>
              <div className="dash__kpi-tile dash__kpi-tile--medium">
                <span className="dash__kpi-tile-label">In behandeling</span>
                <span className="dash__kpi-tile-value">
                  {String(stats?.in_progress_count ?? 0).padStart(2, "0")}
                </span>
              </div>
              <div className="dash__kpi-tile dash__kpi-tile--low">
                <span className="dash__kpi-tile-label">Opgelost</span>
                <span className="dash__kpi-tile-value">
                  {String(stats?.resolved_count ?? 0).padStart(2, "0")}
                </span>
              </div>
            </div>
          </section>

          {/* ── Agent Overzicht (col-span-4) ── */}
          <section className="dash__cell dash__cell--4 dash__card">
            <div className="dash__card-header">
              <h3 className="dash__card-title">Teamoverzicht</h3>
              {agentStats && (
                <span className="dash__badge dash__badge--count">
                  {agentStats.length} agents
                </span>
              )}
            </div>
            {agentStats && agentStats.length > 0 ? (
              <>
                <div className="dash__agents-stack">
                  {agentStats.slice(0, 5).map((agent) => (
                    <div
                      key={agent.agent_id}
                      className="dash__agent-avatar"
                      title={agent.agent_name}
                    >
                      <span>
                        {agent.agent_name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .slice(0, 2)}
                      </span>
                    </div>
                  ))}
                  {agentStats.length > 5 && (
                    <div className="dash__agent-avatar dash__agent-avatar--more">
                      <span>+{agentStats.length - 5}</span>
                    </div>
                  )}
                </div>
                <p className="dash__agents-oncall">
                  Top agent: <strong>{agentStats[0]?.agent_name}</strong>
                </p>
              </>
            ) : (
              <div className="dash__empty">
                <User className="dash__empty-icon" />
                <p className="dash__empty-text">Geen agents</p>
                {isAdmin && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="dash__empty-cta"
                    onClick={handleManageAgents}
                  >
                    Agents beheren
                  </Button>
                )}
              </div>
            )}
          </section>

          {/* ── Operational Insights (col-span-4) ── */}
          <section className="dash__cell dash__cell--4 dash__card dash__card--low">
            <h3 className="dash__card-title">Operationeel</h3>
            <p className="dash__card-desc">Responstijd &amp; SLA</p>
            <div className="dash__metrics">
              <div className="dash__metric">
                <Zap className="dash__metric-icon" />
                <div>
                  <span className="dash__metric-value">
                    {formatHours(stats?.avg_response_time_hours)}
                  </span>
                  <span className="dash__metric-label">Gem. responstijd</span>
                </div>
              </div>
              <div className="dash__metric">
                <TrendingUp className="dash__metric-icon" />
                <div>
                  <span className="dash__metric-value">
                    {formatHours(stats?.avg_resolution_time_hours)}
                  </span>
                  <span className="dash__metric-label">Gem. oplostijd</span>
                </div>
              </div>
              <div className="dash__metric">
                <AlertTriangle className="dash__metric-icon dash__metric-icon--warn" />
                <div>
                  <span className="dash__metric-value">{slaPercent}%</span>
                  <span className="dash__metric-label">SLA overschreden</span>
                </div>
              </div>
            </div>
          </section>

          {/* ── Activity Feed (col-span-8) ── */}
          <section className="dash__cell dash__cell--8 dash__card">
            <div className="dash__card-header">
              <h3 className="dash__card-title">Activiteiten</h3>
              <button
                className="dash__link-btn"
                onClick={handleViewAllActivities}
              >
                Alle bekijken
              </button>
            </div>
            <div className="dash-activity">
              {activities && activities.length > 0 ? (
                activities.slice(0, 5).map((activity) => {
                  const type = getActivityType(activity.event_type);
                  const colors = TYPE_COLORS[type] ?? TYPE_COLORS.other;
                  return (
                    <div key={activity.id} className="dash-activity__item">
                      <div className={`dash-activity__icon ${colors.bg}`}>
                        <ActivityIcon type={type} />
                      </div>
                      <div className="dash-activity__body">
                        <p className="dash-activity__label">
                          {EVENT_LABELS[activity.event_type] ??
                            activity.event_type}
                        </p>
                        <p className="dash-activity__desc">
                          {getActivityDescription(activity)}
                          {activity.ticket_number &&
                            ` • #${activity.ticket_number}`}
                        </p>
                      </div>
                      <div className="dash-activity__meta">
                        <span className="dash-activity__time">
                          {formatDistanceToNow(new Date(activity.created_at), {
                            addSuffix: true,
                            locale: nl,
                          })}
                        </span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="dash__empty">
                  <Mail className="dash__empty-icon" />
                  <p className="dash__empty-text">Geen recente activiteiten</p>
                  <Button
                    size="sm"
                    variant="outline"
                    className="dash__empty-cta"
                    onClick={handleViewAllActivities}
                  >
                    Ga naar tickets
                  </Button>
                </div>
              )}
            </div>
          </section>

          {/* ── Agent Performance (col-span-4) ── */}
          <section className="dash__cell dash__cell--4 dash__card">
            <h3 className="dash__card-title">Agent Prestaties</h3>
            {agentStats && agentStats.length > 0 ? (
              <div className="dash__agent-list">
                {agentStats.map((agent) => {
                  const pct =
                    agent.assigned_count > 0
                      ? Math.round(
                          (agent.resolved_count / agent.assigned_count) * 100,
                        )
                      : 0;
                  return (
                    <div key={agent.agent_id} className="dash__agent-row">
                      <div className="dash__agent-avatar dash__agent-avatar--sm">
                        <span>
                          {agent.agent_name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .slice(0, 2)}
                        </span>
                      </div>
                      <div className="dash__agent-row-info">
                        <span className="dash__agent-row-name">
                          {agent.agent_name}
                        </span>
                        <span className="dash__agent-row-stat">
                          {agent.resolved_count}/{agent.assigned_count} opgelost
                        </span>
                      </div>
                      <span className="dash__agent-pct">{pct}%</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="dash__empty">
                <User className="dash__empty-icon" />
                <p className="dash__empty-text">Geen agents</p>
                {isAdmin && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="dash__empty-cta"
                    onClick={handleManageAgents}
                  >
                    Agents beheren
                  </Button>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
