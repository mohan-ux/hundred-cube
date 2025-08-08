"use client"

import { Navigation } from "@/components/navigation"
import { Crown, Users } from "lucide-react"
import type { User } from "@/lib/types"

interface LandingPageProps {
  users: User[]
  currentUser: User | null
  onUserClick: (user: User) => void
  onLogin: () => void
  onSignup: () => void
  onSettings: () => void
}

export function LandingPage({ users, currentUser, onUserClick, onLogin, onSignup, onSettings }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-black flex flex-col">
      <Navigation user={currentUser} onLogin={onLogin} onSignup={onSignup} onSettings={onSettings} />

      <div className="flex-1 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-white text-2xl md:text-3xl font-medium mb-2">HundredCube Community</h1>
            <p className="text-gray-400 text-sm md:text-base">Discover amazing cube spaces from our paid users</p>
          </div>

          {/* Users Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {users.map((user) => (
              <div
                key={user.username}
                onClick={() => onUserClick(user)}
                className="bg-[#0D0D0D] border border-[#1A1A1A] rounded-lg p-4 cursor-pointer hover:border-[#333] transition-colors group"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-[#0E4FF6] rounded-full flex items-center justify-center">
                      <span className="text-white text-sm font-medium">{user.username?.charAt(0).toUpperCase() || 'U'}</span>
                    </div>
                    {user.isCreator && <Crown className="w-4 h-4 text-yellow-400" />}
                  </div>
                  <div className="text-[#4e4e4e] group-hover:text-gray-300 transition-colors">
                    <Users className="w-4 h-4" />
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="text-white font-medium text-sm">{user.username}</h3>
                  {user.description && <p className="text-gray-400 text-xs">{user.description}</p>}
                  <div className="flex items-center justify-between">
                    <span className="text-[#0E4FF6] text-xs font-medium">{user.cubeCountLimit?.toLocaleString()} cubes</span>
                    <span className="text-green-400 text-xs">Paid</span>
                  </div>
                </div>

                {/* Mini preview grid */}
                <div className="mt-3 grid grid-cols-5 gap-[1px] bg-[#1A1A1A] p-1 rounded">
                  {Array.from({ length: 25 }, (_, i) => (
                    <div key={i} className="aspect-square bg-black border border-[#1A1A1A]" />
                  ))}
                </div>

                <div className="mt-3 text-center">
                  <span className="text-gray-400 text-xs group-hover:text-white transition-colors">
                    Click to explore →
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Add more users indicator */}
          <div className="mt-8 text-center">
            <div className="inline-flex items-center gap-2 bg-[#0D0D0D] border border-[#1A1A1A] rounded-lg px-4 py-2">
              <div className="w-2 h-2 bg-[#0E4FF6] rounded-full animate-pulse" />
              <span className="text-gray-400 text-sm">More paid users joining daily...</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
