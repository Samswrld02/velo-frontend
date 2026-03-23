"use client";

import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { getTicketSuggestions } from "@/api/messages";
import type { SuggestedReply } from "@/api/messages";

interface ReplySuggestionsProps {
  ticketId: string;
  onInsert: (html: string) => void;
}

function SuggestionChip({
  suggestion,
  onInsert,
}: {
  suggestion: SuggestedReply;
  onInsert: (html: string) => void;
}) {
  const handleClick = useCallback(() => {
    const html = suggestion.body
      .split("\n\n")
      .map((paragraph) => `<p>${paragraph.replace(/\n/g, "<br>")}</p>`)
      .join("");
    onInsert(html);
  }, [suggestion.body, onInsert]);

  return (
    <button
      type="button"
      className="reply-suggestions__chip"
      onClick={handleClick}
      title={suggestion.body}
    >
      {suggestion.label}
    </button>
  );
}

export function ReplySuggestions({ ticketId, onInsert }: ReplySuggestionsProps) {
  const { data: suggestions = [], isLoading } = useQuery({
    queryKey: ["ticket-suggestions", ticketId],
    queryFn: () => getTicketSuggestions(ticketId),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="reply-suggestions reply-suggestions--loading">
        <Sparkles className="reply-suggestions__icon" />
        <span className="reply-suggestions__loading-text">Suggesties laden...</span>
      </div>
    );
  }

  if (suggestions.length === 0) {
    return null;
  }

  return (
    <div className="reply-suggestions">
      <Sparkles className="reply-suggestions__icon" />
      <div className="reply-suggestions__chips">
        {suggestions.map((suggestion, index) => (
          <SuggestionChip
            key={index}
            suggestion={suggestion}
            onInsert={onInsert}
          />
        ))}
      </div>
    </div>
  );
}
