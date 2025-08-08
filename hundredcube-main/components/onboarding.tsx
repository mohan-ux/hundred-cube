"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { Check } from "lucide-react"
import { register } from "@/lib/auth-service"

interface OnboardingProps {
  onComplete: (data: any) => void
  onCancel: () => void
}

export function Onboarding({ onComplete, onCancel }: OnboardingProps) {
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    plan: "free",
  })
  const [loading, setLoading] = useState(false)

  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      // Register the user with our API
      const user = await register(formData.email, formData.password)
      onComplete(user)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed')
      setLoading(false)
    }
  }

  const handlePlanSelect = (plan: string) => {
    setFormData({ ...formData, plan })
  }

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <h1 className="text-white text-xl font-medium mb-6 text-left">Create your HundredCube space!</h1>
        </div>

        {error && (
          <div className="bg-red-900/30 border border-red-900 text-red-300 p-2 rounded text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Input
              type="text"
              placeholder="username"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              className="bg-[#0D0D0D] border-[#1A1A1A] text-white placeholder:text-gray-500 h-10"
              required
            />
            <p className="text-green-400 text-xs mt-1">e.g., hundredcube.com/username</p>
            <p className="text-gray-400 text-xs">This is your unique handle—you'll share this link with others.</p>
          </div>

          <div>
            <Input
              type="email"
              placeholder="yourname@email.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="bg-[#0D0D0D] border-[#1A1A1A] text-white placeholder:text-gray-500 h-10"
              required
            />
          </div>

          <div>
            <Input
              type="password"
              placeholder="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="bg-[#0D0D0D] border-[#1A1A1A] text-white placeholder:text-gray-500 h-10"
              required
            />
          </div>

          <div className="space-y-3">
            <p className="text-gray-400 text-sm">Your Selection</p>

            <Card
              className={`cursor-pointer transition-colors ${
                formData.plan === "paid" ? "bg-white border-white" : "bg-[#0D0D0D] border-[#1A1A1A] hover:border-[#333]"
              }`}
              onClick={() => handlePlanSelect("paid")}
            >
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`text-sm font-medium ${formData.plan === "paid" ? "text-black" : "text-white"}`}>
                      Godly Plan - $20/lifetime
                    </p>
                    <p className={`text-xs ${formData.plan === "paid" ? "text-gray-600" : "text-gray-400"}`}>
                      1 Million Cubes • 1 Million image uploads
                    </p>
                  </div>
                  <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                      formData.plan === "paid" ? "bg-black border-black" : "border-gray-400 hover:border-gray-300"
                    }`}
                  >
                    {formData.plan === "paid" && <Check className="w-2 h-2 text-white" />}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card
              className={`cursor-pointer transition-colors ${
                formData.plan === "free" ? "bg-white border-white" : "bg-[#0D0D0D] border-[#1A1A1A] hover:border-[#333]"
              }`}
              onClick={() => handlePlanSelect("free")}
            >
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`text-sm font-medium ${formData.plan === "free" ? "text-black" : "text-white"}`}>
                      Free Plan - $0/lifetime
                    </p>
                    <p className={`text-xs ${formData.plan === "free" ? "text-gray-600" : "text-gray-400"}`}>
                      100 Cubes • 50 image uploads
                    </p>
                  </div>
                  <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                      formData.plan === "free" ? "bg-black border-black" : "border-gray-400 hover:border-gray-300"
                    }`}
                  >
                    {formData.plan === "free" && <Check className="w-2 h-2 text-white" />}
                  </div>
                </div>
              </CardContent>
            </Card>

            <p className="text-gray-400 text-xs">Try for free—upgrade anytime to keep enjoying.</p>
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
              {loading ? "Creating..." : "Done"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
