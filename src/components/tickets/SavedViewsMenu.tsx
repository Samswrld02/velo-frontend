"use client";

import { useCallback, useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Bookmark, Star, Pencil, Trash2, Check, X, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SavedView } from "@/api/types";

interface SavedViewsMenuProps {
  savedViews: SavedView[];
  sharedViews: SavedView[];
  onApplyView: (view: SavedView) => void;
  onDeleteView: (id: string) => void;
  onRenameView: (id: string, name: string) => void;
  onSetDefault: (id: string, isDefault: boolean) => void;
  onShareView: (id: string, share: boolean) => void;
  activeInboxId: string;
}

export function SavedViewsMenu({
  savedViews,
  sharedViews,
  onApplyView,
  onDeleteView,
  onRenameView,
  onSetDefault,
  onShareView,
  activeInboxId,
}: SavedViewsMenuProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  const handleStartRename = useCallback((view: SavedView) => {
    setEditingId(view.id);
    setEditName(view.name);
  }, []);

  const handleConfirmRename = useCallback(() => {
    if (editingId && editName.trim()) {
      onRenameView(editingId, editName.trim());
    }
    setEditingId(null);
    setEditName("");
  }, [editingId, editName, onRenameView]);

  const handleCancelRename = useCallback(() => {
    setEditingId(null);
    setEditName("");
  }, []);

  const contextInboxId = activeInboxId === "all" ? null : activeInboxId;

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            className="ticket-filters__saved-views-btn"
          />
        }
      >
        <Bookmark className="icon icon--sm" />
        <span>Weergaven</span>
      </PopoverTrigger>
      <PopoverContent className="saved-views-menu" align="start">
        <div className="saved-views-menu__header">Opgeslagen weergaven</div>
        {savedViews.length === 0 ? (
          <div className="saved-views-menu__empty">
            Geen opgeslagen weergaven
          </div>
        ) : (
          <div className="saved-views-menu__list">
            {savedViews.map((view) => {
              const isCurrentDefault =
                view.is_default && view.default_inbox_id === contextInboxId;

              return (
                <div key={view.id} className="saved-views-menu__item">
                  {editingId === view.id ? (
                    <div className="saved-views-menu__item-edit">
                      <Input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="saved-views-menu__item-input"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleConfirmRename();
                          if (e.key === "Escape") handleCancelRename();
                        }}
                      />
                      <button
                        type="button"
                        className="saved-views-menu__action-btn"
                        onClick={handleConfirmRename}
                        aria-label="Bevestigen"
                      >
                        <Check className="icon icon--sm" />
                      </button>
                      <button
                        type="button"
                        className="saved-views-menu__action-btn"
                        onClick={handleCancelRename}
                        aria-label="Annuleren"
                      >
                        <X className="icon icon--sm" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="saved-views-menu__item-name"
                        onClick={() => onApplyView(view)}
                      >
                        {isCurrentDefault && (
                          <Star className="icon icon--sm saved-views-menu__item-default-star" />
                        )}
                        <span>{view.name}</span>
                      </button>
                      <div className="saved-views-menu__item-actions">
                        <button
                          type="button"
                          className={cn(
                            "saved-views-menu__action-btn",
                            view.is_shared &&
                              "saved-views-menu__action-btn--shared",
                          )}
                          onClick={() =>
                            onShareView(view.id, !view.is_shared)
                          }
                          aria-label={
                            view.is_shared
                              ? "Delen stoppen"
                              : "Delen met team"
                          }
                          title={
                            view.is_shared
                              ? "Delen stoppen"
                              : "Delen met team"
                          }
                        >
                          <Users className="icon icon--sm" />
                        </button>
                        <button
                          type="button"
                          className={cn(
                            "saved-views-menu__action-btn",
                            isCurrentDefault &&
                              "saved-views-menu__action-btn--active",
                          )}
                          onClick={() =>
                            onSetDefault(view.id, !isCurrentDefault)
                          }
                          aria-label={
                            isCurrentDefault
                              ? "Standaard verwijderen"
                              : "Instellen als standaard"
                          }
                          title={
                            isCurrentDefault
                              ? "Standaard verwijderen"
                              : "Instellen als standaard"
                          }
                        >
                          <Star className="icon icon--sm" />
                        </button>
                        <button
                          type="button"
                          className="saved-views-menu__action-btn"
                          onClick={() => handleStartRename(view)}
                          aria-label="Hernoemen"
                          title="Hernoemen"
                        >
                          <Pencil className="icon icon--sm" />
                        </button>
                        <button
                          type="button"
                          className="saved-views-menu__action-btn saved-views-menu__action-btn--danger"
                          onClick={() => onDeleteView(view.id)}
                          aria-label="Verwijderen"
                          title="Verwijderen"
                        >
                          <Trash2 className="icon icon--sm" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {sharedViews.length > 0 && (
          <>
            <div className="saved-views-menu__section-divider" />
            <div className="saved-views-menu__header">Teamweergaven</div>
            <div className="saved-views-menu__list">
              {sharedViews.map((view) => (
                <div key={view.id} className="saved-views-menu__item">
                  <button
                    type="button"
                    className="saved-views-menu__item-name"
                    onClick={() => onApplyView(view)}
                  >
                    <Users className="icon icon--sm saved-views-menu__item-team-icon" />
                    <span>{view.name}</span>
                  </button>
                  <span className="saved-views-menu__item-creator">
                    {view.creator_name}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
