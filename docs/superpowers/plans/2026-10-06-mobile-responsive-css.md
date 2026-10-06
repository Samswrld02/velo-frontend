# Mobile Responsive (alleen CSS) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Velo responsive maken van 1440px tot 390px door alleen SCSS aan te passen, met behoud van alle functionaliteit en de huidige styling.

**Architecture:** Breakpoint-mixins in `_mixins.scss`; per component-SCSS een `// --- Responsive ---`-sectie onderaan het bestand. Gedrag wordt vastgelegd met CSS-contracttests die `globals.scss` compileren (sass) en parsen (postcss).

**Tech Stack:** Next.js 16, React 19, SCSS (sass 1.89), Vitest 4, postcss 8.

**Spec:** `docs/superpowers/specs/2026-10-06-responsive-refresh-design.md`

## Global Constraints

- Alleen `src/styles/**/*.scss` en nieuwe testbestanden onder `src/styles/__tests__/` wijzigen. Geen enkel ander `.ts`/`.tsx`-bestand.
- Breakpoints: `$bp-sm: 768px`, `$bp-md: 1024px`, `$bp-lg: 1280px`; queries `(max-width: 767px)`, `(max-width: 1023px)`, `(max-width: 1279px)`, `(min-width: 768px) and (max-width: 1023px)`.
- Desktop ≥ 1280px blijft zoals nu, behalve: header in de flow (niet `fixed`) en zoekbalk links uitgelijnd, `max-width: 640px`.
- Elementen die nu bereikbaar zijn, krijgen nergens `display: none`. Labels die verdwijnen: `@include visually-hidden-label`.
- Na elke taak: `npm test`, `npm run lint`, `npm run build` groen. Baseline: 4 testbestanden, 40 tests.
- Commit-messages eindigen met `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

- Lange onderwerpen/e-mailadressen op 390px mogen de pagina niet horizontaal laten scrollen → cellen `min-width: 0`, onderwerp max 2 regels (test in Task 5).
- De vaste balk onderin mag de laatste content (paginering, verzendknop) niet afdekken → `padding-bottom` op `.app-shell__main` (test in Task 4).
- `AppShellSkeleton` op mobiel mag geen gestapelde skeleton-sidebar tonen → `.app-shell__skel-sidebar` verborgen < 768 (test in Task 4).
- Admin-nav sticky stond 64px te laag na header-wijziging → `top: var(--space-6)` (test in Task 1).
- iPhone met home-indicator: balk onderin houdt rekening met `env(safe-area-inset-bottom)` (test in Task 4).

---

## File Structure

| Bestand | Verantwoordelijkheid |
|---|---|
| `src/styles/_mixins.scss` | + breakpoints, `below`, `between`, `visually-hidden-label` |
| `src/styles/_layout.scss` | shell-grid, banner, content-padding per breakpoint |
| `src/styles/components/_header.scss` | header in flow, zoekbalk, header per breakpoint |
| `src/styles/components/_sidebar.scss` | `sidebar-rail`-mixin, rail (md), balk onderin (sm) |
| `src/styles/components/_ticket-list.scss` | filters, tabel → kaarten |
| `src/styles/components/_ticket-detail.scss` | grid per breakpoint, mobiel |
| `src/styles/components/_dashboard.scss` | bugfix `grid-auto-rows`, grid per breakpoint |
| `src/styles/components/_admin.scss` | sticky `top` |
| `src/styles/__tests__/cssContract.ts` | helper: compileren + queryen |
| `src/styles/__tests__/layout.contract.test.ts` | contracttests shell/header/sidebar/admin |
| `src/styles/__tests__/pages.contract.test.ts` | contracttests tickets/detail/dashboard |
| `src/styles/__tests__/reachability.contract.test.ts` | niets bereikbaars krijgt `display: none` |

---

### Task 1: Contract-harnas, bereikbaarheidsguard en basis-shell

**Files:**
- Create: `src/styles/__tests__/cssContract.ts`
- Create: `src/styles/__tests__/reachability.contract.test.ts`
- Create: `src/styles/__tests__/layout.contract.test.ts`
- Modify: `src/styles/_mixins.scss` (einde bestand)
- Modify: `src/styles/_layout.scss:1-30`
- Modify: `src/styles/components/_header.scss:3-35`
- Modify: `src/styles/components/_admin.scss:50`
- Modify: `src/styles/components/_dashboard.scss:40`

**Interfaces:**
- Produces: `decls(selector: string, media?: string | null): Record<string, string>`, `allDecls(): DeclInfo[]`, `mediaQueries(): string[]` uit `cssContract.ts`; SCSS-mixins `below($bp)`, `between($min, $max)`, `visually-hidden-label`, variabelen `$bp-sm/$bp-md/$bp-lg`.

- [ ] **Step 1: Schrijf de helper**

`src/styles/__tests__/cssContract.ts`:

```ts
import path from "node:path";
import * as sass from "sass";
import postcss, { type AtRule, type Declaration, type Root, type Rule } from "postcss";

