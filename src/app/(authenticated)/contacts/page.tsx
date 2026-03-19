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
      <div className="flex items-center justify-center py-12">
        <p className="text-muted-foreground">Laden...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Users className="h-8 w-8 text-primary" />
            <div>
              <h2 className="text-3xl font-bold">Contacten</h2>
              <p className="text-sm text-muted-foreground">
                Beheer uw relaties en contactpersonen
              </p>
            </div>
          </div>
          <Button onClick={handleNewContact}>
            <Plus className="mr-1.5 h-4 w-4" />
            Nieuw contact
          </Button>
        </div>

        {/* Filters */}
        <div className="mb-6 flex items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={handleSearchChange}
              placeholder="Zoeken op naam, e-mail of bedrijf..."
              className="pl-9"
              aria-label="Contacten zoeken"
            />
          </div>
          <Button
            variant={showFlagged ? "default" : "outline"}
            onClick={handleToggleFlagged}
            size="default"
          >
            <Flag className="mr-1.5 h-4 w-4" />
            {showFlagged ? "Alle contacten" : "Geblokkeerd"}
          </Button>
        </div>

        {/* Table */}
        {isLoading ? (
          <ContactTableSkeleton />
        ) : contacts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Users className="mb-4 h-12 w-12 text-muted-foreground" />
            <h3 className="mb-2 text-lg font-semibold">
              Geen contacten gevonden
            </h3>
            <p className="text-sm text-muted-foreground">
              {debouncedSearch || showFlagged
                ? "Probeer andere zoekwoorden of filters."
                : "Voeg een nieuw contact toe om te beginnen."}
            </p>
          </div>
        ) : (
          <div className="rounded-lg border">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th scope="col" className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
                    Naam
                  </th>
                  <th scope="col" className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
                    E-mail
                  </th>
                  <th scope="col" className="hidden px-4 py-3 text-left text-sm font-medium text-muted-foreground md:table-cell">
                    Telefoon
                  </th>
                  <th scope="col" className="hidden px-4 py-3 text-left text-sm font-medium text-muted-foreground lg:table-cell">
                    Bedrijf
                  </th>
                  <th scope="col" className="hidden px-4 py-3 text-left text-sm font-medium text-muted-foreground sm:table-cell">
                    Prioriteit
                  </th>
                  <th scope="col" className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">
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
          <div className="mt-4 flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {meta.total} contacten — pagina {meta.current_page} van{" "}
              {meta.last_page}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="default"
                onClick={handlePrevPage}
                disabled={page <= 1}
              >
                <ChevronLeft className="mr-1 h-4 w-4" />
                Vorige
              </Button>
              <Button
                variant="outline"
                size="default"
                onClick={handleNextPage}
                disabled={page >= meta.last_page}
              >
                Volgende
                <ChevronRight className="ml-1 h-4 w-4" />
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
              <span className="font-medium text-foreground">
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
    <tr className="border-b last:border-b-0 hover:bg-muted/30 transition-colors">
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <div>
            <p className="font-medium">
              {contact.name ?? "—"}
            </p>
            {contact.is_flagged && (
              <Badge
                variant="outline"
                className="mt-0.5 bg-destructive/10 text-destructive border-destructive/20 text-xs"
              >
                <Flag className="mr-1 h-3 w-3" />
                Geblokkeerd
              </Badge>
            )}
          </div>
        </div>
      </td>
      <td className="px-4 py-3 text-sm text-muted-foreground">
        {contact.email}
      </td>
      <td className="hidden px-4 py-3 text-sm text-muted-foreground md:table-cell">
        {contact.phone ?? "—"}
      </td>
      <td className="hidden px-4 py-3 text-sm text-muted-foreground lg:table-cell">
        {contact.company_name ?? "—"}
      </td>
      <td className="hidden px-4 py-3 sm:table-cell">
        {contact.priority ? (
          <PriorityBadge
            priority={contact.priority as "low" | "normal" | "high" | "critical"}
          />
        ) : (
          <span className="text-sm text-muted-foreground">—</span>
        )}
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center justify-end gap-1">
          {contact.trello_board_id && (
            <span
              title={contact.trello_board_name ?? "Trello"}
              className="inline-flex items-center text-muted-foreground"
            >
              <svg
                className="h-4 w-4"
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
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={handleDelete}
            aria-label={`${contact.name ?? contact.email} verwijderen`}
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      </td>
    </tr>
  );
}

function ContactTableSkeleton() {
  return (
    <div className="rounded-lg border">
      <table className="w-full">
        <thead>
          <tr className="border-b bg-muted/50">
            <th scope="col" className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
              Naam
            </th>
            <th scope="col" className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
              E-mail
            </th>
            <th scope="col" className="hidden px-4 py-3 text-left text-sm font-medium text-muted-foreground md:table-cell">
              Telefoon
            </th>
            <th scope="col" className="hidden px-4 py-3 text-left text-sm font-medium text-muted-foreground lg:table-cell">
              Bedrijf
            </th>
            <th scope="col" className="hidden px-4 py-3 text-left text-sm font-medium text-muted-foreground sm:table-cell">
              Prioriteit
            </th>
            <th scope="col" className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">
              Acties
            </th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 5 }).map((_, i) => (
            <tr key={i} className="border-b last:border-b-0">
              <td className="px-4 py-3">
                <div className="h-4 w-32 animate-pulse rounded bg-muted" />
              </td>
              <td className="px-4 py-3">
                <div className="h-4 w-40 animate-pulse rounded bg-muted" />
              </td>
              <td className="hidden px-4 py-3 md:table-cell">
                <div className="h-4 w-24 animate-pulse rounded bg-muted" />
              </td>
              <td className="hidden px-4 py-3 lg:table-cell">
                <div className="h-4 w-28 animate-pulse rounded bg-muted" />
              </td>
              <td className="hidden px-4 py-3 sm:table-cell">
                <div className="h-5 w-16 animate-pulse rounded bg-muted" />
              </td>
              <td className="px-4 py-3">
                <div className="flex justify-end gap-1">
                  <div className="h-7 w-7 animate-pulse rounded bg-muted" />
                  <div className="h-7 w-7 animate-pulse rounded bg-muted" />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
