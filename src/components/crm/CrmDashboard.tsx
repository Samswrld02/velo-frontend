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
      <CardContent className="kpi-card">
        <div
          className={`kpi-card__icon-wrapper ${
            variant === "destructive"
              ? "kpi-card__icon-wrapper--destructive"
              : "kpi-card__icon-wrapper--primary"
          }`}
        >
          <Icon className="icon icon--md" />
        </div>
        <div className="kpi-card__content">
          <p className="kpi-card__label">{title}</p>
          <p className="kpi-card__value">{value}</p>
          {subtitle && (
            <p className="kpi-card__subtitle">{subtitle}</p>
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
      <div className="crm-dashboard-skel">
        <div className="bento-grid bento-grid--cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardContent className="kpi-card">
                <div className="crm-dashboard-skel__kpi-icon" />
                <div className="crm-dashboard-skel__kpi-text">
                  <div className="crm-dashboard-skel__bar crm-dashboard-skel__bar--label" />
                  <div className="crm-dashboard-skel__bar crm-dashboard-skel__bar--value" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="bento-grid bento-grid--cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="crm-dashboard-skel__list-card">
                <div className="crm-dashboard-skel__bar crm-dashboard-skel__bar--heading" />
                {[1, 2, 3].map((j) => (
                  <div key={j} className="crm-dashboard-skel__list-row">
                    <div className="crm-dashboard-skel__bar crm-dashboard-skel__bar--title" />
                    <div className="crm-dashboard-skel__bar crm-dashboard-skel__bar--amount" />
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="stack stack--gap-6">
      {/* KPI Cards */}
      <div className="bento-grid bento-grid--cols-4">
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

      <div className="bento-grid bento-grid--cols-3">
        {/* Revenue Forecast */}
        <Card>
          <CardHeader className="card__header--compact">
            <CardTitle className="card__title--sm">
              <TrendingUp className="icon icon--sm icon--inline" />
              Omzetprognose
            </CardTitle>
          </CardHeader>
          <CardContent>
            {forecast.length === 0 ? (
              <p className="text-muted">Geen deals met verwachte sluitdatum</p>
            ) : (
              <div className="stack stack--gap-3">
                {forecast.map((f) => (
                  <div key={f.id} className="dashboard-list-item">
                    <div className="dashboard-list-item__content">
                      <p className="dashboard-list-item__title">{f.title}</p>
                      <p className="dashboard-list-item__subtitle">
                        {new Date(f.date).toLocaleDateString("nl-NL", {
                          day: "numeric",
                          month: "short",
                        })}
                        {" · "}
                        {f.probability}% kans
                      </p>
                    </div>
                    <div className="dashboard-list-item__values">
                      <p className="dashboard-list-item__value">{formatCurrency(f.weighted)}</p>
                      <p className="dashboard-list-item__value--secondary">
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
        <Card>
          <CardHeader className="card__header--compact">
            <CardTitle className="card__title--sm">
              <Calendar className="icon icon--sm icon--inline" />
              Komende activiteiten
            </CardTitle>
          </CardHeader>
          <CardContent>
            {upcomingActivities.length === 0 ? (
              <p className="text-muted">Geen geplande activiteiten</p>
            ) : (
              <div className="stack stack--gap-3">
                {upcomingActivities.map((a) => (
                  <div key={a.id} className="dashboard-list-item">
                    <div className="dashboard-list-item__content">
                      <p className="dashboard-list-item__title">{a.title}</p>
                      <p className="dashboard-list-item__subtitle">
                        {a.contact?.name ?? a.deal?.title ?? ""}
                      </p>
                    </div>
                    <div className="dashboard-list-item__actions">
                      {a.is_overdue && (
                        <Badge variant="destructive" className="badge--xs">
                          Te laat
                        </Badge>
                      )}
                      <span className="dashboard-list-item__date">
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
        <Card>
          <CardHeader className="card__header--compact">
            <CardTitle className="card__title--sm">
              <Heart className="icon icon--sm icon--inline" />
              Klantgezondheid
            </CardTitle>
          </CardHeader>
          <CardContent>
            {atRiskContacts.length === 0 ? (
              <p className="text-muted">Alle contacten gezond</p>
            ) : (
              <div className="stack stack--gap-3">
                {atRiskContacts.map((c) => (
                  <div key={c.id} className="dashboard-list-item">
                    <div className="dashboard-list-item__content">
                      <p className="dashboard-list-item__title">{c.name ?? c.email}</p>
                      <p className="dashboard-list-item__subtitle">
                        {c.dealCount} deals · {formatCurrency(c.dealValue)}
                      </p>
                    </div>
                    <Badge
                      variant={c.status === "critical" ? "destructive" : "secondary"}
                      className="badge--shrink"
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