export const SM = "(max-width: 767px)";
export const MD_DOWN = "(max-width: 1023px)";
export const LG_DOWN = "(max-width: 1279px)";
export const MD_ONLY = "(min-width: 768px) and (max-width: 1023px)";

export interface DeclInfo {
  selector: string;
  media: string | null;
  prop: string;
  value: string;
}

let cache: Root | null = null;

export function compiledCss(): Root {
  if (!cache) {
    const { css } = sass.compile(path.resolve(__dirname, "../globals.scss"));
    cache = postcss.parse(css);
  }
  return cache;
}

const norm = (s: string | null): string | null =>
  s === null ? null : s.replace(/\s+/g, " ").trim();

function mediaOf(rule: Rule): string | null {
  const parent = rule.parent;
  if (parent && parent.type === "atrule" && (parent as AtRule).name === "media") {
    return norm((parent as AtRule).params);
  }
  return null;
}

/** Alle declaraties (selector per komma gesplitst). */
export function allDecls(): DeclInfo[] {
  const out: DeclInfo[] = [];
  compiledCss().walkRules((rule) => {
    const media = mediaOf(rule);
    for (const selector of rule.selectors.map((s) => s.trim())) {
      rule.each((node) => {
        if (node.type !== "decl") return;
        const d = node as Declaration;
        out.push({ selector, media, prop: d.prop, value: d.value });
      });
    }
  });
  return out;
}

/** Declaraties voor exact deze selector. media = null → alleen top-level regels. Latere regels winnen. */
export function decls(selector: string, media: string | null = null): Record<string, string> {
  const out: Record<string, string> = {};
  for (const d of allDecls()) {
    if (d.selector === selector && d.media === norm(media)) out[d.prop] = d.value;
  }
  return out;
}

export function mediaQueries(): string[] {
  const set = new Set<string>();
  compiledCss().walkAtRules("media", (a) => {
    set.add(norm(a.params)!);
  });
  return [...set];
}
```

- [ ] **Step 2: Schrijf de bereikbaarheidsguard**

`src/styles/__tests__/reachability.contract.test.ts`:

```ts
// @vitest-environment node
import { describe, it, expect } from "vitest";
import { allDecls } from "./cssContract";

const MUST_STAY_REACHABLE = [
  ".ticket-row__cell--checkbox",
  ".ticket-row__cell--actions",
  ".ticket-row__cell:nth-child(1)",
  ".ticket-row__cell:nth-child(8)",
  ".sidebar__item",
  ".sidebar__user",
  ".sidebar__org-switcher",
  ".sidebar__org-button",
  ".notification-bell",
  ".app-header__icon-btn",
  ".app-header__avatar",
  ".app-header__search-wrapper",
  ".tickets-page__cta",
  ".tickets-page__action-btn",
  ".tickets-page__inbox-tab",
  ".ticket-filters",
  ".ticket-detail__trello-btn",
  ".ticket-detail__back-btn",
  ".ticket-detail__sidebar",
];

