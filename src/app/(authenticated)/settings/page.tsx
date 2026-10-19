"use client";

import { useState, useCallback, useMemo, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { User, Mail, Bell, Shield, RotateCcw } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "@/contexts/OrganizationContext";
import { updateProfile } from "@/api/profiles";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { RichTextEditor } from "@/components/tickets/RichTextEditor";
import { DiscordLinkRow } from "@/components/settings/DiscordLinkRow";
import { getInitials } from "@/lib/utils";
import { discordLinkMessage } from "@/lib/discordLinkMessage";

type Tab = "profiel" | "handtekening" | "meldingen";

const TAB_PARAM_MAP: Record<string, Tab> = {
  notifications: "meldingen",
  profile: "profiel",
  signature: "handtekening",
};

const NAV_ITEMS: { key: Tab; label: string; icon: React.ElementType }[] = [
  { key: "profiel", label: "Profiel", icon: User },
  { key: "handtekening", label: "E-mailhandtekening", icon: Mail },
  { key: "meldingen", label: "Meldingen", icon: Bell },
];

function resolveTemplate(
  template: string,
  user: {
    name: string;
    function_title: string | null;
    email: string;
    phone: string | null;
  },
): string {
  return template
    .replace(/\{name\}/g, user.name ?? "")
    .replace(/\{function\}/g, user.function_title ?? "")
    .replace(/\{email\}/g, user.email ?? "")
    .replace(/\{phone\}/g, user.phone ?? "");
}

export default function SettingsPage() {
  const { user, isAdmin, setUser } = useAuth();
  const { currentOrganization } = useOrganization();
  const searchParams = useSearchParams();
  const router = useRouter();
  const discordStatus = searchParams.get("discord");
  const [activeTab, setActiveTab] = useState<Tab>(() => {
    const tab = searchParams.get("tab");
    return (tab ? TAB_PARAM_MAP[tab] : undefined) ?? "profiel";
  });

  // Profile form state
  const [name, setName] = useState(user?.name ?? "");
  const [functionTitle, setFunctionTitle] = useState(
    user?.function_title ?? "",
  );
  const [phone, setPhone] = useState(user?.phone ?? "");

  // Per-org signature state
  const [orgSignature, setOrgSignature] = useState(
    user?.organization_email_signature ?? "",
  );

  // Notification preferences state
  const [notifNewTicket, setNotifNewTicket] = useState(
    () =>
      (user?.preferences?.notifications as Record<string, boolean> | undefined)
        ?.new_ticket ?? true,
  );
  const [notifReply, setNotifReply] = useState(
    () =>
      (user?.preferences?.notifications as Record<string, boolean> | undefined)
        ?.ticket_reply ?? true,
  );
  const [notifAssigned, setNotifAssigned] = useState(
    () =>
      (user?.preferences?.notifications as Record<string, boolean> | undefined)
        ?.ticket_assigned ?? true,
  );
  const [notifClosed, setNotifClosed] = useState(
    () =>
      (user?.preferences?.notifications as Record<string, boolean> | undefined)
        ?.ticket_closed ?? true,
  );
  const [notifSlaWarning, setNotifSlaWarning] = useState(
    () =>
      (user?.preferences?.notifications as Record<string, boolean> | undefined)
        ?.sla_warning ?? true,
  );

  // Resolved org template preview
  const signatureTemplate = currentOrganization?.signature_template;
  const resolvedTemplate = useMemo(() => {
    if (!signatureTemplate || !user) return null;
    return resolveTemplate(signatureTemplate, user);
  }, [signatureTemplate, user]);

  // Sync local state when user data changes (state adjusted during render, not in an effect)
  const [syncedUser, setSyncedUser] = useState(user);
  if (user !== syncedUser) {
    setSyncedUser(user);
    if (user) {
      setName(user.name);
      setFunctionTitle(user.function_title ?? "");
      setPhone(user.phone ?? "");
      setOrgSignature(user.organization_email_signature ?? "");
      const notifs = user.preferences?.notifications as
        | Record<string, boolean>
        | undefined;
      setNotifNewTicket(notifs?.new_ticket ?? true);
      setNotifReply(notifs?.ticket_reply ?? true);
      setNotifAssigned(notifs?.ticket_assigned ?? true);
      setNotifClosed(notifs?.ticket_closed ?? true);
      setNotifSlaWarning(notifs?.sla_warning ?? true);
    }
  }

  // After the Discord OAuth flow the backend sends us back with ?discord=<status>
  useEffect(() => {
    const message = discordLinkMessage(discordStatus);
    if (!message) return;

    // A fixed id stops React Strict Mode (which runs effects twice in dev) from showing the toast twice
    toast[message.type](message.text, { id: "discord-link" });
    router.replace("/settings");
  }, [discordStatus, router]);

  const profileMutation = useMutation({
    mutationFn: (data: Parameters<typeof updateProfile>[1]) =>
      updateProfile(user!.id, data),
    onSuccess: (updatedUser) => {
      setUser(updatedUser);
      toast.success("Instellingen opgeslagen.");
    },
    onError: () => {
      toast.error("Opslaan mislukt. Probeer het opnieuw.");
    },
  });

  const handleSaveProfile = useCallback(() => {
    profileMutation.mutate({
      name,
      function_title: functionTitle || null,
      phone: phone || null,
    });
  }, [name, functionTitle, phone, profileMutation]);

  const profileChanged =
    name !== (user?.name ?? "") ||
    functionTitle !== (user?.function_title ?? "") ||
    phone !== (user?.phone ?? "");

  const handleSaveSignature = useCallback(() => {
    const normalized =
      orgSignature === "" || orgSignature === "<p></p>" ? null : orgSignature;
    profileMutation.mutate({ organization_email_signature: normalized });
  }, [orgSignature, profileMutation]);

  const handleResetSignature = useCallback(() => {
    profileMutation.mutate({ organization_email_signature: null });
  }, [profileMutation]);

  const handleSaveNotifications = useCallback(() => {
    profileMutation.mutate({
      preferences: {
        ...user?.preferences,
        notifications: {
          new_ticket: notifNewTicket,
          ticket_reply: notifReply,
          ticket_assigned: notifAssigned,
          ticket_closed: notifClosed,
          sla_warning: notifSlaWarning,
        },
      },
    });
  }, [
    notifNewTicket,
    notifReply,
    notifAssigned,
    notifClosed,
    notifSlaWarning,
    user?.preferences,
    profileMutation,
  ]);

  const handleSignatureChange = useCallback((html: string) => {
    setOrgSignature(html);
  }, []);

  if (!user) return null;

  return (
    <div className="page">
      <div className="page__header">
        <div>
          <h1 className="page__title">Instellingen</h1>
          <p className="page__description">
            Beheer je profiel, e-mailhandtekening en meldingsvoorkeuren.
          </p>
        </div>
      </div>

      <div className="settings">
        {/* Navigation */}
        <nav className="settings__nav">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              className={`settings__nav-item${activeTab === key ? " settings__nav-item--active" : ""}`}
              onClick={() => setActiveTab(key)}
            >
              <Icon />
              {label}
            </button>
          ))}
        </nav>

        {/* Content */}
        <div>
          {/* Profiel Tab */}
          {activeTab === "profiel" && (
            <Card>
              <CardHeader>
                <CardTitle>Profiel</CardTitle>
                <CardDescription>
                  Je persoonlijke gegevens en accountinformatie.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="stack stack--gap-6">
                  {/* Profile header */}
                  <div className="settings__profile-header">
                    <div className="settings__avatar">
                      {getInitials(user.name)}
                    </div>
                    <div className="settings__user-meta">
                      <span className="settings__user-name">{user.name}</span>
                      <span className="settings__user-email">{user.email}</span>
                      <span
                        className={`settings__role-badge ${isAdmin ? "settings__role-badge--admin" : "settings__role-badge--user"}`}
                      >
                        <Shield />
                        {isAdmin ? "Admin" : "Medewerker"}
                      </span>
                    </div>
                  </div>

                  {/* Editable fields */}
                  <div className="form-grid">
                    <div className="form-field">
                      <Label htmlFor="settings-name">Naam</Label>
                      <Input
                        id="settings-name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Volledige naam"
                      />
                    </div>

                    <div className="form-field">
                      <Label htmlFor="settings-function-title">
                        Functietitel
                      </Label>
                      <Input
                        id="settings-function-title"
                        value={functionTitle}
                        onChange={(e) => setFunctionTitle(e.target.value)}
                        placeholder="Bijv. Support Engineer"
                      />
                    </div>

                    <div className="form-field">
                      <Label htmlFor="settings-phone">Telefoonnummer</Label>
                      <Input
                        id="settings-phone"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Bijv. +31 6 12345678"
                      />
                    </div>

                    <div className="settings__readonly-field">
                      <span className="settings__readonly-label">
                        E-mailadres
                      </span>
                      <span className="settings__readonly-value">
                        {user.email}
                      </span>
                    </div>

                    <div className="settings__readonly-field">
                      <span className="settings__readonly-label">Rol</span>
                      <span className="settings__readonly-value">
                        {isAdmin ? "Administrator" : "Medewerker"}
                      </span>
                    </div>
                  </div>

                  <DiscordLinkRow />

                  <div className="settings__section-footer">
                    <Button
                      onClick={handleSaveProfile}
                      disabled={profileMutation.isPending || !profileChanged}
                    >
                      {profileMutation.isPending ? "Opslaan..." : "Opslaan"}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* E-mailhandtekening Tab */}
          {activeTab === "handtekening" && (
            <Card>
              <CardHeader>
                <CardTitle>E-mailhandtekening</CardTitle>
                <CardDescription>
                  Deze handtekening wordt automatisch toegevoegd aan je
                  uitgaande e-mails
                  {currentOrganization
                    ? ` voor ${currentOrganization.name}`
                    : ""}
                  .
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="stack stack--gap-6">
                  {resolvedTemplate && (
                    <div className="form-field">
                      <Label>Organisatiestijl (standaard)</Label>
                      <div
                        className="settings__signature-preview"
                        dangerouslySetInnerHTML={{ __html: resolvedTemplate }}
                      />
                    </div>
                  )}

                  <div className="form-field">
                    <Label>
                      {resolvedTemplate
                        ? "Eigen handtekening (overschrijving)"
                        : "Handtekening"}
                    </Label>
                    <RichTextEditor
                      content={orgSignature}
                      onChange={handleSignatureChange}
                      placeholder="Typ hier je e-mailhandtekening..."
                    />
                  </div>

                  <div className="settings__section-footer">
                    {resolvedTemplate && user.organization_email_signature && (
                      <Button
                        variant="outline"
                        onClick={handleResetSignature}
                        disabled={profileMutation.isPending}
                      >
                        <RotateCcw />
                        Terugzetten naar organisatiestijl
                      </Button>
                    )}
                    <Button
                      onClick={handleSaveSignature}
                      disabled={profileMutation.isPending}
                    >
                      {profileMutation.isPending ? "Opslaan..." : "Opslaan"}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Meldingen Tab */}
          {activeTab === "meldingen" && (
            <Card>
              <CardHeader>
                <CardTitle>Meldingen</CardTitle>
                <CardDescription>
                  Bepaal welke e-mailmeldingen je wilt ontvangen.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="stack stack--gap-2">
                  <div className="settings__pref-row">
                    <div className="settings__pref-info">
                      <span className="settings__pref-label">Nieuw ticket</span>
                      <span className="settings__pref-description">
                        Ontvang een melding wanneer een nieuw ticket wordt
                        aangemaakt.
                      </span>
                    </div>
                    <Switch
                      checked={notifNewTicket}
                      onCheckedChange={setNotifNewTicket}
                    />
                  </div>

                  <div className="settings__pref-row">
                    <div className="settings__pref-info">
                      <span className="settings__pref-label">
                        Reactie op ticket
                      </span>
                      <span className="settings__pref-description">
                        Ontvang een melding wanneer iemand reageert op een
                        ticket.
                      </span>
                    </div>
                    <Switch
                      checked={notifReply}
                      onCheckedChange={setNotifReply}
                    />
                  </div>

                  <div className="settings__pref-row">
                    <div className="settings__pref-info">
                      <span className="settings__pref-label">
                        Ticket toegewezen
                      </span>
                      <span className="settings__pref-description">
                        Ontvang een melding wanneer een ticket aan jou wordt
                        toegewezen.
                      </span>
                    </div>
                    <Switch
                      checked={notifAssigned}
                      onCheckedChange={setNotifAssigned}
                    />
                  </div>

                  <div className="settings__pref-row">
                    <div className="settings__pref-info">
                      <span className="settings__pref-label">
                        Ticket gesloten
                      </span>
                      <span className="settings__pref-description">
                        Ontvang een melding wanneer een ticket wordt gesloten.
                      </span>
                    </div>
                    <Switch
                      checked={notifClosed}
                      onCheckedChange={setNotifClosed}
                    />
                  </div>

                  <div className="settings__pref-row">
                    <div className="settings__pref-info">
                      <span className="settings__pref-label">
                        SLA-waarschuwing
                      </span>
                      <span className="settings__pref-description">
                        Ontvang een melding wanneer een ticket de SLA-deadline
                        nadert.
                      </span>
                    </div>
                    <Switch
                      checked={notifSlaWarning}
                      onCheckedChange={setNotifSlaWarning}
                    />
                  </div>

                  <div className="settings__section-footer">
                    <Button
                      onClick={handleSaveNotifications}
                      disabled={profileMutation.isPending}
                    >
                      {profileMutation.isPending ? "Opslaan..." : "Opslaan"}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
