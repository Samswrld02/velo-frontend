"use client";

import { useState, useCallback, useMemo, type MouseEvent } from "react";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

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
    setShowDeleteConfirm(true);
  }, []);

  const handleDeleteConfirm = useCallback(() => {
    onDelete?.(message.id);
  }, [onDelete, message.id]);

  const handleDeleteClose = useCallback((open: boolean) => {
    if (!open) setShowDeleteConfirm(false);
  }, []);

  const handleStopPropagation = useCallback((e: MouseEvent) => {
    e.stopPropagation();
  }, []);

  return (
    <>
    <div
      className={cn(
        "email-message",
        isInternal
          ? "email-message--internal"
          : "email-message--default",
      )}
    >
      {/* Header — always visible */}
      <button
        type="button"
        onClick={toggleExpanded}
        className="email-message__header"
      >
        {expanded ? (
          <ChevronDown className="icon icon--sm email-message__chevron" />
        ) : (
          <ChevronRight className="icon icon--sm email-message__chevron" />
        )}

        <Avatar className="email-message__avatar">
          <AvatarFallback
            className={cn(
              "email-message__avatar-fallback",
              isAgent && "email-message__avatar-fallback--agent",
              isContact && "email-message__avatar-fallback--contact",
              message.author_type === "system" && "email-message__avatar-fallback--system",
            )}
          >
            {getAuthorInitial(authorName)}
          </AvatarFallback>
        </Avatar>

        <div className="email-message__meta">
          <div className="email-message__meta-row">
            <span className="email-message__author">{authorName}</span>
            {isInternal && (
              <Badge
                variant="outline"
                className="email-message__internal-badge"
              >
                Interne notitie
              </Badge>
            )}
            {message.via && (
              <span className="email-message__via">
                via {message.via}
              </span>
            )}
          </div>
          {!expanded && (
            <p className="email-message__snippet">{snippet}</p>
          )}
        </div>

        <Tooltip>
          <TooltipTrigger
            render={
              <span className="email-message__timestamp" />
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
                onClick={handleStopPropagation}
                className="email-message__actions-trigger"
              />
            }
          >
            <MoreVertical className="icon icon--sm email-message__actions-icon" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {onTrelloClick && (
              <DropdownMenuItem onClick={handleTrelloClick}>
                <ExternalLink className="icon icon--sm dropdown-menu__item-icon" />
                Toevoegen aan Trello
              </DropdownMenuItem>
            )}
            {onDelete && (
              <DropdownMenuItem onClick={handleDelete}>
                <Trash2 className="icon icon--sm dropdown-menu__item-icon" />
                Verwijderen
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </button>

      {/* Body — only when expanded */}
      {expanded && (
        <div className="email-message__body">
          {authorEmail && (
            <p className="email-message__author-email">{authorEmail}</p>
          )}
          <div
            className="email-message__content prose"
            dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(message.body) }}
          />
        </div>
      )}
    </div>

    <AlertDialog open={showDeleteConfirm} onOpenChange={handleDeleteClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Bericht verwijderen</AlertDialogTitle>
          <AlertDialogDescription>
            Weet je zeker dat je dit bericht wilt verwijderen? Dit kan niet
            ongedaan worden gemaakt.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Annuleren</AlertDialogCancel>
          <AlertDialogAction onClick={handleDeleteConfirm}>
            Verwijderen
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
}
