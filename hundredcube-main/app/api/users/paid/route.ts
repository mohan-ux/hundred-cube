import { NextResponse } from "next/server"
import { getPaidUsers } from "@/lib/auth"

export async function GET() {
  try {
    const users = await getPaidUsers()

    // Remove password hashes from response
    const usersWithoutPasswords = users.map(({ password_hash, ...user }) => user)

    return NextResponse.json({ users: usersWithoutPasswords })
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch paid users" }, { status: 500 })
  }
}
