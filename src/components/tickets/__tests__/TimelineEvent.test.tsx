import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { TimelineEvent } from "../timeline/TimelineEvent";

describe("TimelineEvent", () => {
  it("toont de gebeurtenis als zin met tijd", () => {
    render(
      <TimelineEvent
        activity={{
          id: "a1",
          event_type: "assignee_added",
          actor_name: "Sam",
          actor_id: "u1",
          details: { assignee_name: "Jan Jansen" },
          created_at: new Date(2026, 9, 5, 9, 30).toISOString(),
        }}
      />,
    );

    const line = screen.getByText(/toegewezen/);
    expect(line).toHaveTextContent("Sam heeft Jan Jansen toegewezen · 09:30");
    expect(line).toHaveClass("ticket-timeline__event");
  });
});
