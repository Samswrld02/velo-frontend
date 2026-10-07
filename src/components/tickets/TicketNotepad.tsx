"use client";

import { useState, useCallback, useEffect, useRef, type ChangeEvent, type KeyboardEvent } from "react";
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
import { MentionTextarea } from "@/components/tickets/MentionTextarea";
import {
  deserializeMentions,
  parseMentions,
  serializeMentions,
  type MentionableUser,
} from "@/lib/mentions";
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
  /** Notitie waar een mention-link naartoe wijst: wordt in beeld gescrold en kort opgelicht. */
  highlightedEntryId?: string;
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

/** Opgeslagen content → wat de gebruiker in de textarea ziet (mentions alleen bij tekst). */
function toEditableState(entry: TicketNotepadEntry): {
  text: string;
  mentions: MentionableUser[];
} {
  const content = entry.content ?? "";
  if (entry.entry_type !== "text") return { text: content, mentions: [] };
  return deserializeMentions(content);
}

function MentionContent({ content }: { content: string }) {
  return (
    <>
      {parseMentions(content).map((segment, index) =>
        segment.type === "mention" ? (
          <span key={index} className="notepad-entry__mention" data-user-id={segment.id}>
            @{segment.name}
          </span>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </>
  );
}

interface SortableEntryProps {
  entry: TicketNotepadEntry;
  isHighlighted: boolean;
  onUpdate: (entryId: string, data: { content?: string; language?: string }) => void;
  onDelete: (entryId: string) => void;
}

function SortableEntry({ entry, isHighlighted, onUpdate, onDelete }: SortableEntryProps) {
  const isText = entry.entry_type === "text";
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(() => toEditableState(entry).text);
  const [mentions, setMentions] = useState<MentionableUser[]>(
    () => toEditableState(entry).mentions,
  );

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

  useEffect(() => {
    if (!isHighlighted) return;
    document
      .getElementById(`notepad-entry-${entry.id}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [isHighlighted, entry.id]);

  const resetToSaved = useCallback(() => {
    const saved = toEditableState(entry);
    setValue(saved.text);
    setMentions(saved.mentions);
  }, [entry]);

  const handleBlur = useCallback(() => {
    setEditing(false);
    const content = isText ? serializeMentions(value, mentions) : value;
    if (content !== (entry.content ?? "")) {
      onUpdate(entry.id, { content });
    }
  }, [isText, value, mentions, entry.id, entry.content, onUpdate]);

  const handleMention = useCallback((user: MentionableUser) => {
    setMentions((current) =>
      current.some((m) => m.id === user.id) ? current : [...current, user],
    );
  }, []);

  const handleChange = useCallback(
    (e: ChangeEvent<HTMLTextAreaElement>) => {
      setValue(e.target.value);
    },
    [],
  );

  const handleStartEditing = useCallback(() => {
    if (entry.entry_type === "text" || entry.entry_type === "code") {
      resetToSaved();
      setEditing(true);
    }
  }, [entry.entry_type, resetToSaved]);

  const handleDelete = useCallback(() => {
    onDelete(entry.id);
  }, [entry.id, onDelete]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setEditing(false);
        resetToSaved();
      }
    },
    [resetToSaved],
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
      id={`notepad-entry-${entry.id}`}
      style={style}
      className={cn(
        "notepad-entry",
        isDragging && "notepad-entry--dragging",
        isHighlighted && "notepad-entry--highlighted",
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

        {editing && isText ? (
          <MentionTextarea
            value={value}
            onChange={setValue}
            onMention={handleMention}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            autoFocus
            aria-label="Notitie bewerken, typ @ om een collega te vermelden"
            className="notepad-entry__textarea"
            rows={Math.max(3, (value.match(/\n/g) ?? []).length + 1)}
          />
        ) : editing ? (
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
                {!entry.content
                  ? "Klik om te bewerken..."
                  : isText
                    ? <MentionContent content={entry.content} />
                    : entry.content}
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
  highlightedEntryId,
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
                  isHighlighted={entry.id === highlightedEntryId}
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
