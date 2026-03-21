"use client";

import type { CSSProperties } from "react";
import { useDroppable } from "@dnd-kit/core";
import { ScrollArea } from "@/components/ui/scroll-area";
import { DealCard } from "./DealCard";
import type { CrmPipelineStage, CrmDeal } from "@/api/types";
import { cn } from "@/lib/utils";

interface PipelineColumnProps {
  stage: CrmPipelineStage;
  deals: CrmDeal[];
  onDealClick: (deal: CrmDeal) => void;
}

function formatCurrency(value: number): string {
  return value.toLocaleString("nl-NL", { style: "currency", currency: "EUR" });
}

export function PipelineColumn({
  stage,
  deals,
  onDealClick,
}: PipelineColumnProps) {
  const { isOver, setNodeRef } = useDroppable({ id: stage.id });

  const totalValue = deals.reduce((sum, d) => sum + (d.value ?? 0), 0);

  return (
    <div
      ref={setNodeRef}
      className={cn("pipeline-column", isOver && "pipeline-column--over")}
    >
      <div className="pipeline-column__header">
        <div className="pipeline-column__title-row">
          <div
            className="pipeline-column__color-dot"
            style={{ '--dot-color': stage.color } as CSSProperties}
          />
          <span className="pipeline-column__name">{stage.name}</span>
        </div>
        <span className="pipeline-column__count">
          {deals.length}
        </span>
      </div>

      {totalValue > 0 && (
        <div className="pipeline-column__total">
          <span className="pipeline-column__total-value">
            {formatCurrency(totalValue)}
          </span>
        </div>
      )}

      <ScrollArea className="pipeline-column__scroll">
        <div className="pipeline-column__deals">
          {deals.map((deal) => (
            <DealCard key={deal.id} deal={deal} onDealClick={onDealClick} />
          ))}
          {deals.length === 0 && (
            <p className="pipeline-column__empty">
              Geen deals
            </p>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
