# Responsive layout + visuele refresh — design

- **Datum:** 2026-10-06
- **Branch:** `mobile-friendly-velo`
- **Mockup:** https://claude.ai/artifact/ARb5Ep4DJbqVCmDUPhyjCH (versie 5)
- **Status:** ter review

## 1. Doel

De app moet logisch meeschalen van desktop tot telefoon. Bij het verkleinen van het scherm mag niets verspringen, overlappen of horizontaal scrollen. Tegelijk krijgt de app een rustigere, modernere uitstraling (zie mockup).

**Harde eis: alle bestaande functionaliteit blijft werken.** Er wordt geen bestaande logica (hooks, queries, mutations, realtime, handlers, routing) herschreven. Elke functie die nu bereikbaar is, blijft op elke schermbreedte bereikbaar.

## 2. Scope

### In scope (deze iteratie)
1. **App-shell** (`(authenticated)/layout.tsx`, `Sidebar`, `Header`, `GlobalSearch`): responsive gedrag + refresh. Dit raakt alle ingelogde pagina's.
2. **Tickets-overzicht** (`tickets/page.tsx`, `TicketFilters`, `TicketList`, badges): responsive + refresh.
3. **Ticketdetail** (`tickets/[id]/page.tsx`, `EmailThread(Message)`, `RichTextEditor`): responsive + refresh.
4. **Dashboard** (`dashboard/page.tsx`): responsive + refresh.
5. **Globale tokens** (`_tokens.scss`): nieuwe refresh-tokens.

### Buiten scope (latere iteratie)
- Contacten, CRM, Admin, Integraties, Instellingen, auth-pagina's krijgen in deze iteratie **geen** eigen refresh. Ze krijgen wel de nieuwe app-shell. Ze mogen daardoor niet kapotgaan: dat wordt handmatig gecontroleerd (zie §8).
- Dark mode.
- Nieuwe features.

## 3. Aanpak: drie lagen, minimale markup-wijzigingen

| Laag | Wat | Raakt logica? |
|---|---|---|
| **A. Tokens** | Nieuwe tokens in `_tokens.scss` (`--canvas`, `--panel`, `--hairline`, `--hairline-strong`, `--ink`, `--ink-2`, `--ink-3`, `--hover`, `--r-sm/md/lg`, `--ring`, `--lift`) en breakpoint-mixins in `_mixins.scss`. | Nee |
| **B. Refresh** | Bestaande component-SCSS aanpassen aan de nieuwe stijl. Classnames blijven gelijk. | Nee |
| **C. Responsive** | Media queries per component-SCSS via de mixins. Header in de layout-flow i.p.v. `position: fixed`. | Nee, behalve de nieuwe onderdelen in §5 |

Regel: **een bestaande className, prop, `data-*`-attribuut of event handler wordt niet hernoemd of verwijderd.** Nieuwe classes worden alleen toegevoegd.

### Breakpoints

```scss
// _mixins.scss
$bp-sm: 768px;   // < 768  = mobiel
$bp-md: 1024px;  // 768–1023 = tablet
$bp-lg: 1280px;  // 1024–1279 = kleine laptop, ≥ 1280 = desktop
@mixin below($bp) { @media (max-width: $bp - 1px) { @content; } }
@mixin between($min, $max) { @media (min-width: $min) and (max-width: $max - 1px) { @content; } }
```

| Breedte | Sidebar | Header | Content-padding |
|---|---|---|---|
| ≥ 1280 | volledig, 320px (zoals nu) | zoekbalk links, max 640px | 28px / 32px |
| 1024–1279 | 256px | idem | 32px |
| 768–1023 | icon-rail (bestaande `--collapsed`-regels, 80px) | `⌘K`-hint verborgen | 24px |
| < 768 | drawer (off-canvas) + menu-knop + bottom-nav | 12px padding | 16px |

### Afwijkingen t.o.v. mockup v5 (spec is leidend)
De mockup verborg een paar onderdelen op kleine schermen. Om alle functionaliteit te behouden wijkt de implementatie daarvan af:
- Checkbox en verwijderknop blijven zichtbaar op tablet en mobiel (mockup: verborgen).
- App-menu- en avatar-knop in de header blijven zichtbaar op mobiel (mockup: verborgen).
- Naam van de toegewezen agent blijft zichtbaar op mobiel, afgekapt (mockup: alleen avatar).

## 4. Gedrag per onderdeel

