"use client";

import { useState, useCallback } from "react";
import { cn } from "@/lib/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  UserPlus,
  UserMinus,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import {
  getInboxes,
  createInbox,
  updateInbox,
  deleteInbox,
  getInboxUsers,
  addInboxUser,
  removeInboxUser,
  syncGmailInbox,
} from "@/api/inboxes";
import type { InboxInput } from "@/api/inboxes";
import { getAdminUsers } from "@/api/admin";
import type { Inbox, User } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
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
import { InboxSetupGuide } from "./InboxSetupGuide";

function InboxItem({
  inbox,
  expandedId,
  syncMutationIsPending,
  onToggleExpand,
  onSyncGmail,
  onUsersOpen,
  onEditOpen,
  onDeleteOpen,
}: {
  inbox: Inbox;
  expandedId: string | null;
  syncMutationIsPending: boolean;
  onToggleExpand: (id: string) => void;
  onSyncGmail: (id: string) => void;
  onUsersOpen: (id: string) => void;
  onEditOpen: (inbox: Inbox) => void;
  onDeleteOpen: (inbox: Inbox) => void;
}) {
  const handleSyncGmail = useCallback(() => onSyncGmail(inbox.id), [onSyncGmail, inbox.id]);
  const handleUsersOpen = useCallback(() => onUsersOpen(inbox.id), [onUsersOpen, inbox.id]);
  const handleEditOpen = useCallback(() => onEditOpen(inbox), [onEditOpen, inbox]);
  const handleDeleteOpen = useCallback(() => onDeleteOpen(inbox), [onDeleteOpen, inbox]);
  const handleToggleExpand = useCallback(() => onToggleExpand(inbox.id), [onToggleExpand, inbox.id]);

  return (
    <div className="inbox-item">
      <div className="inbox-item__header">
        <button
          type="button"
          onClick={handleToggleExpand}
          className="inbox-item__expand-btn"
        >
          {expandedId === inbox.id ? (
            <ChevronDown className="icon icon--sm" />
          ) : (
            <ChevronRight className="icon icon--sm" />
          )}
        </button>
        <div className="inbox-item__info">
          <div className="row row--gap-2 row--center">
            <span className="inbox-item__name">{inbox.name}</span>
            <Badge variant={inbox.is_active ? "outline" : "destructive"}>
              {inbox.is_active ? "Actief" : "Inactief"}
            </Badge>
            <Badge variant="secondary">{inbox.connection_type}</Badge>
          </div>
          <p className="inbox-item__email">
            {inbox.email_address}
          </p>
        </div>
        <div className="row row--gap-1 row--center">
          {inbox.connection_type === "gmail" && (
            <Button
              variant="ghost"
              size="icon-sm"
              title="Gmail synchroniseren"
              onClick={handleSyncGmail}
              disabled={syncMutationIsPending}
            >
              <RefreshCw
                className={cn("icon icon--sm", syncMutationIsPending && "icon--spin")}
              />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon-sm"
            title="Gebruikers beheren"
            onClick={handleUsersOpen}
          >
            <UserPlus className="icon icon--sm" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            title="Bewerken"
            onClick={handleEditOpen}
          >
            <Pencil className="icon icon--sm" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            title="Verwijderen"
            onClick={handleDeleteOpen}
          >
            <Trash2 className="icon icon--sm" />
          </Button>
        </div>
      </div>
      {expandedId === inbox.id && (
        <div className="inbox-item__setup">
          <InboxSetupGuide inbox={inbox} />
        </div>
      )}
    </div>
  );
}

function InboxUserItem({
  user,
  onRemoveUser: onRemoveUserProp,
  removeUserIsPending,
}: {
  user: User;
  onRemoveUser: (userId: string) => void;
  removeUserIsPending: boolean;
}) {
  const handleRemoveUser = useCallback(() => onRemoveUserProp(user.id), [onRemoveUserProp, user.id]);

  return (
    <div className="user-list__item">
      <span>
        {user.name} ({user.email})
      </span>
      <Button
        variant="ghost"
        size="icon-sm"
        title="Verwijderen"
        onClick={handleRemoveUser}
        disabled={removeUserIsPending}
      >
        <UserMinus className="icon icon--sm" />
      </Button>
    </div>
  );
}

export function InboxManagement() {
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [editInbox, setEditInbox] = useState<Inbox | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Inbox | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [usersInboxId, setUsersInboxId] = useState<string | null>(null);
  const [addUserEmail, setAddUserEmail] = useState("");

  // Create form
  const [createName, setCreateName] = useState("");
  const [createEmailAddr, setCreateEmailAddr] = useState("");
  const [createReplyFrom, setCreateReplyFrom] = useState("");
  const [createConnectionType, setCreateConnectionType] = useState<string>("gmail");

  // Edit form
  const [editName, setEditName] = useState("");
  const [editEmailAddr, setEditEmailAddr] = useState("");
  const [editReplyFrom, setEditReplyFrom] = useState("");
  const [editActive, setEditActive] = useState(true);

  const { data: inboxes, isLoading } = useQuery({
    queryKey: ["admin", "inboxes"],
    queryFn: () => getInboxes(),
    staleTime: 60_000,
  });

  const { data: inboxUsers } = useQuery({
    queryKey: ["admin", "inbox-users", usersInboxId],
    queryFn: () => getInboxUsers(usersInboxId!),
    enabled: usersInboxId !== null,
    staleTime: 60_000,
  });

  const { data: allUsersData } = useQuery({
    queryKey: ["admin", "users", 1],
    queryFn: () => getAdminUsers(1),
    staleTime: 60_000,
    enabled: usersInboxId !== null,
  });

  const createMutation = useMutation({
    mutationFn: (input: InboxInput) => createInbox(input),
    onSuccess: () => {
      toast.success("Inbox aangemaakt.");
      queryClient.invalidateQueries({ queryKey: ["admin", "inboxes"] });
      setCreateOpen(false);
      resetCreateForm();
    },
    onError: () => {
      toast.error("Kon inbox niet aanmaken.");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<InboxInput> }) =>
      updateInbox(id, data),
    onSuccess: () => {
      toast.success("Inbox bijgewerkt.");
      queryClient.invalidateQueries({ queryKey: ["admin", "inboxes"] });
      setEditInbox(null);
    },
    onError: () => {
      toast.error("Kon inbox niet bijwerken.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteInbox(id),
    onSuccess: () => {
      toast.success("Inbox verwijderd.");
      queryClient.invalidateQueries({ queryKey: ["admin", "inboxes"] });
      setDeleteTarget(null);
    },
    onError: () => {
      toast.error("Kon inbox niet verwijderen.");
    },
  });

  const syncMutation = useMutation({
    mutationFn: (id: string) => syncGmailInbox(id),
    onSuccess: () => {
      toast.success("Gmail synchronisatie gestart.");
      queryClient.invalidateQueries({ queryKey: ["admin", "inboxes"] });
    },
    onError: () => {
      toast.error("Kon Gmail niet synchroniseren.");
    },
  });

  const addUserMutation = useMutation({
    mutationFn: ({ inboxId, userId }: { inboxId: string; userId: string }) =>
      addInboxUser(inboxId, userId),
    onSuccess: () => {
      toast.success("Gebruiker toegevoegd aan inbox.");
      queryClient.invalidateQueries({
        queryKey: ["admin", "inbox-users", usersInboxId],
      });
      setAddUserEmail("");
    },
    onError: () => {
      toast.error("Kon gebruiker niet toevoegen.");
    },
  });

  const removeUserMutation = useMutation({
    mutationFn: ({ inboxId, userId }: { inboxId: string; userId: string }) =>
      removeInboxUser(inboxId, userId),
    onSuccess: () => {
      toast.success("Gebruiker verwijderd uit inbox.");
      queryClient.invalidateQueries({
        queryKey: ["admin", "inbox-users", usersInboxId],
      });
    },
    onError: () => {
      toast.error("Kon gebruiker niet verwijderen.");
    },
  });

  const resetCreateForm = useCallback(() => {
    setCreateName("");
    setCreateEmailAddr("");
    setCreateReplyFrom("");
    setCreateConnectionType("gmail");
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
      email_address: createEmailAddr,
      reply_from_email: createReplyFrom || null,
      connection_type: createConnectionType as "gmail" | "dns",
    });
  }, [createMutation, createName, createEmailAddr, createReplyFrom, createConnectionType]);

  const handleEditOpen = useCallback((inbox: Inbox) => {
    setEditName(inbox.name);
    setEditEmailAddr(inbox.email_address);
    setEditReplyFrom(inbox.reply_from_email ?? "");
    setEditActive(inbox.is_active);
    setEditInbox(inbox);
  }, []);

  const handleEditClose = useCallback((open: boolean) => {
    if (!open) setEditInbox(null);
  }, []);

  const handleEditSubmit = useCallback(() => {
    if (!editInbox) return;
    updateMutation.mutate({
      id: editInbox.id,
      data: {
        name: editName,
        email_address: editEmailAddr,
        reply_from_email: editReplyFrom || null,
        is_active: editActive,
      },
    });
  }, [updateMutation, editInbox, editName, editEmailAddr, editReplyFrom, editActive]);

  const handleDeleteOpen = useCallback((inbox: Inbox) => {
    setDeleteTarget(inbox);
  }, []);

  const handleDeleteClose = useCallback((open: boolean) => {
    if (!open) setDeleteTarget(null);
  }, []);

  const handleDeleteConfirm = useCallback(() => {
    if (!deleteTarget) return;
    deleteMutation.mutate(deleteTarget.id);
  }, [deleteMutation, deleteTarget]);

  const handleToggleExpand = useCallback(
    (id: string) => {
      setExpandedId((prev) => (prev === id ? null : id));
    },
    [],
  );

  const handleSyncGmail = useCallback(
    (id: string) => {
      syncMutation.mutate(id);
    },
    [syncMutation],
  );

  const handleUsersOpen = useCallback((inboxId: string) => {
    setUsersInboxId(inboxId);
    setAddUserEmail("");
  }, []);

  const handleUsersClose = useCallback((open: boolean) => {
    if (!open) setUsersInboxId(null);
  }, []);

  const handleAddUser = useCallback(() => {
    if (!usersInboxId || !addUserEmail.trim()) return;
    const allUsers = allUsersData?.data ?? [];
    const matchedUser = allUsers.find(
      (u) => u.email.toLowerCase() === addUserEmail.trim().toLowerCase(),
    );
    if (!matchedUser) {
      toast.error("Gebruiker niet gevonden.");
      return;
    }
    addUserMutation.mutate({ inboxId: usersInboxId, userId: matchedUser.id });
  }, [usersInboxId, addUserEmail, allUsersData, addUserMutation]);

  const handleRemoveUser = useCallback(
    (userId: string) => {
      if (!usersInboxId) return;
      removeUserMutation.mutate({ inboxId: usersInboxId, userId });
    },
    [usersInboxId, removeUserMutation],
  );

  const handleCreateNameChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setCreateName(e.target.value),
    [],
  );
  const handleCreateEmailAddrChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setCreateEmailAddr(e.target.value),
    [],
  );
  const handleCreateReplyFromChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setCreateReplyFrom(e.target.value),
    [],
  );
  const handleCreateConnectionTypeChange = useCallback(
    (value: string | null) => {
      if (value) setCreateConnectionType(value);
    },
    [],
  );
  const handleEditNameChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setEditName(e.target.value),
    [],
  );
  const handleEditEmailAddrChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setEditEmailAddr(e.target.value),
    [],
  );
  const handleEditReplyFromChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setEditReplyFrom(e.target.value),
    [],
  );
  const handleEditActiveChange = useCallback(
    (checked: boolean) => setEditActive(checked),
    [],
  );
  const handleAddUserEmailChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setAddUserEmail(e.target.value),
    [],
  );

  return (
    <div className="admin-panel">
      <div className="admin-panel__header">
        <h2 className="heading-3">Inboxen</h2>
        <Button size="sm" onClick={handleCreateOpen}>
          <Plus className="icon icon--sm" />
          Nieuwe inbox
        </Button>
      </div>

      {isLoading ? (
        <p className="text-muted">Laden...</p>
      ) : !inboxes || inboxes.length === 0 ? (
        <p className="text-muted">
          Geen inboxen gevonden.
        </p>
      ) : (
        <div className="stack stack--gap-2">
          {inboxes.map((inbox) => (
            <InboxItem
              key={inbox.id}
              inbox={inbox}
              expandedId={expandedId}
              syncMutationIsPending={syncMutation.isPending}
              onToggleExpand={handleToggleExpand}
              onSyncGmail={handleSyncGmail}
              onUsersOpen={handleUsersOpen}
              onEditOpen={handleEditOpen}
              onDeleteOpen={handleDeleteOpen}
            />
          ))}
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={handleCreateClose}>
        <DialogContent className="dialog-content--md">
          <DialogHeader>
            <DialogTitle>Nieuwe inbox</DialogTitle>
          </DialogHeader>
          <div className="form-grid form-grid--padded">
            <div className="form-field">
              <Label htmlFor="inbox-name">Naam</Label>
              <Input
                id="inbox-name"
                value={createName}
                onChange={handleCreateNameChange}
              />
            </div>
            <div className="form-field">
              <Label htmlFor="inbox-email">E-mailadres</Label>
              <Input
                id="inbox-email"
                type="email"
                value={createEmailAddr}
                onChange={handleCreateEmailAddrChange}
              />
            </div>
            <div className="form-field">
              <Label htmlFor="inbox-reply">Reply-from adres</Label>
              <Input
                id="inbox-reply"
                type="email"
                value={createReplyFrom}
                onChange={handleCreateReplyFromChange}
                placeholder="Optioneel"
              />
            </div>
            <div className="form-field">
              <Label>Verbindingstype</Label>
              <Select
                value={createConnectionType}
                onValueChange={handleCreateConnectionTypeChange}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecteer type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="gmail">Gmail</SelectItem>
                  <SelectItem value="dns">DNS / SMTP</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={handleCreateSubmit}
              disabled={
                createMutation.isPending || !createName || !createEmailAddr
              }
            >
              {createMutation.isPending ? "Aanmaken..." : "Aanmaken"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editInbox !== null} onOpenChange={handleEditClose}>
        <DialogContent className="dialog-content--md">
          <DialogHeader>
            <DialogTitle>Inbox bewerken</DialogTitle>
          </DialogHeader>
          <div className="form-grid form-grid--padded">
            <div className="form-field">
              <Label htmlFor="inbox-edit-name">Naam</Label>
              <Input
                id="inbox-edit-name"
                value={editName}
                onChange={handleEditNameChange}
              />
            </div>
            <div className="form-field">
              <Label htmlFor="inbox-edit-email">E-mailadres</Label>
              <Input
                id="inbox-edit-email"
                type="email"
                value={editEmailAddr}
                onChange={handleEditEmailAddrChange}
              />
            </div>
            <div className="form-field">
              <Label htmlFor="inbox-edit-reply">Reply-from adres</Label>
              <Input
                id="inbox-edit-reply"
                type="email"
                value={editReplyFrom}
                onChange={handleEditReplyFromChange}
                placeholder="Optioneel"
              />
            </div>
            <div className="row row--gap-2 row--center">
              <Switch checked={editActive} onCheckedChange={handleEditActiveChange} />
              <Label>Actief</Label>
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={handleEditSubmit}
              disabled={updateMutation.isPending || !editName || !editEmailAddr}
            >
              {updateMutation.isPending ? "Opslaan..." : "Opslaan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Users Dialog */}
      <Dialog open={usersInboxId !== null} onOpenChange={handleUsersClose}>
        <DialogContent className="dialog-content--md">
          <DialogHeader>
            <DialogTitle>Inbox gebruikers</DialogTitle>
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
            {inboxUsers && inboxUsers.length > 0 ? (
              <div className="user-list user-list--scrollable">
                {inboxUsers.map((user: User) => (
                  <InboxUserItem
                    key={user.id}
                    user={user}
                    onRemoveUser={handleRemoveUser}
                    removeUserIsPending={removeUserMutation.isPending}
                  />
                ))}
              </div>
            ) : (
              <p className="text-muted">
                Geen gebruikers gekoppeld aan deze inbox.
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete AlertDialog */}
      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={handleDeleteClose}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Inbox verwijderen</AlertDialogTitle>
            <AlertDialogDescription>
              Weet je zeker dat je de inbox &quot;{deleteTarget?.name}&quot; wilt
              verwijderen? Alle gekoppelde data gaat verloren.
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
