import { describe, it, expect } from "vitest";
import {
  getMentionQuery,
  filterMentionables,
  insertMention,
  serializeMentions,
  deserializeMentions,
  extractMentionIds,
  parseMentions,
  notepadEntryHref,
  type MentionableUser,
} from "../mentions";

const jan: MentionableUser = { id: "u1", name: "Jan Jansen", email: "jan@velo.nl" };
const janneke: MentionableUser = { id: "u2", name: "Janneke de Vries", email: "janneke@velo.nl" };
const piet: MentionableUser = { id: "u3", name: "Piet Pieters", email: "piet@velo.nl" };

describe("getMentionQuery", () => {
  it("herkent een '@' aan het begin", () => {
    expect(getMentionQuery("@ja", 3)).toEqual({ query: "ja", start: 0, end: 3 });
  });

  it("herkent een '@' na een spatie", () => {
    expect(getMentionQuery("hoi @pi", 7)).toEqual({ query: "pi", start: 4, end: 7 });
  });

  it("geeft een lege query direct na het typen van '@'", () => {
    expect(getMentionQuery("hoi @", 5)).toEqual({ query: "", start: 4, end: 5 });
  });

  it("negeert e-mailadressen", () => {
    expect(getMentionQuery("mail jan@velo", 13)).toBeNull();
  });

  it("stopt na een spatie", () => {
    expect(getMentionQuery("@jan klaar", 10)).toBeNull();
  });

  it("kijkt alleen naar tekst vóór de cursor", () => {
    expect(getMentionQuery("@ja en meer", 3)).toEqual({ query: "ja", start: 0, end: 3 });
  });
});

describe("filterMentionables", () => {
  const users = [jan, janneke, piet];

  it("filtert op naam, hoofdletterongevoelig", () => {
    expect(filterMentionables(users, "JAN")).toEqual([jan, janneke]);
  });

  it("filtert op e-mail", () => {
    expect(filterMentionables(users, "piet@")).toEqual([piet]);
  });

  it("laat jezelf weg", () => {
    expect(filterMentionables(users, "", { excludeUserId: "u1" })).toEqual([janneke, piet]);
  });

  it("respecteert de limiet", () => {
    expect(filterMentionables(users, "", { limit: 2 })).toHaveLength(2);
  });
});

describe("insertMention", () => {
  it("vervangt de query door de naam en zet de cursor erachter", () => {
    const text = "hoi @ja bekijk dit";
    const q = getMentionQuery(text, 7)!;
    expect(insertMention(text, q, jan)).toEqual({
      text: "hoi @Jan Jansen  bekijk dit",
      caret: 16,
    });
  });
});

describe("serializeMentions / deserializeMentions", () => {
  it("zet @Naam om naar opslagformaat", () => {
    expect(serializeMentions("hoi @Jan Jansen!", [jan])).toBe("hoi @[Jan Jansen](u1)!");
  });

  it("verwijdert mentions die niet meer in de tekst staan", () => {
    expect(serializeMentions("hoi allemaal", [jan])).toBe("hoi allemaal");
  });

  it("verwart @Jan Jansen niet met een langere naam", () => {
    const jantje: MentionableUser = { id: "u9", name: "Jan", email: "j@velo.nl" };
    expect(serializeMentions("@Jan Jansen en @Jan", [jantje, jan])).toBe(
      "@[Jan Jansen](u1) en @[Jan](u9)",
    );
  });

  it("is omkeerbaar", () => {
    const stored = "hoi @[Jan Jansen](u1) en @[Piet Pieters](u3)";
    const { text, mentions } = deserializeMentions(stored);
    expect(text).toBe("hoi @Jan Jansen en @Piet Pieters");
    expect(mentions.map((m) => m.id)).toEqual(["u1", "u3"]);
    expect(serializeMentions(text, mentions)).toBe(stored);
  });
});

describe("extractMentionIds", () => {
  it("geeft unieke id's", () => {
    expect(extractMentionIds("@[Jan Jansen](u1) en nog eens @[Jan Jansen](u1)")).toEqual(["u1"]);
  });

  it("geeft een lege lijst zonder mentions", () => {
    expect(extractMentionIds("gewone tekst")).toEqual([]);
  });
});

describe("parseMentions", () => {
  it("knipt tekst en mentions op", () => {
    expect(parseMentions("hoi @[Jan Jansen](u1)!")).toEqual([
      { type: "text", text: "hoi " },
      { type: "mention", name: "Jan Jansen", id: "u1" },
      { type: "text", text: "!" },
    ]);
  });
});

describe("notepadEntryHref", () => {
  it("linkt naar het notitieblok met de juiste notitie", () => {
    expect(notepadEntryHref("t1", "e1")).toBe("/tickets/t1?tab=notepad&entry=e1");
  });
});
