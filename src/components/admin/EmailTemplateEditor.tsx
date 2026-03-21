"use client";

import { useState, useCallback, type ChangeEvent } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RichTextEditor } from "@/components/tickets/RichTextEditor";
import type { EmailTemplate } from "@/api/types";

function VariableBadge({
  variable,
  isActive,
  onToggle,
}: {
  variable: string;
  isActive: boolean;
  onToggle: (variable: string) => void;
}) {
  const handleClick = useCallback(() => {
    onToggle(variable);
  }, [onToggle, variable]);

  return (
    <Badge
      variant={isActive ? "default" : "outline"}
      className="badge--clickable"
      onClick={handleClick}
    >
      {`{${variable}}`}
    </Badge>
  );
}

function InsertVariableButton({
  variable,
  onInsert,
}: {
  variable: string;
  onInsert: (variable: string) => void;
}) {
  const handleClick = useCallback(() => {
    onInsert(variable);
  }, [onInsert, variable]);

  return (
    <Button
      variant="ghost"
      size="xs"
      onClick={handleClick}
      title={`Voeg {${variable}} toe aan onderwerp`}
    >
      + {`{${variable}}`}
    </Button>
  );
}

const COMMON_VARIABLES = [
  "ticket_number",
  "subject",
  "requester_name",
  "requester_email",
  "inbox_name",
  "assignee_name",
  "organization_name",
  "reaction",
];

interface EmailTemplateEditorProps {
  template?: EmailTemplate | null;
  onSave: (data: {
    name: string;
    subject: string;
    body_html: string;
    body_text?: string | null;
    available_variables?: string[];
  }) => void;
  onCancel: () => void;
  isPending?: boolean;
}

export function EmailTemplateEditor({
  template,
  onSave,
  onCancel,
  isPending = false,
}: EmailTemplateEditorProps) {
  const [name, setName] = useState(template?.name ?? "");
  const [subject, setSubject] = useState(template?.subject ?? "");
  const [bodyHtml, setBodyHtml] = useState(template?.body_html ?? "");
  const [variables, setVariables] = useState<string[]>(
    template?.available_variables ?? [],
  );

  const handleNameChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => setName(e.target.value),
    [],
  );

  const handleSubjectChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => setSubject(e.target.value),
    [],
  );

  const handleBodyChange = useCallback((html: string) => {
    setBodyHtml(html);
  }, []);

  const handleToggleVariable = useCallback((variable: string) => {
    setVariables((prev) =>
      prev.includes(variable)
        ? prev.filter((v) => v !== variable)
        : [...prev, variable],
    );
  }, []);

  const handleInsertVariable = useCallback(
    (variable: string) => {
      // Insert variable at cursor position by appending to subject
      setSubject((prev) => prev + `{${variable}}`);
    },
    [],
  );

  const handleSave = useCallback(() => {
    onSave({
      name,
      subject,
      body_html: bodyHtml,
      available_variables: variables,
    });
  }, [onSave, name, subject, bodyHtml, variables]);

  return (
    <div className="admin-panel">
      <div className="form-field">
        <Label htmlFor="template-name">Naam</Label>
        <Input
          id="template-name"
          value={name}
          onChange={handleNameChange}
          placeholder="Template naam..."
        />
      </div>

      <div className="form-field">
        <Label htmlFor="template-subject">Onderwerp</Label>
        <Input
          id="template-subject"
          value={subject}
          onChange={handleSubjectChange}
          placeholder="E-mail onderwerp..."
        />
      </div>

      <div className="form-field">
        <Label>Beschikbare variabelen</Label>
        <div className="row row--wrap row--gap-1">
          {COMMON_VARIABLES.map((v) => (
            <VariableBadge
              key={v}
              variable={v}
              isActive={variables.includes(v)}
              onToggle={handleToggleVariable}
            />
          ))}
        </div>
        <div className="row row--wrap row--gap-1">
          {variables.map((v) => (
            <InsertVariableButton
              key={v}
              variable={v}
              onInsert={handleInsertVariable}
            />
          ))}
        </div>
      </div>

      <div className="form-field">
        <Label>Inhoud (HTML)</Label>
        <RichTextEditor
          content={bodyHtml}
          onChange={handleBodyChange}
          placeholder="Template inhoud..."
        />
      </div>

      <div className="row row--end row--gap-2">
        <Button variant="outline" onClick={onCancel}>
          Annuleren
        </Button>
        <Button
          onClick={handleSave}
          disabled={isPending || !name || !subject || !bodyHtml}
        >
          {isPending ? "Opslaan..." : "Opslaan"}
        </Button>
      </div>
    </div>
  );
}
