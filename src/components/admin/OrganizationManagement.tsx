"use client";

import { useState, useCallback, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Upload, UserPlus, UserMinus } from "lucide-react";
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

export function OrganizationManagement() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOrg, setEditOrg] = useState<Organization | null>(null);
  const [deleteOrg, setDeleteOrg] = useState<Organization | null>(null);
  const [usersOrg, setUsersOrg] = useState<Organization | null>(null);
  const [addUserEmail, setAddUserEmail] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [logoOrgId, setLogoOrgId] = useState<string | null>(null);

  // Create form
  const [createName, setCreateName] = useState("");
  const [createEmail, setCreateEmail] = useState("");
  const [createPhone, setCreatePhone] = useState("");
  const [createAddress, setCreateAddress] = useState("");
  const [createExternalRef, setCreateExternalRef] = useState("");

  // Edit form
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editExternalRef, setEditExternalRef] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "organizations", page],
    queryFn: () => getAdminOrganizations(page),
    staleTime: 60_000,
  });

  // Fetch all users to allow adding users by email lookup
  const { data: usersData } = useQuery({
    queryKey: ["admin", "users", 1],
    queryFn: () => getAdminUsers(1),
    staleTime: 60_000,
    enabled: usersOrg !== null,
  });

  // Fetch org-specific members
  const { data: orgMembers } = useQuery({
    queryKey: ["admin", "organizations", usersOrg?.id, "users"],
    queryFn: () => getOrganizationUsers(usersOrg!.id),
    staleTime: 60_000,
    enabled: usersOrg !== null,
  });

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
      setAddUserEmail("");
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
    });
  }, [createMutation, createName, createEmail, createPhone, createAddress, createExternalRef]);

  const handleEditOpen = useCallback((org: Organization) => {
    setEditName(org.name);
    setEditEmail(org.email ?? "");
    setEditPhone(org.phone ?? "");
    setEditAddress(org.address ?? "");
    setEditExternalRef(org.external_ref ?? "");
    setEditOrg(org);
  }, []);

  const handleEditClose = useCallback((open: boolean) => {
    if (!open) setEditOrg(null);
  }, []);

  const handleEditSubmit = useCallback(() => {
    if (!editOrg) return;
    updateMutation.mutate({
      id: editOrg.id,
      data: {
        name: editName,
        email: editEmail || null,
        phone: editPhone || null,
        address: editAddress || null,
        external_ref: editExternalRef || null,
      },
    });
  }, [updateMutation, editOrg, editName, editEmail, editPhone, editAddress, editExternalRef]);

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
    setAddUserEmail("");
  }, []);

  const handleUsersClose = useCallback((open: boolean) => {
    if (!open) setUsersOrg(null);
  }, []);

  const handleAddUser = useCallback(() => {
    if (!usersOrg || !addUserEmail.trim()) return;
    const allUsers = usersData?.data ?? [];
    const matchedUser = allUsers.find(
      (u) => u.email.toLowerCase() === addUserEmail.trim().toLowerCase(),
    );
    if (!matchedUser) {
      toast.error("Gebruiker niet gevonden.");
      return;
    }
    addUserMutation.mutate({ orgId: usersOrg.id, userId: matchedUser.id });
  }, [usersOrg, addUserEmail, usersData, addUserMutation]);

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
  const handleAddUserEmailChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setAddUserEmail(e.target.value),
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
            <div className="row row--gap-2">
              <Input
                placeholder="Email van gebruiker..."
                value={addUserEmail}
                onChange={handleAddUserEmailChange}
              />
              <Button
                size="sm"
                onClick={handleAddUser}
                disabled={addUserMutation.isPending || !addUserEmail.trim()}
              >
                <UserPlus className="icon icon--sm" />
                Toevoegen
              </Button>
            </div>
            <div className="text-muted">
              Voer het e-mailadres in van een bestaande gebruiker om deze aan de
              organisatie toe te voegen.
            </div>
            {orgMembers && orgMembers.length > 0 && (
              <div className="user-list user-list--scrollable">
                {orgMembers.map((user: User) => (
                  <div
                    key={user.id}
                    className="user-list__item"
                  >
                    <span>
                      {user.name} ({user.email})
                    </span>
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
