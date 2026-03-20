"use client";

import { useCallback, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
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
import { Loader2 } from "lucide-react";
import { createTicket } from "@/api/tickets";
import { getContacts } from "@/api/contacts";
import type { Inbox, Contact } from "@/api/types";

interface NewTicketSheetProps {
  open: boolean;
  onClose: () => void;
  defaultInboxId?: string;
  inboxes: Inbox[];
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

  // Set default inbox when opening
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

  // Search contacts with debounce
  useEffect(() => {
    if (!open) return;

    const timer = setTimeout(async () => {
      setContactsLoading(true);
      try {
        const result = await getContacts({
          search: contactSearch || undefined,
          per_page: 50,
        });
        setContacts(result.data);
      } catch {
        // Silently fail — contacts list may be empty
      } finally {
        setContactsLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [open, contactSearch]);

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

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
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
          priority: priority as
            | "low"
            | "normal"
            | "high"
            | "critical",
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
    [
      selectedInbox,
      selectedContact,
      subject,
      description,
      priority,
      queryClient,
      onClose,
    ],
  );

  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent className="new-ticket-sheet">
        <SheetHeader>
          <SheetTitle>Nieuw ticket</SheetTitle>
        </SheetHeader>
        <form onSubmit={handleSubmit} className="new-ticket-sheet__form">
          <div className="form-field">
            <Label htmlFor="inbox">Inbox *</Label>
            <Select value={selectedInbox} onValueChange={(val) => { if (val !== null) setSelectedInbox(val); }}>
              <SelectTrigger>
                <SelectValue placeholder="Selecteer een inbox" />
              </SelectTrigger>
              <SelectContent>
                {inboxes.map((inbox) => (
                  <SelectItem key={inbox.id} value={inbox.id}>
                    {inbox.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="form-field">
            <Label htmlFor="contact">Contact *</Label>
            <Input
              placeholder="Zoek contact..."
              value={contactSearch}
              onChange={(e) => setContactSearch(e.target.value)}
              className="form-field__search-input"
            />
            <Select
              value={selectedContact}
              onValueChange={(val) => { if (val !== null) handleContactSelect(val); }}
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={
                    contactsLoading ? "Laden..." : "Selecteer een contact"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {contacts.map((contact) => (
                  <SelectItem key={contact.id} value={contact.id}>
                    {contact.name} ({contact.email})
                  </SelectItem>
                ))}
                {contacts.length === 0 && !contactsLoading && (
                  <div className="select__empty-state text-muted">
                    Geen contacten gevonden
                  </div>
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="form-field">
            <Label htmlFor="subject">Onderwerp *</Label>
            <Input
              id="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Korte beschrijving van het probleem"
              required
            />
          </div>

          <div className="form-field">
            <Label htmlFor="description">Beschrijving</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Gedetailleerde beschrijving van het probleem"
              rows={6}
            />
          </div>

          <div className="form-field">
            <Label htmlFor="priority">Prioriteit</Label>
            <Select value={priority} onValueChange={(val) => { if (val !== null) { setPriority(val); setPriorityAutoSet(false); } }}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Laag</SelectItem>
                <SelectItem value="normal">Normaal</SelectItem>
                <SelectItem value="high">Hoog</SelectItem>
                <SelectItem value="critical">Kritiek</SelectItem>
              </SelectContent>
            </Select>
            {priorityAutoSet && (
              <p className="form-field__hint text-muted">
                Prioriteit overgenomen van contact
              </p>
            )}
          </div>

          <Button type="submit" disabled={loading} className="new-ticket-sheet__submit">
            {loading && <Loader2 className="icon icon--sm icon--spin" />}
            Ticket aanmaken
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
