import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MentionText } from "../MentionText";

describe("MentionText", () => {
  it("toont mentions als chips met het user-id", () => {
    render(<MentionText content="Kun jij kijken @[Jan Jansen](u1)?" />);

    const chip = screen.getByText("@Jan Jansen");
    expect(chip).toHaveClass("notepad-entry__mention");
    expect(chip).toHaveAttribute("data-user-id", "u1");
    expect(chip.parentElement).toHaveTextContent("Kun jij kijken @Jan Jansen?");
  });

  it("toont gewone tekst ongewijzigd", () => {
    const { container } = render(<MentionText content="Geen mentions hier" />);
    expect(container).toHaveTextContent("Geen mentions hier");
    expect(container.querySelector(".notepad-entry__mention")).toBeNull();
  });
});
