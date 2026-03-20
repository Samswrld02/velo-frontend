"use client";

import { formatDistanceToNow } from "date-fns";
import { nl } from "date-fns/locale";
import { StatusBadge } from "./StatusBadge";
import { PriorityBadge } from "./PriorityBadge";
import { TagBadge } from "./TagBadge";
import { SlaDeadlineBadge } from "./SlaDeadlineBadge";
import { Card, CardContent } from "@/components/ui/card";
import { MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Ticket } from "@/api/types";

interface TicketListProps {
  tickets: Ticket[];
  tagColorMap: Record<string, string>;
  loading?: boolean;
  selectedTicketId?: number;
  onSelect: (ticket: Ticket) => void;
}

function TicketSkeleton() {
  return (
    <Card>
      <CardContent className="ticket-card__content">
        <div className="ticket-card__skeleton">
          <div className="ticket-card__skeleton-badges">
            <div className="ticket-card__skeleton-block ticket-card__skeleton-block--sm" />
            <div className="ticket-card__skeleton-block ticket-card__skeleton-block--badge" />
            <div className="ticket-card__skeleton-block ticket-card__skeleton-block--badge" />
          </div>
          <div className="ticket-card__skeleton-block ticket-card__skeleton-block--title" />
          <div className="ticket-card__skeleton-block ticket-card__skeleton-block--subtitle" />
        </div>
      </CardContent>
    </Card>
  );
}

export function TicketList({
  tickets,
  tagColorMap,
  loading,
  selectedTicketId,
  onSelect,
}: TicketListProps) {
  if (loading) {
    return (
      <div className="stack stack--gap-2">
        <TicketSkeleton />
        <TicketSkeleton />
        <TicketSkeleton />
      </div>
    );
  }

  if (tickets.length === 0) {
    return (
      <div className="ticket-list__empty">
        <MessageSquare className="ticket-list__empty-icon" />
        <h3 className="ticket-list__empty-title">Geen tickets gevonden</h3>
        <p className="ticket-list__empty-text text-muted">
          Er zijn geen tickets die overeenkomen met de geselecteerde filters.
        </p>
      </div>
    );
  }

  return (
    <div className="stack stack--gap-2 stagger-children">
      {tickets.map((ticket) => (
        <Card
          key={ticket.id}
          className={cn(
            "ticket-card",
            "card--interactive",
            ticket.priority && `ticket-card--priority-${ticket.priority}`,
            !ticket.is_read && "ticket-card--unread",
            selectedTicketId === ticket.id && "ticket-card--selected",
          )}
          onClick={() => onSelect(ticket)}
        >
          <CardContent className="ticket-card__content">
            <div className="ticket-card__layout">
              <div className="ticket-card__main">
                <div className="ticket-card__badges">
                  <span className="ticket-card__number">
                    #{ticket.ticket_number}
                  </span>
                  <StatusBadge status={ticket.status} />
                  <PriorityBadge priority={ticket.priority} />
                  {ticket.tags?.map((tagName) => {
                    const color = tagColorMap[tagName];
                    return color ? (
                      <TagBadge key={tagName} name={tagName} color={color} />
                    ) : null;
                  })}
                  {(ticket.sla_deadline || ticket.sla_breached) && (
                    <SlaDeadlineBadge
                      slaDeadline={ticket.sla_deadline}
                      slaBreached={ticket.sla_breached}
                    />
                  )}
                </div>
                <h3 className="ticket-card__subject">
                  {ticket.subject}
                </h3>
                {ticket.requester && (
                  <p className="ticket-card__requester text-muted">
                    {ticket.requester.name} &bull; {ticket.requester.email}
                  </p>
                )}
              </div>
              <div className="ticket-card__time text-muted">
                <div>
                  {formatDistanceToNow(new Date(ticket.created_at), {
                    addSuffix: true,
                    locale: nl,
                  })}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
