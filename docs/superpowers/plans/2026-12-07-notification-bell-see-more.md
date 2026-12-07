# Notification bell: fixed layout + "Meer laden" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The notification popover never grows past the screen, and a "Meer laden" button reveals the 50 loaded notifications 10 at a time without changing the popover's size.

**Architecture:** Pure CSS fixes the size: the popover is a flex column capped by Base UI's `--available-height`, and the scroll viewport (not the root) scrolls. `NotificationBell` keeps a `visibleCount` in state, slices the list, and renders the button in a footer outside the scroll area.

**Tech Stack:** Next.js / React, TanStack Query, Base UI popover and scroll area, SCSS, Vitest + Testing Library, `cssContract` helpers.

**Spec:** `docs/superpowers/specs/2026-12-07-notification-bell-see-more-design.md`

## Global Constraints

- Frontend only. No changes to `src/api/notifications.ts` or the backend.
- Page size: `PAGE_SIZE = 10`.
- Button text: `Meer laden`.
- Height cap: `min(32rem, var(--available-height))`.
- Width: `min(380px, calc(100vw - 2 * var(--space-4)))`.
- After a click the scroll position stays where it is (no auto-scroll).
- Tests use Dutch `it(...)` names, like the rest of the repo. Commits are small, in English, conventional, with no Claude trailer.

## Review Focus

- Deleting a notification while 20 are visible: the next item moves up and the count of visible items stays 20. Covered by slicing; test in Task 2.
- Exactly 10 notifications: no button. Test in Task 2.
- Close and reopen after clicking: back to 10. Test in Task 2.
- A new notification arrives in real time while the popover is open: the list refetches and the slice still holds. No extra code needed; manual check in Task 3.
- Narrow mobile screen: the popover fits. Contract test in Task 1, manual check in Task 3.

---

### Task 1: CSS: popover can never outgrow the screen

**Files:**
- Create: `src/styles/__tests__/notifications.contract.test.ts`
- Modify: `src/styles/components/_notifications.scss` (`.notification-popover` block)

**Interfaces:**
- Produces: CSS classes `.notification-popover--paged` and `.notification-popover__footer`, and the button class `.notification-popover__more`, used by Task 2.

- [ ] **Step 1: Write the failing contract test** (`// @vitest-environment node`, using `decls` from `./cssContract`)

```ts
describe("meldingen-popover", () => {
  it("is nooit hoger dan de vrije ruimte op het scherm", () => {
    const p = decls(".notification-popover");
    expect(p["max-height"]).toBe("min(32rem, var(--available-height))");
    expect(p.display).toBe("flex");
    expect(p["flex-direction"]).toBe("column");
  });
  it("past op een smal scherm", () => {
    expect(decls(".notification-popover").width).toBe("min(380px, calc(100vw - 2 * var(--space-4)))");
  });
  it("heeft een vaste hoogte zolang er meer te laden is", () => {
    expect(decls(".notification-popover--paged").height).toBe("min(32rem, var(--available-height))");
  });
  it("lijst neemt de resterende ruimte en scrolt zelf", () => {
    expect(decls(".notification-popover__scroll")["min-height"]).toBe("0");
    expect(decls(".notification-popover__scroll").flex).toBe("1 1 auto");
    expect(decls(".notification-popover__scroll .scroll-area__viewport")["overflow-y"]).toBe("auto");
    expect(decls(".notification-popover__scroll .scroll-area__viewport")["max-height"]).toBe("100%");
  });
  it("header en footer krimpen niet", () => {
    expect(decls(".notification-popover__header")["flex-shrink"]).toBe("0");
    expect(decls(".notification-popover__footer")["flex-shrink"]).toBe("0");
  });
});
```

- [ ] **Step 2: Run it and check that it fails**

Run: `npx vitest run src/styles/__tests__/notifications.contract.test.ts`
Expected: FAIL (max-height undefined, width `380px`, and so on).

- [ ] **Step 3: Update `_notifications.scss`**

