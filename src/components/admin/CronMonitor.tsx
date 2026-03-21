"use client";

import { useEffect, useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format, formatDistanceToNow } from "date-fns";
import { nl } from "date-fns/locale";
import {
  Play,
  Pause,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import echo from "@/lib/echo";
import { useAuth } from "@/contexts/AuthContext";
import {
  getCronJobs,
  getCronJobLogs,
  triggerCronJob,
  updateCronJob,
} from "@/api/admin";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { CronJob, CronExecutionLog } from "@/api/types";

function StatusIcon({ status }: { status: CronExecutionLog["status"] }) {
  switch (status) {
    case "success":
      return <CheckCircle2 className="icon icon--sm icon--success" />;
    case "failed":
      return <XCircle className="icon icon--sm icon--destructive" />;
    case "running":
      return <RefreshCw className="icon icon--sm icon--info icon--spin" />;
    default:
      return <Clock className="icon icon--sm icon--muted" />;
  }
}

function formatDuration(ms: number | null): string {
  if (ms === null) return "—";
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function CronJobRow({ job }: { job: CronJob }) {
  const queryClient = useQueryClient();
  const [expanded, setExpanded] = useState(false);

  const { data: logsData, isLoading: logsLoading } = useQuery({
    queryKey: ["cronLogs", job.id],
    queryFn: () => getCronJobLogs(job.id),
    enabled: expanded,
    staleTime: 10_000,
  });

  const triggerMutation = useMutation({
    mutationFn: () => triggerCronJob(job.id),
    onSuccess: (data) => {
      toast.success(data.message || "Job ingepland.");
      queryClient.invalidateQueries({ queryKey: ["cronJobs"] });
    },
    onError: () => {
      toast.error("Kon job niet starten.");
    },
  });

  const toggleMutation = useMutation({
    mutationFn: () => updateCronJob(job.id, { is_active: !job.is_active }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cronJobs"] });
      toast.success(
        job.is_active ? "Job gedeactiveerd." : "Job geactiveerd.",
      );
    },
    onError: () => {
      toast.error("Kon status niet wijzigen.");
    },
  });

  const handleToggleExpand = useCallback(() => {
    setExpanded((prev) => !prev);
  }, []);

  const handleTrigger = useCallback(() => {
    triggerMutation.mutate();
  }, [triggerMutation]);

  const handleToggleActive = useCallback(() => {
    toggleMutation.mutate();
  }, [toggleMutation]);

  const logs = logsData?.data ?? [];

  return (
    <div className={`cron-job${triggerMutation.isPending ? " cron-job--running" : ""}`}>
      <div className="cron-job__header">
        <button
          type="button"
          onClick={handleToggleExpand}
          className="cron-job__expand-btn"
          aria-label={expanded ? "Inklappen" : "Uitklappen"}
        >
          {expanded ? (
            <ChevronDown className="icon icon--sm" />
          ) : (
            <ChevronRight className="icon icon--sm" />
          )}
        </button>

        <div className="cron-job__info">
          <div className="row row--gap-2 row--center">
            <span className="cron-job__name">{job.name}</span>
            <Badge className={`badge--pill ${job.is_active ? "badge--active" : "badge--inactive"}`}>
              {job.is_active ? "Actief" : "Inactief"}
            </Badge>
          </div>
          <div className="cron-job__meta">
            <span>Elke {job.interval_minutes} min</span>
            {job.last_run_at && (
              <span>
                Laatste run:{" "}
                {formatDistanceToNow(new Date(job.last_run_at), {
                  addSuffix: true,
                  locale: nl,
                })}
              </span>
            )}
            {job.next_run_at && (
              <span>
                Volgende:{" "}
                {format(new Date(job.next_run_at), "HH:mm", { locale: nl })}
              </span>
            )}
          </div>
        </div>

        <div className="row row--gap-1 row--center">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleToggleActive}
            disabled={toggleMutation.isPending}
            title={job.is_active ? "Deactiveren" : "Activeren"}
          >
            {job.is_active ? (
              <Pause className="icon icon--sm" />
            ) : (
              <Play className="icon icon--sm" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleTrigger}
            disabled={triggerMutation.isPending}
            title="Nu uitvoeren"
          >
            <RefreshCw
              className={`icon icon--sm ${triggerMutation.isPending ? "icon--spin" : ""}`}
            />
          </Button>
        </div>
      </div>

      {expanded && (
        <div className="cron-job__logs">
          <h4 className="cron-job__logs-title">
            Uitvoeringslog
          </h4>
          {logsLoading ? (
            <p className="text-caption">Laden...</p>
          ) : logs.length === 0 ? (
            <p className="text-caption">
              Geen uitvoeringen gevonden.
            </p>
          ) : (
            <div className="stack stack--gap-1">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="cron-log-entry"
                >
                  <StatusIcon status={log.status} />
                  <span className="cron-log-entry__time">
                    {format(new Date(log.started_at), "d MMM HH:mm:ss", {
                      locale: nl,
                    })}
                  </span>
                  <span className="cron-log-entry__status">{log.status}</span>
                  {log.records_processed !== null && (
                    <span className="text-muted">
                      {log.records_processed} verwerkt
                    </span>
                  )}
                  <span className="cron-log-entry__duration">
                    {formatDuration(log.execution_time_ms)}
                  </span>
                  {log.error_message && (
                    <span
                      className="cron-log-entry__error"
                      title={log.error_message}
                    >
                      {log.error_message}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function CronMonitor() {
  const { isAdmin } = useAuth();
  const queryClient = useQueryClient();

  const { data: cronJobs, error } = useQuery({
    queryKey: ["cronJobs"],
    queryFn: getCronJobs,
    enabled: isAdmin,
    staleTime: 15_000,
  });

  useEffect(() => {
    if (error) toast.error("Fout bij laden van cronjobs.");
  }, [error]);

  // Echo subscription on private-admin channel
  useEffect(() => {
    if (!echo || !isAdmin) return;

    const channel = echo.private("admin");

    function handleCronJobUpdated() {
      queryClient.invalidateQueries({ queryKey: ["cronJobs"] });
    }

    function handleCronLogCreated(event: { id: string; job_id: string }) {
      queryClient.invalidateQueries({ queryKey: ["cronJobs"] });
      queryClient.invalidateQueries({ queryKey: ["cronLogs", event.job_id] });
    }

    channel.listen("CronJobUpdated", handleCronJobUpdated);
    channel.listen("CronLogCreated", handleCronLogCreated);

    return () => {
      channel.stopListening("CronJobUpdated", handleCronJobUpdated);
      channel.stopListening("CronLogCreated", handleCronLogCreated);
    };
  }, [isAdmin, queryClient]);

  if (!isAdmin) return null;

  return (
    <div className="stack stack--gap-6">
      <div className="admin-section__header">
        <div>
          <h2 className="admin-section__title">Cronjob Monitor</h2>
          <p className="admin-section__subtitle">Geplande taken en uitvoeringslogboek</p>
        </div>
      </div>

      {cronJobs && cronJobs.length > 0 && (
        <div className="admin-kpi-strip">
          <div className="admin-kpi-tile admin-kpi-tile--primary">
            <span className="admin-kpi-tile__label">Jobs</span>
            <span className="admin-kpi-tile__value">{cronJobs.length}</span>
          </div>
          <div className="admin-kpi-tile admin-kpi-tile--success">
            <span className="admin-kpi-tile__label">Actief</span>
            <span className="admin-kpi-tile__value">
              {cronJobs.filter((j) => j.is_active).length}
            </span>
          </div>
        </div>
      )}

      {!cronJobs ? (
        <p className="text-muted">Laden...</p>
      ) : cronJobs.length === 0 ? (
        <p className="text-muted">
          Geen cronjobs geconfigureerd.
        </p>
      ) : (
        <div className="stack stack--gap-2">
          {cronJobs.map((job) => (
            <CronJobRow key={job.id} job={job} />
          ))}
        </div>
      )}
    </div>
  );
}
