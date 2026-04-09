"use client";

import { useEffect, useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Shield, Info } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import type { SlaPolicy } from "@/api/types";
import {
  TooltipProvider,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";

const PRIORITIES = ["critical", "high", "normal", "low"] as const;
const PRIORITY_LABELS: Record<string, string> = {
  critical: "Kritiek",
  high: "Hoog",
  normal: "Normaal",
  low: "Laag",
};

const WORKING_DAY_LABELS: Record<number, string> = {
  1: "Maandag",
  2: "Dinsdag",
  3: "Woensdag",
  4: "Donderdag",
  5: "Vrijdag",
  6: "Zaterdag",
  7: "Zondag",
};

interface PolicyFormState {
  name: string;
  response_time_hours: string;
  resolution_time_hours: string;
  is_active: boolean;
  business_hours_start: string;
  business_hours_end: string;
  working_days: number[];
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
    business_hours_start: "",
    business_hours_end: "",
    working_days: [],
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
    business_hours_start: policy.business_hours_start ?? "",
    business_hours_end: policy.business_hours_end ?? "",
    working_days: policy.working_days ?? [],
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
    business_hours_start: form.business_hours_start || null,
    business_hours_end: form.business_hours_end || null,
    working_days: form.working_days.length > 0 ? form.working_days : null,
  };
}

