"use client";

import { useCallback, useState } from "react";
import {
  CheckCircle,
  AlertTriangle,
  UserPlus,
  UserMinus,
  Tag,
  GitMerge,
  X,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ConfirmBulkActionDialog } from "@/components/tickets/ConfirmBulkActionDialog";

interface BulkActionBarProps {
  selectedCount: number;
  onStatusChange: (status: string) => void;
  onPriorityChange: (priority: string) => void;
  onAssign: (assigneeId: string) => void;
  onUnassign: () => void;
  onAddTags: (tags: string[]) => void;
  onRemoveTags: (tags: string[]) => void;
  onMerge: () => void;
  onClearSelection: () => void;
  assigneeOptions: { id: string; name: string }[];
  tags: { name: string; color: string }[];
  disabled?: boolean;
}

const STATUS_OPTIONS = [
  { value: "new", label: "Nieuw" },
  { value: "in_progress", label: "In behandeling" },
  { value: "on_hold", label: "In wacht" },
  { value: "resolved", label: "Opgelost" },
  { value: "closed", label: "Gesloten" },
];

const PRIORITY_OPTIONS = [
  { value: "low", label: "Laag" },
  { value: "normal", label: "Normaal" },
  { value: "high", label: "Hoog" },
  { value: "critical", label: "Kritiek" },
];

export function BulkActionBar({
  selectedCount,
  onStatusChange,
  onPriorityChange,
  onAssign,
  onUnassign,
  onAddTags,
  onRemoveTags,
  onMerge,
  onClearSelection,
  assigneeOptions,
  tags,
  disabled,
}: BulkActionBarProps) {
  const [showUnassignConfirm, setShowUnassignConfirm] = useState(false);

  const handleUnassignRequest = useCallback(() => {
    setShowUnassignConfirm(true);
  }, []);

  const handleUnassignConfirm = useCallback(() => {
    onUnassign();
    setShowUnassignConfirm(false);
  }, [onUnassign]);

  const handleUnassignClose = useCallback(() => {
    setShowUnassignConfirm(false);
  }, []);

  if (selectedCount === 0) return null;

  return (
    <div className="bulk-action-bar">
      <span className="bulk-action-bar__count">
        {selectedCount} geselecteerd
      </span>
      <div className="bulk-action-bar__separator" />
      <div className="bulk-action-bar__actions">
        <StatusPopover
          onSelect={onStatusChange}
          disabled={disabled}
          selectedCount={selectedCount}
        />
        <PriorityPopover onSelect={onPriorityChange} disabled={disabled} />
        <AssignPopover options={assigneeOptions} onSelect={onAssign} disabled={disabled} />
        <button
          className="bulk-action-bar__btn"
          onClick={handleUnassignRequest}
          disabled={disabled}
        >
          <UserMinus />
          Toewijzing opheffen
        </button>
        <TagPopover tags={tags} onAdd={onAddTags} onRemove={onRemoveTags} disabled={disabled} />
        {selectedCount >= 2 && (
          <button
            className="bulk-action-bar__btn"
            onClick={onMerge}
            disabled={disabled}
          >
            <GitMerge />
            Samenvoegen
          </button>
        )}
      </div>
      <button className="bulk-action-bar__clear" onClick={onClearSelection}>
        <X />
        Wissen
      </button>

      <ConfirmBulkActionDialog
        open={showUnassignConfirm}
        onClose={handleUnassignClose}
        onConfirm={handleUnassignConfirm}
        title="Toewijzing opheffen"
        description={`De toewijzing van ${selectedCount} ticket(s) wordt opgeheven.`}
        loading={disabled}
        confirmLabel="Opheffen"
      />
    </div>
  );
}

