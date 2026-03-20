"use client";

import { useState, useCallback, useMemo } from "react";
import { ChevronDown } from "lucide-react";
import { EmailThreadMessage } from "./EmailThreadMessage";
import type { TicketMessage } from "@/api/types";

const COLLAPSE_THRESHOLD = 3;

interface EmailThreadProps {
  messages: TicketMessage[];
  onTrelloClick?: (messageId: string) => void;
  onDeleteMessage?: (messageId: string) => void;
}

export function EmailThread({ messages, onTrelloClick, onDeleteMessage }: EmailThreadProps) {
  const [expanded, setExpanded] = useState(false);

  const shouldCollapse = messages.length > COLLAPSE_THRESHOLD;
  const hiddenCount = messages.length - 3;

  const visibleMessages = useMemo(() => {
    if (!shouldCollapse || expanded) return messages;
    return [messages[0], ...messages.slice(-2)];
  }, [messages, shouldCollapse, expanded]);

  const handleExpand = useCallback(() => {
    setExpanded(true);
  }, []);

  if (messages.length === 0) {
    return (
      <div className="email-thread__empty text-muted">
        Geen berichten gevonden.
      </div>
    );
  }

  return (
    <div className="email-thread">
      {/* First message always expanded */}
      <EmailThreadMessage
        key={visibleMessages[0].id}
        message={visibleMessages[0]}
        defaultExpanded
        onTrelloClick={
          onTrelloClick
            ? () => onTrelloClick(visibleMessages[0].id)
            : undefined
        }
        onDelete={onDeleteMessage}
      />

      {/* Hidden messages indicator */}
      {shouldCollapse && !expanded && hiddenCount > 0 && (
        <button
          type="button"
          onClick={handleExpand}
          className="email-thread__expand-btn"
        >
          <ChevronDown className="icon icon--sm" />
          {hiddenCount} verborgen berichten tonen
        </button>
      )}

      {/* Remaining visible messages */}
      {visibleMessages.slice(1).map((message, index) => (
        <EmailThreadMessage
          key={message.id}
          message={message}
          defaultExpanded={
            // Last message in thread is expanded by default
            !shouldCollapse ||
            expanded ||
            index === visibleMessages.length - 2
          }
          onTrelloClick={
            onTrelloClick ? () => onTrelloClick(message.id) : undefined
          }
          onDelete={onDeleteMessage}
        />
      ))}
    </div>
  );
}
