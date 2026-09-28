"use client";

import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  Link2,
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
import { getSlaPolicies } from "@/api/sla";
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
import { CONNECTION_TYPE_LABELS } from "@/lib/labels";
import { InboxSetupGuide } from "./InboxSetupGuide";

function InboxListSkeleton() {
  return (
    <div className="stack stack--gap-2">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="inbox-item inbox-item--skeleton">
          <div className="inbox-item__header">
            <div className="inbox-item__skel inbox-item__skel--icon" />
            <div className="inbox-item__info">
              <div className="inbox-item__skel inbox-item__skel--name" />
              <div className="inbox-item__skel inbox-item__skel--email" />
            </div>
            <div className="inbox-item__skel inbox-item__skel--actions" />
          </div>
        </div>
      ))}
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
  const [createSlaPolicyId, setCreateSlaPolicyId] = useState<string>("none");

  // Edit form
  const [editName, setEditName] = useState("");
  const [editEmailAddr, setEditEmailAddr] = useState("");
  const [editReplyFrom, setEditReplyFrom] = useState("");
  const [editActive, setEditActive] = useState(true);
  const [editSlaPolicyId, setEditSlaPolicyId] = useState<string>("none");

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

  const { data: slaPolicies } = useQuery({
    queryKey: ["admin", "sla-policies"],
    queryFn: getSlaPolicies,
    staleTime: 60_000,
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
    setCreateSlaPolicyId("none");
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
      sla_policy_id: createSlaPolicyId === "none" ? null : createSlaPolicyId,
    });
  }, [createMutation, createName, createEmailAddr, createReplyFrom, createConnectionType, createSlaPolicyId]);

  const handleEditOpen = useCallback((inbox: Inbox) => {
    setEditName(inbox.name);
    setEditEmailAddr(inbox.email_address);
    setEditReplyFrom(inbox.reply_from_email ?? "");
    setEditActive(inbox.is_active);
    setEditSlaPolicyId(inbox.sla_policy_id ?? "none");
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
        sla_policy_id: editSlaPolicyId === "none" ? null : editSlaPolicyId,
      },
    });
  }, [updateMutation, editInbox, editName, editEmailAddr, editReplyFrom, editActive, editSlaPolicyId]);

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

  const handleConnectGmail = useCallback((inboxId: string) => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId) {
      toast.error("Google Client ID is niet geconfigureerd.");
      return;
    }

    sessionStorage.setItem("gmailCallbackReturnTo", "/admin");

    const redirectUri = `${window.location.origin}/gmail-callback`;
    const scope = [
      "https://www.googleapis.com/auth/gmail.readonly",
      "https://www.googleapis.com/auth/gmail.send",
      "https://www.googleapis.com/auth/gmail.modify",
    ].join(" ");

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope,
      access_type: "offline",
      prompt: "consent",
      state: `${inboxId}:${localStorage.getItem("currentOrganizationId") ?? ""}`,
    });

    window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }, []);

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
  const handleCreateSlaPolicyChange = useCallback(
    (value: string | null) => {
      if (value) setCreateSlaPolicyId(value);
    },
    [],
  );
  const handleEditSlaPolicyChange = useCallback(
    (value: string | null) => {
      if (value) setEditSlaPolicyId(value);
    },
    [],
  );
  const handleAddUserEmailChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setAddUserEmail(e.target.value),
    [],
  );

  return (
    <div className="stack stack--gap-6">
      <div className="admin-section__header">
        <div>
          <h2 className="admin-section__title">Inboxen</h2>
          <p className="admin-section__subtitle">Beheer e-mailinboxen en verbindingen</p>
        </div>
        <div className="admin-section__actions">
          <Button size="sm" onClick={handleCreateOpen}>
            <Plus className="icon icon--sm" />
            Nieuwe inbox
          </Button>
        </div>
      </div>

      {inboxes && inboxes.length > 0 && (
        <div className="admin-kpi-strip">
          <div className="admin-kpi-tile admin-kpi-tile--primary">
            <span className="admin-kpi-tile__label">Totaal</span>
            <span className="admin-kpi-tile__value">{inboxes.length}</span>
          </div>
          <div className="admin-kpi-tile admin-kpi-tile--success">
            <span className="admin-kpi-tile__label">Actief</span>
            <span className="admin-kpi-tile__value">
              {inboxes.filter((i) => i.is_active).length}
            </span>
          </div>
        </div>
      )}

      {isLoading ? (
        <InboxListSkeleton />
      ) : !inboxes || inboxes.length === 0 ? (
        <p className="text-muted">
          Geen inboxen gevonden.
        </p>
      ) : (
        <div className="stack stack--gap-2">
          {inboxes.map((inbox) => (
            <div key={inbox.id} className="inbox-item">
              <div className="inbox-item__header">
                <button
                  type="button"
                  onClick={() => handleToggleExpand(inbox.id)}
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
                  {inbox.connection_type === "gmail" && !inbox.gmail_connected && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title="Gmail verbinden"
                      onClick={() => handleConnectGmail(inbox.id)}
                    >
                      <Link2 className="icon icon--sm" />
                    </Button>
                  )}
                  {inbox.connection_type === "gmail" && inbox.gmail_connected && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title="Gmail synchroniseren"
                      onClick={() => handleSyncGmail(inbox.id)}
                      disabled={syncMutation.isPending}
                    >
                      <RefreshCw
                        className={`icon icon--sm ${syncMutation.isPending ? "icon--spin" : ""}`}
                      />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Gebruikers beheren"
                    onClick={() => handleUsersOpen(inbox.id)}
                  >
                    <UserPlus className="icon icon--sm" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Bewerken"
                    onClick={() => handleEditOpen(inbox)}
                  >
                    <Pencil className="icon icon--sm" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Verwijderen"
                    onClick={() => handleDeleteOpen(inbox)}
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
                  <SelectValue placeholder="Selecteer type">{createConnectionType ? (CONNECTION_TYPE_LABELS[createConnectionType] ?? createConnectionType) : null}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="gmail">Gmail</SelectItem>
                  <SelectItem value="dns">DNS / SMTP</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="form-field">
              <Label>SLA-beleid</Label>
              <Select
                value={createSlaPolicyId}
                onValueChange={handleCreateSlaPolicyChange}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecteer SLA-beleid" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Geen (organisatie-standaard)</SelectItem>
                  {slaPolicies?.filter((p) => p.is_active).map((policy) => (
                    <SelectItem key={policy.id} value={policy.id}>
                      {policy.name}
                    </SelectItem>
                  ))}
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
            <div className="form-field">
              <Label>SLA-beleid</Label>
              <Select
                value={editSlaPolicyId}
                onValueChange={handleEditSlaPolicyChange}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecteer SLA-beleid" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Geen (organisatie-standaard)</SelectItem>
                  {slaPolicies?.filter((p) => p.is_active).map((policy) => (
                    <SelectItem key={policy.id} value={policy.id}>
                      {policy.name}
                    </SelectItem>
                  ))}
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
                      title="Verwijderen"
                      onClick={() => handleRemoveUser(user.id)}
                      disabled={removeUserMutation.isPending}
                    >
                      <UserMinus className="icon icon--sm" />
                    </Button>
                  </div>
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
