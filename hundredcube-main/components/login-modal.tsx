"use client"

import type React from "react"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { login } from "@/lib/auth-service"

interface LoginModalProps {
  onComplete: (data: any) => void
  onCancel: () => void
  onSignupClick?: () => void
}

export function LoginModal({ onComplete, onCancel, onSignupClick }: LoginModalProps) {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      const user = await login(formData.email, formData.password)
      onComplete(user)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={true} onOpenChange={onCancel}>
      <DialogContent className="bg-[#0D0D0D] border-[#1A1A1A] text-white max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-white text-lg">Login to HundredCube</DialogTitle>
        </DialogHeader>

        {error && (
          <div className="bg-red-900/30 border border-red-900 text-red-300 p-2 rounded text-sm">
            {error}
          </div>
        )}
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="email" className="text-sm text-gray-300">
              Email
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="Enter your email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="bg-[#0D0D0D] border-[#1A1A1A] text-white placeholder:text-gray-500 h-10"
              required
            />
          </div>

          <div>
            <Label htmlFor="password" className="text-sm text-gray-300">
              Password
            </Label>
            <Input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="bg-[#0D0D0D] border-[#1A1A1A] text-white placeholder:text-gray-500 h-10"
              required
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              className="flex-1 border-[#1A1A1A] hover:bg-[#1A1A1A] text-white h-10 bg-transparent"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="flex-1 bg-white text-black hover:bg-gray-200 h-10">
              {loading ? "Logging in..." : "Login"}
            </Button>
          </div>
        </form>

        <div className="relative flex justify-center text-xs uppercase pt-6">
          <span className="bg-[#0D0D0D] px-2 text-gray-400">
            Or continue with
          </span>
        </div>

        <Button
          variant="outline"
          className="w-full bg-white text-black hover:bg-gray-200 h-10 mt-4"
        >
          <img src="/placeholder-logo.svg" alt="Google Logo" className="h-5 w-5 mr-2" />
          Login with Google
        </Button>

        <div className="text-center pt-2">
          <p className="text-gray-400 text-xs">
            Don't have an account?{" "}
            <button
              onClick={onSignupClick}
              className="text-[#0E4FF6] hover:underline"
            >
              Sign up here
            </button>
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}
