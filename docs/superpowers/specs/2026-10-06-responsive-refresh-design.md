# Mobile responsive layout (alleen CSS) — design

- **Datum:** 2026-10-06
- **Branch:** `mobile-friendly-velo`
- **Mockup:** https://claude.ai/artifact/ARb5Ep4DJbqVCmDUPhyjCH (versie 6)
- **Status:** ter review
- **Vervangt:** eerdere versie van deze spec (refresh + nieuwe componenten). Die aanpak is verworpen.

## 1. Doel

De app moet logisch meeschalen van desktop tot telefoon: niets verspringt, overlapt of scrollt horizontaal. De **huidige styling blijft**: geen visuele refresh.

## 2. Harde eisen

1. **Alleen SCSS-wijzigingen.** Geen enkel `.tsx`/`.ts`-bestand onder `src/` verandert (testbestanden uitgezonderd).
2. **Alle functionaliteit blijft werken en bereikbaar** op elke breedte. Niets dat nu klikbaar is, wordt met `display: none` onbereikbaar gemaakt.
3. **Desktop (≥ 1280px) ziet er hetzelfde uit als nu**, met twee bewuste uitzonderingen: de header staat in de flow i.p.v. `position: fixed`, en de zoekbalk is links uitgelijnd en krimpt mee (max 640px).
4. Tekstlabels die op smalle schermen verdwijnen, worden **visueel verborgen** (blijven voor screenreaders), niet `display: none`.

## 3. Scope

**In scope:** app-shell (sidebar, header, zoekbalk), tickets-overzicht, ticketdetail, dashboard, plus het sticky element in admin dat op `--header-height` rekent.

**Buiten scope:** responsive maken van Contacten, CRM, Admin-inhoud, Integraties, Instellingen, auth-pagina's. Die krijgen de nieuwe shell en mogen daardoor niet kapotgaan (handmatige controle, §7).

## 4. Breakpoints

In `_mixins.scss`:

```scss
$bp-sm: 768px;
$bp-md: 1024px;
$bp-lg: 1280px;

@mixin below($bp) { @media (max-width: $bp - 1px) { @content; } }
@mixin between($min, $max) { @media (min-width: $min) and (max-width: $max - 1px) { @content; } }
@mixin visually-hidden-label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
```

`_layout.scss` krijgt `@use "mixins" as *;` (heeft dat nu nog niet).

## 5. Gedrag per breedte

### 5.1 Basis (alle breedtes)
| Bestand | Wijziging |
|---|---|
| `_layout.scss` | `.app-shell`: `grid-template-columns: var(--sidebar-width) minmax(0, 1fr)` (ook `&--collapsed`). `.app-shell__main`: `min-width: 0`. `.app-shell__banner`: `margin-top` weg. |
| `_header.scss` | `.app-header`: `position: fixed; top; left; right` → `position: relative; flex-shrink: 0`. `&__search-wrapper`: van `fixed` + `left: 50%; transform` → `position: static; flex: 1 1 auto; min-width: 0; max-width: 640px`. `&__search`: `width: 640px` → `width: 100%`. |
| `_admin.scss:50` | `.admin-nav` `top: calc(var(--header-height) + var(--space-6))` → `top: var(--space-6)`. |
| `_dashboard.scss:40` | Bugfix: `auto-rows` (ongeldig) → `grid-auto-rows`. |

De zoek-dropdown (`.app-header__search-dropdown`) staat al `absolute` t.o.v. `.app-header__search` en blijft correct.

### 5.2 lg: < 1280
- `--sidebar-width: 256px`; content-padding `var(--space-8)`.
- Ticketdetail: `grid-template-columns: minmax(0, 1fr) 320px`.
- Dashboard: `.dash__cell--8` volle breedte, `.dash__cell--4` half, `--row-2` vervalt, `grid-auto-flow: row dense`; grafiek `min-height: 280px`.

### 5.3 md: 768–1023
- Sidebar als icon-rail: `--sidebar-width: var(--sidebar-collapsed-width)` (80px). Zelfde regels als bestaande `.sidebar--collapsed`, maar labels via `visually-hidden-label`. Nieuwe `between($bp-sm, $bp-md)`-blok in `_sidebar.scss`; de collapsed-regels worden een mixin `sidebar-rail` die beide gebruiken.
- Content-padding `var(--space-6)`; header-padding `0 var(--space-6)`; `⌘K`-hint verborgen.
- Ticketfilters wrappen; zoekveld `flex: 1 1 180px`.
- Tabel: alleen kolom 7 ("Bijgewerkt") verborgen. **Checkbox- en actiekolom blijven.**
- Ticketdetail: één kolom; sidebar-kaarten (Details, Medewerkers, Tags) onder de thread.
- Dashboard: Mijn Prestaties-grafiek onder de KPI's.

