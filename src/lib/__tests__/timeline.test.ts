import { describe, it, expect } from "vitest";
import {
  buildTimeline,
  canCollapse,
  collapsedItems,
  countByFilter,
  describeActivity,
  emailSnippet,
  filterTimeline,
  groupByDay,
  hasMention,
  lastPublicMessageId,
  messageAuthorName,
  parseTicketLink,
  type TimelineItem,
} from "../timeline";
import type { TicketActivity, TicketMessage, TicketNotepadEntry } from "@/api/types";

/** Lokale tijd → ISO-string, zodat dagindeling niet van de tijdzone van de testmachine afhangt. */
const at = (day: number, hour: number, minute = 0) =>
  new Date(2026, 9, day, hour, minute).toISOString();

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

function note(id: string, overrides: Partial<TicketNotepadEntry> = {}): TicketNotepadEntry {
  return {
    id,
    ticket_id: "t1",
    entry_type: "text",
    content: "Notitie",
    file_url: null,
    file_name: null,
    language: null,
    order_index: 0,
    created_by: "u1",
    created_at: at(5, 8),
    updated_at: at(5, 8),
    mentions: [],
    ...overrides,
  };
}

function activity(id: string, event_type: string, created_at: string, details: Record<string, unknown> = {}): TicketActivity {
  return { id, event_type, actor_name: "Sam", actor_id: "u1", details, created_at };
}

const ids = (items: TimelineItem[]) => items.map((i) => `${i.kind}:${i.id}`);

describe("buildTimeline", () => {
  it("zet e-mails en interne notities op volgorde van tijd", () => {
    const items = buildTimeline({
      messages: [
        message("m2", at(5, 11), { author_type: "agent", visibility: "internal" }),
        message("m1", at(5, 9)),
      ],
      notes: [],
      activity: [],
    });
    expect(ids(items)).toEqual(["email:m1", "internal_note:m2"]);
  });

  it("zet een notitie met mention op het moment van vermelden, niet van aanmaken", () => {
    const items = buildTimeline({
      messages: [message("m1", at(5, 9)), message("m2", at(5, 10))],
      notes: [
        note("n1", {
          created_at: at(5, 8),
          updated_at: at(5, 12),
          mentions: [{ user_id: "u2", name: "Jan", mentioned_at: at(5, 9, 30) }],
        }),
      ],
      activity: [],
    });
    expect(ids(items)).toEqual(["email:m1", "notepad_note:n1", "email:m2"]);
    expect(items[1].at).toBe(at(5, 9, 30));
  });

  it("zet een notitie zonder mention op het moment van de laatste bewerking", () => {
    const items = buildTimeline({
      messages: [message("m1", at(5, 9))],
      notes: [note("n1", { created_at: at(5, 8), updated_at: at(5, 10) })],
      activity: [],
    });
    expect(ids(items)).toEqual(["email:m1", "notepad_note:n1"]);
  });

  it("laat lege notities en code-, bestand- en afbeeldingnotities weg", () => {
    const items = buildTimeline({
      messages: [],
      notes: [
        note("leeg", { content: "   " }),
        note("code", { entry_type: "code", content: "console.log(1)" }),
        note("bestand", { entry_type: "file", content: null }),
        note("tekst"),
      ],
      activity: [],
    });
    expect(ids(items)).toEqual(["notepad_note:tekst"]);
  });

  it("koppelt een notitie aan de laatste e-mail ervoor", () => {
    const items = buildTimeline({
      messages: [
        message("klant", at(5, 9)),
        message("intern", at(5, 9, 15), { author_type: "agent", visibility: "internal" }),
      ],
      notes: [note("n1", { updated_at: at(5, 9, 30) })],
      activity: [],
    });
    const item = items.find((i) => i.kind === "notepad_note");
    expect(item?.kind === "notepad_note" && item.repliesTo?.id).toBe("klant");
  });

  it("geeft repliesTo null als er nog geen e-mail is", () => {
    const [item] = buildTimeline({ messages: [], notes: [note("n1")], activity: [] });
    expect(item.kind === "notepad_note" && item.repliesTo).toBeNull();
  });

  it("neemt alleen activiteit mee die niet al als eigen item in de tijdlijn staat", () => {
    const items = buildTimeline({
      messages: [],
      notes: [],
      activity: [
        activity("a1", "status_changed", at(5, 9)),
        activity("a2", "note_added", at(5, 9)),
        activity("a3", "reply_sent", at(5, 9)),
        activity("a4", "customer_replied", at(5, 9)),
        activity("a5", "ticket_created", at(5, 9)),
        activity("a6", "assignee_added", at(5, 10)),
      ],
    });
    expect(ids(items)).toEqual(["event:a1", "event:a6"]);
  });

  it("zet bij gelijke tijd een e-mail vóór de rest", () => {
    const items = buildTimeline({
      messages: [message("m1", at(5, 9))],
      notes: [note("n1", { updated_at: at(5, 9) })],
      activity: [activity("a1", "status_changed", at(5, 9))],
    });
    expect(ids(items)).toEqual(["email:m1", "notepad_note:n1", "event:a1"]);
  });
});

