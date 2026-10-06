// @vitest-environment node
import { describe, it, expect } from "vitest";
import { decls, LG_DOWN, MD_DOWN } from "./cssContract";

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

describe("md < 1024", () => {
  it("filters wrappen", () => {
    expect(decls(".ticket-filters", MD_DOWN)["flex-wrap"]).toBe("wrap");
  });
  it("alleen kolom 'Bijgewerkt' verborgen", () => {
    expect(decls(".ticket-row__cell:nth-child(7)", MD_DOWN).display).toBe("none");
    expect(decls(".ticket-table__th:nth-child(7)", MD_DOWN).display).toBe("none");
  });
  it("ticketdetail één kolom", () => {
    expect(decls(".ticket-detail__grid", MD_DOWN)["grid-template-columns"]).toBe("minmax(0, 1fr)");
  });
  it("dashboard: grafiek onder de KPI's", () => {
    expect(decls(".dash__personal-body", MD_DOWN)["grid-template-columns"]).toBe("minmax(0, 1fr)");
  });
});