### 4.1 App-shell
- `.app-shell`: `grid-template-columns: var(--sidebar-width) minmax(0, 1fr)` (voorkomt horizontaal overlopen door lange content).
- `.app-header`: van `position: fixed; left: var(--sidebar-width)` naar `position: relative` in de flex-kolom van `.app-shell__main`. `.app-shell__banner` verliest `margin-top: var(--header-height)`.
- **Zoekbalk** (`.app-header__search-wrapper`): van `fixed` + gecentreerd op de viewport naar `flex: 1; max-width: 640px; min-width: 0`, links uitgelijnd. De dropdown (`.app-header__search-dropdown`) staat al `absolute` t.o.v. `.app-header__search` en blijft dus correct.
- **Refresh:** canvas-achtergrond, content als ingezet wit paneel (margin 8px, radius 12px). Op mobiel geen inzet.
- **Sidebar op < 768:** `position: fixed`, `translateX(-100%)`, schuift in bij open. Backdrop sluit hem. In de drawer is de sidebar volledig (labels zichtbaar).

### 4.2 Header
- Alle huidige knoppen (bel, app-menu, avatar) blijven op elke breedte zichtbaar. (Feit: deze drie knoppen hebben nu geen handler; ze blijven precies zoals ze zijn.)
- Nieuw: menu-knop links, alleen zichtbaar < 768.

### 4.3 Tickets-overzicht
- Header: actions wrappen; filters worden op < 768 een horizontaal scrollbare rij. Alle filters (wachtrij, zoeken, toegewezen, status, prioriteit, weergaven, opslaan), geschiedenis, export en "Nieuw ticket" blijven bereikbaar.
- Inbox-tabs: horizontaal scrollbaar op < 768.
- Tabel (≥ 1024): platte rijen met hairlines. Prioriteit `high`/`critical` als 3px lijn links.
- **Verwijderknop:** op desktop subtiel tot hover, maar **altijd** zichtbaar bij `:focus-visible` en op touch-apparaten (`@media (hover: none)`).
- Tablet (768–1023): kolom "Bijgewerkt" verborgen; toegewezen toont alleen avatar. **Checkbox- en actiekolom blijven zichtbaar.**
- Mobiel (< 768): elke `<tr>` wordt via CSS grid een kaart. **Checkbox en verwijderknop blijven in de kaart zichtbaar**, zodat bulkselectie (`BulkActionBar`, samenvoegen) en verwijderen werken. Klik op de kaart opent het ticket (bestaande `handleRowClick`, die de checkbox al uitzondert).
- Paginering: stapelt op mobiel.
- Lege states en skeletons: ongewijzigd in gedrag, alleen stijl.

### 4.4 Ticketdetail
- ≥ 1280: `1fr 380px`; 1024–1279: `1fr 320px`; < 1024: één kolom met de Details-kaart bovenaan.
- **Details-kaart inklapbaar < 1024**: standaard open op tablet, dicht op mobiel, op desktop altijd open en niet inklapbaar. Inklappen verbergt alleen visueel; alle velden (status, prioriteit, type, categorie, kanaal, aanvrager, inbox, data) blijven gemount zodat hun state/handlers ongemoeid blijven.
- Tabs scrollen horizontaal op mobiel. De verzendrij (sjabloon + versturen) is sticky onderin de composer op mobiel.
- Trello-knop: op mobiel alleen icoon (label in `<span>`, blijft als `aria-label` beschikbaar).
- E-mailthread: één lijst met hairlines; interne notities amber. In-/uitklappen, acties-menu, Trello-actie en verwijderen werken zoals nu.
- `AgentPresenceBanner`, live regions, `ReplySuggestions`, `TicketNotepad`, `AutomationLogTab`, collaborative editing (Yjs): geen wijziging behalve stijl.

### 4.5 Dashboard
- Bugfix: `auto-rows` → `grid-auto-rows` (is nu een ongeldige CSS-eigenschap).
- ≥ 1280: huidige 12-koloms bento. 1024–1279 en 768–1023: `--8` volle breedte, `--4` half, `grid-auto-flow: dense`, geen `row-span`. < 768: één kolom.
- Mijn Prestaties: grafiek onder KPI's vanaf < 1024.
- Recharts blijft; alleen kleuren/raster rustiger (via props die nu al bestaan: `stroke`, `fill`).

### 4.6 Overige pagina's
- `_admin.scss:50` gebruikt `top: calc(var(--header-height) + var(--space-6))` voor een sticky element. Door de header-wijziging wordt dat `top: var(--space-6)`.

