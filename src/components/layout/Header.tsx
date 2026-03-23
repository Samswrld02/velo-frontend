"use client";

import { Search, Bell, LayoutGrid, Plus } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { getInitials } from "@/lib/utils"

interface HeaderProps {
  onCreateTicket?: () => void
}

export function Header({ onCreateTicket }: HeaderProps) {
  const { user } = useAuth()
  const initials = user?.name ? getInitials(user.name) : "?"

  return (
    <header className="app-header">
      {/* Search */}
      <div className="app-header__search-wrapper">
        <div className="app-header__search">
          <Search className="app-header__search-icon" aria-hidden="true" />
          <input
            type="text"
            className="app-header__search-input"
            placeholder="Zoek tickets, gebruikers of logs..."
          />
        </div>
      </div>

      {/* Actions */}
      <div className="app-header__actions">
        <div className="app-header__icon-group">
          <button className="app-header__icon-btn" aria-label="Notificaties">
            <Bell aria-hidden="true" />
          </button>
          <button className="app-header__icon-btn" aria-label="App-menu">
            <LayoutGrid aria-hidden="true" />
          </button>
        </div>

        {onCreateTicket && (
          <button className="app-header__cta" onClick={onCreateTicket}>
            <Plus />
            <span>Ticket aanmaken</span>
          </button>
        )}

        <button className="app-header__avatar" aria-label="Gebruikersprofiel">
          <Avatar size="sm" aria-hidden="true">
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
        </button>
      </div>
    </header>
  )
}
