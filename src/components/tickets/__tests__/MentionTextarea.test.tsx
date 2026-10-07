import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import { useState } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MentionTextarea } from "../MentionTextarea";
import type { MentionableUser } from "@/lib/mentions";

vi.mock("@/api/profiles", () => ({
  getProfiles: vi.fn(async () => [
    { id: "me", name: "Sam Zelf", email: "sam@velo.nl", active: true, deleted_at: null },
    { id: "u1", name: "Jan Jansen", email: "jan@velo.nl", active: true, deleted_at: null },
    { id: "u2", name: "Janneke de Vries", email: "janneke@velo.nl", active: true, deleted_at: null },
    { id: "u3", name: "Oud Collega", email: "oud@velo.nl", active: false, deleted_at: null },
  ]),
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: { id: "me" } }),
}));

function Harness({ onMention }: { onMention: (user: MentionableUser) => void }) {
  const [value, setValue] = useState("");
  return (
    <QueryClientProvider client={new QueryClient()}>
      <MentionTextarea aria-label="Notitie" value={value} onChange={setValue} onMention={onMention} />
    </QueryClientProvider>
  );
}

function type(textarea: HTMLTextAreaElement, text: string) {
  fireEvent.change(textarea, { target: { value: text, selectionStart: text.length, selectionEnd: text.length } });
}

describe("MentionTextarea", () => {
  let onMention: Mock<(user: MentionableUser) => void>;

  beforeEach(() => {
    onMention = vi.fn<(user: MentionableUser) => void>();
  });

  it("toont geen dropdown zonder '@'", () => {
    render(<Harness onMention={onMention} />);
    type(screen.getByLabelText("Notitie") as HTMLTextAreaElement, "hoi");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("toont gefilterde, actieve collega's maar niet jezelf", async () => {
    render(<Harness onMention={onMention} />);
    type(screen.getByLabelText("Notitie") as HTMLTextAreaElement, "hoi @");

    expect(await screen.findByRole("option", { name: /Jan Jansen/ })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Sam Zelf/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Oud Collega/ })).not.toBeInTheDocument();
  });

  it("kiest met pijltje omlaag + Enter", async () => {
    render(<Harness onMention={onMention} />);
    const textarea = screen.getByLabelText("Notitie") as HTMLTextAreaElement;
    type(textarea, "@jan");
    await screen.findByRole("option", { name: /Janneke/ });

    fireEvent.keyDown(textarea, { key: "ArrowDown" });
    fireEvent.keyDown(textarea, { key: "Enter" });

    expect(textarea.value).toBe("@Janneke de Vries ");
    expect(onMention).toHaveBeenCalledWith(expect.objectContaining({ id: "u2" }));
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("kiest met de muis", async () => {
    render(<Harness onMention={onMention} />);
    const textarea = screen.getByLabelText("Notitie") as HTMLTextAreaElement;
    type(textarea, "zie @ja");

    fireEvent.mouseDown(await screen.findByRole("option", { name: /Jan Jansen/ }));

    expect(textarea.value).toBe("zie @Jan Jansen ");
    expect(onMention).toHaveBeenCalledWith(expect.objectContaining({ id: "u1" }));
  });

  it("sluit met Escape zonder iets in te voegen", async () => {
    render(<Harness onMention={onMention} />);
    const textarea = screen.getByLabelText("Notitie") as HTMLTextAreaElement;
    type(textarea, "@ja");
    await screen.findByRole("listbox");

    fireEvent.keyDown(textarea, { key: "Escape" });

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(textarea.value).toBe("@ja");
    expect(onMention).not.toHaveBeenCalled();
  });
});