Remove `max-height: 400px` from `&__scroll`. Add the declarations above. Then add a `&__footer` (border-top like the header's border-bottom, padding `var(--space-2) var(--space-4)`, `flex-shrink: 0`). Add a `&__more` button (full width, `font-size: var(--text-xs)`, `color: var(--color-primary)`, hover opacity like `&__mark-all`).

- [ ] **Step 4: Run all style tests and check that they pass**

Run: `npx vitest run src/styles`
Expected: PASS, including the existing layout and reachability contracts.

- [ ] **Step 5: Commit** with `fix: keep notification popover within the screen`

---

### Task 2: "Meer laden" in NotificationBell

**Files:**
- Create: `src/components/notifications/__tests__/NotificationBell.test.tsx`
- Modify: `src/components/notifications/NotificationBell.tsx`

**Interfaces:**
- Consumes: the classes from Task 1.
- Produces: `NotificationBell` with an unchanged props signature `{ className?: string }`.

- [ ] **Step 1: Write the failing tests**

Set up mocks with `vi.hoisted` and `vi.mock`, like `TwoFactorSettings.test.tsx`:
- `@/api/notifications` → `getNotifications`, `markNotificationRead`, `markAllNotificationsRead`, `deleteNotification`
- `@/lib/echo` → `{ default: null }`
- `@/contexts/OrganizationContext` → `useOrganization: () => ({ currentOrganization: { id: "org-1" } })`
- `@/contexts/AuthContext` → `useAuth: () => ({ user: { id: "user-1" } })`
- `next/navigation` → `useRouter: () => ({ push: vi.fn() })`
- `sonner`

Render inside a `QueryClientProvider` with `retry: false`. Add a helper `makeNotifications(n)` that returns `n` items with `subject: "Melding 1"` … `"Melding n"`. Open the popover with `userEvent.click(screen.getByRole("button", { name: "Meldingen" }))`, then use `findAllByText(/^Melding \d+$/)`.

Tests:
- `toont eerst 10 meldingen met een Meer laden-knop`: 25 items → 10 subjects, and the `Meer laden` button is present.
- `toont per klik 10 meldingen meer en verbergt de knop aan het eind`: click → 20; click → 25, and `queryByRole("button", { name: "Meer laden" })` is null.
- `toont geen knop bij 10 of minder meldingen`: 10 items → no button.
- `knop staat buiten de scrollbare lijst`: `button.closest(".notification-popover__scroll")` is null.
- `popover heeft een vaste hoogte zolang er meer te laden is`: `.notification-popover` has class `notification-popover--paged` at 25 items. After clicking until everything is shown, it no longer has the class.
- `begint weer bij 10 na sluiten en heropenen`: click once (20), press `{Escape}`, reopen → 10.
- `verwijderen schuift de volgende melding omhoog`: 25 items, click once (20), click the first `Melding verwijderen` → still 20 subjects visible, and `Melding 21` is now shown. Use `deleteNotification.mockResolvedValue(undefined)`. The optimistic update removes the item before the refetch.

- [ ] **Step 2: Run them and check that they fail**

Run: `npx vitest run src/components/notifications`
Expected: FAIL. All 25 are shown, and there is no `Meer laden` button. If Base UI ScrollArea throws in jsdom (for example, a missing `ResizeObserver`), stub it in the test file and note it in a comment.

- [ ] **Step 3: Implement it in `NotificationBell.tsx`**

- `const PAGE_SIZE = 10;` at module level.
- `const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);`
- `visibleNotifications = notifications.slice(0, visibleCount)` and `hasMore = notifications.length > visibleCount`.
- `<Popover onOpenChange={(open) => { if (!open) setVisibleCount(PAGE_SIZE); }}>`
- `PopoverContent className={cn("notification-popover", hasMore && "notification-popover--paged")}`
- Render `visibleNotifications` instead of `notifications`.
- After `</ScrollArea>`, when `hasMore`: `<div className="notification-popover__footer"><button type="button" className="notification-popover__more" onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}>Meer laden</button></div>`

- [ ] **Step 4: Run the full suite and check that it passes**

Run: `npm test`
Expected: PASS, all files.

- [ ] **Step 5: Run lint**

Run: `npm run lint`
Expected: no new errors in the touched files.

- [ ] **Step 6: Commit** with `feat: see more button in notification popover`

---

### Task 3: Manual check in the browser

- [ ] **Step 1:** Start `npm run dev` with an account that has 25 to 50 notifications (generate them in the backend if needed).
- [ ] **Step 2:** On a desktop screen, open the bell in the sidebar footer. The popover stays inside the screen, and the list scrolls.
- [ ] **Step 3:** Click `Meer laden` until it disappears. The popover's size and position never change, and the scroll position stays put.
- [ ] **Step 4:** At a 375px-wide screen, repeat. The popover fits within the width.
- [ ] **Step 5:** With the popover open, trigger a new notification. The list updates and the layout stays intact.
