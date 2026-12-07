import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { EmailThreadMessage } from "../timeline/EmailThreadMessage";
import type { TicketMessage } from "@/api/types";

const message: TicketMessage = {
  id: "m-1",
  ticket_id: "t-1",
  body: "<p>Hallo</p>",
  author_type: "system",
  visibility: "public",
  author_id: null,
  via: null,
  gmail_message_id: null,
  in_reply_to_message_id: null,
  author: null,
  created_at: new Date().toISOString(),
};

function menuTrigger() {
  return document.querySelector(".email-message__actions-trigger") as HTMLElement;
}

describe("EmailThreadMessage — actiemenu", () => {
  afterEach(() => vi.restoreAllMocks());

  // De trigger is een <span> omdat hij in de kop-<button> staat (button in button
  // mag niet). Base UI moet dat weten, anders logt hij een fout in de console.
  it("geeft geen Base UI-waarschuwing over nativeButton", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<EmailThreadMessage message={message} onDelete={vi.fn()} />);

    const nativeButtonErrors = consoleError.mock.calls.filter((args) =>
      String(args[0]).includes("nativeButton"),
    );
    expect(nativeButtonErrors).toEqual([]);
  });

  it("opent het menu met Enter op de trigger", async () => {
    render(<EmailThreadMessage message={message} onDelete={vi.fn()} />);

    menuTrigger().focus();
    fireEvent.keyDown(menuTrigger(), { key: "Enter" });

    expect(await screen.findByText("Verwijderen")).toBeInTheDocument();
  });
});
