"use client";

import { Bell, LayoutGrid, Plus } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { getInitials } from "@/lib/utils"
import { GlobalSearch } from "@/components/layout/GlobalSearch"

interface HeaderProps {
  onCreateTicket?: () => void
}

export function Header({ onCreateTicket }: HeaderProps) {
  const { user } = useAuth()
  const initials = user?.name ? getInitials(user.name) : "?"

  return (
    <header className="app-header">
      {/* Search */}
      <GlobalSearch />

      {/* Actions */}
      <div className="app-header__actions">
        <div className="app-header__icon-group">
          <button className="app-header__icon-btn">
            <Bell />
          </button>
          <button className="app-header__icon-btn">
            <LayoutGrid />
          </button>
        </div>

        {onCreateTicket && (
          <button className="app-header__cta" onClick={onCreateTicket}>
            <Plus />
            <span>Ticket aanmaken</span>
          </button>
        )}

        <div className="app-header__avatar">
          <Avatar size="sm">
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
        </div>
      </div>
    </header>
  )
}
