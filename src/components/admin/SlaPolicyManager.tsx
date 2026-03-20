"use client";

import { useEffect, useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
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

function SlaOverrideRow({
  priority,
  overrideValues,
  onOverrideChange,
}: {
  priority: string;
  overrideValues: { response_time_hours: string; resolution_time_hours: string };
  onOverrideChange: (priority: string, field: "response_time_hours" | "resolution_time_hours", value: string) => void;
}) {
  const handleResponseChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onOverrideChange(priority, "response_time_hours", e.target.value);
    },
    [onOverrideChange, priority],
  );

  const handleResolutionChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onOverrideChange(priority, "resolution_time_hours", e.target.value);
    },
    [onOverrideChange, priority],
  );

  return (
    <tr className="sla-overrides-table__row">
      <td className="sla-overrides-table__cell sla-overrides-table__cell--label">
        {PRIORITY_LABELS[priority]}
      </td>
      <td className="sla-overrides-table__cell">
        <Input
          type="number"
          min="0"
          step="0.5"
          value={overrideValues.response_time_hours}
          onChange={handleResponseChange}
          placeholder="—"
        />
      </td>
      <td className="sla-overrides-table__cell">
        <Input
          type="number"
          min="0"
          step="0.5"
          value={overrideValues.resolution_time_hours}
          onChange={handleResolutionChange}
          placeholder="—"
        />
      </td>
    </tr>
  );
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
    <div className="sla-policy">
      <div className="sla-policy__header">
        <div className="sla-policy__info">
          <div className="row row--gap-2 row--center">
            <span className="sla-policy__name">{policy.name}</span>
            <span
              className={cn("badge badge--pill", policy.is_active ? "badge--active" : "badge--inactive")}
            >
              {policy.is_active ? "Actief" : "Inactief"}
            </span>
          </div>
          <div className="sla-policy__meta">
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

        <div className="row row--gap-1 row--center">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleToggleActive}
            disabled={toggleMutation.isPending}
            title={policy.is_active ? "Deactiveren" : "Activeren"}
          >
            <Shield className={cn("icon icon--sm", policy.is_active ? "icon--success" : "icon--muted")} />
          </Button>
          <Button variant="ghost" size="sm" onClick={handleEdit} title="Bewerken">
            <Pencil className="icon icon--sm" />
          </Button>
          <Button variant="ghost" size="sm" onClick={handleDelete} title="Verwijderen">
            <Trash2 className="icon icon--sm" />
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

  const handleNameChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      handleFieldChange("name", e.target.value);
    },
    [handleFieldChange],
  );

  const handleResponseTimeChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      handleFieldChange("response_time_hours", e.target.value);
    },
    [handleFieldChange],
  );

  const handleResolutionTimeChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      handleFieldChange("resolution_time_hours", e.target.value);
    },
    [handleFieldChange],
  );

  const handleCancelDelete = useCallback(() => {
    setDeleteDialogOpen(false);
  }, []);

  const handleDialogOpenChange = useCallback((open: boolean) => {
    setDialogOpen(open);
    if (!open) setEditingPolicy(null);
  }, []);

  const handleDeleteDialogOpenChange = useCallback((open: boolean) => {
    setDeleteDialogOpen(open);
    if (!open) setDeletingPolicy(null);
  }, []);

  if (!isAdmin) return null;

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="admin-panel">
      <div className="admin-panel__header">
        <h2 className="heading-3">SLA Beleid</h2>
        <Button size="sm" onClick={handleCreate}>
          <Plus className="icon icon--sm icon--mr" />
          Nieuw beleid
        </Button>
      </div>

      {!policies ? (
        <p className="text-muted">Laden...</p>
      ) : policies.length === 0 ? (
        <p className="text-muted">
          Geen SLA-beleid geconfigureerd.
        </p>
      ) : (
        <div className="stack stack--gap-2">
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
      <Dialog open={dialogOpen} onOpenChange={handleDialogOpenChange}>
        <DialogContent className="dialog-content--lg">
          <DialogHeader>
            <DialogTitle>
              {editingPolicy ? "SLA-beleid bewerken" : "Nieuw SLA-beleid"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="stack stack--gap-4">
            <div className="form-field">
              <Label htmlFor="sla-name">Naam</Label>
              <Input
                id="sla-name"
                value={form.name}
                onChange={handleNameChange}
                placeholder="Bijv. Standaard SLA"
                required
              />
            </div>

            <div className="form-row form-row--cols-2">
              <div className="form-field">
                <Label htmlFor="sla-response">Standaard responstijd (uren)</Label>
                <Input
                  id="sla-response"
                  type="number"
                  min="0"
                  step="0.5"
                  value={form.response_time_hours}
                  onChange={handleResponseTimeChange}
                  placeholder="Bijv. 4"
                />
              </div>
              <div className="form-field">
                <Label htmlFor="sla-resolution">Standaard oplostijd (uren)</Label>
                <Input
                  id="sla-resolution"
                  type="number"
                  min="0"
                  step="0.5"
                  value={form.resolution_time_hours}
                  onChange={handleResolutionTimeChange}
                  placeholder="Bijv. 24"
                />
              </div>
            </div>

            <div className="row row--gap-2 row--center">
              <Checkbox
                checked={form.is_active}
                onCheckedChange={handleActiveChange}
                id="sla-active"
              />
              <Label htmlFor="sla-active">Actief</Label>
            </div>

            <div className="form-field">
              <Label>Prioriteit overschrijvingen (optioneel)</Label>
              <div className="sla-overrides-table">
                <table className="sla-overrides-table__table">
                  <thead>
                    <tr className="sla-overrides-table__head-row">
                      <th className="sla-overrides-table__head-cell">Prioriteit</th>
                      <th className="sla-overrides-table__head-cell">Respons (uren)</th>
                      <th className="sla-overrides-table__head-cell">Oplossing (uren)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {PRIORITIES.map((priority) => (
                      <SlaOverrideRow
                        key={priority}
                        priority={priority}
                        overrideValues={form.priority_overrides[priority]}
                        onOverrideChange={handleOverrideChange}
                      />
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
      <Dialog open={deleteDialogOpen} onOpenChange={handleDeleteDialogOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>SLA-beleid verwijderen</DialogTitle>
          </DialogHeader>
          <p className="text-muted">
            Weet je zeker dat je &ldquo;{deletingPolicy?.name}&rdquo; wilt verwijderen?
            Dit kan niet ongedaan worden gemaakt.
          </p>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={handleCancelDelete}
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
