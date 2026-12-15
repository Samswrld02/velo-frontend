"use client";

import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Combobox } from "@base-ui/react/combobox";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Inbox, User, FileText, AlignLeft, AlertTriangle, Send } from "lucide-react";
import { PRIORITY_LABELS } from "@/lib/labels";
import { ALL_INBOXES_ID, getInboxFilter } from "@/lib/ticketQueue";
import { createTicket } from "@/api/tickets";
import { getContacts } from "@/api/contacts";
import type { ApiError, Inbox as InboxType, Contact } from "@/api/types";
import { AxiosError } from "axios";

type FieldErrors = Partial<Record<"inbox" | "contact" | "subject" | "description", string>>;

const VALID_PRIORITIES = ["low", "normal", "high", "critical"];

const getContactName = (contact: Contact) => contact.name ?? contact.email;
const isSameContact = (a: Contact, b: Contact) => a.id === b.id;

const API_FIELD_MAP: Record<string, keyof FieldErrors> = {
  inbox_id: "inbox",
  requester_id: "contact",
  subject: "subject",
  description: "description",
};

interface NewTicketSheetProps {
  open: boolean;
  onClose: () => void;
  defaultInboxId?: string;
  inboxes: InboxType[];
}

export function NewTicketSheet({
  open,
  onClose,
  defaultInboxId,
  inboxes,
}: NewTicketSheetProps) {
  const queryClient = useQueryClient();
  const [selectedInbox, setSelectedInbox] = useState("");
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [sendEmail, setSendEmail] = useState(false);
  const [priority, setPriority] = useState("normal");
  const [loading, setLoading] = useState(false);
  const [priorityAutoSet, setPriorityAutoSet] = useState(false);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [contactSearch, setContactSearch] = useState("");
  const [loadedSearch, setLoadedSearch] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (open) {
      const inboxId = getInboxFilter(defaultInboxId ?? ALL_INBOXES_ID) ?? inboxes[0]?.id ?? "";
      setSelectedInbox(inboxId);
      setSelectedContact(null);
      setContactSearch("");
      setSubject("");
      setDescription("");
      setSendEmail(false);
      setPriority("normal");
      setPriorityAutoSet(false);
      setErrors({});
    }
  }, [open, defaultInboxId, inboxes]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const result = await getContacts({ search: contactSearch || undefined, per_page: 50 });
        if (!cancelled) setContacts(result.data);
      } catch { /* silently fail */ } finally { if (!cancelled) setLoadedSearch(contactSearch); }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, contactSearch]);

  const handleSubjectChange = useCallback((e: ChangeEvent<HTMLInputElement>) => { setSubject(e.target.value); setErrors((prev) => ({ ...prev, subject: undefined })); }, []);
  const handleDescriptionChange = useCallback((e: ChangeEvent<HTMLTextAreaElement>) => { setDescription(e.target.value); setErrors((prev) => ({ ...prev, description: undefined })); }, []);
  const handleSendEmailChange = useCallback((checked: boolean) => { setSendEmail(checked); setErrors((prev) => ({ ...prev, description: undefined })); }, []);
  // Een keuze vult ook het zoekveld met de naam; alleen wat de gebruiker zelf typt is een zoekopdracht.
  const handleContactSearchChange = useCallback((value: string, { reason }: Combobox.Root.ChangeEventDetails) => {
    setContactSearch(reason === "input-change" ? value : "");
  }, []);

  const handleContactChange = useCallback((contact: Contact | null) => {
    setSelectedContact(contact);
    setErrors((prev) => ({ ...prev, contact: undefined }));
    if (contact?.priority && VALID_PRIORITIES.includes(contact.priority)) {
      setPriority(contact.priority);
      setPriorityAutoSet(true);
    } else {
      setPriorityAutoSet(false);
    }
  }, []);

  const handleOpenChange = useCallback(
    (isOpen: boolean) => {
      if (!isOpen) onClose();
    },
    [onClose],
  );

  const handleInboxChange = useCallback(
    (val: string | null) => {
      if (val) {
        setSelectedInbox(val);
        setErrors((prev) => ({ ...prev, inbox: undefined }));
      }
    },
    [],
  );

  const handlePriorityChange = useCallback(
    (val: string | null) => {
      if (val) {
        setPriority(val);
        setPriorityAutoSet(false);
      }
    },
    [],
  );

  const handleSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();

      const fieldErrors: FieldErrors = {};
      if (!selectedInbox) fieldErrors.inbox = "Selecteer een inbox.";
      if (!selectedContact) fieldErrors.contact = "Selecteer een contact.";
      if (!subject.trim()) fieldErrors.subject = "Vul een onderwerp in.";
      if (sendEmail && !description.trim()) fieldErrors.description = "Vul een beschrijving in, dit wordt de tekst van de e-mail.";

      if (!selectedContact || Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
        return;
      }

      setLoading(true);
      try {
        await createTicket({
          inbox_id: selectedInbox,
          requester_id: selectedContact.id,
          subject: subject.trim(),
          description: description.trim() || undefined,
          priority: priority as "low" | "normal" | "high" | "critical",
          type: "incident",
          channel: "portal",
          send_email: sendEmail,
        });
        queryClient.invalidateQueries({ queryKey: ["tickets"] });
        queryClient.invalidateQueries({ queryKey: ["open-ticket-counts"] });
        toast.success("Ticket aangemaakt");
        onClose();
      } catch (err) {
        if (err instanceof AxiosError && err.response?.status === 422) {
          const apiErrors = (err.response.data as ApiError).errors;
          if (apiErrors) {
            const mapped: FieldErrors = {};
            for (const [key, messages] of Object.entries(apiErrors)) {
              const field = API_FIELD_MAP[key];
              if (field) mapped[field] = messages[0];
            }
            setErrors(mapped);
            if (Object.keys(mapped).length > 0) return;
          }
        }
        toast.error("Aanmaken mislukt. Probeer het opnieuw.");
      } finally {
        setLoading(false);
      }
    },
    [selectedInbox, selectedContact, subject, description, sendEmail, priority, queryClient, onClose],
  );

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent className="new-ticket-sheet">
        <SheetHeader>
          <SheetTitle className="new-ticket-sheet__title">Nieuw ticket</SheetTitle>
          <p className="new-ticket-sheet__subtitle">Maak een nieuw supportticket aan</p>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="new-ticket-sheet__form">
          {/* Inbox */}
          <div className="new-ticket-sheet__field">
            <label className="new-ticket-sheet__label">
              <Inbox className="new-ticket-sheet__label-icon" />
              Inbox
            </label>
            <Select value={selectedInbox} onValueChange={handleInboxChange}>
              <SelectTrigger className="select-trigger--full" aria-invalid={!!errors.inbox} aria-describedby={errors.inbox ? "error-inbox" : undefined}>
                <SelectValue placeholder="Selecteer een inbox">{selectedInbox ? (inboxes.find((i) => i.id === selectedInbox)?.name ?? selectedInbox) : null}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {inboxes.map((inbox) => (
                  <SelectItem key={inbox.id} value={inbox.id}>{inbox.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.inbox && <p id="error-inbox" role="alert" className="new-ticket-sheet__error">{errors.inbox}</p>}
          </div>

          {/* Contact */}
          <div className="new-ticket-sheet__field">
            <label className="new-ticket-sheet__label">
              <User className="new-ticket-sheet__label-icon" />
              Contact
            </label>
            <Combobox.Root
              items={contacts}
              filter={null}
              value={selectedContact}
              onValueChange={handleContactChange}
              onInputValueChange={handleContactSearchChange}
              itemToStringLabel={getContactName}
              isItemEqualToValue={isSameContact}
            >
              <Combobox.Input
                className="new-ticket-sheet__input"
                placeholder="Zoek contact..."
                aria-label="Zoek contact op naam of e-mail"
                aria-invalid={!!errors.contact}
                aria-describedby={errors.contact ? "error-contact" : undefined}
              />
              <Combobox.Portal>
                <Combobox.Positioner sideOffset={4} style={{ zIndex: "var(--z-popover)" }}>
                  <Combobox.Popup className="select-content new-ticket-sheet__contacts">
                    <Combobox.Empty>
                      <div className="new-ticket-sheet__empty-contacts">
                        {loadedSearch === contactSearch ? "Geen contacten gevonden" : "Zoeken..."}
                      </div>
                    </Combobox.Empty>
                    <Combobox.List>
                      {(contact: Contact) => (
                        <Combobox.Item key={contact.id} value={contact} className="select-item new-ticket-sheet__contact">
                          {contact.name} ({contact.email})
                        </Combobox.Item>
                      )}
                    </Combobox.List>
                  </Combobox.Popup>
                </Combobox.Positioner>
              </Combobox.Portal>
            </Combobox.Root>
            {errors.contact && <p id="error-contact" role="alert" className="new-ticket-sheet__error">{errors.contact}</p>}
          </div>

          {/* Subject */}
          <div className="new-ticket-sheet__field">
            <label className="new-ticket-sheet__label">
              <FileText className="new-ticket-sheet__label-icon" />
              Onderwerp
            </label>
            <input
              type="text"
              className="new-ticket-sheet__input"
              value={subject}
              onChange={handleSubjectChange}
              placeholder="Korte beschrijving van het probleem"
              aria-invalid={!!errors.subject}
              aria-describedby={errors.subject ? "error-subject" : undefined}
            />
            {errors.subject && <p id="error-subject" role="alert" className="new-ticket-sheet__error">{errors.subject}</p>}
          </div>

          {/* Description */}
          <div className="new-ticket-sheet__field">
            <label className="new-ticket-sheet__label">
              <AlignLeft className="new-ticket-sheet__label-icon" />
              Beschrijving
            </label>
            <textarea
              className="new-ticket-sheet__textarea"
              value={description}
              onChange={handleDescriptionChange}
              placeholder="Gedetailleerde beschrijving van het probleem"
              rows={5}
              aria-invalid={!!errors.description}
              aria-describedby={errors.description ? "error-description" : undefined}
            />
            {errors.description && <p id="error-description" role="alert" className="new-ticket-sheet__error">{errors.description}</p>}
            <div className="new-ticket-sheet__check">
              <Checkbox id="new-ticket-send-email" checked={sendEmail} onCheckedChange={handleSendEmailChange} />
              <label htmlFor="new-ticket-send-email">Verstuur als e-mail naar contact</label>
            </div>
            {sendEmail && (
              <p className="new-ticket-sheet__hint">Het contact krijgt direct een e-mail met dit onderwerp en deze beschrijving.</p>
            )}
          </div>

          {/* Priority */}
          <div className="new-ticket-sheet__field">
            <label className="new-ticket-sheet__label">
              <AlertTriangle className="new-ticket-sheet__label-icon" />
              Prioriteit
            </label>
            <Select value={priority} onValueChange={handlePriorityChange}>
              <SelectTrigger className="select-trigger--full">
                <SelectValue>{PRIORITY_LABELS[priority] ?? priority}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Laag</SelectItem>
                <SelectItem value="normal">Normaal</SelectItem>
                <SelectItem value="high">Hoog</SelectItem>
                <SelectItem value="critical">Kritiek</SelectItem>
              </SelectContent>
            </Select>
            {priorityAutoSet && (
              <p className="new-ticket-sheet__hint">Prioriteit overgenomen van contact</p>
            )}
          </div>

          {/* Submit */}
          <button type="submit" className="new-ticket-sheet__submit" disabled={loading}>
            {loading ? (
              <Loader2 className="new-ticket-sheet__spinner" />
            ) : (
              <>
                <Send />
                <span>Ticket aanmaken</span>
              </>
            )}
          </button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
