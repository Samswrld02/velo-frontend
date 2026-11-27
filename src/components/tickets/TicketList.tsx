"use client";

import { useCallback } from "react";
import { formatDistanceToNow } from "date-fns";
import { nl } from "date-fns/locale";
import { StatusBadge } from "./StatusBadge";
import { PriorityBadge } from "./PriorityBadge";
import { MessageSquare, Plus, FilterX, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn, getInitials } from "@/lib/utils";
import type { Ticket } from "@/api/types";

interface TicketListProps {
  tickets: Ticket[];
  tagColorMap: Record<string, string>;
  loading?: boolean;
  selectedTicketId?: string;
  selectedIds: Set<string>;
  isFiltered?: boolean;
  isMyQueue?: boolean;
  onSelect: (ticket: Ticket) => void;
  onToggleSelect: (ticketId: string) => void;
  onToggleAll: () => void;
  onCreateTicket?: () => void;
  onClearFilters?: () => void;
  onDeleteTicket?: (ticket: Ticket) => void;
}

const PRIORITY_BORDER: Record<string, string> = {
  critical: "ticket-row--border-critical",
  high: "ticket-row--border-high",
  normal: "ticket-row--border-normal",
  low: "ticket-row--border-low",
};

function TicketSkeleton() {
  return (
    <tr className="ticket-row ticket-row--skeleton">
      <td className="ticket-row__cell ticket-row__cell--checkbox"><div className="ticket-row__skel ticket-row__skel--id" /></td>
      <td className="ticket-row__cell"><div className="ticket-row__skel ticket-row__skel--id" /></td>
      <td className="ticket-row__cell"><div className="ticket-row__skel ticket-row__skel--subject" /></td>
      <td className="ticket-row__cell"><div className="ticket-row__skel ticket-row__skel--badge" /></td>
      <td className="ticket-row__cell"><div className="ticket-row__skel ticket-row__skel--badge" /></td>
      <td className="ticket-row__cell"><div className="ticket-row__skel ticket-row__skel--assignee" /></td>
      <td className="ticket-row__cell ticket-row__cell--right"><div className="ticket-row__skel ticket-row__skel--time" /></td>
      <td className="ticket-row__cell ticket-row__cell--actions" />
    </tr>
  );
}

function TicketRow({
  ticket,
  isSelected,
  isChecked,
  onSelect,
  onToggleSelect,
  onDelete,
}: {
  ticket: Ticket;
  isSelected: boolean;
  isChecked: boolean;
  onSelect: (ticket: Ticket) => void;
  onToggleSelect: (ticketId: string) => void;
  onDelete?: (ticket: Ticket) => void;
}) {
  const assignee = ticket.assignees?.[0];

  const handleCheckedChange = useCallback(() => {
    onToggleSelect(ticket.id);
  }, [onToggleSelect, ticket.id]);

  const handleCheckboxClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
  }, []);

  const handleDeleteClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete?.(ticket);
  }, [onDelete, ticket]);

  const handleRowClick = useCallback((e: React.MouseEvent<HTMLTableRowElement>) => {
    console.log(e.target + " clicked");
    if ((e.target as HTMLElement).closest('[data-slot="checkbox"]')) return;
    onSelect(ticket);
  }, [onSelect, ticket]);

  return (
    <tr
      className={cn(
        "ticket-row",
        PRIORITY_BORDER[ticket.priority] ?? "ticket-row--border-low",
        !ticket.is_read && "ticket-row--unread",
        isSelected && "ticket-row--selected",
        isChecked && "ticket-row--selected",
      )}
      onClick={handleRowClick}
    >
      <td className="ticket-row__cell ticket-row__cell--checkbox" data-slot="checkbox">
        <Checkbox 
          checked={isChecked}
          onCheckedChange={handleCheckedChange}
          onClick={handleCheckboxClick}

        />
      </td>
      <td className="ticket-row__cell ticket-row__cell--id">
        <span className="ticket-row__number">#{ticket.ticket_number}</span>
      </td>
      <td className="ticket-row__cell ticket-row__cell--subject">
        <span className="ticket-row__subject-line">
          {!ticket.is_read && (
            <span className="ticket-row__unread-dot">
              <span className="visually-hidden">Ongelezen</span>
            </span>
          )}
          <span className="ticket-row__subject">{ticket.subject}</span>
        </span>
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
      <td className="ticket-row__cell ticket-row__cell--actions">
        {onDelete && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Ticket verwijderen"
            onClick={handleDeleteClick}
          >
            <Trash2 />
          </Button>
        )}
      </td>
    </tr>
  );
}

