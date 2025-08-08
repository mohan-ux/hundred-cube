"use client"

import { useEffect, useState } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { CheckCircle, Loader2 } from "lucide-react"

export default function PaymentSuccess() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [verifying, setVerifying] = useState(true)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    const verifyPayment = async () => {
      const checkoutId = searchParams.get("checkout_id")
      const userId = searchParams.get("user_id")

      if (!checkoutId || !userId) {
        setVerifying(false)
        return
      }

      try {
        const response = await fetch("/api/payment/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ checkoutId, userId }),
        })

        const result = await response.json()
        setSuccess(result.success)
      } catch (error) {
        setSuccess(false)
      } finally {
        setVerifying(false)
      }
    }

    verifyPayment()
  }, [searchParams])

  if (verifying) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#0E4FF6] mx-auto mb-4" />
          <h1 className="text-white text-xl mb-2">Verifying Payment...</h1>
          <p className="text-gray-400">Please wait while we confirm your upgrade.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <div className="text-center max-w-md">
        {success ? (
          <>
            <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
            <h1 className="text-white text-2xl font-bold mb-2">Payment Successful!</h1>
            <p className="text-gray-400 mb-6">
              Welcome to the Godly Plan! You now have access to 1 million cubes and unlimited image uploads.
            </p>
            <Button onClick={() => router.push("/")} className="bg-[#0E4FF6] text-white hover:bg-[#0E4FF6]/90">
              Go to Your Cubes
            </Button>
          </>
        ) : (
          <>
            <div className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-2xl">✕</span>
            </div>
            <h1 className="text-white text-2xl font-bold mb-2">Payment Failed</h1>
            <p className="text-gray-400 mb-6">
              There was an issue processing your payment. Please try again or contact support.
            </p>
            <Button onClick={() => router.push("/")} className="bg-[#0E4FF6] text-white hover:bg-[#0E4FF6]/90">
              Back to Home
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
