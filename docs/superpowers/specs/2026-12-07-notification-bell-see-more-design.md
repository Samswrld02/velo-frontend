# Notification bell: fixed layout + "Meer laden"

Date: 2026-12-07 · Branch: `fix/notification-bell-overflow`

## Intent

When a user has many notifications, the bell's popover grows taller than the
screen and breaks the layout ("jumps out"). Fix that, and show the list in
steps with a "Meer laden" (see more) button. Loading more must never break
the layout either.

## Cause of the bug

- `.notification-popover__scroll` sets `max-height: 400px` on the ScrollArea
  **root**. The inner `.scroll-area__viewport` has `height: 100%`, which does
  not resolve against a `max-height`, and nothing clips overflow. The list
  therefore grows to its full content height, and the popover grows with it.
- The bell lives in the sidebar footer (bottom of the screen), so a tall
  popover runs off-screen or flips position.
- On small screens the fixed `width: 380px` can be wider than the viewport.

## Goals

1. The popover never grows taller than the available screen space, whatever
   the number of notifications.
2. The list scrolls inside the popover.
3. Show the first 10 notifications; "Meer laden" reveals 10 more per click.
4. Clicking "Meer laden" never changes the popover's size or position.
5. The popover fits on mobile widths.

## Non-goals

- Backend pagination. The backend keeps returning the newest 50
  notifications plus `unread_count`; "Meer laden" only reveals more of those.
- Reaching notifications older than the newest 50.
- Infinite scroll.

## Anti-goals

- Any state where the popover is taller than the viewport or overlaps the
  page layout.
- The "Meer laden" button moving around or disappearing under scroll.

## Approaches

| Approach | Trade-off | Decision |
|---|---|---|
| A. Frontend reveal: slice the 50 already loaded | Small, one repo, easy to explain; oldest >50 unreachable | **Chosen** (by Sam) |
| B. Backend paging (`page`/cursor) | Everything reachable; two repos, backend tests, harder optimistic updates | Dropped |
| C. Infinite scroll | Harder to test and explain than a button | Dropped |

## Design

### Layout (SCSS, `_notifications.scss`)

- `.notification-popover`: a flex column with
  `max-height: min(32rem, var(--available-height))` (Base UI sets
  `--available-height` on the positioner/popup) and
  `width: min(380px, calc(100vw - 2 * var(--space-4)))`.
- Header and footer do not shrink (`flex-shrink: 0`).
- `.notification-popover__scroll`: `flex: 1 1 auto; min-height: 0;` so it takes
  the remaining height and no more.
- The viewport inside the scroll area actually scrolls:
  `.notification-popover__scroll .scroll-area__viewport { max-height: inherit / 100%; overflow-y: auto; }`
  (exact rule left to the builder; requirement: the viewport, not the root, is
  bounded and scrolls).

### "Meer laden" (component, `NotificationBell.tsx`)

- `const PAGE_SIZE = 10;` and `const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);`
- Render `notifications.slice(0, visibleCount)`.
- `hasMore = notifications.length > visibleCount`.
- A footer **below** the ScrollArea (`.notification-popover__footer`), not
  inside the list, holds a `<button type="button">Meer laden</button>`, shown
  only when `hasMore`. Click → `setVisibleCount((c) => c + PAGE_SIZE)`.
- While `hasMore` is true the popover gets the modifier
  `.notification-popover--paged`, which sets a fixed
  `height: min(32rem, var(--available-height))`. A click on "Meer laden" can
  therefore never change the popover's size, even with short items.
- After a click the scroll position stays where it is (decided by Sam); new
  items appear below and the user scrolls to them.
- Closing the popover (`onOpenChange(false)`) resets `visibleCount` to
  `PAGE_SIZE`.
- Mark-read, mark-all-read and delete behave as today. Deleting a visible item
  lets the next one move up into view (natural result of slicing).

## Tests (written first)

Component test: `src/components/notifications/__tests__/NotificationBell.test.tsx`
(mock `getNotifications`, `@/lib/echo`, org/auth contexts, router):

- 25 notifications → 10 items visible and "Meer laden" shown.
- Click → 20 visible; click → 25 visible and the button is gone.
- 10 or fewer → no button.
- The button is not inside the scroll area (it sits in the footer).
- While there is more to show, the popover has `notification-popover--paged`;
  once everything is shown, it does not.
- Close and reopen → back to 10.

CSS contract test (style of `src/styles/__tests__/layout.contract.test.ts`,
using `cssContract` helpers):

- `.notification-popover` has a `max-height` that uses `--available-height`.
- `.notification-popover` width uses `min(` with `100vw`.
- `.notification-popover__scroll` has `min-height: 0`.
- The scroll viewport inside the popover has `overflow-y: auto`.
- `.notification-popover--paged` has a fixed `height` using `--available-height`.

jsdom cannot measure layout, so the "does not break" guarantee is checked with
the CSS contracts plus a manual check in the browser (desktop sidebar and
mobile width, 50 notifications, click "Meer laden" until done).

## Left to the builder

- Exact selector for the viewport rule and the 32rem cap value.
- Footer styling, in line with `__header`.
