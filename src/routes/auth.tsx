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
      <div class="min-h-[calc(100vh-10rem)] flex items-center justify-center py-12 px-4 bg-slate-50">
        <div class="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 border border-slate-200">
          <div class="text-center mb-8">
            <div class="w-14 h-14 mx-auto bg-gradient-to-br from-primary to-secondary rounded-xl flex items-center justify-center text-white text-2xl mb-3">
              <i class="fa-solid fa-dna"></i>
            </div>
            <h1 class="text-2xl font-black text-dark-text">로그인</h1>
            <p class="text-sm text-slate-500 mt-1">학습을 계속하려면 로그인하세요</p>
          </div>

          {error && (
            <div class="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
              <i class="fa-solid fa-triangle-exclamation mr-2"></i>
              {error === 'invalid' ? '이메일 또는 비밀번호가 올바르지 않습니다.' : error}
            </div>
          )}

          <form method="POST" action="/login" class="space-y-4">
            <input type="hidden" name="redirect" value={redirect} />
            <div>
              <label class="block text-sm font-bold text-slate-700 mb-1">이메일</label>
              <input type="email" name="email" required
                class="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                placeholder="student@aibio.edu" />
            </div>
            <div>
              <label class="block text-sm font-bold text-slate-700 mb-1">비밀번호</label>
              <input type="password" name="password" required
                class="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                placeholder="••••••••" />
            </div>
            <button type="submit" class="w-full bg-primary hover:bg-secondary text-white font-bold py-3 rounded-lg transition">
              로그인
            </button>
          </form>

          <div class="mt-6 pt-6 border-t border-slate-200 text-center">
            <p class="text-sm text-slate-600">
              아직 계정이 없으신가요?{' '}
              <a href="/register" class="text-primary font-bold hover:underline">회원가입</a>
            </p>
          </div>

          <div class="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-800">
            <div class="font-bold mb-2"><i class="fa-solid fa-info-circle mr-1"></i> 데모 계정</div>
            <div class="space-y-1 font-mono">
              <div>👤 수강생: <button onclick="fillDemo('student@aibio.edu')" class="underline hover:text-blue-600">student@aibio.edu</button> / password123</div>
              <div>🎓 강사: <button onclick="fillDemo('instructor@aibio.edu')" class="underline hover:text-blue-600">instructor@aibio.edu</button> / password123</div>
              <div>🔧 관리자: <button onclick="fillDemo('admin@aibio.edu')" class="underline hover:text-blue-600">admin@aibio.edu</button> / password123</div>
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
      <div class="min-h-[calc(100vh-10rem)] flex items-center justify-center py-12 px-4 bg-slate-50">
        <div class="max-w-lg w-full bg-white rounded-2xl shadow-xl p-8 border border-slate-200">
          <div class="text-center mb-6">
            <h1 class="text-2xl font-black text-dark-text">수강 신청 (회원가입)</h1>
            <p class="text-sm text-slate-500 mt-1">AI-BIO 학습 여정을 시작하세요</p>
          </div>

          {error && (
            <div class="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
              <i class="fa-solid fa-triangle-exclamation mr-2"></i>
              {error === 'exists' ? '이미 등록된 이메일입니다.' : error === 'short' ? '비밀번호는 8자 이상이어야 합니다.' : error}
            </div>
          )}

          <form method="POST" action="/register" class="space-y-4">
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-sm font-bold text-slate-700 mb-1">이름 *</label>
                <input type="text" name="name" required class="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary" />
              </div>
              <div>
                <label class="block text-sm font-bold text-slate-700 mb-1">이메일 *</label>
                <input type="email" name="email" required class="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary" />
              </div>
            </div>
            <div>
              <label class="block text-sm font-bold text-slate-700 mb-1">비밀번호 * <span class="text-xs font-normal text-slate-400">(8자 이상)</span></label>
              <input type="password" name="password" required minlength="8" class="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary" />
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-sm font-bold text-slate-700 mb-1">소속</label>
                <input type="text" name="affiliation" placeholder="예: 연세대학교" class="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary" />
              </div>
              <div>
                <label class="block text-sm font-bold text-slate-700 mb-1">전공</label>
                <input type="text" name="major" placeholder="예: 생명공학" class="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary" />
              </div>
            </div>
            <div>
              <label class="block text-sm font-bold text-slate-700 mb-1">수강 유형 *</label>
              <div class="grid grid-cols-2 gap-3">
                <label class="flex items-center gap-2 p-3 border border-slate-300 rounded-lg cursor-pointer hover:bg-accent has-[:checked]:bg-accent has-[:checked]:border-primary">
                  <input type="radio" name="user_type" value="student" checked class="text-primary" />
                  <span class="text-sm">대학(원)생</span>
                </label>
                <label class="flex items-center gap-2 p-3 border border-slate-300 rounded-lg cursor-pointer hover:bg-accent has-[:checked]:bg-accent has-[:checked]:border-primary">
                  <input type="radio" name="user_type" value="professional" class="text-primary" />
                  <span class="text-sm">재직자</span>
                </label>
              </div>
            </div>
            <div>
              <label class="block text-sm font-bold text-slate-700 mb-1">학습 목적</label>
              <textarea name="purpose" rows={2} placeholder="AI 바이오 인포매틱스 분야로의 커리어 전환" class="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary resize-none"></textarea>
            </div>
            <label class="flex items-start gap-2 text-sm">
              <input type="checkbox" required class="mt-0.5" />
              <span class="text-slate-600">개인정보 수집·이용에 동의합니다. (필수)</span>
            </label>
            <button type="submit" class="w-full bg-primary hover:bg-secondary text-white font-bold py-3 rounded-lg transition">
              가입하고 학습 시작하기 <i class="fa-solid fa-arrow-right ml-2"></i>
            </button>
          </form>

          <div class="mt-6 pt-6 border-t border-slate-200 text-center">
            <p class="text-sm text-slate-600">
              이미 계정이 있으신가요?{' '}
              <a href="/login" class="text-primary font-bold hover:underline">로그인</a>
            </p>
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
