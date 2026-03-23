"use client";

import type { Inbox } from "@/api/types";

interface InboxSetupGuideProps {
  inbox: Inbox;
}

export function InboxSetupGuide({ inbox }: InboxSetupGuideProps) {
  if (inbox.connection_type === "gmail") {
    return (
      <div className="setup-guide">
        <h4 className="setup-guide__title">Gmail Setup</h4>
        <ol className="setup-guide__steps">
          <li>
            Klik op &apos;Verbinden&apos; om het Gmail-account te koppelen via Google OAuth.
          </li>
          <li>Verleen toegang tot je Gmail-inbox wanneer daarom gevraagd wordt.</li>
          <li>
            De inbox wordt automatisch gesynchroniseerd na het koppelen.
          </li>
        </ol>
        <div className="setup-guide__status">
          <strong>Status:</strong>{" "}
          {inbox.gmail_connected ?? false ? (
            <span className="text-success">Verbonden</span>
          ) : (
            <span className="text-warning">Niet verbonden</span>
          )}
          {inbox.last_synced_at && (
            <span className="setup-guide__sync-time">
              — Laatst gesynchroniseerd: {new Date(inbox.last_synced_at).toLocaleString("nl-NL")}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="setup-guide">
      <h4 className="setup-guide__title">DNS / SMTP Setup</h4>
      <ol className="setup-guide__steps">
        <li>
          Stel een MX-record in dat verwijst naar de Velo mail server.
        </li>
        <li>
          Configureer SPF, DKIM en DMARC records voor{" "}
          <code className="setup-guide__code">{inbox.email_address}</code>.
        </li>
        <li>
          Stel optioneel een reply-from adres in als dat afwijkt van het inbox-adres.
        </li>
      </ol>
      <div className="setup-guide__status">
        <strong>Inbox e-mail:</strong> {inbox.email_address}
        {inbox.reply_from_email && (
          <span className="setup-guide__reply-from">
            — <strong>Reply-from:</strong> {inbox.reply_from_email}
          </span>
        )}
      </div>
    </div>
  );
}
