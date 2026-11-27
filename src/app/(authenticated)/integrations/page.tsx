"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Mail, RefreshCw, Link2, Unlink, ExternalLink } from "lucide-react";

import { useOrganization } from "@/contexts/OrganizationContext";
import { getInboxes, syncGmailInbox } from "@/api/inboxes";
import { updateOrganization } from "@/api/organizations";
import { getTrelloOAuthUrl } from "@/api/trello";
import type { Inbox } from "@/api/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DiscordLinkRow } from "@/components/integrations/DiscordLinkRow";
import { DiscordGuildsCard } from "@/components/integrations/DiscordGuildsCard";

export default function IntegrationsPage() {
  const { currentOrganization, setCurrentOrganization } = useOrganization();
  const orgId = currentOrganization?.id;
  const queryClient = useQueryClient();

  // ── Gmail inboxes ──────────────────────────────────────────────────
  const { data: gmailInboxes = [], isLoading: inboxesLoading } = useQuery({
    queryKey: ["inboxes", "gmail", orgId],
    queryFn: () => getInboxes({ connection_type: "gmail" }),
    enabled: !!orgId,
    staleTime: 60_000,
  });

  const syncMutation = useMutation({
    mutationFn: syncGmailInbox,
    onSuccess: () => {
      toast.success("Gmail synchronisatie gestart.");
      queryClient.invalidateQueries({ queryKey: ["inboxes", "gmail", orgId] });
    },
    onError: () => {
      toast.error("Gmail synchronisatie mislukt.");
    },
  });

  const handleConnectGmail = useCallback(
    (inbox: Inbox) => {
      const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
      if (!clientId) {
        toast.error("Google Client ID is niet geconfigureerd.");
        return;
      }

      const redirectUri = `${window.location.origin}/gmail-callback`;
      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: "code",
        scope: [
          "https://www.googleapis.com/auth/gmail.readonly",
          "https://www.googleapis.com/auth/gmail.send",
          "https://www.googleapis.com/auth/gmail.modify",
        ].join(" "),
        access_type: "offline",
        prompt: "consent",
        state: `${inbox.id}:${localStorage.getItem("currentOrganizationId") ?? ""}`,
      });

      window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
    },
    [],
  );

  const handleSyncGmail = useCallback(
    (inboxId: string) => {
      syncMutation.mutate(inboxId);
    },
    [syncMutation],
  );

  // ── Trello ─────────────────────────────────────────────────────────
  const popupRef = useRef<Window | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [trelloConnecting, setTrelloConnecting] = useState(false);

  const trelloDisconnectMutation = useMutation({
    mutationFn: () =>
      updateOrganization(orgId!, { trello_api_token: null }),
    onSuccess: (updatedOrg) => {
      setCurrentOrganization(updatedOrg);
      toast.success("Trello-koppeling verwijderd.");
    },
    onError: () => {
      toast.error("Kon Trello-koppeling niet verwijderen.");
    },
  });

  const handleTrelloToken = useCallback(
    async (token: string) => {
      if (!orgId) return;
      setTrelloConnecting(true);
      try {
        const updatedOrg = await updateOrganization(orgId, {
          trello_api_token: token,
        });
        setCurrentOrganization(updatedOrg);
        toast.success("Trello succesvol gekoppeld!");
      } catch {
        toast.error("Kon Trello-token niet opslaan.");
      } finally {
        setTrelloConnecting(false);
      }
    },
    [orgId, setCurrentOrganization],
  );

  // Listen for postMessage from Trello OAuth popup
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== "https://trello.com") return;
      if (typeof event.data === "string" && event.data.length > 10) {
        handleTrelloToken(event.data);
        popupRef.current?.close();
      }
    };

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [handleTrelloToken]);

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const handleConnectTrello = useCallback(async () => {
    setTrelloConnecting(true);
    let authUrl: string;
    try {
      authUrl = await getTrelloOAuthUrl();
    } catch {
      toast.error("Kon Trello OAuth URL niet ophalen.");
      setTrelloConnecting(false);
      return;
    }
    setTrelloConnecting(false);

    const popup = window.open(authUrl, "trello-auth", "width=600,height=700");

    if (!popup) {
      toast.error("Pop-up geblokkeerd. Sta pop-ups toe en probeer opnieuw.");
      return;
    }

    popupRef.current = popup;

    // Fallback: poll for popup closure (in case postMessage doesn't fire)
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(() => {
      if (popup.closed) {
        if (pollRef.current) clearInterval(pollRef.current);
        pollRef.current = null;
      }
    }, 1000);
  }, []);

  const handleDisconnectTrello = useCallback(() => {
    trelloDisconnectMutation.mutate();
  }, [trelloDisconnectMutation]);

  // Summary chips (Fjord): what works, and what needs a look first.
  // Trello is optional, so it only counts once it is connected; a Gmail inbox
  // that exists but isn't connected is the one thing that needs attention.
  const hasTrello = Boolean(currentOrganization?.has_trello_token);
  const activeCount = gmailInboxes.filter((i) => i.gmail_connected).length + (hasTrello ? 1 : 0);
  const attentionCount = gmailInboxes.filter((i) => !i.gmail_connected).length;

  // ── Render ─────────────────────────────────────────────────────────
  return (
    <div className="integrations-page">
      <div className="integrations-page__header">
        <h1 className="page__title">Integraties</h1>
        <p className="page__description">
          Koppel je mailboxen, borden en chatkanalen aan Velo.
        </p>
      </div>

      {!inboxesLoading && (
        <div className="integrations-page__summary" role="status">
          <span className="integrations-page__chip">
            <span className="integrations-page__chip-dot integrations-page__chip-dot--ok" />
            {activeCount} actief
          </span>
          {attentionCount > 0 && (
            <span className="integrations-page__chip">
              <span className="integrations-page__chip-dot integrations-page__chip-dot--warn" />
              {attentionCount} {attentionCount === 1 ? "vraagt" : "vragen"} je aandacht
            </span>
          )}
        </div>
      )}

      {/* Gmail section */}
      <section className="integrations-section">
        <h2 className="integrations-section__title">Gmail</h2>

        {inboxesLoading ? (
          <Card>
            <CardContent className="integrations-page__empty">
              Inboxen laden…
            </CardContent>
          </Card>
        ) : gmailInboxes.length === 0 ? (
          <Card>
            <CardContent className="integrations-page__empty">
              Geen Gmail-inboxen gevonden. Maak eerst een inbox aan via
              Instellingen.
            </CardContent>
          </Card>
        ) : (
          <div className="integrations-grid">
            {gmailInboxes.map((inbox) => (
              <GmailInboxCard
                key={inbox.id}
                inbox={inbox}
                isSyncing={syncMutation.isPending}
                onSync={handleSyncGmail}
                onConnect={handleConnectGmail}
              />
            ))}
          </div>
        )}
      </section>

      {/* Trello section */}
      <section className="integrations-section">
        <h2 className="integrations-section__title">Trello</h2>

        <Card>
          <CardHeader className="integration-card__header">
            <div className="integration-card__info">
              <CardTitle className="integration-card__title">
                <Link2 />
                Trello
              </CardTitle>
              <CardDescription className="integration-card__description">
                Koppel Trello om borden en kaarten te synchroniseren met
                tickets.
              </CardDescription>
            </div>
            <Badge
              variant={
                currentOrganization?.has_trello_token ? "default" : "secondary"
              }
            >
              {currentOrganization?.has_trello_token
                ? "Verbonden"
                : "Niet verbonden"}
            </Badge>
          </CardHeader>
          <CardContent className="integration-card__actions">
            {currentOrganization?.has_trello_token ? (
              <Button
                variant="destructive"
                size="sm"
                disabled={trelloDisconnectMutation.isPending}
                onClick={handleDisconnectTrello}
              >
                <Unlink />
                Ontkoppelen
              </Button>
            ) : (
              <Button
                size="sm"
                disabled={trelloConnecting}
                onClick={handleConnectTrello}
              >
                <Link2 />
                {trelloConnecting ? "Verbinden…" : "Verbinden met Trello"}
              </Button>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Discord section */}
      <section className="integrations-section">
        <h2 className="integrations-section__title">Discord</h2>
        <div className="integrations-grid">
          <DiscordLinkRow />
          <DiscordGuildsCard />
        </div>
      </section>
    </div>
  );
}

