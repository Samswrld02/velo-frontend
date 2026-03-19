"use client";

import { formatDistanceToNow } from "date-fns";
import { nl } from "date-fns/locale";
import { StatusBadge } from "./StatusBadge";
import { PriorityBadge } from "./PriorityBadge";
import { TagBadge } from "./TagBadge";
import { SlaDeadlineBadge } from "./SlaDeadlineBadge";
import { Card, CardContent } from "@/components/ui/card";
import { MessageSquare } from "lucide-react";
import type { Ticket } from "@/api/types";

interface TicketListProps {
  tickets: Ticket[];
  tagColorMap: Record<string, string>;
  loading?: boolean;
  onSelect: (ticket: Ticket) => void;
}

function TicketSkeleton() {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="animate-pulse">
          <div className="flex items-center gap-2 mb-2">
            <div className="h-4 w-12 bg-muted rounded" />
            <div className="h-5 w-16 bg-muted rounded-full" />
            <div className="h-5 w-14 bg-muted rounded-full" />
          </div>
          <div className="h-5 w-3/4 bg-muted rounded mb-1" />
          <div className="h-4 w-1/2 bg-muted rounded" />
        </div>
      </CardContent>
    </Card>
  );
}

export function TicketList({
  tickets,
  tagColorMap,
  loading,
  onSelect,
}: TicketListProps) {
  if (loading) {
    return (
      <div className="space-y-2">
        <TicketSkeleton />
        <TicketSkeleton />
        <TicketSkeleton />
      </div>
    );
  }

  if (tickets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <MessageSquare className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">Geen tickets gevonden</h3>
        <p className="text-muted-foreground">
          Er zijn geen tickets die overeenkomen met de geselecteerde filters.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {tickets.map((ticket) => (
        <Card
          key={ticket.id}
          className="cursor-pointer hover:bg-accent/50 transition-colors"
          onClick={() => onSelect(ticket)}
        >
          <CardContent className="p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <span className="text-sm font-mono text-muted-foreground">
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
                <h3 className="font-semibold text-base mb-1 truncate">
                  {ticket.subject}
                </h3>
                {ticket.requester && (
                  <p className="text-sm text-muted-foreground">
                    {ticket.requester.name} &bull; {ticket.requester.email}
                  </p>
                )}
              </div>
              <div className="text-right text-sm text-muted-foreground whitespace-nowrap">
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
