import { ReactRenderer } from "@tiptap/react";
import type { MentionNodeAttrs } from "@tiptap/extension-mention";
import type { SuggestionOptions, SuggestionProps } from "@tiptap/suggestion";
import {
  MentionSuggestionList,
  type MentionSuggestionListHandle,
} from "@/components/tickets/MentionSuggestionList";
import { filterMentionables, type MentionableUser } from "@/lib/mentions";

type MentionSuggestionProps = SuggestionProps<MentionableUser, MentionNodeAttrs>;
type ListProps = { items: MentionableUser[]; command: (attributes: { id: string; label: string }) => void };

const listProps = (props: MentionSuggestionProps): ListProps => ({ items: props.items, command: props.command });

/**
 * Houdt de actuele lijst collega's bij. De editor wordt maar één keer opgebouwd,
 * maar leest bij elke "@" de nieuwste lijst uit deze store.
 */
export class MentionUserStore {
  private users: MentionableUser[] = [];
  private currentUserId: string | undefined;

  update(users: MentionableUser[], currentUserId: string | undefined): void {
    this.users = users;
    this.currentUserId = currentUserId;
  }

  search(query: string): MentionableUser[] {
    return filterMentionables(this.users, query, { excludeUserId: this.currentUserId });
  }
}

/**
 * Suggestion-instellingen voor Tiptap's Mention-extensie: filtert collega's op wat er na "@" getypt is
 * en toont MentionSuggestionList in een zwevende popup onder de cursor.
 */
export function createMentionSuggestion(
  store: MentionUserStore,
): Omit<SuggestionOptions<MentionableUser, MentionNodeAttrs>, "editor"> {
  return {
    char: "@",
    items: ({ query }) => store.search(query),
    render: () => {
      let renderer: ReactRenderer<MentionSuggestionListHandle, ListProps> | null = null;
      let popup: HTMLDivElement | null = null;

      const place = (props: MentionSuggestionProps) => {
        const rect = props.clientRect?.();
        if (!popup || !rect) return;
        popup.style.top = `${rect.bottom + 4}px`;
        popup.style.left = `${rect.left}px`;
      };

      const close = () => {
        popup?.remove();
        renderer?.destroy();
        popup = null;
        renderer = null;
      };

      return {
        onStart: (props) => {
          const created = new ReactRenderer<MentionSuggestionListHandle, ListProps>(MentionSuggestionList, {
            props: listProps(props),
            editor: props.editor,
          });
          renderer = created;
          popup = document.createElement("div");
          popup.className = "mention-suggestion-popup";
          popup.appendChild(created.element);
          document.body.appendChild(popup);
          place(props);
        },
        onUpdate: (props) => {
          renderer?.updateProps(listProps(props));
          place(props);
        },
        onKeyDown: (props) => {
          if (props.event.key === "Escape") {
            close();
            return true;
          }
          return renderer?.ref?.onKeyDown(props) ?? false;
        },
        onExit: close,
      };
    },
  };
}