describe("hasMention", () => {
  it("herkent mentions in notities en in interne notities", () => {
    const [metNotitie, zonderNotitie, metIntern, zonderIntern] = buildTimeline({
      messages: [
        message("i1", at(5, 3), {
          visibility: "internal",
          author_type: "agent",
          body: '<p><span class="mention" data-type="mention" data-id="u2" data-label="Jan">@Jan</span></p>',
        }),
        message("i2", at(5, 4), { visibility: "internal", author_type: "agent" }),
      ],
      notes: [
        note("n1", { updated_at: at(5, 1), mentions: [{ user_id: "u2", name: "Jan", mentioned_at: at(5, 1) }] }),
        note("n2", { updated_at: at(5, 2) }),
      ],
      activity: [],
    });
    expect([metNotitie, zonderNotitie, metIntern, zonderIntern].map(hasMention)).toEqual([true, false, true, false]);
  });
});

describe("filterTimeline en countByFilter", () => {
  const items = buildTimeline({
    messages: [
      message("m1", at(5, 9)),
      message("i1", at(5, 10), { visibility: "internal", author_type: "agent" }),
    ],
    notes: [
      note("n1", { updated_at: at(5, 11), mentions: [{ user_id: "u2", name: "Jan", mentioned_at: at(5, 11) }] }),
      note("n2", { updated_at: at(5, 12) }),
    ],
    activity: [activity("a1", "status_changed", at(5, 13))],
  });

  it("filtert per soort", () => {
    expect(ids(filterTimeline(items, "all"))).toHaveLength(5);
    expect(ids(filterTimeline(items, "emails"))).toEqual(["email:m1"]);
    expect(ids(filterTimeline(items, "notes"))).toEqual(["internal_note:i1", "notepad_note:n1", "notepad_note:n2"]);
    expect(ids(filterTimeline(items, "mentions"))).toEqual(["notepad_note:n1"]);
    expect(ids(filterTimeline(items, "activity"))).toEqual(["event:a1"]);
  });

  it("telt per filter", () => {
    expect(countByFilter(items)).toEqual({ all: 5, emails: 1, notes: 3, mentions: 1, activity: 1 });
  });
});

