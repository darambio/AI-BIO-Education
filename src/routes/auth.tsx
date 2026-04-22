import { Hono } from 'hono'
import { setCookie, deleteCookie } from 'hono/cookie'
import { Header, Footer } from '../components/layout'
import { hashPassword, verifyPassword, generateToken } from '../utils/auth'
import type { Bindings, Variables } from '../types'

export const authRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>()

// ============ 로그인 페이지 ============
authRoutes.get('/login', (c) => {
  const user = c.get('user')
  if (user) return c.redirect('/dashboard')

  const error = c.req.query('error')
  const redirect = c.req.query('redirect') || '/dashboard'

  return c.render(
    <>
      <Header user={null} />
      <div class="min-h-[calc(100vh-10rem)] flex items-center justify-center py-12 px-4 bg-slate-50 dark:bg-slate-950">
        <div class="max-w-md w-full card shadow-card">
          <div class="card-body">
            <div class="text-center mb-8">
              <div class="w-14 h-14 mx-auto bg-gradient-brand rounded-2xl flex items-center justify-center text-white text-2xl mb-3 shadow-brand">
                <i class="fa-solid fa-dna"></i>
              </div>
              <h1 class="text-2xl font-black text-dark-text dark:text-slate-100">로그인</h1>
              <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">학습을 계속하려면 로그인하세요</p>
            </div>

            {error && (
              <div class="mb-4 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm rounded-lg">
                <i class="fa-solid fa-triangle-exclamation mr-2"></i>
                {error === 'invalid' ? '이메일 또는 비밀번호가 올바르지 않습니다.' : error}
              </div>
            )}

            <form method="POST" action="/login" class="space-y-4">
              <input type="hidden" name="redirect" value={redirect} />
              <div>
                <label class="form-label">이메일</label>
                <input type="email" name="email" required autocomplete="email" class="form-input" placeholder="student@aibio.edu" />
              </div>
              <div>
                <label class="form-label">비밀번호</label>
                <input type="password" name="password" required autocomplete="current-password" class="form-input" placeholder="••••••••" />
              </div>
              <button type="submit" class="btn-primary btn-lg w-full">
                <i class="fa-solid fa-right-to-bracket"></i>로그인
              </button>
            </form>

            <div class="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800 text-center">
              <p class="text-sm text-slate-600 dark:text-slate-400">
                아직 계정이 없으신가요?{' '}
                <a href="/register" class="text-primary dark:text-secondary-300 font-bold hover:underline">회원가입</a>
              </p>
            </div>

            <div class="mt-6 p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 rounded-xl text-xs text-blue-800 dark:text-blue-200">
              <div class="font-bold mb-2"><i class="fa-solid fa-info-circle mr-1"></i> 데모 계정</div>
              <div class="space-y-1 font-mono">
                <div>👤 수강생: <button type="button" onclick="fillDemo('student@aibio.edu')" class="underline hover:text-blue-600 dark:hover:text-blue-400">student@aibio.edu</button> / password123</div>
                <div>🎓 강사: <button type="button" onclick="fillDemo('instructor@aibio.edu')" class="underline hover:text-blue-600 dark:hover:text-blue-400">instructor@aibio.edu</button> / password123</div>
                <div>🔧 관리자: <button type="button" onclick="fillDemo('admin@aibio.edu')" class="underline hover:text-blue-600 dark:hover:text-blue-400">admin@aibio.edu</button> / password123</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: `
        function fillDemo(email) {
          document.querySelector('input[name=email]').value = email;
          document.querySelector('input[name=password]').value = 'password123';
        }
      ` }} />
      <Footer />
    </>,
    { title: '로그인' }
  )
})

