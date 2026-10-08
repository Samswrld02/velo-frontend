"use client";

import { use, useState, useCallback, useEffect, useMemo, useRef, useId } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { nl } from "date-fns/locale";
import {
  ArrowLeft,
  Clock,
  Inbox,
  Mail,
  Send,
  StickyNote,
  User,
} from "lucide-react";
import { toast } from "sonner";

import echo from "@/lib/echo";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "@/contexts/OrganizationContext";
import { useCollaborativeEditor } from "@/hooks/useCollaborativeEditor";
import type { PresenceChannel } from "laravel-echo";
import type { TicketNotepadEntry, EmailTemplate } from "@/api/types";
import { getProfiles } from "@/api/profiles";
import { useMentionableUsers } from "@/hooks/useMentionableUsers";
import {
  getTicket,
  updateTicket,
  getTicketNotepadEntries,
  getTicketActivity,
  createNotepadEntry,
  updateNotepadEntry,
  deleteNotepadEntry,
  reorderNotepadEntries,
  getTicketAssignees,
  addTicketAssignee,
  removeTicketAssignee,
} from "@/api/tickets";
import {
  getMessages,
  sendReply,
  createInternalNote,
  deleteMessage,
} from "@/api/messages";
import { getEmailTemplates } from "@/api/emailTemplates";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  STATUS_LABELS,
  PRIORITY_LABELS,
  TICKET_TYPE_LABELS,
  CHANNEL_LABELS,
} from "@/lib/labels";
import { StatusBadge } from "@/components/tickets/StatusBadge";
import { PriorityBadge } from "@/components/tickets/PriorityBadge";
import { SlaDeadlineBadge } from "@/components/tickets/SlaDeadlineBadge";
import { TicketTimeline } from "@/components/tickets/timeline/TicketTimeline";
import { buildTimeline, parseTicketLink } from "@/lib/timeline";
import { RichTextEditor } from "@/components/tickets/RichTextEditor";
import type { RichTextEditorHandle } from "@/components/tickets/RichTextEditor";
import { ReplySuggestions } from "@/components/tickets/ReplySuggestions";
import { AssigneeSelector } from "@/components/tickets/AssigneeSelector";
import { TagSelector } from "@/components/tickets/TagSelector";
import { TicketNotepad } from "@/components/tickets/TicketNotepad";
import { TrelloModal } from "@/components/tickets/TrelloModal";
import { AgentPresenceBanner } from "@/components/tickets/AgentPresenceBanner";
import type { PresenceUser } from "@/components/tickets/AgentPresenceBanner";
import { AutomationLogTab } from "@/components/tickets/AutomationLogTab";
import { TemplatePicker } from "@/components/tickets/TemplatePicker";

function TrelloIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <rect x="6" y="6" width="4" height="10" rx="1" />
      <rect x="14" y="6" width="4" height="6" rx="1" />
    </svg>
  );
}

