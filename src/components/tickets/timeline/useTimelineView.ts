"use client";

import { useEffect, useState } from "react";
import {
  canCollapse,
  collapsedItems,
  countByFilter,
  filterTimeline,
  groupByDay,
  VISIBLE_AT_END,
  type TimelineFilter,
  type TimelineItem,
} from "@/lib/timeline";

/**
 * Wat de tijdlijn op dit moment laat zien: welk filter, of hij ingeklapt is en de items per dag.
 * Geen useMemo nodig: de React Compiler onthoudt deze berekeningen zelf.
 */
export function useTimelineView(items: TimelineItem[], highlightedId?: string, now?: Date) {
  const [filter, setFilter] = useState<TimelineFilter>("all");
  const [expanded, setExpanded] = useState(false);

  const counts = countByFilter(items);
  const filtered = filterTimeline(items, filter);

  const collapsible = canCollapse(filtered, highlightedId);
  const collapsed = collapsible && !expanded;

  let visible = filtered;
  if (collapsed) visible = collapsedItems(filtered);

  const days = groupByDay(visible, now);
  // Alles behalve het eerste item en de laatste 5.
  const hiddenCount = filtered.length - 1 - VISIBLE_AT_END;

  // De nieuwste e-mail staat standaard open, en de inklapknop komt direct na het eerste item.
  const firstItemId = filtered[0]?.id;
  const lastItemId = filtered[filtered.length - 1]?.id;

  // Komen we via een melding binnen, dan scrollen we naar het gelinkte item.
  useEffect(() => {
    if (!highlightedId) return;
    const element = document.getElementById(`timeline-item-${highlightedId}`);
    element?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlightedId]);

  function toggleCollapsed() {
    setExpanded(!expanded);
  }

  return {
    filter,
    setFilter,
    counts,
    days,
    collapsible,
    collapsed,
    hiddenCount,
    toggleCollapsed,
    firstItemId,
    lastItemId,
  };
}
