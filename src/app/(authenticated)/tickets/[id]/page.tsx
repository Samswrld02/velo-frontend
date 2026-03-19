"use client";

import { use, useState, useCallback, useEffect } from "react";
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
import type { TicketNotepadEntry } from "@/api/types";
import {
  getTicket,
  updateTicket,
  getTicketNotepadEntries,
  createNotepadEntry,
  updateNotepadEntry,
  deleteNotepadEntry,
  reorderNotepadEntries,
  getTicketAssignees,
  addTicketAssignee,
  removeTicketAssignee,
} from "@/api/tickets";
import { getMessages, sendReply, createInternalNote, deleteMessage } from "@/api/messages";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { StatusBadge } from "@/components/tickets/StatusBadge";
import { PriorityBadge } from "@/components/tickets/PriorityBadge";
import { SlaDeadlineBadge } from "@/components/tickets/SlaDeadlineBadge";
import { EmailThread } from "@/components/tickets/EmailThread";
import { RichTextEditor } from "@/components/tickets/RichTextEditor";
import { AssigneeSelector } from "@/components/tickets/AssigneeSelector";
import { TagSelector } from "@/components/tickets/TagSelector";
import { TicketNotepad } from "@/components/tickets/TicketNotepad";
import { TrelloModal } from "@/components/tickets/TrelloModal";

