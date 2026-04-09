"use client";

import { useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, X, Check, User, Save } from "lucide-react";
import { cn } from "@/lib/utils";
import { SavedViewsMenu } from "./SavedViewsMenu";
import type { SavedView } from "@/api/types";

interface AssigneeOption {
  id: string;
  name: string;
}

interface TicketFiltersProps {
  searchTerm: string;
  onSearchChange: (query: string) => void;
  statusFilter: string[];
  onStatusChange: (statuses: string[]) => void;
  priorityFilter: string[];
  onPriorityChange: (priorities: string[]) => void;
  assigneeFilter: string;
  onAssigneeFilterChange: (value: string) => void;
  assigneeOptions: AssigneeOption[];
  currentUserId: string | null;
  myQueueActive: boolean;
  onMyQueueToggle: () => void;
  savedViews: SavedView[];
  sharedViews: SavedView[];
  onSaveView: () => void;
  onApplyView: (view: SavedView) => void;
  onDeleteView: (id: string) => void;
  onRenameView: (id: string, name: string) => void;
  onSetDefault: (id: string, isDefault: boolean) => void;
  onShareView: (id: string, share: boolean) => void;
  activeInboxId: string;
}

const statusOptions = [
  { value: "new", label: "Nieuw" },
  { value: "in_progress", label: "In behandeling" },
  { value: "on_hold", label: "In wacht" },
  { value: "waiting_for_customer", label: "Wacht op klant" },
  { value: "resolved", label: "Opgelost" },
  { value: "closed", label: "Gesloten" },
];

const priorityOptions = [
  { value: "low", label: "Laag" },
  { value: "normal", label: "Normaal" },
  { value: "high", label: "Hoog" },
  { value: "critical", label: "Kritiek" },
];

