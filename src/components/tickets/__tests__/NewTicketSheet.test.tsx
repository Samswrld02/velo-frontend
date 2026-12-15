import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NewTicketSheet } from "../NewTicketSheet";
import { ALL_INBOXES_ID, MY_TICKETS_ID } from "@/lib/ticketQueue";
import type { Inbox } from "@/api/types";

const createTicket = vi.fn(async (data: unknown) => data);

vi.mock("@/api/tickets", () => ({
  createTicket: (data: unknown) => createTicket(data),
}));

vi.mock("@/api/contacts", () => ({
  getContacts: async () => ({ data: [{ id: "c1", name: "Jan de Vries", email: "jan@example.com", priority: null }] }),
}));

// jsdom heeft geen PointerEvent, maar Base UI (Select en Checkbox) maakt die wel aan.
vi.stubGlobal("PointerEvent", window.PointerEvent ?? class PointerEvent extends MouseEvent {});

const inboxes = [{ id: "i1", name: "Support" }] as Inbox[];

function renderSheet(defaultInboxId?: string) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <NewTicketSheet open onClose={vi.fn()} inboxes={inboxes} defaultInboxId={defaultInboxId} />
    </QueryClientProvider>,
  );
}

async function renderWithContact() {
  renderSheet();
  const contactSelect = (await screen.findByText("Selecteer een contact")).closest("button") as HTMLButtonElement;
  fireEvent.click(contactSelect);
  const option = await screen.findByRole("option", { name: /Jan de Vries/ });
  // Base UI kiest alleen een gemarkeerde optie; focus markeert hem, zoals hoveren dat doet.
  fireEvent.focus(option);
  fireEvent.click(option);
  fireEvent.change(screen.getByPlaceholderText("Korte beschrijving van het probleem"), { target: { value: "Nieuwe website" } });
}

const emailCheckbox = () => screen.getByRole("checkbox", { name: "Verstuur als e-mail naar contact" });
const submit = () => fireEvent.click(screen.getByRole("button", { name: "Ticket aanmaken" }));

describe("NewTicketSheet", () => {
  beforeEach(() => {
    createTicket.mockClear();
  });

  it("verstuurt standaard geen e-mail", async () => {
    await renderWithContact();
    expect(emailCheckbox()).not.toBeChecked();
    submit();

    await waitFor(() => expect(createTicket).toHaveBeenCalledWith(expect.objectContaining({ send_email: false })));
  });

  it("stuurt send_email mee als het vinkje aan staat", async () => {
    await renderWithContact();
    fireEvent.change(screen.getByPlaceholderText("Gedetailleerde beschrijving van het probleem"), { target: { value: "Hallo Jan" } });
    fireEvent.click(emailCheckbox());
    submit();

    await waitFor(() =>
      expect(createTicket).toHaveBeenCalledWith(
        expect.objectContaining({ subject: "Nieuwe website", description: "Hallo Jan", send_email: true }),
      ),
    );
  });

  it("vraagt om een beschrijving als het vinkje aan staat", async () => {
    await renderWithContact();
    fireEvent.click(emailCheckbox());
    submit();

    expect(await screen.findByText("Vul een beschrijving in, dit wordt de tekst van de e-mail.")).toBeInTheDocument();
    expect(createTicket).not.toHaveBeenCalled();
  });

  it.each([MY_TICKETS_ID, ALL_INBOXES_ID])("kiest een echte inbox als het formulier opent vanuit het tabblad '%s'", async (tabId) => {
    renderSheet(tabId);

    expect(await screen.findByText("Support")).toBeInTheDocument();
    expect(screen.queryByText(tabId)).not.toBeInTheDocument();
  });
});
