"use client";

import { useEffect, useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Shield } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import {
  getSlaPolicies,
  createSlaPolicy,
  updateSlaPolicy,
  deleteSlaPolicy,
} from "@/api/sla";
import type { SlaPolicyInput } from "@/api/sla";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import type { SlaPolicy } from "@/api/types";

const PRIORITIES = ["critical", "high", "normal", "low"] as const;
const PRIORITY_LABELS: Record<string, string> = {
  critical: "Kritiek",
  high: "Hoog",
  normal: "Normaal",
  low: "Laag",
};

interface PolicyFormState {
  name: string;
  response_time_hours: string;
  resolution_time_hours: string;
  is_active: boolean;
  priority_overrides: Record<
    string,
    { response_time_hours: string; resolution_time_hours: string }
  >;
}

function emptyForm(): PolicyFormState {
  return {
    name: "",
    response_time_hours: "",
    resolution_time_hours: "",
    is_active: true,
    priority_overrides: Object.fromEntries(
      PRIORITIES.map((p) => [p, { response_time_hours: "", resolution_time_hours: "" }]),
    ),
  };
}

function policyToForm(policy: SlaPolicy): PolicyFormState {
  return {
    name: policy.name,
    response_time_hours: policy.response_time_hours?.toString() ?? "",
    resolution_time_hours: policy.resolution_time_hours?.toString() ?? "",
    is_active: policy.is_active,
    priority_overrides: Object.fromEntries(
      PRIORITIES.map((p) => {
        const override = policy.priority_overrides?.[p];
        return [
          p,
          {
            response_time_hours: override?.response_time_hours?.toString() ?? "",
            resolution_time_hours: override?.resolution_time_hours?.toString() ?? "",
          },
        ];
      }),
    ),
  };
}

function formToInput(form: PolicyFormState): SlaPolicyInput {
  const overrides: SlaPolicyInput["priority_overrides"] = {};
  let hasOverrides = false;

  for (const p of PRIORITIES) {
    const o = form.priority_overrides[p];
    const resp = o.response_time_hours.trim() ? Number(o.response_time_hours) : null;
    const res = o.resolution_time_hours.trim() ? Number(o.resolution_time_hours) : null;
    if (resp !== null || res !== null) {
      overrides![p] = { response_time_hours: resp, resolution_time_hours: res };
      hasOverrides = true;
    }
  }

  return {
    name: form.name.trim(),
    response_time_hours: form.response_time_hours.trim()
      ? Number(form.response_time_hours)
      : null,
    resolution_time_hours: form.resolution_time_hours.trim()
      ? Number(form.resolution_time_hours)
      : null,
    priority_overrides: hasOverrides ? overrides : null,
    is_active: form.is_active,
  };
}

