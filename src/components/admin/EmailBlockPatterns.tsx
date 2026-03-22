"use client";

import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Pencil, Trash2 } from "lucide-react";
import {
  getEmailBlockPatterns,
  createEmailBlockPattern,
  updateEmailBlockPattern,
  deleteEmailBlockPattern,
} from "@/api/emailBlockPatterns";
import type { EmailBlockPatternInput } from "@/api/emailBlockPatterns";
import type { EmailBlockPattern } from "@/api/types";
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
import { MATCH_TYPE_LABELS } from "@/lib/labels";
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

const MATCH_TYPE_LABELS: Record<EmailBlockPattern["match_type"], string> = {
  contains: "Bevat",
  starts_with: "Begint met",
  exact: "Exact",
  regex: "Regex",
};

export function EmailBlockPatterns() {
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [editPattern, setEditPattern] = useState<EmailBlockPattern | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<EmailBlockPattern | null>(
    null,
  );

  // Create form
  const [createPatternValue, setCreatePatternValue] = useState("");
  const [createMatchType, setCreateMatchType] = useState<string>("contains");

  // Edit form
  const [editPatternValue, setEditPatternValue] = useState("");
  const [editMatchType, setEditMatchType] = useState<string>("contains");
  const [editActive, setEditActive] = useState(true);

  const { data: patterns, isLoading } = useQuery({
    queryKey: ["admin", "emailBlockPatterns"],
    queryFn: getEmailBlockPatterns,
    staleTime: 60_000,
  });

  const createMutation = useMutation({
    mutationFn: (input: EmailBlockPatternInput) =>
      createEmailBlockPattern(input),
    onSuccess: () => {
      toast.success("Blokkeerpatroon aangemaakt.");
      queryClient.invalidateQueries({
        queryKey: ["admin", "emailBlockPatterns"],
      });
      setCreateOpen(false);
      resetCreateForm();
    },
    onError: () => {
      toast.error("Kon patroon niet aanmaken.");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Partial<EmailBlockPatternInput>;
    }) => updateEmailBlockPattern(id, data),
    onSuccess: () => {
      toast.success("Patroon bijgewerkt.");
      queryClient.invalidateQueries({
        queryKey: ["admin", "emailBlockPatterns"],
      });
      setEditPattern(null);
    },
    onError: () => {
      toast.error("Kon patroon niet bijwerken.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteEmailBlockPattern(id),
    onSuccess: () => {
      toast.success("Patroon verwijderd.");
      queryClient.invalidateQueries({
        queryKey: ["admin", "emailBlockPatterns"],
      });
      setDeleteTarget(null);
    },
    onError: () => {
      toast.error("Kon patroon niet verwijderen.");
    },
  });

  const resetCreateForm = useCallback(() => {
    setCreatePatternValue("");
    setCreateMatchType("contains");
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
      pattern: createPatternValue,
      match_type: createMatchType as EmailBlockPattern["match_type"],
    });
  }, [createMutation, createPatternValue, createMatchType]);

  const handleEditOpen = useCallback((pattern: EmailBlockPattern) => {
    setEditPatternValue(pattern.pattern);
    setEditMatchType(pattern.match_type);
    setEditActive(pattern.is_active);
    setEditPattern(pattern);
  }, []);

  const handleEditClose = useCallback((open: boolean) => {
    if (!open) setEditPattern(null);
  }, []);

  const handleEditSubmit = useCallback(() => {
    if (!editPattern) return;
    updateMutation.mutate({
      id: editPattern.id,
      data: {
        pattern: editPatternValue,
        match_type: editMatchType as EmailBlockPattern["match_type"],
        is_active: editActive,
      },
    });
  }, [updateMutation, editPattern, editPatternValue, editMatchType, editActive]);

  const handleDeleteOpen = useCallback((pattern: EmailBlockPattern) => {
    setDeleteTarget(pattern);
  }, []);

  const handleDeleteClose = useCallback((open: boolean) => {
    if (!open) setDeleteTarget(null);
  }, []);

  const handleDeleteConfirm = useCallback(() => {
    if (!deleteTarget) return;
    deleteMutation.mutate(deleteTarget.id);
  }, [deleteMutation, deleteTarget]);

  const handleCreatePatternChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setCreatePatternValue(e.target.value),
    [],
  );
  const handleCreateMatchTypeChange = useCallback(
    (value: string | null) => {
      if (value) setCreateMatchType(value);
    },
    [],
  );
  const handleEditPatternChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setEditPatternValue(e.target.value),
    [],
  );
  const handleEditMatchTypeChange = useCallback(
    (value: string | null) => {
      if (value) setEditMatchType(value);
    },
    [],
  );
  const handleEditActiveChange = useCallback(
    (checked: boolean) => setEditActive(checked),
    [],
  );

  return (
    <div className="stack stack--gap-6">
      <div className="admin-section__header">
        <div>
          <h2 className="admin-section__title">Blokkeerpatronen</h2>
          <p className="admin-section__subtitle">Filter ongewenste e-mailadressen</p>
        </div>
        <div className="admin-section__actions">
          <Button size="sm" onClick={handleCreateOpen}>
            <Plus className="icon icon--sm" />
            Nieuw patroon
          </Button>
        </div>
      </div>

      {patterns && patterns.length > 0 && (
        <div className="admin-kpi-strip">
          <div className="admin-kpi-tile admin-kpi-tile--primary">
            <span className="admin-kpi-tile__label">Patronen</span>
            <span className="admin-kpi-tile__value">{patterns.length}</span>
          </div>
          <div className="admin-kpi-tile admin-kpi-tile--success">
            <span className="admin-kpi-tile__label">Actief</span>
            <span className="admin-kpi-tile__value">
              {patterns.filter((p) => p.is_active).length}
            </span>
          </div>
        </div>
      )}

      {isLoading ? (
        <p className="text-muted">Laden...</p>
      ) : !patterns || patterns.length === 0 ? (
        <p className="text-muted">
          Geen blokkeerpatronen gevonden.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Patroon</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="table__head--right">Acties</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {patterns.map((pattern) => (
              <TableRow key={pattern.id}>
                <TableCell className="table__cell--mono">
                  {pattern.pattern}
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">
                    {MATCH_TYPE_LABELS[pattern.match_type]}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge
                    variant={pattern.is_active ? "outline" : "destructive"}
                  >
                    {pattern.is_active ? "Actief" : "Inactief"}
                  </Badge>
                </TableCell>
                <TableCell className="table__cell--right">
                  <div className="row row--end row--gap-1 row--center">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title="Bewerken"
                      onClick={() => handleEditOpen(pattern)}
                    >
                      <Pencil className="icon icon--sm" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title="Verwijderen"
                      onClick={() => handleDeleteOpen(pattern)}
                    >
                      <Trash2 className="icon icon--sm" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={handleCreateClose}>
        <DialogContent className="dialog-content--md">
          <DialogHeader>
            <DialogTitle>Nieuw blokkeerpatroon</DialogTitle>
          </DialogHeader>
          <div className="form-grid form-grid--padded">
            <div className="form-field">
              <Label htmlFor="block-pattern">Patroon</Label>
              <Input
                id="block-pattern"
                value={createPatternValue}
                onChange={handleCreatePatternChange}
                placeholder="bijv. noreply@"
              />
            </div>
            <div className="form-field">
              <Label>Match type</Label>
              <Select
                value={createMatchType}
                onValueChange={handleCreateMatchTypeChange}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecteer type">{createMatchType ? (MATCH_TYPE_LABELS[createMatchType] ?? createMatchType) : null}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="contains">Bevat</SelectItem>
                  <SelectItem value="starts_with">Begint met</SelectItem>
                  <SelectItem value="exact">Exact</SelectItem>
                  <SelectItem value="regex">Regex</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={handleCreateSubmit}
              disabled={createMutation.isPending || !createPatternValue}
            >
              {createMutation.isPending ? "Aanmaken..." : "Aanmaken"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editPattern !== null} onOpenChange={handleEditClose}>
        <DialogContent className="dialog-content--md">
          <DialogHeader>
            <DialogTitle>Patroon bewerken</DialogTitle>
          </DialogHeader>
          <div className="form-grid form-grid--padded">
            <div className="form-field">
              <Label htmlFor="block-edit-pattern">Patroon</Label>
              <Input
                id="block-edit-pattern"
                value={editPatternValue}
                onChange={handleEditPatternChange}
              />
            </div>
            <div className="form-field">
              <Label>Match type</Label>
              <Select
                value={editMatchType}
                onValueChange={handleEditMatchTypeChange}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecteer type">{editMatchType ? (MATCH_TYPE_LABELS[editMatchType] ?? editMatchType) : null}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="contains">Bevat</SelectItem>
                  <SelectItem value="starts_with">Begint met</SelectItem>
                  <SelectItem value="exact">Exact</SelectItem>
                  <SelectItem value="regex">Regex</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="row row--gap-2 row--center">
              <Switch
                checked={editActive}
                onCheckedChange={handleEditActiveChange}
              />
              <Label>Actief</Label>
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={handleEditSubmit}
              disabled={updateMutation.isPending || !editPatternValue}
            >
              {updateMutation.isPending ? "Opslaan..." : "Opslaan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete AlertDialog */}
      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={handleDeleteClose}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Patroon verwijderen</AlertDialogTitle>
            <AlertDialogDescription>
              Weet je zeker dat je het patroon &quot;{deleteTarget?.pattern}
              &quot; wilt verwijderen?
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
