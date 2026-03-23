"use client";

import { useCallback, useEffect, useState, type ChangeEvent, type MouseEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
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
import { ContactSheet } from "@/components/contacts/ContactSheet";
import { PriorityBadge } from "@/components/tickets/PriorityBadge";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useOrganization } from "@/contexts/OrganizationContext";
import { cn } from "@/lib/utils";

export default function ContactsPage() {
  const { currentOrganization } = useOrganization();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();

  const initialSearch = searchParams.get("search") ?? "";
  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [page, setPage] = useState(1);
  const [showFlagged, setShowFlagged] = useState(false);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingContact, setDeletingContact] = useState<Contact | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => { setDebouncedSearch(search); setPage(1); }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => { setPage(1); }, [showFlagged]);

  const { data, isLoading, error: contactsError } = useQuery({
    queryKey: ["contacts", currentOrganization?.id, debouncedSearch, showFlagged, page],
    queryFn: () => getContacts({
      search: debouncedSearch || undefined,
      is_flagged: showFlagged || undefined,
      page,
      per_page: 25,
    }),
    enabled: !!currentOrganization,
    placeholderData: (prev) => prev,
  });

  useEffect(() => { if (contactsError) toast.error("Fout bij laden van contacten"); }, [contactsError]);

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
    onError: () => { toast.error("Verwijderen mislukt"); },
  });

  const handleNewContact = useCallback(() => { setEditingContact(null); setSheetOpen(true); }, []);
  const handleEdit = useCallback((contact: Contact) => { setEditingContact(contact); setSheetOpen(true); }, []);
  const handleDeleteClick = useCallback((contact: Contact) => { setDeletingContact(contact); setConfirmDeleteOpen(true); }, []);
  const handleDeleteConfirm = useCallback(() => { if (deletingContact) deleteMutation.mutate(deletingContact.id); }, [deletingContact, deleteMutation]);
  const handleDeleteDialogChange = useCallback((open: boolean) => { setConfirmDeleteOpen(open); if (!open) setDeletingContact(null); }, []);
  const handleCancelDelete = useCallback(() => { setConfirmDeleteOpen(false); }, []);
  const handleSearchChange = useCallback((e: ChangeEvent<HTMLInputElement>) => { setSearch(e.target.value); }, []);
  const handleToggleFlagged = useCallback(() => { setShowFlagged((prev) => !prev); }, []);
  const handlePrevPage = useCallback(() => { setPage((p) => Math.max(1, p - 1)); }, []);
  const handleNextPage = useCallback(() => { setPage((p) => p + 1); }, []);

  if (!currentOrganization) {
    return <div className="contacts-page__loading"><p>Laden...</p></div>;
  }

  return (
    <div className="contacts-page">
      {/* Header */}
      <div className="contacts-page__header">
        <div>
          <h1 className="contacts-page__title">Contacts</h1>
          <p className="contacts-page__subtitle">Beheer uw relaties en contactpersonen</p>
        </div>
        <div className="contacts-page__header-actions">
          <div className="contacts-page__search">
            <Search className="contacts-page__search-icon" />
            <input
              type="text"
              className="contacts-page__search-input"
              value={search}
              onChange={handleSearchChange}
              placeholder="Zoeken op naam, e-mail of bedrijf..."
            />
          </div>
          <button
            className={cn("contacts-page__filter-btn", showFlagged && "contacts-page__filter-btn--active")}
            onClick={handleToggleFlagged}
          >
            <Flag />
            <span>{showFlagged ? "Alle" : "Geblokkeerd"}</span>
          </button>
          <button className="contacts-page__cta" onClick={handleNewContact}>
            <Plus />
            <span>Nieuw contact</span>
          </button>
        </div>
      </div>

      {/* Table Container */}
      <div className="contacts-page__table-container">
        {isLoading ? (
          <ContactTableSkeleton />
        ) : contacts.length === 0 ? (
          <div className="contacts-page__empty">
            <Users className="contacts-page__empty-icon" />
            <h3 className="contacts-page__empty-title">Geen contacten gevonden</h3>
            <p className="contacts-page__empty-text">
              {debouncedSearch || showFlagged
                ? "Probeer andere zoekwoorden of filters."
                : "Voeg een nieuw contact toe om te beginnen."}
            </p>
          </div>
        ) : (
          <div className="contacts-table__scroll">
            <table className="contacts-table">
              <thead>
                <tr className="contacts-table__head-row">
                  <th className="contacts-table__th">Naam</th>
                  <th className="contacts-table__th">E-mail</th>
                  <th className="contacts-table__th contacts-table__th--md">Telefoon</th>
                  <th className="contacts-table__th contacts-table__th--lg">Bedrijf</th>
                  <th className="contacts-table__th contacts-table__th--sm">Prioriteit</th>
                  <th className="contacts-table__th contacts-table__th--right">Acties</th>
                </tr>
              </thead>
              <tbody>
                {contacts.map((contact) => (
                  <ContactRow key={contact.id} contact={contact} onEdit={handleEdit} onDelete={handleDeleteClick} />
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {meta && meta.last_page > 1 && (
          <div className="contacts-page__pagination">
            <span className="contacts-page__pagination-info">
              Toont <strong>{(meta.current_page - 1) * 25 + 1}-{Math.min(meta.current_page * 25, meta.total)}</strong> van <strong>{meta.total}</strong> contacten
            </span>
            <div className="contacts-page__pagination-controls">
              <button className="contacts-page__page-btn" disabled={page <= 1} onClick={handlePrevPage}>
                <ChevronLeft />
              </button>
              {Array.from({ length: Math.min(meta.last_page, 5) }, (_, i) => {
                const pageNum = i + 1;
                return (
                  <PageButton key={pageNum} pageNum={pageNum} isActive={meta.current_page === pageNum} onSetPage={setPage} />
                );
              })}
              {meta.last_page > 5 && (
                <>
                  <span className="contacts-page__page-ellipsis">...</span>
                  <PageButton pageNum={meta.last_page} isActive={false} onSetPage={setPage} />
                </>
              )}
              <button className="contacts-page__page-btn" disabled={page >= meta.last_page} onClick={handleNextPage}>
                <ChevronRight />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Contact create/edit sheet */}
      <ContactSheet open={sheetOpen} onOpenChange={setSheetOpen} contact={editingContact} />

      {/* Delete confirmation dialog */}
      <Dialog open={confirmDeleteOpen} onOpenChange={handleDeleteDialogChange}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Contact verwijderen</DialogTitle>
            <DialogDescription>
              Weet u zeker dat u <strong>{deletingContact?.name ?? deletingContact?.email}</strong> wilt verwijderen? Deze actie kan niet ongedaan worden gemaakt.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={handleCancelDelete}>Annuleren</Button>
            <Button variant="destructive" onClick={handleDeleteConfirm} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending ? "Verwijderen..." : "Verwijderen"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PageButton({ pageNum, isActive, onSetPage }: { pageNum: number; isActive: boolean; onSetPage: (p: number) => void }) {
  const handleClick = useCallback(() => { onSetPage(pageNum); }, [onSetPage, pageNum]);
  return (
    <button className={cn("contacts-page__page-num", isActive && "contacts-page__page-num--active")} onClick={handleClick}>
      {pageNum}
    </button>
  );
}

function ContactRow({ contact, onEdit, onDelete }: { contact: Contact; onEdit: (c: Contact) => void; onDelete: (c: Contact) => void }) {
  const handleRowClick = useCallback(() => { onEdit(contact); }, [onEdit, contact]);
  const handleEditClick = useCallback((e: MouseEvent) => { e.stopPropagation(); onEdit(contact); }, [onEdit, contact]);
  const handleDeleteClick = useCallback((e: MouseEvent) => { e.stopPropagation(); onDelete(contact); }, [onDelete, contact]);

  return (
    <tr className="contacts-row" onClick={handleRowClick}>
      <td className="contacts-row__cell contacts-row__cell--name">
        <span className="contacts-row__name">{contact.name ?? "—"}</span>
        {contact.is_flagged && (
          <span className="contacts-row__flagged">
            <Flag /> Geblokkeerd
          </span>
        )}
      </td>
      <td className="contacts-row__cell">
        <span className="contacts-row__email">{contact.email}</span>
      </td>
      <td className="contacts-row__cell contacts-row__cell--md">
        <span className="contacts-row__secondary">{contact.phone ?? "—"}</span>
      </td>
      <td className="contacts-row__cell contacts-row__cell--lg">
        <span className="contacts-row__secondary">{contact.company_name ?? "—"}</span>
      </td>
      <td className="contacts-row__cell contacts-row__cell--sm">
        {contact.priority ? (
          <PriorityBadge priority={contact.priority as "low" | "normal" | "high" | "critical"} />
        ) : (
          <span className="contacts-row__secondary">—</span>
        )}
      </td>
      <td className="contacts-row__cell contacts-row__cell--actions">
        <button className="contacts-row__action" onClick={handleEditClick} aria-label="Bewerken">
          <Pencil />
        </button>
        <button className="contacts-row__action contacts-row__action--danger" onClick={handleDeleteClick} aria-label="Verwijderen">
          <Trash2 />
        </button>
      </td>
    </tr>
  );
}

function ContactTableSkeleton() {
  return (
    <div className="contacts-table__scroll">
      <table className="contacts-table">
        <thead>
          <tr className="contacts-table__head-row">
            <th className="contacts-table__th">Naam</th>
            <th className="contacts-table__th">E-mail</th>
            <th className="contacts-table__th contacts-table__th--md">Telefoon</th>
            <th className="contacts-table__th contacts-table__th--lg">Bedrijf</th>
            <th className="contacts-table__th contacts-table__th--sm">Prioriteit</th>
            <th className="contacts-table__th contacts-table__th--right">Acties</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 5 }).map((_, i) => (
            <tr key={i} className="contacts-row contacts-row--skeleton">
              <td className="contacts-row__cell"><div className="contacts-row__skel contacts-row__skel--name" /></td>
              <td className="contacts-row__cell"><div className="contacts-row__skel contacts-row__skel--email" /></td>
              <td className="contacts-row__cell contacts-row__cell--md"><div className="contacts-row__skel contacts-row__skel--phone" /></td>
              <td className="contacts-row__cell contacts-row__cell--lg"><div className="contacts-row__skel contacts-row__skel--company" /></td>
              <td className="contacts-row__cell contacts-row__cell--sm"><div className="contacts-row__skel contacts-row__skel--priority" /></td>
              <td className="contacts-row__cell"><div className="contacts-row__skel contacts-row__skel--actions" /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
