"use client";

import { useState, useEffect, useRef, useCallback, useMemo, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Search, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { getTickets } from "@/api/tickets";
import { getContacts } from "@/api/contacts";
import { getAdminUsers } from "@/api/admin";
import type { Ticket, Contact, User } from "@/api/types";

const DEBOUNCE_MS = 300;
const PER_PAGE = 5;

const subscribeNoop = () => () => {};

export function GlobalSearch() {
  const router = useRouter();
  const { isAdmin } = useAuth();

  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const resultRefs = useRef<Map<number, HTMLLIElement>>(new Map());

  // Detect macOS for shortcut badge (server renders the Mac variant)
  const isMac = useSyncExternalStore(
    subscribeNoop,
    () => navigator.platform.toUpperCase().includes("MAC"),
    () => true,
  );

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query]);

  // Keyboard shortcut: ⌘K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Scroll active result into view
  useEffect(() => {
    if (activeIndex >= 0) {
      resultRefs.current.get(activeIndex)?.scrollIntoView({ block: "nearest" });
    }
  }, [activeIndex]);

  const hasQuery = debouncedQuery.length >= 2;

  // Parallel queries
  const { data: ticketsData, isLoading: ticketsLoading } = useQuery({
    queryKey: ["global-search", "tickets", debouncedQuery],
    queryFn: () => getTickets({ search: debouncedQuery, per_page: PER_PAGE }),
    enabled: hasQuery,
    staleTime: 10_000,
  });

  const { data: contactsData, isLoading: contactsLoading } = useQuery({
    queryKey: ["global-search", "contacts", debouncedQuery],
    queryFn: () => getContacts({ search: debouncedQuery, per_page: PER_PAGE }),
    enabled: hasQuery,
    staleTime: 10_000,
  });

  const { data: usersData, isLoading: usersLoading } = useQuery({
    queryKey: ["global-search", "users", debouncedQuery],
    queryFn: () => getAdminUsers(1, PER_PAGE, debouncedQuery),
    enabled: hasQuery && isAdmin,
    staleTime: 10_000,
  });

  const tickets = useMemo(() => ticketsData?.data ?? [], [ticketsData]);
  const contacts = useMemo(() => contactsData?.data ?? [], [contactsData]);
  const users = useMemo(() => (isAdmin ? (usersData?.data ?? []) : []), [isAdmin, usersData]);
  const isLoading = ticketsLoading || contactsLoading || (isAdmin && usersLoading);

  // Build flat list of results for keyboard navigation
  type ResultItem =
    | { type: "ticket"; item: Ticket }
    | { type: "contact"; item: Contact }
    | { type: "user"; item: User };

  const results: ResultItem[] = useMemo(
    () => [
      ...tickets.map((item) => ({ type: "ticket" as const, item })),
      ...contacts.map((item) => ({ type: "contact" as const, item })),
      ...users.map((item) => ({ type: "user" as const, item })),
    ],
    [tickets, contacts, users],
  );

  const totalResults = results.length;
  const hasResults = totalResults > 0;

  const navigateToResult = useCallback(
    (result: ResultItem) => {
      setOpen(false);
      setQuery("");
      setDebouncedQuery("");
      switch (result.type) {
        case "ticket":
          router.push(`/tickets/${result.item.id}`);
          break;
        case "contact":
          router.push(`/contacts?search=${encodeURIComponent(debouncedQuery)}`);
          break;
        case "user":
          router.push(`/admin/users`);
          break;
      }
    },
    [router, debouncedQuery],
  );

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setQuery(e.target.value);
      setActiveIndex(-1);
      if (!open) {
        setOpen(true);
      }
    },
    [open],
  );

  const handleInputFocus = useCallback(() => {
    if (query.length >= 2) {
      setOpen(true);
    }
  }, [query]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!open || !hasResults) {
        if (e.key === "Escape") {
          inputRef.current?.blur();
          setOpen(false);
        }
        return;
      }

      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          setActiveIndex((prev) =>
            prev < totalResults - 1 ? prev + 1 : 0,
          );
          break;
        case "ArrowUp":
          e.preventDefault();
          setActiveIndex((prev) =>
            prev > 0 ? prev - 1 : totalResults - 1,
          );
          break;
        case "Enter":
          e.preventDefault();
          if (activeIndex >= 0 && activeIndex < totalResults) {
            navigateToResult(results[activeIndex]);
          }
          break;
        case "Escape":
          e.preventDefault();
          inputRef.current?.blur();
          setOpen(false);
          break;
      }
    },
    [open, hasResults, totalResults, activeIndex, results, navigateToResult],
  );

  const handleResultClick = useCallback(
    (result: ResultItem) => {
      navigateToResult(result);
    },
    [navigateToResult],
  );

  const setResultRef = useCallback(
    (idx: number, el: HTMLLIElement | null) => {
      if (el) {
        resultRefs.current.set(idx, el);
      } else {
        resultRefs.current.delete(idx);
      }
    },
    [],
  );

  // Render helpers
  const renderTicketResult = (ticket: Ticket, idx: number) => (
    <li
      key={ticket.id}
      ref={(el) => setResultRef(idx, el)}
      id={`global-search-option-${idx}`}
      role="option"
      aria-selected={activeIndex === idx}
      className={`app-header__search-result ${activeIndex === idx ? "app-header__search-result--active" : ""}`}
      onMouseDown={() => handleResultClick({ type: "ticket", item: ticket })}
      onMouseEnter={() => setActiveIndex(idx)}
    >
      <span className="app-header__search-result-label">
        #{ticket.ticket_number}
      </span>
      <span className="app-header__search-result-text">
        {ticket.subject}
      </span>
    </li>
  );

  const renderContactResult = (contact: Contact, idx: number) => (
    <li
      key={contact.id}
      ref={(el) => setResultRef(idx, el)}
      id={`global-search-option-${idx}`}
      role="option"
      aria-selected={activeIndex === idx}
      className={`app-header__search-result ${activeIndex === idx ? "app-header__search-result--active" : ""}`}
      onMouseDown={() => handleResultClick({ type: "contact", item: contact })}
      onMouseEnter={() => setActiveIndex(idx)}
    >
      <span className="app-header__search-result-text">
        {contact.name ?? contact.email}
      </span>
      {contact.company_name && (
        <span className="app-header__search-result-label">
          {contact.company_name}
        </span>
      )}
    </li>
  );

  const renderUserResult = (user: User, idx: number) => (
    <li
      key={user.id}
      ref={(el) => setResultRef(idx, el)}
      id={`global-search-option-${idx}`}
      role="option"
      aria-selected={activeIndex === idx}
      className={`app-header__search-result ${activeIndex === idx ? "app-header__search-result--active" : ""}`}
      onMouseDown={() => handleResultClick({ type: "user", item: user })}
      onMouseEnter={() => setActiveIndex(idx)}
    >
      <span className="app-header__search-result-text">{user.name}</span>
      <span className="app-header__search-result-label">{user.email}</span>
    </li>
  );

  const showDropdown = open && hasQuery;
  const ticketOffset = 0;
  const contactOffset = tickets.length;
  const userOffset = tickets.length + contacts.length;

  return (
    <div className="app-header__search-wrapper">
      <div className="app-header__search">
        <Search className="app-header__search-icon" />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          className="app-header__search-input"
          placeholder="Zoek tickets, contacten of gebruikers..."
          aria-label="Zoeken"
          aria-expanded={showDropdown}
          aria-haspopup="listbox"
          aria-controls="global-search-listbox"
          aria-activedescendant={
            activeIndex >= 0 ? `global-search-option-${activeIndex}` : undefined
          }
          value={query}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onKeyDown={handleKeyDown}
        />
        {isLoading && hasQuery && (
          <Loader2 className="app-header__search-spinner" />
        )}
        <kbd className="app-header__search-shortcut">{isMac ? "⌘K" : "Ctrl+K"}</kbd>
      </div>

      {showDropdown && (
        <div
          ref={dropdownRef}
          className="app-header__search-dropdown"
          id="global-search-listbox"
          role="listbox"
          aria-label="Zoekresultaten"
        >
          {!hasResults && !isLoading && (
            <div className="app-header__search-empty">
              Geen resultaten gevonden voor &ldquo;{debouncedQuery}&rdquo;
            </div>
          )}

          {tickets.length > 0 && (
            <div className="app-header__search-section">
              <div className="app-header__search-section-label">Tickets</div>
              <ul>
                {tickets.map((ticket, i) =>
                  renderTicketResult(ticket, ticketOffset + i),
                )}
              </ul>
            </div>
          )}

          {contacts.length > 0 && (
            <div className="app-header__search-section">
              <div className="app-header__search-section-label">Contacten</div>
              <ul>
                {contacts.map((contact, i) =>
                  renderContactResult(contact, contactOffset + i),
                )}
              </ul>
            </div>
          )}

          {users.length > 0 && (
            <div className="app-header__search-section">
              <div className="app-header__search-section-label">Gebruikers</div>
              <ul>
                {users.map((user, i) =>
                  renderUserResult(user, userOffset + i),
                )}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
