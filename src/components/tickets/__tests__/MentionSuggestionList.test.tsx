import { describe, it, expect, vi } from "vitest";
import { createRef } from "react";
import { act, render, screen, fireEvent } from "@testing-library/react";
import { MentionSuggestionList, type MentionSuggestionListHandle } from "../MentionSuggestionList";

const users = [
  { id: "u1", name: "Jan Jansen", email: "jan@velo.nl" },
  { id: "u2", name: "Janneke de Vries", email: "janneke@velo.nl" },
];

function key(handle: MentionSuggestionListHandle | null, name: string): boolean {
  let handled = false;
  act(() => {
    handled = handle?.onKeyDown({ event: new KeyboardEvent("keydown", { key: name }) }) ?? false;
  });
  return handled;
}

describe("MentionSuggestionList", () => {
  it("toont de collega's als opties, de eerste actief", () => {
    render(<MentionSuggestionList items={users} command={vi.fn()} />);

    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(2);
    expect(options[0]).toHaveAttribute("aria-selected", "true");
    expect(options[0]).toHaveTextContent("Jan Jansen");
  });

  it("kiest met pijltje omlaag en Enter", () => {
    const command = vi.fn();
    const ref = createRef<MentionSuggestionListHandle>();
    render(<MentionSuggestionList ref={ref} items={users} command={command} />);

    expect(key(ref.current, "ArrowDown")).toBe(true);
    expect(screen.getAllByRole("option")[1]).toHaveAttribute("aria-selected", "true");
    expect(key(ref.current, "Enter")).toBe(true);
    expect(command).toHaveBeenCalledWith({ id: "u2", label: "Janneke de Vries" });
  });

  it("kiest met de muis zonder de editor focus te laten verliezen", () => {
    const command = vi.fn();
    render(<MentionSuggestionList items={users} command={command} />);

    const option = screen.getByRole("option", { name: /Jan Jansen/ });
    const mouseDown = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    fireEvent(option, mouseDown);

    expect(mouseDown.defaultPrevented).toBe(true);
    expect(command).toHaveBeenCalledWith({ id: "u1", label: "Jan Jansen" });
  });

  it("laat andere toetsen aan de editor over", () => {
    const ref = createRef<MentionSuggestionListHandle>();
    render(<MentionSuggestionList ref={ref} items={users} command={vi.fn()} />);
    expect(key(ref.current, "a")).toBe(false);
  });

  it("toont een melding als niemand gevonden is", () => {
    const ref = createRef<MentionSuggestionListHandle>();
    render(<MentionSuggestionList ref={ref} items={[]} command={vi.fn()} />);
    expect(screen.getByText("Geen collega gevonden")).toBeInTheDocument();
    expect(key(ref.current, "Enter")).toBe(false);
  });
});
