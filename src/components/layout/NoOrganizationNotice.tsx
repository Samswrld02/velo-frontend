import { Building2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";

interface NoOrganizationNoticeProps {
  isAdmin: boolean;
  onLogout: () => void;
}

/** Getoond als een ingelogde gebruiker (nog) geen lid is van een organisatie, i.p.v. eeuwig te laden. */
export function NoOrganizationNotice({ isAdmin, onLogout }: NoOrganizationNoticeProps) {
  return (
    <main className="no-organization">
      <div className="no-organization__card">
        <Building2 className="no-organization__icon" aria-hidden="true" />
        <h1 className="no-organization__title">Je bent nog geen lid van een organisatie</h1>
        <p className="no-organization__text">
          {isAdmin
            ? "Maak in het beheer een organisatie aan of voeg jezelf toe aan een bestaande organisatie."
            : "Vraag een beheerder om je aan een organisatie toe te voegen. Daarna kun je hier verder."}
        </p>
        <div className="no-organization__actions">
          {isAdmin && (
            <a href="/admin" className={buttonVariants({ variant: "default" })}>
              Naar beheer
            </a>
          )}
          <Button variant="ghost" onClick={onLogout}>
            Uitloggen
          </Button>
        </div>
      </div>
    </main>
  );
}
