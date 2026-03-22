import * as Y from "yjs";
import {
  Awareness,
  applyAwarenessUpdate,
  encodeAwarenessUpdate,
} from "y-protocols/awareness";
import {
  getEditorState,
  updateEditorState,
  deleteEditorState,
} from "@/api/editorState";
import type { PresenceChannel } from "laravel-echo";

/**
 * Bridges a Yjs Y.Doc to a Laravel Echo presence channel using whispers.
 *
 * - Broadcasts Yjs document updates via channel.whisper("yjs-update", ...)
 * - Listens for remote updates via channel.listenForWhisper("yjs-update", ...)
 * - Syncs awareness (cursor position, user name, color) via whispers
 * - Persists the full Yjs state to the backend periodically (debounced)
 * - Loads initial state from the REST API on construction
 */
export class YjsEchoProvider {
  readonly doc: Y.Doc;
  readonly awareness: Awareness;

  private channel: PresenceChannel;
  private ticketId: string;
  private editorType: "reply" | "note";
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private destroyed = false;

  /**
   * How long to wait (ms) after the last local update before persisting to the API.
   */
  private static readonly SAVE_DEBOUNCE_MS = 2000;

  /** Named whisper callbacks so we can remove only our listener on destroy. */
  private whisperUpdateHandler: (data: { type: string; update: string }) => void;
  private whisperAwarenessHandler: (data: { type: string; update: string }) => void;

  constructor(
    doc: Y.Doc,
    channel: PresenceChannel,
    ticketId: string,
    editorType: "reply" | "note",
    currentUser: { id: string; name: string; color: string },
  ) {
    this.doc = doc;
    this.channel = channel;
    this.ticketId = ticketId;
    this.editorType = editorType;
    this.awareness = new Awareness(doc);

    // Set local awareness state
    this.awareness.setLocalStateField("user", {
      name: currentUser.name,
      color: currentUser.color,
    });

    // Named callbacks for whisper listeners — stored so destroy() can remove
    // only this provider's listener without affecting the other provider
    // (reply + note share the same channel).
    this.whisperUpdateHandler = (data) => {
      if (data.type !== this.editorType) return;
      const update = this.base64ToUint8Array(data.update);
      Y.applyUpdate(this.doc, update, "remote");
    };

    this.whisperAwarenessHandler = (data) => {
      if (data.type !== this.editorType) return;
      const update = this.base64ToUint8Array(data.update);
      applyAwarenessUpdate(this.awareness, update, "remote");
    };

    // Listen for remote Yjs document updates
    this.channel.listenForWhisper("yjs-update", this.whisperUpdateHandler);

    // Listen for remote awareness updates
    this.channel.listenForWhisper("yjs-awareness", this.whisperAwarenessHandler);

    // Broadcast local updates to the channel
    this.doc.on("update", this.handleDocUpdate);

    // Broadcast local awareness changes
    this.awareness.on("update", this.handleAwarenessUpdate);

    // Load initial state from the REST API
    this.loadInitialState();
  }

  private handleDocUpdate = (update: Uint8Array, origin: unknown) => {
    if (origin === "remote" || this.destroyed) return;

    // Broadcast the delta to other clients
    this.channel.whisper("yjs-update", {
      type: this.editorType,
      update: this.uint8ArrayToBase64(update),
    });

    // Debounce save to API
    this.scheduleSave();
  };

  private handleAwarenessUpdate = (
    { added, updated, removed }: { added: number[]; updated: number[]; removed: number[] },
    origin: unknown,
  ) => {
    if (origin === "remote" || this.destroyed) return;

    const changedClients = added.concat(updated, removed);
    const update = encodeAwarenessUpdate(this.awareness, changedClients);
    this.channel.whisper("yjs-awareness", {
      type: this.editorType,
      update: this.uint8ArrayToBase64(update),
    });
  };

  private async loadInitialState(): Promise<void> {
    try {
      const response = await getEditorState(this.ticketId, this.editorType);
      if (response.state && !this.destroyed) {
        const state = this.base64ToUint8Array(response.state);
        Y.applyUpdate(this.doc, state, "remote");
      }
    } catch {
      // Initial state load failed — start with an empty doc
    }
  }

  private scheduleSave(): void {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
    }
    this.saveTimer = setTimeout(() => {
      this.persistState();
    }, YjsEchoProvider.SAVE_DEBOUNCE_MS);
  }

  private async persistState(): Promise<void> {
    if (this.destroyed) return;
    try {
      const state = Y.encodeStateAsUpdate(this.doc);
      await updateEditorState(
        this.ticketId,
        this.editorType,
        this.uint8ArrayToBase64(state),
      );
    } catch {
      // Persist failed — will retry on next update
    }
  }

  /**
   * Clear the Yjs doc and delete the persisted snapshot.
   * Called when a reply/note is sent successfully.
   */
  async clearAndDelete(): Promise<void> {
    // Clear the Yjs document — handleDocUpdate broadcasts the delta automatically
    this.doc.transact(() => {
      const fragment = this.doc.getXmlFragment("default");
      fragment.delete(0, fragment.length);
    });

    // Cancel the debounced save that handleDocUpdate just scheduled,
    // so the cleared state doesn't get re-persisted after we delete it.
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }

    // Delete persisted state
    try {
      await deleteEditorState(this.ticketId, this.editorType);
    } catch {
      // Deletion failure is non-critical
    }
  }

  /**
   * Clean up listeners and timers.
   */
  destroy(): void {
    // Stop reacting to new local updates
    this.doc.off("update", this.handleDocUpdate);
    this.awareness.off("update", this.handleAwarenessUpdate);

    // Cancel any pending debounced save
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }

    // Persist final state (fire-and-forget) — must happen before setting destroyed
    this.persistState();
    this.destroyed = true;

    // Tear down only our whisper listeners (not those of the other provider)
    this.channel.stopListeningForWhisper("yjs-update", this.whisperUpdateHandler);
    this.channel.stopListeningForWhisper("yjs-awareness", this.whisperAwarenessHandler);

    this.awareness.destroy();
  }

  private uint8ArrayToBase64(bytes: Uint8Array): string {
    let binary = "";
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  private base64ToUint8Array(base64: string): Uint8Array {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
}
