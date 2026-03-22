"use client";

import { useEffect, useRef, useState } from "react";
import * as Y from "yjs";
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
 * Accepts an already-joined PresenceChannel — the caller is responsible for
 * joining/leaving the channel so that a single channel is shared across
 * multiple providers (reply + note) and the presence UI.
 *
 * Returns the Y.Doc and Awareness instance to pass into <RichTextEditor />.
 * Returns null while the channel/provider are not yet ready.
 */
export function useCollaborativeEditor(
  ticketId: string,
  editorType: "reply" | "note",
  currentUser: { id: string; name: string } | null,
  channel: PresenceChannel | null,
): CollaborativeEditorState | null {
  const providerRef = useRef<YjsEchoProvider | null>(null);
  const [state, setState] = useState<CollaborativeEditorState | null>(null);

  useEffect(() => {
    if (!currentUser || !channel) return;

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
  }, [ticketId, editorType, currentUser?.id, currentUser?.name, channel]);

  return state;
}
