"use client";

import { useState, useCallback, useMemo } from "react";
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
  ticketId: string;
  assignees: TicketAssignee[];
  onAdd: (userId: string) => void;
  onRemove: (assigneeId: string) => void;
}

export function AssigneeSelector({
  ticketId,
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
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setSearch(e.target.value);
    },
    [],
  );

  const handleOpenChange = useCallback((nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) setSearch("");
  }, []);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {assignees.map((assignee) => (
          <div
            key={assignee.id}
            className="flex items-center gap-1.5 rounded-full bg-muted px-2 py-0.5 text-xs"
          >
            <Avatar size="sm">
              <AvatarFallback>
                {assignee.user.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <span className="max-w-[120px] truncate">
              {assignee.user.name}
            </span>
            <button
              type="button"
              onClick={() => handleRemove(assignee.id)}
              className="ml-0.5 rounded-full hover:bg-foreground/10 p-0.5 transition-colors"
              aria-label={`${assignee.user.name} verwijderen`}
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>

      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger
          render={
            <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" />
          }
        >
          <UserPlus className="h-3.5 w-3.5" />
          Medewerker toevoegen
        </PopoverTrigger>
        <PopoverContent align="start" className="w-64 p-2">
          <Input
            placeholder="Zoek medewerker..."
            value={search}
            onChange={handleSearchChange}
            className="h-7 text-xs"
          />
          <div className="mt-1.5 max-h-48 overflow-y-auto">
            {filteredProfiles.length === 0 ? (
              <p className="py-2 text-center text-xs text-muted-foreground">
                Geen medewerkers gevonden.
              </p>
            ) : (
              filteredProfiles.map((profile) => (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => handleAdd(profile.id)}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-accent transition-colors"
                >
                  <Avatar size="sm">
                    <AvatarFallback>
                      {profile.name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="text-left">
                    <div className="font-medium">{profile.name}</div>
                    <div className="text-muted-foreground">{profile.email}</div>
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
