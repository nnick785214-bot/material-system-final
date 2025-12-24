import { createClient } from '@supabase/supabase-js'

// 客戶端 Supabase 實例 (瀏覽器端使用)
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

// 伺服器端 Supabase 實例 (具有 service_role 權限)
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
)

// 資料庫類型定義
export interface Material {
  id: string
  material_number: string
  title: string
  file_type: 'image' | 'video'
  file_url: string
  thumbnail_url?: string
  file_size?: number
  group_id?: string
  is_used: boolean
  used_at?: string
  used_by?: string
  embedding?: number[]
  uploaded_by?: string
  created_at: string
  updated_at: string
}

export interface MaterialGroup {
  id: string
  name: string
  description?: string
  created_by?: string
  created_at: string
  updated_at: string
}

export interface UserRole {
  id: string
  user_id: string
  role: 'admin' | 'uploader' | 'viewer'
  created_at: string
}

export interface MaterialUsageHistory {
  id: string
  material_id: string
  action: 'marked_used' | 'marked_unused'
  performed_by?: string
  performed_at: string
  notes?: string
}
