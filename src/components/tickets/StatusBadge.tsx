"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Status = "new" | "in_progress" | "resolved" | "closed";

interface StatusBadgeProps {
  status: Status;
}

const statusConfig: Record<Status, { label: string; style: React.CSSProperties }> = {
  new: {
    label: "Nieuw",
    style: {
      backgroundColor: "var(--color-status-new-bg)",
      color: "var(--color-status-new)",
      borderColor: "var(--color-status-new)",
    },
  },
  in_progress: {
    label: "In behandeling",
    style: {
      backgroundColor: "var(--color-status-in-progress-bg)",
      color: "var(--color-status-in-progress)",
      borderColor: "var(--color-status-in-progress)",
    },
  },
  resolved: {
    label: "Opgelost",
    style: {
      backgroundColor: "var(--color-status-resolved-bg)",
      color: "var(--color-status-resolved)",
      borderColor: "var(--color-status-resolved)",
    },
  },
  closed: {
    label: "Gesloten",
    style: {
      backgroundColor: "var(--color-status-closed-bg)",
      color: "var(--color-status-closed)",
      borderColor: "var(--color-status-closed)",
    },
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status as Status] ?? {
    label: status,
    style: {},
  };

  return (
    <Badge
      variant="outline"
      className={cn("badge--status", `badge--status-${status}`)}
      style={config.style}
    >
      {config.label}
    </Badge>
  );
}
