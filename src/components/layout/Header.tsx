"use client";

import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { LogOut, Settings } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { getInitials } from "@/lib/utils"
import { GlobalSearch } from "@/components/layout/GlobalSearch"
import { NotificationBell } from "@/components/notifications/NotificationBell"

/** Bovenbalk: zoeken links, meldingen en profielmenu rechtsboven (op elk scherm). */
export function Header() {
  const router = useRouter()
  const { user, logout } = useAuth()
  const initials = user?.name ? getInitials(user.name) : "?"

  function handleOpenSettings() {
    router.push("/settings")
  }

  async function handleLogout() {
    await logout()
    toast.success("Je bent succesvol uitgelogd.")
  }

  return (
    <header className="app-header">
      <GlobalSearch />

      <div className="app-header__actions">
        {/* De bel staat alleen hier: twee bellen zouden elke realtime toast dubbel tonen. */}
        <NotificationBell className="app-header__icon-btn" />

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                className="app-header__avatar"
                aria-label="Gebruikersprofiel"
              />
            }
          >
            <Avatar size="sm" aria-hidden="true">
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuGroup>
              <DropdownMenuLabel>
                {user?.name && (
                  <span className="app-header__user-name">{user.name}</span>
                )}
                <span className="app-header__user-email">{user?.email}</span>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleOpenSettings}>
              <Settings />
              Instellingen
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} variant="destructive">
              <LogOut />
              Uitloggen
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
