"use client";

import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Undo2 } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { getBulkOperations } from "@/api/bulkOperations";
import type { BulkOperation } from "@/api/bulkOperations";
import { useOrganization } from "@/contexts/OrganizationContext";

const ACTION_LABELS: Record<string, string> = {
  status: "Status wijziging",
  priority: "Prioriteit wijziging",
  assign: "Toewijzing",
  unassign: "Toewijzing verwijderd",
  add_tags: "Tags toegevoegd",
  remove_tags: "Tags verwijderd",
};

interface BulkOperationsHistoryProps {
  open: boolean;
  onClose: () => void;
  onUndo: (id: string) => Promise<void>;
}

export function BulkOperationsHistory({
  open,
  onClose,
  onUndo,
}: BulkOperationsHistoryProps) {
  const { currentOrganization } = useOrganization();
  const queryClient = useQueryClient();

  const { data: operations = [], isLoading } = useQuery({
    queryKey: ["bulk-operations", currentOrganization?.id],
    queryFn: getBulkOperations,
    enabled: open && !!currentOrganization,
    staleTime: 5_000,
  });

  const handleUndo = useCallback(
    async (op: BulkOperation) => {
      try {
        await onUndo(op.id);
        queryClient.invalidateQueries({ queryKey: ["bulk-operations"] });
      } catch {
        toast.error("Ongedaan maken mislukt.");
      }
    },
    [onUndo, queryClient],
  );

  const handleOpenChange = useCallback(
    (isOpen: boolean) => {
      if (!isOpen) onClose();
    },
    [onClose],
  );

  const formatTime = useCallback((iso: string) => {
    const date = new Date(iso);
    return date.toLocaleString("nl-NL", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  }, []);

  const isExpired = useCallback((op: BulkOperation) => {
    return new Date(op.expires_at) < new Date();
  }, []);

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent side="right">
        <SheetHeader>
          <SheetTitle>Bewerkingsgeschiedenis</SheetTitle>
          <SheetDescription>
            Recente bulkbewerkingen. Bewerkingen kunnen binnen 24 uur ongedaan worden gemaakt.
          </SheetDescription>
        </SheetHeader>

        <div className="bulk-operations-history__list">
          {isLoading && (
            <p className="bulk-operations-history__empty">Laden...</p>
          )}

          {!isLoading && operations.length === 0 && (
            <p className="bulk-operations-history__empty">
              Geen recente bewerkingen.
            </p>
          )}

          {operations.map((op) => {
            const canUndo = op.is_undoable && !op.reverted_at && !isExpired(op);

            return (
              <div key={op.id} className="bulk-operations-history__item">
                <div className="bulk-operations-history__item-header">
                  <span className="bulk-operations-history__action">
                    {ACTION_LABELS[op.action ?? ""] ?? op.action}
                  </span>
                  <span className="bulk-operations-history__time">
                    {formatTime(op.created_at)}
                  </span>
                </div>
                <div className="bulk-operations-history__item-meta">
                  <span>{op.actor_name}</span>
                  <span className="bulk-operations-history__separator">&middot;</span>
                  <span>{op.ticket_ids.length} ticket(s)</span>
                  {op.reverted_at && (
                    <>
                      <span className="bulk-operations-history__separator">&middot;</span>
                      <span className="bulk-operations-history__reverted">Ongedaan gemaakt</span>
                    </>
                  )}
                </div>
                {canUndo && (
                  <button
                    type="button"
                    className="bulk-operations-history__undo-btn"
                    onClick={() => handleUndo(op)}
                  >
                    <Undo2 size={14} />
                    Ongedaan maken
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </SheetContent>
    </Sheet>
  );
}
