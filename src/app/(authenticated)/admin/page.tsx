"use client";

import { useState, useCallback } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { CronMonitor } from "@/components/admin/CronMonitor";
import { UserManagement } from "@/components/admin/UserManagement";
import { OrganizationManagement } from "@/components/admin/OrganizationManagement";
import { InboxManagement } from "@/components/admin/InboxManagement";
import { EmailTemplateManager } from "@/components/admin/EmailTemplateManager";
import { InboxAutomation } from "@/components/admin/InboxAutomation";
import { EmailBlockPatterns } from "@/components/admin/EmailBlockPatterns";
import { DiscordHooksManager } from "@/components/admin/DiscordHooksManager";
import { TrelloCommandsManager } from "@/components/admin/TrelloCommandsManager";
import { DatabaseExport } from "@/components/admin/DatabaseExport";
import { SlaPolicyManager } from "@/components/admin/SlaPolicyManager";

const TABS = [
  { value: "users", label: "Gebruikers" },
  { value: "organizations", label: "Organisaties" },
  { value: "inboxes", label: "Inboxen" },
  { value: "templates", label: "Templates" },
  { value: "automation", label: "Automatisering" },
  { value: "block-patterns", label: "Blokkeerpatronen" },
  { value: "discord", label: "Discord" },
  { value: "trello", label: "Trello" },
  { value: "sla", label: "SLA" },
  { value: "cron", label: "Cronjobs" },
  { value: "export", label: "Export" },
] as const;

type TabValue = (typeof TABS)[number]["value"];

function TabPanel({ value, activeTab }: { value: TabValue; activeTab: TabValue }) {
  if (value !== activeTab) return null;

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
    case "export":
      return <DatabaseExport />;
  }
}

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<TabValue>("users");

  const handleTabChange = useCallback((value: string | null) => {
    if (value) setActiveTab(value as TabValue);
  }, []);

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-semibold mb-6">Beheer</h1>
      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList variant="line" className="w-full overflow-x-auto">
          {TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {TABS.map((tab) => (
          <TabsContent key={tab.value} value={tab.value}>
            <TabPanel value={tab.value} activeTab={activeTab} />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
