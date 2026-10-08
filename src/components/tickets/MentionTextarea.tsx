"use client";

import {
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
  type SyntheticEvent,
  type TextareaHTMLAttributes,
} from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useMentionableUsers } from "@/hooks/useMentionableUsers";
import {
  filterMentionables,
  getMentionQuery,
  insertMention,
  type MentionQuery,
  type MentionableUser,
} from "@/lib/mentions";
import { cn } from "@/lib/utils";

type NativeTextareaProps = Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  "value" | "onChange"
>;

interface MentionTextareaProps extends NativeTextareaProps {
  /** Ticket waarop je schrijft: bepaalt welke collega's je mag vermelden. */
  ticketId: string;
  /** De tekst zoals de gebruiker hem ziet, met "@Naam" (niet het opslagformaat). */
  value: string;
  onChange: (value: string) => void;
  /** Wordt aangeroepen zodra er een collega uit de dropdown is gekozen. */
  onMention: (user: MentionableUser) => void;
}

/**
 * Gecontroleerde textarea die bij het typen van '@' een lijst collega's toont.
 * Kiezen kan met muis of toetsenbord (↑ ↓ Enter/Tab, Esc sluit).
 */
export function MentionTextarea({
  ticketId,
  value,
  onChange,
  onMention,
  onKeyDown,
  onBlur,
  className,
  ...textareaProps
}: MentionTextareaProps) {
  const listboxId = useId();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const pendingCaretRef = useRef<number | null>(null);

  const [mentionQuery, setMentionQuery] = useState<MentionQuery | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const { user: currentUser } = useAuth();
  const { data: users = [], isLoading } = useMentionableUsers(ticketId, mentionQuery !== null);

  const suggestions = useMemo(
    () =>
      mentionQuery
        ? filterMentionables(users, mentionQuery.query, { excludeUserId: currentUser?.id })
        : [],
    [users, mentionQuery, currentUser?.id],
  );

  const isOpen = mentionQuery !== null;

  /** Na het invoegen van een mention de cursor direct achter de naam zetten. */
  useLayoutEffect(() => {
    if (pendingCaretRef.current === null || !textareaRef.current) return;
    const caret = pendingCaretRef.current;
    textareaRef.current.setSelectionRange(caret, caret);
    pendingCaretRef.current = null;
  }, [value]);

  const updateMentionQuery = useCallback((text: string, caret: number | null) => {
    setMentionQuery(caret === null ? null : getMentionQuery(text, caret));
    setActiveIndex(0);
  }, []);

  const closeDropdown = useCallback(() => {
    setMentionQuery(null);
  }, []);

  const handleChange = useCallback(
    (e: ChangeEvent<HTMLTextAreaElement>) => {
      onChange(e.target.value);
      updateMentionQuery(e.target.value, e.target.selectionStart);
    },
    [onChange, updateMentionQuery],
  );

  /** Cursor verplaatst met pijltjes of muisklik: opnieuw kijken of we in een '@' staan. */
  const handleSelect = useCallback(
    (e: SyntheticEvent<HTMLTextAreaElement>) => {
      const target = e.currentTarget;
      if (target.selectionStart !== target.selectionEnd) {
        closeDropdown();
        return;
      }
      setMentionQuery((current) => {
        const next = getMentionQuery(target.value, target.selectionStart);
        if (current?.start !== next?.start || current?.query !== next?.query) {
          setActiveIndex(0);
        }
        return next;
      });
    },
    [closeDropdown],
  );

  const selectUser = useCallback(
    (user: MentionableUser) => {
      if (!mentionQuery) return;
      const result = insertMention(value, mentionQuery, user);
      pendingCaretRef.current = result.caret;
      onChange(result.text);
      onMention(user);
      closeDropdown();
    },
    [mentionQuery, value, onChange, onMention, closeDropdown],
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLTextAreaElement>) => {
      if (isOpen) {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          closeDropdown();
          return;
        }
        if (suggestions.length > 0) {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActiveIndex((i) => (i + 1) % suggestions.length);
            return;
          }
          if (e.key === "ArrowUp") {
            e.preventDefault();
            setActiveIndex((i) => (i - 1 + suggestions.length) % suggestions.length);
            return;
          }
          if (e.key === "Enter" || e.key === "Tab") {
            e.preventDefault();
            selectUser(suggestions[activeIndex]);
            return;
          }
        }
      }
      onKeyDown?.(e);
    },
    [isOpen, suggestions, activeIndex, selectUser, closeDropdown, onKeyDown],
  );

  const handleBlur = useCallback(
    (e: FocusEvent<HTMLTextAreaElement>) => {
      closeDropdown();
      onBlur?.(e);
    },
    [closeDropdown, onBlur],
  );

  const activeOptionId =
    isOpen && suggestions[activeIndex]
      ? `${listboxId}-option-${suggestions[activeIndex].id}`
      : undefined;

  return (
    <div className="mention-textarea">
      <textarea
        {...textareaProps}
        ref={textareaRef}
        value={value}
        onChange={handleChange}
        onSelect={handleSelect}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        className={className}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listboxId : undefined}
        aria-activedescendant={activeOptionId}
      />

      {isOpen && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Collega's om te vermelden"
          className="mention-textarea__dropdown"
        >
          {isLoading && <li className="mention-textarea__status">Collega&apos;s laden...</li>}

          {!isLoading && suggestions.length === 0 && (
            <li className="mention-textarea__status">Geen collega gevonden</li>
          )}

          {suggestions.map((user, index) => (
            <li
              key={user.id}
              id={`${listboxId}-option-${user.id}`}
              role="option"
              aria-selected={index === activeIndex}
              className={cn(
                "mention-textarea__option",
                index === activeIndex && "mention-textarea__option--active",
              )}
              // mousedown i.p.v. click: anders verliest de textarea eerst focus en slaat hij op.
              onMouseDown={(e) => {
                e.preventDefault();
                selectUser(user);
              }}
              onMouseEnter={() => setActiveIndex(index)}
            >
              <span className="mention-textarea__option-name">{user.name}</span>
              <span className="mention-textarea__option-email">{user.email}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
