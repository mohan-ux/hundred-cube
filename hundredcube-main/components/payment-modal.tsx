"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Loader2, ExternalLink } from "lucide-react"
import { createPaymentOrder, initRazorpay, openRazorpayCheckout, verifyPayment } from "@/lib/payment-service"

interface PaymentModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  userId: string
  userEmail: string
}

export function PaymentModal({ isOpen, onClose, onSuccess, userId, userEmail }: PaymentModalProps) {
  const [loading, setLoading] = useState(false)

  const [error, setError] = useState("")

  // Initialize Razorpay when component mounts
  useEffect(() => {
    initRazorpay(() => console.log('Razorpay initialized'))
  }, [])

  const handlePayment = async () => {
    setLoading(true)
    setError("")

    try {
      // Create payment order with Razorpay
      const order = await createPaymentOrder(2000) // Amount in cents (20.00)
      
      // Open Razorpay checkout
      openRazorpayCheckout({
        key: 'rzp_test_YourTestKey', // This should be replaced with your actual key
        amount: order.amount,
        currency: order.currency,
        name: 'HundredCube',
        description: 'Upgrade to Godly Plan',
        order_id: order.orderId,
        handler: async function (response: any) {
          try {
            // Verify the payment
            await verifyPayment(
              order.orderId,
              response.razorpay_payment_id,
              response.razorpay_signature
            )
            
            // Payment successful
            onSuccess()
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Payment verification failed')
            setLoading(false)
          }
        },
        prefill: {
          email: userEmail
        },
        theme: {
          color: '#0E4FF6'
        }
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to initiate payment')
      setLoading(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-[#0D0D0D] border-[#1A1A1A] text-white max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-white text-lg">Upgrade to Godly Plan</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="bg-[#1A1A1A] rounded-lg p-4">
            <h3 className="text-white font-medium mb-2">Godly Plan Features</h3>
            <ul className="text-gray-300 text-sm space-y-1">
              <li>• 1 Million Cubes</li>
              <li>• 1 Million Image Uploads</li>
              <li>• Unlimited Links & Text</li>
              <li>• Priority Support</li>
              <li>• Lifetime Access</li>
            </ul>
          </div>

          <div className="text-center">
            <div className="text-2xl font-bold text-white">$20</div>
            <div className="text-gray-400 text-sm">One-time payment</div>
          </div>

          {error && (
            <div className="bg-red-900/30 border border-red-900 text-red-300 p-2 rounded text-sm">
              {error}
            </div>
          )}

          <div className="bg-[#1A1A1A] rounded-lg p-3">
            <div className="flex items-center gap-2 text-sm text-gray-300">
              <ExternalLink className="w-4 h-4" />
              <span>Secure payment powered by Razorpay</span>
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1 border-[#333] hover:bg-[#1A1A1A] text-gray-300 hover:text-white bg-transparent"
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              onClick={handlePayment}
              disabled={loading}
              className="flex-1 bg-[#0E4FF6] text-white hover:bg-[#0E4FF6]/90"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                "Pay $20"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
