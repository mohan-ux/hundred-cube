import { type NextRequest, NextResponse } from "next/server"
import { createUser } from "@/lib/auth"

export async function POST(request: NextRequest) {
  try {
    const { username, email, password, plan } = await request.json()

    if (!username || !email || !password) {
      return NextResponse.json({ error: "Username, email, and password are required" }, { status: 400 })
    }

    const { user, error } = await createUser({
      username,
      email,
      password,
      plan: plan || "free",
    })

    if (error) {
      return NextResponse.json({ error }, { status: 400 })
    }

    // Remove password hash from response
    const { password_hash, ...userWithoutPassword } = user!

    return NextResponse.json({ user: userWithoutPassword })
  } catch (error) {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
