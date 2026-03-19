"use client";

import type { Inbox } from "@/api/types";

interface InboxSetupGuideProps {
  inbox: Inbox;
}

export function InboxSetupGuide({ inbox }: InboxSetupGuideProps) {
  if (inbox.connection_type === "gmail") {
    return (
      <div className="rounded-lg border bg-muted/30 p-4 space-y-3">
        <h4 className="text-sm font-medium">Gmail Setup</h4>
        <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
          <li>
            Koppel het Gmail-account via de synchronisatieknop hieronder.
          </li>
          <li>Verleen toegang tot je Gmail-inbox wanneer daarom gevraagd wordt.</li>
          <li>
            De inbox wordt automatisch gesynchroniseerd na het koppelen.
          </li>
        </ol>
        <div className="text-xs text-muted-foreground">
          <strong>Status:</strong>{" "}
          {inbox.gmail_connected ?? false ? (
            <span className="text-green-600">Verbonden</span>
          ) : (
            <span className="text-orange-500">Niet verbonden</span>
          )}
          {inbox.last_synced_at && (
            <span className="ml-2">
              — Laatst gesynchroniseerd: {new Date(inbox.last_synced_at).toLocaleString("nl-NL")}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border bg-muted/30 p-4 space-y-3">
      <h4 className="text-sm font-medium">DNS / SMTP Setup</h4>
      <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
        <li>
          Stel een MX-record in dat verwijst naar de Velo mail server.
        </li>
        <li>
          Configureer SPF, DKIM en DMARC records voor{" "}
          <code className="bg-muted px-1 rounded text-xs">{inbox.email_address}</code>.
        </li>
        <li>
          Stel optioneel een reply-from adres in als dat afwijkt van het inbox-adres.
        </li>
      </ol>
      <div className="text-xs text-muted-foreground">
        <strong>Inbox e-mail:</strong> {inbox.email_address}
        {inbox.reply_from_email && (
          <span className="ml-2">
            — <strong>Reply-from:</strong> {inbox.reply_from_email}
          </span>
        )}
      </div>
    </div>
  );
}
