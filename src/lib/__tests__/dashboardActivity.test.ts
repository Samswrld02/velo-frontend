import { describe, it, expect } from "vitest";
import {
  activityLabel,
  activityType,
  describeDashboardActivity,
} from "../dashboardActivity";
import type { DashboardActivity } from "@/api/types";

function activity(overrides: Partial<DashboardActivity> = {}): DashboardActivity {
  return {
    id: "a1",
    event_type: "ticket_created",
    actor_name: "Jan Jansen",
    actor_id: null,
    ticket_id: "t1",
    ticket_number: 12,
    ticket_subject: "Factuur vraag",
    details: [] as unknown as Record<string, unknown>, // Laravel stuurt een lege array
    created_at: "2026-12-07T10:00:00Z",
    ...overrides,
  };
}

describe("describeDashboardActivity", () => {
  it("toont het onderwerp bij een nieuw ticket", () => {
    expect(describeDashboardActivity(activity())).toBe(
      "Jan Jansen heeft Factuur vraag aangemaakt",
    );
  });

  it("toont de klantnaam en het ticket bij een klantreactie", () => {
    const a = activity({
      event_type: "customer_replied",
      details: { senderName: "Piet Klant" },
    });
    expect(describeDashboardActivity(a)).toBe(
      "Piet Klant heeft gereageerd op Factuur vraag",
    );
  });

  it("toont wie een reactie of notitie op welk ticket plaatste", () => {
    expect(describeDashboardActivity(activity({ event_type: "reply_sent" }))).toBe(
      "Jan Jansen heeft gereageerd op Factuur vraag",
    );
    expect(describeDashboardActivity(activity({ event_type: "note_added" }))).toBe(
      "Jan Jansen heeft een notitie geplaatst bij Factuur vraag",
    );
  });

  it("leest old_value en new_value bij status en prioriteit", () => {
    const details = { old_value: "Normaal", new_value: "Hoog" };
    expect(describeDashboardActivity(activity({ event_type: "priority_changed", details }))).toBe(
      "Factuur vraag: Normaal → Hoog",
    );
    expect(describeDashboardActivity(activity({ event_type: "status_changed", details }))).toBe(
      "Factuur vraag: Normaal → Hoog",
    );
  });

  it("leest assignee_name en tag_name", () => {
    expect(
      describeDashboardActivity(
        activity({ event_type: "assignee_added", details: { assignee_name: "Sam" } }),
      ),
    ).toBe("Sam toegewezen aan Factuur vraag");
    expect(
      describeDashboardActivity(
        activity({ event_type: "tag_removed", details: { tag_name: "urgent" } }),
      ),
    ).toBe("Tag urgent op Factuur vraag");
  });

  it("toont nooit ruwe JSON bij een onbekend type", () => {
    const a = activity({ event_type: "sla_breached", details: { foo: "bar" } });
    expect(describeDashboardActivity(a)).toBe("Jan Jansen: sla breached");
  });

  it("werkt zonder onderwerp of actor", () => {
    const a = activity({ ticket_subject: null, actor_name: null });
    expect(describeDashboardActivity(a)).toBe("Iemand heeft een ticket aangemaakt");
  });
});

describe("activityLabel", () => {
  it("heeft een label voor nieuwe tickets en klantreacties", () => {
    expect(activityLabel("ticket_created")).toBe("Ticket aangemaakt");
    expect(activityLabel("customer_replied")).toBe("Klant heeft gereageerd");
  });

  it("maakt een onbekend type leesbaar", () => {
    expect(activityLabel("sla_breached")).toBe("sla breached");
  });
});

describe("activityType", () => {
  it("geeft berichten het message-icoon", () => {
    expect(activityType("customer_replied")).toBe("message");
    expect(activityType("note_added")).toBe("message");
    expect(activityType("reply_sent")).toBe("message");
  });

  it("geeft een nieuw ticket het ticket-icoon", () => {
    expect(activityType("ticket_created")).toBe("ticket");
  });
});
