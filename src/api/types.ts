export interface User {
  id: string;
  email: string;
  name: string;
  is_admin: boolean;
  active: boolean;
  two_factor_enabled: boolean;
  email_signature: string | null;
  function_title: string | null;
  phone: string | null;
  organization_email_signature?: string | null;
  preferences: Record<string, unknown> | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Organization {
  id: string;
  name: string;
  email: string | null;
  external_ref: string | null;
  phone: string | null;
  address: string | null;
  logo_url: string | null;
  brand_colors: { primary: string; secondary?: string | null } | null;
  discord_critical_role_id: string | null;
  default_email_template_id: string | null;
  signature_template: string | null;
  has_trello_token: boolean;
  created_at: string;
  updated_at: string;
}

export interface Ticket {
  id: string;
  ticket_number: number;
  subject: string;
  description: string | null;
  status: "new" | "in_progress" | "on_hold" | "waiting_for_customer" | "resolved" | "closed";
  priority: "low" | "normal" | "high" | "critical";
  type: "incident" | "question" | "task" | "change";
  channel: "email" | "portal" | "api" | "phone" | "chat";
  tags: string[];
  ai_classified_fields: string[] | null;
  organization_id: string;
  inbox_id: string | null;
  requester_id: string | null;
  assignee_id: string | null;
  category: string | null;
  custom_fields: Record<string, unknown> | null;
  created_by: string | null;
  first_response_at: string | null;
  resolved_at: string | null;
  closed_at: string | null;
  due_at: string | null;
  sla_deadline: string | null;
  sla_breached: boolean;
  first_response_sla_deadline: string | null;
  first_response_sla_breached: boolean;
  is_read: boolean;
  gmail_thread_id: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
  requester?: Contact;
  assignees?: User[];
  inbox?: Inbox;
  messages_count?: number;
}

export interface TicketMessage {
  id: string;
  ticket_id: string;
  body: string;
  author_type: "agent" | "contact" | "system";
  visibility: "public" | "internal";
  author_id: string | null;
  via: string | null;
  gmail_message_id: string | null;
  in_reply_to_message_id: string | null;
  author: User | Contact | null;
  created_at: string;
}

export interface Contact {
  id: string;
  email: string;
  name: string | null;
  phone: string | null;
  company_name: string | null;
  function_title: string | null;
  priority: string | null;
  is_flagged: boolean;
  locale: string | null;
  external_ref: string | null;
  organization_id: string;
  trello_board_id: string | null;
  trello_board_name: string | null;
  trello_board_url: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Inbox {
  id: string;
  name: string;
  email_address: string;
  connection_type: "gmail" | "dns";
  organization_id: string;
  reply_from_email: string | null;
  is_active: boolean;
  gmail_connected?: boolean;
  discord_webhook_url: string | null;
  discord_log_webhook_url: string | null;
  sla_policy_id: string | null;
  last_synced_at?: string | null;
  users?: User[];
  created_at: string;
  updated_at: string;
}

export interface TicketTag {
  id: string;
  name: string;
  color: string;
  organization_id: string;
  created_at: string;
}

export interface TicketNotepadEntry {
  id: string;
  ticket_id: string;
  entry_type: "text" | "code" | "file" | "image";
  content: string | null;
  file_url: string | null;
  file_name: string | null;
  language: string | null;
  order_index: number;
  created_by: string;
  created_at: string;
  updated_at: string;
  /** Collega's die in deze notitie zijn vermeld, met het moment van vermelden. */
  mentions?: NotepadMention[];
}

export interface NotepadMention {
  user_id: string;
  name: string;
  mentioned_at: string;
}

/** Eén regel uit het ActivityLog van een ticket (status, toewijzing, tags, ...). */
export interface TicketActivity {
  id: string;
  event_type: string;
  actor_name: string | null;
  actor_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export interface TicketAssignee {
  id: string;
  ticket_id: string;
  user_id: string;
  user: User;
  assigned_at: string | null;
}

export interface TrelloBoard {
  id: string;
  name: string;
  url: string;
}

export interface TrelloList {
  id: string;
  name: string;
}

export interface TicketTrelloConnection {
  id: string;
  ticket_id: string;
  board_id: string;
  board_name: string;
  board_url: string;
  card_id: string | null;
  card_url: string | null;
  created_at: string;
}

export interface Notification {
  id: string;
  type: "new_ticket" | "ticket_closed" | "new_reply" | "sla_breached" | "sla_warning" | "sla_first_response_breached" | "deal_rot" | "ticket_mention";
  ticket_id: string | null;
  ticket_notepad_entry_id: string | null;
  ticket_message_id: string | null;
  inbox_id: string | null;
  crm_deal_id: string | null;
  user_id: string | null;
  customer_name: string | null;
  subject: string | null;
  /** Bij ticket_mention: de notitietekst op het moment van vermelden. */
  preview: string | null;
  /** Pad in de app waar de melding naartoe linkt, bijv. /tickets/1?tab=timeline&entry=2. */
  link_path: string | null;
  ticket_number: number | null;
  is_read: boolean;
  created_at: string;
}

/** Realtime payload van het MentionedInNote-event op het private user-channel. */
export interface MentionBroadcastPayload {
  ticket_id: string;
  ticket_number: number | null;
  subject: string | null;
  mentioned_by: string;
  entry_id: string | null;
  message_id: string | null;
  link_path: string;
  /** Leesbare preview van de notitie, met @Naam in plaats van het opslagformaat. */
  preview: string;
}

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  body_html: string;
  body_text: string | null;
  available_variables: string[];
  organization_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface InboxAutomationRule {
  id: string;
  inbox_id: string;
  name: string;
  event_type: string;
  conditions: unknown[] | null;
  is_active: boolean;
  actions?: InboxAutomationAction[];
  created_at: string;
  updated_at: string;
}

export interface InboxAutomationAction {
  id: string;
  rule_id: string;
  action_type: string;
  action_config: {
    to_email?: string | null;
    template_id?: string | null;
    subject?: string | null;
    body?: string | null;
  };
  template_id: string | null;
  order_index: number;
  template?: EmailTemplate | null;
  created_at: string;
}

export interface AutomationExecutionLog {
  id: string;
  ticket_id: string;
  rule_id: string | null;
  action_id: string | null;
  event_type: string;
  action_type: string;
  action_details: Record<string, unknown>;
  status: "success" | "failed";
  error_message: string | null;
  executed_at: string | null;
  rule: {
    id: string;
    name: string;
    event_type: string;
    is_active: boolean;
  } | null;
  action: {
    id: string;
    action_type: string;
    action_config: Record<string, unknown>;
  } | null;
}

export interface EmailBlockPattern {
  id: string;
  pattern: string;
  match_type: "contains" | "starts_with" | "exact" | "regex";
  organization_id: string;
  is_active: boolean;
  created_by: string | null;
  created_at: string | null;
}

export interface CrmPipeline {
  id: string;
  name: string;
  description: string | null;
  is_default: boolean;
  organization_id: string;
  stages?: CrmPipelineStage[];
  created_at: string;
  updated_at: string;
}

export interface CrmPipelineStage {
  id: string;
  pipeline_id: string;
  name: string;
  color: string;
  order_index: number;
  is_won: boolean;
  is_lost: boolean;
  created_at: string;
}

export interface CrmDeal {
  id: string;
  title: string;
  value: number | null;
  currency: string;
  probability: number;
  expected_close_date: string | null;
  notes: string | null;
  stage_id: string;
  pipeline_id: string;
  contact_id: string | null;
  owner_id: string | null;
  organization_id: string;
  stage_changed_at: string | null;
  rotting_days: number | null;
  is_rotting: boolean;
  days_since_activity: number | null;
  contact?: { id: string; name: string; email: string; company_name: string | null } | null;
  owner?: { id: string; name: string } | null;
  stage?: CrmPipelineStage | null;
  created_at: string;
  updated_at: string;
}

export interface CrmActivity {
  id: string;
  activity_type: "task" | "call" | "meeting" | "follow_up" | "email";
  title: string;
  description: string | null;
  priority: string;
  due_date: string | null;
  completed_at: string | null;
  is_completed: boolean;
  is_overdue: boolean;
  deal_id: string | null;
  contact_id: string | null;
  assigned_to: string | null;
  created_by: string | null;
  organization_id: string;
  deal?: { id: string; title: string } | null;
  contact?: { id: string; name: string; company_name: string | null } | null;
  assignee?: { id: string; name: string } | null;
  created_at: string;
  updated_at: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  description: string;
  ticket_id: string | null;
  inbox_id: string | null;
  organization_id: string;
  details: Record<string, unknown> | null;
  created_at: string;
}

export interface DashboardStats {
  new_count: number;
  in_progress_count: number;
  resolved_count: number;
  closed_count: number;
  avg_response_time_hours: number | null;
  avg_resolution_time_hours: number | null;
  this_week_count: number;
  sla_breached_count: number;
  sla_breaching_soon_count: number;
  sla_compliance_rate: number | null;
  sla_projected_compliance_rate: number | null;
}

export interface DashboardTrendPoint {
  date: string;
  created: number;
  resolved: number;
}

export interface DashboardAgentStat {
  agent_id: string;
  agent_name: string;
  assigned_count: number;
  resolved_count: number;
  avg_response_time_hours: number | null;
}

export interface DashboardActivity {
  id: string;
  event_type: string;
  actor_name: string | null;
  actor_id: string | null;
  ticket_id: string | null;
  ticket_number: number | null;
  ticket_subject: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
}

export interface MyDashboardWeeklyTrendPoint {
  date: string;
  assigned: number;
  resolved: number;
}

export interface MyDashboardStats {
  assigned_count: number;
  resolved_count: number;
  assigned_this_week: number;
  resolved_this_week: number;
  resolution_rate: number | null;
  avg_response_time_hours: number | null;
  weekly_trend: MyDashboardWeeklyTrendPoint[];
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface SlaPolicy {
  id: string;
  organization_id: string;
  name: string;
  response_time_hours: number | null;
  resolution_time_hours: number | null;
  priority_overrides: Record<
    string,
    {
      response_time_hours: number | null;
      resolution_time_hours: number | null;
    }
  > | null;
  is_active: boolean;
  business_hours_start: string | null;
  business_hours_end: string | null;
  working_days: number[] | null;
  created_at: string;
  updated_at: string;
}

export interface SavedViewFilterConfig {
  inbox_id?: string;
  status?: string[];
  priority?: string[];
  type?: string[];
  channel?: string[];
  assignee_id?: string;
  tag?: string;
  search?: string;
}

export interface SavedView {
  id: string;
  user_id: string;
  name: string;
  filter_config: SavedViewFilterConfig;
  is_default: boolean;
  is_shared: boolean;
  default_inbox_id: string | null;
  creator_name?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApiError {
  message: string;
  code?: string;
  errors?: Record<string, string[]>;
}
