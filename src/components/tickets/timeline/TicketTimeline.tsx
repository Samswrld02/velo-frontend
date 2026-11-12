"use client";

import { Fragment } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { TimelineFilters } from "@/components/tickets/timeline/TimelineFilters";
import { TimelineRow } from "@/components/tickets/timeline/TimelineRow";
import { useTimelineView } from "@/components/tickets/timeline/useTimelineView";
import type { TimelineItem } from "@/lib/timeline";

interface TicketTimelineProps {
  items: TimelineItem[];
  /** user id → naam, voor de schrijver van notitieblok-notities. */
  authorNames: Record<string, string>;
  /** Id van de notitie of het bericht waar een melding naartoe linkt. */
  highlightedId?: string;
  now?: Date;
  onOpenInNotepad: (entryId: string) => void;
  onTrelloClick?: (messageId: string) => void;
  onDeleteMessage?: (messageId: string) => void;
}

/** Tijdlijn van een ticket: e-mails, interne notities, notitieblok-notities en systeemregels per dag. */
export function TicketTimeline({
  items,
  authorNames,
  highlightedId,
  now,
  onOpenInNotepad,
  onTrelloClick,
  onDeleteMessage,
}: TicketTimelineProps) {
  const view = useTimelineView(items, highlightedId, now);

  if (items.length === 0) {
    return <div className="email-thread__empty text-muted">Geen berichten gevonden.</div>;
  }

  return (
    <div className="ticket-timeline">
      <TimelineFilters active={view.filter} counts={view.counts} onChange={view.setFilter} />

      <ol className="ticket-timeline__list">
        {view.days.map((day) => (
          <Fragment key={day.key}>
            <li className="ticket-timeline__day">{day.label}</li>

            {day.items.map((item) => {
              const isHighlighted = item.id === highlightedId;
              const isLast = item.id === view.lastItemId;
              // De inklapknop staat altijd direct onder het eerste item.
              const showToggleBelow = view.collapsible && item.id === view.firstItemId;

              return (
                <Fragment key={`${item.kind}-${item.id}`}>
                  <TimelineRow
                    item={item}
                    authorNames={authorNames}
                    highlighted={isHighlighted}
                    expanded={isLast || isHighlighted}
                    onOpenInNotepad={onOpenInNotepad}
                    onTrelloClick={onTrelloClick}
                    onDeleteMessage={onDeleteMessage}
                  />
                  {showToggleBelow && (
                    <CollapseToggle
                      collapsed={view.collapsed}
                      hiddenCount={view.hiddenCount}
                      onToggle={view.toggleCollapsed}
                    />
                  )}
                </Fragment>
              );
            })}
          </Fragment>
        ))}
      </ol>
    </div>
  );
}

/** Knop om de eerdere items te tonen of weer te verbergen. */
function CollapseToggle({
  collapsed,
  hiddenCount,
  onToggle,
}: {
  collapsed: boolean;
  hiddenCount: number;
  onToggle: () => void;
}) {
  let icon = <ChevronUp className="icon icon--sm" />;
  let label = "Eerdere items verbergen";
  if (collapsed) {
    icon = <ChevronDown className="icon icon--sm" />;
    label = `${hiddenCount} eerdere items tonen`;
  }

  return (
    <li className="ticket-timeline__collapsed">
      <button type="button" className="email-thread__expand-btn" aria-expanded={!collapsed} onClick={onToggle}>
        {icon}
        {label}
      </button>
    </li>
  );
}
