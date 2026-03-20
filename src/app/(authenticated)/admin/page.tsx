"use client";

import { useState, useCallback } from "react";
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
  Timer,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { CronMonitor } from "@/components/admin/CronMonitor";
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
}

const NAV_ITEMS: NavItem[] = [
  { value: "users", label: "Gebruikers", icon: Users },
  { value: "organizations", label: "Organisaties", icon: Building2 },
  { value: "inboxes", label: "Inboxen", icon: Inbox },
  { value: "templates", label: "Templates", icon: FileText },
  { value: "automation", label: "Automatisering", icon: Zap },
  { value: "block-patterns", label: "Blokkeerpatronen", icon: ShieldBan },
  { value: "discord", label: "Discord", icon: MessageSquare },
  { value: "trello", label: "Trello", icon: LayoutGrid },
  { value: "sla", label: "SLA", icon: Clock },
  { value: "cron", label: "Cronjobs", icon: Timer },
];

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
    case "cron":
      return <CronMonitor />;
  }
}

export default function AdminPage() {
  const [activeSection, setActiveSection] = useState<SectionValue>("users");

  const handleNavClick = useCallback((value: string) => {
    setActiveSection(value as SectionValue);
  }, []);

  return (
    <div className="admin-page">
      <div className="admin-page__header">
        <h1 className="admin-page__title">Beheer</h1>
        <p className="admin-page__subtitle">
          Systeeminstellingen, gebruikers en integraties
        </p>
      </div>

      <div className="admin-page__layout">
        <nav className="admin-nav" aria-label="Beheermenu">
          {NAV_ITEMS.map((item) => {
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
        </nav>

        <div className="admin-page__content">
          <SectionContent value={activeSection} />
        </div>
      </div>
    </div>
  );
}