// ============ 로그인 처리 ============
authRoutes.post('/login', async (c) => {
  const body = await c.req.parseBody()
  const email = String(body.email || '').trim().toLowerCase()
  const password = String(body.password || '')
  const redirect = String(body.redirect || '/dashboard')

  if (!email || !password) {
    return c.redirect('/login?error=invalid')
  }

  const user = await c.env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).first<any>()
  if (!user) return c.redirect('/login?error=invalid')

  const valid = await verifyPassword(password, user.password_hash)
  if (!valid) return c.redirect('/login?error=invalid')

  const token = await generateToken(
    { id: user.id, email: user.email, name: user.name, role: user.role },
    c.env.JWT_SECRET
  )
  setCookie(c, 'auth_token', token, {
    httpOnly: true,
    secure: false, // dev
    sameSite: 'Lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  })

  return c.redirect(redirect)
})

// ============ 회원가입 페이지 ============
authRoutes.get('/register', (c) => {
  const user = c.get('user')
  if (user) return c.redirect('/dashboard')

  const error = c.req.query('error')

  return c.render(
    <>
      <Header user={null} />
      <div class="min-h-[calc(100vh-10rem)] flex items-center justify-center py-12 px-4 bg-slate-50 dark:bg-slate-950">
        <div class="max-w-lg w-full card shadow-card">
          <div class="card-body">
            <div class="text-center mb-6">
              <div class="w-14 h-14 mx-auto bg-gradient-brand rounded-2xl flex items-center justify-center text-white text-2xl mb-3 shadow-brand">
                <i class="fa-solid fa-user-plus"></i>
              </div>
              <h1 class="text-2xl font-black text-dark-text dark:text-slate-100">수강 신청 (회원가입)</h1>
              <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">AI-BIO 학습 여정을 시작하세요</p>
            </div>

            {error && (
              <div class="mb-4 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm rounded-lg">
                <i class="fa-solid fa-triangle-exclamation mr-2"></i>
                {error === 'exists' ? '이미 등록된 이메일입니다.' : error === 'short' ? '비밀번호는 8자 이상이어야 합니다.' : error}
              </div>
            )}

            <form method="POST" action="/register" class="space-y-4">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="form-label">이름 *</label>
                  <input type="text" name="name" required class="form-input" />
                </div>
                <div>
                  <label class="form-label">이메일 *</label>
                  <input type="email" name="email" required autocomplete="email" class="form-input" />
                </div>
              </div>
              <div>
                <label class="form-label">비밀번호 * <span class="text-xs font-normal text-slate-400">(8자 이상)</span></label>
                <input type="password" name="password" required minlength="8" autocomplete="new-password" class="form-input" />
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="form-label">소속</label>
                  <input type="text" name="affiliation" placeholder="예: 연세대학교" class="form-input" />
                </div>
                <div>
                  <label class="form-label">전공</label>
                  <input type="text" name="major" placeholder="예: 생명공학" class="form-input" />
                </div>
              </div>
              <div>
                <label class="form-label">수강 유형 *</label>
                <div class="grid grid-cols-2 gap-3">
                  <label class="flex items-center gap-2 p-3 border border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer hover:bg-accent dark:hover:bg-slate-800 has-[:checked]:bg-accent dark:has-[:checked]:bg-primary-900/30 has-[:checked]:border-primary dark:has-[:checked]:border-secondary-400 transition">
                    <input type="radio" name="user_type" value="student" checked class="text-primary" />
                    <span class="text-sm text-dark-text dark:text-slate-200">대학(원)생</span>
                  </label>
                  <label class="flex items-center gap-2 p-3 border border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer hover:bg-accent dark:hover:bg-slate-800 has-[:checked]:bg-accent dark:has-[:checked]:bg-primary-900/30 has-[:checked]:border-primary dark:has-[:checked]:border-secondary-400 transition">
                    <input type="radio" name="user_type" value="professional" class="text-primary" />
                    <span class="text-sm text-dark-text dark:text-slate-200">재직자</span>
                  </label>
                </div>
              </div>
              <div>
                <label class="form-label">학습 목적</label>
                <textarea name="purpose" rows={2} placeholder="AI 바이오 인포매틱스 분야로의 커리어 전환" class="form-input resize-none"></textarea>
              </div>
              <label class="flex items-start gap-2 text-sm">
                <input type="checkbox" required class="mt-0.5" />
                <span class="text-slate-600 dark:text-slate-400">개인정보 수집·이용에 동의합니다. (필수)</span>
              </label>
              <button type="submit" class="btn-primary btn-lg w-full">
                <i class="fa-solid fa-rocket"></i>가입하고 학습 시작하기
              </button>
            </form>

            <div class="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800 text-center">
              <p class="text-sm text-slate-600 dark:text-slate-400">
                이미 계정이 있으신가요?{' '}
                <a href="/login" class="text-primary dark:text-secondary-300 font-bold hover:underline">로그인</a>
              </p>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>,
    { title: '회원가입' }
  )
})

// ============ 회원가입 처리 ============
authRoutes.post('/register', async (c) => {
  const body = await c.req.parseBody()
  const email = String(body.email || '').trim().toLowerCase()
  const password = String(body.password || '')
  const name = String(body.name || '').trim()
  const affiliation = String(body.affiliation || '')
  const major = String(body.major || '')
  const user_type = String(body.user_type || 'student')
  const purpose = String(body.purpose || '')

  if (password.length < 8) {
    return c.redirect('/register?error=short')
  }

  const existing = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first()
  if (existing) {
    return c.redirect('/register?error=exists')
  }

  const hash = await hashPassword(password)
  const result = await c.env.DB.prepare(`
    INSERT INTO users (email, password_hash, name, role, affiliation, major, user_type, purpose)
    VALUES (?, ?, ?, 'student', ?, ?, ?, ?)
  `).bind(email, hash, name, affiliation, major, user_type, purpose).run()

  const userId = result.meta.last_row_id as number

  // 기본 전체 과정에 자동 등록 (pending)
  await c.env.DB.prepare(`
    INSERT INTO enrollments (user_id, course_id, status)
    VALUES (?, 1, 'approved')
  `).bind(userId).run()

  // 신규 가입 early_bird 배지 부여
  try {
    const { awardSignupBadges } = await import('../utils/badges')
    await awardSignupBadges(c.env.DB, userId)
  } catch (e) {
    console.error('signup badge error:', e)
  }

  const token = await generateToken(
    { id: userId, email, name, role: 'student' },
    c.env.JWT_SECRET
  )
  setCookie(c, 'auth_token', token, {
    httpOnly: true,
    secure: false,
    sameSite: 'Lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  })

  return c.redirect('/dashboard?welcome=1')
})

// ============ 로그아웃 ============
authRoutes.get('/logout', (c) => {
  deleteCookie(c, 'auth_token', { path: '/' })
  return c.redirect('/')
})
