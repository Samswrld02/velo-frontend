"use client";

import { useQuery } from "@tanstack/react-query";
import { getMentionableUsers } from "@/api/tickets";

/**
 * Collega's die je op dit ticket kunt @-pingen.
 * De backend bepaalt wie dat mag (zelfde regel als bij het opslaan), dus de lijst
 * toont nooit iemand die daarna geen melding zou krijgen.
 * `enabled = false` wacht met ophalen tot iemand echt '@' typt.
 */
export function useMentionableUsers(ticketId: string, enabled = true) {
  return useQuery({
    queryKey: ["mentionable-users", ticketId],
    queryFn: () => getMentionableUsers(ticketId),
    staleTime: 5 * 60_000,
    enabled,
  });
}
