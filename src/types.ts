export type Bindings = {
  DB: D1Database
  JWT_SECRET: string
  OPENAI_API_KEY?: string
  OPENAI_MODEL?: string        // 기본: gpt-4o-mini
  OPENAI_BASE_URL?: string     // 기본: https://api.openai.com/v1
  AI_DAILY_BUDGET_USD?: string // 1일 전체 한도 (기본: 5)
  AI_USER_DAILY_LIMIT?: string // 1인 1일 호출 한도 (기본: 20)
}

export type Variables = {
  user?: {
    id: number
    email: string
    name: string
    role: 'student' | 'instructor' | 'admin'
  }
}

export interface User {
  id: number
  email: string
  name: string
  role: 'student' | 'instructor' | 'admin'
  affiliation?: string
  major?: string
  user_type?: string
  purpose?: string
  avatar_url?: string
  bio?: string
  created_at: string
}

export interface Module {
  id: number
  order_num: number
  title: string
  subtitle: string
  description: string
  level: string
  duration_weeks: number
  duration_hours: number
  icon: string
  color: string
}

export interface Chapter {
  id: number
  module_id: number
  chapter_num: number
  title: string
  subtitle: string
  description: string
  learning_objectives: string
  duration_minutes: number
  video_url: string
  colab_url: string
  level: string
}

export interface Badge {
  id: number
  code: string
  name: string
  description: string
  tier: 'bronze' | 'silver' | 'gold' | 'platinum'
  icon: string
  color: string
  category: 'progress' | 'quiz' | 'essay' | 'code' | 'community' | 'special'
  criteria_type: string
  criteria_value: number | null
  points: number
  is_active: number
}

export interface UserBadge {
  id: number
  user_id: number
  badge_id: number
  awarded_at: string
  context_json: string | null
  notified: number
}

export interface Certificate {
  id: number
  user_id: number
  verification_code: string
  course_title: string
  total_chapters: number
  completed_chapters: number
  total_score: number
  total_study_minutes: number
  grade: string
  issuer_name: string
  issuer_signature: string
  issued_at: string
  revoked: number
  revoked_reason: string | null
  revoked_at: string | null
}
