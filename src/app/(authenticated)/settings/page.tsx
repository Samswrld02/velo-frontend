"use client"

import { useState, useCallback, useEffect } from "react"
import { useSearchParams } from "next/navigation"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import { User, Mail, Bell, Shield } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { updateProfile } from "@/api/profiles"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { RichTextEditor } from "@/components/tickets/RichTextEditor"
import { getInitials } from "@/lib/utils"

type Tab = "profiel" | "handtekening" | "meldingen"

const TAB_PARAM_MAP: Record<string, Tab> = {
  notifications: "meldingen",
  profile: "profiel",
  signature: "handtekening",
}

const NAV_ITEMS: { key: Tab; label: string; icon: React.ElementType }[] = [
  { key: "profiel", label: "Profiel", icon: User },
  { key: "handtekening", label: "E-mailhandtekening", icon: Mail },
  { key: "meldingen", label: "Meldingen", icon: Bell },
]

export default function SettingsPage() {
  const { user, isAdmin, setUser } = useAuth()
  const searchParams = useSearchParams()
  const [activeTab, setActiveTab] = useState<Tab>(() => {
    const tab = searchParams.get("tab")
    return (tab ? TAB_PARAM_MAP[tab] : undefined) ?? "profiel"
  })

  // Profile form state
  const [name, setName] = useState(user?.name ?? "")

  // Signature state
  const [signature, setSignature] = useState(user?.email_signature ?? "")

  // Notification preferences state
  const [notifNewTicket, setNotifNewTicket] = useState(
    () => (user?.preferences?.notifications as Record<string, boolean> | undefined)?.new_ticket ?? true,
  )
  const [notifReply, setNotifReply] = useState(
    () => (user?.preferences?.notifications as Record<string, boolean> | undefined)?.ticket_reply ?? true,
  )
  const [notifAssigned, setNotifAssigned] = useState(
    () => (user?.preferences?.notifications as Record<string, boolean> | undefined)?.ticket_assigned ?? true,
  )
  const [notifClosed, setNotifClosed] = useState(
    () => (user?.preferences?.notifications as Record<string, boolean> | undefined)?.ticket_closed ?? true,
  )
  const [notifSlaWarning, setNotifSlaWarning] = useState(
    () => (user?.preferences?.notifications as Record<string, boolean> | undefined)?.sla_warning ?? true,
  )

  // Sync local state when user data changes
  useEffect(() => {
    if (user) {
      setName(user.name)
      setSignature(user.email_signature ?? "")
      const notifs = user.preferences?.notifications as Record<string, boolean> | undefined
      setNotifNewTicket(notifs?.new_ticket ?? true)
      setNotifReply(notifs?.ticket_reply ?? true)
      setNotifAssigned(notifs?.ticket_assigned ?? true)
      setNotifClosed(notifs?.ticket_closed ?? true)
      setNotifSlaWarning(notifs?.sla_warning ?? true)
    }
  }, [user])

  const profileMutation = useMutation({
    mutationFn: (data: { name?: string; email_signature?: string | null; preferences?: Record<string, unknown> }) =>
      updateProfile(user!.id, data),
    onSuccess: (updatedUser) => {
      setUser(updatedUser)
      toast.success("Instellingen opgeslagen.")
    },
    onError: () => {
      toast.error("Opslaan mislukt. Probeer het opnieuw.")
    },
  })

  const handleSaveProfile = useCallback(() => {
    profileMutation.mutate({ name })
  }, [name, profileMutation])

  const handleSaveSignature = useCallback(() => {
    const normalized = signature === "" || signature === "<p></p>" ? null : signature
    profileMutation.mutate({ email_signature: normalized })
  }, [signature, profileMutation])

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
    })
  }, [notifNewTicket, notifReply, notifAssigned, notifClosed, notifSlaWarning, user?.preferences, profileMutation])

  const handleSignatureChange = useCallback((html: string) => {
    setSignature(html)
  }, [])

  if (!user) return null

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
                <CardDescription>Je persoonlijke gegevens en accountinformatie.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="stack stack--gap-6">
                  {/* Profile header */}
                  <div className="settings__profile-header">
                    <div className="settings__avatar">{getInitials(user.name)}</div>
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

                    <div className="settings__readonly-field">
                      <span className="settings__readonly-label">E-mailadres</span>
                      <span className="settings__readonly-value">{user.email}</span>
                    </div>

                    <div className="settings__readonly-field">
                      <span className="settings__readonly-label">Rol</span>
                      <span className="settings__readonly-value">
                        {isAdmin ? "Administrator" : "Medewerker"}
                      </span>
                    </div>
                  </div>

                  <div className="settings__section-footer">
                    <Button
                      onClick={handleSaveProfile}
                      disabled={profileMutation.isPending || name === user.name}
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
                  Deze handtekening wordt automatisch toegevoegd aan je uitgaande e-mails.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="stack stack--gap-6">
                  <div className="form-field">
                    <Label>Handtekening</Label>
                    <RichTextEditor
                      content={signature}
                      onChange={handleSignatureChange}
                      placeholder="Typ hier je e-mailhandtekening..."
                    />
                  </div>

                  <div className="settings__section-footer">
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
                        Ontvang een melding wanneer een nieuw ticket wordt aangemaakt.
                      </span>
                    </div>
                    <Switch
                      checked={notifNewTicket}
                      onCheckedChange={setNotifNewTicket}
                    />
                  </div>

                  <div className="settings__pref-row">
                    <div className="settings__pref-info">
                      <span className="settings__pref-label">Reactie op ticket</span>
                      <span className="settings__pref-description">
                        Ontvang een melding wanneer iemand reageert op een ticket.
                      </span>
                    </div>
                    <Switch
                      checked={notifReply}
                      onCheckedChange={setNotifReply}
                    />
                  </div>

                  <div className="settings__pref-row">
                    <div className="settings__pref-info">
                      <span className="settings__pref-label">Ticket toegewezen</span>
                      <span className="settings__pref-description">
                        Ontvang een melding wanneer een ticket aan jou wordt toegewezen.
                      </span>
                    </div>
                    <Switch
                      checked={notifAssigned}
                      onCheckedChange={setNotifAssigned}
                    />
                  </div>

                  <div className="settings__pref-row">
                    <div className="settings__pref-info">
                      <span className="settings__pref-label">Ticket gesloten</span>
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
                      <span className="settings__pref-label">SLA-waarschuwing</span>
                      <span className="settings__pref-description">
                        Ontvang een melding wanneer een ticket de SLA-deadline nadert.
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
  )
}
