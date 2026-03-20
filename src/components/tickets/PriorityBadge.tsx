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
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  low: { label: "Low", icon: ArrowDown },
  normal: { label: "Normal", icon: AlertCircle },
  high: { label: "High", icon: ArrowUp },
  critical: { label: "Critical", icon: Zap },
};

const fallbackConfig = {
  label: "Onbekend",
  icon: AlertCircle,
};

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  const config = priorityConfig[priority as Priority] ?? fallbackConfig;
  const Icon = config.icon;

  return (
    <Badge
      variant="outline"
      className={cn("badge--priority", `badge--priority-${priority}`)}
    >
      <Icon className="icon icon--xs badge__icon" />
      {config.label}
    </Badge>
  );
}