describe("bereikbaarheid", () => {
  it.each(MUST_STAY_REACHABLE)("%s krijgt nergens display: none", (selector) => {
    const hidden = allDecls().filter(
      (d) => d.selector === selector && d.prop === "display" && d.value.startsWith("none"),
    );
    expect(hidden).toEqual([]);
  });
});
```

- [ ] **Step 3: Draai de guard — moet al groen zijn op de huidige code**

Run: `npx vitest run src/styles/__tests__/reachability.contract.test.ts`
Expected: PASS (19 tests). Faalt hij, dan klopt een selector niet met de huidige CSS: stop en meld het, niet de lijst inkorten.

- [ ] **Step 4: Schrijf de falende basis-contracttests**

`src/styles/__tests__/layout.contract.test.ts`:

```ts
// @vitest-environment node
import { describe, it, expect } from "vitest";
import { decls, allDecls } from "./cssContract";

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
```

- [ ] **Step 5: Draai — moet falen**

Run: `npx vitest run src/styles/__tests__/layout.contract.test.ts`
Expected: FAIL (o.a. `expected 'fixed' to be 'relative'`).

- [ ] **Step 6: Voeg mixins toe**

Onderaan `src/styles/_mixins.scss`:

```scss

// --- Breakpoints ---
$bp-sm: 768px;   // < 768 = mobiel
$bp-md: 1024px;  // 768–1023 = tablet
$bp-lg: 1280px;  // 1024–1279 = kleine laptop

@mixin below($bp) {
  @media (max-width: $bp - 1px) { @content; }
}

@mixin between($min, $max) {
  @media (min-width: $min) and (max-width: $max - 1px) { @content; }
}

