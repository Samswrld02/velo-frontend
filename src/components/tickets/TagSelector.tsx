"use client";

import { useState, useCallback, useMemo, type ChangeEvent, type KeyboardEvent } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Tag } from "lucide-react";
import { getTags, createTag } from "@/api/tickets";
import { TagBadge } from "./TagBadge";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";

interface TagSelectorProps {
  currentTags: string[];
  onChange: (tags: string[]) => void;
}

export function TagSelector({ currentTags, onChange }: TagSelectorProps) {
  const [open, setOpen] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);

  const queryClient = useQueryClient();

  const { data: allTags = [] } = useQuery({
    queryKey: ["tags"],
    queryFn: getTags,
  });

  const createMutation = useMutation({
    mutationFn: createTag,
    onSuccess: (newTag) => {
      queryClient.invalidateQueries({ queryKey: ["tags"] });
      onChange([...currentTags, newTag.name]);
      setNewTagName("");
      setShowCreateForm(false);
    },
  });

  const tagMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of allTags) {
      map.set(t.name, t.color);
    }
    return map;
  }, [allTags]);

  const handleToggleTag = useCallback(
    (tagName: string) => {
      if (currentTags.includes(tagName)) {
        onChange(currentTags.filter((t) => t !== tagName));
      } else {
        onChange([...currentTags, tagName]);
      }
    },
    [currentTags, onChange],
  );

  const handleRemoveTag = useCallback(
    (tagName: string) => {
      onChange(currentTags.filter((t) => t !== tagName));
    },
    [currentTags, onChange],
  );

  const handleNewTagChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      setNewTagName(e.target.value);
    },
    [],
  );

  const handleCreateTag = useCallback(() => {
    const name = newTagName.trim();
    if (!name) return;
    const colors = [
      "#3b82f6",
      "#ef4444",
      "#22c55e",
      "#f59e0b",
      "#8b5cf6",
      "#ec4899",
      "#06b6d4",
      "#f97316",
    ];
    // Deterministic color based on tag name hash
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = (hash * 31 + name.charCodeAt(i)) | 0;
    }
    const color = colors[Math.abs(hash) % colors.length];
    createMutation.mutate({ name, color });
  }, [newTagName, createMutation]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleCreateTag();
      }
    },
    [handleCreateTag],
  );

  const handleOpenChange = useCallback((nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setShowCreateForm(false);
      setNewTagName("");
    }
  }, []);

  const toggleCreateForm = useCallback(() => {
    setShowCreateForm((prev) => !prev);
  }, []);

  return (
    <div className="tag-selector">
      <div className="tag-selector__tags">
        {currentTags.map((tagName) => (
          <TagBadge
            key={tagName}
            name={tagName}
            color={tagMap.get(tagName) ?? "#6b7280"}
            onRemove={() => handleRemoveTag(tagName)}
          />
        ))}
      </div>

      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger
          render={
            <Button variant="ghost" size="sm" className="btn--compact" />
          }
        >
          <Tag className="icon icon--sm" />
          Tag toevoegen
        </PopoverTrigger>
        <PopoverContent align="start" className="tag-selector__popover">
          <div className="tag-selector__list">
            {allTags.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => handleToggleTag(tag.name)}
                className="tag-selector__option"
              >
                <Checkbox
                  checked={currentTags.includes(tag.name)}
                  tabIndex={-1}
                  className="tag-selector__checkbox"
                />
                <span
                  className="tag-selector__color-dot"
                  style={{ backgroundColor: tag.color }}
                />
                <span className="tag-selector__option-name">{tag.name}</span>
              </button>
            ))}
            {allTags.length === 0 && (
              <p className="tag-selector__empty text-muted">
                Geen tags beschikbaar.
              </p>
            )}
          </div>

          <div className="tag-selector__create-section">
            {showCreateForm ? (
              <div className="tag-selector__create-form">
                <Input
                  placeholder="Tagnaam..."
                  value={newTagName}
                  onChange={handleNewTagChange}
                  onKeyDown={handleKeyDown}
                  className="input--sm tag-selector__create-input"
                  autoFocus
                />
                <Button
                  variant="ghost"
                  size="sm"
                  className="btn--compact tag-selector__create-btn"
                  onClick={handleCreateTag}
                  disabled={!newTagName.trim() || createMutation.isPending}
                >
                  Opslaan
                </Button>
              </div>
            ) : (
              <button
                type="button"
                onClick={toggleCreateForm}
                className="tag-selector__new-tag-btn"
              >
                <Plus className="icon icon--sm" />
                Nieuwe tag aanmaken
              </button>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
