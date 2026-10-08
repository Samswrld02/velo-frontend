"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useEditor, EditorContent, type AnyExtension } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import Mention from "@tiptap/extension-mention";
import Collaboration from "@tiptap/extension-collaboration";
import { CollaborationCaret } from "@tiptap/extension-collaboration-caret";
import { cn } from "@/lib/utils";
import type { MentionableUser } from "@/lib/mentions";
import { createMentionSuggestion, MentionUserStore } from "@/components/tickets/mentionSuggestion";
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Quote,
  Code,
  Link as LinkIcon,
} from "lucide-react";
import type * as Y from "yjs";
import type { Awareness } from "y-protocols/awareness";

export interface RichTextEditorHandle {
  setContent: (html: string) => void;
}

interface RichTextEditorProps {
  content: string;
  onChange: (html: string) => void;
  placeholder?: string;
  editable?: boolean;
  /** Callback to receive the editor handle for imperative content updates. */
  onReady?: (handle: RichTextEditorHandle) => void;
  /** Yjs document fragment for collaborative editing. When provided, enables collaboration mode. */
  ydoc?: Y.Doc;
  /** Yjs awareness instance for cursor synchronization. */
  awareness?: Awareness;
  /** Collega's die je met "@" kunt vermelden. Zonder deze lijst staan mentions uit. */
  mentionUsers?: MentionableUser[];
  /** Jezelf laten we niet in de lijst zien. */
  currentUserId?: string;
}

export function RichTextEditor({
  content,
  onChange,
  placeholder = "Typ je bericht...",
  editable = true,
  onReady,
  ydoc,
  awareness,
  mentionUsers,
  currentUserId,
}: RichTextEditorProps) {
  // De editor wordt één keer opgebouwd; de store geeft de suggestion altijd de nieuwste collega's.
  const [mentionStore] = useState(() => new MentionUserStore());
  useEffect(() => {
    mentionStore.update(mentionUsers ?? [], currentUserId);
  }, [mentionStore, mentionUsers, currentUserId]);
  const mentionsEnabled = mentionUsers !== undefined;

  const handleUpdate = useCallback(
    ({ editor }: { editor: { getHTML: () => string } }) => {
      onChange(editor.getHTML());
    },
    [onChange],
  );

  const collaborative = !!ydoc;

  const extensions = useMemo(() => {
    const base: AnyExtension[] = [
      // Disable built-in history in collaboration mode — Yjs handles undo/redo
      StarterKit.configure(collaborative ? { undoRedo: false } : {}),
      Link.configure({ openOnClick: false }),
      Placeholder.configure({ placeholder }),
    ];

    if (mentionsEnabled) {
      base.push(
        Mention.configure({
          HTMLAttributes: { class: "mention" },
          suggestion: createMentionSuggestion(mentionStore),
        }),
      );
    }

    if (ydoc) {
      base.push(
        Collaboration.configure({ document: ydoc }),
      );
      if (awareness) {
        base.push(
          CollaborationCaret.configure({ provider: { awareness } }),
        );
      }
    }

    return base;
  }, [collaborative, ydoc, awareness, placeholder, mentionsEnabled, mentionStore]);

  const editor = useEditor({
    extensions,
    // In collaboration mode, content comes from Yjs, not the prop
    content: collaborative ? undefined : content,
    editable,
    immediatelyRender: false,
    onUpdate: handleUpdate,
  });

  // Tiptap's useEditor only reads `content` as the initial value — it does not
  // react to subsequent prop changes. Clear the editor when the parent resets
  // the content to empty (e.g. after sending a reply).
  // In collaboration mode, clearing is handled by YjsEchoProvider.clearAndDelete().
  useEffect(() => {
    if (!editor || collaborative) return;
    if (content === "" || content === "<p></p>") {
      editor.commands.clearContent(true);
    }
  }, [editor, content, collaborative]);

  // Expose an imperative handle so parents can set content (e.g. AI suggestions)
  // without remounting the editor.
  useEffect(() => {
    if (!editor || !onReady) return;
    onReady({
      setContent: (html: string) => {
        editor.commands.setContent(html);
      },
    });
  }, [editor, onReady]);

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
