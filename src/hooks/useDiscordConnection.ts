"use client";

import { useQuery } from "@tanstack/react-query";
import { getDiscordStatus } from "@/api/discord";

/**
 * Of de ingelogde user zijn Discord-account gekoppeld heeft.
 * Na de OAuth-flow laadt de pagina volledig opnieuw, dus de cache is dan vanzelf leeg
 * en halen we de nieuwe status op zonder invalidateQueries.
 */
export function useDiscordConnection() {
  return useQuery({
    queryKey: ["discord-connection"],
    queryFn: getDiscordStatus,
    staleTime: 5 * 60_000,
  });
}