## 5. Nieuwe code (de enige logica-toevoegingen)

| Onderdeel | Bestand | Verantwoordelijkheid |
|---|---|---|
| `MobileNavProvider` + `useMobileNav()` | `src/contexts/MobileNavContext.tsx` | `isOpen`, `open()`, `close()`, `toggle()`. Sluit automatisch bij `pathname`-wijziging en bij `Escape`. |
| Menu-knop | `Header.tsx` | `<button class="app-header__menu-btn" aria-label="Menu openen" aria-expanded aria-controls="app-sidebar">` roept `open()` aan. |
| Sidebar-drawer | `Sidebar.tsx` | Krijgt `id="app-sidebar"` en class `sidebar--open` bij `isOpen`. Bestaande inhoud ongewijzigd. |
| Backdrop | `layout.tsx` | `<div class="sidebar-backdrop" aria-hidden>` sluit bij klik. |
| `BottomNav` | `src/components/layout/BottomNav.tsx` | Hergebruikt `NAV_LINKS` (verhuist naar `src/components/layout/navLinks.ts`) voor Dashboard, Tickets, Contacten, CRM + "Meer" (opent drawer). Actieve link via dezelfde `match()`. |
| `CollapsibleCard` | `src/components/tickets/CollapsibleCard.tsx` | Kop + inklapknop (`aria-expanded`, `aria-controls`); `defaultOpen` per breakpoint via `matchMedia`; op ≥ 1024 altijd open. Children blijven altijd gemount (`hidden` op de body). |
| `useMediaQuery` | `src/hooks/useMediaQuery.ts` | SSR-veilig (`false` op de server), luistert naar `change`. |

`NAV_LINKS` verplaatsen is een pure verhuizing: dezelfde array, dezelfde `match()`-functies, `Sidebar` importeert hem.

## 6. Functionaliteit die behouden moet blijven (regressielijst)

Deze lijst is het contract. Elk item wordt óf door een test gedekt (T), óf handmatig gecontroleerd (H) op 1440 / 1100 / 800 / 390px.

**App-shell**
- [ ] Redirect naar `/login` zonder user; skeleton tijdens laden (T)
- [ ] Organisatie wisselen via org-switcher (H)
- [ ] Alle nav-links + actieve state, Admin alleen voor admins (T)
- [ ] `NotificationBell`: teller, popover, markeren als gelezen (H)
- [ ] Gebruikersmenu: Instellingen, Uitloggen + toast (H)
- [ ] `NotificationNudge`-banner (H)
- [ ] GlobalSearch: typen, dropdown, toetsenbord (↑↓ Enter Esc), `⌘K`/`Ctrl+K`, resultaten tickets/contacten/gebruikers (H)
- [ ] Skip-link "Sla navigatie over" (H)

**Tickets-overzicht**
- [ ] Inbox-tabs incl. "Mijn tickets" / "Alle tickets" + tellers (H)
- [ ] Filters: wachtrij-toggle, zoeken, toegewezen, status, prioriteit, opgeslagen weergaven (toepassen/hernoemen/verwijderen/standaard/delen), weergave opslaan (H)
- [ ] Rij-klik opent ticket; checkbox-klik opent níet (T)
- [ ] Selecteren, alles selecteren, `BulkActionBar` (status, prioriteit, toewijzen, tags, samenvoegen) (T voor zichtbaarheid/handlers, H voor flow)
- [ ] Verwijderen met bevestiging (T)
- [ ] Export, bewerkingsgeschiedenis + ongedaan maken (H)
- [ ] Nieuw ticket (sheet), paginering (H)
- [ ] Realtime updates via Echo (H)
- [ ] Ongelezen-markering (T)

**Ticketdetail**
- [ ] Terug-knop (incl. fix uit 531f9bf: terug na openen via e-mail) (H)
- [ ] Trello-modal (H)
- [ ] Tabs: thread / notitieblok / automatisering (H)
- [ ] E-mailthread in-/uitklappen, acties, verwijderen (H)
- [ ] Antwoord + interne notitie, sjablonen, handtekening, versturen, AI-suggesties, collaborative editing (H)
- [ ] Alle Details-velden wijzigen + AI-badges (H); velden blijven gemount bij inklappen (T)
- [ ] Toewijzen (incl. toast uit 6f7da95), tags (H)
- [ ] Presence-banner en live regions (H)