// Visueel verbergen, toegankelijk houden voor screenreaders
@mixin visually-hidden-label {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
```

- [ ] **Step 7: Pas `_layout.scss` aan**

Bovenaan `src/styles/_layout.scss` (vóór de eerste comment):

```scss
@use "mixins" as *;

```

Vervang in `.app-shell`:
```scss
  grid-template-columns: var(--sidebar-width) 1fr;
```
door
```scss
  grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
```
en in `&--collapsed`:
```scss
    grid-template-columns: var(--sidebar-collapsed-width) 1fr;
```
door
```scss
    grid-template-columns: var(--sidebar-collapsed-width) minmax(0, 1fr);
```

Vervang `.app-shell__main` en `.app-shell__banner` door:

```scss
.app-shell__main {
  display: flex;
  flex-direction: column;
  height: 100vh;
  min-width: 0;
  overflow: hidden;
}

.app-shell__banner {
  flex-shrink: 0;
}
```

- [ ] **Step 8: Pas `_header.scss` aan**

Vervang in `.app-header` de regels
```scss
  position: fixed;
  top: 0;
  left: var(--sidebar-width);
  right: 0;
  z-index: var(--z-sticky);
```
door
```scss
  position: relative;
  flex-shrink: 0;
  gap: var(--space-4);
  z-index: var(--z-sticky);
```

Vervang het comment + `&__search-wrapper` + `&__search` blok door:

```scss
  // --- Search (links uitgelijnd, krimpt mee met de header) ---
  &__search-wrapper {
    position: static;
    flex: 1 1 auto;
    min-width: 0;
    max-width: 640px;
    display: flex;
    align-items: center;
    z-index: 1;
  }

  &__search {
    position: relative;
    width: 100%;
    pointer-events: auto;
  }
```

- [ ] **Step 9: Admin en dashboard**

`src/styles/components/_admin.scss:50`: `top: calc(var(--header-height) + var(--space-6));` → `top: var(--space-6);`

`src/styles/components/_dashboard.scss:40`: `auto-rows: minmax(11.25rem, auto);` → `grid-auto-rows: minmax(11.25rem, auto);`

- [ ] **Step 10: Draai alle tests**

Run: `npm test`
Expected: PASS — 40 bestaande + 19 guard + 6 basis.

- [ ] **Step 11: Lint, build, handmatige snelle check**

Run: `npm run lint && npm run build`
Expected: geen fouten. Start `npm run dev`, open `/tickets` op 1440px: header en zoekbalk staan correct, zoek-dropdown opent onder het zoekveld.

- [ ] **Step 12: Commit**

```bash
git add src/styles
git commit -m "style: header in flow, zoekbalk flexibel, CSS-contracttests

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Breakpoint lg (< 1280)

**Files:**
- Modify: `src/styles/_layout.scss` (einde bestand)
- Modify: `src/styles/components/_ticket-detail.scss` (einde bestand)
- Modify: `src/styles/components/_dashboard.scss` (einde bestand)
- Test: `src/styles/__tests__/layout.contract.test.ts`, Create: `src/styles/__tests__/pages.contract.test.ts`

**Interfaces:**
- Consumes: `below`, `$bp-lg` (Task 1); `decls`, `mediaQueries`, `LG_DOWN` (Task 1).

- [ ] **Step 1: Falende tests**

Voeg toe aan `layout.contract.test.ts`:

```ts
import { LG_DOWN, mediaQueries } from "./cssContract";

describe("lg < 1280", () => {
  it("media query bestaat", () => {
    expect(mediaQueries()).toContain(LG_DOWN);
  });
  it("sidebar 256px en minder content-padding", () => {
    expect(decls(":root", LG_DOWN)["--sidebar-width"]).toBe("256px");
    expect(decls(".app-shell__content", LG_DOWN).padding).toBe("var(--space-8)");
  });
});
```

Create `src/styles/__tests__/pages.contract.test.ts`:

```ts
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
```

- [ ] **Step 2: Draai — moet falen**

Run: `npx vitest run src/styles/__tests__`
Expected: FAIL op de nieuwe lg-tests.

- [ ] **Step 3: SCSS**

Onderaan `src/styles/_layout.scss`:

```scss

// =============================================================================
// Responsive
// =============================================================================
@include below($bp-lg) {
  :root { --sidebar-width: 256px; }
  .app-shell__content { padding: var(--space-8); }
}
```

Onderaan `src/styles/components/_ticket-detail.scss`:

```scss

// =============================================================================
// Responsive
// =============================================================================
@include below($bp-lg) {
  .ticket-detail__grid { grid-template-columns: minmax(0, 1fr) 320px; }
}
```

Onderaan `src/styles/components/_dashboard.scss`:

```scss

// =============================================================================
// Responsive
// =============================================================================
@include below($bp-lg) {
  .dash__grid { grid-auto-flow: row dense; }
  .dash__cell--8 { grid-column: span 12; }
  .dash__cell--4 { grid-column: span 6; }
  .dash__cell--row-2 { grid-row: auto; }
  .dash__chart-wrap { min-height: 280px; }
}
```

- [ ] **Step 4: Tests, lint, build**

Run: `npm test && npm run lint && npm run build`
Expected: alles groen.

- [ ] **Step 5: Commit**

```bash
git add src/styles
git commit -m "style: responsive breakpoint < 1280px

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Breakpoint md (768–1023): icon-rail, filters, tabel, detail, dashboard

**Files:**
- Modify: `src/styles/components/_sidebar.scss` (`&--collapsed`-blok + einde bestand)
- Modify: `src/styles/_layout.scss`, `src/styles/components/_header.scss`, `_ticket-list.scss`, `_ticket-detail.scss`, `_dashboard.scss` (Responsive-secties)
- Test: `layout.contract.test.ts`, `pages.contract.test.ts`

**Interfaces:**
- Consumes: `between`, `below`, `visually-hidden-label`, `$bp-sm`, `$bp-md` (Task 1); `MD_ONLY`, `MD_DOWN` (Task 1).
- Produces: SCSS-mixin `sidebar-rail` in `_sidebar.scss` (bestandslokaal).

- [ ] **Step 1: Falende tests**

Toevoegen aan `layout.contract.test.ts`:

```ts
import { MD_DOWN, MD_ONLY } from "./cssContract";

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
```

Toevoegen aan `pages.contract.test.ts`:

```ts
import { MD_DOWN } from "./cssContract";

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
```

- [ ] **Step 2: Draai — moet falen**

Run: `npx vitest run src/styles/__tests__`
Expected: FAIL op de md-tests.

- [ ] **Step 3: Sidebar-rail als mixin + md-query**

In `src/styles/components/_sidebar.scss`, direct onder `@use "../mixins" as *;`:

```scss

// Smalle sidebar met alleen iconen (gebruikt door .sidebar--collapsed en tablet)
@mixin sidebar-rail {
  align-items: center;

  .sidebar__org-switcher { padding: 0 var(--space-2); }
  .sidebar__org-info,
  .sidebar__org-chevron,
  .sidebar__section-label,
  .sidebar__user-info { display: none; }
  .sidebar__item {
    justify-content: center;
    padding: var(--space-2);
    margin: 0;

    > span:not(.notification-bell__badge) { @include visually-hidden-label; }
  }
  .sidebar__user {
    justify-content: center;
    padding: var(--space-2);
  }
}
```

Vervang het hele `&--collapsed { ... }`-blok door:

```scss
  &--collapsed {
    width: var(--sidebar-collapsed-width);
    padding: var(--space-6) 0;
    @include sidebar-rail;
  }
```

Onderaan het bestand:

```scss

// =============================================================================
// Responsive
// =============================================================================
@include between($bp-sm, $bp-md) {
  .sidebar { @include sidebar-rail; }
}
```

De mixin nest `.sidebar__x`-selectors onder `.sidebar`, dus de gecompileerde selector is `.sidebar .sidebar__item` (zo staat het ook in de test).

- [ ] **Step 4: Layout en header**

In `_layout.scss` Responsive-sectie, onder het lg-blok:

```scss
@include below($bp-md) {
  :root { --sidebar-width: var(--sidebar-collapsed-width); }
  .app-shell__content { padding: var(--space-6); }
}
```

Onderaan `_header.scss`:

```scss

// =============================================================================
// Responsive
// =============================================================================
@include below($bp-md) {
  .app-header { padding: 0 var(--space-6); }
  .app-header__search-shortcut { display: none; }
}
```

- [ ] **Step 5: Tickets, detail, dashboard**

Onderaan `_ticket-list.scss`:

```scss

// =============================================================================
// Responsive
// =============================================================================
@include below($bp-md) {
  .ticket-filters {
    flex-wrap: wrap;
    border-radius: var(--radius-2xl);
  }
  .ticket-filters__search { flex: 1 1 180px; }
  .ticket-filters__search-input { min-width: 0; width: 100%; }

  // Alleen "Bijgewerkt" valt weg; checkbox en verwijderen blijven
  .ticket-table__th:nth-child(7),
  .ticket-row__cell:nth-child(7) { display: none; }
  .ticket-row__cell--subject { max-width: 260px; }
}
```

In `_ticket-detail.scss` Responsive-sectie, onder het lg-blok:

```scss
@include below($bp-md) {
  .ticket-detail__grid { grid-template-columns: minmax(0, 1fr); }
}
```

In `_dashboard.scss` Responsive-sectie, onder het lg-blok:

```scss
@include below($bp-md) {
  .dash__personal-body { grid-template-columns: minmax(0, 1fr); }
}
```

- [ ] **Step 6: Tests, lint, build**

Run: `npm test && npm run lint && npm run build`
Expected: alles groen, incl. bereikbaarheidsguard.

- [ ] **Step 7: Commit**

```bash
git add src/styles
git commit -m "style: tablet-breakpoint met icon-rail sidebar

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Breakpoint sm (< 768): shell, sidebar als balk onderin, header

**Files:**
- Modify: Responsive-secties in `_layout.scss`, `_sidebar.scss`, `_header.scss`
- Test: `layout.contract.test.ts`

**Interfaces:**
- Consumes: `below`, `$bp-sm`, `visually-hidden-label` (Task 1); `SM` (Task 1).

- [ ] **Step 1: Falende tests**

Toevoegen aan `layout.contract.test.ts`:

```ts
import { SM } from "./cssContract";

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
  it("nav en footer liggen horizontaal", () => {
    expect(decls(".sidebar__nav", SM)["flex-direction"]).toBe("row");
    expect(decls(".sidebar__footer", SM)["flex-direction"]).toBe("row");
  });
  it("header compacter", () => {
    expect(decls(".app-header", SM).padding).toBe("0 var(--space-3)");
  });
});
```

- [ ] **Step 2: Draai — moet falen**

Run: `npx vitest run src/styles/__tests__/layout.contract.test.ts`
Expected: FAIL op de sm-tests.

- [ ] **Step 3: Layout**

In `_layout.scss` Responsive-sectie, onderaan:

```scss
@include below($bp-sm) {
  .app-shell { grid-template-columns: minmax(0, 1fr); }
  .app-shell__skel-sidebar { display: none; }
  .app-shell__main { padding-bottom: calc(64px + env(safe-area-inset-bottom, 0px)); }
  .app-shell__content { padding: var(--space-4); }
}
```

- [ ] **Step 4: Sidebar → balk onderin**

In `_sidebar.scss` Responsive-sectie, onderaan:

```scss
@include below($bp-sm) {
  .sidebar {
    position: fixed;
    top: auto;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: var(--z-sticky);
    width: 100%;
    height: calc(64px + env(safe-area-inset-bottom, 0px));
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 0;
    padding: 0 var(--space-1) env(safe-area-inset-bottom, 0px);
    overflow-x: auto;
    overflow-y: hidden;
    scrollbar-width: none;
    border-right: 0;
    border-top: 1px solid var(--glass-border-white);
    box-shadow: 0 -8px 24px rgba(0, 0, 0, 0.06);

    &::-webkit-scrollbar { display: none; }
  }

  .sidebar__org-switcher { padding: 0; margin: 0; flex-shrink: 0; }
  .sidebar__org-button { width: auto; padding: var(--space-1); background: none; border: 0; }
  .sidebar__org-icon { width: 2rem; height: 2rem; }
  .sidebar__org-info,
  .sidebar__org-chevron,
  .sidebar__section-label,
  .sidebar__user-info,
  .sidebar__spacer { display: none; }

  .sidebar__nav {
    flex-direction: row;
    align-items: center;
    justify-content: space-around;
    gap: 0;
    padding: 0;
    flex: 1 1 auto;
  }

  .sidebar__footer {
    flex-direction: row;
    align-items: center;
    gap: 0;
    padding: 0;
    margin: 0;
    border-top: 0;
    flex-shrink: 0;

    .notification-bell { width: auto; }
  }

  .sidebar__item {
    position: relative;
    flex: 0 0 auto;
    justify-content: center;
    width: 2.75rem;
    height: 2.75rem;
    padding: 0;
    margin: 0;
    gap: 0;
  }
  .sidebar__item--active { box-shadow: none; }
  .sidebar__item > span:not(.notification-bell__badge) { @include visually-hidden-label; }
  .sidebar__user { width: auto; padding: var(--space-1); }
}
```

- [ ] **Step 5: Header**

In `_header.scss` Responsive-sectie, onderaan:

```scss
@include below($bp-sm) {
  .app-header { padding: 0 var(--space-3); gap: var(--space-2); }
  .app-header__actions { gap: var(--space-1); }
  .app-header__icon-group { gap: 0; padding-right: 0; margin-right: 0; border-right: 0; }
  .app-header__search-input { padding-right: var(--space-3); }
}
```

- [ ] **Step 6: Tests, lint, build**

Run: `npm test && npm run lint && npm run build`
Expected: alles groen.

- [ ] **Step 7: Handmatige check (blokkerend)**

`npm run dev`, DevTools op 390px, ingelogd:
- Org-switcher-icoon in de balk → dropdown opent volledig in beeld.
- Avatar in de balk → gebruikersmenu (Instellingen, Uitloggen) volledig in beeld.
- Bel → meldingen-popover volledig in beeld.

Valt een dropdown buiten beeld: **stop**, niets aan `.tsx` veranderen, meld het met een screenshot.

- [ ] **Step 8: Commit**

```bash
git add src/styles
git commit -m "style: mobiel - sidebar als vaste balk onderin

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: sm (< 768): tickets-overzicht en tabel → kaarten

**Files:**
- Modify: `src/styles/components/_ticket-list.scss` (Responsive-sectie)
- Test: `pages.contract.test.ts`

**Interfaces:**
- Consumes: `below`, `$bp-sm` (Task 1); `SM` (Task 1).

- [ ] **Step 1: Falende tests**

Toevoegen aan `pages.contract.test.ts`:

```ts
import { SM } from "./cssContract";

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
```

- [ ] **Step 2: Draai — moet falen**

Run: `npx vitest run src/styles/__tests__/pages.contract.test.ts`
Expected: FAIL op sm-tickets.

- [ ] **Step 3: SCSS**

In `_ticket-list.scss` Responsive-sectie, onderaan:

```scss
@include below($bp-sm) {
  // --- Header + filters ---
  .tickets-page__title { font-size: var(--text-2xl); }
  .tickets-page__header { gap: var(--space-4); margin-bottom: var(--space-5); }
  .tickets-page__header-actions { flex-wrap: wrap; }
  .tickets-page__cta { margin-left: auto; }
  .ticket-filters {
    flex-wrap: nowrap;
    overflow-x: auto;
    scrollbar-width: none;
    width: 100%;
    border-radius: var(--radius-full);

    > * { flex-shrink: 0; }
  }
  .ticket-filters__search { flex: 0 0 160px; }
  .tickets-page__inbox-nav { overflow-x: auto; scrollbar-width: none; }
  .tickets-page__inbox-tab { white-space: nowrap; flex-shrink: 0; }

  // --- Tabel → kaarten (zelfde <tr>/<td>, alles blijft klikbaar) ---
  .tickets-page__table-container { background: none; border: 0; box-shadow: none; overflow: visible; }
  .ticket-table__scroll { padding: 0; overflow: visible; }
  .ticket-table,
  .ticket-table tbody { display: block; }
  .ticket-table thead { display: none; }

  .ticket-table .ticket-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-3);
    padding: var(--space-4);
    margin-bottom: var(--space-3);
    background: var(--glass-bg-light);
    border: 1px solid var(--glass-border-white);
    border-left: 4px solid var(--color-outline-variant);
    border-radius: var(--radius-2xl);
  }
  .ticket-table .ticket-row--border-critical { border-left-color: var(--color-destructive); }
  .ticket-table .ticket-row--border-high { border-left-color: var(--color-tertiary); }
  .ticket-table .ticket-row--border-normal { border-left-color: var(--color-primary); }
  .ticket-table .ticket-row--unread { background: color-mix(in srgb, var(--color-primary) 4%, var(--glass-bg-light)); }
  .ticket-table .ticket-row--selected { background: color-mix(in srgb, var(--color-primary) 8%, var(--glass-bg-light)); }
  .ticket-table .ticket-row:hover { background: var(--color-cell-hover); }

  .ticket-table .ticket-row .ticket-row__cell {
    display: block;
    padding: 0;
    min-width: 0;
    background: none;
    border: 0;
    border-radius: 0;
  }
  // Volgorde: checkbox, #, bijgewerkt, verwijderen / onderwerp / status, prioriteit, toegewezen
  .ticket-table .ticket-row .ticket-row__cell:nth-child(1) { order: 1; }
  .ticket-table .ticket-row .ticket-row__cell:nth-child(2) { order: 2; }
  .ticket-table .ticket-row .ticket-row__cell:nth-child(7) { order: 3; display: block; margin-left: auto; }
  .ticket-table .ticket-row .ticket-row__cell:nth-child(8) { order: 4; }
  .ticket-table .ticket-row .ticket-row__cell:nth-child(3) { order: 5; flex: 1 1 100%; max-width: none; }
  .ticket-table .ticket-row .ticket-row__cell:nth-child(4) { order: 6; }
  .ticket-table .ticket-row .ticket-row__cell:nth-child(5) { order: 7; }
  .ticket-table .ticket-row .ticket-row__cell:nth-child(6) { order: 8; margin-left: auto; }

  .ticket-row__subject {
    white-space: normal;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }
  .ticket-row__assignee-name {
    max-width: 9rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tickets-page__pagination { flex-direction: column; gap: var(--space-3); padding: var(--space-4) 0; }
}
```

- [ ] **Step 4: Tests, lint, build**

Run: `npm test && npm run lint && npm run build`
Expected: alles groen.

- [ ] **Step 5: Handmatige check**

Op 390px: rij openen door op de kaart te tikken; checkbox aanvinken opent het ticket **niet** en toont `BulkActionBar`; verwijderknop toont de bevestigingsdialog; geen horizontale paginascroll met een lang onderwerp.

- [ ] **Step 6: Commit**

```bash
git add src/styles
git commit -m "style: mobiel - ticketlijst als kaarten

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: sm (< 768): ticketdetail en dashboard

