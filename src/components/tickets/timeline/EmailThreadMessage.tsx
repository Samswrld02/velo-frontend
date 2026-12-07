"use client";

import { useState, type MouseEvent } from "react";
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
import { emailSnippet, messageAuthorName } from "@/lib/timeline";
import { cn } from "@/lib/utils";
import type { TicketMessage, User, Contact } from "@/api/types";

interface EmailThreadMessageProps {
  message: TicketMessage;
  defaultExpanded?: boolean;
  /** Alleen meegeven als Trello gekoppeld is; anders verdwijnt de menu-optie. */
  onTrelloClick?: (messageId: string) => void;
  onDelete?: (messageId: string) => void;
}

/** E-mailadres van de afzender, of null bij systeemberichten en onbekende afzenders. */
function authorEmailOf(message: TicketMessage): string | null {
  if (message.author_type === "system") return null;
  if (!message.author) return null;
  return (message.author as User | Contact).email ?? null;
}

/** Een e-mail of interne notitie in de tijdlijn. Klik op de kop om hem open of dicht te klappen. */
export function EmailThreadMessage({
  message,
  defaultExpanded = false,
  onTrelloClick,
  onDelete,
}: EmailThreadMessageProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Geen useMemo/useCallback nodig: de React Compiler onthoudt deze waarden en functies zelf.
  const authorName = messageAuthorName(message);
  const authorInitial = authorName.charAt(0).toUpperCase();
  const authorEmail = authorEmailOf(message);
  const snippet = emailSnippet(message.body);
  const date = new Date(message.created_at);

  const isInternal = message.visibility === "internal";
  const isAgent = message.author_type === "agent";
  const isContact = message.author_type === "contact";
  const isSystem = message.author_type === "system";

  function toggleExpanded() {
    setExpanded(!expanded);
  }

  function handleTrelloClick() {
    onTrelloClick?.(message.id);
  }

  function handleDeleteConfirm() {
    onDelete?.(message.id);
  }

  function handleDeleteDialogChange(open: boolean) {
    if (!open) setShowDeleteConfirm(false);
  }

  // Het menu zit in de klikbare kop; zonder dit klapt het bericht ook open of dicht.
  function stopClickFromReachingHeader(event: MouseEvent) {
    event.stopPropagation();
  }

  return (
    <>
    <div
      className={cn(
        "email-message",
        isInternal && "email-message--internal",
        !isInternal && "email-message--default",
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
              isSystem && "email-message__avatar-fallback--system",
            )}
          >
            {authorInitial}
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
          {/* Een <span>, want de trigger staat in de kop-<button> en een button in een
              button mag niet. nativeButton={false} laat Base UI de knop-toetsen
              (Enter/Spatie) zelf afhandelen. */}
          <DropdownMenuTrigger
            nativeButton={false}
            render={
              <span
                role="button"
                tabIndex={0}
                onClick={stopClickFromReachingHeader}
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
              <DropdownMenuItem onClick={() => setShowDeleteConfirm(true)}>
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

    <AlertDialog open={showDeleteConfirm} onOpenChange={handleDeleteDialogChange}>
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
