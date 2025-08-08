import bcrypt from "bcryptjs"
import { supabase } from "./supabase"
import type { Database } from "./supabase"

type User = Database["public"]["Tables"]["users"]["Row"]

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

export async function createUser(userData: {
  username: string
  email: string
  password: string
  plan: "free" | "paid"
}): Promise<{ user: User | null; error: string | null }> {
  try {
    // Check if username or email already exists
    const { data: existingUser } = await supabase
      .from("users")
      .select("id, username, email")
      .or(`username.eq.${userData.username},email.eq.${userData.email}`)
      .single()

    if (existingUser) {
      return {
        user: null,
        error: existingUser.username === userData.username ? "Username already exists" : "Email already exists",
      }
    }

    const passwordHash = await hashPassword(userData.password)
    const maxImageUploads = userData.plan === "paid" ? 1000000 : 50
    const cubeCount = userData.plan === "paid" ? 1000000 : 100

    const { data: user, error } = await supabase
      .from("users")
      .insert({
        username: userData.username,
        email: userData.email,
        password_hash: passwordHash,
        plan: userData.plan,
        max_image_uploads: maxImageUploads,
        cube_count: cubeCount,
        profile_picture: `/placeholder.svg?height=100&width=100&query=${userData.username}+profile`,
      })
      .select()
      .single()

    if (error) {
      return { user: null, error: error.message }
    }

    // Initialize empty cubes for the user
    await initializeUserCubes(user.id, cubeCount)

    return { user, error: null }
  } catch (error) {
    return { user: null, error: "Failed to create user" }
  }
}

export async function loginUser(
  username: string,
  password: string,
): Promise<{ user: User | null; error: string | null }> {
  try {
    const { data: user, error } = await supabase.from("users").select("*").eq("username", username).single()

    if (error || !user) {
      return { user: null, error: "Invalid username or password" }
    }

    const isValidPassword = await verifyPassword(password, user.password_hash)
    if (!isValidPassword) {
      return { user: null, error: "Invalid username or password" }
    }

    return { user, error: null }
  } catch (error) {
    return { user: null, error: "Login failed" }
  }
}

async function initializeUserCubes(userId: string, cubeCount: number) {
  const cubes = Array.from({ length: cubeCount }, (_, i) => ({
    user_id: userId,
    position: i,
    content_type: "empty" as const,
    content_data: "",
    caption: "",
  }))

  // Insert cubes in batches of 1000 to avoid query limits
  const batchSize = 1000
  for (let i = 0; i < cubes.length; i += batchSize) {
    const batch = cubes.slice(i, i + batchSize)
    await supabase.from("cubes").insert(batch)
  }
}

export async function getUserByUsername(username: string): Promise<User | null> {
  const { data: user } = await supabase.from("users").select("*").eq("username", username).single()

  return user
}

export async function getPaidUsers(): Promise<User[]> {
  const { data: users } = await supabase
    .from("users")
    .select("*")
    .eq("plan", "paid")
    .order("created_at", { ascending: true })

  return users || []
}
