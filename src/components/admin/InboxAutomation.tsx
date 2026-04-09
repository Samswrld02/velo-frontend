"use client";

import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Plus,
  Pencil,
  Trash2,
  ChevronDown,
  ChevronRight,
  Zap,
  Info,
} from "lucide-react";
import {
  getAutomationRules,
  createAutomationRule,
  updateAutomationRule,
  deleteAutomationRule,
  getAutomationActions,
  createAutomationAction,
  deleteAutomationAction,
} from "@/api/automation";
import type {
  AutomationRuleInput,
  AutomationActionInput,
} from "@/api/automation";
import { getInboxes } from "@/api/inboxes";
import { getEmailTemplates } from "@/api/emailTemplates";
import type { InboxAutomationRule, InboxAutomationAction } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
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
import {
  TooltipProvider,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";

const EVENT_TYPES: {
  value: AutomationRuleInput["event_type"];
  label: string;
}[] = [
  { value: "ticket_created", label: "Ticket aangemaakt" },
  { value: "message_added", label: "Bericht toegevoegd" },
  { value: "ticket_closed", label: "Ticket gesloten" },
  { value: "priority_changed", label: "Prioriteit gewijzigd" },
  { value: "ticket_on_hold", label: "Ticket in wacht" },
  { value: "ticket_waiting_for_customer", label: "Ticket wacht op klant" },
];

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

export function InboxAutomation() {
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [editRule, setEditRule] = useState<InboxAutomationRule | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InboxAutomationRule | null>(
    null,
  );
  const [expandedRuleId, setExpandedRuleId] = useState<string | null>(null);
  const [addActionRuleId, setAddActionRuleId] = useState<string | null>(null);

  // Create form
  const [createName, setCreateName] = useState("");
  const [createInboxId, setCreateInboxId] = useState<string>("");
  const [createEventType, setCreateEventType] = useState<string>(
    "ticket_created",
  );

  // Edit form
  const [editName, setEditName] = useState("");
  const [editEventType, setEditEventType] = useState<string>("ticket_created");
  const [editActive, setEditActive] = useState(true);

  // Action form
  const [actionToEmail, setActionToEmail] = useState("");
  const [actionTemplateId, setActionTemplateId] = useState<string>("");
  const [actionSubject, setActionSubject] = useState("");
  const [actionBody, setActionBody] = useState("");

  const { data: rules, isLoading } = useQuery({
    queryKey: ["admin", "automationRules"],
    queryFn: getAutomationRules,
    staleTime: 60_000,
  });

  const { data: inboxes } = useQuery({
    queryKey: ["admin", "inboxes"],
    queryFn: () => getInboxes(),
    staleTime: 60_000,
  });

  const { data: templates } = useQuery({
    queryKey: ["admin", "emailTemplates"],
    queryFn: getEmailTemplates,
    staleTime: 60_000,
    enabled: addActionRuleId !== null,
  });

  const { data: expandedActions } = useQuery({
    queryKey: ["admin", "automationActions", expandedRuleId],
    queryFn: () => getAutomationActions(expandedRuleId!),
    enabled: expandedRuleId !== null,
    staleTime: 60_000,
  });

  const createMutation = useMutation({
    mutationFn: (input: AutomationRuleInput) => createAutomationRule(input),
    onSuccess: () => {
      toast.success("Automatiseringsregel aangemaakt.");
      queryClient.invalidateQueries({
        queryKey: ["admin", "automationRules"],
      });
      setCreateOpen(false);
      resetCreateForm();
    },
    onError: () => {
      toast.error("Kon regel niet aanmaken.");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Partial<AutomationRuleInput>;
    }) => updateAutomationRule(id, data),
    onSuccess: () => {
      toast.success("Regel bijgewerkt.");
      queryClient.invalidateQueries({
        queryKey: ["admin", "automationRules"],
      });
      setEditRule(null);
    },
    onError: () => {
      toast.error("Kon regel niet bijwerken.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteAutomationRule(id),
    onSuccess: () => {
      toast.success("Regel verwijderd.");
      queryClient.invalidateQueries({
        queryKey: ["admin", "automationRules"],
      });
      setDeleteTarget(null);
    },
    onError: () => {
      toast.error("Kon regel niet verwijderen.");
    },
  });

  const addActionMutation = useMutation({
    mutationFn: ({
      ruleId,
      data,
    }: {
      ruleId: string;
      data: AutomationActionInput;
    }) => createAutomationAction(ruleId, data),
    onSuccess: () => {
      toast.success("Actie toegevoegd.");
      queryClient.invalidateQueries({
        queryKey: ["admin", "automationActions", expandedRuleId],
      });
      setAddActionRuleId(null);
      resetActionForm();
    },
    onError: () => {
      toast.error("Kon actie niet toevoegen.");
    },
  });

  const deleteActionMutation = useMutation({
    mutationFn: ({
      ruleId,
      actionId,
    }: {
      ruleId: string;
      actionId: string;
    }) => deleteAutomationAction(ruleId, actionId),
    onSuccess: () => {
      toast.success("Actie verwijderd.");
      queryClient.invalidateQueries({
        queryKey: ["admin", "automationActions", expandedRuleId],
      });
    },
    onError: () => {
      toast.error("Kon actie niet verwijderen.");
    },
  });

  const resetCreateForm = useCallback(() => {
    setCreateName("");
    setCreateInboxId("");
    setCreateEventType("ticket_created");
  }, []);

  const resetActionForm = useCallback(() => {
    setActionToEmail("");
    setActionTemplateId("");
    setActionSubject("");
    setActionBody("");
  }, []);

  const handleCreateOpen = useCallback(() => {
    resetCreateForm();
    setCreateOpen(true);
  }, [resetCreateForm]);

  const handleCreateClose = useCallback((open: boolean) => {
    setCreateOpen(open);
  }, []);

  const handleCreateSubmit = useCallback(() => {
    createMutation.mutate({
      inbox_id: createInboxId,
      name: createName,
      event_type: createEventType as AutomationRuleInput["event_type"],
    });
  }, [createMutation, createInboxId, createName, createEventType]);

  const handleEditOpen = useCallback((rule: InboxAutomationRule) => {
    setEditName(rule.name);
    setEditEventType(rule.event_type);
    setEditActive(rule.is_active);
    setEditRule(rule);
  }, []);

  const handleEditClose = useCallback((open: boolean) => {
    if (!open) setEditRule(null);
  }, []);

  const handleEditSubmit = useCallback(() => {
    if (!editRule) return;
    updateMutation.mutate({
      id: editRule.id,
      data: {
        name: editName,
        event_type: editEventType as AutomationRuleInput["event_type"],
        is_active: editActive,
      },
    });
  }, [updateMutation, editRule, editName, editEventType, editActive]);

  const handleDeleteOpen = useCallback((rule: InboxAutomationRule) => {
    setDeleteTarget(rule);
  }, []);

  const handleDeleteClose = useCallback((open: boolean) => {
    if (!open) setDeleteTarget(null);
  }, []);

  const handleDeleteConfirm = useCallback(() => {
    if (!deleteTarget) return;
    deleteMutation.mutate(deleteTarget.id);
  }, [deleteMutation, deleteTarget]);

  const handleToggleExpand = useCallback((ruleId: string) => {
    setExpandedRuleId((prev) => (prev === ruleId ? null : ruleId));
  }, []);

  const handleAddActionOpen = useCallback((ruleId: string) => {
    resetActionForm();
    setAddActionRuleId(ruleId);
  }, [resetActionForm]);

  const handleAddActionClose = useCallback((open: boolean) => {
    if (!open) setAddActionRuleId(null);
  }, []);

  const handleAddActionSubmit = useCallback(() => {
    if (!addActionRuleId) return;
    addActionMutation.mutate({
      ruleId: addActionRuleId,
      data: {
        action_type: "send_email",
        action_config: {
          to_email: actionToEmail || null,
          template_id: actionTemplateId || null,
          subject: actionSubject || null,
          body: actionBody || null,
        },
      },
    });
  }, [
    addActionMutation,
    addActionRuleId,
    actionToEmail,
    actionTemplateId,
    actionSubject,
    actionBody,
  ]);

  const handleDeleteAction = useCallback(
    (ruleId: string, actionId: string) => {
      deleteActionMutation.mutate({ ruleId, actionId });
    },
    [deleteActionMutation],
  );

  const handleCreateNameChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setCreateName(e.target.value),
    [],
  );
  const handleCreateInboxIdChange = useCallback(
    (value: string | null) => {
      if (value) setCreateInboxId(value);
    },
    [],
  );
  const handleCreateEventTypeChange = useCallback(
    (value: string | null) => {
      if (value) setCreateEventType(value);
    },
    [],
  );
  const handleEditNameChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setEditName(e.target.value),
    [],
  );
  const handleEditEventTypeChange = useCallback(
    (value: string | null) => {
      if (value) setEditEventType(value);
    },
    [],
  );
  const handleEditActiveChange = useCallback(
    (checked: boolean) => setEditActive(checked),
    [],
  );
  const handleActionToEmailChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setActionToEmail(e.target.value),
    [],
  );
  const handleActionTemplateIdChange = useCallback(
    (value: string | null) => setActionTemplateId(value ?? ""),
    [],
  );
  const handleActionSubjectChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setActionSubject(e.target.value),
    [],
  );
  const handleActionBodyChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => setActionBody(e.target.value),
    [],
  );

  const eventTypeLabel = useCallback(
    (eventType: string) =>
      EVENT_TYPES.find((e) => e.value === eventType)?.label ?? eventType,
    [],
  );

  return (
    <TooltipProvider delay={300}>
    <div className="stack stack--gap-6">
      <div className="admin-section__header">
        <div>
          <h2 className="admin-section__title">Automatisering</h2>
          <p className="admin-section__subtitle">E-mailautomatiseringsregels per inbox</p>
        </div>
        <div className="admin-section__actions">
          <Button size="sm" onClick={handleCreateOpen}>
            <Plus className="icon icon--sm" />
            Nieuwe regel
          </Button>
        </div>
      </div>

      {rules && rules.length > 0 && (
        <div className="admin-kpi-strip">
          <div className="admin-kpi-tile admin-kpi-tile--primary">
            <span className="admin-kpi-tile__label">Regels</span>
            <span className="admin-kpi-tile__value">{rules.length}</span>
          </div>
          <div className="admin-kpi-tile admin-kpi-tile--success">
            <span className="admin-kpi-tile__label">Actief</span>
            <span className="admin-kpi-tile__value">
              {rules.filter((r) => r.is_active).length}
            </span>
          </div>
        </div>
      )}

      {isLoading ? (
        <p className="text-muted">Laden...</p>
      ) : !rules || rules.length === 0 ? (
        <p className="text-muted">
          Geen automatiseringsregels gevonden.
        </p>
      ) : (
        <div className="stack stack--gap-2">
          {rules.map((rule) => (
            <div key={rule.id} className="automation-rule">
              <div className="automation-rule__header">
                <button
                  type="button"
                  onClick={() => handleToggleExpand(rule.id)}
                  className="automation-rule__expand-btn"
                >
                  {expandedRuleId === rule.id ? (
                    <ChevronDown className="icon icon--sm" />
                  ) : (
                    <ChevronRight className="icon icon--sm" />
                  )}
                </button>
                <Zap className="icon icon--sm icon--warning" />
                <div className="automation-rule__info">
                  <div className="row row--gap-2 row--center">
                    <span className="automation-rule__name">{rule.name}</span>
                    <Badge variant={rule.is_active ? "outline" : "destructive"}>
                      {rule.is_active ? "Actief" : "Inactief"}
                    </Badge>
                  </div>
                  <p className="automation-rule__event">
                    Event: {eventTypeLabel(rule.event_type)}
                  </p>
                </div>
                <div className="row row--gap-1 row--center">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Bewerken"
                    onClick={() => handleEditOpen(rule)}
                  >
                    <Pencil className="icon icon--sm" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Verwijderen"
                    onClick={() => handleDeleteOpen(rule)}
                  >
                    <Trash2 className="icon icon--sm" />
                  </Button>
                </div>
              </div>

              {expandedRuleId === rule.id && (
                <div className="automation-rule__actions">
                  <div className="row row--between row--center">
                    <h4 className="automation-rule__actions-title">
                      Acties
                    </h4>
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => handleAddActionOpen(rule.id)}
                    >
                      <Plus className="icon icon--xs" />
                      Actie toevoegen
                    </Button>
                  </div>
                  {expandedActions && expandedActions.length > 0 ? (
                    <div className="stack stack--gap-1">
                      {expandedActions.map((action: InboxAutomationAction) => (
                        <div
                          key={action.id}
                          className="automation-action"
                        >
                          <div>
                            <span className="automation-action__type">
                              {action.action_type}
                            </span>
                            {action.action_config.to_email && (
                              <span className="automation-action__detail">
                                → {action.action_config.to_email}
                              </span>
                            )}
                            {action.template?.name && (
                              <span className="automation-action__detail">
                                (Template: {action.template.name})
                              </span>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            title="Verwijderen"
                            onClick={() =>
                              handleDeleteAction(rule.id, action.id)
                            }
                            disabled={deleteActionMutation.isPending}
                          >
                            <Trash2 className="icon icon--xs" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-caption">
                      Geen acties geconfigureerd.
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Create Rule Dialog */}
      <Dialog open={createOpen} onOpenChange={handleCreateClose}>
        <DialogContent className="dialog-content--md">
          <DialogHeader>
            <DialogTitle>Nieuwe automatiseringsregel</DialogTitle>
          </DialogHeader>
          <div className="form-grid form-grid--padded">
            <div className="form-field">
              <Label htmlFor="rule-name">Naam</Label>
              <Input
                id="rule-name"
                value={createName}
                onChange={handleCreateNameChange}
              />
            </div>
            <div className="form-field">
              <Label>Inbox</Label>
              <Select
                value={createInboxId}
                onValueChange={handleCreateInboxIdChange}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecteer inbox">{createInboxId ? (inboxes?.find((i) => i.id === createInboxId)?.name ?? createInboxId) : null}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {inboxes?.map((inbox) => (
                    <SelectItem key={inbox.id} value={inbox.id}>
                      {inbox.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="form-field">
              <Label>Event type <FieldHelp text="Het event dat deze regel activeert — 'Ticket aangemaakt' vuurt één keer per nieuw ticket; overige events vuren telkens als ze optreden." /></Label>
              <Select
                value={createEventType}
                onValueChange={handleCreateEventTypeChange}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecteer event">{createEventType ? (EVENT_TYPES.find((e) => e.value === createEventType)?.label ?? createEventType) : null}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {EVENT_TYPES.map((et) => (
                    <SelectItem key={et.value} value={et.value}>
                      {et.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={handleCreateSubmit}
              disabled={
                createMutation.isPending || !createName || !createInboxId
              }
            >
              {createMutation.isPending ? "Aanmaken..." : "Aanmaken"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Rule Dialog */}
      <Dialog open={editRule !== null} onOpenChange={handleEditClose}>
        <DialogContent className="dialog-content--md">
          <DialogHeader>
            <DialogTitle>Regel bewerken</DialogTitle>
          </DialogHeader>
          <div className="form-grid form-grid--padded">
            <div className="form-field">
              <Label htmlFor="rule-edit-name">Naam</Label>
              <Input
                id="rule-edit-name"
                value={editName}
                onChange={handleEditNameChange}
              />
            </div>
            <div className="form-field">
              <Label>Event type <FieldHelp text="Het event dat deze regel activeert — 'Ticket aangemaakt' vuurt één keer per nieuw ticket; overige events vuren telkens als ze optreden." /></Label>
              <Select
                value={editEventType}
                onValueChange={handleEditEventTypeChange}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecteer event">{editEventType ? (EVENT_TYPES.find((e) => e.value === editEventType)?.label ?? editEventType) : null}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {EVENT_TYPES.map((et) => (
                    <SelectItem key={et.value} value={et.value}>
                      {et.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="row row--gap-2 row--center">
              <Switch
                checked={editActive}
                onCheckedChange={handleEditActiveChange}
              />
              <Label>Actief</Label>
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={handleEditSubmit}
              disabled={updateMutation.isPending || !editName}
            >
              {updateMutation.isPending ? "Opslaan..." : "Opslaan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Action Dialog */}
      <Dialog open={addActionRuleId !== null} onOpenChange={handleAddActionClose}>
        <DialogContent className="dialog-content--md">
          <DialogHeader>
            <DialogTitle>Actie toevoegen</DialogTitle>
          </DialogHeader>
          <div className="form-grid form-grid--padded">
            <div className="form-field">
              <Label htmlFor="action-to">Aan (e-mail) <FieldHelp text="Optioneel: vul hier een e-mailadres in als de actie naar een specifiek adres moet sturen. Laat leeg om naar de inbox-standaard te sturen." /></Label>
              <Input
                id="action-to"
                type="email"
                value={actionToEmail}
                onChange={handleActionToEmailChange}
                placeholder="Optioneel"
              />
            </div>
            <div className="form-field">
              <Label>Template <FieldHelp text="Optioneel: kies een e-mailsjabloon. Het sjabloon overschrijft de onderwerp- en berichttekstvelden hieronder." /></Label>
              <Select
                value={actionTemplateId}
                onValueChange={handleActionTemplateIdChange}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecteer template (optioneel)">{actionTemplateId ? (templates?.find((t) => t.id === actionTemplateId)?.name ?? actionTemplateId) : null}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {templates?.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="form-field">
              <Label htmlFor="action-subject">Onderwerp <FieldHelp text="Het onderwerp van de e-mail. Vereist wanneer er geen sjabloon is geselecteerd." /></Label>
              <Input
                id="action-subject"
                value={actionSubject}
                onChange={handleActionSubjectChange}
                placeholder="Optioneel (wordt overschreven door template)"
              />
            </div>
            <div className="form-field">
              <Label htmlFor="action-body">Body <FieldHelp text="De inhoud van de e-mail. HTML wordt ondersteund. Vereist wanneer er geen sjabloon is geselecteerd." /></Label>
              <Textarea
                id="action-body"
                value={actionBody}
                onChange={handleActionBodyChange}
                placeholder="Optioneel (wordt overschreven door template)"
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={handleAddActionSubmit}
              disabled={addActionMutation.isPending}
            >
              {addActionMutation.isPending ? "Toevoegen..." : "Toevoegen"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete AlertDialog */}
      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={handleDeleteClose}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Regel verwijderen</AlertDialogTitle>
            <AlertDialogDescription>
              Weet je zeker dat je de regel &quot;{deleteTarget?.name}&quot; wilt
              verwijderen? Alle gekoppelde acties worden ook verwijderd.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuleren</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm}>
              {deleteMutation.isPending ? "Verwijderen..." : "Verwijderen"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
    </TooltipProvider>
  );
}
