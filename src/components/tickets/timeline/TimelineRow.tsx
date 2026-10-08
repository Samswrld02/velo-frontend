import { AtSign, Lock, Mail, Reply, StickyNote } from "lucide-react";
import { EmailThreadMessage } from "@/components/tickets/timeline/EmailThreadMessage";
import { TimelineEvent } from "@/components/tickets/timeline/TimelineEvent";
import { TimelineNotepadNote } from "@/components/tickets/timeline/TimelineNotepadNote";
import { hasMention, type TimelineItem } from "@/lib/timeline";
import { cn } from "@/lib/utils";

interface TimelineRowProps {
  item: TimelineItem;
  /** user id → naam, voor de schrijver van notitieblok-notities. */
  authorNames: Record<string, string>;
  highlighted: boolean;
  /** E-mail standaard opengeklapt (de nieuwste, of het item uit een melding). */
  expanded: boolean;
  onOpenInNotepad: (entryId: string) => void;
  onTrelloClick?: (messageId: string) => void;
  onDeleteMessage?: (messageId: string) => void;
}

/** Bepaalt de kleur en het icoon van een regel in de tijdlijn. */
function itemVariant(item: TimelineItem): string {
  if (item.kind === "email") {
    if (item.message.author_type === "contact") return "contact";
    return "agent";
  }
  if (item.kind === "internal_note") return "internal";
  if (item.kind === "notepad_note") {
    if (hasMention(item)) return "mention";
    return "note";
  }
  return "event";
}

function itemIcon(variant: string) {
  switch (variant) {
    case "contact":
      return <Mail />;
    case "agent":
      return <Reply />;
    case "internal":
      return <Lock />;
    case "mention":
      return <AtSign />;
    case "note":
      return <StickyNote />;
    default:
      return null;
  }
}

/** Eén regel in de tijdlijn: een bolletje met icoon en daarnaast de inhoud. */
export function TimelineRow(props: TimelineRowProps) {
  const { item, highlighted } = props;
  const variant = itemVariant(item);

  return (
    <li
      id={`timeline-item-${item.id}`}
      data-kind={item.kind}
      className={cn(
        "ticket-timeline__item",
        `ticket-timeline__item--${variant}`,
        highlighted && "ticket-timeline__item--highlighted",
      )}
    >
      <span className="ticket-timeline__dot" aria-hidden="true">
        {itemIcon(variant)}
      </span>
      <TimelineRowContent {...props} />
    </li>
  );
}

/** Kiest per soort item het juiste component. */
function TimelineRowContent({
  item,
  authorNames,
  highlighted,
  expanded,
  onOpenInNotepad,
  onTrelloClick,
  onDeleteMessage,
}: TimelineRowProps) {
  switch (item.kind) {
    case "email":
    case "internal_note": {
      let handleTrelloClick: (() => void) | undefined;
      if (onTrelloClick) handleTrelloClick = () => onTrelloClick(item.message.id);

      return (
        <EmailThreadMessage
          message={item.message}
          defaultExpanded={expanded}
          onTrelloClick={handleTrelloClick}
          onDelete={onDeleteMessage}
        />
      );
    }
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
