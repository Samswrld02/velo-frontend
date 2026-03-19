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
  className: string;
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
        className: "bg-red-50 text-red-600 border-red-200",
      };
    }

    if (minutesRemaining < 240) {
      const hours = Math.floor(minutesRemaining / 60);
      const mins = minutesRemaining % 60;
      return {
        label: `${hours}u ${mins}m`,
        className: "bg-orange-50 text-orange-600 border-orange-200",
      };
    }

    const hours = Math.floor(minutesRemaining / 60);
    const mins = minutesRemaining % 60;
    return {
      label: `${hours}u ${mins}m`,
      className: "bg-green-50 text-green-700 border-green-200",
    };
  }, [slaDeadline, slaBreached]);

  const status = getStatus();
  if (!status) return null;

  return (
    <Badge variant="outline" className={cn("font-medium", status.className)}>
      <Clock className="h-3 w-3 mr-1" />
      {status.label}
    </Badge>
  );
}
