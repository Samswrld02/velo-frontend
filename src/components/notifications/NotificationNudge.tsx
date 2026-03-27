"use client"

import { useCallback } from "react"
import Link from "next/link"
import { useMutation } from "@tanstack/react-query"
import { Bell, X } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { updateProfile } from "@/api/profiles"

export function NotificationNudge() {
  const { user, setUser } = useAuth()

  const dismissMutation = useMutation({
    mutationFn: () =>
      updateProfile(user!.id, {
        preferences: {
          ...user!.preferences,
          nudge_v1_dismissed: true,
        },
      }),
    onSuccess: (updatedUser) => {
      setUser(updatedUser)
    },
  })

  const handleDismiss = useCallback(() => {
    dismissMutation.mutate()
  }, [dismissMutation])

  if (!user) return null
  if (user.preferences?.nudge_v1_dismissed) return null

  return (
    <div className="notification-nudge">
      <Bell className="notification-nudge__icon" />
      <p className="notification-nudge__text">
        We hebben je belangrijkste meldingen ingeschakeld —{" "}
        <Link href="/settings?tab=notifications" className="notification-nudge__link">
          pas ze aan
        </Link>{" "}
        als dat nodig is.
      </p>
      <button
        type="button"
        className="notification-nudge__dismiss"
        onClick={handleDismiss}
        disabled={dismissMutation.isPending}
        aria-label="Sluiten"
      >
        <X />
      </button>
    </div>
  )
}
