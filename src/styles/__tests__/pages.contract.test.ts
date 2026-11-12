// @vitest-environment node
import { describe, it, expect } from "vitest";
import { decls, LG_DOWN, MD_DOWN, SM } from "./cssContract";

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

describe("sm < 768 tickets", () => {
  it("filters en inbox-tabs scrollen horizontaal", () => {
    expect(decls(".ticket-filters", SM)["overflow-x"]).toBe("auto");
    expect(decls(".tickets-page__inbox-nav", SM)["overflow-x"]).toBe("auto");
  });
  it("tabel wordt kaarten", () => {
    expect(decls(".ticket-table thead", SM).display).toBe("none");
    expect(decls(".ticket-table .ticket-row", SM).display).toBe("flex");
    expect(decls(".ticket-table .ticket-row", SM)["flex-wrap"]).toBe("wrap");
  });
  it("cellen kunnen krimpen (geen horizontale scroll door lange tekst)", () => {
    expect(decls(".ticket-table .ticket-row .ticket-row__cell", SM)["min-width"]).toBe("0");
  });
  it("onderwerp volle breedte, max 2 regels", () => {
    expect(decls(".ticket-table .ticket-row .ticket-row__cell:nth-child(3)", SM).flex).toBe("1 1 100%");
    expect(decls(".ticket-row__subject", SM)["-webkit-line-clamp"]).toBe("2");
  });
  it("'Bijgewerkt' weer zichtbaar in de kaart", () => {
    expect(decls(".ticket-table .ticket-row .ticket-row__cell:nth-child(7)", SM).display).toBe("block");
  });
  it("prioriteit als rand links", () => {
    expect(decls(".ticket-table .ticket-row--border-critical", SM)["border-left-color"]).toBe("var(--color-destructive)");
  });
});

describe("sm < 768 detail + dashboard", () => {
  it("ticketdetail: tabs scrollen, submit-rij wrapt", () => {
    expect(decls(".ticket-detail .tabs-list--line", SM)["overflow-x"]).toBe("auto");
    expect(decls(".ticket-detail__submit-row", SM)["flex-wrap"]).toBe("wrap");
  });
  it("dashboard één kolom", () => {
    expect(decls(".dash__grid", SM)["grid-template-columns"]).toBe("minmax(0, 1fr)");
    expect(decls(".dash__cell--4", SM)["grid-column"]).toBe("1/-1");
  });
});
