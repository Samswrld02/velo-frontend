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
    style: React.CSSProperties;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  low: {
    label: "Low",
    style: {
      backgroundColor: "var(--color-priority-low-bg)",
      color: "var(--color-priority-low)",
      borderColor: "var(--color-priority-low)",
    },
    icon: ArrowDown,
  },
  normal: {
    label: "Normal",
    style: {
      backgroundColor: "var(--color-priority-normal-bg)",
      color: "var(--color-priority-normal)",
      borderColor: "var(--color-priority-normal)",
    },
    icon: AlertCircle,
  },
  high: {
    label: "High",
    style: {
      backgroundColor: "var(--color-priority-high-bg)",
      color: "var(--color-priority-high)",
      borderColor: "var(--color-priority-high)",
    },
    icon: ArrowUp,
  },
  critical: {
    label: "Critical",
    style: {
      backgroundColor: "var(--color-priority-critical-bg)",
      color: "var(--color-priority-critical)",
      borderColor: "var(--color-priority-critical)",
    },
    icon: Zap,
  },
};

const fallbackConfig = {
  label: "Onbekend",
  style: {},
  icon: AlertCircle,
};

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  const config = priorityConfig[priority as Priority] ?? fallbackConfig;
  const Icon = config.icon;

  return (
    <Badge
      variant="outline"
      className={cn("badge--priority", `badge--priority-${priority}`)}
      style={config.style}
    >
      <Icon className="icon icon--xs badge__icon" />
      {config.label}
    </Badge>
  );
}
