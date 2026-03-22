"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { AxiosError } from "axios";

import { createContact, updateContact, type ContactInput } from "@/api/contacts";
import { PRIORITY_LABELS } from "@/lib/labels";
import type { ApiError, Contact } from "@/api/types";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  User,
  Mail,
  Phone,
  Building2,
  Briefcase,
  AlertTriangle,
  Shield,
  Save,
  Loader2,
} from "lucide-react";

interface ContactSheetProps {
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

export function ContactSheet({ open, onOpenChange, contact }: ContactSheetProps) {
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
    if (!form.name.trim()) newErrors.name = "Naam is verplicht";
    if (!form.email.trim()) newErrors.email = "E-mailadres is verplicht";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) newErrors.email = "Ongeldig e-mailadres";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [form.name, form.email]);

  const createMutation = useMutation({
    mutationFn: createContact,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["contacts"] }); toast.success("Contact aangemaakt"); onOpenChange(false); },
    onError: (err: AxiosError<ApiError>) => {
      if (err.response?.status === 422 && err.response.data?.errors) {
        const mapped: FormErrors = {};
        const apiErrors = err.response.data.errors;
        if (apiErrors.name) mapped.name = apiErrors.name[0];
        if (apiErrors.email) mapped.email = apiErrors.email[0];
        setErrors(mapped);
        if (Object.keys(mapped).length > 0) return;
      }
      toast.error(err.response?.data?.message ?? "Opslaan mislukt");
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: { id: string; payload: Partial<ContactInput> }) => updateContact(data.id, data.payload),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["contacts"] }); toast.success("Contact bijgewerkt"); onOpenChange(false); },
    onError: (err: AxiosError<ApiError>) => {
      if (err.response?.status === 422 && err.response.data?.errors) {
        const mapped: FormErrors = {};
        const apiErrors = err.response.data.errors;
        if (apiErrors.name) mapped.name = apiErrors.name[0];
        if (apiErrors.email) mapped.email = apiErrors.email[0];
        setErrors(mapped);
        if (Object.keys(mapped).length > 0) return;
      }
      toast.error(err.response?.data?.message ?? "Opslaan mislukt");
    },
  });

  const isPending = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = useCallback((e: FormEvent) => {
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
  }, [form, isEditing, contact, validate, createMutation, updateMutation]);

  const handleFieldChange = useCallback((field: keyof FormState, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (field === "name" || field === "email") setErrors((prev) => ({ ...prev, [field]: undefined }));
  }, []);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="contact-sheet">
        <SheetHeader>
          <SheetTitle className="contact-sheet__title">
            {isEditing ? "Contact bewerken" : "Nieuw contact"}
          </SheetTitle>
          <p className="contact-sheet__subtitle">
            {isEditing ? "Wijzig de gegevens van het contact." : "Voeg een nieuw contact toe aan uw organisatie."}
          </p>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="contact-sheet__form">
          {/* Name */}
          <div className="contact-sheet__field">
            <label className="contact-sheet__label"><User className="contact-sheet__label-icon" /> Naam</label>
            <input
              type="text"
              className="contact-sheet__input"
              value={form.name}
              onChange={(e) => handleFieldChange("name", e.target.value)}
              placeholder="Jan Jansen"
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "error-contact-name" : undefined}
            />
            {errors.name && <p id="error-contact-name" role="alert" className="contact-sheet__error">{errors.name}</p>}
          </div>

          {/* Email */}
          <div className="contact-sheet__field">
            <label className="contact-sheet__label"><Mail className="contact-sheet__label-icon" /> E-mailadres</label>
            <input
              type="email"
              className="contact-sheet__input"
              value={form.email}
              onChange={(e) => handleFieldChange("email", e.target.value)}
              placeholder="jan.jansen@voorbeeld.nl"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "error-contact-email" : undefined}
            />
            {errors.email && <p id="error-contact-email" role="alert" className="contact-sheet__error">{errors.email}</p>}
          </div>

          {/* Phone */}
          <div className="contact-sheet__field">
            <label className="contact-sheet__label"><Phone className="contact-sheet__label-icon" /> Telefoon</label>
            <input
              type="text"
              className="contact-sheet__input"
              value={form.phone}
              onChange={(e) => handleFieldChange("phone", e.target.value)}
              placeholder="06-12345678"
            />
          </div>

          {/* Company */}
          <div className="contact-sheet__field">
            <label className="contact-sheet__label"><Building2 className="contact-sheet__label-icon" /> Bedrijf</label>
            <input
              type="text"
              className="contact-sheet__input"
              value={form.company_name}
              onChange={(e) => handleFieldChange("company_name", e.target.value)}
              placeholder="Voorbeeld BV"
            />
          </div>

          {/* Function */}
          <div className="contact-sheet__field">
            <label className="contact-sheet__label"><Briefcase className="contact-sheet__label-icon" /> Functietitel</label>
            <input
              type="text"
              className="contact-sheet__input"
              value={form.function_title}
              onChange={(e) => handleFieldChange("function_title", e.target.value)}
              placeholder="Projectmanager"
            />
          </div>

          {/* Priority */}
          <div className="contact-sheet__field">
            <label className="contact-sheet__label"><AlertTriangle className="contact-sheet__label-icon" /> Standaard prioriteit</label>
            <Select value={form.priority} onValueChange={(val) => { if (val !== null) handleFieldChange("priority", val); }}>
              <SelectTrigger className="contact-sheet__select">
                <SelectValue>{PRIORITY_LABELS[form.priority] ?? form.priority}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Laag</SelectItem>
                <SelectItem value="normal">Normaal</SelectItem>
                <SelectItem value="high">Hoog</SelectItem>
                <SelectItem value="critical">Kritiek</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Flagged */}
          <div className="contact-sheet__flag">
            <div className="contact-sheet__flag-toggle">
              <input
                type="checkbox"
                id="contact-flagged"
                className="contact-sheet__checkbox"
                checked={form.is_flagged}
                onChange={(e) => handleFieldChange("is_flagged", e.target.checked)}
              />
              <Shield className="contact-sheet__flag-icon" />
            </div>
            <div>
              <label htmlFor="contact-flagged" className="contact-sheet__flag-label">Geblokkeerd</label>
              <p className="contact-sheet__flag-desc">Inkomende e-mails van dit contact worden genegeerd</p>
            </div>
          </div>

          {isEditing && contact?.trello_board_name && (
            <div className="contact-sheet__trello">
              <span className="contact-sheet__trello-label">Trello:</span> {contact.trello_board_name}
            </div>
          )}

          {/* Submit */}
          <button type="submit" className="contact-sheet__submit" disabled={isPending}>
            {isPending ? (
              <Loader2 className="contact-sheet__spinner" />
            ) : (
              <>
                <Save />
                <span>{isEditing ? "Bijwerken" : "Toevoegen"}</span>
              </>
            )}
          </button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
