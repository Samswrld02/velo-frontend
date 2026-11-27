"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import echo from "@/lib/echo";
import { ALL_INBOXES_ID, MY_TICKETS_ID, getInboxFilter, isMyQueueDefaultForInbox } from "@/lib/ticketQueue";
import { toast } from "sonner";
import { Download, Plus, ChevronLeft, ChevronRight, History } from "lucide-react";
import { TicketList } from "@/components/tickets/TicketList";
import { TicketFilters } from "@/components/tickets/TicketFilters";
import { NewTicketSheet } from "@/components/tickets/NewTicketSheet";
import { BulkActionBar } from "@/components/tickets/BulkActionBar";
import { MergeTicketsDialog } from "@/components/tickets/MergeTicketsDialog";
import {
  getTickets,
  getTags,
  getTicketCounts,
  exportTickets,
  bulkUpdateTickets,
  mergeTickets,
  deleteTicket,
} from "@/api/tickets";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { undoBulkOperation } from "@/api/bulkOperations";
import { getProfiles, updateProfile } from "@/api/profiles";
import {
  getSavedViews,
  getSharedViews,
  createSavedView,
  updateSavedView,
  deleteSavedView,
  shareSavedView,
  unshareSavedView,
} from "@/api/savedViews";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "@/contexts/OrganizationContext";
import { BulkOperationsHistory } from "@/components/tickets/BulkOperationsHistory";
import { SaveViewDialog } from "@/components/tickets/SaveViewDialog";
import { cn } from "@/lib/utils";
import api from "@/api/client";
import type { Inbox, Ticket, SavedView, SavedViewFilterConfig } from "@/api/types";

interface InboxFilterPrefs {
  statuses: string[];
  priorities: string[];
  assigneeFilter?: string;
}

interface TicketFilterPreferences {
  ticketFilters?: {
    [orgId: string]: {
      [inboxId: string]: InboxFilterPrefs;
    };
  };
}

