import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NotificationBell } from "../NotificationBell";
import type { Notification } from "@/api/types";

// "Server": de lijst die getNotifications teruggeeft. Verwijderen haalt een melding
// hieruit, zodat de refetch na het verwijderen hetzelfde ziet als de echte API.
const { server, notificationsApi } = vi.hoisted(() => {
  const server = { list: [] as Notification[] };
  return {
    server,
    notificationsApi: {
      getNotifications: vi.fn(async () => ({
        data: server.list,
        unread_count: server.list.filter((n) => !n.is_read).length,
      })),
      markNotificationRead: vi.fn(),
      markAllNotificationsRead: vi.fn(),
      deleteNotification: vi.fn(async (id: string) => {
        server.list = server.list.filter((n) => n.id !== id);
      }),
    },
  };
});

vi.mock("@/api/notifications", () => notificationsApi);
vi.mock("@/lib/echo", () => ({ default: null }));
vi.mock("@/contexts/OrganizationContext", () => ({
  useOrganization: () => ({ currentOrganization: { id: "org-1" } }),
}));
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: { id: "user-1" } }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("sonner", () => ({
  toast: { error: vi.fn(), info: vi.fn() },
}));

function makeNotifications(count: number): Notification[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `n-${i + 1}`,
    type: "new_ticket",
    ticket_id: null,
    ticket_notepad_entry_id: null,
    ticket_message_id: null,
    inbox_id: null,
    crm_deal_id: null,
    user_id: null,
    customer_name: null,
    subject: `Melding ${i + 1}`,
    preview: null,
    link_path: null,
    ticket_number: null,
    is_read: true,
    created_at: new Date().toISOString(),
  }));
}

function renderBell() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <NotificationBell />
    </QueryClientProvider>,
  );
}

function toggleBell() {
  fireEvent.click(screen.getByRole("button", { name: "Meldingen" }));
}

async function visibleSubjects() {
  return screen.findAllByText(/^Melding \d+$/);
}

function moreButton() {
  return screen.queryByRole("button", { name: "Meer laden" });
}

function popover() {
  return document.querySelector(".notification-popover");
}

describe("NotificationBell — Meer laden", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    server.list = makeNotifications(25);
  });

  it("toont eerst 10 meldingen met een Meer laden-knop", async () => {
    renderBell();
    toggleBell();

    expect(await visibleSubjects()).toHaveLength(10);
    expect(moreButton()).toBeInTheDocument();
  });

  it("toont per klik 10 meldingen meer en verbergt de knop aan het eind", async () => {
    renderBell();
    toggleBell();
    await visibleSubjects();

    fireEvent.click(moreButton()!);
    expect(await visibleSubjects()).toHaveLength(20);

    fireEvent.click(moreButton()!);
    expect(await visibleSubjects()).toHaveLength(25);
    expect(moreButton()).not.toBeInTheDocument();
  });

  it("toont geen knop bij 10 of minder meldingen", async () => {
    server.list = makeNotifications(10);
    renderBell();
    toggleBell();

    expect(await visibleSubjects()).toHaveLength(10);
    expect(moreButton()).not.toBeInTheDocument();
  });

  it("knop staat buiten de scrollbare lijst", async () => {
    renderBell();
    toggleBell();
    await visibleSubjects();

    expect(moreButton()!.closest(".notification-popover__scroll")).toBeNull();
  });

  it("popover heeft een vaste hoogte zolang er meer te laden is", async () => {
    renderBell();
    toggleBell();
    await visibleSubjects();
    expect(popover()).toHaveClass("notification-popover--paged");

    fireEvent.click(moreButton()!);
    fireEvent.click(moreButton()!);
    await waitFor(() => expect(moreButton()).not.toBeInTheDocument());
    expect(popover()).not.toHaveClass("notification-popover--paged");
  });

  it("begint weer bij 10 na sluiten en heropenen", async () => {
    renderBell();
    toggleBell();
    await visibleSubjects();
    fireEvent.click(moreButton()!);
    expect(await visibleSubjects()).toHaveLength(20);

    toggleBell();
    await waitFor(() => expect(popover()).toBeNull());
    toggleBell();

    expect(await visibleSubjects()).toHaveLength(10);
  });

  it("verwijderen schuift de volgende melding omhoog", async () => {
    renderBell();
    toggleBell();
    await visibleSubjects();
    fireEvent.click(moreButton()!);
    expect(await visibleSubjects()).toHaveLength(20);

    fireEvent.click(screen.getAllByRole("button", { name: "Melding verwijderen" })[0]);

    expect(await screen.findByText("Melding 21")).toBeInTheDocument();
    expect(screen.queryByText("Melding 1")).not.toBeInTheDocument();
    expect(await visibleSubjects()).toHaveLength(20);
  });
});
