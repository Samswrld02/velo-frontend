"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Mail, RefreshCw, Link2, Unlink, ExternalLink } from "lucide-react";

import { useOrganization } from "@/contexts/OrganizationContext";
import { getInboxes, syncGmailInbox } from "@/api/inboxes";
import { updateOrganization } from "@/api/organizations";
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

  const handleConnectTrello = useCallback(() => {
    const apiKey = process.env.NEXT_PUBLIC_TRELLO_API_KEY;
    if (!apiKey) {
      toast.error("Trello API Key is niet geconfigureerd.");
      return;
    }

    const returnUrl = window.location.origin;
    const authUrl =
      `https://trello.com/1/authorize?` +
      `expiration=never` +
      `&name=Velo%20Helpdesk` +
      `&scope=read,write` +
      `&response_type=token` +
      `&callback_method=postMessage` +
      `&return_url=${encodeURIComponent(returnUrl)}` +
      `&key=${apiKey}`;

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
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Koppelingen</h1>
        <p className="text-muted-foreground">
          Beheer je Gmail- en Trello-integraties.
        </p>
      </div>

      {/* Gmail section */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Gmail-koppelingen</h2>

        {inboxesLoading ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              Inboxen laden…
            </CardContent>
          </Card>
        ) : gmailInboxes.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              Geen Gmail-inboxen gevonden. Maak eerst een inbox aan via
              Instellingen.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {gmailInboxes.map((inbox) => (
              <Card key={inbox.id}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <div className="space-y-1">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Mail className="h-4 w-4" />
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
                <CardContent className="flex items-center gap-2 pt-2">
                  {inbox.gmail_connected ? (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={syncMutation.isPending}
                      onClick={() => handleSyncGmail(inbox.id)}
                    >
                      <RefreshCw
                        className={`h-4 w-4 mr-2 ${syncMutation.isPending ? "animate-spin" : ""}`}
                      />
                      Synchroniseren
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => handleConnectGmail(inbox)}
                    >
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Verbinden
                    </Button>
                  )}
                  {inbox.last_synced_at && (
                    <span className="text-xs text-muted-foreground">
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
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Trello-koppeling</h2>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div className="space-y-1">
              <CardTitle className="text-base flex items-center gap-2">
                <Link2 className="h-4 w-4" />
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
          <CardContent className="pt-2">
            {currentOrganization?.has_trello_token ? (
              <Button
                variant="destructive"
                size="sm"
                disabled={trelloDisconnectMutation.isPending}
                onClick={handleDisconnectTrello}
              >
                <Unlink className="h-4 w-4 mr-2" />
                Ontkoppelen
              </Button>
            ) : (
              <Button
                size="sm"
                disabled={trelloConnecting}
                onClick={handleConnectTrello}
              >
                <Link2 className="h-4 w-4 mr-2" />
                {trelloConnecting ? "Verbinden…" : "Verbinden met Trello"}
              </Button>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
