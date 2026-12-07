// @vitest-environment node
import { describe, it, expect } from "vitest";
import { decls, allDecls, mediaQueries, LG_DOWN, MD_DOWN, MD_ONLY, SM } from "./cssContract";

describe("basis app-shell", () => {
  it("wie-is-ingelogd staat onderaan de sidebar en is geen knop", () => {
    expect(decls(".sidebar__spacer").flex).toBe("1");
    expect(decls(".sidebar__user").cursor).toBeUndefined();
  });

  it("wie-is-ingelogd verborgen in de smalle sidebar", () => {
    expect(decls(".sidebar--collapsed .sidebar__user").display).toBe("none");
    expect(decls(".sidebar .sidebar__user", MD_ONLY).display).toBe("none");
  });

  it("knoppen rechtsboven krimpen nooit", () => {
    expect(decls(".app-header__actions")["flex-shrink"]).toBe("0");
  });

  // Een lang e-mailadres mag het menu niet breder maken dan een telefoonscherm.
  it("profielmenu kapt een lange naam of e-mail af", () => {
    for (const sel of [".app-header__user-name", ".app-header__user-email"]) {
      const d = decls(sel);
      expect(d["max-width"]).toBe("min(20rem, 100vw - 4rem)");
      expect(d["text-overflow"]).toBe("ellipsis");
      expect(d["white-space"]).toBe("nowrap");
    }
  });

  it("profielmenu toont naam en e-mail onder elkaar", () => {
    expect(decls(".app-header__user-name").display).toBe("block");
    expect(decls(".app-header__user-email").display).toBe("block");
  });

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
  it("sidebar 248px en minder content-padding", () => {
    expect(decls(":root", LG_DOWN)["--sidebar-width"]).toBe("248px");
    expect(decls(".app-shell__content", LG_DOWN).padding).toBe("var(--space-8)");
  });
});

describe("md 768–1023", () => {
  it("media queries bestaan", () => {
    expect(mediaQueries()).toEqual(expect.arrayContaining([MD_DOWN, MD_ONLY]));
  });
  it("sidebar wordt icon-rail van 80px", () => {
    expect(decls(":root", MD_DOWN)["--sidebar-width"]).toBe("var(--sidebar-collapsed-width)");
    expect(decls(".sidebar .sidebar__item", MD_ONLY)["justify-content"]).toBe("center");
  });
  it("rail-labels visueel verborgen, niet display: none", () => {
    const label = decls(".sidebar .sidebar__item > span:not(.notification-bell__badge)", MD_ONLY);
    expect(label.position).toBe("absolute");
    expect(label.clip).toBe("rect(0 0 0 0)");
    expect(label.display).toBeUndefined();
  });
  it("content- en header-padding kleiner, ⌘K-hint weg", () => {
    expect(decls(".app-shell__content", MD_DOWN).padding).toBe("var(--space-6)");
    expect(decls(".app-header", MD_DOWN).padding).toBe("0 var(--space-6)");
    expect(decls(".app-header__search-shortcut", MD_DOWN).display).toBe("none");
  });
});

describe("sm < 768", () => {
  it("shell één kolom, skeleton-sidebar weg", () => {
    expect(decls(".app-shell", SM)["grid-template-columns"]).toBe("minmax(0, 1fr)");
    expect(decls(".app-shell__skel-sidebar", SM).display).toBe("none");
  });
  it("content laat ruimte voor de balk onderin (incl. safe-area)", () => {
    expect(decls(".app-shell__main", SM)["padding-bottom"]).toBe("calc(64px + env(safe-area-inset-bottom, 0px))");
  });
  it("sidebar is een vaste balk onderin", () => {
    const s = decls(".sidebar", SM);
    expect(s.position).toBe("fixed");
    expect(s.bottom).toBe("0");
    expect(s["flex-direction"]).toBe("row");
    expect(s.height).toBe("calc(64px + env(safe-area-inset-bottom, 0px))");
    expect(s["overflow-x"]).toBe("auto");
  });
  it("labels in de balk visueel verborgen, niet display: none", () => {
    const label = decls(".sidebar__item > span:not(.notification-bell__badge)", SM);
    expect(label.position).toBe("absolute");
    expect(label.display).toBeUndefined();
  });
  it("wie-is-ingelogd verborgen in de balk", () => {
    expect(decls(".sidebar__user", SM).display).toBe("none");
  });
  it("nav ligt horizontaal", () => {
    expect(decls(".sidebar__nav", SM)["flex-direction"]).toBe("row");
  });
  it("header compacter", () => {
    expect(decls(".app-header", SM).padding).toBe("0 var(--space-3)");
  });
});

describe("zwevende menu's", () => {
  it("dropdown-menu ligt in de popover-laag, boven sticky balken", () => {
    expect(decls(".dropdown-menu-content")["z-index"]).toBe("var(--z-popover)");
  });
});

describe("knoppen rechtsboven", () => {
  // De avatar krijgt dezelfde hover als de meldingenbel (.notification-bell).
  it("avatar heeft dezelfde hover als de bel", () => {
    const bell = decls(".notification-bell");
    const avatar = decls(".app-header__avatar");
    expect(avatar["border-radius"]).toBe(bell["border-radius"]);
    expect(decls(".app-header__avatar:hover").background).toBe(
      decls(".notification-bell:hover").background,
    );
  });

  it("avatar is even groot als de bel", () => {
    const avatar = decls(".app-header__avatar");
    expect(avatar.width).toBe("2.25rem");
    expect(avatar.height).toBe("2.25rem");
  });
});