function FieldHelp({ text, side = "right" }: { text: string; side?: "top" | "right" | "bottom" | "left" }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<button type="button" className="info-icon" aria-label="Meer informatie" />}
      >
        <Info />
      </TooltipTrigger>
      <TooltipContent side={side} sideOffset={6}>{text}</TooltipContent>
    </Tooltip>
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
            <Badge className={`badge--pill ${policy.is_active ? "badge--active" : "badge--inactive"}`}>
              {policy.is_active ? "Actief" : "Inactief"}
            </Badge>
          </div>
          <div className="sla-policy__meta">
            {policy.response_time_hours !== null && (
              <span>Respons: {policy.response_time_hours}u</span>
            )}
            {policy.resolution_time_hours !== null && (
              <span>Oplossing: {policy.resolution_time_hours}u</span>
            )}
            {policy.business_hours_start && policy.business_hours_end && (
              <span>Werktijden: {policy.business_hours_start}–{policy.business_hours_end}</span>
            )}
            {overrideCount > 0 && (
              <span>
                {overrideCount} prioriteit{overrideCount !== 1 ? "s" : ""} overschreven
              </span>
            )}
          </div>
        </div>

        <div className="row row--gap-1 row--center">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleToggleActive}
                  disabled={toggleMutation.isPending}
                >
                  <Shield className={`icon icon--sm ${policy.is_active ? "icon--success" : "icon--muted"}`} />
                </Button>
              }
            />
            <TooltipContent side="top">
              {policy.is_active
                ? "Deactiveren stopt de toewijzing van dit beleid aan nieuwe tickets. Bestaande SLA-deadlines worden niet gewijzigd."
                : "Activeren maakt dit beleid beschikbaar voor toewijzing aan nieuwe tickets."}
            </TooltipContent>
          </Tooltip>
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
    (field: keyof Pick<PolicyFormState, "name" | "response_time_hours" | "resolution_time_hours" | "business_hours_start" | "business_hours_end">, value: string) => {
      setForm((prev) => ({ ...prev, [field]: value }));
    },
    [],
  );

  const handleActiveChange = useCallback((checked: boolean) => {
    setForm((prev) => ({ ...prev, is_active: checked }));
  }, []);

  const handleWorkingDayToggle = useCallback((day: number, checked: boolean) => {
    setForm((prev) => ({
      ...prev,
      working_days: checked
        ? [...prev.working_days, day].sort((a, b) => a - b)
        : prev.working_days.filter((d) => d !== day),
    }));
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
    <TooltipProvider delay={300}>
    <div className="stack stack--gap-6">
      <div className="admin-section__header">
        <div>
          <h2 className="admin-section__title">SLA Beleid</h2>
          <p className="admin-section__subtitle">Configureer respons- en oplostijden</p>
        </div>
        <div className="admin-section__actions">
          <Button size="sm" onClick={handleCreate}>
            <Plus className="icon icon--sm icon--mr" />
            Nieuw beleid
          </Button>
        </div>
      </div>

      {policies && policies.length > 0 && (
        <div className="admin-kpi-strip">
          <div className="admin-kpi-tile admin-kpi-tile--primary">
            <span className="admin-kpi-tile__label">Beleid</span>
            <span className="admin-kpi-tile__value">{policies.length}</span>
          </div>
          <div className="admin-kpi-tile admin-kpi-tile--success">
            <span className="admin-kpi-tile__label">Actief</span>
            <span className="admin-kpi-tile__value">
              {policies.filter((p) => p.is_active).length}
            </span>
          </div>
        </div>
      )}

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
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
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
                onChange={(e) => handleFieldChange("name", e.target.value)}
                placeholder="Bijv. Standaard SLA"
                required
              />
            </div>

            <div className="form-row form-row--cols-2">
              <div className="form-field">
                <Label htmlFor="sla-response">Standaard responstijd (uren) <FieldHelp text="Maximaal aantal uren voor de eerste reactie op een ticket. Laat leeg om dit SLA-doel over te slaan." /></Label>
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
              <div className="form-field">
                <Label htmlFor="sla-resolution">Standaard oplostijd (uren) <FieldHelp text="Maximaal aantal uren voor de volledige oplossing van een ticket. Laat leeg om dit SLA-doel over te slaan." /></Label>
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

            <div className="row row--gap-2 row--center">
              <Checkbox
                checked={form.is_active}
                onCheckedChange={handleActiveChange}
                id="sla-active"
              />
              <Label htmlFor="sla-active">Actief</Label>
            </div>

            <div className="form-field">
              <Label>Werktijden (optioneel) <FieldHelp text="Stel werktijden in om SLA-uren alleen tijdens kantooruren te tellen. Laat leeg voor doorlopende (24/7) SLA-berekening." /></Label>
              <div className="form-row form-row--cols-2">
                <div className="form-field">
                  <Label htmlFor="sla-bh-start">Begintijd</Label>
                  <Input
                    id="sla-bh-start"
                    type="time"
                    value={form.business_hours_start}
                    onChange={(e) => handleFieldChange("business_hours_start", e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <Label htmlFor="sla-bh-end">Eindtijd</Label>
                  <Input
                    id="sla-bh-end"
                    type="time"
                    value={form.business_hours_end}
                    onChange={(e) => handleFieldChange("business_hours_end", e.target.value)}
                  />
                </div>
              </div>
              <div className="row row--gap-3 row--wrap" style={{ marginTop: 8 }}>
                {([1, 2, 3, 4, 5, 6, 7] as const).map((day) => (
                  <div key={day} className="row row--gap-1 row--center">
                    <Checkbox
                      checked={form.working_days.includes(day)}
                      onCheckedChange={(checked: boolean) => handleWorkingDayToggle(day, checked)}
                      id={`sla-wd-${day}`}
                    />
                    <Label htmlFor={`sla-wd-${day}`}>{WORKING_DAY_LABELS[day]}</Label>
                  </div>
                ))}
              </div>
              <p className="text-muted" style={{ fontSize: 12, marginTop: 4 }}>
                Laat leeg voor doorlopende (24/7) SLA-berekening.
              </p>
            </div>

            <div className="form-field">
              <Label>Prioriteit overschrijvingen (optioneel) <FieldHelp text="Overschrijf de basis-SLA-tijden per prioriteit. Prioriteitsspecifieke waarden hebben voorrang op de bovenstaande basistijden." /></Label>
              <div className="sla-overrides-table">
                <table className="sla-overrides-table__table">
                  <thead>
                    <tr className="sla-overrides-table__head-row">
                      <th className="sla-overrides-table__head-cell">Prioriteit</th>
                      <th className="sla-overrides-table__head-cell">Respons (uren) <FieldHelp text="Maximale uren voor eerste reactie voor dit prioriteitsniveau." /></th>
                      <th className="sla-overrides-table__head-cell">Oplossing (uren) <FieldHelp text="Maximale uren voor volledige oplossing voor dit prioriteitsniveau." /></th>
                    </tr>
                  </thead>
                  <tbody>
                    {PRIORITIES.map((priority) => (
                      <tr key={priority} className="sla-overrides-table__row">
                        <td className="sla-overrides-table__cell sla-overrides-table__cell--label">
                          {PRIORITY_LABELS[priority]}
                        </td>
                        <td className="sla-overrides-table__cell">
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
                        <td className="sla-overrides-table__cell">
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
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>SLA-beleid verwijderen</AlertDialogTitle>
            <AlertDialogDescription>
              Weet je zeker dat je &ldquo;{deletingPolicy?.name}&rdquo; wilt verwijderen?
              Dit kan niet ongedaan worden gemaakt.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuleren</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Verwijderen..." : "Verwijderen"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
    </TooltipProvider>
  );
}
