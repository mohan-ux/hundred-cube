"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Navigation } from "@/components/navigation"
import { UserSpace } from "@/components/user-space"
import { LoginModal } from "@/components/login-modal"
import { SignupModal } from "@/components/signup-modal"
import { getInitialAuthState, loadUser, isAuthenticated } from "@/lib/auth-service"
import { useRouter } from "next/navigation"
import { APIUser, User, transformAPIUserToUser } from "@/lib/types"

// Function to fetch paid users from API
const fetchPaidUsers = async (): Promise<User[]> => {
  try {
    const response = await fetch('http://127.0.0.1:8080/api/users/paid', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const apiUsers: APIUser[] = await response.json();
    return apiUsers.map(transformAPIUserToUser);
  } catch (error) {
    console.error('Error fetching paid users:', error);
    return [];
  }
};

// Initialize the PAID_USERS variable (will be populated dynamically)
let PAID_USERS: User[] = [];

// Function to initialize paid users data
const initializePaidUsers = async () => {
  try {
    PAID_USERS = await fetchPaidUsers();
    console.log('Paid users loaded:', PAID_USERS.length);
  } catch (error) {
    console.error('Failed to initialize paid users:', error);
  }
};

// Call this function when your app starts or component mounts
initializePaidUsers();

export default function HundredCubeApp() {
  const router = useRouter()
  const [currentView, setCurrentView] = useState<"main" | "user-space">("main")
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [hoveredCell, setHoveredCell] = useState<number | null>(null)
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })
  const [showLoginModal, setShowLoginModal] = useState(false)
  const [showSignupModal, setShowSignupModal] = useState(false)
  const [authLoading, setAuthLoading] = useState(true)
  
  // Mock user cubes data for viewing other users
  const [userCubes, setUserCubes] = useState<Record<string, any[]>>({})

  // Check if user is authenticated on load
  useEffect(() => {
    const checkAuth = async () => {
      if (isAuthenticated()) {
        try {
          const user = await loadUser();
          setCurrentUser(user);
          // Redirect to user page if authenticated
          router.push('/user');
        } catch (error) {
          console.error('Failed to load user:', error);
        }
      }
      setAuthLoading(false);
    };
    
    checkAuth();
  }, [router])

  // Generate grid with paid users and empty cells
  const generateGrid = () => {
    const grid = []

    // Add paid users to first cells
    for (let i = 0; i < PAID_USERS.length; i++) {
      grid.push({
        type: "user" as const,
        user: PAID_USERS[i],
        position: i,
      })
    }

    // Fill remaining cells as empty (for future paid users)
    const totalCells = 1000
    for (let i = PAID_USERS.length; i < totalCells; i++) {
      grid.push({
        type: "empty" as const,
        user: null,
        position: i,
      })
    }

    return grid
  }

  const gridCells = generateGrid()

  const handleUserClick = (user: User) => {
    setSelectedUser(user)
    setCurrentView("user-space")
  }

  const handleBackToMain = () => {
    setSelectedUser(null)
    setCurrentView("main")
  }

  const handleSettings = () => {
    router.push('/settings');
  }

  const handleBuildCubes = () => {
    if (currentUser) {
      router.push('/user');
    } else {
      setShowSignupModal(true)
    }
  }

  const handleLogin = () => {
    setShowLoginModal(true)
    setShowSignupModal(false)
  }

  const handleSignup = () => {
    setShowSignupModal(true)
    setShowLoginModal(false)
  }

  const handleLoginComplete = (userData: User) => {
    setCurrentUser(userData)
    setShowLoginModal(false)
    router.push('/user');
  }
  
  const handleSignupComplete = (userData: User) => {
    setCurrentUser(userData)
    setShowSignupModal(false)
    router.push('/user');
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    setMousePosition({ x: e.clientX, y: e.clientY })
  }

  // Show loading while checking auth
  if (authLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    )
  }

  // If user is logged in, redirect to user page
  if (currentUser) {
    return null; // Router will handle the redirect
  }

  // If viewing a user's space
  if (currentView === "user-space" && selectedUser) {
    return (
      <UserSpace
        user={selectedUser}
        currentUser={currentUser}
        cubes={selectedUser.username ? userCubes[selectedUser.username] || [] : []}
        onBack={handleBackToMain}
        onLogin={handleLogin}
        onSettings={handleSettings}
      />
    )
  }

  // If user is logged out, show landing page with paid users
  return (
    <div className="min-h-screen bg-black pt-[42px]" onMouseMove={handleMouseMove}>
      <Navigation
        user={currentUser}
        onLogin={handleLogin}
        onSignup={handleSignup}
        onBuildCubes={handleBuildCubes}
      />

      {/* Landing Page Grid with Paid Users */}
      <div className="overflow-auto">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(60px,1fr))] sm:grid-cols-[repeat(auto-fit,minmax(80px,1fr))] md:grid-cols-[repeat(auto-fit,minmax(100px,1fr))] gap-0">
          {gridCells.map((cell, index) => (
            <div
              key={`cell-${index}`}
              className={`aspect-square border border-[#1A1A1A] relative group ${
                cell.type === "user" ? "cursor-pointer hover:border-[#333]" : ""
              } transition-colors`}
              onClick={() => cell.type === "user" && cell.user && handleUserClick(cell.user)}
              onMouseEnter={() => setHoveredCell(index)}
              onMouseLeave={() => setHoveredCell(null)}
            >
              {cell.type === "user" && cell.user ? (
                <>
                  <div className="w-full h-full relative overflow-hidden">
                    <img
                      src={cell.user.profilePicture || "/placeholder.svg"}
                      alt={cell.user.username}
                      className="w-full h-full object-cover"
                    />
                    {cell.user.isCreator && (
                      <div className="absolute top-1 right-1">
                        <div className="w-3 h-3 bg-yellow-400 rounded-full flex items-center justify-center">
                          <span className="text-black text-[8px]">★</span>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                </>
              ) : (
                <div className="w-full h-full bg-black" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Tooltip for user info */}
      {hoveredCell !== null && gridCells[hoveredCell]?.type === "user" && gridCells[hoveredCell]?.user && (
        <div
          className="fixed z-50 bg-black/90 text-white px-3 py-2 rounded text-sm pointer-events-none border border-[#1A1A1A]"
          style={{
            left: mousePosition.x + 10,
            top: mousePosition.y - 40,
          }}
        >
          <div className="font-medium">{gridCells[hoveredCell].user!.username}</div>
          <div className="text-xs text-gray-400">{gridCells[hoveredCell].user!.description}</div>
          <div className="text-xs text-[#0E4FF6]">{gridCells[hoveredCell].user!.cubeCountLimit?.toLocaleString()} cubes</div>
        </div>
      )}

      {showLoginModal && <LoginModal onComplete={handleLoginComplete} onCancel={() => setShowLoginModal(false)} onSignupClick={handleSignup} />}
      {showSignupModal && <SignupModal onComplete={handleSignupComplete} onCancel={() => setShowSignupModal(false)} onLoginClick={handleLogin} />}
    </div>
  )
}
