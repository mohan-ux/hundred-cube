import { type NextRequest, NextResponse } from "next/server"
import { updateCube } from "@/lib/cubes"

export async function POST(request: NextRequest) {
  try {
    const { userId, position, content_type, content_data, caption } = await request.json()

    if (!userId || position === undefined || !content_type) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const result = await updateCube(userId, position, {
      content_type,
      content_data,
      caption,
    })

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error updating cube:", error)
    const errorMessage = error instanceof Error ? error.message : "Failed to update cube"
    console.error("Error details:", errorMessage)
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}