function StatusPopover({
  onSelect,
  disabled,
  selectedCount,
}: {
  onSelect: (status: string) => void;
  disabled?: boolean;
  selectedCount: number;
}) {
  const [open, setOpen] = useState(false);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);

  const handleSelect = useCallback(
    (value: string) => {
      if (value === "closed") {
        setOpen(false);
        setShowCloseConfirm(true);
        return;
      }
      onSelect(value);
      setOpen(false);
    },
    [onSelect],
  );

  const handleCloseConfirm = useCallback(() => {
    onSelect("closed");
    setShowCloseConfirm(false);
  }, [onSelect]);

  const handleCloseCancel = useCallback(() => {
    setShowCloseConfirm(false);
  }, []);

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={<button className="bulk-action-bar__btn" disabled={disabled} />}
        >
          <CheckCircle />
          Status
        </PopoverTrigger>
        <PopoverContent className="ticket-filters__popover">
          <div className="ticket-filters__popover-list">
            <span className="ticket-filters__popover-title">Status wijzigen</span>
            {STATUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                className="ticket-filters__popover-label"
                onClick={() => handleSelect(opt.value)}
                style={{ display: "block", width: "100%", textAlign: "left", padding: "4px 0", background: "none", border: "none", cursor: "pointer" }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>

      <ConfirmBulkActionDialog
        open={showCloseConfirm}
        onClose={handleCloseCancel}
        onConfirm={handleCloseConfirm}
        title="Tickets sluiten"
        description={`${selectedCount} ticket(s) worden gesloten. Gesloten tickets worden meegenomen in rapportages.`}
        loading={disabled}
        confirmLabel="Sluiten"
      />
    </>
  );
}

function PriorityPopover({
  onSelect,
  disabled,
}: {
  onSelect: (priority: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);

  const handleSelect = useCallback(
    (value: string) => {
      onSelect(value);
      setOpen(false);
    },
    [onSelect],
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={<button className="bulk-action-bar__btn" disabled={disabled} />}
      >
        <AlertTriangle />
        Prioriteit
      </PopoverTrigger>
      <PopoverContent className="ticket-filters__popover">
        <div className="ticket-filters__popover-list">
          <span className="ticket-filters__popover-title">Prioriteit wijzigen</span>
          {PRIORITY_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              className="ticket-filters__popover-label"
              onClick={() => handleSelect(opt.value)}
              style={{ display: "block", width: "100%", textAlign: "left", padding: "4px 0", background: "none", border: "none", cursor: "pointer" }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function AssignPopover({
  options,
  onSelect,
  disabled,
}: {
  options: { id: string; name: string }[];
  onSelect: (assigneeId: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);

  const handleSelect = useCallback(
    (id: string) => {
      onSelect(id);
      setOpen(false);
    },
    [onSelect],
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={<button className="bulk-action-bar__btn" disabled={disabled} />}
      >
        <UserPlus />
        Toewijzen
      </PopoverTrigger>
      <PopoverContent className="ticket-filters__popover">
        <div className="ticket-filters__popover-list">
          <span className="ticket-filters__popover-title">Toewijzen aan</span>
          {options.map((opt) => (
            <button
              key={opt.id}
              className="ticket-filters__popover-label"
              onClick={() => handleSelect(opt.id)}
              style={{ display: "block", width: "100%", textAlign: "left", padding: "4px 0", background: "none", border: "none", cursor: "pointer" }}
            >
              {opt.name}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function TagPopover({
  tags,
  onAdd,
  onRemove,
  disabled,
}: {
  tags: { name: string; color: string }[];
  onAdd: (tags: string[]) => void;
  onRemove: (tags: string[]) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);

  const handleAdd = useCallback(
    (tagName: string) => {
      onAdd([tagName]);
      setOpen(false);
    },
    [onAdd],
  );

  const handleRemove = useCallback(
    (tagName: string) => {
      onRemove([tagName]);
      setOpen(false);
    },
    [onRemove],
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={<button className="bulk-action-bar__btn" disabled={disabled} />}
      >
        <Tag />
        Tags
      </PopoverTrigger>
      <PopoverContent className="ticket-filters__popover">
        <div className="ticket-filters__popover-list">
          <span className="ticket-filters__popover-title">Tag toevoegen</span>
          {tags.map((tag) => (
            <button
              key={`add-${tag.name}`}
              className="ticket-filters__popover-label"
              onClick={() => handleAdd(tag.name)}
              style={{ display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left", padding: "4px 0", background: "none", border: "none", cursor: "pointer" }}
            >
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: "50%",
                  background: tag.color,
                  flexShrink: 0,
                }}
              />
              {tag.name}
            </button>
          ))}
          {tags.length > 0 && (
            <>
              <span className="ticket-filters__popover-title" style={{ marginTop: 8 }}>Tag verwijderen</span>
              {tags.map((tag) => (
                <button
                  key={`remove-${tag.name}`}
                  className="ticket-filters__popover-label"
                  onClick={() => handleRemove(tag.name)}
                  style={{ display: "flex", alignItems: "center", gap: "8px", width: "100%", textAlign: "left", padding: "4px 0", background: "none", border: "none", cursor: "pointer", opacity: 0.7 }}
                >
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      background: tag.color,
                      flexShrink: 0,
                    }}
                  />
                  {tag.name}
                </button>
              ))}
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
