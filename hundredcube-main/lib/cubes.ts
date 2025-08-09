import { supabase } from "./supabase"
import type { Database } from "./supabase"

type Cube = Database["public"]["Tables"]["cubes"]["Row"]

export async function getUserCubes(userId: string): Promise<Cube[]> {
  const { data: cubes } = await supabase
    .from("cubes")
    .select("*")
    .eq("user_id", userId)
    .order("position", { ascending: true })

  return cubes || []
}

export async function updateCube(
  userId: string,
  position: number,
  cubeData: {
    content_type: "image" | "link" | "text" | "empty"
    content_data: string
    caption?: string
  },
): Promise<{ success: boolean; error?: string }> {
  try {
    // If it's an image upload, check and update user's image count
    if (cubeData.content_type === "image") {
      const { data: user } = await supabase
        .from("users")
        .select("image_uploads, max_image_uploads")
        .eq("id", userId)
        .single()

      if (user && user.image_uploads >= user.max_image_uploads) {
        return { success: false, error: "Image upload limit reached" }
      }

      // Update user's image upload count
      await supabase
        .from("users")
        .update({ image_uploads: (user?.image_uploads || 0) + 1 })
        .eq("id", userId)
    }

    const { error } = await supabase
      .from("cubes")
      .update({
        content_type: cubeData.content_type,
        content_data: cubeData.content_data,
        caption: cubeData.caption || null,
      })
      .eq("user_id", userId)
      .eq("position", position)

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Error in updateCube function:", error)
    const errorMessage = error instanceof Error ? error.message : "Failed to update cube"
    return { success: false, error: errorMessage }
  }
}

export async function getUserStats(userId: string): Promise<{
  totalCubes: number
  usedCubes: number
  imageUploads: number
  maxImageUploads: number
}> {
  const [userResult, cubesResult] = await Promise.all([
    supabase.from("users").select("image_uploads, max_image_uploads, cube_count").eq("id", userId).single(),
    supabase.from("cubes").select("content_type").eq("user_id", userId).neq("content_type", "empty"),
  ])

  const user = userResult.data
  const usedCubes = cubesResult.data?.length || 0

  return {
    totalCubes: user?.cube_count || 0,
    usedCubes,
    imageUploads: user?.image_uploads || 0,
    maxImageUploads: user?.max_image_uploads || 0,
  }
}
