import { describe, it, expect, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import type { Editor } from "@tiptap/core";
import { RichTextEditor } from "../RichTextEditor";

const users = [
  { id: "me", name: "Sam Zelf", email: "sam@velo.nl" },
  { id: "u1", name: "Jan Jansen", email: "jan@velo.nl" },
];

async function renderEditor(onChange = vi.fn()) {
  const { container } = render(
    <RichTextEditor content="" onChange={onChange} mentionUsers={users} currentUserId="me" />,
  );
  const editor = await waitFor(() => {
    const dom = container.querySelector(".ProseMirror") as (HTMLElement & { editor?: Editor }) | null;
    if (!dom?.editor) throw new Error("editor nog niet klaar");
    return dom.editor;
  });
  return { editor, onChange };
}

describe("RichTextEditor met mentions", () => {
  it("toont collega's na '@' en zet de gekozen collega als mention-span in de HTML", async () => {
    const { editor, onChange } = await renderEditor();

    act(() => {
      editor.chain().focus().insertContent("Kijk even @ja").run();
    });

    expect(await screen.findByRole("option", { name: /Jan Jansen/ })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Sam Zelf/ })).toBeNull();

    act(() => {
      editor.view.dom.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    });

    const html = onChange.mock.calls[onChange.mock.calls.length - 1][0] as string;
    expect(html).toContain('data-type="mention"');
    expect(html).toContain('data-id="u1"');
    expect(html).toContain('data-label="Jan Jansen"');
    expect(html).toContain('class="mention"');
    expect(html).toContain("@Jan Jansen");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  });

  it("werkt zonder mentions als er geen collega's worden meegegeven", async () => {
    const onChange = vi.fn();
    const { container } = render(<RichTextEditor content="" onChange={onChange} />);
    const editor = await waitFor(() => {
      const dom = container.querySelector(".ProseMirror") as (HTMLElement & { editor?: Editor }) | null;
      if (!dom?.editor) throw new Error("editor nog niet klaar");
      return dom.editor;
    });

    act(() => {
      editor.chain().focus().insertContent("@ja").run();
    });

    expect(screen.queryByRole("listbox")).toBeNull();
  });
});