function GmailInboxCard({
  inbox,
  isSyncing,
  onSync,
  onConnect,
}: {
  inbox: Inbox;
  isSyncing: boolean;
  onSync: (inboxId: string) => void;
  onConnect: (inbox: Inbox) => void;
}) {
  const handleSync = useCallback(() => { onSync(inbox.id); }, [onSync, inbox.id]);
  const handleConnect = useCallback(() => { onConnect(inbox); }, [onConnect, inbox]);

  return (
    <Card>
      <CardHeader className="integration-card__header">
        <div className="integration-card__info">
          <CardTitle className="integration-card__title">
            <Mail />
            {inbox.name}
          </CardTitle>
          <CardDescription className="integration-card__description">
            {inbox.email_address}
          </CardDescription>
        </div>
        <Badge variant={inbox.gmail_connected ? "default" : "secondary"}>
          {inbox.gmail_connected ? "Verbonden" : "Niet verbonden"}
        </Badge>
      </CardHeader>
      <CardContent className="integration-card__actions">
        {inbox.gmail_connected ? (
          <Button
            variant="outline"
            size="sm"
            disabled={isSyncing}
            onClick={handleSync}
          >
            <RefreshCw className={isSyncing ? "integrations-page__spin-icon" : ""} />
            Synchroniseren
          </Button>
        ) : (
          <Button size="sm" onClick={handleConnect}>
            <ExternalLink />
            Verbinden
          </Button>
        )}
        {inbox.last_synced_at && (
          <span className="integration-card__sync-time">
            Laatste sync:{" "}
            {new Date(inbox.last_synced_at).toLocaleString("nl-NL")}
          </span>
        )}
      </CardContent>
    </Card>
  );
}
