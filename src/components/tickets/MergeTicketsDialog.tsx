"use client";

import { useCallback, useEffect, useState } from "react";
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

  // Reset targetId when tickets prop changes (e.g. selection changes)
  useEffect(() => {
    setTargetId((prev) => {
      if (prev === null) return null;
      return tickets.some((t) => t.id === prev) ? prev : null;
    });
  }, [tickets]);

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
    if (!targetId) return;
    const sourceIds = tickets.filter((t) => t.id !== targetId).map((t) => t.id);
    onConfirm(targetId, sourceIds);
  }, [targetId, tickets, onConfirm]);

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
                targetId === ticket.id && "merge-dialog__ticket--selected",
              )}
              onClick={() => handleSelect(ticket.id)}
            >
              <span className="merge-dialog__ticket-number">
                #{ticket.ticket_number}
              </span>
              <span className="merge-dialog__ticket-subject">
                {ticket.subject}
              </span>
              {targetId === ticket.id && (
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
          <Button onClick={handleConfirm} disabled={!targetId || loading}>
            {loading ? "Samenvoegen..." : "Samenvoegen"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