**Dashboard**
- [ ] Alle kaarten, grafieken, "Alle bekijken", "Agents beheren" (H)

## 7. TDD-strategie

Volgorde per taak: **eerst een falende test (rood), dan minimale code (groen), dan refactor.** Geen productiecode zonder voorafgaande falende test, behalve pure stijlwijzigingen die onder de CSS-contracttests vallen.

### 7.1 Karakteriseringstests (vóór elke wijziging)
Leggen het huidige gedrag vast, zodat een regressie direct faalt. Deze moeten groen zijn op de huidige code:
- `Sidebar`: rendert alle `NAV_LINKS`, actieve class op basis van `pathname`, Admin-link alleen bij `isAdmin`.
- `Header`: rendert zoekveld, bel, app-menu, avatar.
- `TicketList`: rendert checkbox en verwijderknop per rij; rij-klik roept `onSelect` aan; checkbox-klik niet; `onDelete` wordt aangeroepen; `ticket-row--unread` bij `!is_read`; lege states (gefilterd / mijn wachtrij / leeg).

Mocks volgens bestaand patroon (`vi.mock`, zie `DealCard.test.tsx`): `next/navigation`, `AuthContext`, `OrganizationContext`.

### 7.2 Gedragstests voor nieuwe code
- `useMediaQuery`: geeft de match terug en reageert op `change`.
- `MobileNavProvider`: open/close/toggle; sluit bij `pathname`-wijziging; sluit bij `Escape`.
- `Header`: menu-knop heeft `aria-expanded` en opent de drawer.
- `Sidebar`: krijgt `sidebar--open` en `id="app-sidebar"`.
- `BottomNav`: rendert links, actieve state via `match()`, "Meer" opent de drawer.
- `CollapsibleCard`: toggle, `aria-expanded`, children blijven gemount, op desktop niet inklapbaar.

### 7.3 CSS-contracttests
jsdom rendert geen layout, dus de belangrijkste CSS-afspraken worden getest op de gecompileerde CSS (`sass.compile` + `postcss.parse`, beide al dependencies):
- `.app-header` heeft geen `position: fixed`.
- `.app-shell__banner` heeft geen `margin-top: var(--header-height)`.
- Er bestaan media queries voor 767px, 1023px en 1279px.
- Binnen `max-width: 767px` wordt `.ticket-row__cell--checkbox` en `.ticket-row__cell--actions` **niet** verborgen.
- `.dash__grid` gebruikt `grid-auto-rows`, niet `auto-rows`.
- `_admin.scss` sticky `top` gebruikt geen `--header-height` meer.

### 7.4 Verificatie na elke taak
`npm test` (alle 40 bestaande + nieuwe tests groen), `npm run lint`, `npm run build`. Aan het eind: `npm run test:a11y` en de handmatige regressielijst (§6) op vier breedtes.

## 8. Risico's

| Risico | Mitigatie |
|---|---|
| Header uit `fixed` verschuift elementen die op `--header-height` rekenen | Alle gebruikers gevonden (`_layout.scss`, `_header.scss`, `_admin.scss`); contracttest |
| Portals (dropdown/popover/select/dialog/sheet) afgesneden door `overflow: hidden` op het paneel | Base UI rendert portals naar `body`; handmatig controleren |
| Overige pagina's (CRM-pipeline, contacten-tabel, admin) lopen over op smalle schermen | `minmax(0, 1fr)` op de shell; handmatige controle; eigen refresh volgt later |
| `matchMedia` in SSR / tests | `useMediaQuery` SSR-veilig; in tests gemockt |
| Body-scroll achter open drawer op iOS | `overflow: hidden` op `.app-shell__content` zolang drawer open is |

## 9. Volgorde van uitvoering (globaal; het plan detailleert)
1. Karakteriseringstests (groen op huidige code).
2. Breakpoint-mixins + tokens + CSS-contracttest-harnas.
3. App-shell: header in de flow, zoekbalk, grid-fix, admin-sticky.
4. `useMediaQuery`, `MobileNavProvider`, menu-knop, drawer, backdrop, `BottomNav`.
5. Refresh app-shell (sidebar, header).
6. Tickets-overzicht: refresh + responsive (tabel → kaarten).
7. Ticketdetail: refresh + responsive + `CollapsibleCard`.
8. Dashboard: bugfix + refresh + responsive.
9. Volledige verificatie (§7.4) en handmatige regressielijst (§6).