describe("canCollapse en collapsedItems", () => {
  const twelve = buildTimeline({
    messages: Array.from({ length: 12 }, (_, i) => message(`m${i}`, at(5, 8 + i))),
    notes: [],
    activity: [],
  });

  it("klapt pas in vanaf 9 items", () => {
    expect(canCollapse(twelve.slice(0, 8))).toBe(false);
    expect(canCollapse(twelve.slice(0, 9))).toBe(true);
  });

  it("klapt niet in als het gelinkte item in het verborgen stuk valt", () => {
    expect(canCollapse(twelve, "m1")).toBe(false);
    expect(canCollapse(twelve, "m6")).toBe(false);
  });

  it("klapt wel in als het gelinkte item zichtbaar blijft of niet bestaat", () => {
    expect(canCollapse(twelve, "m0")).toBe(true);
    expect(canCollapse(twelve, "m7")).toBe(true);
    expect(canCollapse(twelve, "bestaat-niet")).toBe(true);
  });

  it("houdt het eerste item en de laatste 5 over", () => {
    expect(ids(collapsedItems(twelve))).toEqual([
      "email:m0",
      "email:m7",
      "email:m8",
      "email:m9",
      "email:m10",
      "email:m11",
    ]);
  });
});

describe("groupByDay", () => {
  const now = new Date(2026, 9, 7, 13, 0);

  it("groepeert per dag met Vandaag, Gisteren en een datum", () => {
    const items = buildTimeline({
      messages: [message("m1", at(5, 9)), message("m2", at(6, 9)), message("m3", at(7, 9)), message("m4", at(7, 10))],
      notes: [],
      activity: [],
    });
    const groups = groupByDay(items, now);
    expect(groups.map((g) => g.label)).toEqual(["Maandag 5 oktober", "Gisteren", "Vandaag"]);
    expect(groups.map((g) => g.items.length)).toEqual([1, 1, 2]);
  });

  it("rekent Vandaag en Gisteren vanaf de meegegeven datum, niet vanaf de echte klok", () => {
    const items = buildTimeline({ messages: [message("m1", at(5, 9))], notes: [], activity: [] });
    expect(groupByDay(items, new Date(2026, 9, 5, 20))[0].label).toBe("Vandaag");
    expect(groupByDay(items, new Date(2026, 9, 6, 8))[0].label).toBe("Gisteren");
  });

  it("toont het jaar bij een ander jaar", () => {
    const groups = groupByDay(
      buildTimeline({ messages: [message("m1", new Date(2025, 11, 31, 9).toISOString())], notes: [], activity: [] }),
      now,
    );
    expect(groups[0].label).toBe("Woensdag 31 december 2025");
  });
});

describe("describeActivity", () => {
  it("beschrijft de bekende gebeurtenissen", () => {
    expect(describeActivity(activity("a", "status_changed", at(5, 9), { old_value: "Nieuw", new_value: "In behandeling" })))
      .toBe("Sam heeft de status gewijzigd van Nieuw naar In behandeling");
    expect(describeActivity(activity("a", "priority_changed", at(5, 9), { old_value: "Normaal", new_value: "Hoog" })))
      .toBe("Sam heeft de prioriteit gewijzigd van Normaal naar Hoog");
    expect(describeActivity(activity("a", "assignee_added", at(5, 9), { assignee_name: "Jan Jansen" })))
      .toBe("Sam heeft Jan Jansen toegewezen");
    expect(describeActivity(activity("a", "assignee_removed", at(5, 9), { assignee_name: "Jan Jansen" })))
      .toBe("Sam heeft Jan Jansen niet langer toegewezen");
    expect(describeActivity(activity("a", "tag_added", at(5, 9), { tag_name: "Factuur" })))
      .toBe("Sam heeft de tag Factuur toegevoegd");
    expect(describeActivity(activity("a", "tag_removed", at(5, 9), { tag_name: "Factuur" })))
      .toBe("Sam heeft de tag Factuur verwijderd");
  });

  it("valt terug op 'Iemand' en een algemene tekst", () => {
    expect(describeActivity({ ...activity("a", "assignee_added", at(5, 9)), actor_name: null }))
      .toBe("Iemand heeft een collega toegewezen");
    expect(describeActivity(activity("a", "iets_onbekends", at(5, 9)))).toBe("Sam: iets onbekends");
  });
});