function SlaPolicyRow({
  policy,
  onEdit,
  onDelete,
}: {
  policy: SlaPolicy;
  onEdit: (policy: SlaPolicy) => void;
  onDelete: (policy: SlaPolicy) => void;
}) {
  const queryClient = useQueryClient();

  const toggleMutation = useMutation({
    mutationFn: () => updateSlaPolicy(policy.id, { is_active: !policy.is_active }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["slaPolicies"] });
      toast.success(
        policy.is_active ? "Beleid gedeactiveerd." : "Beleid geactiveerd.",
      );
    },
    onError: () => {
      toast.error("Kon status niet wijzigen.");
    },
  });

  const handleToggleActive = useCallback(() => {
    toggleMutation.mutate();
  }, [toggleMutation]);

  const handleEdit = useCallback(() => {
    onEdit(policy);
  }, [onEdit, policy]);

  const handleDelete = useCallback(() => {
    onDelete(policy);
  }, [onDelete, policy]);

  const overrideCount = policy.priority_overrides
    ? Object.keys(policy.priority_overrides).length
    : 0;

  return (
    <div className="border rounded-lg p-3">
      <div className="flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">{policy.name}</span>
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                policy.is_active
                  ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                  : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
              }`}
            >
              {policy.is_active ? "Actief" : "Inactief"}
            </span>
          </div>
          <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground">
            {policy.response_time_hours !== null && (
              <span>Respons: {policy.response_time_hours}u</span>
            )}
            {policy.resolution_time_hours !== null && (
              <span>Oplossing: {policy.resolution_time_hours}u</span>
            )}
            {overrideCount > 0 && (
              <span>
                {overrideCount} prioriteit{overrideCount !== 1 ? "s" : ""} overschreven
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleToggleActive}
            disabled={toggleMutation.isPending}
            title={policy.is_active ? "Deactiveren" : "Activeren"}
          >
            <Shield className={`h-4 w-4 ${policy.is_active ? "text-green-600" : "text-muted-foreground"}`} />
          </Button>
          <Button variant="ghost" size="sm" onClick={handleEdit} title="Bewerken">
            <Pencil className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm" onClick={handleDelete} title="Verwijderen">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export function SlaPolicyManager() {
  const { isAdmin } = useAuth();
  const queryClient = useQueryClient();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState<SlaPolicy | null>(null);
  const [deletingPolicy, setDeletingPolicy] = useState<SlaPolicy | null>(null);
  const [form, setForm] = useState<PolicyFormState>(emptyForm);

  const { data: policies, error } = useQuery({
    queryKey: ["slaPolicies"],
    queryFn: getSlaPolicies,
    enabled: isAdmin,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (error) toast.error("Fout bij laden van SLA-beleid.");
  }, [error]);

  const createMutation = useMutation({
    mutationFn: (input: SlaPolicyInput) => createSlaPolicy(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["slaPolicies"] });
      toast.success("SLA-beleid aangemaakt.");
      setDialogOpen(false);
    },
    onError: () => {
      toast.error("Kon SLA-beleid niet aanmaken.");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<SlaPolicyInput> }) =>
      updateSlaPolicy(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["slaPolicies"] });
      toast.success("SLA-beleid bijgewerkt.");
      setDialogOpen(false);
    },
    onError: () => {
      toast.error("Kon SLA-beleid niet bijwerken.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteSlaPolicy(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["slaPolicies"] });
      toast.success("SLA-beleid verwijderd.");
      setDeleteDialogOpen(false);
      setDeletingPolicy(null);
    },
    onError: () => {
      toast.error("Kon SLA-beleid niet verwijderen.");
    },
  });

  const handleCreate = useCallback(() => {
    setEditingPolicy(null);
    setForm(emptyForm());
    setDialogOpen(true);
  }, []);

  const handleEdit = useCallback((policy: SlaPolicy) => {
    setEditingPolicy(policy);
    setForm(policyToForm(policy));
    setDialogOpen(true);
  }, []);

  const handleDeleteClick = useCallback((policy: SlaPolicy) => {
    setDeletingPolicy(policy);
    setDeleteDialogOpen(true);
  }, []);

  const handleConfirmDelete = useCallback(() => {
    if (deletingPolicy) {
      deleteMutation.mutate(deletingPolicy.id);
    }
  }, [deletingPolicy, deleteMutation]);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const input = formToInput(form);

      if (!input.name) {
        toast.error("Naam is verplicht.");
        return;
      }

      if (editingPolicy) {
        updateMutation.mutate({ id: editingPolicy.id, input });
      } else {
        createMutation.mutate(input);
      }
    },
    [form, editingPolicy, createMutation, updateMutation],
  );

  const handleFieldChange = useCallback(
    (field: keyof Pick<PolicyFormState, "name" | "response_time_hours" | "resolution_time_hours">, value: string) => {
      setForm((prev) => ({ ...prev, [field]: value }));
    },
    [],
  );

  const handleActiveChange = useCallback((checked: boolean) => {
    setForm((prev) => ({ ...prev, is_active: checked }));
  }, []);

  const handleOverrideChange = useCallback(
    (priority: string, field: "response_time_hours" | "resolution_time_hours", value: string) => {
      setForm((prev) => ({
        ...prev,
        priority_overrides: {
          ...prev.priority_overrides,
          [priority]: {
            ...prev.priority_overrides[priority],
            [field]: value,
          },
        },
      }));
    },
    [],
  );

  if (!isAdmin) return null;

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">SLA Beleid</h2>
        <Button size="sm" onClick={handleCreate}>
          <Plus className="h-4 w-4 mr-1" />
          Nieuw beleid
        </Button>
      </div>

      {!policies ? (
        <p className="text-sm text-muted-foreground">Laden...</p>
      ) : policies.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Geen SLA-beleid geconfigureerd.
        </p>
      ) : (
        <div className="space-y-2">
          {policies.map((policy) => (
            <SlaPolicyRow
              key={policy.id}
              policy={policy}
              onEdit={handleEdit}
              onDelete={handleDeleteClick}
            />
          ))}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingPolicy ? "SLA-beleid bewerken" : "Nieuw SLA-beleid"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="sla-name">Naam</Label>
              <Input
                id="sla-name"
                value={form.name}
                onChange={(e) => handleFieldChange("name", e.target.value)}
                placeholder="Bijv. Standaard SLA"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="sla-response">Standaard responstijd (uren)</Label>
                <Input
                  id="sla-response"
                  type="number"
                  min="0"
                  step="0.5"
                  value={form.response_time_hours}
                  onChange={(e) =>
                    handleFieldChange("response_time_hours", e.target.value)
                  }
                  placeholder="Bijv. 4"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sla-resolution">Standaard oplostijd (uren)</Label>
                <Input
                  id="sla-resolution"
                  type="number"
                  min="0"
                  step="0.5"
                  value={form.resolution_time_hours}
                  onChange={(e) =>
                    handleFieldChange("resolution_time_hours", e.target.value)
                  }
                  placeholder="Bijv. 24"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                checked={form.is_active}
                onCheckedChange={handleActiveChange}
                id="sla-active"
              />
              <Label htmlFor="sla-active">Actief</Label>
            </div>

            <div className="space-y-2">
              <Label>Prioriteit overschrijvingen (optioneel)</Label>
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50">
                      <th className="text-left px-3 py-2 font-medium">Prioriteit</th>
                      <th className="text-left px-3 py-2 font-medium">Respons (uren)</th>
                      <th className="text-left px-3 py-2 font-medium">Oplossing (uren)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {PRIORITIES.map((priority) => (
                      <tr key={priority} className="border-b last:border-b-0">
                        <td className="px-3 py-2 font-medium">
                          {PRIORITY_LABELS[priority]}
                        </td>
                        <td className="px-3 py-2">
                          <Input
                            type="number"
                            min="0"
                            step="0.5"
                            value={form.priority_overrides[priority].response_time_hours}
                            onChange={(e) =>
                              handleOverrideChange(priority, "response_time_hours", e.target.value)
                            }
                            placeholder="—"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <Input
                            type="number"
                            min="0"
                            step="0.5"
                            value={form.priority_overrides[priority].resolution_time_hours}
                            onChange={(e) =>
                              handleOverrideChange(priority, "resolution_time_hours", e.target.value)
                            }
                            placeholder="—"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <DialogFooter>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? "Opslaan..." : editingPolicy ? "Bijwerken" : "Aanmaken"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>SLA-beleid verwijderen</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Weet je zeker dat je &ldquo;{deletingPolicy?.name}&rdquo; wilt verwijderen?
            Dit kan niet ongedaan worden gemaakt.
          </p>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
            >
              Annuleren
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Verwijderen..." : "Verwijderen"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
