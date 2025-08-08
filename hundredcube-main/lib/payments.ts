import { supabase } from "./supabase"

export interface DodoCheckoutSession {
  id: string
  url: string
  status: string
}

export async function createDodoCheckout(
  userId: string,
  userEmail: string,
): Promise<{ checkout: DodoCheckoutSession | null; error: string | null }> {
  try {
    const response = await fetch("https://api.dodopayments.com/v1/checkouts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.DODO_API_KEY}`,
      },
      body: JSON.stringify({
        amount: 2000, // $20.00 in cents
        currency: "USD",
        success_url: `${process.env.NEXT_PUBLIC_BASE_URL}/payment/success`,
        cancel_url: `${process.env.NEXT_PUBLIC_BASE_URL}/payment/cancel`,
        customer_email: userEmail,
        metadata: {
          user_id: userId,
          plan: "godly",
        },
        description: "HundredCube Godly Plan - Lifetime Access",
      }),
    })

    if (!response.ok) {
      const error = await response.json()
      return { checkout: null, error: error.message || "Failed to create checkout" }
    }

    const checkout = await response.json()
    return { checkout, error: null }
  } catch (error) {
    return { checkout: null, error: "Failed to create checkout session" }
  }
}

export async function verifyDodoPayment(checkoutId: string): Promise<{
  isValid: boolean
  paymentData: any
  error?: string
}> {
  try {
    const response = await fetch(`https://api.dodopayments.com/v1/checkouts/${checkoutId}`, {
      headers: {
        Authorization: `Bearer ${process.env.DODO_API_KEY}`,
      },
    })

    if (!response.ok) {
      return { isValid: false, paymentData: null, error: "Failed to verify payment" }
    }

    const paymentData = await response.json()

    // Check if payment is completed
    const isValid = paymentData.status === "completed"

    return { isValid, paymentData }
  } catch (error) {
    return { isValid: false, paymentData: null, error: "Payment verification failed" }
  }
}

export async function upgradeUserToPaid(
  userId: string,
  paymentData: {
    dodoCheckoutId: string
    dodoPaymentId: string
    amount: number
  },
): Promise<{ success: boolean; error?: string }> {
  try {
    // Record the payment
    const { error: paymentError } = await supabase.from("payments").insert({
      user_id: userId,
      dodo_checkout_id: paymentData.dodoCheckoutId,
      dodo_payment_id: paymentData.dodoPaymentId,
      amount: paymentData.amount,
      currency: "USD",
      status: "completed",
    })

    if (paymentError) {
      return { success: false, error: "Failed to record payment" }
    }

    // Upgrade user to paid plan
    const { error: userError } = await supabase
      .from("users")
      .update({
        plan: "paid",
        max_image_uploads: 1000000,
        cube_count: 1000000,
      })
      .eq("id", userId)

    if (userError) {
      return { success: false, error: "Failed to upgrade user" }
    }

    // Add additional cubes (from 100 to 1M)
    const additionalCubes = Array.from({ length: 999900 }, (_, i) => ({
      user_id: userId,
      position: i + 100,
      content_type: "empty" as const,
      content_data: "",
      caption: "",
    }))

    // Insert additional cubes in batches
    const batchSize = 1000
    for (let i = 0; i < additionalCubes.length; i += batchSize) {
      const batch = additionalCubes.slice(i, i + batchSize)
      await supabase.from("cubes").insert(batch)
    }

    return { success: true }
  } catch (error) {
    return { success: false, error: "Upgrade failed" }
  }
}

export async function handleDodoWebhook(payload: any): Promise<{ success: boolean; error?: string }> {
  try {
    const { type, data } = payload

    if (type === "checkout.completed") {
      const { id: checkoutId, metadata, amount } = data
      const userId = metadata?.user_id

      if (!userId) {
        return { success: false, error: "No user ID in metadata" }
      }

      // Upgrade the user
      const result = await upgradeUserToPaid(userId, {
        dodoCheckoutId: checkoutId,
        dodoPaymentId: data.payment_id || checkoutId,
        amount: amount,
      })

      return result
    }

    return { success: true }
  } catch (error) {
    return { success: false, error: "Webhook processing failed" }
  }
}