describe("emailSnippet", () => {
  it("haalt HTML weg en voegt witruimte samen", () => {
    expect(emailSnippet("<p>Hallo   <b>Jan</b></p><p>Tot  ziens</p>")).toBe("Hallo Jan Tot ziens");
  });

  it("knipt af na maxLength met een beletselteken", () => {
    expect(emailSnippet("<p>abcdefghij</p>", 5)).toBe("abcde…");
    expect(emailSnippet("<p>abcde</p>", 5)).toBe("abcde");
  });

  it("laat de handtekening weg", () => {
    expect(emailSnippet("Bericht<br>--<br>Sam")).toBe("Bericht");
    expect(emailSnippet("Bericht<br>___<br>Disclaimer")).toBe("Bericht");
    expect(emailSnippet("Bericht<br>— Sam")).toBe("Bericht");
  });

  it("knipt bij de eerste handtekening als er meerdere zijn", () => {
    expect(emailSnippet("Een<br>___<br>Twee<br>--<br>Drie")).toBe("Een");
    expect(emailSnippet("Een<br>--<br>Twee<br>___<br>Drie")).toBe("Een");
  });

  it("houdt een streepje midden in een zin", () => {
    expect(emailSnippet("<p>Prijs -- nu laag</p>")).toBe("Prijs -- nu laag");
  });
});

describe("messageAuthorName", () => {
  it("geeft de naam van de afzender, of een nette terugval", () => {
    expect(messageAuthorName(message("m1", at(5, 9), { author: { id: "c1", name: "Petra Bakker", email: "p@b.nl" } as TicketMessage["author"] }))).toBe("Petra Bakker");
    expect(messageAuthorName(message("m2", at(5, 9), { author: { id: "c2", name: null, email: "p@b.nl" } as TicketMessage["author"] }))).toBe("p@b.nl");
    expect(messageAuthorName(message("m3", at(5, 9), { author_type: "system" }))).toBe("Systeem");
    expect(messageAuthorName(message("m4", at(5, 9)))).toBe("Onbekend");
  });
});

describe("lastPublicMessageId", () => {
  it("slaat een interne notitie na de e-mail van de klant over", () => {
    const messages = [
      message("klant", at(5, 9)),
      message("notitie", at(5, 10), { visibility: "internal", author_type: "agent" }),
    ];
    expect(lastPublicMessageId(messages)).toBe("klant");
  });

  it("kiest de nieuwste e-mail, ook als de lijst niet gesorteerd is", () => {
    const messages = [message("nieuw", at(6, 9)), message("oud", at(5, 9))];
    expect(lastPublicMessageId(messages)).toBe("nieuw");
  });

  it("geeft undefined als er alleen interne notities zijn", () => {
    const messages = [message("notitie", at(5, 10), { visibility: "internal" })];
    expect(lastPublicMessageId(messages)).toBeUndefined();
  });

  it("geeft undefined bij een lege lijst", () => {
    expect(lastPublicMessageId([])).toBeUndefined();
  });
});

describe("parseTicketLink", () => {
  it("opent standaard de tijdlijn zonder highlight", () => {
    expect(parseTicketLink({})).toEqual({ tab: "timeline", highlightedId: undefined });
  });

  it("licht een notitie of bericht op in de tijdlijn", () => {
    expect(parseTicketLink({ tab: "timeline", entry: "e1" })).toEqual({ tab: "timeline", highlightedId: "e1" });
    expect(parseTicketLink({ tab: "timeline", message: "m1" })).toEqual({ tab: "timeline", highlightedId: "m1" });
  });

  it("ondersteunt oude notitieblok-links en andere tabs", () => {
    expect(parseTicketLink({ tab: "notepad", entry: "e1" })).toEqual({ tab: "notepad", highlightedId: "e1" });
    expect(parseTicketLink({ tab: "automation" })).toEqual({ tab: "automation", highlightedId: undefined });
    expect(parseTicketLink({ tab: "onzin" })).toEqual({ tab: "timeline", highlightedId: undefined });
  });
});
