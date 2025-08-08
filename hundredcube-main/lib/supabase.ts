import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          username: string
          email: string
          password_hash: string
          plan: "free" | "paid"
          image_uploads: number
          max_image_uploads: number
          cube_count: number
          profile_picture: string | null
          description: string | null
          is_creator: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          username: string
          email: string
          password_hash: string
          plan?: "free" | "paid"
          image_uploads?: number
          max_image_uploads?: number
          cube_count?: number
          profile_picture?: string | null
          description?: string | null
          is_creator?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          username?: string
          email?: string
          password_hash?: string
          plan?: "free" | "paid"
          image_uploads?: number
          max_image_uploads?: number
          cube_count?: number
          profile_picture?: string | null
          description?: string | null
          is_creator?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      cubes: {
        Row: {
          id: string
          user_id: string
          position: number
          content_type: "image" | "link" | "text" | "empty"
          content_data: string | null
          caption: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          position: number
          content_type: "image" | "link" | "text" | "empty"
          content_data?: string | null
          caption?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          position?: number
          content_type?: "image" | "link" | "text" | "empty"
          content_data?: string | null
          caption?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      payments: {
        Row: {
          id: string
          user_id: string
          razorpay_payment_id: string | null
          razorpay_order_id: string | null
          amount: number
          currency: string
          status: "pending" | "completed" | "failed"
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          razorpay_payment_id?: string | null
          razorpay_order_id?: string | null
          amount: number
          currency?: string
          status?: "pending" | "completed" | "failed"
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          razorpay_payment_id?: string | null
          razorpay_order_id?: string | null
          amount?: number
          currency?: string
          status?: "pending" | "completed" | "failed"
          created_at?: string
        }
      }
    }
  }
}
