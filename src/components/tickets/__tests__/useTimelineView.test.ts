import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useTimelineView } from "../timeline/useTimelineView";
import { buildTimeline } from "@/lib/timeline";
import type { TicketMessage } from "@/api/types";

const at = (day: number, hour: number) => new Date(2026, 9, day, hour).toISOString();
const now = new Date(2026, 9, 7, 13, 0);

function message(id: string, created_at: string, overrides: Partial<TicketMessage> = {}): TicketMessage {
  return {
    id,
    ticket_id: "t1",
    body: "<p>Hallo</p>",
    author_type: "contact",
    visibility: "public",
    author_id: null,
    via: "email",
    gmail_message_id: null,
    in_reply_to_message_id: null,
    author: null,
    created_at,
    ...overrides,
  };
}

/** Alle zichtbare item-id's, over de dagen heen. */
function visibleIds(days: { items: { id: string }[] }[]): string[] {
  const result: string[] = [];
  for (const day of days) {
    for (const item of day.items) result.push(item.id);
  }
  return result;
}

const twelve = buildTimeline({
  messages: Array.from({ length: 12 }, (_, i) => message(`m${i}`, at(5, 8 + i))),
  notes: [],
  activity: [],
});

describe("useTimelineView", () => {
  it("filtert en telt", () => {
    const items = buildTimeline({
      messages: [message("m1", at(5, 9)), message("i1", at(6, 9), { visibility: "internal" })],
      notes: [],
      activity: [],
    });
    const { result } = renderHook(() => useTimelineView(items, undefined, now));

    expect(result.current.counts.emails).toBe(1);
    expect(visibleIds(result.current.days)).toEqual(["m1", "i1"]);

    act(() => result.current.setFilter("notes"));

    expect(result.current.filter).toBe("notes");
    expect(visibleIds(result.current.days)).toEqual(["i1"]);
  });

  it("klapt een lange tijdlijn in en weer uit", () => {
    const { result } = renderHook(() => useTimelineView(twelve, undefined, now));

    expect(result.current.collapsible).toBe(true);
    expect(result.current.collapsed).toBe(true);
    expect(result.current.hiddenCount).toBe(6);
    expect(visibleIds(result.current.days)).toEqual(["m0", "m7", "m8", "m9", "m10", "m11"]);

    act(() => result.current.toggleCollapsed());
    expect(result.current.collapsed).toBe(false);
    expect(visibleIds(result.current.days)).toHaveLength(12);

    act(() => result.current.toggleCollapsed());
    expect(result.current.collapsed).toBe(true);
  });

  it("klapt niet in als het gelinkte item dan verborgen zou zijn", () => {
    const { result } = renderHook(() => useTimelineView(twelve, "m3", now));

    expect(result.current.collapsible).toBe(false);
    expect(visibleIds(result.current.days)).toHaveLength(12);
  });

  it("geeft het eerste en laatste item door", () => {
    const { result } = renderHook(() => useTimelineView(twelve, undefined, now));

    expect(result.current.firstItemId).toBe("m0");
    expect(result.current.lastItemId).toBe("m11");
  });
});
