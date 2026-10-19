import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { DiscordLinkRow } from "../DiscordLinkRow";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => "/integrations",
  useSearchParams: () => new URLSearchParams(),
}));

describe("DiscordLinkRow", () => {
  it("linkt naar de Discord OAuth-redirect van de backend", () => {
    render(<DiscordLinkRow />);

    const link = screen.getByRole("link", { name: "Discord-account koppelen" });
    expect(link).toHaveAttribute("href", "/auth/discord/redirect");
  });
});
