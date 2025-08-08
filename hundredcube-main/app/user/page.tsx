"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { loadUser, isAuthenticated } from "@/lib/auth-service"
import { User } from "@/lib/types"
import { UserSpace } from "@/components/user-space"
import { Navigation } from "@/components/navigation"

export default function UserPage() {
  const router = useRouter()
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [authLoading, setAuthLoading] = useState(true)

  useEffect(() => {
    const checkAuth = async () => {
      if (isAuthenticated()) {
        try {
          const user = await loadUser();
          setCurrentUser({
            ...user,
            cubeCountLimit: user.isPaid ? 1000 : 100,
          });
        } catch (error) {
          console.error('Failed to load user:', error);
          router.push('/');
        }
      } else {
        router.push('/');
      }
      setAuthLoading(false);
    };

    checkAuth();
  }, [router])

  const handleSettings = () => {
    router.push('/settings');
  }

  const handleBackToMain = () => {
    router.push('/');
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    )
  }

  if (!currentUser) {
    return null; // The router will handle the redirect.
  }

  return (
    <UserSpace
      user={currentUser}
      currentUser={currentUser}
      onBack={handleBackToMain}
      onLogin={() => router.push('/')}
      onSettings={handleSettings}
    />
  )
}
