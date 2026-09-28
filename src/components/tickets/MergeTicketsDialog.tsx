"use client";

import { useCallback, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Ticket } from "@/api/types";

interface MergeTicketsDialogProps {
  open: boolean;
  onClose: () => void;
  tickets: Ticket[];
  onConfirm: (targetTicketId: string, sourceTicketIds: string[]) => void;
  loading?: boolean;
}

export function MergeTicketsDialog({
  open,
  onClose,
  tickets,
  onConfirm,
  loading,
}: MergeTicketsDialogProps) {
  const [targetId, setTargetId] = useState<string | null>(null);

  // The chosen target only counts while it is still part of the selection
  const selectedTargetId =
    targetId && tickets.some((t) => t.id === targetId) ? targetId : null;

  const handleOpenChange = useCallback(
    (isOpen: boolean) => {
      if (!isOpen) {
        onClose();
        setTargetId(null);
      }
    },
    [onClose],
  );

  const handleConfirm = useCallback(() => {
    if (!selectedTargetId) return;
    const sourceIds = tickets.filter((t) => t.id !== selectedTargetId).map((t) => t.id);
    onConfirm(selectedTargetId, sourceIds);
  }, [selectedTargetId, tickets, onConfirm]);

  const handleSelect = useCallback((id: string) => {
    setTargetId(id);
  }, []);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="dialog-content--md">
        <DialogHeader>
          <DialogTitle>Tickets samenvoegen</DialogTitle>
          <DialogDescription>
            Selecteer het doelticket. Alle berichten en bijlagen van de andere
            tickets worden verplaatst naar het doelticket. De brontickets worden
            gesloten.
          </DialogDescription>
        </DialogHeader>

        <div className="merge-dialog__list">
          {tickets.map((ticket) => (
            <button
              key={ticket.id}
              type="button"
              className={cn(
                "merge-dialog__ticket",
                selectedTargetId === ticket.id && "merge-dialog__ticket--selected",
              )}
              onClick={() => handleSelect(ticket.id)}
            >
              <span className="merge-dialog__ticket-number">
                #{ticket.ticket_number}
              </span>
              <span className="merge-dialog__ticket-subject">
                {ticket.subject}
              </span>
              {selectedTargetId === ticket.id && (
                <span className="merge-dialog__ticket-badge">Doel</span>
              )}
            </button>
          ))}
        </div>
        <p className="merge-dialog__hint">
          Klik op een ticket om het als doelticket te selecteren.
        </p>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Annuleren
          </Button>
          <Button onClick={handleConfirm} disabled={!selectedTargetId || loading}>
            {loading ? "Samenvoegen..." : "Samenvoegen"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
