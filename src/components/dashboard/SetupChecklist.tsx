"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Check, X } from "lucide-react";
import { getInboxes } from "@/api/inboxes";
import { getProfiles } from "@/api/profiles";
import { getSlaPolicies } from "@/api/sla";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "@/contexts/OrganizationContext";
import { cn } from "@/lib/utils";

const DISMISS_KEY = "velo.setupChecklist.dismissed";

interface Step {
  key: string;
  label: string;
  done: boolean;
  href: string;
  cta: string;
}

function readDismissed(): boolean {
  try {
    return window.localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * "Velo inrichten": the five setup steps that get a new organisation to its
 * first ticket and first reply. Shown to admins only, derived from existing
 * data, hidden once everything is done or when dismissed.
 */
export function SetupChecklist() {
  const { user, isAdmin } = useAuth();
  const { currentOrganization } = useOrganization();
  const orgId = currentOrganization?.id;
  const [dismissed, setDismissed] = useState(readDismissed);

  const enabled = isAdmin && !dismissed && !!orgId;
  const inboxes = useQuery({ queryKey: ["inboxes", "setup", orgId], queryFn: () => getInboxes(), enabled });
  const profiles = useQuery({ queryKey: ["profiles", orgId], queryFn: getProfiles, enabled });
  const sla = useQuery({ queryKey: ["slaPolicies", orgId], queryFn: getSlaPolicies, enabled });

  const steps = useMemo<Step[]>(() => {
    const inboxList = inboxes.data ?? [];
    return [
      {
        key: "inbox",
        label: "Een inbox koppelen",
        done: inboxList.some((i) => i.connection_type === "dns" || i.gmail_connected),
        href: "/admin?section=inboxes",
        cta: "Koppelen",
      },
      {
        key: "team",
        label: "Collega’s toevoegen",
        done: (profiles.data?.length ?? 0) > 1,
        href: "/admin?section=users",
        cta: "Toevoegen",
      },
      {
        key: "sla",
        label: "SLA-beleid instellen",
        done: (sla.data?.length ?? 0) > 0,
        href: "/admin?section=sla",
        cta: "Instellen",
      },
      {
        key: "discord",
        label: "Meldingen naar Discord sturen",
        done: inboxList.some((i) => Boolean(i.discord_webhook_url)),
        href: "/admin?section=discord",
        cta: "Koppelen",
      },
      {
        key: "signature",
        label: "E-mailhandtekening opmaken",
        done: Boolean(user?.email_signature || user?.organization_email_signature),
        href: "/settings",
        cta: "Instellen",
      },
    ];
  }, [inboxes.data, profiles.data, sla.data, user]);

  const handleDismiss = useCallback(() => {
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Storage can be unavailable (private mode); hiding for this session is enough.
    }
    setDismissed(true);
  }, []);

  const loading = inboxes.isLoading || profiles.isLoading || sla.isLoading;
  const doneCount = steps.filter((s) => s.done).length;

  if (!enabled || loading || doneCount === steps.length) return null;

  return (
    <section className="setup-checklist" aria-labelledby="setup-checklist-title">
      <div className="setup-checklist__head">
        <div className="setup-checklist__titles">
          <h2 id="setup-checklist-title" className="setup-checklist__title">Velo inrichten</h2>
          <span className="setup-checklist__count">
            {doneCount} van {steps.length} stappen klaar
          </span>
        </div>
        <button
          type="button"
          className="setup-checklist__dismiss"
          aria-label="Inrichten verbergen"
          onClick={handleDismiss}
        >
          <X />
        </button>
      </div>

      <div className="setup-checklist__progress" aria-hidden="true">
        {steps.map((s) => (
          <span key={s.key} className={cn("setup-checklist__segment", s.done && "setup-checklist__segment--done")} />
        ))}
      </div>

      <ul className="setup-checklist__list">
        {steps.map((s) => (
          <li key={s.key} className={cn("setup-checklist__item", s.done && "setup-checklist__item--done")}>
            <span className="setup-checklist__mark" aria-hidden="true">
              {s.done && <Check />}
            </span>
            <span className="setup-checklist__label">
              {s.label}
              {s.done && <span className="visually-hidden"> (klaar)</span>}
            </span>
            {!s.done && (
              <Link href={s.href} className="setup-checklist__cta">
                {s.cta}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
