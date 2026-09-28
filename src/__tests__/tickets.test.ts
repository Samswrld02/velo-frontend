import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import api from "@/api/client";
import { buildParams, exportTickets } from "@/api/tickets";

vi.mock("@/api/client", () => ({ default: { get: vi.fn() } }));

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

describe("exportTickets", () => {
  let downloadedFilename: string | undefined;

  beforeEach(() => {
    downloadedFilename = undefined;
    URL.createObjectURL = vi.fn(() => "blob:test");
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      downloadedFilename = this.download;
    });
    vi.mocked(api.get).mockResolvedValue({ data: "csv", headers: {} });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("returns early in SSR environment (no document)", async () => {
    vi.stubGlobal("document", undefined);

    await expect(exportTickets({})).resolves.toBeUndefined();

    expect(api.get).not.toHaveBeenCalled();
  });

  it("requests the backend export endpoint without pagination params", async () => {
    await exportTickets({ status: ["open"], page: 3, per_page: 25 });

    expect(api.get).toHaveBeenCalledWith(
      "/export/tickets?filter%5Bstatus%5D%5B%5D=open",
      { responseType: "blob" },
    );
  });

  it("prefers the filename from the Content-Disposition header", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: "csv",
      headers: { "content-disposition": 'attachment; filename="server.csv"' },
    });

    await exportTickets({}, "fallback.csv");

    expect(downloadedFilename).toBe("server.csv");
  });
});
