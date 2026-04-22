import { sign, verify } from 'hono/jwt'
import type { Context, Next } from 'hono'

// Web Crypto 기반 SHA-256 해시 (Cloudflare Workers 호환)
export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(password)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const passwordHash = await hashPassword(password)
  return passwordHash === hash
}

const JWT_ALG = 'HS256'

export async function generateToken(payload: any, secret: string): Promise<string> {
  return await sign({
    ...payload,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7, // 7 days
  }, secret, JWT_ALG)
}

export async function verifyToken(token: string, secret: string): Promise<any> {
  try {
    return await verify(token, secret, JWT_ALG)
  } catch {
    return null
  }
}

// 쿠키 또는 Authorization 헤더에서 토큰 추출하여 사용자 정보 주입
export async function authMiddleware(c: Context, next: Next) {
  const authHeader = c.req.header('Authorization')
  const cookieHeader = c.req.header('Cookie') || ''
  let token: string | null = null

  if (authHeader?.startsWith('Bearer ')) {
    token = authHeader.slice(7)
  } else {
    const match = cookieHeader.match(/auth_token=([^;]+)/)
    if (match) token = decodeURIComponent(match[1])
  }

  if (token) {
    const payload = await verifyToken(token, c.env.JWT_SECRET)
    if (payload) {
      c.set('user', {
        id: payload.id,
        email: payload.email,
        name: payload.name,
        role: payload.role,
      })
    }
  }
  await next()
}

// 로그인 필수
export function requireAuth(c: Context, next: Next) {
  const user = c.get('user')
  if (!user) {
    if (c.req.header('Accept')?.includes('application/json')) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    return c.redirect('/login?redirect=' + encodeURIComponent(c.req.path))
  }
  return next()
}

// 관리자 필수
export function requireAdmin(c: Context, next: Next) {
  const user = c.get('user')
  if (!user || user.role !== 'admin') {
    if (c.req.header('Accept')?.includes('application/json')) {
      return c.json({ error: 'Forbidden' }, 403)
    }
    return c.redirect('/')
  }
  return next()
}