export function TicketList({
  tickets,
  loading,
  selectedTicketId,
  selectedIds,
  isFiltered,
  isMyQueue,
  onSelect,
  onToggleSelect,
  onToggleAll,
  onCreateTicket,
  onClearFilters,
  onDeleteTicket,
}: TicketListProps) {
  const allSelected = tickets.length > 0 && tickets.every((t) => selectedIds.has(t.id));
  const someSelected = tickets.some((t) => selectedIds.has(t.id));

  if (loading) {
    return (
      <div className="ticket-table__scroll">
        <table className="ticket-table">
          <thead>
            <tr className="ticket-table__head-row">
              <th className="ticket-table__th ticket-table__th--checkbox" />
              <th className="ticket-table__th">Ticket ID</th>
              <th className="ticket-table__th">Onderwerp</th>
              <th className="ticket-table__th">Status</th>
              <th className="ticket-table__th">Prioriteit</th>
              <th className="ticket-table__th">Toegewezen</th>
              <th className="ticket-table__th ticket-table__th--right">Bijgewerkt</th>
              <th className="ticket-table__th ticket-table__th--actions" />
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
        {isFiltered ? (
          <>
            <h3 className="ticket-table__empty-title">Geen tickets gevonden</h3>
            <p className="ticket-table__empty-text">
              Er zijn geen tickets die overeenkomen met de geselecteerde filters.
            </p>
            {onClearFilters && (
              <Button size="sm" variant="outline" className="ticket-table__empty-cta" onClick={onClearFilters}>
                <FilterX />
                Filters wissen
              </Button>
            )}
          </>
        ) : isMyQueue ? (
          <>
            <h3 className="ticket-table__empty-title">Geen tickets aan jou toegewezen</h3>
            <p className="ticket-table__empty-text">
              Tickets die aan jou worden toegewezen verschijnen hier.
            </p>
          </>
        ) : (
          <>
            <h3 className="ticket-table__empty-title">Nog geen tickets</h3>
            <p className="ticket-table__empty-text">
              Maak je eerste ticket aan om te beginnen.
            </p>
            {onCreateTicket && (
              <Button size="sm" className="ticket-table__empty-cta" onClick={onCreateTicket}>
                <Plus />
                Maak een ticket aan
              </Button>
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <div className="ticket-table__scroll">
      <table className="ticket-table">
        <thead>
          <tr className="ticket-table__head-row">
            <th className="ticket-table__th ticket-table__th--checkbox">
              <Checkbox
                checked={allSelected || someSelected}
                indeterminate={someSelected && !allSelected}
                onCheckedChange={onToggleAll}
              />
            </th>
            <th className="ticket-table__th">Ticket ID</th>
            <th className="ticket-table__th">Onderwerp</th>
            <th className="ticket-table__th">Status</th>
            <th className="ticket-table__th">Prioriteit</th>
            <th className="ticket-table__th">Toegewezen</th>
            <th className="ticket-table__th ticket-table__th--right">Bijgewerkt</th>
            <th className="ticket-table__th ticket-table__th--actions" />
          </tr>
        </thead>
        <tbody>
          {tickets.map((ticket) => (
            <TicketRow
              key={ticket.id}
              ticket={ticket}
              isSelected={selectedTicketId === ticket.id}
              isChecked={selectedIds.has(ticket.id)}
              onSelect={onSelect}
              onToggleSelect={onToggleSelect}
              onDelete={onDeleteTicket}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
