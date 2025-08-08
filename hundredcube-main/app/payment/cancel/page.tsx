"use client"

import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"

export default function PaymentCancel() {
  const router = useRouter()

  return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <div className="text-center max-w-md">
        <div className="w-16 h-16 bg-gray-500 rounded-full flex items-center justify-center mx-auto mb-4">
          <span className="text-white text-2xl">⏸</span>
        </div>
        <h1 className="text-white text-2xl font-bold mb-2">Payment Cancelled</h1>
        <p className="text-gray-400 mb-6">
          Your payment was cancelled. You can try again anytime to upgrade to the Godly Plan.
        </p>
        <Button onClick={() => router.push("/")} className="bg-[#0E4FF6] text-white hover:bg-[#0E4FF6]/90">
          Back to Home
        </Button>
      </div>
    </div>
  )
}
