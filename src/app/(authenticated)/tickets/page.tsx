"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import echo from "@/lib/echo";
import { toast } from "sonner";
import { Plus, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { TicketList } from "@/components/tickets/TicketList";
import { TicketFilters } from "@/components/tickets/TicketFilters";
import { NewTicketSheet } from "@/components/tickets/NewTicketSheet";
import {
  getTickets,
  getTags,
  getOpenTicketCount,
  exportTicketsAsCsv,
} from "@/api/tickets";
import { getProfiles, updateProfile } from "@/api/profiles";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "@/contexts/OrganizationContext";
import { cn } from "@/lib/utils";
import api from "@/api/client";
import type { Inbox, Ticket } from "@/api/types";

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

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string[]>([]);
  const [priorityFilter, setPriorityFilter] = useState<string[]>([]);
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [selectedInboxId, setSelectedInboxId] = useState<string>(() => {
    if (typeof window === "undefined") return "all";
    // Read from localStorage to avoid a flash on mount; org context may not be ready yet
    // so we look for any stored inbox across orgs. The useEffect below corrects this
    // once currentOrganization is available.
    return "all";
  });
  const [page, setPage] = useState(1);
  const [showNewTicket, setShowNewTicket] = useState(false);
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);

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
    if (!currentOrganization) return;

    if (initializedOrgIdRef.current !== currentOrganization.id) {
      const stored =
        typeof window !== "undefined"
          ? localStorage.getItem(`tickets.inbox.${currentOrganization.id}`)
          : null;
      // "all" or a valid inbox id; default to "all"
      const initialId =
        stored === "all" || (stored && inboxes.some((i) => i.id === stored))
          ? stored
          : "all";

      setSelectedInboxId(initialId);
      initializedOrgIdRef.current = currentOrganization.id;
      return;
    }

    // If selected inbox no longer exists, fall back to "all"
    if (
      selectedInboxId !== "all" &&
      inboxes.length > 0 &&
      !inboxes.some((i) => i.id === selectedInboxId)
    ) {
      setSelectedInboxId("all");
    }
  }, [currentOrganization?.id, inboxes, selectedInboxId]);

  // Persist selected inbox per org
  useEffect(() => {
    if (currentOrganization?.id) {
      localStorage.setItem(
        `tickets.inbox.${currentOrganization.id}`,
        selectedInboxId,
      );
    }
  }, [currentOrganization?.id, selectedInboxId]);

  // Load saved filter preferences when inbox changes
  useEffect(() => {
    if (!currentOrganization || !user) return;

    const orgId = currentOrganization.id;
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
  }, [currentOrganization?.id, selectedInboxId, user]);

  // Keep preferences ref in sync with user context
  useEffect(() => {
    if (user?.preferences) {
      savedPreferencesRef.current =
        user.preferences as TicketFilterPreferences;
    }
  }, [user?.preferences]);

  // Save filter preferences (debounced)
  useEffect(() => {
    if (
      !preferencesLoaded ||
      !currentOrganization ||
      !user
    )
      return;

    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      try {
        const orgId = currentOrganization.id;
        const basePrefs = savedPreferencesRef.current || {};
        const orgFilters = { ...basePrefs.ticketFilters?.[orgId] };

        orgFilters[selectedInboxId] = {
          statuses: statusFilter,
          priorities: priorityFilter,
          assigneeFilter: assigneeFilter,
        };

        const updatedPrefs: TicketFilterPreferences = {
          ...basePrefs,
          ticketFilters: {
            ...basePrefs.ticketFilters,
            [orgId]: orgFilters,
          },
        };

        await updateProfile(user.id, {
          preferences: updatedPrefs as Record<string, unknown>,
        });
        savedPreferencesRef.current = updatedPrefs;
      } catch {
        // Filter saving is best-effort
      }
    }, 1000);

    return () => clearTimeout(saveTimerRef.current);
  }, [
    statusFilter,
    priorityFilter,
    assigneeFilter,
    selectedInboxId,
    preferencesLoaded,
    currentOrganization?.id,
    user?.id,
  ]);

  // Fetch tags for colour map
  const { data: tags = [] } = useQuery({
    queryKey: ["tags", currentOrganization?.id],
    queryFn: getTags,
    enabled: !!currentOrganization,
    staleTime: 60_000,
  });

  const tagColorMap = useMemo(
    () => Object.fromEntries(tags.map((t) => [t.name, t.color])),
    [tags],
  );

  // Fetch open ticket counts per inbox (for tab badges)
  const inboxIds = useMemo(() => inboxes.map((i) => i.id), [inboxes]);

  const { data: openCounts = {} } = useQuery({
    queryKey: ["open-ticket-counts", inboxIds],
    queryFn: async () => {
      const entries = await Promise.all(
        inboxIds.map(async (id) => {
          const count = await getOpenTicketCount(id);
          return [id, count] as const;
        }),
      );
      return Object.fromEntries(entries) as Record<string, number>;
    },
    enabled: inboxIds.length > 0,
    staleTime: 60_000,
  });

  // Fetch profiles for assignee filter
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

  // Build ticket query params
  const ticketParams = useMemo(() => {
    const params: Parameters<typeof getTickets>[0] = {
      sort: "-created_at",
      page,
      per_page: 25,
    };
    if (selectedInboxId && selectedInboxId !== "all") {
      params.inbox_id = selectedInboxId;
    }
    if (statusFilter.length > 0) params.status = statusFilter;
    if (priorityFilter.length > 0) params.priority = priorityFilter;
    if (debouncedSearch) params.search = debouncedSearch;
    if (assigneeFilter === "mine" && user?.id) {
      params.assignee_id = user.id;
    } else if (assigneeFilter !== "all" && assigneeFilter !== "mine") {
      params.assignee_id = assigneeFilter;
    }
    return params;
  }, [
    selectedInboxId,
    statusFilter,
    priorityFilter,
    debouncedSearch,
    assigneeFilter,
    user?.id,
    page,
  ]);

  // Fetch tickets
  const {
    data: ticketsData,
    isLoading: ticketsLoading,
    error: ticketsError,
  } = useQuery({
    queryKey: ["tickets", ticketParams],
    queryFn: () => getTickets(ticketParams),
    enabled: !!currentOrganization,
    placeholderData: (prev) => prev,
    staleTime: 5_000,
  });

  // Show error toast
  useEffect(() => {
    if (ticketsError) {
      toast.error("Fout bij laden van tickets");
    }
  }, [ticketsError]);

  // Real-time: refresh ticket list and inbox counts on TicketUpdated events
  const queryClient = useQueryClient();
  const orgId = currentOrganization?.id;

  useEffect(() => {
    if (!echo || !orgId) return;

    const channel = echo.private(`org.${orgId}`);

    function handleTicketUpdated() {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      queryClient.invalidateQueries({ queryKey: ["open-ticket-counts"] });
    }

    channel.listen("TicketUpdated", handleTicketUpdated);

    return () => {
      channel.stopListening("TicketUpdated", handleTicketUpdated);
    };
  }, [orgId, queryClient]);

  const tickets = ticketsData?.data ?? [];
  const meta = ticketsData?.meta;

  // Handlers
  const handleInboxChange = useCallback((inboxId: string) => {
    setSelectedInboxId(inboxId);
    setPage(1);
    setPreferencesLoaded(false);
  }, []);

  const handleStatusChange = useCallback((statuses: string[]) => {
    setStatusFilter(statuses);
    setPage(1);
  }, []);

  const handlePriorityChange = useCallback((priorities: string[]) => {
    setPriorityFilter(priorities);
    setPage(1);
  }, []);

  const handleAssigneeChange = useCallback((value: string) => {
    setAssigneeFilter(value);
    setPage(1);
  }, []);

  const handleSearchChange = useCallback((value: string) => {
    setSearchInput(value);
    setPage(1);
  }, []);

  const handleTicketSelect = useCallback(
    (ticket: Ticket) => {
      router.push(`/tickets/${ticket.id}`);
    },
    [router],
  );

  const [exporting, setExporting] = useState(false);

  const handleExport = useCallback(async () => {
    setExporting(true);
    try {
      const exportParams = { ...ticketParams, per_page: 100, page: 1 };
      const result = await getTickets(exportParams);
      const allTickets = result.data;
      if (allTickets.length === 0) {
        toast.error("Geen tickets om te exporteren.");
        return;
      }
      if (result.meta?.total > 100) {
        toast.warning(
          `Export beperkt tot 100 van ${result.meta.total} tickets.`,
        );
      }
      const orgName =
        currentOrganization?.name?.replace(/\s+/g, "-") || "org";
      exportTicketsAsCsv(allTickets, `${orgName}-tickets-export.csv`);
    } catch {
      toast.error("Export mislukt. Probeer het opnieuw.");
    } finally {
      setExporting(false);
    }
  }, [ticketParams, currentOrganization?.name]);

  const handleOpenNewTicket = useCallback(() => {
    setShowNewTicket(true);
  }, []);

  const handleCloseNewTicket = useCallback(() => {
    setShowNewTicket(false);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-3xl font-bold">Tickets</h2>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={handleExport}
              disabled={tickets.length === 0 || exporting}
            >
              <Download className="h-4 w-4 mr-2" />
              {exporting ? "Exporteren..." : "Export CSV"}
            </Button>
            <Button onClick={handleOpenNewTicket}>
              <Plus className="h-4 w-4 mr-2" />
              Nieuw ticket
            </Button>
          </div>
        </div>

        <div className="mb-6">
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
          />
        </div>

        <nav
          aria-label="Inbox selectie"
          className="mb-6 inline-flex w-fit items-center gap-0.5 rounded-lg bg-muted p-[3px]"
        >
          <button
            type="button"
            onClick={() => handleInboxChange("all")}
            className={cn(
              "inline-flex items-center justify-center rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-all",
              selectedInboxId === "all"
                ? "bg-background text-foreground shadow-sm"
                : "text-foreground/60 hover:text-foreground",
            )}
            aria-current={selectedInboxId === "all" ? "true" : undefined}
          >
            Alle tickets
          </button>
          {inboxes.map((inbox) => (
            <button
              type="button"
              key={inbox.id}
              onClick={() => handleInboxChange(inbox.id)}
              className={cn(
                "inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-all",
                selectedInboxId === inbox.id
                  ? "bg-background text-foreground shadow-sm"
                  : "text-foreground/60 hover:text-foreground",
              )}
              aria-current={selectedInboxId === inbox.id ? "true" : undefined}
            >
              {inbox.name}
              {(openCounts[inbox.id] ?? 0) > 0 && (
                <span className="px-2 py-0.5 text-xs rounded-full bg-primary/10">
                  {openCounts[inbox.id]}
                </span>
              )}
            </button>
          ))}
        </nav>

        <ScrollArea className="h-[calc(100vh-320px)]">
          <TicketList
            tickets={tickets}
            tagColorMap={tagColorMap}
            loading={ticketsLoading && !ticketsData}
            onSelect={handleTicketSelect}
          />
        </ScrollArea>

        {meta && meta.last_page > 1 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t">
            <p className="text-sm text-muted-foreground">
              Pagina {meta.current_page} van {meta.last_page} (
              {meta.total} tickets)
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={meta.current_page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Vorige
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={meta.current_page >= meta.last_page}
                onClick={() => setPage((p) => p + 1)}
              >
                Volgende
              </Button>
            </div>
          </div>
        )}

        <NewTicketSheet
          open={showNewTicket}
          onClose={handleCloseNewTicket}
          inboxes={inboxes}
          defaultInboxId={selectedInboxId}
        />
      </main>
    </div>
  );
}
