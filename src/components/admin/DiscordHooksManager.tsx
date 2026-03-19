"use client";

import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil, Save } from "lucide-react";
import { getInboxes, updateDiscordHook } from "@/api/inboxes";
import { updateAdminOrganization } from "@/api/admin";
import { useOrganization } from "@/contexts/OrganizationContext";
import type { Inbox } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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

  const { data: inboxes, isLoading } = useQuery({
    queryKey: ["admin", "inboxes"],
    queryFn: getInboxes,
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
      return updateAdminOrganization(currentOrganization.id, {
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
    (e: React.ChangeEvent<HTMLInputElement>) => setWebhookUrl(e.target.value),
    [],
  );
  const handleLogWebhookUrlChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setLogWebhookUrl(e.target.value),
    [],
  );
  const handleCriticalRoleIdChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setCriticalRoleId(e.target.value),
    [],
  );

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold">Discord Webhooks</h2>

      {/* Organization-level critical role */}
      <div className="border rounded-lg p-4 space-y-3">
        <h3 className="text-sm font-medium">Kritieke meldingen rol ID</h3>
        <p className="text-xs text-muted-foreground">
          Discord rol ID die gementioned wordt bij kritieke tickets.
        </p>
        <div className="flex items-center gap-2">
          <Input
            value={criticalRoleId}
            onChange={handleCriticalRoleIdChange}
            placeholder="Discord rol ID..."
            disabled={!editingCriticalRole}
            className="max-w-xs"
          />
          {editingCriticalRole ? (
            <Button
              size="sm"
              onClick={handleSaveCriticalRole}
              disabled={updateOrgMutation.isPending}
            >
              <Save className="h-4 w-4" />
              Opslaan
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleToggleCriticalRole}
            >
              <Pencil className="h-4 w-4" />
              Bewerken
            </Button>
          )}
        </div>
      </div>

      {/* Per-inbox webhooks */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium">Webhooks per inbox</h3>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Laden...</p>
        ) : !inboxes || inboxes.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Geen inboxen gevonden.
          </p>
        ) : (
          <div className="space-y-2">
            {inboxes.map((inbox) => (
              <div key={inbox.id} className="border rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">{inbox.name}</span>
                  {editingInboxId === inbox.id ? (
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        onClick={handleSaveHook}
                        disabled={updateHookMutation.isPending}
                      >
                        <Save className="h-4 w-4" />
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
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => handleEditInbox(inbox)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                {editingInboxId === inbox.id ? (
                  <div className="grid gap-3">
                    <div className="grid gap-1">
                      <Label className="text-xs">Notificatie webhook URL</Label>
                      <Input
                        value={webhookUrl}
                        onChange={handleWebhookUrlChange}
                        placeholder="https://discord.com/api/webhooks/..."
                      />
                    </div>
                    <div className="grid gap-1">
                      <Label className="text-xs">Log webhook URL</Label>
                      <Input
                        value={logWebhookUrl}
                        onChange={handleLogWebhookUrlChange}
                        placeholder="https://discord.com/api/webhooks/..."
                      />
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-muted-foreground space-y-1">
                    <p>
                      Notificatie:{" "}
                      {inbox.discord_webhook_url ? (
                        <span className="text-green-600">Geconfigureerd</span>
                      ) : (
                        <span>Niet ingesteld</span>
                      )}
                    </p>
                    <p>
                      Log:{" "}
                      {inbox.discord_log_webhook_url ? (
                        <span className="text-green-600">Geconfigureerd</span>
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
