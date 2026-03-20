"use client";

import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface TagBadgeProps {
  name: string;
  color: string;
  onRemove?: () => void;
  className?: string;
}

export function TagBadge({ name, color, onRemove, className }: TagBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn("badge--tag", className)}
      style={{
        backgroundColor: `color-mix(in srgb, ${color} 10%, transparent)`,
        color: color,
        borderColor: `color-mix(in srgb, ${color} 20%, transparent)`,
      }}
    >
      {name}
      {onRemove && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          aria-label={`${name} verwijderen`}
          className="badge__remove-btn"
        >
          <X className="icon icon--xs" />
        </button>
      )}
    </Badge>
  );
}
