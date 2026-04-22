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
        <div class="grid md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { href: '/admin/users', icon: 'fa-users', label: '사용자 관리' },
            { href: '/admin/enrollments', icon: 'fa-graduation-cap', label: '수강신청 관리' },
            { href: '/admin/content', icon: 'fa-book', label: '콘텐츠 관리' },
            { href: '/admin/certificates', icon: 'fa-certificate', label: '수료증 · 배지' },
            { href: '/admin/analytics', icon: 'fa-chart-pie', label: '데이터 분석' },
            { href: '/admin/ai', icon: 'fa-robot', label: 'AI 모니터링' },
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
    SELECT ch.*, m.title AS module_title, m.color AS module_color, m.icon AS module_icon,
      (SELECT COUNT(*) FROM lessons WHERE chapter_id = ch.id) AS lesson_count,
      (SELECT COUNT(*) FROM quiz_questions qq JOIN quizzes q ON q.id = qq.quiz_id WHERE q.chapter_id = ch.id) AS question_count
    FROM chapters ch
    JOIN modules m ON m.id = ch.module_id
    ORDER BY ch.chapter_num
  `).all()

  const providerLabels: Record<string, string> = {
    youtube: 'YouTube',
    vimeo: 'Vimeo',
    cloudflare_stream: 'Cloudflare Stream',
    direct: '직접 URL',
    none: '미지정',
  }
  const providerColors: Record<string, string> = {
    youtube: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
    vimeo: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
    cloudflare_stream: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
    direct: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
    none: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
  }

  return c.render(
    <>
      <Header user={user} current="admin" />
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div class="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <h1 class="text-3xl font-black text-dark-text dark:text-slate-100">콘텐츠 관리 (CMS)</h1>
            <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">챕터별 비디오·실습·메타데이터를 관리합니다.</p>
          </div>
          <div class="flex items-center gap-2 text-xs">
            <span class="px-3 py-1.5 bg-accent dark:bg-primary-900/30 text-primary rounded-lg font-bold">
              <i class="fa-solid fa-video mr-1"></i> 비디오 CMS v1
            </span>
          </div>
        </div>

        <div class="bg-gradient-to-r from-primary-50 to-accent dark:from-primary-900/30 dark:to-slate-800 border border-primary-200 dark:border-primary-800 rounded-xl p-4 mb-6 text-sm text-slate-700 dark:text-slate-300">
          <i class="fa-solid fa-circle-info text-primary mr-2"></i>
          각 챕터 카드의 <strong>비디오 편집</strong> 버튼을 눌러 YouTube·Vimeo·Cloudflare Stream·직접 URL 중 원하는 제공자를 선택해 영상을 연결할 수 있습니다.
        </div>

        <div class="grid md:grid-cols-2 gap-4">
          {(chapters.results as any[]).map(ch => {
            const prov = ch.video_provider || 'none'
            const hasVideo = prov !== 'none' && (ch.video_id || ch.video_url)
            return (
              <div class="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 flex flex-col">
                <div class="flex items-start justify-between mb-3">
                  <div class="flex-1 min-w-0">
                    <div class="text-xs flex items-center gap-1" style={`color:${ch.module_color}`}>
                      <i class={`fa-solid ${ch.module_icon}`}></i>
                      <span>{ch.module_title}</span>
                    </div>
                    <div class="font-black text-dark-text dark:text-slate-100 truncate">제{ch.chapter_num}장. {ch.title}</div>
                    <div class="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">{ch.subtitle}</div>
                  </div>
                  <span class="text-[10px] bg-accent dark:bg-primary-900/30 text-primary px-2 py-1 rounded shrink-0">{ch.level}</span>
                </div>

                {/* 비디오 상태 */}
                <div class="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-3 mb-3 border border-slate-100 dark:border-slate-800">
                  <div class="flex items-center justify-between mb-2">
                    <span class="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      <i class="fa-solid fa-film mr-1"></i> 비디오
                    </span>
                    <span class={`text-[10px] px-2 py-0.5 rounded font-bold ${providerColors[prov]}`}>{providerLabels[prov]}</span>
                  </div>
                  {hasVideo ? (
                    <div class="text-xs text-slate-600 dark:text-slate-400 space-y-1">
                      <div class="font-mono truncate" title={ch.video_id || ch.video_url}>
                        <i class="fa-solid fa-hashtag mr-1 text-slate-400"></i>
                        {ch.video_id || ch.video_url}
                      </div>
                      <div class="flex items-center gap-3 text-[11px]">
                        <span><i class="fa-regular fa-clock mr-1"></i>{ch.video_duration_seconds ? `${Math.floor(ch.video_duration_seconds/60)}분 ${ch.video_duration_seconds%60}초` : '-'}</span>
                        {ch.captions_url && <span class="text-brand-green"><i class="fa-solid fa-closed-captioning mr-1"></i>자막</span>}
                      </div>
                    </div>
                  ) : (
                    <div class="text-xs text-slate-400 dark:text-slate-500 italic">
                      <i class="fa-solid fa-video-slash mr-1"></i> 비디오가 연결되지 않았습니다
                    </div>
                  )}
                </div>

                {/* 메타 통계 */}
                <div class="flex gap-3 text-xs text-slate-500 dark:text-slate-400 mb-3">
                  <span><i class="fa-solid fa-file-lines"></i> 레슨 {ch.lesson_count}개</span>
                  <span><i class="fa-solid fa-circle-question"></i> 문제 {ch.question_count}개</span>
                  <span><i class="fa-regular fa-clock"></i> {ch.duration_minutes}분</span>
                </div>

                {/* 액션 */}
                <div class="flex gap-2 mt-auto pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    data-edit-video
                    data-id={ch.id}
                    data-provider={prov}
                    data-video-id={ch.video_id || ''}
                    data-video-url={ch.video_url || ''}
                    data-duration={ch.video_duration_seconds || 0}
                    data-thumbnail={ch.thumbnail_url || ''}
                    data-captions={ch.captions_url || ''}
                    data-preview={ch.preview_seconds || 0}
                    data-colab={ch.colab_url || ''}
                    data-title={ch.title}
                    data-chapter-num={ch.chapter_num}
                    class="flex-1 px-3 py-2 bg-primary hover:bg-secondary text-white text-xs font-bold rounded-lg transition"
                  >
                    <i class="fa-solid fa-pen-to-square mr-1"></i> 비디오 편집
                  </button>
                  <a
                    href={`/learn/chapter/${ch.id}`}
                    target="_blank"
                    class="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-lg transition"
                  >
                    <i class="fa-solid fa-eye"></i> 미리보기
                  </a>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* ============ 비디오 편집 모달 ============ */}
      <div id="video-modal" class="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 hidden items-center justify-center p-4">
        <div class="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <div class="sticky top-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex items-center justify-between">
            <div>
              <h2 class="text-xl font-black text-dark-text dark:text-slate-100">
                <i class="fa-solid fa-film text-primary mr-2"></i>
                <span id="modal-title">비디오 편집</span>
              </h2>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1" id="modal-subtitle"></p>
            </div>
            <button type="button" data-close-modal class="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>

          <form id="video-form" class="p-6 space-y-4">
            <input type="hidden" id="f-chapter-id" />

            {/* 제공자 선택 */}
            <div>
              <label class="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">비디오 제공자</label>
              <div class="grid grid-cols-2 md:grid-cols-5 gap-2">
                {['youtube', 'vimeo', 'cloudflare_stream', 'direct', 'none'].map(p => (
                  <label class="cursor-pointer">
                    <input type="radio" name="video_provider" value={p} class="peer sr-only" />
                    <div class="text-center p-2 rounded-lg border-2 border-slate-200 dark:border-slate-700 peer-checked:border-primary peer-checked:bg-primary-50 dark:peer-checked:bg-primary-900/30 text-xs font-bold transition">
                      <div class="text-lg mb-0.5">
                        {p === 'youtube' && <i class="fa-brands fa-youtube text-red-500"></i>}
                        {p === 'vimeo' && <i class="fa-brands fa-vimeo-v text-sky-500"></i>}
                        {p === 'cloudflare_stream' && <i class="fa-brands fa-cloudflare text-orange-500"></i>}
                        {p === 'direct' && <i class="fa-solid fa-link text-emerald-500"></i>}
                        {p === 'none' && <i class="fa-solid fa-ban text-slate-400"></i>}
                      </div>
                      <div class="text-slate-700 dark:text-slate-300">{providerLabels[p]}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Video ID (YouTube/Vimeo/Cloudflare) */}
            <div id="field-video-id">
              <label class="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1">
                Video ID <span class="text-slate-400 dark:text-slate-500 font-normal text-xs">(YouTube/Vimeo/Cloudflare Stream)</span>
              </label>
              <input type="text" name="video_id" placeholder="예: aircAruvnKk (YouTube ID)"
                class="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary font-mono text-sm" />
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
                YouTube URL의 <code>v=</code> 뒤 문자열 / Vimeo URL의 마지막 숫자 / Cloudflare Stream UID
              </p>
            </div>

            {/* Video URL (direct) */}
            <div id="field-video-url">
              <label class="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1">
                비디오 URL <span class="text-slate-400 dark:text-slate-500 font-normal text-xs">(직접 URL)</span>
              </label>
              <input type="url" name="video_url" placeholder="https://.../video.mp4"
                class="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary text-sm" />
            </div>

            {/* 메타 정보 */}
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1">길이 (초)</label>
                <input type="number" name="video_duration_seconds" min="0" placeholder="600"
                  class="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-primary" />
              </div>
              <div>
                <label class="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1">미리보기 (초)</label>
                <input type="number" name="preview_seconds" min="0" placeholder="0"
                  class="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-primary" />
              </div>
            </div>

            <div>
              <label class="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1">썸네일 URL</label>
              <input type="url" name="thumbnail_url" placeholder="https://..."
                class="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-primary text-sm" />
            </div>

            <div>
              <label class="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1">자막 URL (WebVTT)</label>
              <input type="url" name="captions_url" placeholder="https://.../captions.vtt"
                class="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-primary text-sm" />
            </div>

            <div>
              <label class="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1">Colab 노트북 URL</label>
              <input type="url" name="colab_url" placeholder="https://colab.research.google.com/..."
                class="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-primary text-sm" />
            </div>

            <div id="save-status" class="hidden text-sm p-3 rounded-lg"></div>

            <div class="flex gap-2 pt-2 sticky bottom-0 bg-white dark:bg-slate-900">
              <button type="submit" class="flex-1 px-5 py-3 bg-primary hover:bg-secondary text-white font-black rounded-lg">
                <i class="fa-solid fa-save mr-2"></i> 저장
              </button>
              <button type="button" data-close-modal class="px-5 py-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold rounded-lg">취소</button>
            </div>
          </form>
        </div>
      </div>

      <script dangerouslySetInnerHTML={{ __html: `
        const modal = document.getElementById('video-modal');
        const form = document.getElementById('video-form');
        const status = document.getElementById('save-status');

        function openModal(data) {
          document.getElementById('f-chapter-id').value = data.id;
          document.getElementById('modal-title').textContent = '제' + data.chapterNum + '장 비디오 편집';
          document.getElementById('modal-subtitle').textContent = data.title;
          form.querySelectorAll('input[name="video_provider"]').forEach(r => r.checked = (r.value === data.provider));
          form.video_id.value = data.videoId || '';
          form.video_url.value = data.videoUrl || '';
          form.video_duration_seconds.value = data.duration || '';
          form.preview_seconds.value = data.preview || 0;
          form.thumbnail_url.value = data.thumbnail || '';
          form.captions_url.value = data.captions || '';
          form.colab_url.value = data.colab || '';
          status.classList.add('hidden');
          modal.classList.remove('hidden');
          modal.classList.add('flex');
        }
        function closeModal() {
          modal.classList.add('hidden');
          modal.classList.remove('flex');
        }

        document.querySelectorAll('[data-edit-video]').forEach(btn => {
          btn.addEventListener('click', () => {
            openModal({
              id: btn.dataset.id,
              provider: btn.dataset.provider,
              videoId: btn.dataset.videoId,
              videoUrl: btn.dataset.videoUrl,
              duration: btn.dataset.duration,
              thumbnail: btn.dataset.thumbnail,
              captions: btn.dataset.captions,
              preview: btn.dataset.preview,
              colab: btn.dataset.colab,
              title: btn.dataset.title,
              chapterNum: btn.dataset.chapterNum,
            });
          });
        });

        document.querySelectorAll('[data-close-modal]').forEach(el => el.addEventListener('click', closeModal));
        modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const id = document.getElementById('f-chapter-id').value;
          const fd = new FormData(form);
          const payload = {
            video_provider: fd.get('video_provider'),
            video_id: fd.get('video_id') || null,
            video_url: fd.get('video_url') || null,
            video_duration_seconds: Number(fd.get('video_duration_seconds')) || 0,
            preview_seconds: Number(fd.get('preview_seconds')) || 0,
            thumbnail_url: fd.get('thumbnail_url') || null,
            captions_url: fd.get('captions_url') || null,
            colab_url: fd.get('colab_url') || null,
          };
          status.textContent = '저장 중...';
          status.className = 'text-sm p-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300';

          try {
            const res = await fetch('/api/admin/chapters/' + id + '/video', {
              method: 'PUT',
              headers: {'Content-Type': 'application/json'},
              body: JSON.stringify(payload),
            });
            if (res.ok) {
              status.textContent = '✓ 저장되었습니다. 페이지를 새로고침합니다...';
              status.className = 'text-sm p-3 rounded-lg bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300';
              setTimeout(() => location.reload(), 800);
            } else {
              const err = await res.text();
              status.textContent = '✗ 저장 실패: ' + err;
              status.className = 'text-sm p-3 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300';
            }
          } catch (e) {
            status.textContent = '✗ 네트워크 오류: ' + e.message;
            status.className = 'text-sm p-3 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300';
          }
        });
      `}} />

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

// ============ AI 사용량 / 비용 모니터링 ============
adminRoutes.get("/ai", async (c) => {
  const user = c.get("user")!
  const db = c.env.DB

  // 전체 통계
  const totalStats = await db.prepare(`
    SELECT
      COUNT(*) AS total_calls,
      COUNT(CASE WHEN success=1 THEN 1 END) AS success_calls,
      COUNT(CASE WHEN success=0 THEN 1 END) AS failed_calls,
      COALESCE(SUM(total_tokens), 0) AS total_tokens,
      COALESCE(SUM(cost_usd), 0) AS total_cost,
      COUNT(DISTINCT user_id) AS unique_users
    FROM ai_usage_log
  `).first<any>()

  // 기능별 통계
  const byFeature = await db.prepare(`
    SELECT feature, COUNT(*) AS calls,
      COALESCE(SUM(total_tokens),0) AS tokens,
      COALESCE(SUM(cost_usd),0) AS cost
    FROM ai_usage_log GROUP BY feature
  `).all()

  // 최근 7일 일별
  const byDay = await db.prepare(`
    SELECT DATE(created_at) AS day, COUNT(*) AS calls,
      COALESCE(SUM(total_tokens),0) AS tokens,
      COALESCE(SUM(cost_usd),0) AS cost
    FROM ai_usage_log
    WHERE created_at >= datetime("now", "-7 days")
    GROUP BY DATE(created_at) ORDER BY day DESC
  `).all()

  // TOP 사용자
  const topUsers = await db.prepare(`
    SELECT l.user_id, u.name, u.email, COUNT(*) AS calls,
      COALESCE(SUM(l.total_tokens),0) AS tokens,
      COALESCE(SUM(l.cost_usd),0) AS cost
    FROM ai_usage_log l LEFT JOIN users u ON u.id = l.user_id
    WHERE l.user_id IS NOT NULL
    GROUP BY l.user_id
    ORDER BY cost DESC, calls DESC LIMIT 10
  `).all()

  // 최근 호출 20건
  const recent = await db.prepare(`
    SELECT l.*, u.name AS user_name, u.email AS user_email
    FROM ai_usage_log l LEFT JOIN users u ON u.id = l.user_id
    ORDER BY l.created_at DESC LIMIT 20
  `).all()

  const modeEnabled = !!(c.env.OPENAI_API_KEY && c.env.OPENAI_API_KEY.trim() !== "" && c.env.OPENAI_API_KEY !== "demo")
  const dailyBudget = Number(c.env.AI_DAILY_BUDGET_USD || "5")
  const userLimit = Number(c.env.AI_USER_DAILY_LIMIT || "20")

  return c.render(
    <>
      <Header user={user} current="admin" />
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div class="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <h1 class="text-3xl font-black text-dark-text dark:text-slate-100">
              <i class="fa-solid fa-robot text-primary mr-2"></i> AI 모니터링
            </h1>
            <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">OpenAI 사용량·비용·오류를 실시간 추적합니다.</p>
          </div>
          <div class="flex items-center gap-2">
            <span class={`text-xs px-3 py-1.5 rounded-lg font-bold ${modeEnabled ? "bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300" : "bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300"}`}>
              {modeEnabled ? <><i class="fa-solid fa-circle-check mr-1"></i> LIVE 모드</> : <><i class="fa-solid fa-flask mr-1"></i> DEMO 모드 (API 키 미설정)</>}
            </span>
            <span class="text-xs px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg font-mono">
              {c.env.OPENAI_MODEL || "gpt-4o-mini"}
            </span>
          </div>
        </div>

        {!modeEnabled && (
          <div class="bg-amber-50 dark:bg-amber-900/20 border border-amber-300 dark:border-amber-800 rounded-xl p-4 mb-6 text-sm text-amber-800 dark:text-amber-300">
            <i class="fa-solid fa-circle-exclamation mr-1"></i>
            <strong>DEMO 모드</strong>: AI 기능은 샘플 응답을 반환합니다. 실제 AI 채점을 활성화하려면
            <code class="mx-1 px-1.5 py-0.5 bg-amber-100 dark:bg-amber-900/40 rounded font-mono text-xs">wrangler pages secret put OPENAI_API_KEY</code>
            또는 <code class="mx-1 px-1.5 py-0.5 bg-amber-100 dark:bg-amber-900/40 rounded font-mono text-xs">.dev.vars</code>에 키를 설정하세요.
          </div>
        )}

        {/* 전체 통계 */}
        <div class="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <div class="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800">
            <div class="text-xs text-slate-500 dark:text-slate-400">총 호출</div>
            <div class="text-2xl font-black text-primary">{totalStats?.total_calls || 0}</div>
            <div class="text-[10px] text-slate-400">성공 {totalStats?.success_calls || 0} · 실패 {totalStats?.failed_calls || 0}</div>
          </div>
          <div class="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800">
            <div class="text-xs text-slate-500 dark:text-slate-400">누적 토큰</div>
            <div class="text-2xl font-black text-secondary">{(totalStats?.total_tokens || 0).toLocaleString()}</div>
          </div>
          <div class="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800">
            <div class="text-xs text-slate-500 dark:text-slate-400">누적 비용 (USD)</div>
            <div class="text-2xl font-black text-brand-green">${(totalStats?.total_cost || 0).toFixed(4)}</div>
          </div>
          <div class="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800">
            <div class="text-xs text-slate-500 dark:text-slate-400">사용자 수</div>
            <div class="text-2xl font-black text-accent-strong">{totalStats?.unique_users || 0}</div>
          </div>
          <div class="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800">
            <div class="text-xs text-slate-500 dark:text-slate-400">1일 예산 / 1인 한도</div>
            <div class="text-sm font-black text-slate-700 dark:text-slate-200">${dailyBudget} / {userLimit}회</div>
          </div>
        </div>

        <div class="grid lg:grid-cols-2 gap-6 mb-6">
          {/* 기능별 */}
          <div class="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
            <h3 class="font-black text-dark-text dark:text-slate-100 mb-3">기능별 사용량</h3>
            <table class="w-full text-sm">
              <thead>
                <tr class="text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <th class="py-2 text-left">기능</th><th class="text-right">호출</th><th class="text-right">토큰</th><th class="text-right">비용 (USD)</th>
                </tr>
              </thead>
              <tbody>
                {(byFeature.results as any[]).length === 0 ? (
                  <tr><td colspan={4} class="py-4 text-center text-slate-400">아직 사용 내역이 없습니다</td></tr>
                ) : (byFeature.results as any[]).map((f: any) => {
                  const labels: any = { essay_grading: "서술형 채점", code_review: "코드 리뷰", chatbot: "챗봇", other: "기타" }
                  return (
                    <tr class="border-b border-slate-100 dark:border-slate-800">
                      <td class="py-2 font-bold">{labels[f.feature] || f.feature}</td>
                      <td class="text-right font-mono">{f.calls}</td>
                      <td class="text-right font-mono text-slate-500">{Number(f.tokens).toLocaleString()}</td>
                      <td class="text-right font-mono text-brand-green">${Number(f.cost).toFixed(4)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* 일별 */}
          <div class="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
            <h3 class="font-black text-dark-text dark:text-slate-100 mb-3">최근 7일</h3>
            <table class="w-full text-sm">
              <thead>
                <tr class="text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <th class="py-2 text-left">날짜</th><th class="text-right">호출</th><th class="text-right">토큰</th><th class="text-right">비용</th>
                </tr>
              </thead>
              <tbody>
                {(byDay.results as any[]).length === 0 ? (
                  <tr><td colspan={4} class="py-4 text-center text-slate-400">최근 7일 내역 없음</td></tr>
                ) : (byDay.results as any[]).map((d: any) => {
                  const pct = Math.min(100, (Number(d.cost) / dailyBudget) * 100)
                  return (
                    <tr class="border-b border-slate-100 dark:border-slate-800">
                      <td class="py-2 font-mono text-xs">{d.day}</td>
                      <td class="text-right font-mono">{d.calls}</td>
                      <td class="text-right font-mono text-slate-500">{Number(d.tokens).toLocaleString()}</td>
                      <td class="text-right">
                        <div class="font-mono text-brand-green">${Number(d.cost).toFixed(4)}</div>
                        <div class="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1 mt-1">
                          <div class={`h-full rounded-full ${pct > 80 ? "bg-red-500" : pct > 50 ? "bg-amber-500" : "bg-brand-green"}`} style={`width:${pct}%`}></div>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* TOP 사용자 */}
        <div class="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 mb-6">
          <h3 class="font-black text-dark-text dark:text-slate-100 mb-3">TOP 10 사용자 (비용 기준)</h3>
          <table class="w-full text-sm">
            <thead>
              <tr class="text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <th class="py-2 text-left">#</th><th class="text-left">사용자</th><th class="text-right">호출</th><th class="text-right">토큰</th><th class="text-right">비용</th>
              </tr>
            </thead>
            <tbody>
              {(topUsers.results as any[]).length === 0 ? (
                <tr><td colspan={5} class="py-4 text-center text-slate-400">집계된 사용자가 없습니다</td></tr>
              ) : (topUsers.results as any[]).map((u: any, i: number) => (
                <tr class="border-b border-slate-100 dark:border-slate-800">
                  <td class="py-2 font-bold text-slate-400">{i + 1}</td>
                  <td>
                    <div class="font-bold">{u.name || "(삭제된 사용자)"}</div>
                    <div class="text-xs text-slate-500">{u.email}</div>
                  </td>
                  <td class="text-right font-mono">{u.calls}</td>
                  <td class="text-right font-mono text-slate-500">{Number(u.tokens).toLocaleString()}</td>
                  <td class="text-right font-mono text-brand-green">${Number(u.cost).toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 최근 호출 */}
        <div class="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
          <h3 class="font-black text-dark-text dark:text-slate-100 mb-3">최근 AI 호출 (20건)</h3>
          <div class="overflow-x-auto">
            <table class="w-full text-xs">
              <thead>
                <tr class="text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <th class="py-2 text-left">시각</th><th class="text-left">사용자</th><th class="text-left">기능</th><th class="text-left">모델</th>
                  <th class="text-right">토큰</th><th class="text-right">비용</th><th class="text-left">상태</th>
                </tr>
              </thead>
              <tbody>
                {(recent.results as any[]).length === 0 ? (
                  <tr><td colspan={7} class="py-4 text-center text-slate-400">호출 내역 없음</td></tr>
                ) : (recent.results as any[]).map((r: any) => (
                  <tr class="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/30">
                    <td class="py-1.5 font-mono text-[10px] text-slate-500">{r.created_at}</td>
                    <td class="font-bold">{r.user_name || "-"}</td>
                    <td><span class="text-[10px] px-1.5 py-0.5 bg-primary/10 text-primary rounded font-bold">{r.feature}</span></td>
                    <td class="font-mono text-[10px]">{r.model}</td>
                    <td class="text-right font-mono">{Number(r.total_tokens).toLocaleString()}</td>
                    <td class="text-right font-mono text-brand-green">${Number(r.cost_usd).toFixed(4)}</td>
                    <td>
                      {r.success ? <span class="text-green-600"><i class="fa-solid fa-check"></i></span>
                        : <span class="text-red-500" title={r.error}><i class="fa-solid fa-xmark"></i></span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <Footer />
    </>,
    { title: "AI 모니터링" }
  )
})


// ============ 관리자: 수료증 & 배지 관리 ============
adminRoutes.get('/certificates', async (c) => {
  const user = c.get('user')!
  const db = c.env.DB

  // 전체 통계
  const stats = await db.prepare(`
    SELECT
      (SELECT COUNT(*) FROM certificates WHERE revoked = 0) AS active_certs,
      (SELECT COUNT(*) FROM certificates WHERE revoked = 1) AS revoked_certs,
      (SELECT COUNT(*) FROM user_badges) AS total_badges_awarded,
      (SELECT COUNT(DISTINCT user_id) FROM user_badges) AS badge_users,
      (SELECT COUNT(*) FROM certificate_verifications) AS verifications
  `).first<any>()

  const certs = await db.prepare(`
    SELECT c.*, u.name AS user_name, u.email
    FROM certificates c
    JOIN users u ON u.id = c.user_id
    ORDER BY c.issued_at DESC
    LIMIT 50
  `).all()

  const topBadgeUsers = await db.prepare(`
    SELECT u.id, u.name, u.email, COUNT(ub.id) AS badge_count
    FROM users u
    JOIN user_badges ub ON ub.user_id = u.id
    GROUP BY u.id
    ORDER BY badge_count DESC
    LIMIT 10
  `).all()

  const badgeStats = await db.prepare(`
    SELECT b.id, b.code, b.name, b.tier, b.icon, b.color, b.category,
           COUNT(ub.id) AS awarded_count
    FROM badges b
    LEFT JOIN user_badges ub ON ub.badge_id = b.id
    WHERE b.is_active = 1
    GROUP BY b.id
    ORDER BY awarded_count DESC, b.category
  `).all()

  return c.render(
    <>
      <Header user={user} current="admin" />
      <main class="min-h-screen bg-slate-50 dark:bg-slate-950 py-10">
        <div class="container-wide">
          <div class="mb-6 flex items-center justify-between flex-wrap gap-3">
            <div>
              <h1 class="text-3xl font-black text-slate-900 dark:text-white">
                <i class="fas fa-certificate text-indigo-600 mr-2"></i>
                수료증 & 배지 관리
              </h1>
              <p class="text-slate-600 dark:text-slate-400 text-sm mt-1">
                발급된 수료증과 지급된 배지 현황을 관리합니다.
              </p>
            </div>
            <a href="/admin" class="text-sm text-slate-500 hover:underline">
              <i class="fas fa-arrow-left mr-1"></i>관리자 홈
            </a>
          </div>

          {/* 통계 */}
          <div class="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
            <div class="bg-white dark:bg-slate-800 rounded-xl p-5 shadow-soft">
              <div class="text-xs text-slate-500 dark:text-slate-400">유효 수료증</div>
              <div class="text-3xl font-black text-emerald-600">{stats?.active_certs || 0}</div>
            </div>
            <div class="bg-white dark:bg-slate-800 rounded-xl p-5 shadow-soft">
              <div class="text-xs text-slate-500 dark:text-slate-400">취소</div>
              <div class="text-3xl font-black text-red-500">{stats?.revoked_certs || 0}</div>
            </div>
            <div class="bg-white dark:bg-slate-800 rounded-xl p-5 shadow-soft">
              <div class="text-xs text-slate-500 dark:text-slate-400">배지 총 지급</div>
              <div class="text-3xl font-black text-yellow-500">{stats?.total_badges_awarded || 0}</div>
            </div>
            <div class="bg-white dark:bg-slate-800 rounded-xl p-5 shadow-soft">
              <div class="text-xs text-slate-500 dark:text-slate-400">배지 수여자</div>
              <div class="text-3xl font-black text-indigo-600">{stats?.badge_users || 0}</div>
            </div>
            <div class="bg-white dark:bg-slate-800 rounded-xl p-5 shadow-soft">
              <div class="text-xs text-slate-500 dark:text-slate-400">수료증 검증 수</div>
              <div class="text-3xl font-black text-purple-600">{stats?.verifications || 0}</div>
            </div>
          </div>

          <div class="grid lg:grid-cols-2 gap-6">
            {/* 수료증 목록 */}
            <div class="bg-white dark:bg-slate-800 rounded-xl shadow-soft overflow-hidden">
              <div class="bg-indigo-600 text-white px-5 py-3 font-bold">
                <i class="fas fa-certificate mr-2"></i>발급된 수료증
              </div>
              <div class="overflow-x-auto max-h-[500px]">
                <table class="w-full text-sm">
                  <thead class="bg-slate-50 dark:bg-slate-900 text-xs uppercase text-slate-500 sticky top-0">
                    <tr>
                      <th class="px-3 py-2 text-left">수여자</th>
                      <th class="px-3 py-2 text-left">코드</th>
                      <th class="px-3 py-2 text-center">등급</th>
                      <th class="px-3 py-2 text-center">발급일</th>
                      <th class="px-3 py-2"></th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-200 dark:divide-slate-700">
                    {(certs.results as any[]).length === 0 ? (
                      <tr>
                        <td colspan={5} class="px-3 py-6 text-center text-slate-400">
                          발급된 수료증이 없습니다.
                        </td>
                      </tr>
                    ) : (
                      (certs.results as any[]).map((c: any) => (
                        <tr class={c.revoked ? 'opacity-50' : ''}>
                          <td class="px-3 py-2 text-slate-900 dark:text-white">
                            <div class="font-bold">{c.user_name}</div>
                            <div class="text-xs text-slate-500">{c.email}</div>
                          </td>
                          <td class="px-3 py-2 font-mono text-xs text-indigo-600">
                            {c.verification_code}
                          </td>
                          <td class="px-3 py-2 text-center">
                            <span class="font-black text-indigo-600">{c.grade}</span>
                          </td>
                          <td class="px-3 py-2 text-center text-xs text-slate-500">
                            {new Date(c.issued_at).toLocaleDateString('ko-KR')}
                          </td>
                          <td class="px-3 py-2 text-right">
                            <a
                              href={`/certificate/verify/${c.verification_code}`}
                              target="_blank"
                              class="text-indigo-600 hover:underline text-xs mr-2"
                            >
                              보기
                            </a>
                            {!c.revoked && (
                              <button
                                class="revoke-cert-btn text-red-600 hover:underline text-xs"
                                data-id={c.id}
                              >
                                취소
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 배지 지급 순위 */}
            <div class="bg-white dark:bg-slate-800 rounded-xl shadow-soft overflow-hidden">
              <div class="bg-yellow-500 text-white px-5 py-3 font-bold">
                <i class="fas fa-medal mr-2"></i>배지 수여 Top 10
              </div>
              <div class="overflow-x-auto">
                <table class="w-full text-sm">
                  <thead class="bg-slate-50 dark:bg-slate-900 text-xs uppercase text-slate-500">
                    <tr>
                      <th class="px-3 py-2 text-left">순위</th>
                      <th class="px-3 py-2 text-left">사용자</th>
                      <th class="px-3 py-2 text-right">배지 수</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-200 dark:divide-slate-700">
                    {(topBadgeUsers.results as any[]).length === 0 ? (
                      <tr>
                        <td colspan={3} class="px-3 py-6 text-center text-slate-400">
                          아직 배지 수여 기록이 없습니다.
                        </td>
                      </tr>
                    ) : (
                      (topBadgeUsers.results as any[]).map((u: any, idx: number) => (
                        <tr>
                          <td class="px-3 py-2 font-black text-yellow-600">
                            {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                          </td>
                          <td class="px-3 py-2">
                            <div class="font-bold text-slate-900 dark:text-white">{u.name}</div>
                            <div class="text-xs text-slate-500">{u.email}</div>
                          </td>
                          <td class="px-3 py-2 text-right font-black text-indigo-600">
                            {u.badge_count}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* 배지별 수여 현황 */}
          <div class="mt-6 bg-white dark:bg-slate-800 rounded-xl shadow-soft overflow-hidden">
            <div class="bg-purple-600 text-white px-5 py-3 font-bold">
              <i class="fas fa-chart-bar mr-2"></i>배지별 지급 횟수
            </div>
            <div class="p-5 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {(badgeStats.results as any[]).map((b: any) => (
                <div class="bg-slate-50 dark:bg-slate-900 rounded-lg p-3 text-center">
                  <div
                    class={`w-12 h-12 mx-auto rounded-full bg-gradient-to-br ${b.color} flex items-center justify-center text-white shadow-md mb-2`}
                  >
                    <i class={`fas ${b.icon}`}></i>
                  </div>
                  <div class="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {b.name}
                  </div>
                  <div class="text-lg font-black text-indigo-600">{b.awarded_count}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
      <Footer />
      <script
        dangerouslySetInnerHTML={{
          __html: `
            document.querySelectorAll('.revoke-cert-btn').forEach(btn => {
              btn.addEventListener('click', async (e) => {
                const id = e.currentTarget.dataset.id;
                if (!confirm('정말 이 수료증을 취소하시겠습니까?\\n취소된 수료증은 검증 페이지에서 "검증 실패"로 표시됩니다.')) return;
                const reason = prompt('취소 사유를 입력하세요:', '관리자에 의한 취소');
                if (reason === null) return;
                const r = await fetch('/admin/certificates/' + id + '/revoke', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ reason }),
                });
                const data = await r.json();
                if (data.success) {
                  alert('수료증이 취소되었습니다.');
                  location.reload();
                } else {
                  alert('오류: ' + (data.error || '취소 실패'));
                }
              });
            });
          `,
        }}
      ></script>
    </>,
    { title: '수료증 · 배지 관리' }
  )
})

// ============ 관리자: 수료증 취소 ============
adminRoutes.post('/certificates/:id/revoke', async (c) => {
  const id = parseInt(c.req.param('id'))
  const { reason = '관리자에 의한 취소' } = await c.req.json<any>().catch(() => ({}))

  await c.env.DB.prepare(
    `UPDATE certificates SET revoked = 1, revoked_reason = ?, revoked_at = CURRENT_TIMESTAMP WHERE id = ?`
  )
    .bind(reason, id)
    .run()

  return c.json({ success: true })
})
