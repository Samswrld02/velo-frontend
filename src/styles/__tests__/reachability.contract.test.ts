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
