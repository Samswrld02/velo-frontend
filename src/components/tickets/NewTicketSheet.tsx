"use client";

import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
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
import { Loader2, Inbox, User, FileText, AlignLeft, AlertTriangle, Send } from "lucide-react";
import { PRIORITY_LABELS } from "@/lib/labels";
import { createTicket } from "@/api/tickets";
import { getContacts } from "@/api/contacts";
import type { Inbox as InboxType, Contact } from "@/api/types";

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
  const [selectedContact, setSelectedContact] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("normal");
  const [loading, setLoading] = useState(false);
  const [priorityAutoSet, setPriorityAutoSet] = useState(false);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [contactSearch, setContactSearch] = useState("");
  const [contactsLoading, setContactsLoading] = useState(false);

  useEffect(() => {
    if (open) {
      const inboxId = defaultInboxId && defaultInboxId !== "all" ? defaultInboxId : inboxes[0]?.id ?? "";
      setSelectedInbox(inboxId);
      setSelectedContact("");
      setSubject("");
      setDescription("");
      setPriority("normal");
      setPriorityAutoSet(false);
    }
  }, [open, defaultInboxId, inboxes]);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(async () => {
      setContactsLoading(true);
      try {
        const result = await getContacts({ search: contactSearch || undefined, per_page: 50 });
        setContacts(result.data);
      } catch { /* silently fail */ } finally { setContactsLoading(false); }
    }, 300);
    return () => clearTimeout(timer);
  }, [open, contactSearch]);

  const handleSubjectChange = useCallback((e: ChangeEvent<HTMLInputElement>) => { setSubject(e.target.value); }, []);
  const handleDescriptionChange = useCallback((e: ChangeEvent<HTMLTextAreaElement>) => { setDescription(e.target.value); }, []);
  const handleContactSearchChange = useCallback((e: ChangeEvent<HTMLInputElement>) => { setContactSearch(e.target.value); }, []);

  const handleContactSelect = useCallback(
    (contactId: string) => {
      setSelectedContact(contactId);
      const contact = contacts.find((c) => c.id === contactId);
      const validPriorities = ["low", "normal", "high", "critical"];
      if (contact?.priority && validPriorities.includes(contact.priority)) {
        setPriority(contact.priority);
        setPriorityAutoSet(true);
      } else {
        setPriorityAutoSet(false);
      }
    },
    [contacts],
  );

  const handleOpenChange = useCallback(
    (isOpen: boolean) => {
      if (!isOpen) onClose();
    },
    [onClose],
  );

  const handleInboxChange = useCallback(
    (val: string | null) => {
      if (val) setSelectedInbox(val);
    },
    [],
  );

  const handleContactValueChange = useCallback(
    (val: string | null) => {
      if (val) handleContactSelect(val);
    },
    [handleContactSelect],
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
      if (!selectedInbox || !selectedContact || !subject.trim()) {
        toast.error("Vul alle verplichte velden in.");
        return;
      }
      setLoading(true);
      try {
        await createTicket({
          inbox_id: selectedInbox,
          requester_id: selectedContact,
          subject: subject.trim(),
          description: description.trim() || undefined,
          priority: priority as "low" | "normal" | "high" | "critical",
          type: "incident",
          channel: "portal",
        });
        queryClient.invalidateQueries({ queryKey: ["tickets"] });
        queryClient.invalidateQueries({ queryKey: ["open-ticket-counts"] });
        toast.success("Ticket aangemaakt");
        onClose();
      } catch {
        toast.error("Aanmaken mislukt. Probeer het opnieuw.");
      } finally {
        setLoading(false);
      }
    },
    [selectedInbox, selectedContact, subject, description, priority, queryClient, onClose],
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
              <SelectTrigger className="select-trigger--full">
                <SelectValue placeholder="Selecteer een inbox">{selectedInbox ? (inboxes.find((i) => i.id === selectedInbox)?.name ?? selectedInbox) : null}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {inboxes.map((inbox) => (
                  <SelectItem key={inbox.id} value={inbox.id}>{inbox.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Contact */}
          <div className="new-ticket-sheet__field">
            <label className="new-ticket-sheet__label">
              <User className="new-ticket-sheet__label-icon" />
              Contact
            </label>
            <input
              type="text"
              className="new-ticket-sheet__input"
              placeholder="Zoek contact..."
              value={contactSearch}
              onChange={handleContactSearchChange}
            />
            <Select value={selectedContact} onValueChange={handleContactValueChange}>
              <SelectTrigger className="select-trigger--full">
                <SelectValue placeholder={contactsLoading ? "Laden..." : "Selecteer een contact"}>{selectedContact ? (contacts.find((c) => c.id === selectedContact)?.name ?? selectedContact) : null}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {contacts.map((contact) => (
                  <SelectItem key={contact.id} value={contact.id}>
                    {contact.name} ({contact.email})
                  </SelectItem>
                ))}
                {contacts.length === 0 && !contactsLoading && (
                  <div className="new-ticket-sheet__empty-contacts">Geen contacten gevonden</div>
                )}
              </SelectContent>
            </Select>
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
              required
            />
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
            />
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
