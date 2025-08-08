import { type NextRequest, NextResponse } from "next/server"
import { verifyDodoPayment, upgradeUserToPaid } from "@/lib/payments"

export async function POST(request: NextRequest) {
  try {
    const { checkoutId, userId } = await request.json()

    if (!checkoutId || !userId) {
      return NextResponse.json({ error: "Missing required payment data" }, { status: 400 })
    }

    // Verify payment with Dodo
    const { isValid, paymentData, error } = await verifyDodoPayment(checkoutId)

    if (!isValid) {
      return NextResponse.json({ error: error || "Invalid payment" }, { status: 400 })
    }

    // Upgrade user to paid plan
    const result = await upgradeUserToPaid(userId, {
      dodoCheckoutId: checkoutId,
      dodoPaymentId: paymentData.payment_id || checkoutId,
      amount: paymentData.amount,
    })

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: "Payment verification failed" }, { status: 500 })
  }
}
