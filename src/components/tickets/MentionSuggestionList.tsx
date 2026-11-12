"use client";

import { useImperativeHandle, useState, type Ref } from "react";
import type { MentionableUser } from "@/lib/mentions";
import { cn } from "@/lib/utils";

export interface MentionSuggestionListHandle {
  /** Geeft true terug als de toets door de lijst is afgehandeld. */
  onKeyDown: (props: { event: KeyboardEvent }) => boolean;
}

interface MentionSuggestionListProps {
  items: MentionableUser[];
  /** Voegt de mention in de editor in. */
  command: (attributes: { id: string; label: string }) => void;
  ref?: Ref<MentionSuggestionListHandle>;
}

/** Dropdown met collega's die Tiptap toont als je in de editor "@" typt. */
export function MentionSuggestionList({ items, command, ref }: MentionSuggestionListProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [previousItems, setPreviousItems] = useState(items);

  // Nieuwe zoekresultaten: begin weer bovenaan.
  if (items !== previousItems) {
    setPreviousItems(items);
    setActiveIndex(0);
  }

  const select = (user: MentionableUser | undefined) => {
    if (user) command({ id: user.id, label: user.name });
  };

  useImperativeHandle(ref, () => ({
    onKeyDown: ({ event }) => {
      if (items.length === 0) return false;
      if (event.key === "ArrowDown") {
        setActiveIndex((index) => (index + 1) % items.length);
        return true;
      }
      if (event.key === "ArrowUp") {
        setActiveIndex((index) => (index - 1 + items.length) % items.length);
        return true;
      }
      if (event.key === "Enter" || event.key === "Tab") {
        select(items[activeIndex]);
        return true;
      }
      return false;
    },
  }));

  return (
    <ul role="listbox" aria-label="Collega's om te vermelden" className="mention-textarea__dropdown mention-suggestion">
      {items.length === 0 && <li className="mention-textarea__status">Geen collega gevonden</li>}
      {items.map((user, index) => (
        <li
          key={user.id}
          role="option"
          aria-selected={index === activeIndex}
          className={cn("mention-textarea__option", index === activeIndex && "mention-textarea__option--active")}
          // mousedown i.p.v. click: anders verliest de editor eerst focus.
          onMouseDown={(event) => {
            event.preventDefault();
            select(user);
          }}
          onMouseEnter={() => setActiveIndex(index)}
        >
          <span className="mention-textarea__option-name">{user.name}</span>
          <span className="mention-textarea__option-email">{user.email}</span>
        </li>
      ))}
    </ul>
  );
}
