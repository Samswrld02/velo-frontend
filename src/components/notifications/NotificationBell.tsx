"use client";

import { useEffect, useCallback } from "react";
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
import type { Notification } from "@/api/types";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";

const NOTIFICATION_TYPE_LABELS: Record<string, string> = {
  new_ticket: "Nieuw ticket",
  ticket_closed: "Ticket gesloten",
  new_reply: "Nieuw antwoord",
};

export function NotificationBell() {
  const { currentOrganization } = useOrganization();
  const queryClient = useQueryClient();
  const router = useRouter();
  const orgId = currentOrganization?.id;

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

  const unreadCount = data?.unread_count ?? 0;
  const notifications = data?.data ?? [];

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
      if (notification.ticket_id) {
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
    <Popover>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label="Meldingen"
            className="relative rounded-md p-2 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            onClick={handleTriggerClick}
          />
        }
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-medium text-destructive-foreground">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <h3 className="text-sm font-medium">Meldingen</h3>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Alles gelezen
            </button>
          )}
        </div>
        <ScrollArea className="max-h-80">
          {notifications.length === 0 ? (
            <div className="px-3 py-6 text-center text-sm text-muted-foreground">
              Geen meldingen
            </div>
          ) : (
            <div className="divide-y">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleNotificationClick(notification)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter")
                      handleNotificationClick(notification);
                  }}
                  className={`group relative px-3 py-2.5 text-sm cursor-pointer hover:bg-accent transition-colors ${
                    !notification.is_read ? "bg-primary/5" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      {NOTIFICATION_TYPE_LABELS[notification.type] ??
                        notification.type}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!notification.is_read && (
                        <span className="mt-0.5 h-2 w-2 rounded-full bg-primary" />
                      )}
                      <button
                        type="button"
                        aria-label="Melding verwijderen"
                        onClick={(e) => handleDelete(e, notification.id)}
                        className="mt-0.5 opacity-0 group-hover:opacity-100 p-0.5 rounded text-muted-foreground hover:text-foreground transition-opacity"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  {notification.subject && (
                    <p className="mt-0.5 text-sm font-medium truncate pr-6">
                      {notification.ticket_number
                        ? `#${notification.ticket_number} — `
                        : ""}
                      {notification.subject}
                    </p>
                  )}
                  {notification.customer_name && (
                    <p className="text-xs text-muted-foreground truncate">
                      {notification.customer_name}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-muted-foreground">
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
      </PopoverContent>
    </Popover>
  );
}
