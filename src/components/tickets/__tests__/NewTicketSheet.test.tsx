import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NewTicketSheet } from "../NewTicketSheet";
import { ALL_INBOXES_ID, MY_TICKETS_ID } from "@/lib/ticketQueue";
import type { Inbox } from "@/api/types";

const createTicket = vi.fn(async (data: unknown) => data);

vi.mock("@/api/tickets", () => ({
  createTicket: (data: unknown) => createTicket(data),
}));

const allContacts = [
  { id: "c1", name: "Jan de Vries", email: "jan@example.com", priority: null },
  { id: "c2", name: "Piet Bakker", email: "piet@example.com", priority: "high" },
];
const searchContacts = async (search = "") => ({
  data: allContacts.filter((contact) => contact.name.toLowerCase().includes(search.toLowerCase())),
});
const getContacts = vi.fn(searchContacts);

vi.mock("@/api/contacts", () => ({
  getContacts: (params: { search?: string }) => getContacts(params.search),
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

const contactInput = () => screen.getByLabelText("Zoek contact op naam of e-mail");
// Zonder inputType ziet Base UI de invoer als autofill en blijft de lijst dicht.
const searchFor = (value: string) => fireEvent.input(contactInput(), { target: { value }, inputType: "insertText" });

async function pickContact(search: string, name: RegExp) {
  searchFor(search);
  fireEvent.click(await screen.findByRole("option", { name }));
}

async function renderWithContact() {
  renderSheet();
  await pickContact("jan", /Jan de Vries/);
  fireEvent.change(screen.getByPlaceholderText("Korte beschrijving van het probleem"), { target: { value: "Nieuwe website" } });
}

const emailCheckbox = () => screen.getByRole("checkbox", { name: "Verstuur als e-mail naar contact" });
const submit = () => fireEvent.click(screen.getByRole("button", { name: "Ticket aanmaken" }));

describe("NewTicketSheet", () => {
  beforeEach(() => {
    createTicket.mockClear();
    getContacts.mockReset().mockImplementation(searchContacts);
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

  it("toont de gevonden contacten tijdens het typen", async () => {
    renderSheet();
    searchFor("piet");

    expect(await screen.findByRole("option", { name: /Piet Bakker/ })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("option", { name: /Jan de Vries/ })).not.toBeInTheDocument());
  });

  it("toont de naam van het gekozen contact en verstuurt dat contact", async () => {
    await renderWithContact();
    expect(contactInput()).toHaveValue("Jan de Vries");
    submit();

    await waitFor(() => expect(createTicket).toHaveBeenCalledWith(expect.objectContaining({ requester_id: "c1" })));
  });

  it("neemt de prioriteit van het gekozen contact over", async () => {
    renderSheet();
    await pickContact("piet", /Piet Bakker/);

    expect(await screen.findByText("Prioriteit overgenomen van contact")).toBeInTheDocument();
  });

  it("houdt de vorige resultaten in beeld terwijl er gezocht wordt", async () => {
    renderSheet();
    searchFor("jan");
    await screen.findByRole("option", { name: /Jan de Vries/ });

    getContacts.mockImplementation(() => new Promise(() => {}));
    searchFor("jan d");
    await waitFor(() => expect(getContacts).toHaveBeenLastCalledWith("jan d"));

    expect(screen.getByRole("option", { name: /Jan de Vries/ })).toBeInTheDocument();
    expect(screen.queryByText("Zoeken...")).not.toBeInTheDocument();
  });

  it("meldt pas dat er niets gevonden is als het zoeken klaar is", async () => {
    let finish = () => {};
    getContacts.mockImplementation(() => new Promise((resolve) => { finish = () => resolve({ data: [] }); }));
    renderSheet();
    searchFor("onbekend");
    await waitFor(() => expect(getContacts).toHaveBeenLastCalledWith("onbekend"));
    expect(screen.getByText("Zoeken...")).toBeInTheDocument();
    expect(screen.queryByText("Geen contacten gevonden")).not.toBeInTheDocument();

    finish();
    expect(await screen.findByText("Geen contacten gevonden")).toBeInTheDocument();
  });

  it("negeert een laat antwoord op een eerdere zoekopdracht", async () => {
    let answerJan = () => {};
    getContacts.mockImplementation((search) =>
      search === "jan"
        ? new Promise((resolve) => { answerJan = () => resolve({ data: [allContacts[0]] }); })
        : searchContacts(search),
    );
    renderSheet();
    searchFor("jan");
    await waitFor(() => expect(getContacts).toHaveBeenLastCalledWith("jan"));
    searchFor("piet");
    await screen.findByRole("option", { name: /Piet Bakker/ });

    await act(async () => answerJan());

    expect(screen.getByRole("option", { name: /Piet Bakker/ })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Jan de Vries/ })).not.toBeInTheDocument();
  });

  it.each([MY_TICKETS_ID, ALL_INBOXES_ID])("kiest een echte inbox als het formulier opent vanuit het tabblad '%s'", async (tabId) => {
    renderSheet(tabId);

    expect(await screen.findByText("Support")).toBeInTheDocument();
    expect(screen.queryByText(tabId)).not.toBeInTheDocument();
  });
});
