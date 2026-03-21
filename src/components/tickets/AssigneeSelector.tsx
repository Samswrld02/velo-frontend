"use client";

import { useState, useCallback, useMemo, type ChangeEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { UserPlus, X } from "lucide-react";
import { getProfiles } from "@/api/profiles";
import type { TicketAssignee } from "@/api/types";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";

interface AssigneeSelectorProps {
  assignees: TicketAssignee[];
  onAdd: (userId: string) => void;
  onRemove: (assigneeId: string) => void;
}

export function AssigneeSelector({
  assignees,
  onAdd,
  onRemove,
}: AssigneeSelectorProps) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);

  const { data: profiles = [] } = useQuery({
    queryKey: ["profiles"],
    queryFn: getProfiles,
  });

  const assignedUserIds = useMemo(
    () => new Set(assignees.map((a) => a.user_id)),
    [assignees],
  );

  const filteredProfiles = useMemo(() => {
    return profiles.filter((p) => {
      if (assignedUserIds.has(p.id)) return false;
      if (!search) return true;
      const q = search.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q)
      );
    });
  }, [profiles, assignedUserIds, search]);

  const handleAdd = useCallback(
    (userId: string) => {
      onAdd(userId);
      setSearch("");
      setOpen(false);
    },
    [onAdd],
  );

  const handleRemove = useCallback(
    (assigneeId: string) => {
      onRemove(assigneeId);
    },
    [onRemove],
  );

  const handleSearchChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      setSearch(e.target.value);
    },
    [],
  );

  const handleOpenChange = useCallback((nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) setSearch("");
  }, []);

  return (
    <div className="assignee-selector">
      <div className="assignee-selector__chips">
        {assignees.map((assignee) => (
          <div
            key={assignee.id}
            className="assignee-selector__chip"
          >
            <Avatar size="sm">
              <AvatarFallback>
                {assignee.user.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <span className="assignee-selector__chip-name">
              {assignee.user.name}
            </span>
            <button
              type="button"
              onClick={() => handleRemove(assignee.id)}
              className="assignee-selector__chip-remove"
              aria-label={`${assignee.user.name} verwijderen`}
            >
              <X className="icon icon--xs" />
            </button>
          </div>
        ))}
      </div>

      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger
          render={
            <Button variant="ghost" size="sm" className="btn--compact" />
          }
        >
          <UserPlus className="icon icon--sm" />
          Medewerker toevoegen
        </PopoverTrigger>
        <PopoverContent align="start" className="assignee-selector__popover">
          <Input
            placeholder="Zoek medewerker..."
            value={search}
            onChange={handleSearchChange}
            className="input--sm"
          />
          <div className="assignee-selector__list">
            {filteredProfiles.length === 0 ? (
              <p className="assignee-selector__empty text-muted">
                Geen medewerkers gevonden.
              </p>
            ) : (
              filteredProfiles.map((profile) => (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => handleAdd(profile.id)}
                  className="assignee-selector__option"
                >
                  <Avatar size="sm">
                    <AvatarFallback>
                      {profile.name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="assignee-selector__option-info">
                    <div className="assignee-selector__option-name">{profile.name}</div>
                    <div className="assignee-selector__option-email text-muted">{profile.email}</div>
                  </div>
                </button>
              ))
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
