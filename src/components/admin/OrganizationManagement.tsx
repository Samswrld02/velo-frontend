"use client";

import { useState, useCallback, useRef, useMemo, type ChangeEvent } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Upload, UserPlus, UserMinus, Search, Loader2 } from "lucide-react";
import {
  getAdminOrganizations,
  createAdminOrganization,
  updateAdminOrganization,
  deleteAdminOrganization,
  uploadAdminOrganizationLogo,
  addUserToOrganization,
  removeUserFromOrganization,
  getAdminUsers,
  getOrganizationUsers,
} from "@/api/admin";
import type { AdminOrgInput } from "@/api/admin";
import type { Organization, User } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { RichTextEditor } from "@/components/tickets/RichTextEditor";

export function OrganizationManagement() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOrg, setEditOrg] = useState<Organization | null>(null);
  const [deleteOrg, setDeleteOrg] = useState<Organization | null>(null);
  const [usersOrg, setUsersOrg] = useState<Organization | null>(null);
  const [userSearch, setUserSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [logoOrgId, setLogoOrgId] = useState<string | null>(null);

  // Create form
  const [createName, setCreateName] = useState("");
  const [createEmail, setCreateEmail] = useState("");
  const [createPhone, setCreatePhone] = useState("");
  const [createAddress, setCreateAddress] = useState("");
  const [createExternalRef, setCreateExternalRef] = useState("");
  const [createBrandColor, setCreateBrandColor] = useState("");

  // Edit form
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editExternalRef, setEditExternalRef] = useState("");
  const [editBrandColor, setEditBrandColor] = useState("");
  const [editSignatureTemplate, setEditSignatureTemplate] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "organizations", page],
    queryFn: () => getAdminOrganizations(page),
    staleTime: 60_000,
  });

  // Search users by name/email with debounced server query
  const { data: searchResults, isFetching: isSearching } = useQuery({
    queryKey: ["admin", "users", "search", debouncedSearch],
    queryFn: () => getAdminUsers(1, 25, debouncedSearch),
    staleTime: 30_000,
    enabled: usersOrg !== null && debouncedSearch.length >= 2,
  });

  // Fetch org-specific members
  const { data: orgMembers } = useQuery({
    queryKey: ["admin", "organizations", usersOrg?.id, "users"],
    queryFn: () => getOrganizationUsers(usersOrg!.id),
    staleTime: 60_000,
    enabled: usersOrg !== null,
  });

  const orgMemberIds = useMemo(
    () => new Set((orgMembers ?? []).map((u: User) => u.id)),
    [orgMembers],
  );

  const filteredSearchResults = useMemo(() => {
    if (!searchResults?.data) return [];
    return searchResults.data.filter((u) => !orgMemberIds.has(u.id));
  }, [searchResults, orgMemberIds]);

  const createMutation = useMutation({
    mutationFn: (input: AdminOrgInput) => createAdminOrganization(input),
    onSuccess: () => {
      toast.success("Organisatie aangemaakt.");
      queryClient.invalidateQueries({ queryKey: ["admin", "organizations"] });
      setCreateOpen(false);
      resetCreateForm();
    },
    onError: () => {
      toast.error("Kon organisatie niet aanmaken.");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<AdminOrgInput> }) =>
      updateAdminOrganization(id, data),
    onSuccess: () => {
      toast.success("Organisatie bijgewerkt.");
      queryClient.invalidateQueries({ queryKey: ["admin", "organizations"] });
      setEditOrg(null);
    },
    onError: () => {
      toast.error("Kon organisatie niet bijwerken.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteAdminOrganization(id),
    onSuccess: () => {
      toast.success("Organisatie verwijderd.");
      queryClient.invalidateQueries({ queryKey: ["admin", "organizations"] });
      setDeleteOrg(null);
    },
    onError: () => {
      toast.error("Kon organisatie niet verwijderen.");
    },
  });

  const logoMutation = useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) =>
      uploadAdminOrganizationLogo(id, file),
    onSuccess: () => {
      toast.success("Logo geupload.");
      queryClient.invalidateQueries({ queryKey: ["admin", "organizations"] });
    },
    onError: () => {
      toast.error("Kon logo niet uploaden.");
    },
  });

  const addUserMutation = useMutation({
    mutationFn: ({ orgId, userId }: { orgId: string; userId: string }) =>
      addUserToOrganization(orgId, userId),
    onSuccess: () => {
      toast.success("Gebruiker toegevoegd.");
      queryClient.invalidateQueries({ queryKey: ["admin", "organizations"] });
      if (usersOrg) {
        queryClient.invalidateQueries({ queryKey: ["admin", "organizations", usersOrg.id, "users"] });
      }
      setUserSearch("");
      setDebouncedSearch("");
    },
    onError: () => {
      toast.error("Kon gebruiker niet toevoegen.");
    },
  });

  const removeUserMutation = useMutation({
    mutationFn: ({ orgId, userId }: { orgId: string; userId: string }) =>
      removeUserFromOrganization(orgId, userId),
    onSuccess: () => {
      toast.success("Gebruiker verwijderd uit organisatie.");
      queryClient.invalidateQueries({ queryKey: ["admin", "organizations"] });
      if (usersOrg) {
        queryClient.invalidateQueries({ queryKey: ["admin", "organizations", usersOrg.id, "users"] });
      }
    },
    onError: () => {
      toast.error("Kon gebruiker niet verwijderen.");
    },
  });

  const resetCreateForm = useCallback(() => {
    setCreateName("");
    setCreateEmail("");
    setCreatePhone("");
    setCreateAddress("");
    setCreateExternalRef("");
    setCreateBrandColor("");
  }, []);

  const handleCreateOpen = useCallback(() => {
    resetCreateForm();
    setCreateOpen(true);
  }, [resetCreateForm]);

  const handleCreateClose = useCallback((open: boolean) => {
    setCreateOpen(open);
  }, []);

  const handleCreateSubmit = useCallback(() => {
    createMutation.mutate({
      name: createName,
      email: createEmail || null,
      phone: createPhone || null,
      address: createAddress || null,
      external_ref: createExternalRef || null,
      brand_colors: createBrandColor ? { primary: createBrandColor } : undefined,
    });
  }, [createMutation, createName, createEmail, createPhone, createAddress, createExternalRef, createBrandColor]);

  const handleEditOpen = useCallback((org: Organization) => {
    setEditName(org.name);
    setEditEmail(org.email ?? "");
    setEditPhone(org.phone ?? "");
    setEditAddress(org.address ?? "");
    setEditExternalRef(org.external_ref ?? "");
    setEditBrandColor(org.brand_colors?.primary ?? "");
    setEditSignatureTemplate(org.signature_template ?? "");
    setEditOrg(org);
  }, []);

  const handleEditClose = useCallback((open: boolean) => {
    if (!open) setEditOrg(null);
  }, []);

  const handleEditSignatureTemplateChange = useCallback((html: string) => {
    setEditSignatureTemplate(html);
  }, []);

  const handleEditSubmit = useCallback(() => {
    if (!editOrg) return;
    const normalizedTemplate = editSignatureTemplate === "" || editSignatureTemplate === "<p></p>" ? null : editSignatureTemplate;
    updateMutation.mutate({
      id: editOrg.id,
      data: {
        name: editName,
        email: editEmail || null,
        phone: editPhone || null,
        address: editAddress || null,
        external_ref: editExternalRef || null,
        brand_colors: editBrandColor ? { primary: editBrandColor } : undefined,
        signature_template: normalizedTemplate,
      },
    });
  }, [updateMutation, editOrg, editName, editEmail, editPhone, editAddress, editExternalRef, editBrandColor, editSignatureTemplate]);

  const handleDeleteOpen = useCallback((org: Organization) => {
    setDeleteOrg(org);
  }, []);

  const handleDeleteClose = useCallback((open: boolean) => {
    if (!open) setDeleteOrg(null);
  }, []);

  const handleDeleteConfirm = useCallback(() => {
    if (!deleteOrg) return;
    deleteMutation.mutate(deleteOrg.id);
  }, [deleteMutation, deleteOrg]);

  const handleLogoClick = useCallback((orgId: string) => {
    setLogoOrgId(orgId);
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file && logoOrgId) {
        logoMutation.mutate({ id: logoOrgId, file });
      }
      e.target.value = "";
      setLogoOrgId(null);
    },
    [logoMutation, logoOrgId],
  );

  const handleUsersOpen = useCallback((org: Organization) => {
    setUsersOrg(org);
    setUserSearch("");
    setDebouncedSearch("");
  }, []);

  const handleUsersClose = useCallback((open: boolean) => {
    if (!open) setUsersOrg(null);
  }, []);

  const handleUserSearchChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      setUserSearch(value);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        setDebouncedSearch(value.trim());
      }, 300);
    },
    [],
  );

  const handleSelectUser = useCallback(
    (userId: string) => {
      if (!usersOrg) return;
      addUserMutation.mutate({ orgId: usersOrg.id, userId });
    },
    [usersOrg, addUserMutation],
  );

  const handleRemoveUser = useCallback(
    (userId: string) => {
      if (!usersOrg) return;
      removeUserMutation.mutate({ orgId: usersOrg.id, userId });
    },
    [usersOrg, removeUserMutation],
  );

  const handlePrevPage = useCallback(() => {
    setPage((p) => Math.max(1, p - 1));
  }, []);

  const handleNextPage = useCallback(() => {
    if (data?.meta && page < data.meta.last_page) {
      setPage((p) => p + 1);
    }
  }, [data, page]);

  const handleCreateNameChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setCreateName(e.target.value),
    [],
  );
  const handleCreateEmailChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setCreateEmail(e.target.value),
    [],
  );
  const handleCreatePhoneChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setCreatePhone(e.target.value),
    [],
  );
  const handleCreateAddressChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setCreateAddress(e.target.value),
    [],
  );
  const handleCreateExternalRefChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setCreateExternalRef(e.target.value),
    [],
  );
  const handleCreateBrandColorChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setCreateBrandColor(e.target.value),
    [],
  );
  const handleEditNameChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setEditName(e.target.value),
    [],
  );
  const handleEditEmailChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setEditEmail(e.target.value),
    [],
  );
  const handleEditPhoneChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setEditPhone(e.target.value),
    [],
  );
  const handleEditAddressChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setEditAddress(e.target.value),
    [],
  );
  const handleEditExternalRefChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setEditExternalRef(e.target.value),
    [],
  );
  const handleEditBrandColorChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setEditBrandColor(e.target.value),
    [],
  );
  const orgs = data?.data ?? [];
  const meta = data?.meta;

  return (
    <div className="stack stack--gap-6">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="visually-hidden"
        onChange={handleFileChange}
      />

      <div className="admin-section__header">
        <div>
          <h2 className="admin-section__title">Organisaties</h2>
          <p className="admin-section__subtitle">Beheer organisaties en leden</p>
        </div>
        <div className="admin-section__actions">
          <Button size="sm" onClick={handleCreateOpen}>
            <Plus className="icon icon--sm" />
            Nieuwe organisatie
          </Button>
        </div>
      </div>

      {meta && (
        <div className="admin-kpi-strip">
          <div className="admin-kpi-tile admin-kpi-tile--primary">
            <span className="admin-kpi-tile__label">Totaal</span>
            <span className="admin-kpi-tile__value">{meta.total}</span>
          </div>
        </div>
      )}

      {isLoading ? (
        <p className="text-muted">Laden...</p>
      ) : orgs.length === 0 ? (
        <p className="text-muted">
          Geen organisaties gevonden.
        </p>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Logo</TableHead>
                <TableHead>Naam</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Externe ref.</TableHead>
                <TableHead className="table__head--right">Acties</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orgs.map((org) => (
                <TableRow key={org.id}>
                  <TableCell>
                    {org.logo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element -- user-uploaded URL from any host
                      <img
                        src={org.logo_url}
                        alt={org.name}
                        className="org-logo"
                      />
                    ) : (
                      <div className="org-logo org-logo--placeholder">
                        {org.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="table__cell--bold">{org.name}</TableCell>
                  <TableCell>{org.email ?? "—"}</TableCell>
                  <TableCell>{org.external_ref ?? "—"}</TableCell>
                  <TableCell className="table__cell--right">
                    <div className="row row--end row--gap-1 row--center">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        title="Logo uploaden"
                        onClick={() => handleLogoClick(org.id)}
                      >
                        <Upload className="icon icon--sm" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        title="Gebruikers beheren"
                        onClick={() => handleUsersOpen(org)}
                      >
                        <UserPlus className="icon icon--sm" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        title="Bewerken"
                        onClick={() => handleEditOpen(org)}
                      >
                        <Pencil className="icon icon--sm" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        title="Verwijderen"
                        onClick={() => handleDeleteOpen(org)}
                      >
                        <Trash2 className="icon icon--sm" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {meta && meta.last_page > 1 && (
            <div className="row row--between row--center">
              <p className="text-muted">
                Pagina {meta.current_page} van {meta.last_page} ({meta.total}{" "}
                totaal)
              </p>
              <div className="row row--gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePrevPage}
                  disabled={page <= 1}
                >
                  Vorige
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleNextPage}
                  disabled={page >= meta.last_page}
                >
                  Volgende
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={handleCreateClose}>
        <DialogContent className="dialog-content--md">
          <DialogHeader>
            <DialogTitle>Nieuwe organisatie</DialogTitle>
          </DialogHeader>
          <div className="form-grid form-grid--padded">
            <div className="form-field">
              <Label htmlFor="org-create-name">Naam</Label>
              <Input
                id="org-create-name"
                value={createName}
                onChange={handleCreateNameChange}
              />
            </div>
            <div className="form-field">
              <Label htmlFor="org-create-email">Email</Label>
              <Input
                id="org-create-email"
                type="email"
                value={createEmail}
                onChange={handleCreateEmailChange}
              />
            </div>
            <div className="form-field">
              <Label htmlFor="org-create-phone">Telefoon</Label>
              <Input
                id="org-create-phone"
                value={createPhone}
                onChange={handleCreatePhoneChange}
              />
            </div>
            <div className="form-field">
              <Label htmlFor="org-create-address">Adres</Label>
              <Input
                id="org-create-address"
                value={createAddress}
                onChange={handleCreateAddressChange}
              />
            </div>
            <div className="form-field">
              <Label htmlFor="org-create-ref">Externe referentie</Label>
              <Input
                id="org-create-ref"
                value={createExternalRef}
                onChange={handleCreateExternalRefChange}
              />
            </div>
            <div className="form-field">
              <Label htmlFor="org-create-brand-color">Merkkleur</Label>
              <div className="row row--gap-2 row--center">
                <input
                  type="color"
                  value={createBrandColor || "#4e45e4"}
                  onChange={handleCreateBrandColorChange}
                />
                <Input
                  id="org-create-brand-color"
                  value={createBrandColor}
                  onChange={handleCreateBrandColorChange}
                  placeholder="#4e45e4"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={handleCreateSubmit}
              disabled={createMutation.isPending || !createName}
            >
              {createMutation.isPending ? "Aanmaken..." : "Aanmaken"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editOrg !== null} onOpenChange={handleEditClose}>
        <DialogContent className="dialog-content--md">
          <DialogHeader>
            <DialogTitle>Organisatie bewerken</DialogTitle>
          </DialogHeader>
          <div className="form-grid form-grid--padded">
            <div className="form-field">
              <Label htmlFor="org-edit-name">Naam</Label>
              <Input
                id="org-edit-name"
                value={editName}
                onChange={handleEditNameChange}
              />
            </div>
            <div className="form-field">
              <Label htmlFor="org-edit-email">Email</Label>
              <Input
                id="org-edit-email"
                type="email"
                value={editEmail}
                onChange={handleEditEmailChange}
              />
            </div>
            <div className="form-field">
              <Label htmlFor="org-edit-phone">Telefoon</Label>
              <Input
                id="org-edit-phone"
                value={editPhone}
                onChange={handleEditPhoneChange}
              />
            </div>
            <div className="form-field">
              <Label htmlFor="org-edit-address">Adres</Label>
              <Input
                id="org-edit-address"
                value={editAddress}
                onChange={handleEditAddressChange}
              />
            </div>
            <div className="form-field">
              <Label htmlFor="org-edit-ref">Externe referentie</Label>
              <Input
                id="org-edit-ref"
                value={editExternalRef}
                onChange={handleEditExternalRefChange}
              />
            </div>
            <div className="form-field">
              <Label htmlFor="org-edit-brand-color">Merkkleur</Label>
              <div className="row row--gap-2 row--center">
                <input
                  type="color"
                  value={editBrandColor || "#4e45e4"}
                  onChange={handleEditBrandColorChange}
                />
                <Input
                  id="org-edit-brand-color"
                  value={editBrandColor}
                  onChange={handleEditBrandColorChange}
                  placeholder="#4e45e4"
                />
              </div>
            </div>
          </div>
          <div className="stack stack--gap-4" style={{ padding: "0 var(--spacing-4)" }}>
            <div className="form-field">
              <Label>Handtekening template</Label>
              <p className="text-muted" style={{ fontSize: "var(--font-size-sm)", marginBottom: "var(--spacing-2)" }}>
                Beschikbare variabelen: <code>{"{name}"}</code> <code>{"{function}"}</code> <code>{"{email}"}</code> <code>{"{phone}"}</code>
              </p>
              <RichTextEditor
                content={editSignatureTemplate}
                onChange={handleEditSignatureTemplateChange}
                placeholder="Bijv. {name} | {function} | {email}"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={handleEditSubmit}
              disabled={updateMutation.isPending || !editName}
            >
              {updateMutation.isPending ? "Opslaan..." : "Opslaan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Users Dialog */}
      <Dialog open={usersOrg !== null} onOpenChange={handleUsersClose}>
        <DialogContent className="dialog-content--md">
          <DialogHeader>
            <DialogTitle>
              Gebruikers — {usersOrg?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="stack stack--gap-4 dialog-body">
            <div className="stack stack--gap-2">
              <div className="input-group">
                <Search className="icon icon--sm input-group__icon" />
                <Input
                  placeholder="Zoek op naam of e-mail..."
                  value={userSearch}
                  onChange={handleUserSearchChange}
                />
              </div>
              {debouncedSearch.length >= 2 && (
                <div className="user-list user-list--scrollable">
                  {isSearching ? (
                    <div className="user-list__empty">
                      <Loader2 className="icon icon--sm icon--spin" />
                      <span className="text-muted">Zoeken...</span>
                    </div>
                  ) : filteredSearchResults.length === 0 ? (
                    <p className="user-list__empty text-muted">
                      Geen gebruikers gevonden.
                    </p>
                  ) : (
                    filteredSearchResults.map((user) => (
                      <button
                        key={user.id}
                        type="button"
                        className="user-list__item user-list__item--selectable"
                        onClick={() => handleSelectUser(user.id)}
                        disabled={addUserMutation.isPending}
                      >
                        <div>
                          <div className="user-list__name">{user.name}</div>
                          <div className="user-list__email text-muted">{user.email}</div>
                        </div>
                        <UserPlus className="icon icon--sm text-muted" />
                      </button>
                    ))
                  )}
                </div>
              )}
              {debouncedSearch.length < 2 && userSearch.length > 0 && (
                <p className="text-muted">Typ minimaal 2 tekens om te zoeken.</p>
              )}
            </div>

            {orgMembers && orgMembers.length > 0 && (
              <>
                <hr className="separator" />
                <div className="stack stack--gap-2">
                  <h4 className="text-muted">Huidige leden</h4>
                  <div className="user-list user-list--scrollable">
                    {orgMembers.map((user: User) => (
                      <div
                        key={user.id}
                        className="user-list__item"
                      >
                        <div>
                          <div className="user-list__name">{user.name}</div>
                          <div className="user-list__email text-muted">{user.email}</div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          title="Verwijderen uit organisatie"
                          onClick={() => handleRemoveUser(user.id)}
                          disabled={removeUserMutation.isPending}
                        >
                          <UserMinus className="icon icon--sm" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete AlertDialog */}
      <AlertDialog
        open={deleteOrg !== null}
        onOpenChange={handleDeleteClose}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Organisatie verwijderen</AlertDialogTitle>
            <AlertDialogDescription>
              Weet je zeker dat je {deleteOrg?.name} wilt verwijderen? Dit kan
              niet ongedaan worden gemaakt.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuleren</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm}>
              {deleteMutation.isPending ? "Verwijderen..." : "Verwijderen"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
