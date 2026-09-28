"use client";

import { useState, useCallback, useRef, type ChangeEvent, type KeyboardEvent } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  GripVertical,
  Plus,
  Trash2,
  FileText,
  Code,
  ImageIcon,
  Upload,
  Download,
} from "lucide-react";
import type { TicketNotepadEntry } from "@/api/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const SUPPORTED_LANGUAGES = [
  "plaintext",
  "javascript",
  "typescript",
  "python",
  "html",
  "css",
  "json",
  "sql",
  "bash",
] as const;

interface TicketNotepadProps {
  entries: TicketNotepadEntry[];
  onAdd: (entryType: "text" | "code" | "file" | "image", file?: File) => void;
  onUpdate: (entryId: string, data: { content?: string; language?: string }) => void;
  onDelete: (entryId: string) => void;
  onReorder: (entryIds: string[]) => void;
}

function NotepadEntryIcon({
  entryType,
}: {
  entryType: TicketNotepadEntry["entry_type"];
}) {
  switch (entryType) {
    case "code":
      return <Code className="icon icon--sm notepad-entry__type-icon" />;
    case "file":
      return <FileText className="icon icon--sm notepad-entry__type-icon" />;
    case "image":
      return <ImageIcon className="icon icon--sm notepad-entry__type-icon" />;
    default:
      return <FileText className="icon icon--sm notepad-entry__type-icon" />;
  }
}

interface SortableEntryProps {
  entry: TicketNotepadEntry;
  onUpdate: (entryId: string, data: { content?: string; language?: string }) => void;
  onDelete: (entryId: string) => void;
}

function SortableEntry({ entry, onUpdate, onDelete }: SortableEntryProps) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(entry.content ?? "");

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: entry.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const handleBlur = useCallback(() => {
    setEditing(false);
    if (value !== (entry.content ?? "")) {
      onUpdate(entry.id, { content: value });
    }
  }, [value, entry.id, entry.content, onUpdate]);

  const handleChange = useCallback(
    (e: ChangeEvent<HTMLTextAreaElement>) => {
      setValue(e.target.value);
    },
    [],
  );

  const handleStartEditing = useCallback(() => {
    if (entry.entry_type === "text" || entry.entry_type === "code") {
      setEditing(true);
    }
  }, [entry.entry_type]);

  const handleDelete = useCallback(() => {
    onDelete(entry.id);
  }, [entry.id, onDelete]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setEditing(false);
        setValue(entry.content ?? "");
      }
    },
    [entry.content],
  );

  const handleLanguageChange = useCallback(
    (e: ChangeEvent<HTMLSelectElement>) => {
      onUpdate(entry.id, { language: e.target.value });
    },
    [entry.id, onUpdate],
  );

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "notepad-entry",
        isDragging && "notepad-entry--dragging",
        `notepad-entry--${entry.entry_type}`,
      )}
    >
      <button
        type="button"
        className="notepad-entry__drag-handle"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="icon icon--sm" />
      </button>

      <div className="notepad-entry__body">
        <div className="notepad-entry__type-row">
          <NotepadEntryIcon entryType={entry.entry_type} />
          <span className="notepad-entry__type-label">
            {entry.entry_type === "text" ? "Tekst" : entry.entry_type === "file" ? "Bestand" : entry.entry_type === "image" ? "Afbeelding" : "Code"}
          </span>
          {entry.entry_type === "code" && (
            <select
              className="notepad-entry__language-select"
              value={entry.language ?? "plaintext"}
              onChange={handleLanguageChange}
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          )}
        </div>

        {editing ? (
          <textarea
            value={value}
            onChange={handleChange}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            autoFocus
            className={cn(
              "notepad-entry__textarea",
              entry.entry_type === "code" && "notepad-entry__textarea--code",
            )}
            rows={Math.max(3, (value.match(/\n/g) ?? []).length + 1)}
          />
        ) : (
          <>
            {(entry.entry_type === "text" || entry.entry_type === "code") && (
              <div
                onClick={handleStartEditing}
                className={cn(
                  "notepad-entry__display",
                  entry.entry_type === "code" && "notepad-entry__display--code",
                  !entry.content && "notepad-entry__display--empty",
                )}
              >
                {entry.content || "Klik om te bewerken..."}
              </div>
            )}
          </>
        )}

        {entry.entry_type === "image" && entry.file_url && (
          // eslint-disable-next-line @next/next/no-img-element -- user-uploaded URL from any host
          <img
            src={entry.file_url}
            alt={entry.file_name ?? "Afbeelding"}
            className="notepad-entry__image"
          />
        )}

        {entry.entry_type === "file" && entry.file_url && (
          <a
            href={entry.file_url}
            target="_blank"
            rel="noopener noreferrer"
            className="notepad-entry__file-link"
          >
            <Download className="icon icon--sm notepad-entry__file-icon" />
            <span className="notepad-entry__file-name">
              {entry.file_name ?? "Bestand"}
            </span>
            <span className="notepad-entry__file-download-label">Downloaden</span>
          </a>
        )}
      </div>

      <button
        type="button"
        onClick={handleDelete}
        className="notepad-entry__delete-btn"
        aria-label="Notitie verwijderen"
      >
        <Trash2 className="icon icon--sm" />
      </button>
    </div>
  );
}

export function TicketNotepad({
  entries,
  onAdd,
  onUpdate,
  onDelete,
  onReorder,
}: TicketNotepadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;

      const oldIndex = entries.findIndex((e) => e.id === active.id);
      const newIndex = entries.findIndex((e) => e.id === over.id);
      if (oldIndex === -1 || newIndex === -1) return;

      const reordered = arrayMove(entries, oldIndex, newIndex);
      onReorder(reordered.map((e) => e.id));
    },
    [entries, onReorder],
  );

  const handleAddText = useCallback(() => {
    onAdd("text");
  }, [onAdd]);

  const handleAddCode = useCallback(() => {
    onAdd("code");
  }, [onAdd]);

  const handleFileClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleImageClick = useCallback(() => {
    imageInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) onAdd("file", file);
      e.target.value = "";
    },
    [onAdd],
  );

  const handleImageChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) onAdd("image", file);
      e.target.value = "";
    },
    [onAdd],
  );

  return (
    <div className="ticket-notepad">
      {entries.length > 0 ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={entries.map((e) => e.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="ticket-notepad__entries">
              {entries.map((entry) => (
                <SortableEntry
                  key={entry.id}
                  entry={entry}
                  onUpdate={onUpdate}
                  onDelete={onDelete}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      ) : (
        <p className="ticket-notepad__empty text-muted">
          Nog geen notities. Voeg een notitie toe.
        </p>
      )}

      <input
        ref={fileInputRef}
        type="file"
        className="visually-hidden"
        onChange={handleFileChange}
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="visually-hidden"
        onChange={handleImageChange}
      />

      <div className="ticket-notepad__actions">
        <Button
          variant="ghost"
          size="sm"
          className="btn--compact"
          onClick={handleAddText}
        >
          <Plus className="icon icon--sm" />
          Tekst
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="btn--compact"
          onClick={handleAddCode}
        >
          <Plus className="icon icon--sm" />
          Code
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="btn--compact"
          onClick={handleFileClick}
        >
          <Upload className="icon icon--sm" />
          Bestand
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="btn--compact"
          onClick={handleImageClick}
        >
          <ImageIcon className="icon icon--sm" />
          Afbeelding
        </Button>
      </div>
    </div>
  );
}
