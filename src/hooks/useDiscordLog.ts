import { useCallback } from "react";
import api from "@/api/client";

type EventType =
  | "ticket_created"
  | "status_changed"
  | "priority_changed"
  | "assignee_added"
  | "assignee_removed"
  | "tag_added"
  | "tag_removed"
  | "reply_sent"
  | "contact_changed"
  | "trello_board_connected"
  | "trello_board_disconnected"
  | "trello_card_created";

interface LogPayload {
  inboxId: string;
  ticketId: string;
  ticketNumber: number;
  ticketSubject: string;
  eventType: EventType;
  actorName: string;
  actorId?: string;
  details: Record<string, unknown>;
}

export function useDiscordLog() {
  const sendLog = useCallback(async (payload: LogPayload): Promise<void> => {
    try {
      await api.post("/discord-log", {
        inbox_id: payload.inboxId,
        ticket_id: payload.ticketId,
        ticket_number: payload.ticketNumber,
        ticket_subject: payload.ticketSubject,
        event_type: payload.eventType,
        actor_name: payload.actorName,
        actor_id: payload.actorId,
        details: payload.details,
      });
    } catch (err) {
      console.error("Discord log failed:", err);
    }
  }, []);

  return { sendLog };
}
