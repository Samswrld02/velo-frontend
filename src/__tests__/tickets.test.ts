import { describe, it, expect } from "vitest";
import { buildParams, exportTicketsAsCsv } from "@/api/tickets";
import type { Ticket } from "@/api/types";

describe("buildParams", () => {
  it("returns empty params when no filters are set", () => {
    const result = buildParams({});
    expect(result.toString()).toBe("");
  });

  it("serialises inbox_id as a single filter", () => {
    const result = buildParams({ inbox_id: "inbox-1" });
    expect(result.get("filter[inbox_id]")).toBe("inbox-1");
  });

  it("serialises multiple statuses using bracket notation", () => {
    const result = buildParams({ status: ["new", "in_progress"] });
    expect(result.getAll("filter[status][]")).toEqual(["new", "in_progress"]);
  });

  it("serialises multiple priorities using bracket notation", () => {
    const result = buildParams({ priority: ["high", "critical"] });
    expect(result.getAll("filter[priority][]")).toEqual(["high", "critical"]);
  });

  it("serialises assignee_id", () => {
    const result = buildParams({ assignee_id: "user-1" });
    expect(result.get("filter[assignee_id]")).toBe("user-1");
  });

  it("serialises search term", () => {
    const result = buildParams({ search: "password reset" });
    expect(result.get("filter[search]")).toBe("password reset");
  });

  it("serialises sort, page, and per_page", () => {
    const result = buildParams({ sort: "-created_at", page: 2, per_page: 25 });
    expect(result.get("sort")).toBe("-created_at");
    expect(result.get("page")).toBe("2");
    expect(result.get("per_page")).toBe("25");
  });

  it("combines multiple params correctly", () => {
    const result = buildParams({
      inbox_id: "inbox-1",
      status: ["new"],
      priority: ["high"],
      sort: "-created_at",
      page: 1,
      per_page: 25,
    });
    expect(result.get("filter[inbox_id]")).toBe("inbox-1");
    expect(result.getAll("filter[status][]")).toEqual(["new"]);
    expect(result.getAll("filter[priority][]")).toEqual(["high"]);
    expect(result.get("sort")).toBe("-created_at");
  });

  it("skips empty status and priority arrays", () => {
    const result = buildParams({ status: [], priority: [] });
    expect(result.toString()).toBe("");
  });
});

describe("exportTicketsAsCsv", () => {
  it("returns early with empty tickets without error", () => {
    // Should not throw
    expect(() => exportTicketsAsCsv([])).not.toThrow();
  });

  it("returns early in SSR environment (no document)", () => {
    // vitest runs in node environment where document is undefined
    // exportTicketsAsCsv should exit early without error
    const ticket = {
      id: "1",
      ticket_number: 1001,
      subject: "Test",
      status: "new",
      priority: "normal",
      type: "incident",
      channel: "email",
      tags: [],
      created_at: "2026-01-01T00:00:00Z",
    } as unknown as Ticket;

    expect(() => exportTicketsAsCsv([ticket])).not.toThrow();
  });
});
