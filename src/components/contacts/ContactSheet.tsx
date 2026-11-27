"use client";

import { useCallback, useState, type FormEvent } from "react";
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
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const PRIORITY_OPTIONS = (["low", "normal", "high", "critical"] as const).map((value) => ({
  value,
  label: PRIORITY_LABELS[value] ?? value,
}));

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

  // Reset the form when the sheet opens or the contact changes (adjusted during render)
  const [syncedSource, setSyncedSource] = useState<{ open: boolean; contact: typeof contact } | null>(null);
  if (!syncedSource || syncedSource.open !== open || syncedSource.contact !== contact) {
    setSyncedSource({ open, contact });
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
  }

  const validate = useCallback((): boolean => {
    const newErrors: FormErrors = {};
    if (!form.name.trim()) newErrors.name = "Naam is verplicht";
    if (!form.email.trim()) newErrors.email = "E-mailadres is verplicht";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) newErrors.email = "Ongeldig e-mailadres";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [form.name, form.email]);

  const handleMutationError = useCallback((err: AxiosError<ApiError>) => {
    if (err.response?.status === 422 && err.response.data?.errors) {
      const mapped: FormErrors = {};
      const apiErrors = err.response.data.errors;
      if (apiErrors.name) mapped.name = apiErrors.name[0];
      if (apiErrors.email) mapped.email = apiErrors.email[0];
      setErrors(mapped);
      if (Object.keys(mapped).length > 0) return;
    }
    toast.error(err.response?.data?.message ?? "Opslaan mislukt");
  }, []);

  const createMutation = useMutation({
    mutationFn: createContact,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["contacts"] }); toast.success("Contact aangemaakt"); onOpenChange(false); },
    onError: handleMutationError,
  });

  const updateMutation = useMutation({
    mutationFn: (data: { id: string; payload: Partial<ContactInput> }) => updateContact(data.id, data.payload),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["contacts"] }); toast.success("Contact bijgewerkt"); onOpenChange(false); },
    onError: handleMutationError,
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
            {isEditing ? "Wijzigingen gelden ook voor lopende tickets van dit contact." : "Voeg iemand toe die bij je organisatie aanklopt."}
          </p>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="contact-sheet__form">
          <div className="contact-sheet__field">
            <label htmlFor="contact-name" className="contact-sheet__label">Naam</label>
            <input
              id="contact-name"
              type="text"
              autoComplete="name"
              className="contact-sheet__input"
              value={form.name}
              onChange={(e) => handleFieldChange("name", e.target.value)}
              placeholder="Volledige naam"
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "error-contact-name" : undefined}
            />
            {errors.name && <p id="error-contact-name" role="alert" className="contact-sheet__error">{errors.name}</p>}
          </div>

          <div className="contact-sheet__field">
            <label htmlFor="contact-email" className="contact-sheet__label">E-mailadres</label>
            <input
              id="contact-email"
              type="email"
              autoComplete="email"
              className="contact-sheet__input"
              value={form.email}
              onChange={(e) => handleFieldChange("email", e.target.value)}
              placeholder="naam@bedrijf.nl"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "error-contact-email" : undefined}
            />
            {errors.email && <p id="error-contact-email" role="alert" className="contact-sheet__error">{errors.email}</p>}
          </div>

          <div className="contact-sheet__field">
            <label htmlFor="contact-phone" className="contact-sheet__label">Telefoon <span className="contact-sheet__optional">(optioneel)</span></label>
            <input
              id="contact-phone"
              type="tel"
              autoComplete="tel"
              className="contact-sheet__input"
              value={form.phone}
              onChange={(e) => handleFieldChange("phone", e.target.value)}
              placeholder="06 12 34 56 78"
            />
          </div>

          <div className="contact-sheet__field">
            <label htmlFor="contact-company-name" className="contact-sheet__label">Bedrijf <span className="contact-sheet__optional">(optioneel)</span></label>
            <input
              id="contact-company-name"
              type="text"
              autoComplete="organization"
              className="contact-sheet__input"
              value={form.company_name}
              onChange={(e) => handleFieldChange("company_name", e.target.value)}
              placeholder="Bedrijfsnaam"
            />
          </div>

          <div className="contact-sheet__field">
            <label htmlFor="contact-function-title" className="contact-sheet__label">Functie <span className="contact-sheet__optional">(optioneel)</span></label>
            <input
              id="contact-function-title"
              type="text"
              autoComplete="organization-title"
              className="contact-sheet__input"
              value={form.function_title}
              onChange={(e) => handleFieldChange("function_title", e.target.value)}
              placeholder="Bijvoorbeeld projectleider"
            />
          </div>

          {/* Default priority: four options fit as one row of radio buttons */}
          <fieldset className="contact-sheet__field contact-sheet__fieldset">
            <legend className="contact-sheet__label">Standaard prioriteit voor nieuwe tickets</legend>
            <div className="contact-sheet__segments">
              {PRIORITY_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className={cn("contact-sheet__segment", form.priority === option.value && "contact-sheet__segment--active")}
                >
                  <input
                    type="radio"
                    name="contact-priority"
                    value={option.value}
                    checked={form.priority === option.value}
                    onChange={() => handleFieldChange("priority", option.value)}
                    className="contact-sheet__segment-input"
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>

          <label htmlFor="contact-flagged" className="contact-sheet__flag">
            <span className="contact-sheet__flag-text">
              <span className="contact-sheet__flag-label">Contact blokkeren</span>
              <span className="contact-sheet__flag-desc">Nieuwe e-mails van dit adres maken geen ticket meer aan.</span>
            </span>
            <input
              type="checkbox"
              role="switch"
              id="contact-flagged"
              className="contact-sheet__checkbox"
              checked={form.is_flagged}
              onChange={(e) => handleFieldChange("is_flagged", e.target.checked)}
            />
          </label>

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
                <span>{isEditing ? "Wijzigingen opslaan" : "Contact toevoegen"}</span>
              </>
            )}
          </button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
