"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  TrendingUp,
  Trophy,
  Percent,
  AlertTriangle,
  Calendar,
  Heart,
} from "lucide-react";
import type { CrmDeal, CrmPipelineStage, CrmActivity } from "@/api/types";
import type { HealthContact } from "@/hooks/useCrmHealthScores";

function formatCurrency(value: number): string {
  return value.toLocaleString("nl-NL", { style: "currency", currency: "EUR" });
}

interface KpiCardProps {
  title: string;
  value: string;
  icon: React.ElementType;
  subtitle?: string;
  variant?: "default" | "destructive";
}

function KpiCard({ title, value, icon: Icon, subtitle, variant }: KpiCardProps) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-4">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
            variant === "destructive"
              ? "bg-destructive/10 text-destructive"
              : "bg-primary/10 text-primary"
          }`}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{title}</p>
          <p className="text-lg font-semibold truncate">{value}</p>
          {subtitle && (
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

interface CrmDashboardProps {
  deals: CrmDeal[];
  stages: CrmPipelineStage[];
  activities: CrmActivity[];
  healthContacts: HealthContact[];
  loading: boolean;
}

export function CrmDashboard({
  deals,
  stages,
  activities,
  healthContacts,
  loading,
}: CrmDashboardProps) {
  const kpis = useMemo(() => {
    const wonStageIds = new Set(stages.filter((s) => s.is_won).map((s) => s.id));
    const lostStageIds = new Set(stages.filter((s) => s.is_lost).map((s) => s.id));

    const openDeals = deals.filter(
      (d) => !wonStageIds.has(d.stage_id) && !lostStageIds.has(d.stage_id),
    );
    const wonDeals = deals.filter((d) => wonStageIds.has(d.stage_id));
    const closedDeals = deals.filter(
      (d) => wonStageIds.has(d.stage_id) || lostStageIds.has(d.stage_id),
    );
    const rottingDeals = deals.filter((d) => d.is_rotting);

    const pipelineValue = openDeals.reduce((sum, d) => sum + (d.value ?? 0), 0);
    const wonValue = wonDeals.reduce((sum, d) => sum + (d.value ?? 0), 0);
    const winRate =
      closedDeals.length > 0
        ? Math.round((wonDeals.length / closedDeals.length) * 100)
        : 0;

    return { pipelineValue, wonValue, winRate, rottingCount: rottingDeals.length, openDeals };
  }, [deals, stages]);

  const forecast = useMemo(() => {
    return kpis.openDeals
      .filter((d) => d.expected_close_date && d.value)
      .sort((a, b) => a.expected_close_date!.localeCompare(b.expected_close_date!))
      .slice(0, 5)
      .map((d) => ({
        id: d.id,
        title: d.title,
        value: d.value!,
        probability: d.probability,
        weighted: (d.value! * d.probability) / 100,
        date: d.expected_close_date!,
      }));
  }, [kpis.openDeals]);

  const upcomingActivities = useMemo(() => {
    return activities
      .filter((a) => !a.is_completed && a.due_date)
      .sort((a, b) => a.due_date!.localeCompare(b.due_date!))
      .slice(0, 5);
  }, [activities]);

  const atRiskContacts = useMemo(() => {
    return healthContacts
      .filter((c) => c.status !== "healthy")
      .sort((a, b) => b.rottingCount - a.rottingCount)
      .slice(0, 5);
  }, [healthContacts]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        Dashboard laden...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Pipeline waarde"
          value={formatCurrency(kpis.pipelineValue)}
          icon={TrendingUp}
          subtitle={`${kpis.openDeals.length} open deals`}
        />
        <KpiCard
          title="Gewonnen"
          value={formatCurrency(kpis.wonValue)}
          icon={Trophy}
        />
        <KpiCard
          title="Win rate"
          value={`${kpis.winRate}%`}
          icon={Percent}
        />
        <KpiCard
          title="Rotting deals"
          value={String(kpis.rottingCount)}
          icon={AlertTriangle}
          variant={kpis.rottingCount > 0 ? "destructive" : "default"}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Revenue Forecast */}
        <Card className="lg:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">
              <TrendingUp className="mr-1.5 inline h-4 w-4" />
              Omzetprognose
            </CardTitle>
          </CardHeader>
          <CardContent>
            {forecast.length === 0 ? (
              <p className="text-sm text-muted-foreground">Geen deals met verwachte sluitdatum</p>
            ) : (
              <div className="space-y-3">
                {forecast.map((f) => (
                  <div key={f.id} className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm truncate">{f.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(f.date).toLocaleDateString("nl-NL", {
                          day: "numeric",
                          month: "short",
                        })}
                        {" · "}
                        {f.probability}% kans
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-mono">{formatCurrency(f.weighted)}</p>
                      <p className="text-xs text-muted-foreground font-mono">
                        {formatCurrency(f.value)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Upcoming Activities */}
        <Card className="lg:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">
              <Calendar className="mr-1.5 inline h-4 w-4" />
              Komende activiteiten
            </CardTitle>
          </CardHeader>
          <CardContent>
            {upcomingActivities.length === 0 ? (
              <p className="text-sm text-muted-foreground">Geen geplande activiteiten</p>
            ) : (
              <div className="space-y-3">
                {upcomingActivities.map((a) => (
                  <div key={a.id} className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm truncate">{a.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {a.contact?.name ?? a.deal?.title ?? ""}
                      </p>
                    </div>
                    <div className="shrink-0 flex items-center gap-2">
                      {a.is_overdue && (
                        <Badge variant="destructive" className="text-xs">
                          Te laat
                        </Badge>
                      )}
                      <span className="text-xs text-muted-foreground">
                        {new Date(a.due_date!).toLocaleDateString("nl-NL", {
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Customer Health */}
        <Card className="lg:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">
              <Heart className="mr-1.5 inline h-4 w-4" />
              Klantgezondheid
            </CardTitle>
          </CardHeader>
          <CardContent>
            {atRiskContacts.length === 0 ? (
              <p className="text-sm text-muted-foreground">Alle contacten gezond</p>
            ) : (
              <div className="space-y-3">
                {atRiskContacts.map((c) => (
                  <div key={c.id} className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm truncate">{c.name ?? c.email}</p>
                      <p className="text-xs text-muted-foreground">
                        {c.dealCount} deals · {formatCurrency(c.dealValue)}
                      </p>
                    </div>
                    <Badge
                      variant={c.status === "critical" ? "destructive" : "secondary"}
                      className="shrink-0"
                    >
                      {c.status === "critical" ? "Kritiek" : "Waarschuwing"}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
