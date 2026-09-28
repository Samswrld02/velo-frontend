"use client";

import { useCallback } from "react";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { Card } from "@/components/ui/card";
import { AlertTriangle, Calendar, User } from "lucide-react";
import { cn } from "@/lib/utils";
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
      className={cn("deal-card", {
        "deal-card--rotting": deal.is_rotting,
        "deal-card--dragging": isDragging,
      })}
    >
      <div className="deal-card__header">
        <p className="deal-card__title">
          {deal.title}
        </p>
        {deal.is_rotting && (
          <AlertTriangle className="icon icon--sm icon--destructive deal-card__alert" />
        )}
      </div>

      {deal.is_rotting && (
        <div className="deal-card__cooling-badge">
          <span>
            {deal.days_since_activity != null
              ? `Deal koelt af — laatste activiteit ${deal.days_since_activity} dagen geleden`
              : "Deal koelt af — geen recente activiteit"}
          </span>
        </div>
      )}

      {deal.contact?.name && (
        <div className="deal-card__contact">
          <User className="icon icon--xs" />
          <span className="deal-card__contact-name">{deal.contact.name}</span>
        </div>
      )}

      <div className="deal-card__footer">
        {deal.value != null && deal.value > 0 && (
          <span className="deal-card__value">
            {formatCurrency(deal.value)}
          </span>
        )}
        {deal.expected_close_date && (
          <div className="deal-card__date">
            <Calendar className="icon icon--xs" />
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
        <p className="deal-card__owner">
          {deal.owner.name}
        </p>
      )}
    </Card>
  );
}
