"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Status = "new" | "in_progress" | "on_hold" | "waiting_for_customer" | "resolved" | "closed";

interface StatusBadgeProps {
  status: Status;
}

const statusLabels: Record<Status, string> = {
  new: "Nieuw",
  in_progress: "In behandeling",
  on_hold: "In wacht",
  waiting_for_customer: "Wacht op klant",
  resolved: "Opgelost",
  closed: "Gesloten",
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const label = statusLabels[status as Status] ?? status;

  return (
    <Badge
      variant="outline"
      className={cn("badge--status", `badge--status-${status}`)}
    >
      <span className="badge__dot" aria-hidden="true" />
      {label}
    </Badge>
  );
}
