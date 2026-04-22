export type Bindings = {
  DB: D1Database
  JWT_SECRET: string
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
