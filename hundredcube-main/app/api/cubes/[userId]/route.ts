import { type NextRequest, NextResponse } from "next/server"
import { getUserCubes } from "@/lib/cubes"

export async function GET(request: NextRequest, { params }: { params: { userId: string } }) {
  try {
    const cubes = await getUserCubes(params.userId)
    return NextResponse.json({ cubes })
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch cubes" }, { status: 500 })
  }
}
