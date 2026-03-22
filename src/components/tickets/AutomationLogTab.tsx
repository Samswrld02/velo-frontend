"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow, parseISO } from "date-fns";
import { nl } from "date-fns/locale";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { getAutomationLogs } from "@/api/automation";
import type { AutomationExecutionLog } from "@/api/types";

const EVENT_TYPE_LABELS: Record<string, string> = {
  ticket_created: "Ticket aangemaakt",
  message_added: "Bericht toegevoegd",
  ticket_closed: "Ticket gesloten",
  priority_changed: "Prioriteit gewijzigd",
  ticket_on_hold: "Ticket in wacht",
};

const ACTION_TYPE_LABELS: Record<string, string> = {
  send_email: "E-mail verzonden",
};

function LogEntry({ log }: { log: AutomationExecutionLog }) {
  const ruleName = log.rule?.name ?? "Verwijderde regel";
  const eventLabel =
    EVENT_TYPE_LABELS[log.event_type] ?? log.event_type;
  const actionLabel =
    ACTION_TYPE_LABELS[log.action?.action_type ?? log.action_type] ??
    log.action_type;
  const timestamp = log.executed_at
    ? formatDistanceToNow(parseISO(log.executed_at), {
        addSuffix: true,
        locale: nl,
      })
    : "—";

  return (
    <div className="automation-log__entry">
      <div className="automation-log__entry-header">
        <span className="automation-log__rule-name">{ruleName}</span>
        <span className="automation-log__event-badge">{eventLabel}</span>
        <span className="automation-log__timestamp">{timestamp}</span>
      </div>
      <div className="automation-log__entry-action">{actionLabel}</div>
      <div className="automation-log__entry-footer">
        <span
          className={cn("automation-log__status-badge", `automation-log__status-badge--${log.status}`)}
        >
          {log.status === "success" ? "Geslaagd" : "Mislukt"}
        </span>
      </div>
      {log.status === "failed" && log.error_message && (
        <div className="automation-log__error-message">
          {log.error_message}
        </div>
      )}
    </div>
  );
}

export default function AutomationLogTab({
  ticketId,
}: {
  ticketId: string;
}) {
  const { data: logs, isLoading, error } = useQuery({
    queryKey: ["ticket-automation-logs", ticketId],
    queryFn: () => getAutomationLogs(ticketId),
    staleTime: 30_000,
    enabled: !!ticketId,
  });

  useEffect(() => {
    if (error) {
      toast.error("Fout bij laden van automatiseringslogboek");
    }
  }, [error]);

  if (isLoading) {
    return (
      <div className="automation-log">
        <Skeleton className="ticket-detail__skel-message" />
        <Skeleton className="ticket-detail__skel-message" />
        <Skeleton className="ticket-detail__skel-message" />
      </div>
    );
  }

  if (!logs || logs.length === 0) {
    return (
      <div className="ticket-detail__card ticket-detail__card--empty">
        <p>Geen automatiseringsregels uitgevoerd voor dit ticket.</p>
      </div>
    );
  }

  return (
    <div className="automation-log">
      {logs.map((log) => (
        <LogEntry key={log.id} log={log} />
      ))}
    </div>
  );
}
