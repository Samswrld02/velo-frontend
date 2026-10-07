"use client";

import { useQuery } from "@tanstack/react-query";
import { getProfiles } from "@/api/profiles";
import type { User } from "@/api/types";
import type { MentionableUser } from "@/lib/mentions";

/** Alleen actieve, niet-verwijderde collega's, teruggebracht tot wat een mention nodig heeft. */
function toMentionableUsers(users: User[]): MentionableUser[] {
  return users
    .filter((user) => user.active && !user.deleted_at)
    .map(({ id, name, email }) => ({ id, name, email }));
}

/**
 * Collega's die je kunt @-pingen.
 * Deelt de ["profiles"]-cache met AssigneeSelector, dus meestal is er geen extra request.
 */
export function useMentionableUsers(enabled = true) {
  return useQuery({
    queryKey: ["profiles"],
    queryFn: getProfiles,
    select: toMentionableUsers,
    staleTime: 5 * 60_000,
    enabled,
  });
}