export default function TicketDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; entry?: string; message?: string }>;
}) {
  const { id } = use(params);
  // Deep link vanuit een melding: ?tab=timeline&entry={id} of &message={id}
  const link = parseTicketLink(use(searchParams));
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { currentOrganization } = useOrganization();

  const [replyBody, setReplyBody] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [composerTab, setComposerTab] = useState<string>("reply");
  const [mainTab, setMainTab] = useState<string>(link.tab);
  const [timelineHighlightId, setTimelineHighlightId] = useState(
    link.tab === "timeline" ? link.highlightedId : undefined,
  );
  const [notepadHighlightId, setNotepadHighlightId] = useState(
    link.tab === "notepad" ? link.highlightedId : undefined,
  );
  const [lastLink, setLastLink] = useState(link);
  // Nieuwe link terwijl dit ticket al open is (bijv. tweede melding): opnieuw naar het juiste item.
  if (link.tab !== lastLink.tab || link.highlightedId !== lastLink.highlightedId) {
    setLastLink(link);
    setMainTab(link.tab);
    if (link.tab === "timeline") setTimelineHighlightId(link.highlightedId);
    if (link.tab === "notepad") setNotepadHighlightId(link.highlightedId);
  }
  const [trelloOpen, setTrelloOpen] = useState(false);
  const [trelloMessageId, setTrelloMessageId] = useState<string | undefined>();
  const [viewingAgents, setViewingAgents] = useState<PresenceUser[]>([]);
  const [presenceChannel, setPresenceChannel] =
    useState<PresenceChannel | null>(null);
  const replyEditorRef = useRef<RichTextEditorHandle | null>(null);
  const justSentRef = useRef(false);
  const justSentTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [politeAnnouncement, setPoliteAnnouncement] = useState("");
  const [assertiveAnnouncement, setAssertiveAnnouncement] = useState("");

  const announcePolite = useCallback((message: string) => {
    setPoliteAnnouncement("");
    requestAnimationFrame(() => setPoliteAnnouncement(message));
  }, []);

  const announceAssertive = useCallback((message: string) => {
    setAssertiveAnnouncement("");
    requestAnimationFrame(() => setAssertiveAnnouncement(message));
  }, []);

  const collabUser = user ? { id: user.id, name: user.name } : null;
  const replyCollab = useCollaborativeEditor(
    id,
    "reply",
    collabUser,
    presenceChannel,
  );
  const noteCollab = useCollaborativeEditor(
    id,
    "note",
    collabUser,
    presenceChannel,
  );

  const {
    data: ticket,
    isLoading: isLoadingTicket,
    isError: isTicketError,
    error: ticketError,
  } = useQuery({
    queryKey: ["ticket", id],
    queryFn: () => getTicket(id),
  });

  const { data: messages = [], isLoading: isLoadingMessages } = useQuery({
    queryKey: ["ticket-messages", id],
    queryFn: () => getMessages(id),
  });

  const { data: notepadEntries = [] } = useQuery({
    queryKey: ["ticket-notepad", id],
    queryFn: () => getTicketNotepadEntries(id),
  });

  const { data: activity = [] } = useQuery({
    queryKey: ["ticket-activity", id],
    queryFn: () => getTicketActivity(id),
  });

  const { data: profiles = [] } = useQuery({
    queryKey: ["profiles"],
    queryFn: getProfiles,
  });
  const { data: mentionableUsers = [] } = useMentionableUsers();

  const timelineItems = useMemo(
    () => buildTimeline({ messages, notes: notepadEntries, activity }),
    [messages, notepadEntries, activity],
  );
  const authorNames = useMemo(
    () => Object.fromEntries(profiles.map((profile) => [profile.id, profile.name])),
    [profiles],
  );

  const { data: assignees = [] } = useQuery({
    queryKey: ["ticket-assignees", id],
    queryFn: () => getTicketAssignees(id),
  });

  const { data: emailTemplates = [] } = useQuery({
    queryKey: ["email-templates"],
    queryFn: getEmailTemplates,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (isTicketError) {
      const status = (ticketError as { response?: { status?: number } })
        ?.response?.status;
      toast.error(
        status === 403
          ? "Geen toegang tot dit ticket."
          : "Ticket niet gevonden.",
      );
      router.replace("/tickets");
    }
  }, [isTicketError, ticketError, router]);

  useEffect(() => {
    if (!echo || !id || !user) return;

    const privateChannel = echo.private(`ticket.${id}`);
    function handleMessageCreated() {
      queryClient.invalidateQueries({ queryKey: ["ticket-messages", id] });
      queryClient.invalidateQueries({ queryKey: ["ticket", id] });
      queryClient.invalidateQueries({ queryKey: ["ticket-activity", id] });
      if (justSentRef.current) {
        justSentRef.current = false;
        if (justSentTimeoutRef.current) {
          clearTimeout(justSentTimeoutRef.current);
          justSentTimeoutRef.current = null;
        }
      } else {
        announcePolite("Nieuw bericht ontvangen");
      }
    }
    privateChannel.listen("MessageCreated", handleMessageCreated);

    const channel = echo.join(`ticket.${id}`) as unknown as PresenceChannel;
    // Exposing the joined presence channel to the editors is the point of this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPresenceChannel(channel);

    channel
      .here((users: PresenceUser[]) => {
        const unique = Array.from(
          new Map(users.map((u) => [u.id, u])).values(),
        );
        setViewingAgents(unique.filter((u) => u.id !== user.id));
      })
      .joining((joiningUser: PresenceUser) => {
        if (joiningUser.id !== user.id) {
          setViewingAgents((prev) => [
            ...prev.filter((u) => u.id !== joiningUser.id),
            joiningUser,
          ]);
        }
      })
      .leaving((leavingUser: PresenceUser) => {
        setViewingAgents((prev) => prev.filter((u) => u.id !== leavingUser.id));
      });

    return () => {
      setPresenceChannel(null);
      echo?.leave(`ticket.${id}`);
      if (justSentTimeoutRef.current) {
        clearTimeout(justSentTimeoutRef.current);
        justSentTimeoutRef.current = null;
      }
    };
  }, [id, user, queryClient, announcePolite]);

  const updateMutation = useMutation({
    mutationFn: (data: Parameters<typeof updateTicket>[1]) =>
      updateTicket(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket", id] });
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      queryClient.invalidateQueries({ queryKey: ["ticket-activity", id] });
    },
    onError: () => {
      toast.error("Kon ticket niet bijwerken");
    },
  });

  const replyMutation = useMutation({
    mutationFn: (body: string) => sendReply(id, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket-messages", id] });
      setReplyBody("");
      replyCollab?.clearAndDelete();
      toast.success("Antwoord verzonden");
      justSentRef.current = true;
      justSentTimeoutRef.current = setTimeout(() => {
        justSentRef.current = false;
        justSentTimeoutRef.current = null;
      }, 10_000);
    },
    onError: () => {
      toast.error("Kon antwoord niet verzenden");
    },
  });

  const noteMutation = useMutation({
    mutationFn: (body: string) => createInternalNote(id, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket-messages", id] });
      setNoteBody("");
      noteCollab?.clearAndDelete();
      toast.success("Interne notitie toegevoegd");
      justSentRef.current = true;
      justSentTimeoutRef.current = setTimeout(() => {
        justSentRef.current = false;
        justSentTimeoutRef.current = null;
      }, 10_000);
    },
    onError: () => {
      toast.error("Kon notitie niet toevoegen");
    },
  });

  const deleteMessageMutation = useMutation({
    mutationFn: (messageId: string) => deleteMessage(id, messageId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket-messages", id] });
      toast.success("Bericht verwijderd");
      announceAssertive("Bericht verwijderd");
    },
    onError: () => {
      toast.error("Kon bericht niet verwijderen");
    },
  });

  const addAssigneeMutation = useMutation({
    mutationFn: (userId: string) => addTicketAssignee(id, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket-assignees", id] });
      queryClient.invalidateQueries({ queryKey: ["ticket-activity", id] });
      announcePolite("Medewerker toegevoegd aan ticket");
    },
    onError: () => {
      toast.error("Kon medewerker niet toewijzen");
    },
  });

  const removeAssigneeMutation = useMutation({
    mutationFn: (assigneeId: string) => removeTicketAssignee(id, assigneeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket-assignees", id] });
      queryClient.invalidateQueries({ queryKey: ["ticket-activity", id] });
      announcePolite("Medewerker verwijderd van ticket");
    },
    onError: () => {
      toast.error("Kon medewerker niet verwijderen");
    },
  });

  const addNotepadMutation = useMutation({
    mutationFn: (payload: Record<string, unknown> | FormData) =>
      createNotepadEntry(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket-notepad", id] });
    },
  });

  const updateNotepadMutation = useMutation({
    mutationFn: ({
      entryId,
      ...data
    }: {
      entryId: string;
      content?: string;
      language?: string;
    }) => updateNotepadEntry(id, entryId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket-notepad", id] });
    },
  });

  const deleteNotepadMutation = useMutation({
    mutationFn: (entryId: string) => deleteNotepadEntry(id, entryId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket-notepad", id] });
    },
  });

  const reorderNotepadMutation = useMutation({
    mutationFn: (entryIds: string[]) => reorderNotepadEntries(id, entryIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket-notepad", id] });
    },
  });

  const handleBack = useCallback(
    () => (window.history.length > 1 ? router.back() : router.push("/tickets")),
    [router],
  );

  const handleSendReply = useCallback(() => {
    const body = replyBody.trim();
    if (!body || body === "<p></p>") return;
    // Signature resolution: per-org override → resolved org template → legacy global
    const orgTemplate = currentOrganization?.signature_template;
    const resolvedTemplate =
      orgTemplate && user
        ? orgTemplate
            .replace(/\{name\}/g, user.name ?? "")
            .replace(/\{function\}/g, user.function_title ?? "")
            .replace(/\{email\}/g, user.email ?? "")
            .replace(/\{phone\}/g, user.phone ?? "")
        : null;
    const signature =
      user?.organization_email_signature ??
      resolvedTemplate ??
      user?.email_signature;
    // Inline styles required — email HTML rendered by recipient mail clients without access to app CSS
    const fullBody = signature
      ? `${body}<br><p style="color:#6b7280;font-style:italic;white-space:pre-wrap">${signature}</p>`
      : body;
    replyMutation.mutate(fullBody);
  }, [replyBody, replyMutation, user, currentOrganization?.signature_template]);

  const handleSendNote = useCallback(() => {
    const body = noteBody.trim();
    if (!body || body === "<p></p>") return;
    noteMutation.mutate(body);
  }, [noteBody, noteMutation]);

  const clearAiField = useCallback(
    (field: string) => {
      queryClient.setQueryData(
        ["ticket", id],
        (old: import("@/api/types").Ticket | undefined) =>
          old
            ? {
                ...old,
                ai_classified_fields:
                  old.ai_classified_fields?.filter((f) => f !== field) ?? null,
              }
            : old,
      );
    },
    [queryClient, id],
  );

  const handleStatusChange = useCallback(
    (value: string | null) => {
      if (value) {
        updateMutation.mutate(
          { status: value },
          {
            onSuccess: () =>
              announcePolite(
                `Status gewijzigd naar ${STATUS_LABELS[value] ?? value}`,
              ),
          },
        );
      }
    },
    [updateMutation, announcePolite],
  );

  const handlePriorityChange = useCallback(
    (value: string | null) => {
      if (value) {
        clearAiField("priority");
        updateMutation.mutate(
          { priority: value },
          {
            onSuccess: () =>
              announcePolite(
                `Prioriteit gewijzigd naar ${PRIORITY_LABELS[value] ?? value}`,
              ),
          },
        );
      }
    },
    [updateMutation, announcePolite, clearAiField],
  );

  const handleTypeChange = useCallback(
    (value: string | null) => {
      if (value) {
        clearAiField("type");
        updateMutation.mutate(
          { type: value },
          {
            onSuccess: () =>
              announcePolite(
                `Type gewijzigd naar ${TICKET_TYPE_LABELS[value] ?? value}`,
              ),
          },
        );
      }
    },
    [updateMutation, announcePolite, clearAiField],
  );

  const handleChannelChange = useCallback(
    (value: string | null) => {
      if (value) {
        updateMutation.mutate(
          { channel: value },
          {
            onSuccess: () =>
              announcePolite(
                `Kanaal gewijzigd naar ${CHANNEL_LABELS[value] ?? value}`,
              ),
          },
        );
      }
    },
    [updateMutation, announcePolite],
  );

  const handleTagsChange = useCallback(
    (tags: string[]) => {
      clearAiField("tags");
      updateMutation.mutate({ tags });
    },
    [updateMutation, clearAiField],
  );

  const handleCategoryChange = useCallback(
    (value: string) => {
      clearAiField("category");
      updateMutation.mutate(
        { category: value || null },
        {
          onSuccess: () =>
            announcePolite(`Categorie gewijzigd naar ${value || "leeg"}`),
        },
      );
    },
    [updateMutation, announcePolite, clearAiField],
  );

  const handleAddAssignee = useCallback(
    (userId: string) => {
      addAssigneeMutation.mutate(userId);
    },
    [addAssigneeMutation],
  );

  const handleRemoveAssignee = useCallback(
    (assigneeId: string) => {
      removeAssigneeMutation.mutate(assigneeId);
    },
    [removeAssigneeMutation],
  );
  const handleDeleteMessage = useCallback(
    (messageId: string) => {
      deleteMessageMutation.mutate(messageId);
    },
    [deleteMessageMutation],
  );

  const handleNotepadAdd = useCallback(
    (entryType: "text" | "code" | "file" | "image", file?: File) => {
      if ((entryType === "file" || entryType === "image") && file) {
        const formData = new FormData();
        formData.append("entry_type", entryType);
        formData.append("file", file);
        addNotepadMutation.mutate(formData);
      } else {
        addNotepadMutation.mutate({
          entry_type: entryType,
          ...(entryType === "code" ? { language: "plaintext" } : {}),
        });
      }
    },
    [addNotepadMutation],
  );

  const handleNotepadUpdate = useCallback(
    (entryId: string, data: { content?: string; language?: string }) => {
      updateNotepadMutation.mutate({ entryId, ...data });
    },
    [updateNotepadMutation],
  );
  const handleNotepadDelete = useCallback(
    (entryId: string) => {
      deleteNotepadMutation.mutate(entryId);
    },
    [deleteNotepadMutation],
  );

  const handleNotepadReorder = useCallback(
    (entryIds: string[]) => {
      queryClient.setQueryData<TicketNotepadEntry[]>(
        ["ticket-notepad", id],
        (old) => {
          if (!old) return old;
          const map = new Map(old.map((e) => [e.id, e]));
          return entryIds
            .map((eid) => map.get(eid))
            .filter((e): e is TicketNotepadEntry => !!e);
        },
      );
      reorderNotepadMutation.mutate(entryIds);
    },
    [queryClient, id, reorderNotepadMutation],
  );

  const handleTrelloOpen = useCallback(() => {
    setTrelloOpen(true);
  }, []);
  const handleTrelloClick = useCallback((messageId: string) => {
    setTrelloMessageId(messageId);
    setTrelloOpen(true);
  }, []);
  const handleTrelloOpenChange = useCallback((open: boolean) => {
    setTrelloOpen(open);
    if (!open) setTrelloMessageId(undefined);
  }, []);
  const handleReplyChange = useCallback((html: string) => {
    setReplyBody(html);
  }, []);
  const handleNoteChange = useCallback((html: string) => {
    setNoteBody(html);
  }, []);
  const handleReplyEditorReady = useCallback((handle: RichTextEditorHandle) => {
    replyEditorRef.current = handle;
  }, []);
  const handleInsertSuggestion = useCallback((html: string) => {
    setReplyBody(html);
    replyEditorRef.current?.setContent(html);
  }, []);
  const handleInsertTemplate = useCallback((template: EmailTemplate) => {
    setReplyBody(template.body_html);
    replyEditorRef.current?.setContent(template.body_html);
  }, []);
  const handleComposerTabChange = useCallback((value: string | null) => {
    if (value) setComposerTab(value);
  }, []);
  const handleMainTabChange = useCallback((value: string | null) => {
    if (value) setMainTab(value);
  }, []);
  const handleOpenInNotepad = useCallback((entryId: string) => {
    setNotepadHighlightId(entryId);
    setMainTab("notepad");
  }, []);

  if (isLoadingTicket) {
    return (
      <div className="ticket-detail">
        <div className="stack stack--gap-4">
          <Skeleton className="ticket-detail__skel-title" />
          <Skeleton className="ticket-detail__skel-subtitle" />
          <div className="ticket-detail__grid">
            <div className="stack stack--gap-4">
              <Skeleton className="ticket-detail__skel-card-lg" />
              <Skeleton className="ticket-detail__skel-card-md" />
            </div>
            <div className="stack stack--gap-4">
              <Skeleton className="ticket-detail__skel-card-md" />
              <Skeleton className="ticket-detail__skel-card-sm" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="ticket-detail">
        <div className="ticket-detail__not-found">
          <p>Ticket niet gevonden.</p>
          <button className="ticket-detail__back-btn" onClick={handleBack}>
            <ArrowLeft />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="ticket-detail">
      {/* Header */}
      <div className="ticket-detail__header">
        <button className="ticket-detail__back-btn" onClick={handleBack}>
          <ArrowLeft />
        </button>
        <div className="ticket-detail__header-info">
          <div className="ticket-detail__header-badges">
            <span className="ticket-detail__ticket-number">
              #{ticket.ticket_number}
            </span>
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
          </div>
          <h1 className="ticket-detail__subject">{ticket.subject}</h1>
        </div>
        <button
          className="ticket-detail__trello-btn"
          onClick={handleTrelloOpen}
        >
          <TrelloIcon className="ticket-detail__trello-icon" />
          Trello
        </button>
      </div>

      <AgentPresenceBanner agents={viewingAgents} />

      {/* Screen reader live regions — placed early in DOM per W3C guidance */}
      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        {politeAnnouncement}
      </div>
      <div className="visually-hidden" aria-live="assertive" aria-atomic="true">
        {assertiveAnnouncement}
      </div>

      <div className="ticket-detail__grid">
        {/* Main content */}
        <div className="ticket-detail__main">
          <Tabs value={mainTab} onValueChange={handleMainTabChange}>
            <TabsList variant="line">
              <TabsTrigger value="timeline">Tijdlijn</TabsTrigger>
              <TabsTrigger value="notepad">Notitieblok</TabsTrigger>
              <TabsTrigger value="automation">Automatisering</TabsTrigger>
            </TabsList>

            <TabsContent
              value="timeline"
              className="stack stack--gap-4 ticket-detail__tab-panel"
            >
              {/* Email Thread */}
              <div className="ticket-detail__card">
                <div className="ticket-detail__card-header">
                  <Mail className="ticket-detail__card-header-icon" />
                  <h2 className="ticket-detail__card-heading">Tijdlijn</h2>
                  <span className="ticket-detail__card-header-count">
                    ({timelineItems.length})
                  </span>
                </div>
                {isLoadingMessages ? (
                  <div className="stack stack--gap-3 ticket-detail__card-body">
                    <Skeleton className="ticket-detail__skel-message" />
                    <Skeleton className="ticket-detail__skel-message" />
                  </div>
                ) : (
                  <TicketTimeline
                    items={timelineItems}
                    authorNames={authorNames}
                    highlightedId={timelineHighlightId}
                    onOpenInNotepad={handleOpenInNotepad}
                    onTrelloClick={handleTrelloClick}
                    onDeleteMessage={handleDeleteMessage}
                  />
                )}
              </div>

              {/* AI Reply Suggestions */}
              {composerTab === "reply" && (
                <ReplySuggestions
                  ticketId={id}
                  onInsert={handleInsertSuggestion}
                />
              )}

              {/* Composer */}
              <div className="ticket-detail__card">
                <Tabs
                  value={composerTab}
                  onValueChange={handleComposerTabChange}
                >
                  <div className="ticket-detail__composer-tabs-wrapper">
                    <TabsList variant="line">
                      <TabsTrigger value="reply">Antwoord</TabsTrigger>
                      <TabsTrigger value="note">Interne notitie</TabsTrigger>
                    </TabsList>
                  </div>

                  <TabsContent
                    value="reply"
                    className="stack stack--gap-3 ticket-detail__card-body"
                  >
                    <RichTextEditor
                      content={replyBody}
                      onChange={handleReplyChange}
                      placeholder="Typ je antwoord..."
                      onReady={handleReplyEditorReady}
                      ydoc={replyCollab?.ydoc}
                      awareness={replyCollab?.awareness}
                    />
                    {(() => {
                      const orgTemplate =
                        currentOrganization?.signature_template;
                      const resolved =
                        orgTemplate && user
                          ? orgTemplate
                              .replace(/\{name\}/g, user.name ?? "")
                              .replace(
                                /\{function\}/g,
                                user.function_title ?? "",
                              )
                              .replace(/\{email\}/g, user.email ?? "")
                              .replace(/\{phone\}/g, user.phone ?? "")
                          : null;
                      const sig =
                        user?.organization_email_signature ??
                        resolved ??
                        user?.email_signature;
                      return sig ? (
                        <div className="ticket-detail__signature">{sig}</div>
                      ) : null;
                    })()}
                    <div className="ticket-detail__submit-row">
                      <TemplatePicker
                        templates={emailTemplates}
                        onSelect={handleInsertTemplate}
                      />
                      <Button
                        size="sm"
                        onClick={handleSendReply}
                        disabled={
                          replyMutation.isPending ||
                          !replyBody.trim() ||
                          replyBody.trim() === "<p></p>"
                        }
                        className="ticket-detail__send-btn"
                      >
                        <Send /> Versturen
                      </Button>
                    </div>
                  </TabsContent>

                  <TabsContent
                    value="note"
                    className="stack stack--gap-3 ticket-detail__card-body"
                  >
                    <div className="ticket-detail__note-warning">
                      Interne notities zijn alleen zichtbaar voor medewerkers.
                    </div>
                    <RichTextEditor
                      content={noteBody}
                      onChange={handleNoteChange}
                      placeholder="Typ je interne notitie... (@ om een collega te vermelden)"
                      ydoc={noteCollab?.ydoc}
                      awareness={noteCollab?.awareness}
                      mentionUsers={mentionableUsers}
                      currentUserId={user?.id}
                    />
                    <div className="ticket-detail__submit-row">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={handleSendNote}
                        disabled={
                          noteMutation.isPending ||
                          !noteBody.trim() ||
                          noteBody.trim() === "<p></p>"
                        }
                        className="ticket-detail__send-btn"
                      >
                        <StickyNote /> Notitie toevoegen
                      </Button>
                    </div>
                  </TabsContent>
                </Tabs>
              </div>
            </TabsContent>

            <TabsContent value="notepad" className="ticket-detail__tab-panel">
              <div className="ticket-detail__card ticket-detail__card--padded">
                <h3 className="ticket-detail__card-heading ticket-detail__card-heading--mb">
                  Kladblok
                </h3>
                <TicketNotepad
                  entries={notepadEntries}
                  highlightedEntryId={notepadHighlightId}
                  onAdd={handleNotepadAdd}
                  onUpdate={handleNotepadUpdate}
                  onDelete={handleNotepadDelete}
                  onReorder={handleNotepadReorder}
                />
              </div>
            </TabsContent>

            <TabsContent
              value="automation"
              className="ticket-detail__tab-panel"
            >
              <AutomationLogTab ticketId={id} />
            </TabsContent>
          </Tabs>
        </div>

        {/* Sidebar */}
        <div className="ticket-detail__sidebar">
          {/* Ticket properties */}
          <div className="ticket-detail__card ticket-detail__card--padded">
            <h3 className="ticket-detail__card-heading ticket-detail__card-heading--mb">
              Details
            </h3>

            <div className="stack stack--gap-3">
              <SidebarField label="Status">
                <Select
                  value={ticket.status}
                  onValueChange={handleStatusChange}
                >
                  <SelectTrigger size="sm">
                    <SelectValue>
                      {STATUS_LABELS[ticket.status] ?? ticket.status}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">Nieuw</SelectItem>
                    <SelectItem value="in_progress">In behandeling</SelectItem>
                    <SelectItem value="on_hold">In wacht</SelectItem>
                    <SelectItem value="waiting_for_customer">
                      Wacht op klant
                    </SelectItem>
                    <SelectItem value="resolved">Opgelost</SelectItem>
                    <SelectItem value="closed">Gesloten</SelectItem>
                  </SelectContent>
                </Select>
              </SidebarField>

              <SidebarField
                label="Prioriteit"
                isAutoClassified={ticket.ai_classified_fields?.includes(
                  "priority",
                )}
              >
                <Select
                  value={ticket.priority}
                  onValueChange={handlePriorityChange}
                >
                  <SelectTrigger size="sm">
                    <SelectValue>
                      {PRIORITY_LABELS[ticket.priority] ?? ticket.priority}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Laag</SelectItem>
                    <SelectItem value="normal">Normaal</SelectItem>
                    <SelectItem value="high">Hoog</SelectItem>
                    <SelectItem value="critical">Kritiek</SelectItem>
                  </SelectContent>
                </Select>
              </SidebarField>

              <SidebarField
                label="Type"
                isAutoClassified={ticket.ai_classified_fields?.includes("type")}
              >
                <Select value={ticket.type} onValueChange={handleTypeChange}>
                  <SelectTrigger size="sm">
                    <SelectValue>
                      {TICKET_TYPE_LABELS[ticket.type] ?? ticket.type}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="incident">Incident</SelectItem>
                    <SelectItem value="question">Vraag</SelectItem>
                    <SelectItem value="task">Taak</SelectItem>
                    <SelectItem value="change">Wijziging</SelectItem>
                  </SelectContent>
                </Select>
              </SidebarField>

              <SidebarField
                label="Categorie"
                isAutoClassified={ticket.ai_classified_fields?.includes(
                  "category",
                )}
              >
                <CategoryInput
                  value={ticket.category ?? ""}
                  onChange={handleCategoryChange}
                />
              </SidebarField>

              <SidebarField label="Kanaal">
                <Select
                  value={ticket.channel}
                  onValueChange={handleChannelChange}
                >
                  <SelectTrigger size="sm">
                    <SelectValue>
                      {CHANNEL_LABELS[ticket.channel] ?? ticket.channel}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="email">E-mail</SelectItem>
                    <SelectItem value="portal">Portaal</SelectItem>
                    <SelectItem value="api">API</SelectItem>
                    <SelectItem value="phone">Telefoon</SelectItem>
                    <SelectItem value="chat">Chat</SelectItem>
                  </SelectContent>
                </Select>
              </SidebarField>
            </div>

            <div className="ticket-detail__sidebar-divider" />

            {ticket.requester && (
              <>
                <SidebarField label="Aanvrager">
                  <div className="ticket-detail__sidebar-row">
                    <User className="ticket-detail__sidebar-icon" />
                    <div className="ticket-detail__sidebar-requester-info">
                      <div className="ticket-detail__sidebar-value ticket-detail__sidebar-value--bold">
                        {ticket.requester.name ?? ticket.requester.email}
                      </div>
                      <div className="ticket-detail__sidebar-value ticket-detail__sidebar-value--secondary">
                        {ticket.requester.email}
                      </div>
                    </div>
                  </div>
                </SidebarField>
                <div className="ticket-detail__sidebar-divider" />
              </>
            )}

            {ticket.inbox && (
              <>
                <SidebarField label="Inbox">
                  <div className="ticket-detail__sidebar-row ticket-detail__sidebar-row--compact">
                    <Inbox className="ticket-detail__sidebar-icon" />
                    <span>{ticket.inbox.name}</span>
                  </div>
                </SidebarField>
                <div className="ticket-detail__sidebar-divider" />
              </>
            )}

            <SidebarField label="Aangemaakt">
              <div className="ticket-detail__sidebar-meta">
                <Clock />
                {format(new Date(ticket.created_at), "d MMM yyyy HH:mm", {
                  locale: nl,
                })}
              </div>
            </SidebarField>

            {ticket.resolved_at && (
              <SidebarField label="Opgelost">
                <div className="ticket-detail__sidebar-meta">
                  <Clock />
                  {format(new Date(ticket.resolved_at), "d MMM yyyy HH:mm", {
                    locale: nl,
                  })}
                </div>
              </SidebarField>
            )}

            {(ticket.sla_deadline || ticket.sla_breached) && (
              <SidebarField label="SLA Deadline">
                <div className="stack stack--gap-1">
                  {ticket.sla_deadline && (
                    <div className="ticket-detail__sidebar-meta">
                      <Clock />
                      {format(
                        parseISO(ticket.sla_deadline),
                        "d MMM yyyy HH:mm",
                        { locale: nl },
                      )}
                    </div>
                  )}
                  <SlaDeadlineBadge
                    slaDeadline={ticket.sla_deadline}
                    slaBreached={ticket.sla_breached}
                  />
                </div>
              </SidebarField>
            )}
          </div>

          {/* Assignees */}
          <div className="ticket-detail__card ticket-detail__card--padded">
            <h3 className="ticket-detail__card-heading ticket-detail__card-heading--mb-sm">
              Medewerkers
            </h3>
            <AssigneeSelector
              assignees={assignees}
              onAdd={handleAddAssignee}
              onRemove={handleRemoveAssignee}
            />
          </div>

          {/* Tags */}
          <div className="ticket-detail__card ticket-detail__card--padded">
            <div className="ticket-detail__sidebar-label-row ticket-detail__card-heading ticket-detail__card-heading--mb-sm">
              <h3 className="ticket-detail__card-heading" style={{ margin: 0 }}>
                Tags
              </h3>
              {ticket.ai_classified_fields?.includes("tags") && (
                <span
                  className="ticket-detail__ai-badge"
                  title="Dit veld is automatisch ingevuld door AI"
                  aria-label="Automatisch ingevuld"
                >
                  AI
                </span>
              )}
            </div>
            <TagSelector
              currentTags={ticket.tags ?? []}
              onChange={handleTagsChange}
            />
          </div>
        </div>
      </div>

      <TrelloModal
        ticket={ticket}
        open={trelloOpen}
        onOpenChange={handleTrelloOpenChange}
        messageId={trelloMessageId}
        messages={messages}
      />
    </div>
  );
}

function SidebarField({
  label,
  children,
  isAutoClassified,
}: {
  label: string;
  children: React.ReactNode;
  isAutoClassified?: boolean;
}) {
  return (
    <div className="ticket-detail__sidebar-field">
      <div className="ticket-detail__sidebar-label-row">
        <label className="ticket-detail__sidebar-label">{label}</label>
        {isAutoClassified && (
          <span
            className="ticket-detail__ai-badge"
            title="Dit veld is automatisch ingevuld door AI"
            aria-label="Automatisch ingevuld"
          >
            AI
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

function CategoryInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const inputId = useId();
  const [localValue, setLocalValue] = useState(value);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const next = e.target.value;
      setLocalValue(next);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => onChange(next), 500);
    },
    [onChange],
  );

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  return (
    <input
      id={inputId}
      type="text"
      value={localValue}
      onChange={handleChange}
      maxLength={100}
      placeholder="Bijv. Facturering, Shipping…"
      className="ticket-detail__category-input"
    />
  );
}
