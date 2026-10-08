import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TimelineNotepadNote } from "../timeline/TimelineNotepadNote";
import type { TicketMessage, TicketNotepadEntry } from "@/api/types";

const localIso = (hour: number, minute: number) => new Date(2026, 9, 5, hour, minute).toISOString();

const entry: TicketNotepadEntry = {
  id: "n1",
  ticket_id: "t1",
  entry_type: "text",
  content: "Kun jij checken @[Jan Jansen](u2)?",
  file_url: null,
  file_name: null,
  language: null,
  order_index: 0,
  created_by: "u1",
  created_at: localIso(9, 0),
  updated_at: localIso(9, 41),
  mentions: [{ user_id: "u2", name: "Jan Jansen", mentioned_at: localIso(9, 41) }],
};

const email = {
  id: "m1",
  author_type: "contact",
  author: { id: "c1", name: "Petra Bakker", email: "p@b.nl" },
  created_at: localIso(9, 12),
} as TicketMessage;

describe("TimelineNotepadNote", () => {
  it("vertelt wie wie vermeldde en toont de notitie met chips", () => {
    render(
      <TimelineNotepadNote entry={entry} at={localIso(9, 41)} authorName="Sam" repliesTo={email} onOpenInNotepad={vi.fn()} />,
    );

    expect(screen.getByText(/vermeldde/)).toHaveTextContent("Sam vermeldde @Jan Jansen in het Notitieblok");
    expect(document.querySelector(".ticket-timeline__note-quote")).toHaveTextContent("Kun jij checken @Jan Jansen?");
    expect(screen.getByText("09:41")).toBeInTheDocument();
    expect(screen.getByText("Reageert op e-mail van Petra Bakker · 09:12")).toBeInTheDocument();
  });

  it("noemt het een notitie als er niemand vermeld is", () => {
    render(
      <TimelineNotepadNote
        entry={{ ...entry, content: "Klant belt morgen terug", mentions: [] }}
        at={localIso(10, 0)}
        authorName="Sam"
        repliesTo={null}
        onOpenInNotepad={vi.fn()}
      />,
    );

    expect(screen.getByText(/Notitieblok/)).toHaveTextContent("Sam schreef in het Notitieblok");
    expect(screen.queryByText(/Reageert op/)).toBeNull();
  });

  it("opent de notitie in het notitieblok", () => {
    const onOpenInNotepad = vi.fn();
    render(
      <TimelineNotepadNote entry={entry} at={localIso(9, 41)} authorName="Sam" repliesTo={null} onOpenInNotepad={onOpenInNotepad} />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Bekijk in notitieblok/ }));
    expect(onOpenInNotepad).toHaveBeenCalledWith("n1");
  });

  it("licht op als de melding hiernaartoe linkt", () => {
    const { container } = render(
      <TimelineNotepadNote entry={entry} at={localIso(9, 41)} authorName="Sam" repliesTo={null} highlighted onOpenInNotepad={vi.fn()} />,
    );
    expect(container.querySelector(".ticket-timeline__note")).toHaveClass("ticket-timeline__note--highlighted");
  });
});
