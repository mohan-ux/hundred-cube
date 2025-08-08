import { type NextRequest, NextResponse } from "next/server"
import { handleDodoWebhook } from "@/lib/payments"

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json()

    // Verify webhook signature (implement based on Dodo's webhook security)
    const signature = request.headers.get("dodo-signature")

    if (!signature) {
      return NextResponse.json({ error: "Missing signature" }, { status: 401 })
    }

    // TODO: Implement signature verification based on Dodo's documentation
    // const isValidSignature = verifyDodoSignature(payload, signature)
    // if (!isValidSignature) {
    //   return NextResponse.json({ error: "Invalid signature" }, { status: 401 })
    // }

    const result = await handleDodoWebhook(payload)

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 })
  }
}