export default function TicketsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { currentOrganization } = useOrganization();
  const activeOrgId = currentOrganization?.id;
  const userId = user?.id;

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string[]>([]);
  const [priorityFilter, setPriorityFilter] = useState<string[]>([]);
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [selectedInboxId, setSelectedInboxId] = useState<string>(MY_TICKETS_ID);
  const [page, setPage] = useState(1);
  const [showNewTicket, setShowNewTicket] = useState(false);
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showMergeDialog, setShowMergeDialog] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [myQueueActive, setMyQueueActive] = useState(true);
  const [showSaveViewDialog, setShowSaveViewDialog] = useState(false);

  const initializedOrgIdRef = useRef<string | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const savedPreferencesRef = useRef<TicketFilterPreferences | null>(null);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Fetch inboxes
  const { data: inboxes = [] } = useQuery({
    queryKey: ["inboxes", currentOrganization?.id],
    queryFn: async () => {
      const response = await api.get("/inboxes");
      return (response.data?.data ?? response.data) as Inbox[];
    },
    enabled: !!currentOrganization,
  });

  // Set initial inbox when inboxes/org load
  useEffect(() => {
    if (!activeOrgId) return;
    if (initializedOrgIdRef.current !== activeOrgId) {
      const stored = typeof window !== "undefined"
        ? localStorage.getItem(`tickets.inbox.${activeOrgId}`)
        : null;
      const isVirtualTab = stored === MY_TICKETS_ID || stored === ALL_INBOXES_ID;
      const initialId = isVirtualTab || (stored && inboxes.some((i) => i.id === stored))
        ? stored : MY_TICKETS_ID;
      setSelectedInboxId(initialId);
      initializedOrgIdRef.current = activeOrgId;
      return;
    }
    const inboxFilter = getInboxFilter(selectedInboxId);
    if (inboxFilter && inboxes.length > 0 && !inboxes.some((i) => i.id === inboxFilter)) {
      setSelectedInboxId("all");
    }
  }, [activeOrgId, inboxes, selectedInboxId]);

  // "Mijn tickets" opens in my queue mode, "Alle tickets" and inbox tabs show every ticket
  useEffect(() => {
    setMyQueueActive(isMyQueueDefaultForInbox(selectedInboxId));
  }, [selectedInboxId]);

  // Persist selected inbox per org
  useEffect(() => {
    if (activeOrgId) {
      localStorage.setItem(`tickets.inbox.${activeOrgId}`, selectedInboxId);
    }
  }, [activeOrgId, selectedInboxId]);

  // Load saved filter preferences when inbox changes
  useEffect(() => {
    if (!activeOrgId || !user) return;
    const orgId = activeOrgId;
    const prefs = user.preferences as TicketFilterPreferences | null;
    const saved = prefs?.ticketFilters?.[orgId]?.[selectedInboxId];
    if (saved) {
      setStatusFilter(saved.statuses || []);
      setPriorityFilter(saved.priorities || []);
      setAssigneeFilter(saved.assigneeFilter || "all");
    } else {
      setStatusFilter([]);
      setPriorityFilter([]);
      setAssigneeFilter("all");
    }
    setPreferencesLoaded(true);
  }, [activeOrgId, selectedInboxId, user]);

  useEffect(() => {
    if (user?.preferences) {
      savedPreferencesRef.current = user.preferences as TicketFilterPreferences;
    }
  }, [user?.preferences]);

  // Save filter preferences (debounced)
  useEffect(() => {
    if (!preferencesLoaded || !activeOrgId || !userId) return;
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      try {
        const orgId = activeOrgId;
        const basePrefs = savedPreferencesRef.current || {};
        const orgFilters = { ...basePrefs.ticketFilters?.[orgId] };
        orgFilters[selectedInboxId] = { statuses: statusFilter, priorities: priorityFilter, assigneeFilter };
        const updatedPrefs: TicketFilterPreferences = {
          ...basePrefs,
          ticketFilters: { ...basePrefs.ticketFilters, [orgId]: orgFilters },
        };
        await updateProfile(userId, { preferences: updatedPrefs as Record<string, unknown> });
        savedPreferencesRef.current = updatedPrefs;
      } catch { /* best-effort */ }
    }, 1000);
    return () => clearTimeout(saveTimerRef.current);
  }, [statusFilter, priorityFilter, assigneeFilter, selectedInboxId, preferencesLoaded, activeOrgId, userId]);

  const { data: tags = [] } = useQuery({
    queryKey: ["tags", activeOrgId],
    queryFn: getTags,
    enabled: !!currentOrganization,
    staleTime: 60_000,
  });

  const tagColorMap = useMemo(
    () => Object.fromEntries(tags.map((t) => [t.name, t.color])),
    [tags],
  );

  const tagOptions = useMemo(
    () => tags.map((t) => ({ name: t.name, color: t.color })),
    [tags],
  );

  const { data: ticketCounts } = useQuery({
    queryKey: ["open-ticket-counts", currentOrganization?.id],
    queryFn: getTicketCounts,
    enabled: !!currentOrganization,
    staleTime: 60_000,
  });
  const openCounts = ticketCounts?.by_inbox ?? {};

  const { data: profiles = [] } = useQuery({
    queryKey: ["profiles", currentOrganization?.id],
    queryFn: getProfiles,
    enabled: !!currentOrganization,
    staleTime: 30_000,
  });

  const assigneeOptions = useMemo(
    () => profiles.map((p) => ({ id: p.id, name: p.name })),
    [profiles],
  );

  const queryClient = useQueryClient();
  const orgId = currentOrganization?.id;

  // Saved Views
  const { data: savedViews = [] } = useQuery({
    queryKey: ["saved-views", orgId],
    queryFn: getSavedViews,
    enabled: !!currentOrganization,
    staleTime: 30_000,
  });

  const createSavedViewMutation = useMutation({
    mutationFn: createSavedView,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["saved-views", orgId] });
      setShowSaveViewDialog(false);
      toast.success("Weergave opgeslagen");
    },
    onError: () => {
      toast.error("Opslaan mislukt. Probeer het opnieuw.");
    },
  });

  const updateSavedViewMutation = useMutation({
    mutationFn: ({ id, ...data }: { id: string; name?: string; is_default?: boolean; default_inbox_id?: string | null }) =>
      updateSavedView(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["saved-views", orgId] });
      toast.success("Weergave bijgewerkt");
    },
    onError: () => {
      toast.error("Bijwerken mislukt. Probeer het opnieuw.");
    },
  });

  const deleteSavedViewMutation = useMutation({
    mutationFn: deleteSavedView,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["saved-views", orgId] });
      toast.success("Weergave verwijderd");
    },
    onError: () => {
      toast.error("Verwijderen mislukt. Probeer het opnieuw.");
    },
  });

  // Shared Views
  const { data: sharedViews = [] } = useQuery({
    queryKey: ["shared-views", orgId],
    queryFn: getSharedViews,
    enabled: !!currentOrganization,
    staleTime: 30_000,
  });

  const shareViewMutation = useMutation({
    mutationFn: ({ id, share }: { id: string; share: boolean }) =>
      share ? shareSavedView(id) : unshareSavedView(id),
    onSuccess: (_, { share }) => {
      queryClient.invalidateQueries({ queryKey: ["saved-views", orgId] });
      queryClient.invalidateQueries({ queryKey: ["shared-views", orgId] });
      toast.success(share ? "Weergave gedeeld met team" : "Delen gestopt");
    },
    onError: () => {
      toast.error("Delen mislukt. Probeer het opnieuw.");
    },
  });

  const currentFilterConfig = useMemo<SavedViewFilterConfig>(() => ({
    ...(getInboxFilter(selectedInboxId) ? { inbox_id: getInboxFilter(selectedInboxId) } : {}),
    ...(statusFilter.length > 0 ? { status: statusFilter } : {}),
    ...(priorityFilter.length > 0 ? { priority: priorityFilter } : {}),
    ...(assigneeFilter !== "all" && assigneeFilter !== "mine"
      ? { assignee_id: assigneeFilter }
      : assigneeFilter === "mine" && user?.id
        ? { assignee_id: user.id }
        : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  }), [selectedInboxId, statusFilter, priorityFilter, assigneeFilter, debouncedSearch, user?.id]);

  const handleApplySavedView = useCallback((view: SavedView) => {
    setSelectedInboxId(view.filter_config.inbox_id ?? "all");
    setStatusFilter(view.filter_config.status ?? []);
    setPriorityFilter(view.filter_config.priority ?? []);
    if (view.filter_config.assignee_id && user?.id && view.filter_config.assignee_id === user.id) {
      setAssigneeFilter("mine");
    } else if (view.filter_config.assignee_id) {
      setAssigneeFilter(view.filter_config.assignee_id);
    } else {
      setAssigneeFilter("all");
    }
    setSearchInput(view.filter_config.search ?? "");
    setPage(1);
  }, [user?.id]);

  const handleSaveView = useCallback(
    (name: string, isDefault: boolean, defaultInboxId: string | null) => {
      const filterConfig = { ...currentFilterConfig };
      if (Object.keys(filterConfig).length === 0) {
        filterConfig.status = ["new"];
      }
      createSavedViewMutation.mutate({
        name,
        filter_config: filterConfig,
        is_default: isDefault,
        default_inbox_id: defaultInboxId,
      });
    },
    [currentFilterConfig, createSavedViewMutation],
  );

  const handleDeleteView = useCallback(
    (id: string) => {
      deleteSavedViewMutation.mutate(id);
    },
    [deleteSavedViewMutation],
  );

  const handleRenameView = useCallback(
    (id: string, name: string) => {
      updateSavedViewMutation.mutate({ id, name });
    },
    [updateSavedViewMutation],
  );

  const handleSetDefault = useCallback(
    (id: string, isDefault: boolean) => {
      const inboxId = getInboxFilter(selectedInboxId) ?? null;
      updateSavedViewMutation.mutate({
        id,
        is_default: isDefault,
        default_inbox_id: isDefault ? inboxId : null,
      });
    },
    [updateSavedViewMutation, selectedInboxId],
  );

  const handleShareView = useCallback(
    (id: string, share: boolean) => {
      shareViewMutation.mutate({ id, share });
    },
    [shareViewMutation],
  );

  // Auto-apply default saved view on inbox switch
  useEffect(() => {
    if (!savedViews.length || selectedInboxId === MY_TICKETS_ID) return;
    const contextKey = getInboxFilter(selectedInboxId) ?? null;
    const defaultView = savedViews.find(
      (v) => v.is_default && v.default_inbox_id === contextKey,
    );
    if (defaultView) {
      handleApplySavedView(defaultView);
    }
    // Only fire on inbox switch, not on every savedViews change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedInboxId]);

  const effectiveAssigneeId = myQueueActive && user?.id ? user.id : undefined;
  const effectiveSort = myQueueActive ? "-sla_deadline" : "-created_at";

  const ticketParams = useMemo(() => {
    const params: Parameters<typeof getTickets>[0] = { sort: effectiveSort, page, per_page: 25 };
    const inboxFilter = getInboxFilter(selectedInboxId);
    if (inboxFilter) params.inbox_id = inboxFilter;
    if (statusFilter.length > 0) params.status = statusFilter;
    if (priorityFilter.length > 0) params.priority = priorityFilter;
    if (debouncedSearch) params.search = debouncedSearch;
    if (effectiveAssigneeId) {
      params.assignee_id = effectiveAssigneeId;
    } else if (assigneeFilter === "mine" && user?.id) {
      params.assignee_id = user.id;
    } else if (assigneeFilter !== "all" && assigneeFilter !== "mine") {
      params.assignee_id = assigneeFilter;
    }
    return params;
  }, [selectedInboxId, statusFilter, priorityFilter, debouncedSearch, assigneeFilter, user?.id, page, effectiveAssigneeId, effectiveSort]);

  const { data: ticketsData, isLoading: ticketsLoading, error: ticketsError } = useQuery({
    queryKey: ["tickets", ticketParams],
    queryFn: () => getTickets(ticketParams),
    enabled: !!currentOrganization,
    placeholderData: (prev) => prev,
    staleTime: 5_000,
  });

  useEffect(() => { if (ticketsError) toast.error("Fout bij laden van tickets"); }, [ticketsError]);

  useEffect(() => {
    if (!echo || !orgId) return;
    const channel = echo.private(`org.${orgId}`);
    function handleTicketUpdated() {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      queryClient.invalidateQueries({ queryKey: ["open-ticket-counts"] });
    }
    channel.listen("TicketUpdated", handleTicketUpdated);
    return () => { channel.stopListening("TicketUpdated", handleTicketUpdated); };
  }, [orgId, queryClient]);

  const tickets = useMemo(() => ticketsData?.data ?? [], [ticketsData]);
  const meta = ticketsData?.meta;

  // Clear selection on page/inbox/filter change
  useEffect(() => {
    setSelectedIds(new Set());
  }, [page, selectedInboxId, statusFilter, priorityFilter, assigneeFilter, debouncedSearch]);

  const handleInboxChange = useCallback((inboxId: string) => { setSelectedInboxId(inboxId); setPage(1); setPreferencesLoaded(false); }, []);
  const handleStatusChange = useCallback((statuses: string[]) => { setStatusFilter(statuses); setPage(1); }, []);
  const handlePriorityChange = useCallback((priorities: string[]) => { setPriorityFilter(priorities); setPage(1); }, []);
  const handleAssigneeChange = useCallback((value: string) => { setAssigneeFilter(value); setPage(1); }, []);
  const handleSearchChange = useCallback((value: string) => { setSearchInput(value); setPage(1); }, []);
  const hasActiveFilters = debouncedSearch !== "" || statusFilter.length > 0 || priorityFilter.length > 0 || assigneeFilter !== "all";

  const handleCreateTicket = useCallback(() => { setShowNewTicket(true); }, []);

  const handleMyQueueToggle = useCallback(() => {
    setMyQueueActive((prev) => !prev);
    setPage(1);
  }, []);

  const handleClearFilters = useCallback(() => {
    setSearchInput("");
    setDebouncedSearch("");
    setStatusFilter([]);
    setPriorityFilter([]);
    setAssigneeFilter("all");
    setMyQueueActive(isMyQueueDefaultForInbox(selectedInboxId));
    setPage(1);
  }, [selectedInboxId]);

  const handleTicketSelect = useCallback((ticket: Ticket) => { router.push(`/tickets/${ticket.id}`); }, [router]);

  const handleToggleSelect = useCallback((ticketId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(ticketId)) {
        next.delete(ticketId);
      } else {
        next.add(ticketId);
      }
      return next;
    });
  }, []);

  const handleToggleAll = useCallback(() => {
    setSelectedIds((prev) => {
      const allSelected = tickets.every((t) => prev.has(t.id));
      if (allSelected) {
        return new Set();
      }
      return new Set(tickets.map((t) => t.id));
    });
  }, [tickets]);

  const handleClearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  // Bulk mutations
  const invalidateTickets = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["tickets"] });
    queryClient.invalidateQueries({ queryKey: ["open-ticket-counts"] });
  }, [queryClient]);

  const handleUndoBulkOperation = useCallback(
    async (bulkOperationId: string) => {
      try {
        const result = await undoBulkOperation(bulkOperationId);
        toast.success(result.message);
        invalidateTickets();
      } catch {
        toast.error("Ongedaan maken mislukt. Probeer het opnieuw.");
      }
    },
    [invalidateTickets],
  );

  const bulkMutation = useMutation({
    mutationFn: bulkUpdateTickets,
    onSuccess: (data) => {
      if (data.bulk_operation_id) {
        toast.success(data.message, {
          action: {
            label: "Ongedaan maken",
            onClick: () => handleUndoBulkOperation(data.bulk_operation_id!),
          },
          duration: 10000,
        });
      } else {
        toast.success(data.message);
      }
      setSelectedIds(new Set());
      invalidateTickets();
    },
    onError: () => {
      toast.error("Bulk actie mislukt. Probeer het opnieuw.");
    },
  });

  const mergeMutation = useMutation({
    mutationFn: mergeTickets,
    onSuccess: (data) => {
      toast.success(data.message);
      setSelectedIds(new Set());
      setShowMergeDialog(false);
      invalidateTickets();
    },
    onError: () => {
      toast.error("Samenvoegen mislukt. Probeer het opnieuw.");
    },
  });

  const [deleteTarget, setDeleteTarget] = useState<Ticket | null>(null);

  const deleteMutation = useMutation({
    mutationFn: deleteTicket,
    onSuccess: () => {
      toast.success("Ticket verwijderd");
      setDeleteTarget(null);
      invalidateTickets();
    },
    onError: () => {
      toast.error("Verwijderen mislukt. Probeer het opnieuw.");
    },
  });

  const handleDeleteClick = useCallback((ticket: Ticket) => {
    setDeleteTarget(ticket);
  }, []);

  const handleDeleteClose = useCallback(() => {
    if (deleteMutation.isPending) return;
    setDeleteTarget(null);
  }, [deleteMutation.isPending]);

  const handleDeleteConfirm = useCallback(() => {
    if (!deleteTarget) return;
    deleteMutation.mutate(deleteTarget.id);
  }, [deleteTarget, deleteMutation]);

  const selectedIdsArray = useMemo(() => Array.from(selectedIds), [selectedIds]);

  const handleBulkStatusChange = useCallback(
    (status: string) => {
      bulkMutation.mutate({ ticket_ids: selectedIdsArray, action: "status", status });
    },
    [bulkMutation, selectedIdsArray],
  );

  const handleBulkPriorityChange = useCallback(
    (priority: string) => {
      bulkMutation.mutate({ ticket_ids: selectedIdsArray, action: "priority", priority });
    },
    [bulkMutation, selectedIdsArray],
  );

  const handleBulkAssign = useCallback(
    (assigneeId: string) => {
      bulkMutation.mutate({ ticket_ids: selectedIdsArray, action: "assign", assignee_id: assigneeId });
    },
    [bulkMutation, selectedIdsArray],
  );

  const handleBulkUnassign = useCallback(() => {
    bulkMutation.mutate({ ticket_ids: selectedIdsArray, action: "unassign" });
  }, [bulkMutation, selectedIdsArray]);

  const handleBulkAddTags = useCallback(
    (addTags: string[]) => {
      bulkMutation.mutate({ ticket_ids: selectedIdsArray, action: "add_tags", tags: addTags });
    },
    [bulkMutation, selectedIdsArray],
  );

  const handleBulkRemoveTags = useCallback(
    (removeTags: string[]) => {
      bulkMutation.mutate({ ticket_ids: selectedIdsArray, action: "remove_tags", tags: removeTags });
    },
    [bulkMutation, selectedIdsArray],
  );

  const handleOpenMerge = useCallback(() => {
    setShowMergeDialog(true);
  }, []);

  const handleCloseMerge = useCallback(() => {
    setShowMergeDialog(false);
  }, []);

  const handleConfirmMerge = useCallback(
    (targetTicketId: string, sourceTicketIds: string[]) => {
      mergeMutation.mutate({ target_ticket_id: targetTicketId, source_ticket_ids: sourceTicketIds });
    },
    [mergeMutation],
  );

  const selectedTickets = useMemo(
    () => tickets.filter((t) => selectedIds.has(t.id)),
    [tickets, selectedIds],
  );

  const [exporting, setExporting] = useState(false);

  const handleExport = useCallback(async () => {
    setExporting(true);
    try {
      const orgName = currentOrganization?.name?.replace(/\s+/g, "-") ?? "org";
      await exportTickets(ticketParams, `${orgName}-tickets-export.csv`);
    } catch {
      toast.error("Export mislukt. Probeer het opnieuw.");
    } finally {
      setExporting(false);
    }
  }, [ticketParams, currentOrganization?.name]);

  const isBulkBusy = bulkMutation.isPending || mergeMutation.isPending;

  return (
    <div className="tickets-page">
      {/* Header */}
      <div className="tickets-page__header">
        <div>
          <h1 className="tickets-page__title">Tickets</h1>
          <p className="tickets-page__subtitle">
            Beheer alle inkomende tickets en verzoeken
          </p>
        </div>
        <div className="tickets-page__header-actions">
          <TicketFilters
            searchTerm={searchInput}
            onSearchChange={handleSearchChange}
            statusFilter={statusFilter}
            onStatusChange={handleStatusChange}
            priorityFilter={priorityFilter}
            onPriorityChange={handlePriorityChange}
            assigneeFilter={assigneeFilter}
            onAssigneeFilterChange={handleAssigneeChange}
            assigneeOptions={assigneeOptions}
            currentUserId={user?.id ?? null}
            myQueueActive={myQueueActive}
            onMyQueueToggle={handleMyQueueToggle}
            savedViews={savedViews}
            sharedViews={sharedViews}
            onSaveView={() => setShowSaveViewDialog(true)}
            onApplyView={handleApplySavedView}
            onDeleteView={handleDeleteView}
            onRenameView={handleRenameView}
            onSetDefault={handleSetDefault}
            onShareView={handleShareView}
            activeInboxId={selectedInboxId}
          />
          <button
            className="tickets-page__action-btn"
            onClick={() => setShowHistory(true)}
            title="Bewerkingsgeschiedenis"
          >
            <History />
          </button>
          <button
            className="tickets-page__action-btn"
            onClick={handleExport}
            disabled={tickets.length === 0 || exporting}
          >
            <Download />
          </button>
          <button
            className="tickets-page__cta"
            onClick={() => setShowNewTicket(true)}
          >
            <Plus />
            <span>Nieuw ticket</span>
          </button>
        </div>
      </div>

      {/* Inbox Tabs */}
      <nav aria-label="Inbox selectie" className="tickets-page__inbox-nav">
        <button
          type="button"
          onClick={() => handleInboxChange(MY_TICKETS_ID)}
          className={cn("tickets-page__inbox-tab", selectedInboxId === MY_TICKETS_ID && "tickets-page__inbox-tab--active")}
        >
          Mijn tickets
          {ticketCounts && ticketCounts.mine > 0 && (
            <span className="tickets-page__inbox-badge">{ticketCounts.mine}</span>
          )}
        </button>
        <button
          type="button"
          onClick={() => handleInboxChange(ALL_INBOXES_ID)}
          className={cn("tickets-page__inbox-tab", selectedInboxId === ALL_INBOXES_ID && "tickets-page__inbox-tab--active")}
        >
          Alle tickets
          {ticketCounts && ticketCounts.open > 0 && (
            <span className="tickets-page__inbox-badge">{ticketCounts.open}</span>
          )}
        </button>
        {inboxes.map((inbox) => (
          <button
            type="button"
            key={inbox.id}
            onClick={() => handleInboxChange(inbox.id)}
            className={cn("tickets-page__inbox-tab", selectedInboxId === inbox.id && "tickets-page__inbox-tab--active")}
          >
            {inbox.name}
            {(openCounts[inbox.id] ?? 0) > 0 && (
              <span className="tickets-page__inbox-badge">{openCounts[inbox.id]}</span>
            )}
          </button>
        ))}
      </nav>

      {/* Ticket Table Container */}
      <div className="tickets-page__table-container">
        {selectedIds.size > 0 && (
          <BulkActionBar
            selectedCount={selectedIds.size}
            onStatusChange={handleBulkStatusChange}
            onPriorityChange={handleBulkPriorityChange}
            onAssign={handleBulkAssign}
            onUnassign={handleBulkUnassign}
            onAddTags={handleBulkAddTags}
            onRemoveTags={handleBulkRemoveTags}
            onMerge={handleOpenMerge}
            onClearSelection={handleClearSelection}
            assigneeOptions={assigneeOptions}
            tags={tagOptions}
            disabled={isBulkBusy}
          />
        )}

        <TicketList
          tickets={tickets}
          tagColorMap={tagColorMap}
          loading={ticketsLoading && !ticketsData}
          selectedIds={selectedIds}
          isFiltered={hasActiveFilters}
          isMyQueue={myQueueActive}
          onSelect={handleTicketSelect}
          onToggleSelect={handleToggleSelect}
          onToggleAll={handleToggleAll}
          onCreateTicket={handleCreateTicket}
          onClearFilters={handleClearFilters}
          onDeleteTicket={handleDeleteClick}
        />

        {/* Pagination */}
        {meta && meta.last_page > 1 && (
          <div className="tickets-page__pagination">
            <span className="tickets-page__pagination-info">
              Toont <strong>{(meta.current_page - 1) * 25 + 1}-{Math.min(meta.current_page * 25, meta.total)}</strong> van <strong>{meta.total}</strong> tickets
            </span>
            <div className="tickets-page__pagination-controls">
              <button
                className="tickets-page__page-btn"
                disabled={meta.current_page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft />
              </button>
              {Array.from({ length: Math.min(meta.last_page, 5) }, (_, i) => {
                const pageNum = i + 1;
                return (
                  <button
                    key={pageNum}
                    className={cn("tickets-page__page-num", meta.current_page === pageNum && "tickets-page__page-num--active")}
                    onClick={() => setPage(pageNum)}
                  >
                    {pageNum}
                  </button>
                );
              })}
              {meta.last_page > 5 && (
                <>
                  <span className="tickets-page__page-ellipsis">...</span>
                  <button className="tickets-page__page-num" onClick={() => setPage(meta.last_page)}>
                    {meta.last_page}
                  </button>
                </>
              )}
              <button
                className="tickets-page__page-btn"
                disabled={meta.current_page >= meta.last_page}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
        )}
      </div>

      <NewTicketSheet
        open={showNewTicket}
        onClose={() => setShowNewTicket(false)}
        inboxes={inboxes}
        defaultInboxId={selectedInboxId}
      />

      <MergeTicketsDialog
        open={showMergeDialog}
        onClose={handleCloseMerge}
        tickets={selectedTickets}
        onConfirm={handleConfirmMerge}
        loading={mergeMutation.isPending}
      />

      <BulkOperationsHistory
        open={showHistory}
        onClose={() => setShowHistory(false)}
        onUndo={handleUndoBulkOperation}
      />

      <AlertDialog open={deleteTarget !== null} onOpenChange={handleDeleteClose}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Ticket verwijderen</AlertDialogTitle>
            <AlertDialogDescription>
              Weet je zeker dat je ticket &quot;{deleteTarget?.subject}&quot; wilt
              verwijderen?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuleren</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending ? "Verwijderen..." : "Verwijderen"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <SaveViewDialog
        open={showSaveViewDialog}
        onClose={() => setShowSaveViewDialog(false)}
        onSave={handleSaveView}
        currentFilterConfig={currentFilterConfig}
        currentInboxId={selectedInboxId}
        inboxes={inboxes}
        saving={createSavedViewMutation.isPending}
      />
    </div>
  );
}
