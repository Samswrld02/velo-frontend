"use client";

import { AlertCircle } from "lucide-react";

export function TrelloCommandsManager() {
  return (
    <div className="stack stack--gap-6">
      <div className="admin-section__header">
        <div>
          <h2 className="admin-section__title">Trello Commando&apos;s</h2>
          <p className="admin-section__subtitle">Beheer Trello-integratie en commando&apos;s</p>
        </div>
      </div>
      <div className="notice notice--muted">
        <AlertCircle className="notice__icon" />
        <div>
          <p className="notice__title">Nog niet beschikbaar</p>
          <p className="notice__description">
            De Trello integratie-backend (BE-25) is nog niet gedeployed. Deze
            functionaliteit wordt beschikbaar zodra de backend-routes zijn
            geimplementeerd.
          </p>
          <p className="notice__footnote">
            Geplande functionaliteit: beheer van Trello-commando&apos;s per
            inbox, koppeling van Trello-borden, en automatische
            kaartbeheeracties.
          </p>
        </div>
      </div>
    </div>
  );
}