**Files:**
- Modify: Responsive-secties in `_ticket-detail.scss`, `_dashboard.scss`
- Test: `pages.contract.test.ts`

**Interfaces:**
- Consumes: `below`, `$bp-sm` (Task 1); `SM` (Task 1).

- [ ] **Step 1: Falende tests**

Toevoegen aan `pages.contract.test.ts`:

```ts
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
```

Let op: sass compileert `1 / -1` naar `1/-1`. Komt de waarde anders uit, gebruik in de assertion de exacte gecompileerde vorm.

- [ ] **Step 2: Draai — moet falen**

Run: `npx vitest run src/styles/__tests__/pages.contract.test.ts`
Expected: FAIL.

- [ ] **Step 3: SCSS**

In `_ticket-detail.scss` Responsive-sectie, onderaan:

```scss
@include below($bp-sm) {
  .ticket-detail__header { margin-bottom: var(--space-5); gap: var(--space-2); }
  .ticket-detail__subject { font-size: var(--text-xl); }
  .ticket-detail .tabs-list--line {
    overflow-x: auto;
    scrollbar-width: none;
    flex-wrap: nowrap;
  }
  .ticket-detail .tabs-trigger { white-space: nowrap; }
  .ticket-detail__submit-row { flex-wrap: wrap; }
  .ticket-detail .email-message__header { flex-wrap: wrap; }
}
```

