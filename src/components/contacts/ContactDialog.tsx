"use client";

import { useCallback, useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { AxiosError } from "axios";

import { createContact, updateContact } from "@/api/contacts";
import type { ApiError, Contact } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ContactDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contact?: Contact | null;
}

interface FormState {
  name: string;
  email: string;
  phone: string;
  company_name: string;
  function_title: string;
  priority: string;
  is_flagged: boolean;
}

interface FormErrors {
  name?: string;
  email?: string;
}

const initialFormState: FormState = {
  name: "",
  email: "",
  phone: "",
  company_name: "",
  function_title: "",
  priority: "normal",
  is_flagged: false,
};

export function ContactDialog({
  open,
  onOpenChange,
  contact,
}: ContactDialogProps) {
  const queryClient = useQueryClient();
  const isEditing = !!contact;

  const [form, setForm] = useState<FormState>(initialFormState);
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (open) {
      if (contact) {
        setForm({
          name: contact.name ?? "",
          email: contact.email,
          phone: contact.phone ?? "",
          company_name: contact.company_name ?? "",
          function_title: contact.function_title ?? "",
          priority: contact.priority ?? "normal",
          is_flagged: contact.is_flagged,
        });
      } else {
        setForm(initialFormState);
      }
      setErrors({});
      createMutation.reset();
      updateMutation.reset();
    }
  }, [open, contact]); // eslint-disable-line react-hooks/exhaustive-deps -- reset mutations on dialog open only

  const validate = useCallback((): boolean => {
    const newErrors: FormErrors = {};
    if (!form.name.trim()) {
      newErrors.name = "Naam is verplicht";
    }
    if (!form.email.trim()) {
      newErrors.email = "E-mailadres is verplicht";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      newErrors.email = "Ongeldig e-mailadres";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [form.name, form.email]);

  const createMutation = useMutation({
    mutationFn: createContact,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      toast.success("Contact aangemaakt");
      onOpenChange(false);
    },
    onError: (err: AxiosError<ApiError>) => {
      const msg = err.response?.data?.message ?? "Opslaan mislukt";
      toast.error(msg);
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: { id: string; payload: Record<string, unknown> }) =>
      updateContact(data.id, data.payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      toast.success("Contact bijgewerkt");
      onOpenChange(false);
    },
    onError: (err: AxiosError<ApiError>) => {
      const msg = err.response?.data?.message ?? "Opslaan mislukt";
      toast.error(msg);
    },
  });

  const isPending = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!validate()) return;

      const payload: Record<string, unknown> = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        company_name: form.company_name.trim() || null,
        function_title: form.function_title.trim() || null,
        priority: form.priority,
        is_flagged: form.is_flagged,
      };

      if (isEditing && contact) {
        updateMutation.mutate({ id: contact.id, payload });
      } else {
        createMutation.mutate(payload as Parameters<typeof createContact>[0]);
      }
    },
    [form, isEditing, contact, validate, createMutation, updateMutation],
  );

  const handleFieldChange = useCallback(
    (field: keyof FormState, value: string | boolean) => {
      setForm((prev) => ({ ...prev, [field]: value }));
      if (field === "name" || field === "email") {
        setErrors((prev) => ({ ...prev, [field]: undefined }));
      }
    },
    [],
  );

  const handlePriorityChange = useCallback((val: string | null) => {
    if (val !== null) {
      setForm((prev) => ({ ...prev, priority: val }));
    }
  }, []);

  const handleFlaggedChange = useCallback((checked: boolean) => {
    setForm((prev) => ({ ...prev, is_flagged: checked }));
  }, []);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Contact bewerken" : "Nieuw contact"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Wijzig de gegevens van het contact."
              : "Voeg een nieuw contact toe aan uw organisatie."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="contact-name">Naam *</Label>
            <Input
              id="contact-name"
              value={form.name}
              onChange={(e) => handleFieldChange("name", e.target.value)}
              placeholder="Jan Jansen"
              aria-invalid={!!errors.name}
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="contact-email">E-mailadres *</Label>
            <Input
              id="contact-email"
              type="email"
              value={form.email}
              onChange={(e) => handleFieldChange("email", e.target.value)}
              placeholder="jan.jansen@voorbeeld.nl"
              aria-invalid={!!errors.email}
            />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="contact-phone">Telefoon</Label>
            <Input
              id="contact-phone"
              value={form.phone}
              onChange={(e) => handleFieldChange("phone", e.target.value)}
              placeholder="06-12345678"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="contact-company">Bedrijf</Label>
            <Input
              id="contact-company"
              value={form.company_name}
              onChange={(e) =>
                handleFieldChange("company_name", e.target.value)
              }
              placeholder="Voorbeeld BV"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="contact-function">Functietitel</Label>
            <Input
              id="contact-function"
              value={form.function_title}
              onChange={(e) =>
                handleFieldChange("function_title", e.target.value)
              }
              placeholder="Projectmanager"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Standaard prioriteit</Label>
            <Select value={form.priority} onValueChange={handlePriorityChange}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Laag</SelectItem>
                <SelectItem value="normal">Normaal</SelectItem>
                <SelectItem value="high">Hoog</SelectItem>
                <SelectItem value="critical">Kritiek</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-start gap-3 rounded-md border p-3">
            <Checkbox
              id="contact-flagged"
              checked={form.is_flagged}
              onCheckedChange={handleFlaggedChange}
              className="mt-0.5"
            />
            <div className="space-y-0.5">
              <Label htmlFor="contact-flagged" className="cursor-pointer">
                Geblokkeerd
              </Label>
              <p className="text-xs text-muted-foreground">
                Inkomende e-mails van dit contact worden genegeerd
              </p>
            </div>
          </div>

          {isEditing && contact?.trello_board_name && (
            <div className="rounded-md border p-3">
              <p className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">Trello:</span>{" "}
                {contact.trello_board_name}
              </p>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Annuleren
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? "Opslaan..."
                : isEditing
                  ? "Bijwerken"
                  : "Toevoegen"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
