import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { DiscordGuildsCard } from "../DiscordGuildsCard";
import { useDiscordGuilds } from "@/hooks/useDiscordGuilds";
import type { DiscordGuild } from "@/api/discord";

vi.mock("@/hooks/useDiscordGuilds", () => ({
  useDiscordGuilds: vi.fn(),
}));

// Only the fields DiscordGuildsCard reads from the query result
function mockGuilds(data: DiscordGuild[] | undefined, isLoading = false) {
  vi.mocked(useDiscordGuilds).mockReturnValue({ data, isLoading } as ReturnType<typeof useDiscordGuilds>);
}

describe("DiscordGuildsCard", () => {
  it("toont per gekoppelde server het kanaal waar Velo post", () => {
    mockGuilds([
      {
        id: "g1",
        guild_id: "111111111111111111",
        name: "Velo Team",
        channel_id: "222222222222222222",
        channel_name: "velo-meldingen",
        updated_at: "2026-10-19T09:00:00.000Z",
      },
    ]);

    render(<DiscordGuildsCard />);

    expect(screen.getByText("Velo Team")).toBeInTheDocument();
    expect(screen.getByText("#velo-meldingen")).toBeInTheDocument();
  });

  it("legt uit hoe je een kanaal koppelt als er nog geen server gekoppeld is", () => {
    mockGuilds([]);

    render(<DiscordGuildsCard />);

    expect(screen.getByText(/Typ \/kanaal in het Discord-kanaal/)).toBeInTheDocument();
  });

  it("toont een laadtekst zolang de servers nog laden", () => {
    mockGuilds(undefined, true);

    render(<DiscordGuildsCard />);

    expect(screen.getByText("Servers laden…")).toBeInTheDocument();
  });
});
