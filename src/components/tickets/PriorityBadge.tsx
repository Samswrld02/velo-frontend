"use client";

import { cn } from "@/lib/utils";

type Priority = "low" | "normal" | "high" | "critical";

interface PriorityBadgeProps {
  priority: Priority;
}

// Fjord: priority is shown as four rising bars plus a Dutch label.
// The number of filled bars is the level, so it reads without colour too.
const priorityConfig: Record<Priority, { label: string; level: number }> = {
  low: { label: "Laag", level: 1 },
  normal: { label: "Normaal", level: 2 },
  high: { label: "Hoog", level: 3 },
  critical: { label: "Kritiek", level: 4 },
};

const BARS = [1, 2, 3, 4] as const;

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  const config = priorityConfig[priority as Priority] ?? { label: "Onbekend", level: 0 };

  return (
    <span className={cn("priority", `priority--${priority}`)}>
      <span className="priority__bars" aria-hidden="true">
        {BARS.map((bar) => (
          <span
            key={bar}
            className={cn("priority__bar", bar <= config.level && "priority__bar--on")}
          />
        ))}
      </span>
      {config.label}
    </span>
  );
}
