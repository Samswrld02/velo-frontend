import api from "./client";

export interface DiscordStatus {
  connected: boolean;
  nickname: string | null;
}

export async function getDiscordStatus(): Promise<DiscordStatus> {
  const { data } = await api.get<DiscordStatus>("/discord/status");
  return data;
}

// A Discord server linked to the organization with /kanaal in the Velo bot
export interface DiscordGuild {
  id: string;
  guild_id: string;
  name: string;
  channel_id: string;
  channel_name: string;
  updated_at: string;
}

export async function getDiscordGuilds(): Promise<DiscordGuild[]> {
  const { data } = await api.get<DiscordGuild[]>("/discord/guilds");
  return data;
}
