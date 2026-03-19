"use client";

import { AlertCircle } from "lucide-react";

export function TrelloCommandsManager() {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Trello Commando&apos;s</h2>
      <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-4">
        <AlertCircle className="h-5 w-5 text-muted-foreground mt-0.5" />
        <div>
          <p className="text-sm font-medium">Nog niet beschikbaar</p>
          <p className="text-sm text-muted-foreground mt-1">
            De Trello integratie-backend (BE-25) is nog niet gedeployed. Deze
            functionaliteit wordt beschikbaar zodra de backend-routes zijn
            geïmplementeerd.
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            Geplande functionaliteit: beheer van Trello-commando&apos;s per
            inbox, koppeling van Trello-borden, en automatische
            kaartbeheeracties.
          </p>
        </div>
      </div>
    </div>
  );
}
