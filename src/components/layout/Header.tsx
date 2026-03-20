"use client";

import { Search, Bell, LayoutGrid, Plus } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

function getInitials(name: string): string {
  return (
    name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "?"
  )
}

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
          <Search className="app-header__search-icon" />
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