In `_dashboard.scss` Responsive-sectie, onderaan:

```scss
@include below($bp-sm) {
  .dash__grid { grid-template-columns: minmax(0, 1fr); gap: var(--space-4); }
  .dash__cell--4,
  .dash__cell--8,
  .dash__cell--12 { grid-column: 1 / -1; }
  .dash__card { padding: var(--space-4); }
  .dash__card-header { flex-wrap: wrap; gap: var(--space-2); }
  .dash__chart-wrap { min-height: 220px; }
  .dash-activity__item { flex-wrap: wrap; }
  .dash-activity__meta { width: 100%; padding-left: 3.25rem; }
}
```

- [ ] **Step 4: Tests, lint, build**

Run: `npm test && npm run lint && npm run build`
Expected: alles groen.

- [ ] **Step 5: Commit**

```bash
git add src/styles
git commit -m "style: mobiel - ticketdetail en dashboard

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Eindverificatie

**Files:** geen wijzigingen (tenzij een check faalt; dan eerst melden).

- [ ] **Step 1: Bewijs dat alleen SCSS en tests veranderd zijn**

Run: `git diff --stat master -- src | grep -v "\.scss\|__tests__"`
Expected: geen output.

- [ ] **Step 2: Volledige suite**

Run: `npm test && npm run lint && npm run build`
Expected: alles groen.

- [ ] **Step 3: Toegankelijkheid**

Run (met `npm run dev` actief): `npm run test:a11y`
Expected: geen nieuwe fouten t.o.v. `master`.

- [ ] **Step 4: Handmatige regressielijst (spec §7) op 1440 / 1100 / 800 / 390px**

Afvinken in de echte app:
- Org wisselen, gebruikersmenu, meldingen-popover (ook vanuit de balk onderin)
- GlobalSearch: typen, dropdown, ↑↓/Enter/Esc, `⌘K`
- Tickets: inbox-tabs, alle filters, opgeslagen weergaven, rij openen, checkbox (opent niet), bulkacties, samenvoegen, verwijderen, export, geschiedenis, nieuw ticket, paginering
- Ticketdetail: terug, Trello, tabs, thread in-/uitklappen + acties, antwoord/notitie, sjabloon, versturen, alle Details-velden, medewerkers, tags
- Dashboard: alle kaarten en grafieken, "Alle bekijken"
- Contacten, CRM, Admin, Integraties, Instellingen: geen overlap met header of balk onderin; admin-nav sticky op juiste hoogte

- [ ] **Step 5: Rapporteer**

Meld per breedte wat is gecontroleerd en wat (eventueel) niet werkt, met screenshots van afwijkingen.
