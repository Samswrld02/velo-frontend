"use client";

import { useState, useCallback, useMemo, type MouseEvent, type ElementType } from "react";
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
import { cn } from "@/lib/utils";
import type { CrmActivity } from "@/api/types";

const TYPE_ICONS: Record<CrmActivity["activity_type"], ElementType> = {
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
  low: "badge--priority-low",
  normal: "badge--priority-normal",
  high: "badge--priority-high",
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

  const handleToggleShowCompleted = useCallback(() => {
    setShowCompleted((v) => !v);
  }, []);

  if (loading) {
    return (
      <div className="crm-agenda-skel">
        {[1, 2].map((group) => (
          <div key={group} className="crm-agenda-skel__group">
            <div className="crm-agenda-skel__bar crm-agenda-skel__bar--group-title" />
            <div className="stack stack--gap-2">
              {[1, 2, 3].map((card) => (
                <div key={card} className="crm-agenda-skel__card">
                  <div className="crm-agenda-skel__checkbox" />
                  <div className="crm-agenda-skel__icon" />
                  <div className="crm-agenda-skel__content">
                    <div className="crm-agenda-skel__bar crm-agenda-skel__bar--title" />
                    <div className="crm-agenda-skel__bar crm-agenda-skel__bar--meta" />
                  </div>
                  <div className="crm-agenda-skel__bar crm-agenda-skel__bar--badge" />
                  <div className="crm-agenda-skel__bar crm-agenda-skel__bar--date" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="stack stack--gap-6">
      <div className="row row--between row--center">
        <Button
          variant="outline"
          size="sm"
          onClick={handleToggleShowCompleted}
        >
          {showCompleted ? (
            <>
              <EyeOff className="icon icon--sm icon--mr" />
              Afgeronde verbergen
            </>
          ) : (
            <>
              <Eye className="icon icon--sm icon--mr" />
              Afgeronde tonen
            </>
          )}
        </Button>
        <Button size="sm" onClick={onNewActivity}>
          <Plus className="icon icon--sm icon--mr" />
          Activiteit
        </Button>
      </div>

      {groups.length === 0 && (
        <p className="agenda__no-results">
          Geen activiteiten
        </p>
      )}

      {groups.map((group) => (
        <div key={group.key}>
          <h3
            className={cn("agenda-group__title", group.key === "overdue" && "agenda-group__title--overdue")}
          >
            {group.label} ({group.activities.length})
          </h3>
          <div className="stack stack--gap-2">
            {group.activities.map((activity) => (
              <AgendaActivityCard
                key={activity.id}
                activity={activity}
                onToggle={handleToggle}
                onActivityClick={onActivityClick}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function AgendaActivityCard({
  activity,
  onToggle,
  onActivityClick,
}: {
  activity: CrmActivity;
  onToggle: (activity: CrmActivity) => void;
  onActivityClick: (activity: CrmActivity) => void;
}) {
  const Icon = TYPE_ICONS[activity.activity_type] ?? CheckSquare;

  const handleCardClick = useCallback(() => {
    onActivityClick(activity);
  }, [onActivityClick, activity]);

  const handleCheckboxClick = useCallback(
    (e: MouseEvent) => {
      e.stopPropagation();
      onToggle(activity);
    },
    [onToggle, activity],
  );

  return (
    <Card
      className={cn("agenda-card", activity.is_completed && "agenda-card--completed")}
      onClick={handleCardClick}
    >
      <div onClick={handleCheckboxClick}>
        <Checkbox checked={activity.is_completed} />
      </div>
      <Icon className="icon icon--sm icon--muted agenda-card__type-icon" />
      <div className="agenda-card__content">
        <p
          className={cn("agenda-card__title", activity.is_completed && "agenda-card__title--done")}
        >
          {activity.title}
        </p>
        <div className="agenda-card__meta">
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
        <span className="agenda-card__date">
          {new Date(activity.due_date).toLocaleDateString("nl-NL", {
            day: "numeric",
            month: "short",
          })}
        </span>
      )}
    </Card>
  );
}
