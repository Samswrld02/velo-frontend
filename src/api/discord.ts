import api from "./client";

export interface DiscordStatus {
  connected: boolean;
  nickname: string | null;
}

export async function getDiscordStatus(): Promise<DiscordStatus> {
  const { data } = await api.get<DiscordStatus>("/discord/status");
  return data;
}
