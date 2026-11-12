import type { User } from "@/api/types";

/**
 * Alleen de velden die we nodig hebben om iemand te kunnen @-pingen.
 * Pick<> houdt dit type automatisch in sync met User.
 */
export type MentionableUser = Pick<User, "id" | "name" | "email">;

/** Het stukje tekst dat de gebruiker na een '@' aan het typen is. */
export interface MentionQuery {
  /** Wat er na de '@' staat, bijv. "ja" bij "@ja". */
  query: string;
  /** Index van de '@' in de tekst. */
  start: number;
  /** Index direct na de query (= cursorpositie). */
  end: number;
}

/** Een notitie opgeknipt in losse stukken, zodat we mentions apart kunnen renderen. */
export type MentionSegment =
  | { type: "text"; text: string }
  | { type: "mention"; id: string; name: string };

/**
 * Opslagformaat in de database: @[Naam](user-id)
 * In de textarea ziet de gebruiker alleen @Naam.
 */
const STORED_MENTION = /@\[([^\]]+)\]\(([^)\s]+)\)/g;

/**
 * Kijkt of de cursor direct achter een '@'-woord staat.
 * De '@' moet aan het begin staan of na een spatie/enter,
 * zodat een e-mailadres als jan@velo.nl geen dropdown opent.
 */
export function getMentionQuery(text: string, caret: number): MentionQuery | null {
  const beforeCaret = text.slice(0, caret);
  const match = /(?:^|\s)@([^\s@[\]]*)$/.exec(beforeCaret);
  if (!match) return null;

  const query = match[1];
  return { query, start: caret - query.length - 1, end: caret };
}

/** Filtert collega's op naam of e-mail (hoofdletterongevoelig). */
export function filterMentionables(
  users: MentionableUser[],
  query: string,
  options: { excludeUserId?: string; limit?: number } = {},
): MentionableUser[] {
  const { excludeUserId, limit = 6 } = options;
  const q = query.toLowerCase();

  return users
    .filter((u) => u.id !== excludeUserId)
    .filter(
      (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q),
    )
    .slice(0, limit);
}

/** Haalt haakjes uit een naam zodat die het opslagformaat niet kan breken. */
function safeName(name: string): string {
  return name.replace(/[[\]()]/g, "").trim();
}

/**
 * Vervangt de getypte "@ja" door "@Jan Jansen " en geeft
 * de nieuwe tekst plus de nieuwe cursorpositie terug.
 */
export function insertMention(
  text: string,
  mentionQuery: MentionQuery,
  user: MentionableUser,
): { text: string; caret: number } {
  const token = `@${safeName(user.name)} `;
  const next = text.slice(0, mentionQuery.start) + token + text.slice(mentionQuery.end);
  return { text: next, caret: mentionQuery.start + token.length };
}

/**
 * Database → textarea.
 * "@[Jan Jansen](u1)" wordt "@Jan Jansen", en we onthouden wie dat was.
 */
export function deserializeMentions(stored: string): {
  text: string;
  mentions: MentionableUser[];
} {
  const mentions: MentionableUser[] = [];
  const text = stored.replace(STORED_MENTION, (_full, name: string, id: string) => {
    if (!mentions.some((m) => m.id === id)) {
      mentions.push({ id, name, email: "" });
    }
    return `@${name}`;
  });
  return { text, mentions };
}

/**
 * Textarea → database.
 * Alleen mentions die nog echt in de tekst staan worden omgezet;
 * heeft de gebruiker "@Jan Jansen" weggehaald, dan is de mention weg.
 */
export function serializeMentions(text: string, mentions: MentionableUser[]): string {
  // Langste namen eerst, zodat "@Jan Jansen" niet als "@Jan" wordt herkend.
  const sorted = [...mentions].sort((a, b) => b.name.length - a.name.length);

  return sorted.reduce((result, user) => {
    const name = safeName(user.name);
    const escaped = name.replace(/[.*+?^${}|\\]/g, "\\$&");
    // Niet al omgezet (geen '[' ervoor) en niet halverwege een langere naam.
    const pattern = new RegExp(`(^|[^[\\w])@${escaped}(?![\\w])`, "g");
    return result.replace(pattern, `$1@[${name}](${user.id})`);
  }, text);
}

/** Unieke user-id's uit opgeslagen tekst, voor de backend. */
export function extractMentionIds(stored: string): string[] {
  const ids = Array.from(stored.matchAll(STORED_MENTION), (m) => m[2]);
  return [...new Set(ids)];
}

/** Opgeslagen tekst → stukken tekst en mentions, voor de weergave. */
export function parseMentions(stored: string): MentionSegment[] {
  const segments: MentionSegment[] = [];
  let lastIndex = 0;

  for (const match of stored.matchAll(STORED_MENTION)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      segments.push({ type: "text", text: stored.slice(lastIndex, index) });
    }
    segments.push({ type: "mention", name: match[1], id: match[2] });
    lastIndex = index + match[0].length;
  }

  if (lastIndex < stored.length) {
    segments.push({ type: "text", text: stored.slice(lastIndex) });
  }
  return segments;
}

/** Link die de tijdlijn opent en de genoemde notitie oplicht (terugval voor meldingen zonder link_path). */
export function notepadEntryHref(ticketId: string, entryId: string): string {
  return `/tickets/${ticketId}?tab=timeline&entry=${entryId}`;
}
