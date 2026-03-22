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
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function buildBannerText(agents: PresenceUser[]): string {
  if (agents.length === 1) {
    return `${agents[0].name} bekijkt dit ticket ook.`;
  }
  if (agents.length === 2) {
    return `${agents[0].name} en ${agents[1].name} bekijken dit ticket ook.`;
  }
  return `${agents[0].name} en ${agents.length - 1} anderen bekijken dit ticket ook.`;
}

export function AgentPresenceBanner({ agents }: AgentPresenceBannerProps) {
  if (agents.length === 0) return null;

  const visible = agents.slice(0, MAX_AVATARS);
  const overflow = agents.length - MAX_AVATARS;

  return (
    <div className="ticket-detail__presence-banner" role="status" aria-live="polite">
      <Eye className="ticket-detail__presence-banner-icon" aria-hidden="true" />
      <AvatarGroup>
        {visible.map((agent) => (
          <Avatar key={agent.id} size="sm" title={agent.name}>
            <AvatarFallback>{getInitials(agent.name)}</AvatarFallback>
          </Avatar>
        ))}
        {overflow > 0 && <AvatarGroupCount>+{overflow}</AvatarGroupCount>}
      </AvatarGroup>
      <span className="ticket-detail__presence-banner-text">
        {buildBannerText(agents)}
      </span>
    </div>
  );
}
