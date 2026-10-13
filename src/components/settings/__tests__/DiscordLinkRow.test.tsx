import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { DiscordLinkRow } from "../DiscordLinkRow";

describe("DiscordLinkRow", () => {
  it("linkt naar de Discord OAuth-redirect van de backend", () => {
    render(<DiscordLinkRow />);

    const link = screen.getByRole("link", { name: "Discord-account koppelen" });
    expect(link).toHaveAttribute("href", "/auth/discord/redirect");
  });
});
