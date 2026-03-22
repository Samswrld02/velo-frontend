"use client";

import { Eye } from "lucide-react";
import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
} from "@/components/ui/avatar";

export interface PresenceUser {
  id: string;
  name: string;
}

interface AgentPresenceBannerProps {
  agents: PresenceUser[];
}

const MAX_AVATARS = 3;

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function AgentPresenceBanner({ agents }: AgentPresenceBannerProps) {
  if (agents.length === 0) return null;

  const visible = agents.slice(0, MAX_AVATARS);
  const overflow = agents.length - MAX_AVATARS;

  const names = agents.map((a) => a.name);
  const label =
    names.length === 1
      ? `${names[0]} bekijkt dit ticket`
      : `${names.slice(0, -1).join(", ")} en ${names[names.length - 1]} bekijken dit ticket`;

  return (
    <div className="ticket-detail__presence-banner" role="status" aria-live="polite">
      <Eye className="ticket-detail__presence-banner-icon" />
      <AvatarGroup>
        {visible.map((agent) => (
          <Avatar key={agent.id} size="sm">
            <AvatarFallback>{getInitials(agent.name)}</AvatarFallback>
          </Avatar>
        ))}
        {overflow > 0 && <AvatarGroupCount>+{overflow}</AvatarGroupCount>}
      </AvatarGroup>
      <span className="ticket-detail__presence-banner-text">{label}</span>
    </div>
  );
}