### 5.4 sm: < 768
- **Sidebar wordt vaste balk onderin** (`position: fixed; bottom: 0; height: 64px + safe-area`; `flex-direction: row`). Org-switcher (icoon), alle nav-links incl. Admin, `NotificationBell` en gebruikersmenu blijven als iconen. Labels visueel verborgen. Horizontaal scrollbaar als het niet past. `.app-shell__main` krijgt `padding-bottom` gelijk aan de balkhoogte.
- `.app-shell__skel-sidebar` verborgen (skeleton).
- Header: padding `0 var(--space-3)`; alle knoppen blijven zichtbaar; icon-group zonder scheidingslijn.
- Tickets: header-actions wrappen; filters en inbox-tabs horizontaal scrollbaar; `Nieuw ticket` rechts.
- **Tabel → kaarten** (zelfde `<tr>`/`<td>`): `table`/`tbody` `display: block`, `thead` verborgen, `tr` `display: flex; flex-wrap: wrap` met prioriteitsrand links. Volgorde via `order`: checkbox, #nummer, bijgewerkt (rechts), verwijderen, onderwerp (volle breedte, 2 regels), status, prioriteit, toegewezen (rechts). **Checkbox en verwijderknop blijven zichtbaar.**
- Paginering stapelt.
- Ticketdetail: kleinere titel, tabs horizontaal scrollbaar, submit-rij en e-mailheader wrappen.
- Dashboard: één kolom; activiteit-tijd onder de tekst.

## 6. Teststrategie (TDD)

Omdat alleen CSS verandert, wordt het gedrag vastgelegd met **CSS-contracttests** op de gecompileerde CSS. Per wijziging eerst de test (rood), dan de SCSS (groen).

**Harnas:** `src/styles/__tests__/cssContract.ts`
- `sass.compile("src/styles/globals.scss")` → `postcss.parse` (beide al dependencies).
- `decls(selector, media?)`: alle declaraties voor een selector, optioneel binnen een media query.
- Testbestanden draaien met `// @vitest-environment node`.

**Contracten (minimaal):**
- `.app-header` heeft geen `position: fixed`; `.app-shell__banner` geen `margin-top`.
- `.app-header__search-wrapper` niet `fixed`, `max-width: 640px`; `.app-header__search` `width: 100%`.
- `.app-shell` `grid-template-columns` bevat `minmax(0, 1fr)`.
- `.admin-nav` `top` bevat geen `--header-height`.
- `.dash__grid` heeft `grid-auto-rows`, geen `auto-rows`.
- Media queries `(max-width: 1279px)`, `(max-width: 1023px)`, `(max-width: 767px)` en `(min-width: 768px) and (max-width: 1023px)` bestaan.
- Binnen `(max-width: 767px)`: `.sidebar` `position: fixed` en `bottom: 0`; `.ticket-table thead` `display: none`.
- **Bereikbaarheid:** in geen enkele media query krijgen `.ticket-row__cell--checkbox`, `.ticket-row__cell--actions`, `.sidebar__item`, `.sidebar__user`, `.sidebar__org-switcher`, `.notification-bell`, `.app-header__icon-btn`, `.app-header__avatar`, `.tickets-page__cta`, `.tickets-page__action-btn` `display: none`.
- **Labels toegankelijk:** `.sidebar__item > span:not(.notification-bell__badge)` krijgt binnen de rail- en sm-query `position: absolute` + `clip`, geen `display: none`.

**Bewijs dat logica niet veranderd is:** `git diff --stat master -- 'src/**/*.ts' 'src/**/*.tsx'` toont alleen testbestanden.

**Na elke taak:** `npm test` (40 bestaande + nieuwe tests groen), `npm run lint`, `npm run build`.

## 7. Handmatige verificatie (eind)

In de echte app op 1440 / 1100 / 800 / 390px:
- Org wisselen, gebruikersmenu (instellingen, uitloggen), meldingen-popover: openen correct, ook vanuit de balk onderin (dropdowns moeten naar boven uitklappen).
- GlobalSearch: typen, dropdown, toetsenbord, `⌘K`.
- Tickets: inbox-tabs, alle filters, opgeslagen weergaven, rij openen, checkbox (opent niet), bulkacties, samenvoegen, verwijderen, export, geschiedenis, nieuw ticket, paginering.
- Ticketdetail: terug, Trello, tabs, thread in-/uitklappen en acties, antwoord/notitie, sjabloon, versturen, alle Details-velden, medewerkers, tags.
- Dashboard: alle kaarten en grafieken, "Alle bekijken".
- Overige pagina's (Contacten, CRM, Admin, Integraties, Instellingen): geen overlap met de header of de balk onderin; admin-nav sticky op juiste hoogte.
- `npm run test:a11y`.

## 8. Risico's

| Risico | Mitigatie |
|---|---|
| Dropdowns vanuit de balk onderin (gebruikersmenu `side="right"`, org `side="bottom"`) vallen buiten beeld | Base UI positioneert met collision-detectie; handmatig controleren. Als het niet omklapt, is een CSS-oplossing niet mogelijk en melden we dat vóór we iets aan `.tsx` doen. |
| Overige pagina's lopen over op smalle schermen | `minmax(0, 1fr)` op de shell; buiten scope maar handmatig gecontroleerd |
| Fixed balk onderin overlapt content | `padding-bottom` op `.app-shell__main` |
| Ticketdetail "Details" niet inklapbaar op mobiel | Bewuste keuze (CSS-only); staat onder de thread |
