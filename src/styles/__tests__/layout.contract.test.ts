// @vitest-environment node
import { describe, it, expect } from "vitest";
import { decls, allDecls, mediaQueries, LG_DOWN } from "./cssContract";

describe("basis app-shell", () => {
  it("header staat in de flow, niet fixed", () => {
    expect(decls(".app-header").position).toBe("relative");
  });

  it("banner rekent niet meer op de fixed header", () => {
    expect(decls(".app-shell__banner")["margin-top"]).toBeUndefined();
  });

  it("zoekbalk is niet fixed en krimpt mee tot max 640px", () => {
    const w = decls(".app-header__search-wrapper");
    expect(w.position).toBe("static");
    expect(w["max-width"]).toBe("640px");
    expect(w["min-width"]).toBe("0");
    expect(decls(".app-header__search").width).toBe("100%");
  });

  it("shell-kolom kan niet breder worden dan het scherm", () => {
    expect(decls(".app-shell")["grid-template-columns"]).toContain("minmax(0, 1fr)");
    expect(decls(".app-shell--collapsed")["grid-template-columns"]).toContain("minmax(0, 1fr)");
    expect(decls(".app-shell__main")["min-width"]).toBe("0");
  });

  it("admin-nav sticky rekent niet meer op --header-height", () => {
    expect(decls(".admin-nav").top).toBe("var(--space-6)");
  });

  it("dashboard-grid gebruikt grid-auto-rows (bugfix)", () => {
    expect(decls(".dash__grid")["grid-auto-rows"]).toBe("minmax(11.25rem, auto)");
    expect(allDecls().some((d) => d.prop === "auto-rows")).toBe(false);
  });
});

describe("lg < 1280", () => {
  it("media query bestaat", () => {
    expect(mediaQueries()).toContain(LG_DOWN);
  });
  it("sidebar 256px en minder content-padding", () => {
    expect(decls(":root", LG_DOWN)["--sidebar-width"]).toBe("256px");
    expect(decls(".app-shell__content", LG_DOWN).padding).toBe("var(--space-8)");
  });
});
