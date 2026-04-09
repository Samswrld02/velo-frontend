export const STATUS_LABELS: Record<string, string> = {
  new: "Nieuw",
  in_progress: "In behandeling",
  on_hold: "In wacht",
  waiting_for_customer: "Wacht op klant",
  resolved: "Opgelost",
  closed: "Gesloten",
};

export const PRIORITY_LABELS: Record<string, string> = {
  low: "Laag",
  normal: "Normaal",
  high: "Hoog",
  critical: "Kritiek",
};

export const TICKET_TYPE_LABELS: Record<string, string> = {
  incident: "Incident",
  question: "Vraag",
  task: "Taak",
  change: "Wijziging",
};

export const CHANNEL_LABELS: Record<string, string> = {
  email: "E-mail",
  portal: "Portaal",
  api: "API",
  phone: "Telefoon",
  chat: "Chat",
};

export const ROLE_LABELS: Record<string, string> = {
  user: "Gebruiker",
  admin: "Admin",
};

export const MATCH_TYPE_LABELS: Record<string, string> = {
  contains: "Bevat",
  starts_with: "Begint met",
  exact: "Exact",
  regex: "Regex",
};

// Note: If Postmark is added as a connection type in the UI, add it here too.
export const CONNECTION_TYPE_LABELS: Record<string, string> = {
  gmail: "Gmail",
  dns: "DNS / SMTP",
};
