"use client";

import { useEffect, useState } from "react";
import * as Y from "yjs";
import { YjsEchoProvider } from "@/lib/YjsEchoProvider";
import { getUserColor } from "@/lib/userColor";
import type { Awareness } from "y-protocols/awareness";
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
  const [state, setState] = useState<CollaborativeEditorState | null>(null);

  const userId = currentUser?.id;
  const userName = currentUser?.name;

  useEffect(() => {
    if (!userId || userName === undefined || !channel) return;

    const doc = new Y.Doc();

    const provider = new YjsEchoProvider(
      doc,
      channel,
      ticketId,
      editorType,
      {
        id: userId,
        name: userName,
        color: getUserColor(userId),
      },
    );

    // Publishing the provider created for this channel is the point of the effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState({
      ydoc: doc,
      awareness: provider.awareness,
      clearAndDelete: () => provider.clearAndDelete(),
    });

    return () => {
      provider.destroy();
      doc.destroy();
      setState(null);
    };
  }, [ticketId, editorType, userId, userName, channel]);

  return state;
}
