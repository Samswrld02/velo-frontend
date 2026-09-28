"use client";

import { useState, useCallback, type ChangeEvent } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil, Save } from "lucide-react";
import { getInboxes, updateDiscordHook } from "@/api/inboxes";
import { updateOrganization } from "@/api/organizations";
import { useOrganization } from "@/contexts/OrganizationContext";
import type { Inbox } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function InboxEditButton({
  inbox,
  onEdit,
}: {
  inbox: Inbox;
  onEdit: (inbox: Inbox) => void;
}) {
  const handleClick = useCallback(() => {
    onEdit(inbox);
  }, [onEdit, inbox]);

  return (
    <Button variant="ghost" size="icon-sm" onClick={handleClick}>
      <Pencil className="icon icon--sm" />
    </Button>
  );
}

export function DiscordHooksManager() {
  const queryClient = useQueryClient();
  const { currentOrganization } = useOrganization();
  const [editingInboxId, setEditingInboxId] = useState<string | null>(null);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [logWebhookUrl, setLogWebhookUrl] = useState("");
  const [criticalRoleId, setCriticalRoleId] = useState(
    currentOrganization?.discord_critical_role_id ?? "",
  );
  const [editingCriticalRole, setEditingCriticalRole] = useState(false);

  const orgCriticalRoleId = currentOrganization?.discord_critical_role_id ?? "";
  const [prevOrgCriticalRoleId, setPrevOrgCriticalRoleId] = useState(orgCriticalRoleId);
  if (prevOrgCriticalRoleId !== orgCriticalRoleId) {
    setPrevOrgCriticalRoleId(orgCriticalRoleId);
    setCriticalRoleId(orgCriticalRoleId);
  }

  const { data: inboxes, isLoading } = useQuery({
    queryKey: ["admin", "inboxes"],
    queryFn: () => getInboxes(),
    staleTime: 60_000,
  });

  const updateHookMutation = useMutation({
    mutationFn: ({
      inboxId,
      data,
    }: {
      inboxId: string;
      data: { discord_webhook_url?: string | null; discord_log_webhook_url?: string | null };
    }) => updateDiscordHook(inboxId, data),
    onSuccess: () => {
      toast.success("Discord webhook bijgewerkt.");
      queryClient.invalidateQueries({ queryKey: ["admin", "inboxes"] });
      setEditingInboxId(null);
    },
    onError: () => {
      toast.error("Kon webhook niet bijwerken.");
    },
  });

  const updateOrgMutation = useMutation({
    mutationFn: (roleId: string | null) => {
      if (!currentOrganization) throw new Error("Geen organisatie");
      return updateOrganization(currentOrganization.id, {
        discord_critical_role_id: roleId,
      });
    },
    onSuccess: () => {
      toast.success("Kritieke rol ID bijgewerkt.");
      setEditingCriticalRole(false);
    },
    onError: () => {
      toast.error("Kon rol ID niet bijwerken.");
    },
  });

  const handleEditInbox = useCallback(
    (inbox: Inbox) => {
      setWebhookUrl(inbox.discord_webhook_url ?? "");
      setLogWebhookUrl(inbox.discord_log_webhook_url ?? "");
      setEditingInboxId(inbox.id);
    },
    [],
  );

  const handleSaveHook = useCallback(() => {
    if (!editingInboxId) return;
    updateHookMutation.mutate({
      inboxId: editingInboxId,
      data: {
        discord_webhook_url: webhookUrl || null,
        discord_log_webhook_url: logWebhookUrl || null,
      },
    });
  }, [updateHookMutation, editingInboxId, webhookUrl, logWebhookUrl]);

  const handleCancelEdit = useCallback(() => {
    setEditingInboxId(null);
  }, []);

  const handleToggleCriticalRole = useCallback(() => {
    setEditingCriticalRole(true);
  }, []);

  const handleSaveCriticalRole = useCallback(() => {
    if (!currentOrganization) return;
    updateOrgMutation.mutate(criticalRoleId || null);
  }, [currentOrganization, criticalRoleId, updateOrgMutation]);

  const handleWebhookUrlChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => setWebhookUrl(e.target.value),
    [],
  );
  const handleLogWebhookUrlChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) =>
      setLogWebhookUrl(e.target.value),
    [],
  );
  const handleCriticalRoleIdChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) =>
      setCriticalRoleId(e.target.value),
    [],
  );

  return (
    <div className="stack stack--gap-6">
      <div className="admin-section__header">
        <div>
          <h2 className="admin-section__title">Discord Webhooks</h2>
          <p className="admin-section__subtitle">Configureer Discord notificaties per inbox</p>
        </div>
      </div>

      {inboxes && inboxes.length > 0 && (
        <div className="admin-kpi-strip">
          <div className="admin-kpi-tile admin-kpi-tile--primary">
            <span className="admin-kpi-tile__label">Inboxen</span>
            <span className="admin-kpi-tile__value">{inboxes.length}</span>
          </div>
          <div className="admin-kpi-tile admin-kpi-tile--success">
            <span className="admin-kpi-tile__label">Geconfigureerd</span>
            <span className="admin-kpi-tile__value">
              {inboxes.filter((i) => i.discord_webhook_url).length}
            </span>
          </div>
        </div>
      )}

      {/* Organization-level critical role */}
      <div className="card card--padded stack stack--gap-3">
        <h3 className="card__title">Kritieke meldingen rol ID</h3>
        <p className="text-caption">
          Discord rol ID die gementioned wordt bij kritieke tickets.
        </p>
        <div className="row row--gap-2 row--center">
          <Input
            value={criticalRoleId}
            onChange={handleCriticalRoleIdChange}
            placeholder="Discord rol ID..."
            disabled={!editingCriticalRole}
            className="input--max-w-xs"
          />
          {editingCriticalRole ? (
            <Button
              size="sm"
              onClick={handleSaveCriticalRole}
              disabled={updateOrgMutation.isPending}
            >
              <Save className="icon icon--sm" />
              Opslaan
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleToggleCriticalRole}
            >
              <Pencil className="icon icon--sm" />
              Bewerken
            </Button>
          )}
        </div>
      </div>

      {/* Per-inbox webhooks */}
      <div className="stack stack--gap-3">
        <h3 className="card__title">Webhooks per inbox</h3>
        {isLoading ? (
          <p className="text-muted">Laden...</p>
        ) : !inboxes || inboxes.length === 0 ? (
          <p className="text-muted">
            Geen inboxen gevonden.
          </p>
        ) : (
          <div className="stack stack--gap-2">
            {inboxes.map((inbox) => (
              <div key={inbox.id} className="card card--padded">
                <div className="row row--between row--center discord-hook__header">
                  <span className="discord-hook__name">{inbox.name}</span>
                  {editingInboxId === inbox.id ? (
                    <div className="row row--gap-1">
                      <Button
                        size="sm"
                        onClick={handleSaveHook}
                        disabled={updateHookMutation.isPending}
                      >
                        <Save className="icon icon--sm" />
                        Opslaan
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleCancelEdit}
                      >
                        Annuleren
                      </Button>
                    </div>
                  ) : (
                    <InboxEditButton inbox={inbox} onEdit={handleEditInbox} />
                  )}
                </div>
                {editingInboxId === inbox.id ? (
                  <div className="form-grid">
                    <div className="form-field">
                      <Label className="label--xs">Notificatie webhook URL</Label>
                      <Input
                        value={webhookUrl}
                        onChange={handleWebhookUrlChange}
                        placeholder="https://discord.com/api/webhooks/..."
                      />
                    </div>
                    <div className="form-field">
                      <Label className="label--xs">Log webhook URL</Label>
                      <Input
                        value={logWebhookUrl}
                        onChange={handleLogWebhookUrlChange}
                        placeholder="https://discord.com/api/webhooks/..."
                      />
                    </div>
                  </div>
                ) : (
                  <div className="discord-hook__status">
                    <p>
                      Notificatie:{" "}
                      {inbox.discord_webhook_url ? (
                        <span className="text-success">Geconfigureerd</span>
                      ) : (
                        <span>Niet ingesteld</span>
                      )}
                    </p>
                    <p>
                      Log:{" "}
                      {inbox.discord_log_webhook_url ? (
                        <span className="text-success">Geconfigureerd</span>
                      ) : (
                        <span>Niet ingesteld</span>
                      )}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
