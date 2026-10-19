import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { DiscordLinkRow } from "../DiscordLinkRow";
import { useDiscordConnection } from "@/hooks/useDiscordConnection";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => "/integrations",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/hooks/useDiscordConnection", () => ({
  useDiscordConnection: vi.fn(),
}));

// Only the fields DiscordLinkRow reads from the query result
function mockConnection(data: { connected: boolean; nickname: string | null } | undefined) {
  vi.mocked(useDiscordConnection).mockReturnValue({ data } as ReturnType<typeof useDiscordConnection>);
}

describe("DiscordLinkRow", () => {
  beforeEach(() => {
    mockConnection({ connected: false, nickname: null });
  });

  it("linkt naar de Discord OAuth-redirect van de backend", () => {
    render(<DiscordLinkRow />);

    const link = screen.getByRole("link", { name: "Discord-account koppelen" });
    expect(link).toHaveAttribute("href", "/auth/discord/redirect");
  });

  it("toont 'Niet verbonden' als er geen Discord-account gekoppeld is", () => {
    render(<DiscordLinkRow />);

    expect(screen.getByText("Niet verbonden")).toBeInTheDocument();
  });

  it("toont de Discord-naam en 'Opnieuw koppelen' als het account gekoppeld is", () => {
    mockConnection({ connected: true, nickname: "sam" });

    render(<DiscordLinkRow />);

    expect(screen.getByText("Verbonden als sam")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Opnieuw koppelen" })).toHaveAttribute(
      "href",
      "/auth/discord/redirect",
    );
  });

  it("toont geen status zolang de koppelstatus nog laadt", () => {
    mockConnection(undefined);

    render(<DiscordLinkRow />);

    expect(screen.queryByText("Niet verbonden")).not.toBeInTheDocument();
    expect(screen.queryByText(/Verbonden als/)).not.toBeInTheDocument();
  });
});
