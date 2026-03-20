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

export default function KoppelingenPage() {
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
        state: inbox.id,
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

  // ── Render ─────────────────────────────────────────────────────────
  return (
    <div className="stack" style={{ gap: "2rem" }}>
      <div>
        <h1 className="page__title">Koppelingen</h1>
        <p className="page__description">
          Beheer je Gmail- en Trello-integraties.
        </p>
      </div>

      {/* Gmail section */}
      <section className="stack" style={{ gap: "1rem" }}>
        <h2 className="heading-4">Gmail-koppelingen</h2>

        {inboxesLoading ? (
          <Card>
            <CardContent className="koppelingen__empty-content text-muted" style={{ padding: "2rem 0", textAlign: "center" }}>
              Inboxen laden…
            </CardContent>
          </Card>
        ) : gmailInboxes.length === 0 ? (
          <Card>
            <CardContent className="koppelingen__empty-content text-muted" style={{ padding: "2rem 0", textAlign: "center" }}>
              Geen Gmail-inboxen gevonden. Maak eerst een inbox aan via
              Instellingen.
            </CardContent>
          </Card>
        ) : (
          <div className="bento-grid bento-grid--cols-2">
            {gmailInboxes.map((inbox) => (
              <Card key={inbox.id}>
                <CardHeader className="card__header card__header--row">
                  <div className="stack stack--gap-2">
                    <CardTitle className="koppelingen__inbox-title row" style={{ gap: "0.5rem" }}>
                      <Mail style={{ height: "1rem", width: "1rem" }} />
                      {inbox.name}
                    </CardTitle>
                    <CardDescription>{inbox.email_address}</CardDescription>
                  </div>
                  <Badge
                    variant={inbox.gmail_connected ? "default" : "secondary"}
                  >
                    {inbox.gmail_connected ? "Verbonden" : "Niet verbonden"}
                  </Badge>
                </CardHeader>
                <CardContent className="row" style={{ gap: "0.5rem", paddingTop: "0.5rem" }}>
                  {inbox.gmail_connected ? (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={syncMutation.isPending}
                      onClick={() => handleSyncGmail(inbox.id)}
                    >
                      <RefreshCw
                        className={syncMutation.isPending ? "koppelingen__spin-icon" : ""}
                        style={{ height: "1rem", width: "1rem", marginRight: "0.5rem" }}
                      />
                      Synchroniseren
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => handleConnectGmail(inbox)}
                    >
                      <ExternalLink style={{ height: "1rem", width: "1rem", marginRight: "0.5rem" }} />
                      Verbinden
                    </Button>
                  )}
                  {inbox.last_synced_at && (
                    <span className="text-muted text-caption">
                      Laatste sync:{" "}
                      {new Date(inbox.last_synced_at).toLocaleString("nl-NL")}
                    </span>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Trello section */}
      <section className="stack" style={{ gap: "1rem" }}>
        <h2 className="heading-4">Trello-koppeling</h2>

        <Card>
          <CardHeader className="card__header card__header--row">
            <div className="stack stack--gap-2">
              <CardTitle className="koppelingen__inbox-title row" style={{ gap: "0.5rem" }}>
                <Link2 style={{ height: "1rem", width: "1rem" }} />
                Trello
              </CardTitle>
              <CardDescription>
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
          <CardContent style={{ paddingTop: "0.5rem" }}>
            {currentOrganization?.has_trello_token ? (
              <Button
                variant="destructive"
                size="sm"
                disabled={trelloDisconnectMutation.isPending}
                onClick={handleDisconnectTrello}
              >
                <Unlink style={{ height: "1rem", width: "1rem", marginRight: "0.5rem" }} />
                Ontkoppelen
              </Button>
            ) : (
              <Button
                size="sm"
                disabled={trelloConnecting}
                onClick={handleConnectTrello}
              >
                <Link2 style={{ height: "1rem", width: "1rem", marginRight: "0.5rem" }} />
                {trelloConnecting ? "Verbinden…" : "Verbinden met Trello"}
              </Button>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
