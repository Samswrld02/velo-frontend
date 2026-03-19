"use client";

import { useCallback } from "react";
import { differenceInMinutes } from "date-fns";
import { parseISO } from "date-fns";
import { Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface SlaDeadlineBadgeProps {
  slaDeadline: string | null;
  slaBreached: boolean;
}

interface SlaStatus {
  label: string;
  modifier: string;
}

export function SlaDeadlineBadge({
  slaDeadline,
  slaBreached,
}: SlaDeadlineBadgeProps) {
  const getStatus = useCallback((): SlaStatus | null => {
    if (!slaDeadline) return null;

    const deadline = parseISO(slaDeadline);
    const minutesRemaining = differenceInMinutes(deadline, new Date());

    if (slaBreached || minutesRemaining <= 0) {
      return {
        label: "Geschonden",
        modifier: "breached",
      };
    }

    if (minutesRemaining < 240) {
      const hours = Math.floor(minutesRemaining / 60);
      const mins = minutesRemaining % 60;
      return {
        label: `${hours}u ${mins}m`,
        modifier: "warning",
      };
    }

    const hours = Math.floor(minutesRemaining / 60);
    const mins = minutesRemaining % 60;
    return {
      label: `${hours}u ${mins}m`,
      modifier: "ok",
    };
  }, [slaDeadline, slaBreached]);

  const status = getStatus();
  if (!status) return null;

  return (
    <Badge
      variant="outline"
      className={cn("badge--sla", `badge--sla-${status.modifier}`)}
    >
      <Clock className="icon icon--xs badge__icon" />
      {status.label}
    </Badge>
  );
}
