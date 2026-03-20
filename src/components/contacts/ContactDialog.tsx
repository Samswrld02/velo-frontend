"use client";

import { useCallback, useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { AxiosError } from "axios";

import {
  createContact,
  updateContact,
  type ContactInput,
} from "@/api/contacts";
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
    }
  }, [open, contact]);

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
    mutationFn: (data: { id: string; payload: Partial<ContactInput> }) =>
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
      createMutation.reset();
      updateMutation.reset();
      if (!validate()) return;

      const payload: ContactInput = {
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
        createMutation.mutate(payload);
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
      <DialogContent className="dialog-content--md">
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

        <form onSubmit={handleSubmit} className="stack stack--gap-4">
          <div className="form-field">
            <Label htmlFor="contact-name">Naam *</Label>
            <Input
              id="contact-name"
              value={form.name}
              onChange={(e) => handleFieldChange("name", e.target.value)}
              placeholder="Jan Jansen"
              aria-invalid={!!errors.name}
            />
            {errors.name && (
              <p className="form-field__error">{errors.name}</p>
            )}
          </div>

          <div className="form-field">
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
              <p className="form-field__error">{errors.email}</p>
            )}
          </div>

          <div className="form-field">
            <Label htmlFor="contact-phone">Telefoon</Label>
            <Input
              id="contact-phone"
              value={form.phone}
              onChange={(e) => handleFieldChange("phone", e.target.value)}
              placeholder="06-12345678"
            />
          </div>

          <div className="form-field">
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

          <div className="form-field">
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

          <div className="form-field">
            <Label>Standaard prioriteit</Label>
            <Select value={form.priority} onValueChange={handlePriorityChange}>
              <SelectTrigger className="select-trigger--full">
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

          <div className="contact-flag-field">
            <Checkbox
              id="contact-flagged"
              checked={form.is_flagged}
              onCheckedChange={handleFlaggedChange}
              className="contact-flag-field__checkbox"
            />
            <div className="contact-flag-field__content">
              <Label htmlFor="contact-flagged" className="contact-flag-field__label">
                Geblokkeerd
              </Label>
              <p className="contact-flag-field__description">
                Inkomende e-mails van dit contact worden genegeerd
              </p>
            </div>
          </div>

          {isEditing && contact?.trello_board_name && (
            <div className="contact-trello-info">
              <p className="contact-trello-info__text">
                <span className="contact-trello-info__label">Trello:</span>{" "}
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
