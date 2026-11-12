import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useTicketTimeline } from "../timeline/useTicketTimeline";
import type { TicketActivity, TicketMessage, TicketNotepadEntry, User } from "@/api/types";

const message = {
  id: "m1",
  ticket_id: "t1",
  body: "<p>Hallo</p>",
  author_type: "contact",
  visibility: "public",
  author_id: null,
  via: "email",
  gmail_message_id: null,
  in_reply_to_message_id: null,
  author: null,
  created_at: "2026-10-05T09:00:00.000Z",
} as TicketMessage;

const note = {
  id: "n1",
  ticket_id: "t1",
  entry_type: "text",
  content: "Notitie",
  created_by: "u1",
  created_at: "2026-10-05T10:00:00.000Z",
  updated_at: "2026-10-05T10:00:00.000Z",
  mentions: [],
} as unknown as TicketNotepadEntry;

const activity: TicketActivity = {
  id: "a1",
  event_type: "status_changed",
  actor_name: "Sam",
  actor_id: "u1",
  details: {},
  created_at: "2026-10-05T11:00:00.000Z",
};

vi.mock("@/api/messages", () => ({ getMessages: vi.fn(async () => [message]) }));
vi.mock("@/api/tickets", () => ({
  getTicketNotepadEntries: vi.fn(async () => [note]),
  getTicketActivity: vi.fn(async () => [activity]),
}));
vi.mock("@/api/profiles", () => ({
  getProfiles: vi.fn(async () => [{ id: "u1", name: "Sam Al Jaboury" } as User]),
}));

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

describe("useTicketTimeline", () => {
  it("haalt berichten, notities en activiteit op en voegt ze samen", async () => {
    const { result } = renderHook(() => useTicketTimeline("t1"), { wrapper });

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.items).toHaveLength(3));

    expect(result.current.isLoading).toBe(false);
    expect(result.current.items.map((item) => item.kind)).toEqual(["email", "notepad_note", "event"]);
    expect(result.current.messages).toEqual([message]);
    expect(result.current.notepadEntries).toEqual([note]);
  });

  it("zet user id's om naar namen voor de schrijver van een notitie", async () => {
    const { result } = renderHook(() => useTicketTimeline("t1"), { wrapper });

    await waitFor(() => expect(result.current.authorNames).toEqual({ u1: "Sam Al Jaboury" }));
  });
});
