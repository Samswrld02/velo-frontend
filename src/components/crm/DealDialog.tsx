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
import type { CrmDeal, CrmPipelineStage } from "@/api/types";
import type { CreateDealInput } from "@/api/crm";

interface DealDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deal: CrmDeal | null;
  stages: CrmPipelineStage[];
  pipelineId: string;
  onSave: (data: CreateDealInput) => Promise<unknown>;
  onUpdate: (id: string, data: Partial<CreateDealInput>) => Promise<unknown>;
  onDelete: (id: string) => Promise<unknown>;
}

export function DealDialog({
  open,
  onOpenChange,
  deal,
  stages,
  pipelineId,
  onSave,
  onUpdate,
  onDelete,
}: DealDialogProps) {
  const [title, setTitle] = useState("");
  const [value, setValue] = useState("");
  const [probability, setProbability] = useState("50");
  const [contactId, setContactId] = useState<string>("");
  const [ownerId, setOwnerId] = useState<string>("");
  const [stageId, setStageId] = useState<string>("");
  const [expectedCloseDate, setExpectedCloseDate] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const contactsQuery = useQuery({
    queryKey: ["contacts-for-deal"],
    queryFn: () => getContacts({ per_page: 100 }),
    enabled: open,
    staleTime: 30_000,
  });

  const profilesQuery = useQuery({
    queryKey: ["profiles-for-deal"],
    queryFn: () => getProfiles(),
    enabled: open,
    staleTime: 30_000,
  });

  const contacts = contactsQuery.data?.data ?? [];
  const profiles = profilesQuery.data ?? [];

  useEffect(() => {
    if (open) {
      if (deal) {
        setTitle(deal.title);
        setValue(deal.value != null ? String(deal.value) : "");
        setProbability(String(deal.probability ?? 50));
        setContactId(deal.contact_id ?? "");
        setOwnerId(deal.owner_id ?? "");
        setStageId(deal.stage_id);
        setExpectedCloseDate(deal.expected_close_date ?? "");
        setNotes(deal.notes ?? "");
      } else {
        setTitle("");
        setValue("");
        setProbability("50");
        setContactId("");
        setOwnerId("");
        const firstNonTerminal = stages.find((s) => !s.is_won && !s.is_lost);
        setStageId(firstNonTerminal?.id ?? stages[0]?.id ?? "");
        setExpectedCloseDate("");
        setNotes("");
      }
    }
  }, [open, deal, stages]);

  const handleSubmit = useCallback(async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      const data: CreateDealInput = {
        title: title.trim(),
        pipeline_id: pipelineId,
        stage_id: stageId,
        contact_id: contactId || null,
        owner_id: ownerId || null,
        value: value ? parseFloat(value) : null,
        probability: probability ? parseInt(probability, 10) : 50,
        expected_close_date: expectedCloseDate || null,
        notes: notes.trim() || null,
      };

      if (deal) {
        await onUpdate(deal.id, data);
      } else {
        await onSave(data);
      }
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  }, [
    title,
    pipelineId,
    stageId,
    contactId,
    ownerId,
    value,
    probability,
    expectedCloseDate,
    notes,
    deal,
    onSave,
    onUpdate,
    onOpenChange,
  ]);

  const handleDelete = useCallback(async () => {
    if (!deal) return;
    setSaving(true);
    try {
      await onDelete(deal.id);
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  }, [deal, onDelete, onOpenChange]);

  const handleContactChange = useCallback((val: string | null) => {
    if (val !== null) setContactId(val);
  }, []);

  const handleOwnerChange = useCallback((val: string | null) => {
    if (val !== null) setOwnerId(val);
  }, []);

  const handleStageChange = useCallback((val: string | null) => {
    if (val !== null) setStageId(val);
  }, []);

  const handleTitleChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => setTitle(e.target.value),
    [],
  );

  const handleValueChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => setValue(e.target.value),
    [],
  );

  const handleProbabilityChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => setProbability(e.target.value),
    [],
  );

  const handleCloseDateChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) =>
      setExpectedCloseDate(e.target.value),
    [],
  );

  const handleNotesChange = useCallback(
    (e: ChangeEvent<HTMLTextAreaElement>) => setNotes(e.target.value),
    [],
  );

  const handleCancel = useCallback(() => onOpenChange(false), [onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="dialog-content--md">
        <DialogHeader>
          <DialogTitle>
            {deal ? "Deal bewerken" : "Nieuwe deal"}
          </DialogTitle>
        </DialogHeader>

        <div className="form-grid form-grid--compact">
          <div>
            <Label htmlFor="deal-title">Titel *</Label>
            <Input
              id="deal-title"
              value={title}
              onChange={handleTitleChange}
              placeholder="Naam van de deal"
            />
          </div>

          <div className="form-row form-row--cols-2">
            <div>
              <Label htmlFor="deal-value">Waarde (&euro;)</Label>
              <Input
                id="deal-value"
                type="number"
                min={0}
                step="0.01"
                value={value}
                onChange={handleValueChange}
                placeholder="0,00"
              />
            </div>
            <div>
              <Label htmlFor="deal-probability">Kans (%)</Label>
              <Input
                id="deal-probability"
                type="number"
                min={0}
                max={100}
                value={probability}
                onChange={handleProbabilityChange}
              />
            </div>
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
                    {c.function_title ? ` — ${c.function_title}` : ""}
                    {c.company_name ? ` (${c.company_name})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Eigenaar (intern)</Label>
            <Select value={ownerId} onValueChange={handleOwnerChange}>
              <SelectTrigger className="select-trigger--full">
                <SelectValue placeholder="Geen eigenaar">{ownerId ? (profiles.find((p) => p.id === ownerId)?.name ?? ownerId) : null}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Geen eigenaar</SelectItem>
                {profiles.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Fase</Label>
            <Select value={stageId} onValueChange={handleStageChange}>
              <SelectTrigger className="select-trigger--full">
                <SelectValue placeholder="Selecteer fase">{stageId ? (stages.find((s) => s.id === stageId)?.name ?? stageId) : null}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {stages.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="deal-close-date">Verwachte sluitdatum</Label>
            <Input
              id="deal-close-date"
              type="date"
              value={expectedCloseDate}
              onChange={handleCloseDateChange}
            />
          </div>

          <div>
            <Label htmlFor="deal-notes">Notities</Label>
            <Textarea
              id="deal-notes"
              rows={3}
              value={notes}
              onChange={handleNotesChange}
              placeholder="Optionele notities..."
            />
          </div>
        </div>

        <DialogFooter>
          {deal && (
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
            {deal ? "Opslaan" : "Aanmaken"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
