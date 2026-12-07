"use client";

import { useEffect, useCallback, useState } from "react";
import { Bell, X } from "lucide-react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { nl } from "date-fns/locale";
import { useRouter } from "next/navigation";
import echo from "@/lib/echo";
import { useOrganization } from "@/contexts/OrganizationContext";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
} from "@/api/notifications";
import type { NotificationsResponse } from "@/api/notifications";
import type { MentionBroadcastPayload, Notification } from "@/api/types";
import { notepadEntryHref } from "@/lib/mentions";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";

const NOTIFICATION_TYPE_LABELS: Record<string, string> = {
  new_ticket: "Nieuw ticket",
  ticket_closed: "Ticket gesloten",
  new_reply: "Nieuw antwoord",
  sla_breached: "SLA geschonden",
  sla_warning: "SLA dreigt te verlopen",
  sla_first_response_breached: "Eerste reactie SLA geschonden",
  deal_rot: "Deal koelt af",
  ticket_mention: "Je bent vermeld",
};

// Hoeveel meldingen we per keer tonen. De API geeft er max 50; "Meer laden" laat
// er steeds PAGE_SIZE meer zien van wat al geladen is.
const PAGE_SIZE = 10;

export function NotificationBell({ className }: { className?: string }) {
  const { currentOrganization } = useOrganization();
  const queryClient = useQueryClient();
  const router = useRouter();
  const orgId = currentOrganization?.id;
  const { user } = useAuth();
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const { data, error } = useQuery({
    queryKey: ["notifications", orgId],
    queryFn: getNotifications,
    enabled: !!orgId,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (error) toast.error("Fout bij laden van meldingen.");
  }, [error]);

  // Echo subscription — fires when server creates a Notification record
  useEffect(() => {
    if (!echo || !orgId) return;

    const channel = echo.private(`org.${orgId}`);

    function handleNotificationCreated() {
      queryClient.invalidateQueries({ queryKey: ["notifications", orgId] });
    }

    channel.listen("NotificationCreated", handleNotificationCreated);

    return () => {
      channel.stopListening("NotificationCreated", handleNotificationCreated);
    };
  }, [orgId, queryClient]);

  //handle notifications for assigned tickets
  useEffect(() => {
    if (!echo || !user?.id) return;
    const channel = echo.private(`user.${user.id}`); // user channel from the backend
    function handleAssigned(payload: {
      ticket_id?: string;
      ticket_number?: number;
      subject?: string;
    }) {
      queryClient.invalidateQueries({ queryKey: ["notifications", orgId] });

      //handle toast
      toast.info(
        payload.ticket_number
          ? `Ticket #${payload.ticket_number} aan jou toegewezen`
          : "Ticket aan jou toegewezen",
        {
          description: payload.subject ?? undefined,
          action: payload.ticket_id
            ? {
                label: "Openen",
                onClick: () => router.push(`/tickets/${payload.ticket_id}`),
              }
            : undefined,
        },
      );
    }
    function handleMentioned(payload: MentionBroadcastPayload) {
      queryClient.invalidateQueries({ queryKey: ["notifications", orgId] });

      toast.info(
        payload.ticket_number
          ? `${payload.mentioned_by} heeft je vermeld in ticket #${payload.ticket_number}`
          : `${payload.mentioned_by} heeft je vermeld in een ticket`,
        {
          description: payload.preview || payload.subject || undefined,
          action: {
            label: "Bekijk notitie",
            onClick: () => router.push(payload.link_path),
          },
        },
      );
    }

    channel.listen(".AssignedTicket", handleAssigned);
    channel.listen(".MentionedInNote", handleMentioned);
    return () => {
      channel.stopListening(".AssignedTicket", handleAssigned);
      channel.stopListening(".MentionedInNote", handleMentioned);
    };
  }, [user?.id, orgId, queryClient, router]);

  const unreadCount = data?.unread_count ?? 0;
  const notifications = data?.data ?? [];
  const visibleNotifications = notifications.slice(0, visibleCount);
  const hasMore = notifications.length > visibleCount;

  const markReadMutation = useMutation({
    mutationFn: markNotificationRead,
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({
        queryKey: ["notifications", orgId],
      });
      const previous = queryClient.getQueryData<NotificationsResponse>([
        "notifications",
        orgId,
      ]);
      queryClient.setQueryData<NotificationsResponse>(
        ["notifications", orgId],
        (old) => {
          if (!old) return old;
          const wasUnread = old.data.find((n) => n.id === id && !n.is_read);
          return {
            data: old.data.map((n) =>
              n.id === id ? { ...n, is_read: true } : n,
            ),
            unread_count: Math.max(0, old.unread_count - (wasUnread ? 1 : 0)),
          };
        },
      );
      return { previous };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(["notifications", orgId], ctx.previous);
      }
      toast.error("Kon melding niet als gelezen markeren.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications", orgId] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onMutate: async () => {
      await queryClient.cancelQueries({
        queryKey: ["notifications", orgId],
      });
      const previous = queryClient.getQueryData<NotificationsResponse>([
        "notifications",
        orgId,
      ]);
      queryClient.setQueryData<NotificationsResponse>(
        ["notifications", orgId],
        (old) => {
          if (!old) return old;
          return {
            data: old.data.map((n) => ({ ...n, is_read: true })),
            unread_count: 0,
          };
        },
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(["notifications", orgId], ctx.previous);
      }
      toast.error("Kon meldingen niet als gelezen markeren.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications", orgId] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteNotification,
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({
        queryKey: ["notifications", orgId],
      });
      const previous = queryClient.getQueryData<NotificationsResponse>([
        "notifications",
        orgId,
      ]);
      queryClient.setQueryData<NotificationsResponse>(
        ["notifications", orgId],
        (old) => {
          if (!old) return old;
          const removed = old.data.find((n) => n.id === id);
          return {
            data: old.data.filter((n) => n.id !== id),
            unread_count: Math.max(
              0,
              old.unread_count - (removed && !removed.is_read ? 1 : 0),
            ),
          };
        },
      );
      return { previous };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(["notifications", orgId], ctx.previous);
      }
      toast.error("Kon melding niet verwijderen.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications", orgId] });
    },
  });

  const handleNotificationClick = useCallback(
    (notification: Notification) => {
      if (!notification.is_read) {
        markReadMutation.mutate(notification.id);
      }
      if (notification.type === "deal_rot") {
        router.push("/crm");
      } else if (notification.link_path) {
        router.push(notification.link_path);
      } else if (
        notification.type === "ticket_mention" &&
        notification.ticket_id &&
        notification.ticket_notepad_entry_id
      ) {
        router.push(
          notepadEntryHref(notification.ticket_id, notification.ticket_notepad_entry_id),
        );
      } else if (notification.ticket_id) {
        router.push(`/tickets/${notification.ticket_id}`);
      }
    },
    [markReadMutation, router],
  );

  const handleMarkAllRead = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      markAllReadMutation.mutate();
    },
    [markAllReadMutation],
  );

  const handleDelete = useCallback(
    (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      deleteMutation.mutate(id);
    },
    [deleteMutation],
  );

  const handleTriggerClick = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["notifications", orgId] });
  }, [queryClient, orgId]);

  return (
    <Popover
      onOpenChange={(open) => {
        // Bij sluiten weer kort beginnen.
        if (!open) setVisibleCount(PAGE_SIZE);
      }}
    >
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label="Meldingen"
            className={cn("notification-bell", className)}
            onClick={handleTriggerClick}
          />
        }
      >
        <Bell className="icon icon--md" />
        {unreadCount > 0 && (
          <span className="notification-bell__badge">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className={cn(
          "notification-popover",
          hasMore && "notification-popover--paged",
        )}
      >
        <div className="notification-popover__header">
          <h3 className="notification-popover__title">Meldingen</h3>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="notification-popover__mark-all"
            >
              Alles gelezen
            </button>
          )}
        </div>
        <ScrollArea className="notification-popover__scroll">
          {notifications.length === 0 ? (
            <div className="notification-popover__empty">Geen meldingen</div>
          ) : (
            <div className="notification-list">
              {visibleNotifications.map((notification) => (
                <div
                  key={notification.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleNotificationClick(notification)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter")
                      handleNotificationClick(notification);
                  }}
                  className={`notification-item ${
                    !notification.is_read ? "notification-item--unread" : ""
                  }`}
                >
                  <div className="notification-item__header">
                    <span className="notification-item__type">
                      {NOTIFICATION_TYPE_LABELS[notification.type] ??
                        notification.type}
                    </span>
                    <div className="notification-item__actions">
                      {!notification.is_read && (
                        <span className="notification-item__unread-dot" />
                      )}
                      <button
                        type="button"
                        aria-label="Melding verwijderen"
                        onClick={(e) => handleDelete(e, notification.id)}
                        className="notification-item__delete-btn"
                      >
                        <X className="icon icon--xs" />
                      </button>
                    </div>
                  </div>
                  {notification.subject && (
                    <p className="notification-item__subject">
                      {notification.type !== "deal_rot" &&
                      notification.ticket_number
                        ? `#${notification.ticket_number} — `
                        : ""}
                      {notification.subject}
                    </p>
                  )}
                  {notification.type === "ticket_mention" &&
                    notification.preview && (
                      <p className="notification-item__preview">
                        {notification.preview}
                      </p>
                    )}
                  {notification.customer_name && (
                    <p className="notification-item__customer">
                      {notification.type === "ticket_mention"
                        ? `Door ${notification.customer_name}`
                        : notification.customer_name}
                    </p>
                  )}
                  <p className="notification-item__time">
                    {formatDistanceToNow(new Date(notification.created_at), {
                      addSuffix: true,
                      locale: nl,
                    })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
        {hasMore && (
          <div className="notification-popover__footer">
            <button
              type="button"
              className="notification-popover__more"
              onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
            >
              Meer laden
            </button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
