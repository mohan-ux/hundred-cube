"use client"

import { Button } from "@/components/ui/button"
import type { User } from "@/lib/types"

interface NavigationProps {
  user?: User | null
  onLogin?: () => void
  onSignup?: () => void
  onSettings?: () => void
  onBuildCubes?: () => void
}

export function Navigation({ user, onLogin, onSignup, onSettings, onBuildCubes }: NavigationProps) {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-[#0E4FF6] h-[42px] flex items-center justify-between px-4 text-white text-sm font-medium w-full">
      <div className="flex items-center">
        {user ? (
          <span>{user.username}</span>
        ) : (
          <Button
            variant="ghost"
            className="text-white hover:bg-white/10 h-auto p-0 font-medium"
            onClick={onBuildCubes}
          >
            Build your free cubes
          </Button>
        )}
      </div>

      <div className="flex items-center gap-4">
        {user ? (
          <Button variant="ghost" className="text-white hover:bg-white/10 h-auto p-0 font-medium" onClick={onSettings}>
            Settings
          </Button>
        ) : (
          <div className="flex items-center gap-4">
            <Button variant="ghost" className="text-white hover:bg-white/10 h-auto p-0 font-medium" onClick={onLogin}>
              Login
            </Button>
            <Button variant="ghost" className="text-white hover:bg-white/10 h-auto p-0 font-medium" onClick={onSignup}>
              Sign up
            </Button>
          </div>
        )}
      </div>
    </nav>
  )
}
