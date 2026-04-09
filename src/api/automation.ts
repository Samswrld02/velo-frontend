import api from "./client";
import type {
  InboxAutomationRule,
  InboxAutomationAction,
  AutomationExecutionLog,
} from "./types";

export interface AutomationRuleInput {
  inbox_id: string;
  name: string;
  event_type:
    | "ticket_created"
    | "message_added"
    | "ticket_closed"
    | "priority_changed"
    | "ticket_on_hold"
    | "ticket_waiting_for_customer";
  is_active?: boolean;
  conditions?: unknown[];
}

export interface AutomationActionInput {
  action_type: "send_email";
  action_config: {
    to_email?: string | null;
    template_id?: string | null;
    subject?: string | null;
    body?: string | null;
  };
  order_index?: number;
}

export async function getAutomationRules(): Promise<InboxAutomationRule[]> {
  const response =
    await api.get<InboxAutomationRule[]>("/automation-rules");
  const data = response.data;
  return Array.isArray(data)
    ? data
    : (data as { data?: InboxAutomationRule[] }).data ?? [];
}

export async function createAutomationRule(
  data: AutomationRuleInput,
): Promise<InboxAutomationRule> {
  const response = await api.post<InboxAutomationRule>(
    "/automation-rules",
    data,
  );
  return response.data;
}

export async function updateAutomationRule(
  id: string,
  data: Partial<AutomationRuleInput>,
): Promise<InboxAutomationRule> {
  const response = await api.put<InboxAutomationRule>(
    `/automation-rules/${id}`,
    data,
  );
  return response.data;
}

export async function deleteAutomationRule(id: string): Promise<void> {
  await api.delete(`/automation-rules/${id}`);
}

export async function getAutomationActions(
  ruleId: string,
): Promise<InboxAutomationAction[]> {
  const response = await api.get<InboxAutomationAction[]>(
    `/automation-rules/${ruleId}/actions`,
  );
  const data = response.data;
  return Array.isArray(data)
    ? data
    : (data as { data?: InboxAutomationAction[] }).data ?? [];
}

export async function createAutomationAction(
  ruleId: string,
  data: AutomationActionInput,
): Promise<InboxAutomationAction> {
  const response = await api.post<InboxAutomationAction>(
    `/automation-rules/${ruleId}/actions`,
    data,
  );
  return response.data;
}

export async function updateAutomationAction(
  ruleId: string,
  actionId: string,
  data: Partial<AutomationActionInput>,
): Promise<InboxAutomationAction> {
  const response = await api.put<InboxAutomationAction>(
    `/automation-rules/${ruleId}/actions/${actionId}`,
    data,
  );
  return response.data;
}

export async function deleteAutomationAction(
  ruleId: string,
  actionId: string,
): Promise<void> {
  await api.delete(`/automation-rules/${ruleId}/actions/${actionId}`);
}

export async function getAutomationLogs(
  ticketId: string,
): Promise<AutomationExecutionLog[]> {
  const response = await api.get<AutomationExecutionLog[]>(
    `/tickets/${ticketId}/automation-logs`,
  );
  const data = response.data;
  return Array.isArray(data)
    ? data
    : (data as { data?: AutomationExecutionLog[] }).data ?? [];
}
