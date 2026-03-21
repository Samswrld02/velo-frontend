"use client";

import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Globe } from "lucide-react";
import {
  getEmailTemplates,
  createEmailTemplate,
  updateEmailTemplate,
  deleteEmailTemplate,
} from "@/api/emailTemplates";
import type { EmailTemplateInput } from "@/api/emailTemplates";
import type { EmailTemplate } from "@/api/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { EmailTemplateEditor } from "./EmailTemplateEditor";

export function EmailTemplateManager() {
  const queryClient = useQueryClient();
  const [showEditor, setShowEditor] = useState(false);
  const [editTemplate, setEditTemplate] = useState<EmailTemplate | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EmailTemplate | null>(null);

  const { data: templates, isLoading } = useQuery({
    queryKey: ["admin", "emailTemplates"],
    queryFn: getEmailTemplates,
    staleTime: 60_000,
  });

  const createMutation = useMutation({
    mutationFn: (input: EmailTemplateInput) => createEmailTemplate(input),
    onSuccess: () => {
      toast.success("Template aangemaakt.");
      queryClient.invalidateQueries({ queryKey: ["admin", "emailTemplates"] });
      setShowEditor(false);
    },
    onError: () => {
      toast.error("Kon template niet aanmaken.");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Partial<EmailTemplateInput>;
    }) => updateEmailTemplate(id, data),
    onSuccess: () => {
      toast.success("Template bijgewerkt.");
      queryClient.invalidateQueries({ queryKey: ["admin", "emailTemplates"] });
      setEditTemplate(null);
    },
    onError: () => {
      toast.error("Kon template niet bijwerken.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteEmailTemplate(id),
    onSuccess: () => {
      toast.success("Template verwijderd.");
      queryClient.invalidateQueries({ queryKey: ["admin", "emailTemplates"] });
      setDeleteTarget(null);
    },
    onError: () => {
      toast.error("Kon template niet verwijderen.");
    },
  });

  const handleNewClick = useCallback(() => {
    setEditTemplate(null);
    setShowEditor(true);
  }, []);

  const handleEditClick = useCallback((template: EmailTemplate) => {
    setEditTemplate(template);
    setShowEditor(true);
  }, []);

  const handleDeleteOpen = useCallback((template: EmailTemplate) => {
    setDeleteTarget(template);
  }, []);

  const handleDeleteClose = useCallback((open: boolean) => {
    if (!open) setDeleteTarget(null);
  }, []);

  const handleDeleteConfirm = useCallback(() => {
    if (!deleteTarget) return;
    deleteMutation.mutate(deleteTarget.id);
  }, [deleteMutation, deleteTarget]);

  const handleEditorCancel = useCallback(() => {
    setShowEditor(false);
    setEditTemplate(null);
  }, []);

  const handleEditorSave = useCallback(
    (data: {
      name: string;
      subject: string;
      body_html: string;
      body_text?: string | null;
      available_variables?: string[];
    }) => {
      if (editTemplate) {
        updateMutation.mutate({ id: editTemplate.id, data });
      } else {
        createMutation.mutate(data as EmailTemplateInput);
      }
    },
    [editTemplate, updateMutation, createMutation],
  );

  if (showEditor) {
    return (
      <div className="stack stack--gap-6">
        <div className="admin-section__header">
          <div>
            <h2 className="admin-section__title">
              {editTemplate ? "Template bewerken" : "Nieuwe template"}
            </h2>
            <p className="admin-section__subtitle">
              {editTemplate ? "Wijzig de template-inhoud en instellingen" : "Maak een nieuwe e-mailtemplate aan"}
            </p>
          </div>
          <div className="admin-section__actions">
            <Button variant="outline" size="sm" onClick={handleEditorCancel}>
              Annuleren
            </Button>
          </div>
        </div>
        <EmailTemplateEditor
          template={editTemplate}
          onSave={handleEditorSave}
          onCancel={handleEditorCancel}
          isPending={createMutation.isPending || updateMutation.isPending}
        />
      </div>
    );
  }

  return (
    <div className="stack stack--gap-6">
      <div className="admin-section__header">
        <div>
          <h2 className="admin-section__title">E-mailtemplates</h2>
          <p className="admin-section__subtitle">Beheer herbruikbare e-mailtemplates</p>
        </div>
        <div className="admin-section__actions">
          <Button size="sm" onClick={handleNewClick}>
            <Plus className="icon icon--sm" />
            Nieuwe template
          </Button>
        </div>
      </div>

      {templates && templates.length > 0 && (
        <div className="admin-kpi-strip">
          <div className="admin-kpi-tile admin-kpi-tile--primary">
            <span className="admin-kpi-tile__label">Templates</span>
            <span className="admin-kpi-tile__value">{templates.length}</span>
          </div>
        </div>
      )}

      {isLoading ? (
        <p className="text-muted">Laden...</p>
      ) : !templates || templates.length === 0 ? (
        <p className="text-muted">
          Geen templates gevonden.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Naam</TableHead>
              <TableHead>Onderwerp</TableHead>
              <TableHead>Variabelen</TableHead>
              <TableHead className="table__head--right">Acties</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {templates.map((template) => (
              <TableRow key={template.id}>
                <TableCell className="table__cell--bold">
                  {template.name}
                  {template.organization_id === null && (
                    <Badge variant="outline" className="badge--inline">
                      <Globe className="icon icon--xs" />
                      Globaal
                    </Badge>
                  )}
                </TableCell>
                <TableCell>{template.subject}</TableCell>
                <TableCell>
                  <span className="text-caption">
                    {template.available_variables.length} variabelen
                  </span>
                </TableCell>
                <TableCell className="table__cell--right">
                  <div className="row row--end row--gap-1 row--center">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title="Bewerken"
                      onClick={() => handleEditClick(template)}
                    >
                      <Pencil className="icon icon--sm" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title="Verwijderen"
                      onClick={() => handleDeleteOpen(template)}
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

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={handleDeleteClose}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Template verwijderen</AlertDialogTitle>
            <AlertDialogDescription>
              Weet je zeker dat je &quot;{deleteTarget?.name}&quot; wilt
              verwijderen?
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
