"use client";

import { useCallback } from "react";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { Card } from "@/components/ui/card";
import { AlertTriangle, Calendar, User } from "lucide-react";
import type { CrmDeal } from "@/api/types";

interface DealCardProps {
  deal: CrmDeal;
  onDealClick: (deal: CrmDeal) => void;
}

function formatCurrency(value: number | null): string {
  if (value == null) return "";
  return value.toLocaleString("nl-NL", { style: "currency", currency: "EUR" });
}

export function DealCard({ deal, onDealClick }: DealCardProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: deal.id });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.5 : undefined,
  };

  const handleClick = useCallback(() => {
    if (!isDragging) {
      onDealClick(deal);
    }
  }, [isDragging, onDealClick, deal]);

  return (
    <Card
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={handleClick}
      className={`cursor-grab p-3 transition-shadow hover:shadow-md active:cursor-grabbing ${
        deal.is_rotting
          ? "border-l-4 border-l-destructive bg-destructive/5"
          : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium leading-tight truncate">
          {deal.title}
        </p>
        {deal.is_rotting && (
          <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" />
        )}
      </div>

      {deal.contact?.name && (
        <div className="mt-1.5 flex items-center gap-1 text-xs text-muted-foreground">
          <User className="h-3 w-3 shrink-0" />
          <span className="truncate">{deal.contact.name}</span>
        </div>
      )}

      <div className="mt-2 flex items-center justify-between gap-2">
        {deal.value != null && deal.value > 0 && (
          <span className="text-xs font-mono text-muted-foreground">
            {formatCurrency(deal.value)}
          </span>
        )}
        {deal.expected_close_date && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Calendar className="h-3 w-3" />
            <span>
              {new Date(deal.expected_close_date).toLocaleDateString("nl-NL", {
                day: "numeric",
                month: "short",
              })}
            </span>
          </div>
        )}
      </div>

      {deal.owner?.name && (
        <p className="mt-1 text-xs text-muted-foreground truncate">
          {deal.owner.name}
        </p>
      )}
    </Card>
  );
}
