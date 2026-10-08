import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { TicketTimeline } from "../timeline/TicketTimeline";
import { buildTimeline } from "@/lib/timeline";
import type { TicketActivity, TicketMessage, TicketNotepadEntry } from "@/api/types";

const at = (day: number, hour: number, minute = 0) => new Date(2026, 9, day, hour, minute).toISOString();
const now = new Date(2026, 9, 7, 13, 0);

function message(id: string, created_at: string, overrides: Partial<TicketMessage> = {}): TicketMessage {
  return {
    id,
    ticket_id: "t1",
    body: `<p>Bericht ${id}</p>`,
    author_type: "contact",
    visibility: "public",
    author_id: null,
    via: "email",
    gmail_message_id: null,
    in_reply_to_message_id: null,
    author: { id: "c1", name: "Petra Bakker", email: "p@b.nl" } as TicketMessage["author"],
    created_at,
    ...overrides,
  };
}

const note: TicketNotepadEntry = {
  id: "n1",
  ticket_id: "t1",
  entry_type: "text",
  content: "Check dit @[Jan Jansen](u2)",
  file_url: null,
  file_name: null,
  language: null,
  order_index: 0,
  created_by: "u1",
  created_at: at(5, 9),
  updated_at: at(5, 9, 40),
  mentions: [{ user_id: "u2", name: "Jan Jansen", mentioned_at: at(5, 9, 40) }],
};

const activity: TicketActivity = {
  id: "a1",
  event_type: "status_changed",
  actor_name: "Sam",
  actor_id: "u1",
  details: { old_value: "Nieuw", new_value: "In behandeling" },
  created_at: at(6, 10),
};

function renderTimeline(overrides: Partial<Parameters<typeof TicketTimeline>[0]> = {}) {
  const items = buildTimeline({
    messages: [message("m1", at(5, 9, 12)), message("m2", at(7, 11), { author_type: "agent", visibility: "internal" })],
    notes: [note],
    activity: [activity],
  });
  const props = {
    items,
    authorNames: { u1: "Sam Al Jaboury" },
    now,
    onOpenInNotepad: vi.fn(),
    ...overrides,
  };
  return { ...render(<TicketTimeline {...props} />), props };
}

describe("TicketTimeline", () => {
  it("toont een lege staat zonder items", () => {
    render(<TicketTimeline items={[]} authorNames={{}} now={now} onOpenInNotepad={vi.fn()} />);
    expect(screen.getByText("Geen berichten gevonden.")).toBeInTheDocument();
  });

  it("toont dagkoppen en items in volgorde", () => {
    const { container } = renderTimeline();

    const days = [...container.querySelectorAll(".ticket-timeline__day")].map((d) => d.textContent);
    expect(days).toEqual(["Maandag 5 oktober", "Gisteren", "Vandaag"]);

    const kinds = [...container.querySelectorAll(".ticket-timeline__item")].map((li) => li.getAttribute("data-kind"));
    expect(kinds).toEqual(["email", "notepad_note", "event", "internal_note"]);

    expect(screen.getByText(/vermeldde/)).toHaveTextContent("Sam Al Jaboury vermeldde @Jan Jansen in het Notitieblok");
    expect(screen.getByText(/status gewijzigd/)).toHaveTextContent("Sam heeft de status gewijzigd van Nieuw naar In behandeling");
  });

  it("filtert op vermeldingen en verbergt lege dagen", () => {
    const { container } = renderTimeline();

    const filter = screen.getByRole("button", { name: /Vermeldingen/ });
    expect(filter).toHaveTextContent("Vermeldingen1");
    fireEvent.click(filter);

    expect(filter).toHaveAttribute("aria-pressed", "true");
    const kinds = [...container.querySelectorAll(".ticket-timeline__item")].map((li) => li.getAttribute("data-kind"));
    expect(kinds).toEqual(["notepad_note"]);
    expect([...container.querySelectorAll(".ticket-timeline__day")].map((d) => d.textContent)).toEqual(["Maandag 5 oktober"]);
  });

  it("geeft het notitieblok-verzoek door", () => {
    const { props } = renderTimeline();
    fireEvent.click(screen.getByRole("button", { name: /Bekijk in notitieblok/ }));
    expect(props.onOpenInNotepad).toHaveBeenCalledWith("n1");
  });

  it("licht het gelinkte item op", () => {
    const { container } = renderTimeline({ highlightedId: "m2" });
    const item = container.querySelector("#timeline-item-m2");
    expect(item).toHaveClass("ticket-timeline__item--highlighted");
  });

  it("klapt lange tijdlijnen in, maar niet als het gelinkte item verborgen zou zijn", () => {
    const messages = Array.from({ length: 12 }, (_, i) => message(`m${i}`, at(5, 8 + i)));
    const items = buildTimeline({ messages, notes: [], activity: [] });

    const { container, unmount } = render(<TicketTimeline items={items} authorNames={{}} now={now} onOpenInNotepad={vi.fn()} />);
    expect(container.querySelectorAll(".ticket-timeline__item")).toHaveLength(6);
    const expand = screen.getByRole("button", { name: "6 eerdere items tonen" });
    // De knop staat direct na het eerste item, ook als de rest op dezelfde dag valt.
    expect(container.querySelector("#timeline-item-m0")?.nextElementSibling).toHaveClass("ticket-timeline__collapsed");
    fireEvent.click(expand);
    expect(container.querySelectorAll(".ticket-timeline__item")).toHaveLength(12);

    // Weer inklappen kan ook, de knop staat op dezelfde plek.
    const collapse = screen.getByRole("button", { name: "Eerdere items verbergen" });
    expect(container.querySelector("#timeline-item-m0")?.nextElementSibling).toHaveClass("ticket-timeline__collapsed");
    fireEvent.click(collapse);
    expect(container.querySelectorAll(".ticket-timeline__item")).toHaveLength(6);
    expect(screen.getByRole("button", { name: "6 eerdere items tonen" })).toBeInTheDocument();
    unmount();

    const linked = render(
      <TicketTimeline items={items} authorNames={{}} now={now} highlightedId="m3" onOpenInNotepad={vi.fn()} />,
    );
    expect(linked.container.querySelectorAll(".ticket-timeline__item")).toHaveLength(12);
    expect(within(linked.container).queryByRole("button", { name: /eerdere items tonen/ })).toBeNull();
    expect(within(linked.container).queryByRole("button", { name: "Eerdere items verbergen" })).toBeNull();
  });
});
