import { describe, it, expect } from "vitest";
import { getInboxFilter, isMyQueueDefaultForInbox } from "@/lib/ticketQueue";

describe("isMyQueueDefaultForInbox", () => {
  it("only turns on my queue for the 'Mijn tickets' tab", () => {
    expect(isMyQueueDefaultForInbox("mine")).toBe(true);
    expect(isMyQueueDefaultForInbox("all")).toBe(false);
    expect(isMyQueueDefaultForInbox("inbox-uuid")).toBe(false);
  });
});

describe("getInboxFilter", () => {
  it("only filters on inbox for a real inbox tab", () => {
    expect(getInboxFilter("mine")).toBeUndefined();
    expect(getInboxFilter("all")).toBeUndefined();
    expect(getInboxFilter("inbox-uuid")).toBe("inbox-uuid");
  });
});
