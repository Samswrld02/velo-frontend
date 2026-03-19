"use client";

import { useState, useCallback, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Phone,
  Mail,
  Users,
  RotateCcw,
  CheckSquare,
  Eye,
  EyeOff,
  Plus,
} from "lucide-react";
import type { CrmActivity } from "@/api/types";

const TYPE_ICONS: Record<CrmActivity["activity_type"], React.ElementType> = {
  call: Phone,
  email: Mail,
  meeting: Users,
  follow_up: RotateCcw,
  task: CheckSquare,
};

const TYPE_LABELS: Record<CrmActivity["activity_type"], string> = {
  call: "Telefoongesprek",
  email: "E-mail",
  meeting: "Vergadering",
  follow_up: "Opvolging",
  task: "Taak",
};

const PRIORITY_COLORS: Record<string, string> = {
  low: "bg-muted text-muted-foreground",
  normal: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  high: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
};

interface AgendaGroup {
  key: string;
  label: string;
  activities: CrmActivity[];
}

function groupActivities(activities: CrmActivity[]): AgendaGroup[] {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const endOfWeek = new Date(today);
  endOfWeek.setDate(endOfWeek.getDate() + (7 - endOfWeek.getDay()));

  const groups: Record<string, CrmActivity[]> = {
    overdue: [],
    today: [],
    tomorrow: [],
    this_week: [],
    later: [],
    no_date: [],
  };

  for (const activity of activities) {
    if (!activity.due_date) {
      groups.no_date.push(activity);
      continue;
    }
    const due = new Date(activity.due_date + "T00:00:00");
    if (due < today) {
      groups.overdue.push(activity);
    } else if (due.getTime() === today.getTime()) {
      groups.today.push(activity);
    } else if (due.getTime() === tomorrow.getTime()) {
      groups.tomorrow.push(activity);
    } else if (due <= endOfWeek) {
      groups.this_week.push(activity);
    } else {
      groups.later.push(activity);
    }
  }

  const labels: Record<string, string> = {
    overdue: "Te laat",
    today: "Vandaag",
    tomorrow: "Morgen",
    this_week: "Deze week",
    later: "Later",
    no_date: "Geen datum",
  };

  return Object.entries(groups)
    .filter(([, items]) => items.length > 0)
    .map(([key, items]) => ({
      key,
      label: labels[key],
      activities: items,
    }));
}

interface CrmAgendaProps {
  activities: CrmActivity[];
  loading: boolean;
  onToggleComplete: (activity: CrmActivity) => void;
  onActivityClick: (activity: CrmActivity) => void;
  onNewActivity: () => void;
}

export function CrmAgenda({
  activities,
  loading,
  onToggleComplete,
  onActivityClick,
  onNewActivity,
}: CrmAgendaProps) {
  const [showCompleted, setShowCompleted] = useState(false);

  const filtered = useMemo(
    () => (showCompleted ? activities : activities.filter((a) => !a.is_completed)),
    [activities, showCompleted],
  );

  const groups = useMemo(() => groupActivities(filtered), [filtered]);

  const handleToggle = useCallback(
    (activity: CrmActivity) => {
      onToggleComplete(activity);
    },
    [onToggleComplete],
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        Activiteiten laden...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowCompleted((v) => !v)}
        >
          {showCompleted ? (
            <>
              <EyeOff className="mr-1.5 h-4 w-4" />
              Afgeronde verbergen
            </>
          ) : (
            <>
              <Eye className="mr-1.5 h-4 w-4" />
              Afgeronde tonen
            </>
          )}
        </Button>
        <Button size="sm" onClick={onNewActivity}>
          <Plus className="mr-1.5 h-4 w-4" />
          Activiteit
        </Button>
      </div>

      {groups.length === 0 && (
        <p className="py-8 text-center text-muted-foreground">
          Geen activiteiten
        </p>
      )}

      {groups.map((group) => (
        <div key={group.key}>
          <h3
            className={`mb-2 text-sm font-semibold ${
              group.key === "overdue" ? "text-destructive" : "text-muted-foreground"
            }`}
          >
            {group.label} ({group.activities.length})
          </h3>
          <div className="space-y-2">
            {group.activities.map((activity) => {
              const Icon = TYPE_ICONS[activity.activity_type] ?? CheckSquare;
              return (
                <Card
                  key={activity.id}
                  className={`flex items-center gap-3 p-3 cursor-pointer hover:shadow-sm transition-shadow ${
                    activity.is_completed ? "opacity-60" : ""
                  }`}
                  onClick={() => onActivityClick(activity)}
                >
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggle(activity);
                    }}
                  >
                    <Checkbox checked={activity.is_completed} />
                  </div>
                  <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium truncate ${
                        activity.is_completed ? "line-through" : ""
                      }`}
                    >
                      {activity.title}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{TYPE_LABELS[activity.activity_type]}</span>
                      {activity.contact?.name && (
                        <span>· {activity.contact.name}</span>
                      )}
                      {activity.deal?.title && (
                        <span>· {activity.deal.title}</span>
                      )}
                    </div>
                  </div>
                  <Badge
                    variant="secondary"
                    className={PRIORITY_COLORS[activity.priority] ?? ""}
                  >
                    {activity.priority}
                  </Badge>
                  {activity.due_date && (
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {new Date(activity.due_date).toLocaleDateString("nl-NL", {
                        day: "numeric",
                        month: "short",
                      })}
                    </span>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
