"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { AtSign, ChevronDown, ChevronUp, Lock, Mail, Reply, StickyNote } from "lucide-react";
import { EmailThreadMessage } from "@/components/tickets/timeline/EmailThreadMessage";
import { TimelineEvent } from "@/components/tickets/timeline/TimelineEvent";
import { TimelineNotepadNote } from "@/components/tickets/timeline/TimelineNotepadNote";
import {
  countByFilter,
  filterTimeline,
  groupByDay,
  hasMention,
  type TimelineFilter,
  type TimelineItem,
} from "@/lib/timeline";
import { cn } from "@/lib/utils";

/** Vanaf dit aantal items klapt het midden van de tijdlijn in. */
const COLLAPSE_THRESHOLD = 8;
const VISIBLE_AT_END = 5;

const FILTERS: { value: TimelineFilter; label: string }[] = [
  { value: "all", label: "Alles" },
  { value: "emails", label: "E-mails" },
  { value: "notes", label: "Notities" },
  { value: "mentions", label: "Vermeldingen" },
  { value: "activity", label: "Activiteit" },
];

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

function itemVariant(item: TimelineItem): string {
  if (item.kind === "email") return item.message.author_type === "contact" ? "contact" : "agent";
  if (item.kind === "internal_note") return "internal";
  if (item.kind === "notepad_note") return hasMention(item) ? "mention" : "note";
  return "event";
}

function ItemDot({ item }: { item: TimelineItem }) {
  const variant = itemVariant(item);
  const Icon = {
    contact: Mail,
    agent: Reply,
    internal: Lock,
    mention: AtSign,
    note: StickyNote,
    event: null,
  }[variant];
  return <span className="ticket-timeline__dot" aria-hidden="true">{Icon && <Icon />}</span>;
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
  const [filter, setFilter] = useState<TimelineFilter>("all");
  const [expanded, setExpanded] = useState(false);

  const counts = useMemo(() => countByFilter(items), [items]);
  const filtered = useMemo(() => filterTimeline(items, filter), [items, filter]);

  const highlightedIndex = filtered.findIndex((item) => item.id === highlightedId);
  const hiddenCount = filtered.length - 1 - VISIBLE_AT_END;
  const highlightIsHidden = highlightedIndex > 0 && highlightedIndex < filtered.length - VISIBLE_AT_END;
  // Inklappen kan alleen als de lijst lang genoeg is en het gelinkte item dan niet verdwijnt.
  const collapsible = filtered.length > COLLAPSE_THRESHOLD && !highlightIsHidden;
  const collapsed = collapsible && !expanded;

  const visible = useMemo(
    () => (collapsed ? [filtered[0], ...filtered.slice(-VISIBLE_AT_END)] : filtered),
    [collapsed, filtered],
  );
  const days = useMemo(() => groupByDay(visible, now), [visible, now]);
  const lastItemId = filtered[filtered.length - 1]?.id;

  useEffect(() => {
    if (!highlightedId) return;
    document
      .getElementById(`timeline-item-${highlightedId}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlightedId]);

  if (items.length === 0) {
    return <div className="email-thread__empty text-muted">Geen berichten gevonden.</div>;
  }

  return (
    <div className="ticket-timeline">
      <div className="ticket-timeline__filters" role="group" aria-label="Filter tijdlijn">
        {FILTERS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            className="ticket-timeline__filter"
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
          >
            {label}
            <span className="ticket-timeline__filter-count">{counts[value]}</span>
          </button>
        ))}
      </div>

      <ol className="ticket-timeline__list">
        {days.map((day) => (
          <Fragment key={day.key}>
            <li className="ticket-timeline__day">{day.label}</li>
            {day.items.map((item) => (
              <Fragment key={`${item.kind}-${item.id}`}>
                <li
                  id={`timeline-item-${item.id}`}
                  data-kind={item.kind}
                  className={cn(
                    "ticket-timeline__item",
                    `ticket-timeline__item--${itemVariant(item)}`,
                    item.id === highlightedId && "ticket-timeline__item--highlighted",
                  )}
                >
                  <ItemDot item={item} />
                  <TimelineItemContent
                    item={item}
                    authorNames={authorNames}
                    highlighted={item.id === highlightedId}
                    expanded={item.id === lastItemId || item.id === highlightedId}
                    onOpenInNotepad={onOpenInNotepad}
                    onTrelloClick={onTrelloClick}
                    onDeleteMessage={onDeleteMessage}
                  />
                </li>
                {collapsible && item === visible[0] && (
                  <li className="ticket-timeline__collapsed">
                    <button
                      type="button"
                      className="email-thread__expand-btn"
                      aria-expanded={!collapsed}
                      onClick={() => setExpanded(collapsed)}
                    >
                      {collapsed ? <ChevronDown className="icon icon--sm" /> : <ChevronUp className="icon icon--sm" />}
                      {collapsed ? `${hiddenCount} eerdere items tonen` : "Eerdere items verbergen"}
                    </button>
                  </li>
                )}
              </Fragment>
            ))}
          </Fragment>
        ))}
      </ol>
    </div>
  );
}

function TimelineItemContent({
  item,
  authorNames,
  highlighted,
  expanded,
  onOpenInNotepad,
  onTrelloClick,
  onDeleteMessage,
}: {
  item: TimelineItem;
  authorNames: Record<string, string>;
  highlighted: boolean;
  expanded: boolean;
  onOpenInNotepad: (entryId: string) => void;
  onTrelloClick?: (messageId: string) => void;
  onDeleteMessage?: (messageId: string) => void;
}) {
  switch (item.kind) {
    case "email":
    case "internal_note":
      return (
        <EmailThreadMessage
          message={item.message}
          defaultExpanded={expanded}
          onTrelloClick={onTrelloClick ? () => onTrelloClick(item.message.id) : undefined}
          onDelete={onDeleteMessage}
        />
      );
    case "notepad_note":
      return (
        <TimelineNotepadNote
          entry={item.entry}
          at={item.at}
          authorName={authorNames[item.entry.created_by] ?? "Onbekend"}
          repliesTo={item.repliesTo}
          highlighted={highlighted}
          onOpenInNotepad={onOpenInNotepad}
        />
      );
    case "event":
      return <TimelineEvent activity={item.activity} />;
  }
}
