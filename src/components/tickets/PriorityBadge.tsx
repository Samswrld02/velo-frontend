"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { AlertCircle, ArrowDown, ArrowUp, Zap } from "lucide-react";

type Priority = "low" | "normal" | "high" | "critical";

interface PriorityBadgeProps {
  priority: Priority;
}

const priorityConfig: Record<
  Priority,
  {
    label: string;
    className: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  low: {
    label: "Low",
    className:
      "bg-priority-low/10 text-priority-low border-priority-low/20",
    icon: ArrowDown,
  },
  normal: {
    label: "Normal",
    className:
      "bg-priority-normal/10 text-priority-normal border-priority-normal/20",
    icon: AlertCircle,
  },
  high: {
    label: "High",
    className:
      "bg-priority-high/10 text-priority-high border-priority-high/20",
    icon: ArrowUp,
  },
  critical: {
    label: "Critical",
    className:
      "bg-priority-critical/10 text-priority-critical border-priority-critical/20",
    icon: Zap,
  },
};

const fallbackConfig = {
  label: "Onbekend",
  className: "bg-muted text-muted-foreground border-border",
  icon: AlertCircle,
};

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  const config = priorityConfig[priority as Priority] ?? fallbackConfig;
  const Icon = config.icon;

  return (
    <Badge variant="outline" className={cn("font-medium", config.className)}>
      <Icon className="h-3 w-3 mr-1" />
      {config.label}
    </Badge>
  );
}
