"use client";

import { useState, useCallback, useEffect, type ChangeEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getContacts } from "@/api/contacts";
import { getProfiles } from "@/api/profiles";
import * as crmApi from "@/api/crm";
import type { CrmActivity } from "@/api/types";
import type { CreateActivityInput } from "@/api/crm";

const ACTIVITY_TYPES: { value: CreateActivityInput["activity_type"]; label: string }[] = [
  { value: "call", label: "Telefoongesprek" },
  { value: "email", label: "E-mail" },
  { value: "meeting", label: "Vergadering" },
  { value: "follow_up", label: "Opvolging" },
  { value: "task", label: "Taak" },
];

const PRIORITY_OPTIONS = [
  { value: "low", label: "Laag" },
  { value: "normal", label: "Normaal" },
  { value: "high", label: "Hoog" },
];

interface ActivityDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activity: CrmActivity | null;
  onSave: (data: CreateActivityInput) => Promise<unknown>;
  onUpdate: (id: string, data: Partial<CreateActivityInput>) => Promise<unknown>;
  onDelete: (id: string) => Promise<unknown>;
}

export function ActivityDialog({
  open,
  onOpenChange,
  activity,
  onSave,
  onUpdate,
  onDelete,
}: ActivityDialogProps) {
  const [title, setTitle] = useState("");
  const [activityType, setActivityType] = useState<CreateActivityInput["activity_type"]>("task");
  const [priority, setPriority] = useState("normal");
  const [dueDate, setDueDate] = useState("");
  const [dealId, setDealId] = useState("");
  const [contactId, setContactId] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const contactsQuery = useQuery({
    queryKey: ["contacts-for-activity"],
    queryFn: () => getContacts({ per_page: 100 }),
    enabled: open,
    staleTime: 30_000,
  });

  const profilesQuery = useQuery({
    queryKey: ["profiles-for-activity"],
    queryFn: () => getProfiles(),
    enabled: open,
    staleTime: 30_000,
  });

  const dealsQuery = useQuery({
    queryKey: ["deals-for-activity"],
    queryFn: () => crmApi.getDeals({ per_page: 100 }),
    enabled: open,
    staleTime: 30_000,
  });

  const contacts = contactsQuery.data?.data ?? [];
  const profiles = profilesQuery.data ?? [];
  const deals = dealsQuery.data?.data ?? [];

  useEffect(() => {
    if (open) {
      if (activity) {
        setTitle(activity.title);
        setActivityType(activity.activity_type);
        setPriority(activity.priority ?? "normal");
        setDueDate(activity.due_date ?? "");
        setDealId(activity.deal_id ?? "");
        setContactId(activity.contact_id ?? "");
        setAssignedTo(activity.assigned_to ?? "");
        setDescription(activity.description ?? "");
      } else {
        setTitle("");
        setActivityType("task");
        setPriority("normal");
        setDueDate("");
        setDealId("");
        setContactId("");
        setAssignedTo("");
        setDescription("");
      }
    }
  }, [open, activity]);

  const handleSubmit = useCallback(async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      const data: CreateActivityInput = {
        activity_type: activityType,
        title: title.trim(),
        description: description.trim() || null,
        priority,
        due_date: dueDate || null,
        deal_id: dealId || null,
        contact_id: contactId || null,
        assigned_to: assignedTo || null,
      };

      if (activity) {
        await onUpdate(activity.id, data);
      } else {
        await onSave(data);
      }
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  }, [
    title,
    activityType,
    description,
    priority,
    dueDate,
    dealId,
    contactId,
    assignedTo,
    activity,
    onSave,
    onUpdate,
    onOpenChange,
  ]);

  const handleDelete = useCallback(async () => {
    if (!activity) return;
    setSaving(true);
    try {
      await onDelete(activity.id);
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  }, [activity, onDelete, onOpenChange]);

  const handleTypeChange = useCallback((val: string | null) => {
    if (val !== null) setActivityType(val as CreateActivityInput["activity_type"]);
  }, []);

  const handlePriorityChange = useCallback((val: string | null) => {
    if (val !== null) setPriority(val);
  }, []);

  const handleDealChange = useCallback((val: string | null) => {
    if (val !== null) setDealId(val);
  }, []);

  const handleContactChange = useCallback((val: string | null) => {
    if (val !== null) setContactId(val);
  }, []);

  const handleAssigneeChange = useCallback((val: string | null) => {
    if (val !== null) setAssignedTo(val);
  }, []);

  const handleTitleChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => setTitle(e.target.value),
    [],
  );

  const handleDueDateChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => setDueDate(e.target.value),
    [],
  );

  const handleDescriptionChange = useCallback(
    (e: ChangeEvent<HTMLTextAreaElement>) =>
      setDescription(e.target.value),
    [],
  );

  const handleCancel = useCallback(() => onOpenChange(false), [onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="dialog-content--md">
        <DialogHeader>
          <DialogTitle>
            {activity ? "Activiteit bewerken" : "Nieuwe activiteit"}
          </DialogTitle>
        </DialogHeader>

        <div className="form-grid form-grid--compact">
          <div>
            <Label htmlFor="activity-title">Titel *</Label>
            <Input
              id="activity-title"
              value={title}
              onChange={handleTitleChange}
              placeholder="Naam van de activiteit"
            />
          </div>

          <div className="form-row form-row--cols-2">
            <div>
              <Label>Type</Label>
              <Select value={activityType} onValueChange={handleTypeChange}>
                <SelectTrigger className="select-trigger--full">
                  <SelectValue>{ACTIVITY_TYPES.find((t) => t.value === activityType)?.label ?? activityType}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {ACTIVITY_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Prioriteit</Label>
              <Select value={priority} onValueChange={handlePriorityChange}>
                <SelectTrigger className="select-trigger--full">
                  <SelectValue>{PRIORITY_OPTIONS.find((p) => p.value === priority)?.label ?? priority}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {PRIORITY_OPTIONS.map((p) => (
                    <SelectItem key={p.value} value={p.value}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="activity-due-date">Datum</Label>
            <Input
              id="activity-due-date"
              type="date"
              value={dueDate}
              onChange={handleDueDateChange}
            />
          </div>

          <div>
            <Label>Deal</Label>
            <Select value={dealId} onValueChange={handleDealChange}>
              <SelectTrigger className="select-trigger--full">
                <SelectValue placeholder="Geen deal">{dealId ? (deals.find((d) => d.id === dealId)?.title ?? dealId) : null}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Geen deal</SelectItem>
                {deals.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Contact</Label>
            <Select value={contactId} onValueChange={handleContactChange}>
              <SelectTrigger className="select-trigger--full">
                <SelectValue placeholder="Geen contact">{contactId ? (contacts.find((c) => c.id === contactId)?.name ?? contactId) : null}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Geen contact</SelectItem>
                {contacts.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name ?? c.email}
                    {c.company_name ? ` (${c.company_name})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Toegewezen aan</Label>
            <Select value={assignedTo} onValueChange={handleAssigneeChange}>
              <SelectTrigger className="select-trigger--full">
                <SelectValue placeholder="Niemand">{assignedTo ? (profiles.find((p) => p.id === assignedTo)?.name ?? assignedTo) : null}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Niemand</SelectItem>
                {profiles.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="activity-description">Omschrijving</Label>
            <Textarea
              id="activity-description"
              rows={3}
              value={description}
              onChange={handleDescriptionChange}
              placeholder="Optionele omschrijving..."
            />
          </div>
        </div>

        <DialogFooter>
          {activity && (
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={saving}
              className="dialog-footer__left"
            >
              Verwijderen
            </Button>
          )}
          <Button
            variant="outline"
            onClick={handleCancel}
            disabled={saving}
          >
            Annuleren
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!title.trim() || saving}
          >
            {activity ? "Opslaan" : "Aanmaken"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
