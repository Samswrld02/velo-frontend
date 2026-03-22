"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import * as Y from "yjs";
import echo from "@/lib/echo";
import { YjsEchoProvider } from "@/lib/YjsEchoProvider";
import { getUserColor } from "@/lib/userColor";
import type { Awareness } from "y-prosemirror";
import type { PresenceChannel } from "laravel-echo";

interface CollaborativeEditorState {
  ydoc: Y.Doc;
  awareness: Awareness;
  clearAndDelete: () => Promise<void>;
}

/**
 * Hook that manages a Yjs document synced over an Echo presence channel.
 *
 * Returns the Y.Doc and Awareness instance to pass into <RichTextEditor />.
 * Returns null while the channel/provider are not yet ready.
 */
export function useCollaborativeEditor(
  ticketId: string,
  editorType: "reply" | "note",
  currentUser: { id: string; name: string } | null,
): CollaborativeEditorState | null {
  const providerRef = useRef<YjsEchoProvider | null>(null);
  const [state, setState] = useState<CollaborativeEditorState | null>(null);

  useEffect(() => {
    if (!echo || !currentUser) return;

    const channel = echo.join(`ticket.${ticketId}`) as unknown as PresenceChannel;
    const doc = new Y.Doc();

    const provider = new YjsEchoProvider(
      doc,
      channel,
      ticketId,
      editorType,
      {
        id: currentUser.id,
        name: currentUser.name,
        color: getUserColor(currentUser.id),
      },
    );

    providerRef.current = provider;

    setState({
      ydoc: doc,
      awareness: provider.awareness,
      clearAndDelete: () => provider.clearAndDelete(),
    });

    return () => {
      provider.destroy();
      doc.destroy();
      providerRef.current = null;
      setState(null);
    };
  }, [ticketId, editorType, currentUser?.id, currentUser?.name]);

  return state;
}
