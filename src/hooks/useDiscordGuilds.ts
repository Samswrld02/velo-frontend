"use client";

import { useQuery } from "@tanstack/react-query";
import { getDiscordGuilds } from "@/api/discord";
import { useOrganization } from "@/contexts/OrganizationContext";

/**
 * De Discord-servers die aan de huidige organisatie gekoppeld zijn.
 * orgId zit in de queryKey, zodat je bij het wisselen van organisatie niet de lijst van de vorige ziet.
 */
export function useDiscordGuilds() {
  const { currentOrganization } = useOrganization();
  const orgId = currentOrganization?.id;

  return useQuery({
    queryKey: ["discord-guilds", orgId],
    queryFn: getDiscordGuilds,
    enabled: !!orgId,
    staleTime: 60_000,
  });
}
