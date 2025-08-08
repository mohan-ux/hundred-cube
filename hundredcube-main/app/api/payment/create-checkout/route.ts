import { type NextRequest, NextResponse } from "next/server"
import { createDodoCheckout } from "@/lib/payments"

export async function POST(request: NextRequest) {
  try {
    const { userId, userEmail } = await request.json()

    if (!userId || !userEmail) {
      return NextResponse.json({ error: "User ID and email are required" }, { status: 400 })
    }

    const { checkout, error } = await createDodoCheckout(userId, userEmail)

    if (error) {
      return NextResponse.json({ error }, { status: 500 })
    }

    return NextResponse.json({ checkout })
  } catch (error) {
    return NextResponse.json({ error: "Failed to create checkout session" }, { status: 500 })
  }
}
