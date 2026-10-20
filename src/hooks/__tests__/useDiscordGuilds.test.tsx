import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useDiscordGuilds } from "../useDiscordGuilds";
import type { DiscordGuild } from "@/api/discord";

const guild: DiscordGuild = {
  id: "g1",
  guild_id: "111111111111111111",
  name: "Velo Team",
  channel_id: "222222222222222222",
  channel_name: "velo-meldingen",
  updated_at: "2026-10-19T09:00:00.000Z",
};

vi.mock("@/api/discord", () => ({
  getDiscordGuilds: vi.fn().mockResolvedValue([
    {
      id: "g1",
      guild_id: "111111111111111111",
      name: "Velo Team",
      channel_id: "222222222222222222",
      channel_name: "velo-meldingen",
      updated_at: "2026-10-19T09:00:00.000Z",
    },
  ]),
}));

vi.mock("@/contexts/OrganizationContext", () => ({
  useOrganization: () => ({ currentOrganization: { id: "org-1" } }),
}));

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

describe("useDiscordGuilds", () => {
  it("geeft de gekoppelde Discord-servers van de huidige organisatie terug", async () => {
    const { result } = renderHook(() => useDiscordGuilds(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([guild]);
  });
});
