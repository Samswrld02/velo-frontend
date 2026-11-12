import { ArrowRight } from "lucide-react";
import type { TicketMessage, TicketNotepadEntry } from "@/api/types";
import { MentionText } from "@/components/tickets/MentionText";
import { formatTime, messageAuthorName } from "@/lib/timeline";
import { cn } from "@/lib/utils";

interface TimelineNotepadNoteProps {
  entry: TicketNotepadEntry;
  /** Moment waarop deze notitie in de tijdlijn staat (vermelding of laatste bewerking). */
  at: string;
  authorName: string;
  repliesTo: TicketMessage | null;
  highlighted?: boolean;
  onOpenInNotepad: (entryId: string) => void;
}

/** Notitie uit het Notitieblok in de tijdlijn, met wie er vermeld is en op welke e-mail het reageert. */
export function TimelineNotepadNote({
  entry,
  at,
  authorName,
  repliesTo,
  highlighted = false,
  onOpenInNotepad,
}: TimelineNotepadNoteProps) {
  const mentions = entry.mentions ?? [];

  return (
    <article className={cn("ticket-timeline__note", highlighted && "ticket-timeline__note--highlighted")}>
      <div className="ticket-timeline__note-head">
        <span className="ticket-timeline__note-title">
          <span className="email-message__author">{authorName}</span>
          {mentions.length > 0 ? (
            <>
              {" vermeldde "}
              {mentions.map((mention, index) => (
                <span key={mention.user_id}>
                  {index > 0 && ", "}
                  <span className="notepad-entry__mention">@{mention.name}</span>
                </span>
              ))}
              {" in het Notitieblok"}
            </>
          ) : (
            " schreef in het Notitieblok"
          )}
        </span>
        <time className="email-message__timestamp" dateTime={at}>
          {formatTime(at)}
        </time>
      </div>

      <p className="ticket-timeline__note-quote">
        <MentionText content={entry.content ?? ""} />
      </p>

      <div className="ticket-timeline__note-foot">
        {repliesTo && (
          <span className="ticket-timeline__note-context">
            {`Reageert op e-mail van ${messageAuthorName(repliesTo)} · ${formatTime(repliesTo.created_at)}`}
          </span>
        )}
        <button
          type="button"
          className="ticket-timeline__note-link"
          onClick={() => onOpenInNotepad(entry.id)}
        >
          Bekijk in notitieblok
          <ArrowRight className="icon icon--xs" />
        </button>
      </div>
    </article>
  );
}
