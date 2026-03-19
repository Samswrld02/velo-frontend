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
import type { CronJob, CronExecutionLog } from "@/api/types";

function StatusIcon({ status }: { status: CronExecutionLog["status"] }) {
  switch (status) {
    case "success":
      return <CheckCircle2 className="h-4 w-4 text-green-500" />;
    case "failed":
      return <XCircle className="h-4 w-4 text-destructive" />;
    case "running":
      return <RefreshCw className="h-4 w-4 text-blue-500 animate-spin" />;
    default:
      return <Clock className="h-4 w-4 text-muted-foreground" />;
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
    <div className="border rounded-lg">
      <div className="flex items-center gap-3 p-3">
        <button
          type="button"
          onClick={handleToggleExpand}
          className="text-muted-foreground hover:text-foreground"
          aria-label={expanded ? "Inklappen" : "Uitklappen"}
        >
          {expanded ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">{job.name}</span>
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                job.is_active
                  ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                  : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
              }`}
            >
              {job.is_active ? "Actief" : "Inactief"}
            </span>
          </div>
          <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground">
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

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleToggleActive}
            disabled={toggleMutation.isPending}
            title={job.is_active ? "Deactiveren" : "Activeren"}
          >
            {job.is_active ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4" />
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
              className={`h-4 w-4 ${triggerMutation.isPending ? "animate-spin" : ""}`}
            />
          </Button>
        </div>
      </div>

      {expanded && (
        <div className="border-t px-3 py-2">
          <h4 className="text-xs font-medium text-muted-foreground mb-2">
            Uitvoeringslog
          </h4>
          {logsLoading ? (
            <p className="text-xs text-muted-foreground py-2">Laden...</p>
          ) : logs.length === 0 ? (
            <p className="text-xs text-muted-foreground py-2">
              Geen uitvoeringen gevonden.
            </p>
          ) : (
            <div className="space-y-1">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center gap-2 rounded px-2 py-1.5 text-xs hover:bg-muted/50"
                >
                  <StatusIcon status={log.status} />
                  <span className="text-muted-foreground min-w-[100px]">
                    {format(new Date(log.started_at), "d MMM HH:mm:ss", {
                      locale: nl,
                    })}
                  </span>
                  <span className="capitalize">{log.status}</span>
                  {log.records_processed !== null && (
                    <span className="text-muted-foreground">
                      {log.records_processed} verwerkt
                    </span>
                  )}
                  <span className="text-muted-foreground ml-auto">
                    {formatDuration(log.execution_time_ms)}
                  </span>
                  {log.error_message && (
                    <span
                      className="text-destructive truncate max-w-[200px]"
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
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Cronjob Monitor</h2>
      </div>

      {!cronJobs ? (
        <p className="text-sm text-muted-foreground">Laden...</p>
      ) : cronJobs.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Geen cronjobs geconfigureerd.
        </p>
      ) : (
        <div className="space-y-2">
          {cronJobs.map((job) => (
            <CronJobRow key={job.id} job={job} />
          ))}
        </div>
      )}
    </div>
  );
}
