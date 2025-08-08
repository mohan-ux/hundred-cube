import { type NextRequest, NextResponse } from "next/server"
import { createPaymentOrder } from "@/lib/payment-service"

export async function POST(request: NextRequest) {
  try {
    const { amount, currency } = await request.json()

    if (!amount) {
      return NextResponse.json({ error: "Amount is required" }, { status: 400 })
    }

    try {
      const order = await createPaymentOrder(amount)
      return NextResponse.json({ order })
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : 'Failed to create payment order' }, { status: 500 })
    }

    } catch (error) {
    return NextResponse.json({ error: "Failed to create payment order" }, { status: 500 })
  }
}
