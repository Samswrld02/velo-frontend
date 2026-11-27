"use client";

import { useState, useSyncExternalStore } from "react";
import {
  Users,
  Building2,
  Inbox,
  FileText,
  Zap,
  ShieldBan,
  MessageSquare,
  LayoutGrid,
  Clock,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { UserManagement } from "@/components/admin/UserManagement";
import { OrganizationManagement } from "@/components/admin/OrganizationManagement";
import { InboxManagement } from "@/components/admin/InboxManagement";
import { EmailTemplateManager } from "@/components/admin/EmailTemplateManager";
import { InboxAutomation } from "@/components/admin/InboxAutomation";
import { EmailBlockPatterns } from "@/components/admin/EmailBlockPatterns";
import { DiscordHooksManager } from "@/components/admin/DiscordHooksManager";
import { TrelloCommandsManager } from "@/components/admin/TrelloCommandsManager";
import { SlaPolicyManager } from "@/components/admin/SlaPolicyManager";

interface NavItem {
  value: string;
  label: string;
  icon: LucideIcon;
  group: string;
}

const NAV_ITEMS: NavItem[] = [
  { value: "users", label: "Gebruikers", icon: Users, group: "Mensen" },
  { value: "organizations", label: "Organisaties", icon: Building2, group: "Mensen" },
  { value: "inboxes", label: "Inboxen", icon: Inbox, group: "E-mail" },
  { value: "templates", label: "Sjablonen", icon: FileText, group: "E-mail" },
  { value: "automation", label: "Automatisering", icon: Zap, group: "E-mail" },
  { value: "block-patterns", label: "Blokkeerpatronen", icon: ShieldBan, group: "E-mail" },
  { value: "discord", label: "Discord", icon: MessageSquare, group: "Koppelingen en afspraken" },
  { value: "trello", label: "Trello", icon: LayoutGrid, group: "Koppelingen en afspraken" },
  { value: "sla", label: "SLA-beleid", icon: Clock, group: "Koppelingen en afspraken" },
];

const NAV_GROUPS = Array.from(new Set(NAV_ITEMS.map((item) => item.group)));

type SectionValue = (typeof NAV_ITEMS)[number]["value"];

function SectionContent({ value }: { value: SectionValue }) {
  switch (value) {
    case "users":
      return <UserManagement />;
    case "organizations":
      return <OrganizationManagement />;
    case "inboxes":
      return <InboxManagement />;
    case "templates":
      return <EmailTemplateManager />;
    case "automation":
      return <InboxAutomation />;
    case "block-patterns":
      return <EmailBlockPatterns />;
    case "discord":
      return <DiscordHooksManager />;
    case "trello":
      return <TrelloCommandsManager />;
    case "sla":
      return <SlaPolicyManager />;
  }
}

const subscribeToNothing = () => () => {};
const readSearch = () => window.location.search;
const readEmptySearch = () => "";

function isSectionValue(value: string | null): value is SectionValue {
  return value !== null && NAV_ITEMS.some((item) => item.value === value);
}

export default function AdminPage() {
  // Deep link from e.g. the dashboard setup checklist: /admin?section=sla.
  // The server snapshot is empty, so server and first client render match.
  const search = useSyncExternalStore(subscribeToNothing, readSearch, readEmptySearch);
  const requested = new URLSearchParams(search).get("section");
  const [chosenSection, setChosenSection] = useState<SectionValue | null>(null);
  const activeSection: SectionValue =
    chosenSection ?? (isSectionValue(requested) ? requested : "users");

  const handleNavClick = (value: string) => {
    setChosenSection(value as SectionValue);
  };

  return (
    <div className="admin-page">
      <div className="admin-page__header">
        <h1 className="admin-page__title">Beheer</h1>
        <p className="admin-page__subtitle">
          Gebruikers, inboxen, automatisering en afspraken over reactietijden.
        </p>
      </div>

      <div className="admin-page__layout">
        <nav className="admin-nav" aria-label="Beheermenu">
          {NAV_GROUPS.map((group) => (
            <div key={group} className="admin-nav__group">
              <span className="admin-nav__group-label">{group}</span>
              {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                const isActive = activeSection === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    className={`admin-nav__item${isActive ? " admin-nav__item--active" : ""}`}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => handleNavClick(item.value)}
                  >
                    <item.icon className="admin-nav__icon" />
                    <span className="admin-nav__label">{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="admin-page__content">
          <SectionContent value={activeSection} />
        </div>
      </div>
    </div>
  );
}
