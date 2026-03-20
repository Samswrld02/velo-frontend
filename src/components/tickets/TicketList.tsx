"use client";

import { formatDistanceToNow } from "date-fns";
import { nl } from "date-fns/locale";
import { StatusBadge } from "./StatusBadge";
import { PriorityBadge } from "./PriorityBadge";
import { MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Ticket } from "@/api/types";

interface TicketListProps {
  tickets: Ticket[];
  tagColorMap: Record<string, string>;
  loading?: boolean;
  selectedTicketId?: string;
  onSelect: (ticket: Ticket) => void;
}

const PRIORITY_BORDER: Record<string, string> = {
  critical: "ticket-row--border-critical",
  high: "ticket-row--border-high",
  normal: "ticket-row--border-normal",
  low: "ticket-row--border-low",
};

function getInitials(name: string): string {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "?";
}

function TicketSkeleton() {
  return (
    <tr className="ticket-row ticket-row--skeleton">
      <td className="ticket-row__cell"><div className="ticket-row__skel ticket-row__skel--id" /></td>
      <td className="ticket-row__cell"><div className="ticket-row__skel ticket-row__skel--subject" /></td>
      <td className="ticket-row__cell"><div className="ticket-row__skel ticket-row__skel--badge" /></td>
      <td className="ticket-row__cell"><div className="ticket-row__skel ticket-row__skel--badge" /></td>
      <td className="ticket-row__cell"><div className="ticket-row__skel ticket-row__skel--assignee" /></td>
      <td className="ticket-row__cell ticket-row__cell--right"><div className="ticket-row__skel ticket-row__skel--time" /></td>
    </tr>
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
      <div className="ticket-table__scroll">
        <table className="ticket-table">
          <thead>
            <tr className="ticket-table__head-row">
              <th className="ticket-table__th">Ticket ID</th>
              <th className="ticket-table__th">Onderwerp</th>
              <th className="ticket-table__th">Status</th>
              <th className="ticket-table__th">Prioriteit</th>
              <th className="ticket-table__th">Toegewezen</th>
              <th className="ticket-table__th ticket-table__th--right">Bijgewerkt</th>
            </tr>
          </thead>
          <tbody>
            <TicketSkeleton />
            <TicketSkeleton />
            <TicketSkeleton />
            <TicketSkeleton />
          </tbody>
        </table>
      </div>
    );
  }

  if (tickets.length === 0) {
    return (
      <div className="ticket-table__empty">
        <MessageSquare className="ticket-table__empty-icon" />
        <h3 className="ticket-table__empty-title">Geen tickets gevonden</h3>
        <p className="ticket-table__empty-text">
          Er zijn geen tickets die overeenkomen met de geselecteerde filters.
        </p>
      </div>
    );
  }

  return (
    <div className="ticket-table__scroll">
      <table className="ticket-table">
        <thead>
          <tr className="ticket-table__head-row">
            <th className="ticket-table__th">Ticket ID</th>
            <th className="ticket-table__th">Onderwerp</th>
            <th className="ticket-table__th">Status</th>
            <th className="ticket-table__th">Prioriteit</th>
            <th className="ticket-table__th">Toegewezen</th>
            <th className="ticket-table__th ticket-table__th--right">Bijgewerkt</th>
          </tr>
        </thead>
        <tbody>
          {tickets.map((ticket) => {
            const assignee = ticket.assignees?.[0];
            return (
              <tr
                key={ticket.id}
                className={cn(
                  "ticket-row",
                  PRIORITY_BORDER[ticket.priority] ?? "ticket-row--border-low",
                  !ticket.is_read && "ticket-row--unread",
                  selectedTicketId === ticket.id && "ticket-row--selected",
                )}
                onClick={() => onSelect(ticket)}
              >
                <td className="ticket-row__cell ticket-row__cell--id">
                  <span className="ticket-row__number">#{ticket.ticket_number}</span>
                </td>
                <td className="ticket-row__cell ticket-row__cell--subject">
                  <span className="ticket-row__subject">{ticket.subject}</span>
                  {ticket.requester && (
                    <span className="ticket-row__requester">
                      {ticket.requester.name} &bull; {ticket.requester.email}
                    </span>
                  )}
                </td>
                <td className="ticket-row__cell">
                  <StatusBadge status={ticket.status} />
                </td>
                <td className="ticket-row__cell">
                  <PriorityBadge priority={ticket.priority} />
                </td>
                <td className="ticket-row__cell">
                  {assignee ? (
                    <div className="ticket-row__assignee">
                      <div className="ticket-row__assignee-avatar">
                        <span>{getInitials(assignee.name)}</span>
                      </div>
                      <span className="ticket-row__assignee-name">{assignee.name}</span>
                    </div>
                  ) : (
                    <span className="ticket-row__unassigned">Niet toegewezen</span>
                  )}
                </td>
                <td className="ticket-row__cell ticket-row__cell--right">
                  <span className="ticket-row__time">
                    {formatDistanceToNow(new Date(ticket.updated_at ?? ticket.created_at), {
                      addSuffix: true,
                      locale: nl,
                    })}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
