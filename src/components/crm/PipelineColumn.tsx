"use client";

import { useDroppable } from "@dnd-kit/core";
import { ScrollArea } from "@/components/ui/scroll-area";
import { DealCard } from "./DealCard";
import type { CrmPipelineStage, CrmDeal } from "@/api/types";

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
      className={`flex min-w-[280px] flex-col rounded-lg border bg-muted/30 transition-colors ${
        isOver ? "bg-primary/10 ring-2 ring-primary/30" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-2 border-b px-3 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className="h-3 w-3 shrink-0 rounded-full"
            style={{ backgroundColor: stage.color }}
          />
          <span className="text-sm font-medium truncate">{stage.name}</span>
        </div>
        <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
          {deals.length}
        </span>
      </div>

      {totalValue > 0 && (
        <div className="border-b px-3 py-1.5">
          <span className="text-xs font-mono text-muted-foreground">
            {formatCurrency(totalValue)}
          </span>
        </div>
      )}

      <ScrollArea className="flex-1 p-2">
        <div className="flex flex-col gap-2">
          {deals.map((deal) => (
            <DealCard key={deal.id} deal={deal} onDealClick={onDealClick} />
          ))}
          {deals.length === 0 && (
            <p className="py-4 text-center text-xs text-muted-foreground">
              Geen deals
            </p>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
