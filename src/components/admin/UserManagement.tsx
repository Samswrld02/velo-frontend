"use client";

import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Pencil, UserX } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import {
  getAdminUsers,
  createAdminUser,
  updateAdminUser,
  deactivateAdminUser,
} from "@/api/admin";
import type { CreateUserInput, UpdateUserInput } from "@/api/admin";
import type { User } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { ROLE_LABELS } from "@/lib/labels";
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

function UserTableSkeleton() {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Naam</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Rol</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="table__head--right">Acties</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {Array.from({ length: 5 }).map((_, i) => (
          <TableRow key={i} className="table__row--skeleton">
            <TableCell><div className="table__skel table__skel--name" /></TableCell>
            <TableCell><div className="table__skel table__skel--email" /></TableCell>
            <TableCell><div className="table__skel table__skel--badge" /></TableCell>
            <TableCell><div className="table__skel table__skel--badge" /></TableCell>
            <TableCell className="table__cell--right"><div className="table__skel table__skel--actions" /></TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function UserManagement() {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [deactivateUser, setDeactivateUser] = useState<User | null>(null);

  // Create form state
  const [createName, setCreateName] = useState("");
  const [createEmail, setCreateEmail] = useState("");
  const [createPassword, setCreatePassword] = useState("");
  const [createRole, setCreateRole] = useState<string>("user");

  // Edit form state
  const [editName, setEditName] = useState("");
  const [editSignature, setEditSignature] = useState("");
  const [editRole, setEditRole] = useState<string>("user");
  const [editActive, setEditActive] = useState(true);

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "users", page],
    queryFn: () => getAdminUsers(page),
    staleTime: 60_000,
  });

  const createMutation = useMutation({
    mutationFn: (input: CreateUserInput) => createAdminUser(input),
    onSuccess: () => {
      toast.success("Gebruiker aangemaakt.");
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      setCreateOpen(false);
      resetCreateForm();
    },
    onError: () => {
      toast.error("Kon gebruiker niet aanmaken.");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateUserInput }) =>
      updateAdminUser(id, data),
    onSuccess: () => {
      toast.success("Gebruiker bijgewerkt.");
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      setEditUser(null);
    },
    onError: () => {
      toast.error("Kon gebruiker niet bijwerken.");
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: (id: string) => deactivateAdminUser(id),
    onSuccess: () => {
      toast.success("Gebruiker gedeactiveerd.");
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      setDeactivateUser(null);
    },
    onError: () => {
      toast.error("Kon gebruiker niet deactiveren.");
    },
  });

  const resetCreateForm = useCallback(() => {
    setCreateName("");
    setCreateEmail("");
    setCreatePassword("");
    setCreateRole("user");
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
      email: createEmail,
      password: createPassword,
      role: createRole as "admin" | "user",
    });
  }, [createMutation, createName, createEmail, createPassword, createRole]);

  const handleEditOpen = useCallback((user: User) => {
    setEditName(user.name);
    setEditSignature(user.email_signature ?? "");
    setEditRole(user.is_admin ? "admin" : "user");
    setEditActive(user.active);
    setEditUser(user);
  }, []);

  const handleEditClose = useCallback((open: boolean) => {
    if (!open) setEditUser(null);
  }, []);

  const handleEditSubmit = useCallback(() => {
    if (!editUser) return;
    updateMutation.mutate({
      id: editUser.id,
      data: {
        name: editName,
        email_signature: editSignature || null,
        role: editRole as "admin" | "user",
        active: editActive,
      },
    });
  }, [updateMutation, editUser, editName, editSignature, editRole, editActive]);

  const handleDeactivateOpen = useCallback(
    (user: User) => {
      if (user.id === currentUser?.id) {
        toast.error("Je kunt jezelf niet deactiveren.");
        return;
      }
      setDeactivateUser(user);
    },
    [currentUser],
  );

  const handleDeactivateClose = useCallback((open: boolean) => {
    if (!open) setDeactivateUser(null);
  }, []);

  const handleDeactivateConfirm = useCallback(() => {
    if (!deactivateUser) return;
    deactivateMutation.mutate(deactivateUser.id);
  }, [deactivateMutation, deactivateUser]);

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
  const handleCreatePasswordChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setCreatePassword(e.target.value),
    [],
  );
  const handleCreateRoleChange = useCallback(
    (value: string | null) => {
      if (value) setCreateRole(value);
    },
    [],
  );

  const handleEditNameChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setEditName(e.target.value),
    [],
  );
  const handleEditSignatureChange = useCallback(
    (html: string) => setEditSignature(html),
    [],
  );
  const handleEditRoleChange = useCallback(
    (value: string | null) => {
      if (value) setEditRole(value);
    },
    [],
  );
  const handleEditActiveChange = useCallback(
    (checked: boolean) => setEditActive(checked),
    [],
  );

  const users = data?.data ?? [];
  const meta = data?.meta;

  return (
    <div className="stack stack--gap-6">
      <div className="admin-section__header">
        <div>
          <h2 className="admin-section__title">Gebruikers</h2>
          <p className="admin-section__subtitle">Beheer gebruikersaccounts en rollen</p>
        </div>
        <div className="admin-section__actions">
          <Button size="sm" onClick={handleCreateOpen}>
            <Plus className="icon icon--sm" />
            Nieuwe gebruiker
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
        <UserTableSkeleton />
      ) : users.length === 0 ? (
        <p className="text-muted">
          Geen gebruikers gevonden.
        </p>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Naam</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Rol</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="table__head--right">Acties</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="table__cell--bold">{user.name}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Badge variant={user.is_admin ? "default" : "secondary"}>
                      {user.is_admin ? "Admin" : "Gebruiker"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.active ? "outline" : "destructive"}>
                      {user.active ? "Actief" : "Inactief"}
                    </Badge>
                  </TableCell>
                  <TableCell className="table__cell--right">
                    <div className="row row--end row--gap-1 row--center">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        title="Bewerken"
                        onClick={() => handleEditOpen(user)}
                      >
                        <Pencil className="icon icon--sm" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        title="Deactiveren"
                        onClick={() => handleDeactivateOpen(user)}
                        disabled={user.id === currentUser?.id}
                      >
                        <UserX className="icon icon--sm" />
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
            <DialogTitle>Nieuwe gebruiker</DialogTitle>
          </DialogHeader>
          <div className="form-grid form-grid--padded">
            <div className="form-field">
              <Label htmlFor="create-name">Naam</Label>
              <Input
                id="create-name"
                value={createName}
                onChange={handleCreateNameChange}
              />
            </div>
            <div className="form-field">
              <Label htmlFor="create-email">Email</Label>
              <Input
                id="create-email"
                type="email"
                value={createEmail}
                onChange={handleCreateEmailChange}
              />
            </div>
            <div className="form-field">
              <Label htmlFor="create-password">Wachtwoord</Label>
              <Input
                id="create-password"
                type="password"
                value={createPassword}
                onChange={handleCreatePasswordChange}
              />
            </div>
            <div className="form-field">
              <Label>Rol</Label>
              <Select value={createRole} onValueChange={handleCreateRoleChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecteer rol">{createRole ? (ROLE_LABELS[createRole] ?? createRole) : null}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">Gebruiker</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={handleCreateSubmit}
              disabled={
                createMutation.isPending ||
                !createName ||
                !createEmail ||
                !createPassword
              }
            >
              {createMutation.isPending ? "Aanmaken..." : "Aanmaken"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editUser !== null} onOpenChange={handleEditClose}>
        <DialogContent className="dialog-content--md">
          <DialogHeader>
            <DialogTitle>Gebruiker bewerken</DialogTitle>
          </DialogHeader>
          <div className="form-grid form-grid--padded">
            <div className="form-field">
              <Label htmlFor="edit-name">Naam</Label>
              <Input
                id="edit-name"
                value={editName}
                onChange={handleEditNameChange}
              />
            </div>
            <div className="form-field">
              <Label>E-mailhandtekening</Label>
              <RichTextEditor
                content={editSignature}
                onChange={handleEditSignatureChange}
                placeholder="E-mailhandtekening..."
              />
            </div>
            <div className="form-field">
              <Label>Rol</Label>
              <Select value={editRole} onValueChange={handleEditRoleChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecteer rol">{editRole ? (ROLE_LABELS[editRole] ?? editRole) : null}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">Gebruiker</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="row row--gap-2 row--center">
              <Switch checked={editActive} onCheckedChange={handleEditActiveChange} />
              <Label>Actief</Label>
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

      {/* Deactivate AlertDialog */}
      <AlertDialog
        open={deactivateUser !== null}
        onOpenChange={handleDeactivateClose}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Gebruiker deactiveren</AlertDialogTitle>
            <AlertDialogDescription>
              Weet je zeker dat je {deactivateUser?.name} wilt deactiveren? Deze
              gebruiker kan dan niet meer inloggen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuleren</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeactivateConfirm}>
              {deactivateMutation.isPending
                ? "Deactiveren..."
                : "Deactiveren"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
