"use client";

import { useState, useCallback, useMemo } from "react";
import DOMPurify from "dompurify";
import { formatDistanceToNow, format } from "date-fns";
import { nl } from "date-fns/locale";
import {
  ChevronDown,
  ChevronRight,
  MoreVertical,
  Trash2,
  ExternalLink,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { TicketMessage, User, Contact } from "@/api/types";

interface EmailThreadMessageProps {
  message: TicketMessage;
  defaultExpanded?: boolean;
  onTrelloClick?: () => void;
  onDelete?: (id: string) => void;
}

function getAuthorName(message: TicketMessage): string {
  if (message.author_type === "system") return "Systeem";
  if (!message.author) return "Onbekend";
  return (message.author as User | Contact).name ?? "Onbekend";
}

function getAuthorEmail(message: TicketMessage): string | null {
  if (message.author_type === "system") return null;
  if (!message.author) return null;
  return (message.author as User | Contact).email ?? null;
}

function getAuthorInitial(name: string): string {
  return name.charAt(0).toUpperCase();
}

function stripAndTruncate(html: string, maxLength = 100): string {
  // Strip HTML tags but preserve newlines from block elements
  const withNewlines = html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|li|h[1-6]|tr|blockquote)>/gi, "\n")
    .replace(/<[^>]*>/g, " ");
  // Strip after signature markers (check BEFORE collapsing whitespace)
  const sigIndex = Math.min(
    ...["\n--\n", "\n-- \n", "\n___", "\n— "]
      .map((m) => withNewlines.indexOf(m))
      .filter((i) => i >= 0)
      .concat([withNewlines.length]),
  );
  const beforeSig = withNewlines.slice(0, sigIndex);
  // Now collapse whitespace for display
  const cleaned = beforeSig.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLength) return cleaned;
  return cleaned.slice(0, maxLength) + "…";
}

export function EmailThreadMessage({
  message,
  defaultExpanded = false,
  onTrelloClick,
  onDelete,
}: EmailThreadMessageProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  const authorName = useMemo(() => getAuthorName(message), [message]);
  const authorEmail = useMemo(() => getAuthorEmail(message), [message]);
  const snippet = useMemo(() => stripAndTruncate(message.body), [message.body]);
  const date = useMemo(() => new Date(message.created_at), [message.created_at]);

  const isInternal = message.visibility === "internal";
  const isAgent = message.author_type === "agent";
  const isContact = message.author_type === "contact";

  const toggleExpanded = useCallback(() => {
    setExpanded((prev) => !prev);
  }, []);

  const handleTrelloClick = useCallback(() => {
    onTrelloClick?.();
  }, [onTrelloClick]);

  const handleDelete = useCallback(() => {
    onDelete?.(message.id);
  }, [onDelete, message.id]);

  return (
    <div
      className={cn(
        "border rounded-lg transition-colors",
        isInternal
          ? "bg-yellow-50 dark:bg-yellow-950/20 border-yellow-200 dark:border-yellow-800"
          : "bg-card border-border hover:bg-muted/30",
      )}
    >
      {/* Header — always visible */}
      <button
        type="button"
        onClick={toggleExpanded}
        className="flex items-center gap-3 w-full p-3 text-left"
      >
        {expanded ? (
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
        )}

        <Avatar className="h-8 w-8 shrink-0">
          <AvatarFallback
            className={cn(
              "text-xs font-medium",
              isAgent && "bg-primary/10 text-primary",
              isContact && "bg-blue-500 text-white",
              message.author_type === "system" && "bg-muted text-muted-foreground",
            )}
          >
            {getAuthorInitial(authorName)}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium text-sm truncate">{authorName}</span>
            {isInternal && (
              <Badge
                variant="outline"
                className="bg-yellow-100 dark:bg-yellow-900 text-yellow-700 dark:text-yellow-300 border-yellow-300 dark:border-yellow-700 text-xs"
              >
                Interne notitie
              </Badge>
            )}
            {message.via && (
              <span className="text-xs text-muted-foreground">
                via {message.via}
              </span>
            )}
          </div>
          {!expanded && (
            <p className="text-sm text-muted-foreground truncate">{snippet}</p>
          )}
        </div>

        <Tooltip>
          <TooltipTrigger
            render={
              <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0" />
            }
          >
            {formatDistanceToNow(date, { addSuffix: true, locale: nl })}
          </TooltipTrigger>
          <TooltipContent>
            {format(date, "PPPp", { locale: nl })}
          </TooltipContent>
        </Tooltip>

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => e.stopPropagation()}
                className="shrink-0 p-1 rounded hover:bg-accent cursor-pointer"
              />
            }
          >
            <MoreVertical className="h-4 w-4 text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {onTrelloClick && (
              <DropdownMenuItem onClick={handleTrelloClick}>
                <ExternalLink className="h-4 w-4 mr-2" />
                Toevoegen aan Trello
              </DropdownMenuItem>
            )}
            {onDelete && (
              <DropdownMenuItem onClick={handleDelete}>
                <Trash2 className="h-4 w-4 mr-2" />
                Verwijderen
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </button>

      {/* Body — only when expanded */}
      {expanded && (
        <div className="px-3 pb-3 pl-[52px]">
          {authorEmail && (
            <p className="text-xs text-muted-foreground mb-2">{authorEmail}</p>
          )}
          <div
            className="prose prose-sm dark:prose-invert max-w-none break-words [&_img]:max-w-full [&_img]:h-auto"
            dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(message.body) }}
          />
        </div>
      )}
    </div>
  );
}
