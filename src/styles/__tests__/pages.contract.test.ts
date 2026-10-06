// @vitest-environment node
import { describe, it, expect } from "vitest";
import { decls, LG_DOWN } from "./cssContract";

describe("lg < 1280", () => {
  it("ticketdetail rechterkolom 320px", () => {
    expect(decls(".ticket-detail__grid", LG_DOWN)["grid-template-columns"]).toBe("minmax(0, 1fr) 320px");
  });
  it("dashboard: brede kaarten volle breedte, kleine half, geen row-span", () => {
    expect(decls(".dash__cell--8", LG_DOWN)["grid-column"]).toBe("span 12");
    expect(decls(".dash__cell--4", LG_DOWN)["grid-column"]).toBe("span 6");
    expect(decls(".dash__cell--row-2", LG_DOWN)["grid-row"]).toBe("auto");
    expect(decls(".dash__grid", LG_DOWN)["grid-auto-flow"]).toBe("row dense");
  });
});
