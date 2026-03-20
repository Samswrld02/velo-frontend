"use client";

import { useCallback, useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import { cn } from "@/lib/utils";
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Quote,
  Code,
  Link as LinkIcon,
} from "lucide-react";

interface RichTextEditorProps {
  content: string;
  onChange: (html: string) => void;
  placeholder?: string;
  editable?: boolean;
}

export function RichTextEditor({
  content,
  onChange,
  placeholder = "Typ je bericht...",
  editable = true,
}: RichTextEditorProps) {
  const handleUpdate = useCallback(
    ({ editor }: { editor: { getHTML: () => string } }) => {
      onChange(editor.getHTML());
    },
    [onChange],
  );

  const editor = useEditor({
    extensions: [
      StarterKit,
      Link.configure({ openOnClick: false }),
      Placeholder.configure({ placeholder }),
    ],
    content,
    editable,
    immediatelyRender: false,
    onUpdate: handleUpdate,
  });

  // Tiptap's useEditor only reads `content` as the initial value — it does not
  // react to subsequent prop changes. Clear the editor when the parent resets
  // the content to empty (e.g. after sending a reply).
  useEffect(() => {
    if (!editor) return;
    if (content === "" || content === "<p></p>") {
      editor.commands.clearContent(true);
    }
  }, [editor, content]);

  const handleBold = useCallback(() => {
    editor?.chain().focus().toggleBold().run();
  }, [editor]);

  const handleItalic = useCallback(() => {
    editor?.chain().focus().toggleItalic().run();
  }, [editor]);

  const handleBulletList = useCallback(() => {
    editor?.chain().focus().toggleBulletList().run();
  }, [editor]);

  const handleOrderedList = useCallback(() => {
    editor?.chain().focus().toggleOrderedList().run();
  }, [editor]);

  const handleBlockquote = useCallback(() => {
    editor?.chain().focus().toggleBlockquote().run();
  }, [editor]);

  const handleCode = useCallback(() => {
    editor?.chain().focus().toggleCode().run();
  }, [editor]);

  const handleLink = useCallback(() => {
    if (!editor) return;
    const url = window.prompt("URL:");
    if (url) {
      editor.chain().focus().setLink({ href: url }).run();
    } else {
      editor.chain().focus().unsetLink().run();
    }
  }, [editor]);

  if (!editor) return null;

  return (
    <div className="rich-text-editor">
      {editable && (
        <div className="rich-text-editor__toolbar">
          <ToolbarButton
            onClick={handleBold}
            active={editor.isActive("bold")}
            title="Vet"
          >
            <Bold className="icon icon--sm" />
          </ToolbarButton>
          <ToolbarButton
            onClick={handleItalic}
            active={editor.isActive("italic")}
            title="Cursief"
          >
            <Italic className="icon icon--sm" />
          </ToolbarButton>
          <ToolbarButton
            onClick={handleBulletList}
            active={editor.isActive("bulletList")}
            title="Opsomming"
          >
            <List className="icon icon--sm" />
          </ToolbarButton>
          <ToolbarButton
            onClick={handleOrderedList}
            active={editor.isActive("orderedList")}
            title="Genummerde lijst"
          >
            <ListOrdered className="icon icon--sm" />
          </ToolbarButton>
          <ToolbarButton
            onClick={handleBlockquote}
            active={editor.isActive("blockquote")}
            title="Citaat"
          >
            <Quote className="icon icon--sm" />
          </ToolbarButton>
          <ToolbarButton
            onClick={handleCode}
            active={editor.isActive("code")}
            title="Code"
          >
            <Code className="icon icon--sm" />
          </ToolbarButton>
          <ToolbarButton
            onClick={handleLink}
            active={editor.isActive("link")}
            title="Link"
          >
            <LinkIcon className="icon icon--sm" />
          </ToolbarButton>
        </div>
      )}
      <EditorContent
        editor={editor}
        className="rich-text-editor__content prose"
      />
    </div>
  );
}

function ToolbarButton({
  onClick,
  active,
  title,
  children,
}: {
  onClick: () => void;
  active: boolean;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={cn(
        "rich-text-editor__toolbar-btn",
        active && "rich-text-editor__toolbar-btn--active",
      )}
    >
      {children}
    </button>
  );
}
