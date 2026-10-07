import { parseMentions } from "@/lib/mentions";

/** Notitietekst waarin "@[Naam](id)" als mention-chip wordt getoond. */
export function MentionText({ content }: { content: string }) {
  return (
    <>
      {parseMentions(content).map((segment, index) =>
        segment.type === "mention" ? (
          <span key={index} className="notepad-entry__mention" data-user-id={segment.id}>
            @{segment.name}
          </span>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </>
  );
}
