"use client";

import { useCallback, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Inbox, SavedViewFilterConfig } from "@/api/types";

const statusLabels: Record<string, string> = {
  new: "Nieuw",
  in_progress: "In behandeling",
  on_hold: "In wacht",
  resolved: "Opgelost",
  closed: "Gesloten",
};

const priorityLabels: Record<string, string> = {
  low: "Laag",
  normal: "Normaal",
  high: "Hoog",
  critical: "Kritiek",
};

interface SaveViewDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (
    name: string,
    isDefault: boolean,
    defaultInboxId: string | null,
  ) => void;
  currentFilterConfig: SavedViewFilterConfig;
  currentInboxId: string;
  inboxes: Inbox[];
  saving?: boolean;
}

export function SaveViewDialog({
  open,
  onClose,
  onSave,
  currentFilterConfig,
  currentInboxId,
  inboxes,
  saving,
}: SaveViewDialogProps) {
  const [name, setName] = useState("");
  const [isDefault, setIsDefault] = useState(false);
  const [defaultInboxId, setDefaultInboxId] = useState<string>(
    currentInboxId === "all" ? "__all__" : currentInboxId,
  );

  const handleSave = useCallback(() => {
    if (!name.trim()) return;
    onSave(
      name.trim(),
      isDefault,
      isDefault ? (defaultInboxId === "__all__" ? null : defaultInboxId) : null,
    );
    setName("");
    setIsDefault(false);
  }, [name, isDefault, defaultInboxId, onSave]);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        onClose();
        setName("");
        setIsDefault(false);
        setDefaultInboxId(currentInboxId === "all" ? "__all__" : currentInboxId);
      }
    },
    [onClose, currentInboxId],
  );

  const filterSummaryParts: string[] = [];
  if (currentFilterConfig.status?.length) {
    filterSummaryParts.push(
      `Status: ${currentFilterConfig.status.map((s) => statusLabels[s] ?? s).join(", ")}`,
    );
  }
  if (currentFilterConfig.priority?.length) {
    filterSummaryParts.push(
      `Prioriteit: ${currentFilterConfig.priority.map((p) => priorityLabels[p] ?? p).join(", ")}`,
    );
  }
  if (currentFilterConfig.assignee_id) {
    filterSummaryParts.push("Medewerker: gefilterd");
  }
  if (currentFilterConfig.search) {
    filterSummaryParts.push(`Zoekterm: "${currentFilterConfig.search}"`);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="save-view-dialog">
        <DialogHeader>
          <DialogTitle>Weergave opslaan</DialogTitle>
          <DialogDescription>
            Sla de huidige filterconfiguratie op als een weergave.
          </DialogDescription>
        </DialogHeader>

        <div className="save-view-dialog__body">
          <div className="save-view-dialog__field">
            <label
              htmlFor="save-view-name"
              className="save-view-dialog__label"
            >
              Naam
            </label>
            <Input
              id="save-view-name"
              placeholder="Bijv. Mijn openstaande tickets"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </div>

          {filterSummaryParts.length > 0 && (
            <div className="save-view-dialog__filter-summary">
              <span className="save-view-dialog__filter-summary-label">
                Filters:
              </span>
              <span>{filterSummaryParts.join(" · ")}</span>
            </div>
          )}

          <div className="save-view-dialog__default-section">
            <div className="save-view-dialog__default-check">
              <Checkbox
                id="save-view-default"
                checked={isDefault}
                onCheckedChange={(checked) => setIsDefault(!!checked)}
              />
              <label htmlFor="save-view-default">
                Instellen als standaard voor
              </label>
            </div>
            {isDefault && (
              <Select
                value={defaultInboxId}
                onValueChange={(val) => {
                  if (val !== null) setDefaultInboxId(val);
                }}
              >
                <SelectTrigger className="save-view-dialog__inbox-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Alle tickets</SelectItem>
                  {inboxes.map((inbox) => (
                    <SelectItem key={inbox.id} value={inbox.id}>
                      {inbox.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Annuleren
          </Button>
          <Button
            onClick={handleSave}
            disabled={!name.trim() || saving}
          >
            {saving ? "Opslaan..." : "Opslaan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
