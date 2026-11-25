import { format, isSameDay, isSameYear, subDays } from "date-fns";
import { nl } from "date-fns/locale";
import type { TicketActivity, TicketMessage, TicketNotepadEntry } from "@/api/types";

/**
 * Eén regel in de tijdlijn van een ticket. `at` bepaalt de volgorde.
 * Discriminated union: met `item.kind` weet TypeScript welke velden er zijn.
 */
export type TimelineItem =
  | { kind: "email"; id: string; at: string; message: TicketMessage }
  | { kind: "internal_note"; id: string; at: string; message: TicketMessage }
  | {
      kind: "notepad_note";
      id: string;
      at: string;
      entry: TicketNotepadEntry;
      /** De laatste e-mail vóór deze notitie, om context te tonen. */
      repliesTo: TicketMessage | null;
    }
  | { kind: "event"; id: string; at: string; activity: TicketActivity };

export type TimelineFilter = "all" | "emails" | "notes" | "mentions" | "activity";

export interface TimelineDay {
  key: string;
  label: string;
  items: TimelineItem[];
}

/** Deze gebeurtenissen staan al als eigen item in de tijdlijn (e-mail of notitie). */
const DUPLICATE_EVENT_TYPES = new Set(["note_added", "reply_sent", "customer_replied", "ticket_created"]);

/** Bij gelijke tijd: eerst de e-mail, dan de reactie erop, dan de systeemregel. */
const KIND_ORDER: Record<TimelineItem["kind"], number> = {
  email: 0,
  internal_note: 1,
  notepad_note: 2,
  event: 3,
};

const MENTION_SPAN = /data-type="mention"/;

/** Een notitie met mentions staat op het moment van de eerste vermelding, anders op de laatste bewerking. */
function notepadNoteTime(entry: TicketNotepadEntry): string {
  const mentions = entry.mentions ?? [];
  if (mentions.length === 0) return entry.updated_at;

  const mentionTimes = mentions.map((mention) => mention.mentioned_at);
  mentionTimes.sort();
  return mentionTimes[0];
}

/** De laatste e-mail die vóór `time` binnenkwam. `emails` moet op tijd gesorteerd zijn. */
function lastEmailBefore(emails: TicketMessage[], time: string): TicketMessage | null {
  let match: TicketMessage | null = null;
  for (const email of emails) {
    if (email.created_at <= time) match = email;
  }
  return match;
}

/** Sorteerfunctie: eerst op tijd, bij gelijke tijd op soort (zie KIND_ORDER). */
function byTime(a: TimelineItem, b: TimelineItem): number {
  const timeDifference = new Date(a.at).getTime() - new Date(b.at).getTime();
  if (timeDifference !== 0) return timeDifference;
  return KIND_ORDER[a.kind] - KIND_ORDER[b.kind];
}

/** Een bericht is een e-mail (public) of een interne notitie (internal). */
function messageToItem(message: TicketMessage): TimelineItem {
  if (message.visibility === "internal") {
    return { kind: "internal_note", id: message.id, at: message.created_at, message };
  }
  return { kind: "email", id: message.id, at: message.created_at, message };
}

/** Alleen tekstnotities met inhoud komen in de tijdlijn (geen bestanden of lege notities). */
function isVisibleNote(entry: TicketNotepadEntry): boolean {
  const content = entry.content ?? "";
  return entry.entry_type === "text" && content.trim() !== "";
}

/** Voegt e-mails, interne notities, notitieblok-notities en systeemregels samen tot één chronologische lijst. */
export function buildTimeline(sources: {
  messages: TicketMessage[];
  notes: TicketNotepadEntry[];
  activity: TicketActivity[];
}): TimelineItem[] {
  // Gesorteerde e-mails, zodat we per notitie kunnen opzoeken op welke e-mail die reageert.
  const emails = sources.messages.filter((message) => message.visibility === "public");
  emails.sort((a, b) => a.created_at.localeCompare(b.created_at));

  const items: TimelineItem[] = [];

  for (const message of sources.messages) {
    items.push(messageToItem(message));
  }

  for (const entry of sources.notes) {
    if (!isVisibleNote(entry)) continue;
    const time = notepadNoteTime(entry);
    const repliesTo = lastEmailBefore(emails, time);
    items.push({ kind: "notepad_note", id: entry.id, at: time, entry, repliesTo });
  }

  for (const activity of sources.activity) {
    if (DUPLICATE_EVENT_TYPES.has(activity.event_type)) continue;
    items.push({ kind: "event", id: activity.id, at: activity.created_at, activity });
  }

  items.sort(byTime);
  return items;
}

