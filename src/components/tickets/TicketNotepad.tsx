"use client";

import { useState, useCallback, useRef } from "react";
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
} from "lucide-react";
import type { TicketNotepadEntry } from "@/api/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface TicketNotepadProps {
  entries: TicketNotepadEntry[];
  onAdd: (entryType: "text" | "code" | "file" | "image", file?: File) => void;
  onUpdate: (entryId: string, content: string) => void;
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
      return <Code className="h-3.5 w-3.5 text-muted-foreground" />;
    case "file":
      return <FileText className="h-3.5 w-3.5 text-muted-foreground" />;
    case "image":
      return <ImageIcon className="h-3.5 w-3.5 text-muted-foreground" />;
    default:
      return <FileText className="h-3.5 w-3.5 text-muted-foreground" />;
  }
}

interface SortableEntryProps {
  entry: TicketNotepadEntry;
  onUpdate: (entryId: string, content: string) => void;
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
      onUpdate(entry.id, value);
    }
  }, [value, entry.id, entry.content, onUpdate]);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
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
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") {
        setEditing(false);
        setValue(entry.content ?? "");
      }
    },
    [entry.content],
  );

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "group flex items-start gap-1.5 rounded-md border bg-card p-2 text-sm",
        isDragging && "opacity-50",
      )}
    >
      <button
        type="button"
        className="mt-0.5 cursor-grab touch-none text-muted-foreground hover:text-foreground shrink-0"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-4 w-4" />
      </button>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1 mb-1">
          <NotepadEntryIcon entryType={entry.entry_type} />
          <span className="text-xs text-muted-foreground capitalize">
            {entry.entry_type}
          </span>
        </div>

        {editing ? (
          <textarea
            value={value}
            onChange={handleChange}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            autoFocus
            className={cn(
              "w-full resize-none rounded-md border bg-background px-2 py-1.5 text-xs outline-none focus:border-ring focus:ring-1 focus:ring-ring/50",
              entry.entry_type === "code" && "font-mono",
            )}
            rows={Math.max(3, (value.match(/\n/g) ?? []).length + 1)}
          />
        ) : (
          <div
            onClick={handleStartEditing}
            className={cn(
              "cursor-pointer rounded-md px-2 py-1.5 text-xs hover:bg-muted/50 transition-colors whitespace-pre-wrap break-words",
              entry.entry_type === "code" &&
                "font-mono bg-muted/30 rounded-md",
              !entry.content && "text-muted-foreground italic",
            )}
          >
            {entry.content || "Klik om te bewerken..."}
          </div>
        )}

        {entry.entry_type === "image" && entry.file_url && (
          <img
            src={entry.file_url}
            alt={entry.file_name ?? "Afbeelding"}
            className="mt-1 max-w-full h-auto rounded-md max-h-48 object-contain"
          />
        )}

        {entry.entry_type === "file" && entry.file_url && (
          <a
            href={entry.file_url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-block text-xs text-primary hover:underline"
          >
            {entry.file_name ?? "Bestand downloaden"}
          </a>
        )}
      </div>

      <button
        type="button"
        onClick={handleDelete}
        className="mt-0.5 shrink-0 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
        aria-label="Notitie verwijderen"
      >
        <Trash2 className="h-3.5 w-3.5" />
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
  const fileInputRef = useRef<HTMLInputElement>(null!);
  const imageInputRef = useRef<HTMLInputElement>(null!);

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
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) onAdd("file", file);
      e.target.value = "";
    },
    [onAdd],
  );

  const handleImageChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) onAdd("image", file);
      e.target.value = "";
    },
    [onAdd],
  );

  return (
    <div className="space-y-2">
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
            <div className="space-y-1.5">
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
        <p className="text-center py-4 text-xs text-muted-foreground">
          Nog geen notities. Voeg een notitie toe.
        </p>
      )}

      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={handleFileChange}
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleImageChange}
      />

      <div className="flex gap-1.5">
        <Button
          variant="ghost"
          size="sm"
          className="h-7 gap-1 text-xs"
          onClick={handleAddText}
        >
          <Plus className="h-3.5 w-3.5" />
          Tekst
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 gap-1 text-xs"
          onClick={handleAddCode}
        >
          <Plus className="h-3.5 w-3.5" />
          Code
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 gap-1 text-xs"
          onClick={handleFileClick}
        >
          <Upload className="h-3.5 w-3.5" />
          Bestand
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 gap-1 text-xs"
          onClick={handleImageClick}
        >
          <ImageIcon className="h-3.5 w-3.5" />
          Afbeelding
        </Button>
      </div>
    </div>
  );
}
