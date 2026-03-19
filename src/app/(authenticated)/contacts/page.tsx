"use client";

import { useCallback, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ChevronLeft,
  ChevronRight,
  Flag,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";

import { deleteContact, getContacts } from "@/api/contacts";
import type { Contact } from "@/api/types";
import { ContactDialog } from "@/components/contacts/ContactDialog";
import { PriorityBadge } from "@/components/tickets/PriorityBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useOrganization } from "@/contexts/OrganizationContext";

export default function ContactsPage() {
  const { currentOrganization } = useOrganization();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [showFlagged, setShowFlagged] = useState(false);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingContact, setDeletingContact] = useState<Contact | null>(null);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Reset page when filter changes
  useEffect(() => {
    setPage(1);
  }, [showFlagged]);

  const { data, isLoading, error: contactsError } = useQuery({
    queryKey: [
      "contacts",
      currentOrganization?.id,
      debouncedSearch,
      showFlagged,
      page,
    ],
    queryFn: () =>
      getContacts({
        search: debouncedSearch || undefined,
        is_flagged: showFlagged || undefined,
        page,
        per_page: 25,
      }),
    enabled: !!currentOrganization,
    placeholderData: (prev) => prev,
  });

  // Show error toast on query failure
  useEffect(() => {
    if (contactsError) {
      toast.error("Fout bij laden van contacten");
    }
  }, [contactsError]);

  const contacts = data?.data ?? [];
  const meta = data?.meta;

  const deleteMutation = useMutation({
    mutationFn: deleteContact,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      toast.success("Contact verwijderd");
      setConfirmDeleteOpen(false);
      setDeletingContact(null);
    },
    onError: () => {
      toast.error("Verwijderen mislukt");
    },
  });

  const handleNewContact = useCallback(() => {
    setEditingContact(null);
    setDialogOpen(true);
  }, []);

  const handleEdit = useCallback((contact: Contact) => {
    setEditingContact(contact);
    setDialogOpen(true);
  }, []);

  const handleDeleteClick = useCallback((contact: Contact) => {
    setDeletingContact(contact);
    setConfirmDeleteOpen(true);
  }, []);

  const handleDeleteConfirm = useCallback(() => {
    if (deletingContact) {
      deleteMutation.mutate(deletingContact.id);
    }
  }, [deletingContact, deleteMutation]);

  const handleDeleteOpenChange = useCallback((open: boolean) => {
    setConfirmDeleteOpen(open);
    if (!open) {
      setDeletingContact(null);
    }
  }, []);

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setSearch(e.target.value);
    },
    [],
  );

  const handleToggleFlagged = useCallback(() => {
    setShowFlagged((prev) => !prev);
  }, []);

  const handlePrevPage = useCallback(() => {
    setPage((p) => Math.max(1, p - 1));
  }, []);

  const handleNextPage = useCallback(() => {
    if (meta && page < meta.last_page) {
      setPage((p) => p + 1);
    }
  }, [meta, page]);

  if (!currentOrganization) {
    return (
      <div className="center" style={{ padding: "3rem 0" }}>
        <p className="text-muted">Laden...</p>
      </div>
    );
  }

  return (
    <div className="page">
      <main className="page__content">
        {/* Header */}
        <div className="page__header row row--between">
          <div className="row" style={{ gap: "0.75rem" }}>
            <Users className="contacts__header-icon" style={{ height: "2rem", width: "2rem", color: "var(--color-primary)" }} />
            <div>
              <h2 className="page__title">Contacten</h2>
              <p className="page__description">
                Beheer uw relaties en contactpersonen
              </p>
            </div>
          </div>
          <Button onClick={handleNewContact}>
            <Plus style={{ marginRight: "0.375rem", height: "1rem", width: "1rem" }} />
            Nieuw contact
          </Button>
        </div>

        {/* Filters */}
        <div className="row" style={{ marginBottom: "1.5rem", gap: "0.75rem" }}>
          <div className="contacts__search-wrapper">
            <Search className="contacts__search-icon" />
            <Input
              value={search}
              onChange={handleSearchChange}
              placeholder="Zoeken op naam, e-mail of bedrijf..."
              className="contacts__search-input"
              aria-label="Contacten zoeken"
            />
          </div>
          <Button
            variant={showFlagged ? "default" : "outline"}
            onClick={handleToggleFlagged}
            size="default"
          >
            <Flag style={{ marginRight: "0.375rem", height: "1rem", width: "1rem" }} />
            {showFlagged ? "Alle contacten" : "Geblokkeerd"}
          </Button>
        </div>

        {/* Table */}
        {isLoading ? (
          <ContactTableSkeleton />
        ) : contacts.length === 0 ? (
          <div className="center" style={{ flexDirection: "column", padding: "4rem 0", textAlign: "center" }}>
            <Users style={{ marginBottom: "1rem", height: "3rem", width: "3rem", color: "var(--color-muted-foreground)" }} />
            <h3 className="heading-4" style={{ marginBottom: "0.5rem" }}>
              Geen contacten gevonden
            </h3>
            <p className="text-muted text-caption">
              {debouncedSearch || showFlagged
                ? "Probeer andere zoekwoorden of filters."
                : "Voeg een nieuw contact toe om te beginnen."}
            </p>
          </div>
        ) : (
          <div className="contacts__table-wrapper">
            <table className="contacts__table">
              <thead>
                <tr className="contacts__table-header-row">
                  <th scope="col" className="contacts__table-th">
                    Naam
                  </th>
                  <th scope="col" className="contacts__table-th">
                    E-mail
                  </th>
                  <th scope="col" className="contacts__table-th contacts__table-th--md">
                    Telefoon
                  </th>
                  <th scope="col" className="contacts__table-th contacts__table-th--lg">
                    Bedrijf
                  </th>
                  <th scope="col" className="contacts__table-th contacts__table-th--sm">
                    Prioriteit
                  </th>
                  <th scope="col" className="contacts__table-th contacts__table-th--right">
                    Acties
                  </th>
                </tr>
              </thead>
              <tbody>
                {contacts.map((contact) => (
                  <ContactRow
                    key={contact.id}
                    contact={contact}
                    onEdit={handleEdit}
                    onDelete={handleDeleteClick}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {meta && meta.last_page > 1 && (
          <div className="row row--between" style={{ marginTop: "1rem" }}>
            <p className="text-muted text-caption">
              {meta.total} contacten — pagina {meta.current_page} van{" "}
              {meta.last_page}
            </p>
            <div className="row" style={{ gap: "0.5rem" }}>
              <Button
                variant="outline"
                size="default"
                onClick={handlePrevPage}
                disabled={page <= 1}
              >
                <ChevronLeft style={{ marginRight: "0.25rem", height: "1rem", width: "1rem" }} />
                Vorige
              </Button>
              <Button
                variant="outline"
                size="default"
                onClick={handleNextPage}
                disabled={page >= meta.last_page}
              >
                Volgende
                <ChevronRight style={{ marginLeft: "0.25rem", height: "1rem", width: "1rem" }} />
              </Button>
            </div>
          </div>
        )}
      </main>

      {/* Contact create/edit dialog */}
      <ContactDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        contact={editingContact}
      />

      {/* Delete confirmation dialog */}
      <Dialog open={confirmDeleteOpen} onOpenChange={handleDeleteOpenChange}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Contact verwijderen</DialogTitle>
            <DialogDescription>
              Weet u zeker dat u{" "}
              <span style={{ fontWeight: 500, color: "var(--color-foreground)" }}>
                {deletingContact?.name ?? deletingContact?.email}
              </span>{" "}
              wilt verwijderen? Deze actie kan niet ongedaan worden gemaakt.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => handleDeleteOpenChange(false)}
            >
              Annuleren
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteConfirm}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Verwijderen..." : "Verwijderen"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ContactRow({
  contact,
  onEdit,
  onDelete,
}: {
  contact: Contact;
  onEdit: (contact: Contact) => void;
  onDelete: (contact: Contact) => void;
}) {
  const handleEdit = useCallback(() => onEdit(contact), [contact, onEdit]);
  const handleDelete = useCallback(
    () => onDelete(contact),
    [contact, onDelete],
  );

  return (
    <tr className="contacts__table-row">
      <td className="contacts__table-td">
        <div className="row" style={{ gap: "0.5rem" }}>
          <div>
            <p style={{ fontWeight: 500 }}>
              {contact.name ?? "—"}
            </p>
            {contact.is_flagged && (
              <Badge
                variant="outline"
                className="contacts__flagged-badge"
              >
                <Flag style={{ marginRight: "0.25rem", height: "0.75rem", width: "0.75rem" }} />
                Geblokkeerd
              </Badge>
            )}
          </div>
        </div>
      </td>
      <td className="contacts__table-td text-muted text-caption">
        {contact.email}
      </td>
      <td className="contacts__table-td contacts__table-td--md text-muted text-caption">
        {contact.phone ?? "—"}
      </td>
      <td className="contacts__table-td contacts__table-td--lg text-muted text-caption">
        {contact.company_name ?? "—"}
      </td>
      <td className="contacts__table-td contacts__table-td--sm">
        {contact.priority ? (
          <PriorityBadge
            priority={contact.priority as "low" | "normal" | "high" | "critical"}
          />
        ) : (
          <span className="text-muted text-caption">—</span>
        )}
      </td>
      <td className="contacts__table-td">
        <div className="row" style={{ justifyContent: "flex-end", gap: "0.25rem" }}>
          {contact.trello_board_id && (
            <span
              title={contact.trello_board_name ?? "Trello"}
              className="contacts__trello-icon text-muted"
            >
              <svg
                style={{ height: "1rem", width: "1rem" }}
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <rect x="1" y="1" width="22" height="22" rx="3" ry="3" fill="none" stroke="currentColor" strokeWidth="2" />
                <rect x="4.5" y="4.5" width="6" height="13" rx="1.5" />
                <rect x="13.5" y="4.5" width="6" height="9" rx="1.5" />
              </svg>
            </span>
          )}
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={handleEdit}
            aria-label={`${contact.name ?? contact.email} bewerken`}
          >
            <Pencil style={{ height: "1rem", width: "1rem" }} />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={handleDelete}
            aria-label={`${contact.name ?? contact.email} verwijderen`}
          >
            <Trash2 style={{ height: "1rem", width: "1rem", color: "var(--color-destructive)" }} />
          </Button>
        </div>
      </td>
    </tr>
  );
}

function ContactTableSkeleton() {
  return (
    <div className="contacts__table-wrapper">
      <table className="contacts__table">
        <thead>
          <tr className="contacts__table-header-row">
            <th scope="col" className="contacts__table-th">
              Naam
            </th>
            <th scope="col" className="contacts__table-th">
              E-mail
            </th>
            <th scope="col" className="contacts__table-th contacts__table-th--md">
              Telefoon
            </th>
            <th scope="col" className="contacts__table-th contacts__table-th--lg">
              Bedrijf
            </th>
            <th scope="col" className="contacts__table-th contacts__table-th--sm">
              Prioriteit
            </th>
            <th scope="col" className="contacts__table-th contacts__table-th--right">
              Acties
            </th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 5 }).map((_, i) => (
            <tr key={i} className="contacts__table-row">
              <td className="contacts__table-td">
                <div className="contacts__skeleton-cell" style={{ height: "1rem", width: "8rem" }} />
              </td>
              <td className="contacts__table-td">
                <div className="contacts__skeleton-cell" style={{ height: "1rem", width: "10rem" }} />
              </td>
              <td className="contacts__table-td contacts__table-td--md">
                <div className="contacts__skeleton-cell" style={{ height: "1rem", width: "6rem" }} />
              </td>
              <td className="contacts__table-td contacts__table-td--lg">
                <div className="contacts__skeleton-cell" style={{ height: "1rem", width: "7rem" }} />
              </td>
              <td className="contacts__table-td contacts__table-td--sm">
                <div className="contacts__skeleton-cell" style={{ height: "1.25rem", width: "4rem" }} />
              </td>
              <td className="contacts__table-td">
                <div className="row" style={{ justifyContent: "flex-end", gap: "0.25rem" }}>
                  <div className="contacts__skeleton-cell" style={{ height: "1.75rem", width: "1.75rem" }} />
                  <div className="contacts__skeleton-cell" style={{ height: "1.75rem", width: "1.75rem" }} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
