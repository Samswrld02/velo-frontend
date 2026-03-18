"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Status = "new" | "in_progress" | "resolved" | "closed";

interface StatusBadgeProps {
  status: Status;
}

const statusConfig: Record<Status, { label: string; className: string }> = {
  new: {
    label: "Nieuw",
    className:
      "bg-status-new/10 text-status-new border-status-new/20",
  },
  in_progress: {
    label: "In behandeling",
    className:
      "bg-status-in-progress/10 text-status-in-progress border-status-in-progress/20",
  },
  resolved: {
    label: "Opgelost",
    className:
      "bg-status-resolved/10 text-status-resolved border-status-resolved/20",
  },
  closed: {
    label: "Gesloten",
    className:
      "bg-status-closed/10 text-status-closed border-status-closed/20",
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status as Status] ?? {
    label: status,
    className: "bg-muted text-muted-foreground border-border",
  };

  return (
    <Badge variant="outline" className={cn("font-medium", config.className)}>
      {config.label}
    </Badge>
  );
}