export function TicketFilters({
  searchTerm,
  onSearchChange,
  statusFilter,
  onStatusChange,
  priorityFilter,
  onPriorityChange,
  assigneeFilter,
  onAssigneeFilterChange,
  assigneeOptions,
  currentUserId,
  myQueueActive,
  onMyQueueToggle,
  savedViews,
  sharedViews,
  onSaveView,
  onApplyView,
  onDeleteView,
  onRenameView,
  onSetDefault,
  onShareView,
  activeInboxId,
}: TicketFiltersProps) {
  const handleStatusToggle = useCallback(
    (status: string) => {
      const newFilters = statusFilter.includes(status)
        ? statusFilter.filter((s) => s !== status)
        : [...statusFilter, status];
      onStatusChange(newFilters);
    },
    [statusFilter, onStatusChange],
  );

  const handlePriorityToggle = useCallback(
    (priority: string) => {
      const newFilters = priorityFilter.includes(priority)
        ? priorityFilter.filter((p) => p !== priority)
        : [...priorityFilter, priority];
      onPriorityChange(newFilters);
    },
    [priorityFilter, onPriorityChange],
  );

  const isFiltered =
    assigneeFilter !== "all" ||
    statusFilter.length > 0 ||
    priorityFilter.length > 0;

  const getDisplayLabel = useCallback(() => {
    if (assigneeFilter === "all") return "Alle tickets";
    if (assigneeFilter === "mine") return "Mijn tickets";
    const assignee = assigneeOptions.find((a) => a.id === assigneeFilter);
    return assignee?.name || "Alle tickets";
  }, [assigneeFilter, assigneeOptions]);

  return (
    <div className="ticket-filters">
      <button
        type="button"
        className={cn(
          "ticket-filters__queue-toggle",
          myQueueActive && "ticket-filters__queue-toggle--active",
        )}
        onClick={onMyQueueToggle}
        title={myQueueActive ? "Alle tickets tonen" : "Mijn wachtrij tonen"}
      >
        <User className="icon icon--sm" />
        <span>{myQueueActive ? "Mijn wachtrij" : "Alle tickets"}</span>
      </button>

      <div className="ticket-filters__search">
        <Search className="ticket-filters__search-icon icon icon--sm" />
        <Input
          placeholder="Zoek tickets..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="ticket-filters__search-input"
        />
      </div>

      <Select value={assigneeFilter} onValueChange={(val) => { if (val !== null) onAssigneeFilterChange(val); }} disabled={myQueueActive}>
        <SelectTrigger
          className={cn(
            "ticket-filters__assignee-select",
            isFiltered && "ticket-filters__assignee-select--active",
            myQueueActive && "ticket-filters__assignee-select--disabled",
          )}
        >
          <div className="row row--gap-2">
            <SelectValue>{getDisplayLabel()}</SelectValue>
            {assigneeFilter !== "all" && <Check className="icon icon--sm ticket-filters__check-icon" />}
          </div>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Alle tickets</SelectItem>
          {currentUserId && (
            <SelectItem value="mine">Mijn tickets</SelectItem>
          )}
          {assigneeOptions.length > 0 && (
            <>
              <div className="ticket-filters__assignee-group-label">
                Medewerkers
              </div>
              {assigneeOptions.map((assignee) => (
                <SelectItem key={assignee.id} value={assignee.id}>
                  {assignee.name}
                </SelectItem>
              ))}
            </>
          )}
        </SelectContent>
      </Select>

      <Popover>
        <PopoverTrigger
          render={
            <Button
              variant="outline"
              className="ticket-filters__filter-btn"
            />
          }
        >
          <span>
            {statusFilter.length === 0
              ? "Alle statussen"
              : `${statusFilter.length} status${statusFilter.length > 1 ? "sen" : ""}`}
          </span>
          {statusFilter.length > 0 && (
            <X
              className="icon icon--sm ticket-filters__clear-icon"
              onClick={(e) => {
                e.stopPropagation();
                onStatusChange([]);
              }}
            />
          )}
        </PopoverTrigger>
        <PopoverContent className="ticket-filters__popover">
          <div className="ticket-filters__popover-list">
            <div className="ticket-filters__popover-title">Status</div>
            {statusOptions.map((option) => (
              <div key={option.value} className="ticket-filters__popover-item">
                <Checkbox
                  id={`status-${option.value}`}
                  checked={statusFilter.includes(option.value)}
                  onCheckedChange={() => handleStatusToggle(option.value)}
                />
                <label
                  htmlFor={`status-${option.value}`}
                  className="ticket-filters__popover-label"
                >
                  {option.label}
                </label>
              </div>
            ))}
          </div>
        </PopoverContent>
      </Popover>

      <Popover>
        <PopoverTrigger
          render={
            <Button
              variant="outline"
              className="ticket-filters__filter-btn"
            />
          }
        >
          <span>
            {priorityFilter.length === 0
              ? "Alle prioriteiten"
              : `${priorityFilter.length} prioriteit${priorityFilter.length > 1 ? "en" : ""}`}
          </span>
          {priorityFilter.length > 0 && (
            <X
              className="icon icon--sm ticket-filters__clear-icon"
              onClick={(e) => {
                e.stopPropagation();
                onPriorityChange([]);
              }}
            />
          )}
        </PopoverTrigger>
        <PopoverContent className="ticket-filters__popover">
          <div className="ticket-filters__popover-list">
            <div className="ticket-filters__popover-title">Prioriteit</div>
            {priorityOptions.map((option) => (
              <div key={option.value} className="ticket-filters__popover-item">
                <Checkbox
                  id={`priority-${option.value}`}
                  checked={priorityFilter.includes(option.value)}
                  onCheckedChange={() => handlePriorityToggle(option.value)}
                />
                <label
                  htmlFor={`priority-${option.value}`}
                  className="ticket-filters__popover-label"
                >
                  {option.label}
                </label>
              </div>
            ))}
          </div>
        </PopoverContent>
      </Popover>

      <SavedViewsMenu
        savedViews={savedViews}
        sharedViews={sharedViews}
        onApplyView={onApplyView}
        onDeleteView={onDeleteView}
        onRenameView={onRenameView}
        onSetDefault={onSetDefault}
        onShareView={onShareView}
        activeInboxId={activeInboxId}
      />

      <button
        type="button"
        className="ticket-filters__save-view-btn"
        onClick={onSaveView}
        title="Weergave opslaan"
      >
        <Save className="icon icon--sm" />
        <span>Opslaan</span>
      </button>
    </div>
  );
}
