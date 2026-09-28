"use client";

import { useState, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { ExternalLink, Loader2, Unlink } from "lucide-react";
import {
  getTrelloBoards,
  getTrelloBoardLists,
  createTrelloCard,
  getTicketTrelloConnection,
  createTicketTrelloConnection,
  deleteTicketTrelloConnection,
} from "@/api/trello";
import type { Ticket, TicketMessage } from "@/api/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface TrelloModalProps {
  ticket: Ticket;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  messageId?: string;
  messages?: TicketMessage[];
}

export function TrelloModal({
  ticket,
  open,
  onOpenChange,
  messageId,
  messages = [],
}: TrelloModalProps) {
  const [selectedBoardId, setSelectedBoardId] = useState<string>("");
  const [selectedListId, setSelectedListId] = useState<string>("");

  const {
    data: connection,
    refetch: refetchConnection,
    isLoading: isLoadingConnection,
  } = useQuery({
    queryKey: ["trello-connection", ticket.id],
    queryFn: () => getTicketTrelloConnection(ticket.id),
    enabled: open,
  });

  const {
    data: boards = [],
    isLoading: isLoadingBoards,
    isError: isBoardsError,
  } = useQuery({
    queryKey: ["trello-boards"],
    queryFn: getTrelloBoards,
    enabled: open && !connection,
  });

  const { data: lists = [], isLoading: isLoadingLists } = useQuery({
    queryKey: ["trello-board-lists", selectedBoardId],
    queryFn: () => getTrelloBoardLists(selectedBoardId),
    enabled: !!selectedBoardId,
  });

  const createCardMutation = useMutation({
    mutationFn: async () => {
      const board = boards.find((b) => b.id === selectedBoardId);
      if (!board) throw new Error("Board niet gevonden");

      // Use linked message body as description if available, fall back to ticket description
      const linkedMessage = messageId
        ? messages.find((m) => m.id === messageId)
        : undefined;
      const description = linkedMessage
        ? linkedMessage.body.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()
        : (ticket.description ?? undefined);

      const card = await createTrelloCard({
        list_id: selectedListId,
        name: `#${ticket.ticket_number} — ${ticket.subject}`,
        description,
      });

      await createTicketTrelloConnection(ticket.id, {
        board_id: board.id,
        board_name: board.name,
        board_url: board.url,
        card_id: card.id,
        card_url: card.url,
      });

      return card;
    },
    onSuccess: () => {
      toast.success("Trello-kaart aangemaakt");
      refetchConnection();
      setSelectedBoardId("");
      setSelectedListId("");
    },
    onError: () => {
      toast.error("Kon Trello-kaart niet aanmaken");
    },
  });

  const unlinkMutation = useMutation({
    mutationFn: () => deleteTicketTrelloConnection(ticket.id),
    onSuccess: () => {
      toast.success("Trello-koppeling verwijderd");
      refetchConnection();
    },
    onError: () => {
      toast.error("Kon koppeling niet verwijderen");
    },
  });

  // Reset state when modal closes (adjusted during render)
  if (!open && (selectedBoardId !== "" || selectedListId !== "")) {
    setSelectedBoardId("");
    setSelectedListId("");
  }

  const handleBoardChange = useCallback(
    (value: string | null) => {
      setSelectedBoardId(value ?? "");
      setSelectedListId("");
    },
    [],
  );

  const handleListChange = useCallback(
    (value: string | null) => {
      setSelectedListId(value ?? "");
    },
    [],
  );

  const handleCreate = useCallback(() => {
    createCardMutation.mutate();
  }, [createCardMutation]);

  const handleUnlink = useCallback(() => {
    unlinkMutation.mutate();
  }, [unlinkMutation]);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      onOpenChange(nextOpen);
    },
    [onOpenChange],
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="trello-modal">
        <DialogHeader>
          <DialogTitle>Trello-integratie</DialogTitle>
          <DialogDescription>
            Koppel dit ticket aan een Trello-kaart.
          </DialogDescription>
        </DialogHeader>

        {isLoadingConnection ? (
          <div className="trello-modal__loading">
            <Loader2 className="icon icon--md icon--spin text-muted" />
          </div>
        ) : connection ? (
          <div className="trello-modal__connected">
            <div className="trello-modal__connection-card">
              <p className="trello-modal__connection-title">Gekoppeld aan Trello</p>
              <p className="trello-modal__connection-board text-muted">
                Board: {connection.board_name}
              </p>
              {connection.card_url && (
                <a
                  href={connection.card_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="trello-modal__card-link"
                >
                  <ExternalLink className="icon icon--xs" />
                  Kaart openen in Trello
                </a>
              )}
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                size="sm"
                onClick={handleUnlink}
                disabled={unlinkMutation.isPending}
                className="trello-modal__unlink-btn"
              >
                <Unlink className="icon icon--sm" />
                Koppeling verwijderen
              </Button>
            </DialogFooter>
          </div>
        ) : isBoardsError ? (
          <div className="trello-modal__error text-muted">
            <p>Kan geen verbinding maken met Trello.</p>
            <p className="trello-modal__error-hint">
              Controleer of de Trello-integratie is ingesteld.
            </p>
          </div>
        ) : (
          <div className="trello-modal__form">
            <div className="form-field">
              <label className="form-field__label">Board</label>
              <Select
                value={selectedBoardId}
                onValueChange={handleBoardChange}
                disabled={isLoadingBoards}
              >
                <SelectTrigger className="trello-modal__select">
                  <SelectValue placeholder="Selecteer een board...">{selectedBoardId ? (boards.find((b) => b.id === selectedBoardId)?.name ?? selectedBoardId) : null}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {boards.map((board) => (
                    <SelectItem key={board.id} value={board.id}>
                      {board.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedBoardId && (
              <div className="form-field">
                <label className="form-field__label">Lijst</label>
                <Select
                  value={selectedListId}
                  onValueChange={handleListChange}
                  disabled={isLoadingLists}
                >
                  <SelectTrigger className="trello-modal__select">
                    <SelectValue placeholder="Selecteer een lijst...">{selectedListId ? (lists.find((l) => l.id === selectedListId)?.name ?? selectedListId) : null}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {lists.map((list) => (
                      <SelectItem key={list.id} value={list.id}>
                        {list.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <DialogFooter>
              <Button
                size="sm"
                onClick={handleCreate}
                disabled={
                  !selectedListId || createCardMutation.isPending
                }
              >
                {createCardMutation.isPending && (
                  <Loader2 className="icon icon--sm icon--spin" />
                )}
                Kaart aanmaken
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