export function hasMention(item: TimelineItem): boolean {
  if (item.kind === "notepad_note") return (item.entry.mentions ?? []).length > 0;
  if (item.kind === "internal_note") return MENTION_SPAN.test(item.message.body);
  return false;
}

/** Hoort dit item bij het gekozen filter? */
export function matchesFilter(item: TimelineItem, filter: TimelineFilter): boolean {
  switch (filter) {
    case "emails":
      return item.kind === "email";
    case "notes":
      return item.kind === "internal_note" || item.kind === "notepad_note";
    case "mentions":
      return hasMention(item);
    case "activity":
      return item.kind === "event";
    default:
      return true;
  }
}

export function filterTimeline(items: TimelineItem[], filter: TimelineFilter): TimelineItem[] {
  return items.filter((item) => matchesFilter(item, filter));
}

/** Aantal items per filter, voor de tellers op de filterknoppen. */
export function countByFilter(items: TimelineItem[]): Record<TimelineFilter, number> {
  return {
    all: items.length,
    emails: filterTimeline(items, "emails").length,
    notes: filterTimeline(items, "notes").length,
    mentions: filterTimeline(items, "mentions").length,
    activity: filterTimeline(items, "activity").length,
  };
}

/** Vanaf dit aantal items klapt het midden van de tijdlijn in. */
export const COLLAPSE_THRESHOLD = 8;
/** Zoveel items blijven onderaan zichtbaar als de tijdlijn ingeklapt is. */
export const VISIBLE_AT_END = 5;

/**
 * Mag deze lijst ingeklapt worden?
 * Ingeklapt tonen we alleen het eerste item en de laatste 5.
 * Uitzondering: als het item uit een melding in dat verborgen stuk valt, klappen we niet in.
 */
export function canCollapse(items: TimelineItem[], highlightedId?: string): boolean {
  const isLongEnough = items.length > COLLAPSE_THRESHOLD;
  if (!isLongEnough) return false;

  const highlightedIndex = items.findIndex((item) => item.id === highlightedId);
  const firstHiddenIndex = 1;
  const lastHiddenIndex = items.length - VISIBLE_AT_END - 1;
  const highlightIsInHiddenPart = highlightedIndex >= firstHiddenIndex && highlightedIndex <= lastHiddenIndex;

  return !highlightIsInHiddenPart;
}

