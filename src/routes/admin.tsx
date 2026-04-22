import { Hono } from 'hono'
import { Header, Footer } from '../components/layout'
import { requireAdmin } from '../utils/auth'
import type { Bindings, Variables } from '../types'

export const adminRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>()

adminRoutes.use('*', requireAdmin)

// ============ 관리자 대시보드 ============
adminRoutes.get('/', async (c) => {
  const user = c.get('user')!
  const db = c.env.DB

  const stats = await db.prepare(`
    SELECT
      (SELECT COUNT(*) FROM users WHERE role = 'student') AS students,
      (SELECT COUNT(*) FROM users) AS total_users,
      (SELECT COUNT(*) FROM enrollments WHERE status = 'approved') AS enrollments,
      (SELECT COUNT(*) FROM enrollments WHERE status = 'pending') AS pending_enrollments,
      (SELECT COUNT(*) FROM quiz_attempts) AS total_attempts,
      (SELECT COUNT(*) FROM posts) AS total_posts,
      (SELECT AVG(percentage) FROM quiz_attempts) AS avg_score,
      (SELECT COUNT(*) FROM progress WHERE status = 'completed') AS completed_chapters
  `).first<any>()

  const recentUsers = await db.prepare(`
    SELECT id, name, email, role, affiliation, created_at FROM users
    ORDER BY created_at DESC LIMIT 5
  `).all()

  const recentEnrollments = await db.prepare(`
    SELECT e.*, u.name AS user_name, u.email, co.title AS course_title
    FROM enrollments e
    JOIN users u ON u.id = e.user_id
    JOIN courses co ON co.id = e.course_id
    ORDER BY e.enrolled_at DESC LIMIT 5
  `).all()

  const chapterStats = await db.prepare(`
    SELECT ch.id, ch.chapter_num, ch.title,
      COUNT(p.id) AS total_progress,
      SUM(CASE WHEN p.status = 'completed' THEN 1 ELSE 0 END) AS completed_count
    FROM chapters ch
    LEFT JOIN progress p ON p.chapter_id = ch.id AND p.lesson_id IS NULL
    GROUP BY ch.id
    ORDER BY ch.chapter_num
  `).all()

  return c.render(
    <>
      <Header user={user} current="admin" />

      <section class="bg-gradient-to-br from-slate-900 to-slate-700 text-white py-10">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-xs font-bold tracking-widest text-yellow-300 mb-2">ADMIN DASHBOARD</div>
          <h1 class="text-3xl md:text-4xl font-black">관리자 콘솔</h1>
          <p class="text-white/70 mt-1">교육 운영 데이터와 사용자를 관리합니다.</p>
        </div>
      </section>

      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 통계 카드 */}
        <div class="grid md:grid-cols-4 gap-4 mb-8">
          {[
            { icon: 'fa-users', label: '총 수강생', value: stats?.students, color: 'primary' },
            { icon: 'fa-user-plus', label: '승인 대기', value: stats?.pending_enrollments, color: 'brand-orange' },
            { icon: 'fa-book-bookmark', label: '완료된 챕터', value: stats?.completed_chapters, color: 'brand-green' },
            { icon: 'fa-chart-line', label: '퀴즈 평균', value: `${Math.round(stats?.avg_score || 0)}점`, color: 'secondary' },
          ].map(s => (
            <div class="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800">
              <div class={`w-10 h-10 rounded-lg bg-${s.color}/10 text-${s.color} flex items-center justify-center mb-3`}>
                <i class={`fa-solid ${s.icon}`}></i>
              </div>
              <div class="text-3xl font-black text-dark-text dark:text-slate-100">{s.value || 0}</div>
              <div class="text-xs text-slate-500 dark:text-slate-400 mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        <div class="grid lg:grid-cols-2 gap-6 mb-8">
          {/* 최근 가입 사용자 */}
          <div class="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800">
            <div class="flex items-center justify-between mb-4">
              <h3 class="font-black text-dark-text dark:text-slate-100"><i class="fa-solid fa-user-plus text-primary mr-2"></i>최근 가입</h3>
              <a href="/admin/users" class="text-xs font-bold text-primary hover:underline">전체보기 →</a>
            </div>
            <table class="w-full text-sm">
              <thead>
                <tr class="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 text-left">
                  <th class="py-2">이름</th><th>이메일</th><th>역할</th><th>가입일</th>
                </tr>
              </thead>
              <tbody>
                {(recentUsers.results as any[]).map(u => (
                  <tr class="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td class="py-2 font-bold">{u.name}</td>
                    <td class="text-xs text-slate-500 dark:text-slate-400">{u.email}</td>
                    <td><span class="text-[10px] bg-accent dark:bg-primary-900/30 text-primary px-1.5 py-0.5 rounded">{u.role}</span></td>
                    <td class="text-xs text-slate-400 dark:text-slate-500">{new Date(u.created_at).toLocaleDateString('ko-KR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 최근 수강 신청 */}
          <div class="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800">
            <div class="flex items-center justify-between mb-4">
              <h3 class="font-black text-dark-text dark:text-slate-100"><i class="fa-solid fa-graduation-cap text-primary mr-2"></i>최근 수강</h3>
              <a href="/admin/enrollments" class="text-xs font-bold text-primary hover:underline">전체보기 →</a>
            </div>
            <div class="space-y-2">
              {(recentEnrollments.results as any[]).map(e => (
                <div class="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-950 rounded-lg">
                  <div>
                    <div class="font-bold text-sm">{e.user_name}</div>
                    <div class="text-xs text-slate-500 dark:text-slate-400 truncate">{e.course_title}</div>
                  </div>
                  <span class={`text-[10px] px-2 py-0.5 rounded font-bold ${
                    e.status === 'approved' ? 'bg-brand-green text-white' :
                    e.status === 'pending' ? 'bg-brand-orange text-white' :
                    'bg-slate-300 text-slate-700'
                  }`}>{e.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 챕터별 수강 현황 */}
        <div class="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 mb-8">
          <h3 class="font-black text-dark-text dark:text-slate-100 mb-4"><i class="fa-solid fa-list-check text-primary mr-2"></i>챕터별 학습 현황</h3>
          <div class="space-y-3">
            {(chapterStats.results as any[]).map((ch: any) => {
              const rate = ch.total_progress > 0 ? Math.round((ch.completed_count / ch.total_progress) * 100) : 0
              return (
                <div>
                  <div class="flex items-center justify-between mb-1">
                    <div class="font-bold text-sm">제{ch.chapter_num}장. {ch.title}</div>
                    <div class="text-xs text-slate-500 dark:text-slate-400">
                      <strong class="text-primary">{ch.completed_count || 0}</strong> / {ch.total_progress || 0}명 완료 ({rate}%)
                    </div>
                  </div>
                  <div class="bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                    <div class="h-full bg-gradient-to-r from-primary to-secondary transition-all" style={`width:${rate}%`}></div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* 빠른 액션 */}
        <div class="grid md:grid-cols-4 gap-4">
          {[
            { href: '/admin/users', icon: 'fa-users', label: '사용자 관리' },
            { href: '/admin/enrollments', icon: 'fa-graduation-cap', label: '수강신청 관리' },
            { href: '/admin/content', icon: 'fa-book', label: '콘텐츠 관리' },
            { href: '/admin/analytics', icon: 'fa-chart-pie', label: '데이터 분석' },
          ].map(a => (
            <a href={a.href} class="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 hover:border-primary hover:shadow-lg transition text-center">
              <div class="w-12 h-12 mx-auto mb-2 rounded-lg bg-accent dark:bg-primary-900/30 text-primary flex items-center justify-center text-xl">
                <i class={`fa-solid ${a.icon}`}></i>
              </div>
              <div class="font-bold text-sm">{a.label}</div>
            </a>
          ))}
        </div>
      </div>

      <Footer />
    </>,
    { title: '관리자' }
  )
})

// ============ 사용자 관리 ============
adminRoutes.get('/users', async (c) => {
  const user = c.get('user')!
  const users = await c.env.DB.prepare(`
    SELECT u.*, (SELECT COUNT(*) FROM enrollments WHERE user_id = u.id) AS enrollment_count
    FROM users u ORDER BY u.created_at DESC
  `).all()

  return c.render(
    <>
      <Header user={user} current="admin" />
      <div class="max-w-7xl mx-auto px-4 py-8">
        <h1 class="text-3xl font-black text-dark-text dark:text-slate-100 mb-6">사용자 관리</h1>
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <table class="w-full text-sm">
            <thead>
              <tr class="bg-slate-50 dark:bg-slate-950 text-xs text-slate-600 dark:text-slate-400 text-left">
                <th class="p-3">ID</th><th>이름</th><th>이메일</th><th>역할</th><th>소속</th><th>수강</th><th>가입일</th>
              </tr>
            </thead>
            <tbody>
              {(users.results as any[]).map(u => (
                <tr class="border-t border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td class="p-3 text-slate-400 dark:text-slate-500">#{u.id}</td>
                  <td class="font-bold">{u.name}</td>
                  <td class="text-xs">{u.email}</td>
                  <td><span class={`text-[10px] px-2 py-0.5 rounded font-bold ${u.role === 'admin' ? 'bg-brand-orange text-white' : u.role === 'instructor' ? 'bg-secondary text-white' : 'bg-accent text-primary'}`}>{u.role}</span></td>
                  <td class="text-xs text-slate-500 dark:text-slate-400">{u.affiliation || '-'}</td>
                  <td class="text-center"><strong>{u.enrollment_count}</strong></td>
                  <td class="text-xs text-slate-400 dark:text-slate-500">{new Date(u.created_at).toLocaleDateString('ko-KR')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <Footer />
    </>,
    { title: '사용자 관리' }
  )
})

// ============ 수강신청 관리 ============
adminRoutes.get('/enrollments', async (c) => {
  const user = c.get('user')!
  const enrollments = await c.env.DB.prepare(`
    SELECT e.*, u.name AS user_name, u.email, u.affiliation, co.title AS course_title, co.cohort
    FROM enrollments e
    JOIN users u ON u.id = e.user_id
    JOIN courses co ON co.id = e.course_id
    ORDER BY e.enrolled_at DESC
  `).all()

  return c.render(
    <>
      <Header user={user} current="admin" />
      <div class="max-w-7xl mx-auto px-4 py-8">
        <h1 class="text-3xl font-black text-dark-text dark:text-slate-100 mb-6">수강신청 관리</h1>
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <table class="w-full text-sm">
            <thead>
              <tr class="bg-slate-50 dark:bg-slate-950 text-xs text-slate-600 dark:text-slate-400 text-left">
                <th class="p-3">수강생</th><th>과정</th><th>기수</th><th>상태</th><th>결제</th><th>신청일</th><th>액션</th>
              </tr>
            </thead>
            <tbody>
              {(enrollments.results as any[]).map(e => (
                <tr class="border-t border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td class="p-3">
                    <div class="font-bold">{e.user_name}</div>
                    <div class="text-xs text-slate-500 dark:text-slate-400">{e.email}</div>
                    <div class="text-xs text-slate-400 dark:text-slate-500">{e.affiliation}</div>
                  </td>
                  <td class="text-xs">{e.course_title}</td>
                  <td class="text-xs">{e.cohort}</td>
                  <td><span class={`text-[10px] px-2 py-0.5 rounded font-bold ${e.status === 'approved' ? 'bg-brand-green text-white' : e.status === 'pending' ? 'bg-brand-orange text-white' : 'bg-slate-300'}`}>{e.status}</span></td>
                  <td><span class={`text-[10px] px-2 py-0.5 rounded ${e.payment_status === 'paid' ? 'bg-primary text-white' : 'bg-slate-200'}`}>{e.payment_status}</span></td>
                  <td class="text-xs text-slate-400 dark:text-slate-500">{new Date(e.enrolled_at).toLocaleDateString('ko-KR')}</td>
                  <td>
                    {e.status === 'pending' && (
                      <form method="POST" action={`/admin/enrollments/${e.id}/approve`} class="inline">
                        <button class="text-xs bg-brand-green text-white px-2 py-1 rounded font-bold">승인</button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <Footer />
    </>,
    { title: '수강신청 관리' }
  )
})

adminRoutes.post('/enrollments/:id/approve', async (c) => {
  const id = parseInt(c.req.param('id'))
  await c.env.DB.prepare(`UPDATE enrollments SET status = 'approved', approved_at = CURRENT_TIMESTAMP WHERE id = ?`).bind(id).run()
  return c.redirect('/admin/enrollments')
})

// ============ 콘텐츠 관리 ============
adminRoutes.get('/content', async (c) => {
  const user = c.get('user')!
  const chapters = await c.env.DB.prepare(`
    SELECT ch.*, m.title AS module_title,
      (SELECT COUNT(*) FROM lessons WHERE chapter_id = ch.id) AS lesson_count,
      (SELECT COUNT(*) FROM quiz_questions qq JOIN quizzes q ON q.id = qq.quiz_id WHERE q.chapter_id = ch.id) AS question_count
    FROM chapters ch
    JOIN modules m ON m.id = ch.module_id
    ORDER BY ch.chapter_num
  `).all()

  return c.render(
    <>
      <Header user={user} current="admin" />
      <div class="max-w-7xl mx-auto px-4 py-8">
        <h1 class="text-3xl font-black text-dark-text dark:text-slate-100 mb-6">콘텐츠 관리 (CMS)</h1>
        <div class="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 text-sm text-blue-800">
          <i class="fa-solid fa-info-circle mr-2"></i> 현재는 시드 데이터 기반 읽기 전용 모드입니다. 추후 Phase에서 콘텐츠 편집 기능이 활성화됩니다.
        </div>
        <div class="grid md:grid-cols-2 gap-4">
          {(chapters.results as any[]).map(ch => (
            <div class="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800">
              <div class="flex items-start justify-between mb-2">
                <div>
                  <div class="text-xs text-slate-400 dark:text-slate-500">{ch.module_title}</div>
                  <div class="font-black text-dark-text dark:text-slate-100">제{ch.chapter_num}장. {ch.title}</div>
                </div>
                <span class="text-[10px] bg-accent dark:bg-primary-900/30 text-primary px-2 py-1 rounded">{ch.level}</span>
              </div>
              <div class="text-xs text-slate-500 dark:text-slate-400 mb-3">{ch.subtitle}</div>
              <div class="flex gap-3 text-xs text-slate-500 dark:text-slate-400 pt-3 border-t border-slate-100 dark:border-slate-800">
                <span><i class="fa-solid fa-file-lines"></i> 레슨 {ch.lesson_count}개</span>
                <span><i class="fa-solid fa-circle-question"></i> 문제 {ch.question_count}개</span>
                <span><i class="fa-regular fa-clock"></i> {ch.duration_minutes}분</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <Footer />
    </>,
    { title: '콘텐츠 관리' }
  )
})

// ============ 분석 ============
adminRoutes.get('/analytics', async (c) => {
  const user = c.get('user')!
  const db = c.env.DB

  const quizStats = await db.prepare(`
    SELECT q.id, q.title, ch.chapter_num,
      COUNT(qa.id) AS attempt_count,
      AVG(qa.percentage) AS avg_score,
      SUM(CASE WHEN qa.passed = 1 THEN 1 ELSE 0 END) AS pass_count
    FROM quizzes q
    JOIN chapters ch ON ch.id = q.chapter_id
    LEFT JOIN quiz_attempts qa ON qa.quiz_id = q.id
    GROUP BY q.id
    ORDER BY ch.chapter_num
  `).all()

  const userTypes = await db.prepare(`
    SELECT user_type, COUNT(*) AS count FROM users WHERE role = 'student' GROUP BY user_type
  `).all()

  return c.render(
    <>
      <Header user={user} current="admin" />
      <div class="max-w-7xl mx-auto px-4 py-8">
        <h1 class="text-3xl font-black text-dark-text dark:text-slate-100 mb-6">데이터 분석</h1>

        <div class="grid md:grid-cols-2 gap-6 mb-6">
          <div class="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800">
            <h3 class="font-black mb-4">수강생 유형 분포</h3>
            <div class="space-y-3">
              {(userTypes.results as any[]).map((t: any) => (
                <div>
                  <div class="flex justify-between text-sm mb-1">
                    <span class="font-bold">{t.user_type === 'student' ? '대학(원)생' : '재직자'}</span>
                    <span class="text-primary font-bold">{t.count}명</span>
                  </div>
                  <div class="bg-slate-100 dark:bg-slate-800 rounded-full h-2">
                    <div class="h-full bg-primary rounded-full" style={`width:${Math.min(100, t.count * 20)}%`}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div class="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800">
            <h3 class="font-black mb-4">시스템 현황 요약</h3>
            <div class="text-sm space-y-2 text-slate-600 dark:text-slate-400">
              <div>✓ 수강 중 학생 수: 실시간</div>
              <div>✓ 평균 학습 진도율: 계산 중</div>
              <div>✓ 챕터별 난이도 체감: 퀴즈 점수 기반</div>
              <div>✓ 커뮤니티 활성도: 게시글/댓글 수</div>
              <div class="pt-2 text-xs text-slate-400 dark:text-slate-500">※ 고급 분석은 Phase 2에서 제공 예정</div>
            </div>
          </div>
        </div>

        <div class="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800">
          <h3 class="font-black mb-4">퀴즈 성적 분석</h3>
          <table class="w-full text-sm">
            <thead>
              <tr class="text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 text-left">
                <th class="py-2">챕터</th><th>퀴즈</th><th>응시</th><th>합격</th><th>평균 점수</th><th>난이도</th>
              </tr>
            </thead>
            <tbody>
              {(quizStats.results as any[]).map((q: any) => {
                const passRate = q.attempt_count > 0 ? Math.round((q.pass_count / q.attempt_count) * 100) : 0
                const difficulty = passRate > 80 ? '쉬움' : passRate > 50 ? '보통' : '어려움'
                return (
                  <tr class="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td class="py-2 font-bold">제{q.chapter_num}장</td>
                    <td class="text-xs">{q.title}</td>
                    <td class="text-center">{q.attempt_count || 0}</td>
                    <td class="text-center">{q.pass_count || 0} ({passRate}%)</td>
                    <td class="font-bold text-primary">{Math.round(q.avg_score || 0)}점</td>
                    <td><span class={`text-[10px] px-2 py-0.5 rounded ${difficulty === '쉬움' ? 'bg-green-100 text-green-700' : difficulty === '보통' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>{difficulty}</span></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
      <Footer />
    </>,
    { title: '데이터 분석' }
  )
})
