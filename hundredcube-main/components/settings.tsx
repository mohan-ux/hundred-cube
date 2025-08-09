"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"

import type { User, UserPlanDetails } from "@/lib/types"

interface SettingsProps {
  user: User
  onClose: () => void
  onUpgrade?: () => void
  onDelete?: () => void
  onPlanUpdate?: () => void
}

export function Settings({ user, onUpgrade, onClose, onDelete, onPlanUpdate }: SettingsProps) {
  const [showUpgradeTiers, setShowUpgradeTiers] = useState(false)
  const [userPlanDetails, setUserPlanDetails] = useState<UserPlanDetails | null>(null)

  const fetchUserPlan = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      if (!token) {
        console.log('No token found, skipping plan details fetch.');
        return;
      }
      const response = await fetch('http://127.0.0.1:8080/api/user/plan', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data: UserPlanDetails = await response.json();
      setUserPlanDetails(data);
    } catch (error) {
      console.error('Error fetching user plan details:', error);
    }
  };

  // Fetch user plan details on component mount or user change
  useEffect(() => {
    if (user) {
      fetchUserPlan();
    }
  }, [user]);

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      const script = document.createElement("script")
      script.src = "https://checkout.razorpay.com/v1/checkout.js"
      script.onload = () => {
        resolve(true)
      }
      script.onerror = () => {
        resolve(false)
      }
      document.body.appendChild(script)
    })
  }

  const handleUpgrade = async () => {
    const res = await loadRazorpayScript()

    if (!res) {
      alert("Razorpay SDK failed to load. Are you online?")
      return
    }

    try {
      // 1. Call backend to create subscription order (no body needed based on your handler)
      const orderRes = await fetch("http://127.0.0.1:8080/api/payment/place-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("auth_token") || ""}`,
        },
        // No body needed - your handler hardcodes the pro plan details
      })

      if (!orderRes.ok) {
        const errorData = await orderRes.json().catch(() => ({ error: "Unknown error" }))
        alert(`Failed to create order: ${errorData.error || "Please try again"}`)
        return
      }

      const orderData = await orderRes.json()
      console.log("Order created:", orderData)
      
      const { order_id: razorpay_order_id, amount, currency, plan } = orderData

      const options = {
        key: "rzp_test_OUi7jQx22qZEwX", // replace with real test key
        amount: amount, // already in paise from backend (99900)
        currency: currency || "INR",
        name: "HundredCube",
        description: "Pro Plan Subscription",
        order_id: razorpay_order_id,
        handler: async function (response: any) {
          try {
            console.log("Payment response:", response)
            
            // 2. Verify payment with correct body format for your handler
            const verifyBody = {
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
            }
            
            console.log("Sending verification request:", verifyBody)
            
            const verifyRes = await fetch("http://127.0.0.1:8080/api/payment/verify", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${localStorage.getItem("auth_token") || ""}`,
              },
              body: JSON.stringify(verifyBody),
            })

            console.log("Verification response status:", verifyRes.status)
            console.log("Verification response headers:", Object.fromEntries(verifyRes.headers.entries()))

            if (!verifyRes.ok) {
              // Get the raw response text first
              const responseText = await verifyRes.text()
              console.error("Raw response text:", responseText)
              
              let errorData
              try {
                errorData = JSON.parse(responseText)
              } catch (e) {
                errorData = { error: `Server returned ${verifyRes.status}: ${responseText}` }
              }
              
              console.error("Verification failed:", errorData)
              alert(`Payment verification failed: ${errorData.error || "Please contact support"}`)
              return
            }

            const verifyData = await verifyRes.json()
            console.log("Verification successful:", verifyData)
            
            alert("Payment successful! Your Pro plan has been activated.")
            setShowUpgradeTiers(false)
            onUpgrade?.()
            // Refresh user plan details after successful payment
            onPlanUpdate?.()
          } catch (error) {
            console.error("Verification error:", error)
            alert("Payment verification failed due to network error. Please contact support.")
          }
        },
        modal: {
          ondismiss: function() {
            console.log("Payment modal was closed")
          }
        },
        prefill: {
          name: user.username || "",
          email: user.email || "",
          contact: "", // Optional
        },
        theme: {
          color: "#0E4FF6",
        },
      }

      const rzp1 = new (window as any).Razorpay(options)
      rzp1.on('payment.failed', function (response: any) {
        alert(`Payment failed: ${response.error.description}`)
        console.error("Payment failed:", response.error)
      })
      rzp1.open()
    } catch (error) {
      console.error("Order creation error:", error)
      alert("Failed to create order. Please check your connection and try again.")
    }
  }

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="bg-[#0D0D0D] border-[#1A1A1A] text-white max-w-md">
        <DialogHeader>
          <DialogTitle className="text-white text-lg">
            {showUpgradeTiers ? "Choose Your Plan" : "Settings"}
          </DialogTitle>
        </DialogHeader>

        {showUpgradeTiers ? (
          <div className="grid grid-cols-1 gap-4">
            <Card className="bg-[#0D0D0D] border-[#1A1A1A]">
              <CardHeader>
                <CardTitle className="text-white text-base">Free Tier</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-gray-400 text-sm">{userPlanDetails?.cube_count_limit || user.cubeCountLimit} Cubes</p>
                <p className="text-gray-400 text-sm">{userPlanDetails?.max_image_uploads || user.maxImageUploads} Image Uploads</p>
                <Button 
                  onClick={() => setShowUpgradeTiers(false)} 
                  className="w-full bg-gray-600 text-white hover:bg-gray-700 text-xs h-8 mt-4"
                >
                  Current Plan
                </Button>
              </CardContent>
            </Card>
            
            <Card className="bg-[#0E4FF6] border-[#1A1A1A]">
              <CardHeader>
                <CardTitle className="text-white text-base">Pro Tier</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-white text-sm">{userPlanDetails?.cube_count_limit || user.cubeCountLimit} Cubes</p>
                <p className="text-white text-sm">{userPlanDetails?.max_image_uploads || user.maxImageUploads} Image Uploads</p>
                <p className="text-white text-sm font-semibold">₹999</p>
                <Button 
                  onClick={() => {
                    handleUpgrade()
                  }} 
                  className="w-full bg-white text-[#0E4FF6] hover:bg-gray-200 text-xs h-8 mt-4"
                >
                  Upgrade Now
                </Button>
              </CardContent>
            </Card>
            
            <Button 
              onClick={() => setShowUpgradeTiers(false)}
              variant="outline"
              className="w-full border-[#1A1A1A] text-gray-400 hover:bg-[#1A1A1A] hover:text-white text-xs h-8"
            >
              Back to Settings
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <Card className="bg-[#0D0D0D] border-[#1A1A1A]">
              <CardHeader>
                <CardTitle className="text-white text-base">Account Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-gray-400 text-sm">Username</p>
                  <p className="text-white text-sm">{userPlanDetails?.username || user.username || "Not set"}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">Email</p>
                  <p className="text-white text-sm">{userPlanDetails?.email || user.email}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">Password</p>
                  <p className="text-white text-sm">••••••••</p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-[#0D0D0D] border-[#1A1A1A]">
              <CardHeader>
                <CardTitle className="text-white text-base">Plan</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white font-medium text-sm">
                      {userPlanDetails?.plan || (user.isPaid ? "Pro Plan" : "Free Plan")}
                    </p>
                    <p className="text-gray-400 text-xs">
                      {user.isPaid 
                        ? `Cubes: ${userPlanDetails?.cube_count_limit || user.cubeCountLimit} • Images: ${userPlanDetails?.max_image_uploads || user.maxImageUploads}`
                        : `Cubes: ${userPlanDetails?.cube_count_limit || user.cubeCountLimit} • Images: ${userPlanDetails?.max_image_uploads || user.maxImageUploads}`
                      }
                    </p>
                  </div>
                  {!user.isPaid && userPlanDetails?.plan !== 'Pro Plan' && (
                    <Button 
                      onClick={() => setShowUpgradeTiers(true)} 
                      className="bg-[#0E4FF6] text-white hover:bg-[#0E4FF6]/90 text-xs h-8"
                    >
                      Upgrade
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-[#0D0D0D] border-[#1A1A1A]">
              <CardHeader>
                <CardTitle className="text-white text-base">Account Actions</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <Button
                  onClick={() => {
                    localStorage.removeItem('auth_token');
                    window.location.href = '/';
                  }}
                  variant="outline"
                  className="w-full border-[#1A1A1A] hover:bg-[#1A1A1A] text-white h-8 text-xs"
                >
                  Logout
                </Button>
              </CardContent>
            </Card>

            <Card className="bg-[#0D0D0D] border-[#1A1A1A]">
              <CardHeader>
                <CardTitle className="text-red-400 text-base">Danger Zone</CardTitle>
              </CardHeader>
              <CardContent>
                <Button
                  onClick={onDelete}
                  variant="destructive"
                  className="w-full bg-red-600 hover:bg-red-700 h-8 text-xs"
                >
                  Delete Account Permanently
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}