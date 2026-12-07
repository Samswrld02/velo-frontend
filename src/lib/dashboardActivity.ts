import type { DashboardActivity } from "@/api/types";

/** Kopjes per event_type; de keys komen overeen met de backend (ActivityLog). */
const EVENT_LABELS: Record<string, string> = {
  ticket_created: "Ticket aangemaakt",
  customer_replied: "Klant heeft gereageerd",
  reply_sent: "Reactie verzonden",
  note_added: "Notitie toegevoegd",
  status_changed: "Status gewijzigd",
  priority_changed: "Prioriteit gewijzigd",
  assignee_added: "Agent toegewezen",
  assignee_removed: "Agent verwijderd",
  assignees_removed: "Toewijzingen verwijderd",
  tag_added: "Tag toegevoegd",
  tag_removed: "Tag verwijderd",
  ticket_merged: "Ticket samengevoegd",
  tickets_merged_into: "Tickets samengevoegd",
  ticket_deleted: "Ticket verwijderd",
  ticket_restored: "Ticket hersteld",
  classification_overridden: "Classificatie aangepast",
  contact_changed: "Contact gewijzigd",
  trello_board_connected: "Trello board gekoppeld",
  trello_board_disconnected: "Trello board ontkoppeld",
  trello_card_created: "Trello kaart aangemaakt",
};

/** "sla_breached" wordt "sla breached". */
function readable(eventType: string): string {
  return eventType.replaceAll("_", " ");
}

export function activityLabel(eventType: string): string {
  return EVENT_LABELS[eventType] ?? readable(eventType);
}

/** Bepaalt welk icoon (en welke kleur) een activiteit krijgt. */
export function activityType(eventType: string): string {
  if (eventType.includes("trello")) return "trello";
  if (eventType === "ticket_created") return "ticket";
  if (["reply_sent", "customer_replied", "note_added"].includes(eventType)) {
    return "message";
  }
  if (eventType.includes("assignee")) return "assignee";
  if (eventType.includes("tag")) return "tag";
  if (eventType.includes("status")) return "status";
  if (eventType.includes("priority")) return "priority";
  if (eventType.includes("contact")) return "contact";
  return "other";
}

/** Leest één tekstwaarde uit details; Laravel stuurt soms [] in plaats van {}. */
function detail(activity: DashboardActivity, key: string, fallback: string): string {
  const value = activity.details?.[key];
  return typeof value === "string" && value !== "" ? value : fallback;
}

/** Leesbare zin voor het activiteitenblok op het dashboard. */
export function describeDashboardActivity(activity: DashboardActivity): string {
  const actor = activity.actor_name || "Iemand";
  const subject = activity.ticket_subject || "een ticket";

  switch (activity.event_type) {
    case "ticket_created":
      return `${actor} heeft ${subject} aangemaakt`;
    case "customer_replied":
      return `${detail(activity, "senderName", actor)} heeft gereageerd op ${subject}`;
    case "reply_sent":
      return `${actor} heeft gereageerd op ${subject}`;
    case "note_added":
      return `${actor} heeft een notitie geplaatst bij ${subject}`;
    case "status_changed":
    case "priority_changed":
      return `${subject}: ${detail(activity, "old_value", "?")} → ${detail(activity, "new_value", "?")}`;
    case "assignee_added":
      return `${detail(activity, "assignee_name", "Agent")} toegewezen aan ${subject}`;
    case "assignee_removed":
      return `${detail(activity, "assignee_name", "Agent")} verwijderd van ${subject}`;
    case "assignees_removed":
      return `Alle agents verwijderd van ${subject}`;
    case "tag_added":
    case "tag_removed":
      return `Tag ${detail(activity, "tag_name", "?")} op ${subject}`;
    case "ticket_merged":
    case "tickets_merged_into":
    case "ticket_deleted":
    case "ticket_restored":
    case "classification_overridden":
      return `${actor} · ${subject}`;
    case "contact_changed":
      return `Nieuw contact: ${detail(activity, "newContactName", "?")}`;
    case "trello_board_connected":
    case "trello_board_disconnected":
      return `Board: ${detail(activity, "boardName", "?")}`;
    case "trello_card_created":
      return `Kaart: ${detail(activity, "cardTitle", "?")} in ${detail(activity, "listName", "?")}`;
    default:
      return `${actor}: ${readable(activity.event_type)}`;
  }
}