// SVG icon for Trello (lucide-react doesn't include a Trello icon)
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
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();

  // --- Auth ---
  const { user } = useAuth();

  // --- State ---
  const [replyBody, setReplyBody] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [composerTab, setComposerTab] = useState<string>("reply");
  const [mainTab, setMainTab] = useState<string>("thread");
  const [trelloOpen, setTrelloOpen] = useState(false);
  const [trelloMessageId, setTrelloMessageId] = useState<string | undefined>();

  // --- Queries ---
  const { data: ticket, isLoading: isLoadingTicket, isError: isTicketError, error: ticketError } = useQuery({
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

  const { data: assignees = [] } = useQuery({
    queryKey: ["ticket-assignees", id],
    queryFn: () => getTicketAssignees(id),
  });

  // --- Error handling ---
  useEffect(() => {
    if (isTicketError) {
      const status = (ticketError as { response?: { status?: number } })?.response?.status;
      if (status === 403) {
        toast.error("Geen toegang tot dit ticket.");
      } else {
        toast.error("Ticket niet gevonden.");
      }
      router.replace("/tickets");
    }
  }, [isTicketError, ticketError, router]);

  // --- Real-time: refresh messages when a new message is created on this ticket ---
  useEffect(() => {
    if (!echo || !id) return;

    const channel = echo.private(`ticket.${id}`);

    function handleMessageCreated() {
      queryClient.invalidateQueries({ queryKey: ["ticket-messages", id] });
      // Also refresh ticket metadata (first_response_at may have changed)
      queryClient.invalidateQueries({ queryKey: ["ticket", id] });
    }

    channel.listen("MessageCreated", handleMessageCreated);

    return () => {
      channel.stopListening("MessageCreated", handleMessageCreated);
      echo.leave(`ticket.${id}`);
    };
  }, [id, queryClient]);

  // --- Mutations ---
  const updateMutation = useMutation({
    mutationFn: (data: Parameters<typeof updateTicket>[1]) =>
      updateTicket(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket", id] });
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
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
      toast.success("Antwoord verzonden");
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
      toast.success("Interne notitie toegevoegd");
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
    },
    onError: () => {
      toast.error("Kon bericht niet verwijderen");
    },
  });

  const addAssigneeMutation = useMutation({
    mutationFn: (userId: string) => addTicketAssignee(id, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket-assignees", id] });
    },
    onError: () => {
      toast.error("Kon medewerker niet toewijzen");
    },
  });

  const removeAssigneeMutation = useMutation({
    mutationFn: (assigneeId: string) => removeTicketAssignee(id, assigneeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket-assignees", id] });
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
    mutationFn: ({ entryId, content }: { entryId: string; content: string }) =>
      updateNotepadEntry(id, entryId, { content }),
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

  // --- Callbacks ---
  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  const handleSendReply = useCallback(() => {
    const body = replyBody.trim();
    if (!body || body === "<p></p>") return;
    const signature = user?.email_signature;
    const fullBody = signature
      ? `${body}<br><p style="color:#6b7280;font-style:italic;white-space:pre-wrap">${signature}</p>`
      : body;
    replyMutation.mutate(fullBody);
  }, [replyBody, replyMutation, user?.email_signature]);

  const handleSendNote = useCallback(() => {
    const body = noteBody.trim();
    if (!body || body === "<p></p>") return;
    noteMutation.mutate(body);
  }, [noteBody, noteMutation]);

  const handleStatusChange = useCallback(
    (value: string | null) => {
      if (value) updateMutation.mutate({ status: value });
    },
    [updateMutation],
  );

  const handlePriorityChange = useCallback(
    (value: string | null) => {
      if (value) updateMutation.mutate({ priority: value });
    },
    [updateMutation],
  );

  const handleTypeChange = useCallback(
    (value: string | null) => {
      if (value) updateMutation.mutate({ type: value });
    },
    [updateMutation],
  );

  const handleChannelChange = useCallback(
    (value: string | null) => {
      if (value) updateMutation.mutate({ channel: value });
    },
    [updateMutation],
  );

  const handleTagsChange = useCallback(
    (tags: string[]) => {
      updateMutation.mutate({ tags });
    },
    [updateMutation],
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
        addNotepadMutation.mutate({ entry_type: entryType });
      }
    },
    [addNotepadMutation],
  );

  const handleNotepadUpdate = useCallback(
    (entryId: string, content: string) => {
      updateNotepadMutation.mutate({ entryId, content });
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
      // Optimistic update: reorder cached entries immediately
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

  const handleComposerTabChange = useCallback(
    (value: string | null) => {
      if (value) setComposerTab(value);
    },
    [],
  );

  const handleOpenTrello = useCallback(() => {
    setTrelloOpen(true);
  }, []);

  const handleMainTabChange = useCallback((value: string | null) => {
    if (value) setMainTab(value);
  }, []);

  // --- Loading state ---
  if (isLoadingTicket) {
    return (
      <div className="container mx-auto px-4 py-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-6 w-96" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
          <div className="lg:col-span-2 space-y-4">
            <Skeleton className="h-64" />
            <Skeleton className="h-48" />
          </div>
          <div className="space-y-4">
            <Skeleton className="h-48" />
            <Skeleton className="h-32" />
          </div>
        </div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <p className="text-muted-foreground">Ticket niet gevonden.</p>
        <Button variant="ghost" className="mt-4" onClick={handleBack}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Terug
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-start gap-3 mb-6">
        <Button variant="ghost" size="icon-sm" onClick={handleBack}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm text-muted-foreground font-mono">
              #{ticket.ticket_number}
            </span>
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
          </div>
          <h1 className="text-lg font-semibold mt-1 break-words">
            {ticket.subject}
          </h1>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5 shrink-0"
          onClick={handleOpenTrello}
        >
          <TrelloIcon className="h-3.5 w-3.5" />
          Trello
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main content — three-tab layout */}
        <div className="lg:col-span-2">
          <Tabs value={mainTab} onValueChange={handleMainTabChange}>
            <TabsList variant="line">
              <TabsTrigger value="thread">E-mailthread</TabsTrigger>
              <TabsTrigger value="notepad">Notitieblok</TabsTrigger>
              <TabsTrigger value="automation">Automatisering</TabsTrigger>
            </TabsList>

            {/* Tab: E-mailthread */}
            <TabsContent value="thread" className="space-y-4 mt-4">
              {/* Email Thread */}
              <div className="rounded-lg border bg-card">
                <div className="flex items-center gap-2 p-3 border-b">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <h2 className="text-sm font-medium">Berichten</h2>
                  <span className="text-xs text-muted-foreground">
                    ({messages.length})
                  </span>
                </div>
                {isLoadingMessages ? (
                  <div className="p-4 space-y-3">
                    <Skeleton className="h-24" />
                    <Skeleton className="h-24" />
                  </div>
                ) : (
                  <EmailThread
                    messages={messages}
                    onTrelloClick={handleTrelloClick}
                    onDeleteMessage={handleDeleteMessage}
                  />
                )}
              </div>

              {/* Composer */}
              <div className="rounded-lg border bg-card">
                <Tabs
                  value={composerTab}
                  onValueChange={handleComposerTabChange}
                >
                  <div className="border-b px-3 pt-2">
                    <TabsList variant="line">
                      <TabsTrigger value="reply">Antwoord</TabsTrigger>
                      <TabsTrigger value="note">Interne notitie</TabsTrigger>
                    </TabsList>
                  </div>

                  <TabsContent value="reply" className="p-3 space-y-3">
                    <RichTextEditor
                      content={replyBody}
                      onChange={handleReplyChange}
                      placeholder="Typ je antwoord..."
                    />
                    {user?.email_signature && (
                      <div className="rounded-md border bg-muted/30 px-3 py-2 text-xs text-muted-foreground italic whitespace-pre-wrap">
                        {user.email_signature}
                      </div>
                    )}
                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        onClick={handleSendReply}
                        disabled={
                          replyMutation.isPending ||
                          !replyBody.trim() ||
                          replyBody.trim() === "<p></p>"
                        }
                        className="gap-1.5"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Versturen
                      </Button>
                    </div>
                  </TabsContent>

                  <TabsContent value="note" className="p-3 space-y-3">
                    <div className="rounded-md bg-yellow-50 dark:bg-yellow-950/20 p-2 text-xs text-yellow-800 dark:text-yellow-200">
                      Interne notities zijn alleen zichtbaar voor medewerkers.
                    </div>
                    <RichTextEditor
                      content={noteBody}
                      onChange={handleNoteChange}
                      placeholder="Typ je interne notitie..."
                    />
                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={handleSendNote}
                        disabled={
                          noteMutation.isPending ||
                          !noteBody.trim() ||
                          noteBody.trim() === "<p></p>"
                        }
                        className="gap-1.5"
                      >
                        <StickyNote className="h-3.5 w-3.5" />
                        Notitie toevoegen
                      </Button>
                    </div>
                  </TabsContent>
                </Tabs>
              </div>
            </TabsContent>

            {/* Tab: Notitieblok */}
            <TabsContent value="notepad" className="mt-4">
              <div className="rounded-lg border bg-card p-4 space-y-3">
                <h3 className="text-sm font-medium">Kladblok</h3>
                <TicketNotepad
                  entries={notepadEntries}
                  onAdd={handleNotepadAdd}
                  onUpdate={handleNotepadUpdate}
                  onDelete={handleNotepadDelete}
                  onReorder={handleNotepadReorder}
                />
              </div>
            </TabsContent>

            {/* Tab: Automatisering */}
            <TabsContent value="automation" className="mt-4">
              <div className="rounded-lg border bg-card p-8 text-center">
                <p className="text-sm text-muted-foreground">
                  Wordt binnenkort beschikbaar.
                </p>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Ticket properties */}
          <div className="rounded-lg border bg-card p-4 space-y-4">
            <h3 className="text-sm font-medium">Details</h3>

            <div className="space-y-3">
              {/* Status */}
              <SidebarField label="Status">
                <Select
                  value={ticket.status}
                  onValueChange={handleStatusChange}
                >
                  <SelectTrigger size="sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">Nieuw</SelectItem>
                    <SelectItem value="in_progress">In behandeling</SelectItem>
                    <SelectItem value="resolved">Opgelost</SelectItem>
                    <SelectItem value="closed">Gesloten</SelectItem>
                  </SelectContent>
                </Select>
              </SidebarField>

              {/* Priority */}
              <SidebarField label="Prioriteit">
                <Select
                  value={ticket.priority}
                  onValueChange={handlePriorityChange}
                >
                  <SelectTrigger size="sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Laag</SelectItem>
                    <SelectItem value="normal">Normaal</SelectItem>
                    <SelectItem value="high">Hoog</SelectItem>
                    <SelectItem value="critical">Kritiek</SelectItem>
                  </SelectContent>
                </Select>
              </SidebarField>

              {/* Type */}
              <SidebarField label="Type">
                <Select
                  value={ticket.type}
                  onValueChange={handleTypeChange}
                >
                  <SelectTrigger size="sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="incident">Incident</SelectItem>
                    <SelectItem value="question">Vraag</SelectItem>
                    <SelectItem value="task">Taak</SelectItem>
                    <SelectItem value="change">Wijziging</SelectItem>
                  </SelectContent>
                </Select>
              </SidebarField>

              {/* Channel */}
              <SidebarField label="Kanaal">
                <Select
                  value={ticket.channel}
                  onValueChange={handleChannelChange}
                >
                  <SelectTrigger size="sm">
                    <SelectValue />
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

            <Separator />

            {/* Requester */}
            {ticket.requester && (
              <>
                <SidebarField label="Aanvrager">
                  <div className="flex items-center gap-2 text-sm">
                    <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <div className="min-w-0">
                      <div className="truncate font-medium text-xs">
                        {ticket.requester.name ?? ticket.requester.email}
                      </div>
                      <div className="truncate text-xs text-muted-foreground">
                        {ticket.requester.email}
                      </div>
                    </div>
                  </div>
                </SidebarField>
                <Separator />
              </>
            )}

            {/* Inbox */}
            {ticket.inbox && (
              <>
                <SidebarField label="Inbox">
                  <div className="flex items-center gap-2 text-xs">
                    <Inbox className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span>{ticket.inbox.name}</span>
                  </div>
                </SidebarField>
                <Separator />
              </>
            )}

            {/* Timestamps */}
            <SidebarField label="Aangemaakt">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="h-3 w-3" />
                {format(new Date(ticket.created_at), "d MMM yyyy HH:mm", {
                  locale: nl,
                })}
              </div>
            </SidebarField>

            {ticket.resolved_at && (
              <SidebarField label="Opgelost">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  {format(
                    new Date(ticket.resolved_at),
                    "d MMM yyyy HH:mm",
                    { locale: nl },
                  )}
                </div>
              </SidebarField>
            )}

            {(ticket.sla_deadline || ticket.sla_breached) && (
              <SidebarField label="SLA Deadline">
                <div className="space-y-1">
                  {ticket.sla_deadline && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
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
          <div className="rounded-lg border bg-card p-4 space-y-3">
            <h3 className="text-sm font-medium">Medewerkers</h3>
            <AssigneeSelector
              assignees={assignees}
              onAdd={handleAddAssignee}
              onRemove={handleRemoveAssignee}
            />
          </div>

          {/* Tags */}
          <div className="rounded-lg border bg-card p-4 space-y-3">
            <h3 className="text-sm font-medium">Tags</h3>
            <TagSelector
              currentTags={ticket.tags ?? []}
              onChange={handleTagsChange}
            />
          </div>
        </div>
      </div>

      {/* Trello Modal */}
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
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-muted-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}
