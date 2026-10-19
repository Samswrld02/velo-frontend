export type DiscordLinkMessage = {
  type: "success" | "error";
  text: string;
};

// The backend sends the user back to /integrations?discord=<status> after the Discord OAuth flow.
export function discordLinkMessage(status: string | null): DiscordLinkMessage | null {
  if (status === "connected") {
    return { type: "success", text: "Discord-account gekoppeld." };
  }
  if (status === "taken") {
    return { type: "error", text: "Dit Discord-account is al aan een andere gebruiker gekoppeld." };
  }
  if (status === "error") {
    return { type: "error", text: "Koppelen met Discord mislukt. Probeer het opnieuw." };
  }
  return null;
}
