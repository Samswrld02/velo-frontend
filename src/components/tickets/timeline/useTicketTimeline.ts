"use client";

import { useQuery } from "@tanstack/react-query";
import { getMessages } from "@/api/messages";
import { getProfiles } from "@/api/profiles";
import { getTicketActivity, getTicketNotepadEntries } from "@/api/tickets";
import { buildTimeline } from "@/lib/timeline";

/**
 * Haalt alles op wat de tijdlijn van een ticket nodig heeft en voegt het samen.
 * De query keys zijn dezelfde als elders in de app, dus invalidaties (bijv. na een nieuw bericht)
 * werken gewoon en het Notitieblok deelt dezelfde cache.
 */
export function useTicketTimeline(ticketId: string) {
  const messagesQuery = useQuery({
    queryKey: ["ticket-messages", ticketId],
    queryFn: () => getMessages(ticketId),
  });

  const notepadQuery = useQuery({
    queryKey: ["ticket-notepad", ticketId],
    queryFn: () => getTicketNotepadEntries(ticketId),
  });

  const activityQuery = useQuery({
    queryKey: ["ticket-activity", ticketId],
    queryFn: () => getTicketActivity(ticketId),
  });

  const profilesQuery = useQuery({
    queryKey: ["profiles"],
    queryFn: getProfiles,
  });

  // Zolang een query nog laadt is `data` undefined; dan werken we met een lege lijst.
  const messages = messagesQuery.data ?? [];
  const notepadEntries = notepadQuery.data ?? [];
  const activity = activityQuery.data ?? [];
  const profiles = profilesQuery.data ?? [];

  const items = buildTimeline({ messages, notes: notepadEntries, activity });

  // user id → naam, zodat een notitie de naam van de schrijver kan tonen.
  const authorNames: Record<string, string> = {};
  for (const profile of profiles) {
    authorNames[profile.id] = profile.name;
  }

  return {
    items,
    authorNames,
    // De berichten zijn de kern van de tijdlijn; notities en activiteit verschijnen zodra ze er zijn.
    isLoading: messagesQuery.isLoading,
    // De ticketpagina gebruikt deze ook buiten de tijdlijn (Notitieblok en Trello).
    messages,
    notepadEntries,
  };
}