/** De ingeklapte lijst: het eerste item en de laatste 5. */
export function collapsedItems(items: TimelineItem[]): TimelineItem[] {
  const first = items[0];
  const lastFew = items.slice(-VISIBLE_AT_END);
  return [first, ...lastFew];
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function dayLabel(date: Date, now: Date): string {
  if (isSameDay(date, now)) return "Vandaag";
  if (isSameDay(date, subDays(now, 1))) return "Gisteren";
  const pattern = isSameYear(date, now) ? "EEEE d MMMM" : "EEEE d MMMM yyyy";
  return capitalize(format(date, pattern, { locale: nl }));
}

/** Verdeelt een (al gesorteerde) tijdlijn in dagen met een leesbare kop. */
export function groupByDay(items: TimelineItem[], now: Date = new Date()): TimelineDay[] {
  const days: TimelineDay[] = [];
  for (const item of items) {
    const date = new Date(item.at);
    const key = format(date, "yyyy-MM-dd");
    const last = days[days.length - 1];
    if (last?.key === key) {
      last.items.push(item);
    } else {
      days.push({ key, label: dayLabel(date, now), items: [item] });
    }
  }
  return days;
}

/** Haalt een tekstveld uit `activity.details`, of de terugval als het er niet (als tekst) in staat. */
function detail(activity: TicketActivity, key: string, fallback: string): string {
  const value = activity.details?.[key];
  if (typeof value === "string") return value;
  return fallback;
}

/** Leesbare zin voor een systeemregel, bijv. "Sam heeft Jan Jansen toegewezen". */
export function describeActivity(activity: TicketActivity): string {
  const actor = activity.actor_name || "Iemand";

  switch (activity.event_type) {
    case "status_changed":
      return `${actor} heeft de status gewijzigd van ${detail(activity, "old_value", "?")} naar ${detail(activity, "new_value", "?")}`;
    case "priority_changed":
      return `${actor} heeft de prioriteit gewijzigd van ${detail(activity, "old_value", "?")} naar ${detail(activity, "new_value", "?")}`;
    case "assignee_added":
      return `${actor} heeft ${detail(activity, "assignee_name", "een collega")} toegewezen`;
    case "assignee_removed":
      return `${actor} heeft ${detail(activity, "assignee_name", "een collega")} niet langer toegewezen`;
    case "assignees_removed":
      return `${actor} heeft alle toewijzingen verwijderd`;
    case "tag_added":
      return `${actor} heeft de tag ${detail(activity, "tag_name", "?")} toegevoegd`;
    case "tag_removed":
      return `${actor} heeft de tag ${detail(activity, "tag_name", "?")} verwijderd`;
    case "ticket_merged":
    case "tickets_merged_into":
      return `${actor} heeft tickets samengevoegd`;
    case "ticket_restored":
      return `${actor} heeft het ticket hersteld`;
    case "classification_overridden":
      return `${actor} heeft de automatische classificatie aangepast`;
    default: {
      // Onbekend type: "sla_breached" wordt "sla breached".
      const readableType = activity.event_type.replaceAll("_", " ");
      return `${actor}: ${readableType}`;
    }
  }
}

/**
 * Id van de nieuwste e-mail (public) in het ticket: daar reageert een antwoord op.
 * Interne notities zijn alleen voor collega's en worden overgeslagen.
 */
export function lastPublicMessageId(messages: TicketMessage[]): string | undefined {
  let newest: TicketMessage | undefined;
  for (const message of messages) {
    if (message.visibility !== "public") continue;
    if (!newest || message.created_at > newest.created_at) newest = message;
  }
  return newest?.id;
}

/** Naam van de afzender van een bericht, met een nette terugval. */
export function messageAuthorName(message: TicketMessage): string {
  if (message.author_type === "system") return "Systeem";
  const author = message.author as { name?: string | null; email?: string | null } | null;
  return author?.name || author?.email || "Onbekend";
}

/** Regels waarmee een e-mailhandtekening begint. */
const SIGNATURE_MARKERS = ["\n--\n", "\n-- \n", "\n___", "\n— "];

/** Vervangt HTML-tags door tekst. Einde van een alinea of <br> wordt een nieuwe regel. */
function htmlToText(html: string): string {
  let text = html.replace(/<br\s*\/?>/gi, "\n");
  text = text.replace(/<\/(?:p|div|li|h[1-6]|tr|blockquote)>/gi, "\n");
  text = text.replace(/<[^>]*>/g, " ");
  return text;
}

/** Knipt de tekst af bij de eerste handtekening. Zonder handtekening blijft alles staan. */
function removeSignature(text: string): string {
  let cutAt = text.length;
  for (const marker of SIGNATURE_MARKERS) {
    const index = text.indexOf(marker);
    if (index >= 0 && index < cutAt) cutAt = index;
  }
  return text.slice(0, cutAt);
}

/** Korte preview van een e-mail: zonder HTML en handtekening, maximaal `maxLength` tekens. */
export function emailSnippet(html: string, maxLength = 100): string {
  const text = htmlToText(html);
  // Eerst de handtekening weghalen: daarna zijn de nieuwe regels weg en vinden we hem niet meer.
  const withoutSignature = removeSignature(text);
  const cleaned = withoutSignature.replace(/\s+/g, " ").trim();

  if (cleaned.length <= maxLength) return cleaned;
  return cleaned.slice(0, maxLength) + "…";
}

/** Tijd van een item als "09:41". */
export function formatTime(iso: string): string {
  return format(new Date(iso), "HH:mm");
}

export type TicketTab = "timeline" | "notepad" | "automation";

/** Leest ?tab=…&entry=…&message=… uit een link (bijv. vanuit een melding). */
export function parseTicketLink(params: { tab?: string; entry?: string; message?: string }): {
  tab: TicketTab;
  highlightedId: string | undefined;
} {
  // Onbekende of ontbrekende tab: dan de tijdlijn.
  let tab: TicketTab = "timeline";
  if (params.tab === "notepad") tab = "notepad";
  if (params.tab === "automation") tab = "automation";

  // Een melding linkt naar een notitie (entry) of naar een bericht (message).
  const highlightedId = params.entry ?? params.message;
  return { tab, highlightedId };
}
