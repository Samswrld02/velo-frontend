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
import { Search, X, Check } from "lucide-react";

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
}

const statusOptions = [
  { value: "new", label: "Nieuw" },
  { value: "in_progress", label: "In behandeling" },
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
    <div className="flex flex-col sm:flex-row gap-4">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Zoek tickets..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9"
        />
      </div>

      <Select value={assigneeFilter} onValueChange={(val) => { if (val !== null) onAssigneeFilterChange(val); }}>
        <SelectTrigger
          className={`w-full sm:w-[200px] ${isFiltered ? "border-primary" : ""}`}
        >
          <div className="flex items-center gap-2">
            <SelectValue>{getDisplayLabel()}</SelectValue>
            {assigneeFilter !== "all" && <Check className="h-4 w-4 text-primary" />}
          </div>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Alle tickets</SelectItem>
          {currentUserId && (
            <SelectItem value="mine">Mijn tickets</SelectItem>
          )}
          {assigneeOptions.length > 0 && (
            <>
              <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground border-t mt-1 pt-2">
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
              className="w-full sm:w-[200px] justify-between"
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
              className="h-4 w-4 ml-2"
              onClick={(e) => {
                e.stopPropagation();
                onStatusChange([]);
              }}
            />
          )}
        </PopoverTrigger>
        <PopoverContent className="w-[200px] p-3">
          <div className="space-y-2">
            <div className="font-medium text-sm mb-2">Status</div>
            {statusOptions.map((option) => (
              <div key={option.value} className="flex items-center space-x-2">
                <Checkbox
                  id={`status-${option.value}`}
                  checked={statusFilter.includes(option.value)}
                  onCheckedChange={() => handleStatusToggle(option.value)}
                />
                <label
                  htmlFor={`status-${option.value}`}
                  className="text-sm cursor-pointer flex-1"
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
              className="w-full sm:w-[200px] justify-between"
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
              className="h-4 w-4 ml-2"
              onClick={(e) => {
                e.stopPropagation();
                onPriorityChange([]);
              }}
            />
          )}
        </PopoverTrigger>
        <PopoverContent className="w-[200px] p-3">
          <div className="space-y-2">
            <div className="font-medium text-sm mb-2">Prioriteit</div>
            {priorityOptions.map((option) => (
              <div key={option.value} className="flex items-center space-x-2">
                <Checkbox
                  id={`priority-${option.value}`}
                  checked={priorityFilter.includes(option.value)}
                  onCheckedChange={() => handlePriorityToggle(option.value)}
                />
                <label
                  htmlFor={`priority-${option.value}`}
                  className="text-sm cursor-pointer flex-1"
                >
                  {option.label}
                </label>
              </div>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
