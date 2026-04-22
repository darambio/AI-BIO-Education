import { Hono } from 'hono'
import { Header, Footer } from '../components/layout'
import { requireAuth } from '../utils/auth'
import type { Bindings, Variables } from '../types'

export const dashboardRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>()

dashboardRoutes.use('*', requireAuth)

// ============ 대시보드 메인 ============
dashboardRoutes.get('/', async (c) => {
  const user = c.get('user')!
  const db = c.env.DB
  const welcome = c.req.query('welcome') === '1'

  const enrollments = await db.prepare(`
    SELECT e.*, co.title AS course_title, co.course_type, co.cohort
    FROM enrollments e
    JOIN courses co ON co.id = e.course_id
    WHERE e.user_id = ? AND e.status = 'approved'
  `).bind(user.id).all()

  const chapters = await db.prepare(`
    SELECT ch.*, m.title AS module_title, m.color AS module_color, m.icon AS module_icon
    FROM chapters ch
    JOIN modules m ON m.id = ch.module_id
    ORDER BY ch.chapter_num
  `).all()

  const progressRows = await db.prepare(`
    SELECT chapter_id, status, progress_percent
    FROM progress
    WHERE user_id = ? AND lesson_id IS NULL
  `).bind(user.id).all()

  const progressMap: Record<number, any> = {}
  ;(progressRows.results as any[]).forEach(p => {
    progressMap[p.chapter_id] = p
  })

  const totalChapters = (chapters.results as any[]).length
  const completedCount = (progressRows.results as any[]).filter((p: any) => p.status === 'completed').length
  const inProgressCount = (progressRows.results as any[]).filter((p: any) => p.status === 'in_progress').length
  const overallProgress = totalChapters > 0 ? Math.round((completedCount / totalChapters) * 100) : 0

  const quizAttempts = await db.prepare(`
    SELECT qa.*, q.title AS quiz_title, q.chapter_id
    FROM quiz_attempts qa
    JOIN quizzes q ON q.id = qa.quiz_id
    WHERE qa.user_id = ?
    ORDER BY qa.attempted_at DESC
    LIMIT 5
  `).bind(user.id).all()

  const recentProgress = await db.prepare(`
    SELECT p.*, ch.title AS chapter_title, ch.chapter_num, ch.subtitle, m.color AS module_color
    FROM progress p
    JOIN chapters ch ON ch.id = p.chapter_id
    JOIN modules m ON m.id = ch.module_id
    WHERE p.user_id = ? AND p.lesson_id IS NULL
    ORDER BY p.last_accessed DESC
    LIMIT 3
  `).bind(user.id).all()

  return c.render(
    <>
      <Header user={user} current="dashboard" />

      {welcome && (
        <div class="bg-gradient-to-r from-brand-green to-teal-500 text-white py-3 text-center text-sm animate-on-load">
          <i class="fa-solid fa-party-horn mr-2"></i>
          환영합니다, <strong>{user.name}</strong>님! 첫 챕터부터 학습을 시작해보세요.
        </div>
      )}

      {/* Hero */}
      <section class="relative bg-gradient-hero text-white overflow-hidden">
        <div class="absolute inset-0 bg-grid-pattern opacity-30"></div>
        <div class="container-wide py-10 relative">
          <div class="flex items-start justify-between gap-6 flex-wrap animate-on-load">
            <div>
              <div class="text-xs font-bold tracking-widest text-white/60 mb-1">MY DASHBOARD</div>
              <h1 class="text-3xl md:text-4xl font-black">안녕하세요, {user.name}님 👋</h1>
              <p class="text-white/80 mt-2">오늘도 AI-BIO 여정을 이어가볼까요?</p>
            </div>
            <div class="flex gap-3 flex-wrap">
              {[
                { label: '전체 진도', value: `${overallProgress}%`, icon: 'fa-chart-line' },
                { label: '완료', value: completedCount, icon: 'fa-check-circle' },
                { label: '진행중', value: inProgressCount, icon: 'fa-hourglass-half' },
              ].map(s => (
                <div class="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl px-5 py-4 text-center min-w-[90px]">
                  <i class={`fa-solid ${s.icon} text-white/70 text-sm mb-1 block`}></i>
                  <div class="text-2xl font-black">{s.value}</div>
                  <div class="text-xs text-white/70">{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div class="mt-6 bg-white/10 rounded-full h-2.5 overflow-hidden">
            <div class="h-full bg-gradient-to-r from-yellow-300 via-green-300 to-brand-green transition-all duration-1000" style={`width:${overallProgress}%`}></div>
          </div>
          <div class="mt-2 flex justify-between text-xs text-white/70">
            <span>0%</span>
            <span><i class="fa-solid fa-flag-checkered mr-1"></i>전체 과정 완료까지 {totalChapters - completedCount}개 챕터 남음</span>
            <span>100%</span>
          </div>
        </div>
      </section>

      <section class="py-10 bg-slate-50 dark:bg-slate-950">
        <div class="container-wide grid lg:grid-cols-3 gap-6">

          {/* 왼쪽: 챕터 리스트 */}
          <div class="lg:col-span-2 space-y-6">
            {(recentProgress.results as any[]).length > 0 && (
              <div class="card">
                <div class="card-body">
                  <h2 class="text-lg font-black text-dark-text dark:text-slate-100 mb-4 flex items-center gap-2">
                    <i class="fa-solid fa-clock-rotate-left text-primary dark:text-secondary-300"></i>
                    이어서 학습하기
                  </h2>
                  <div class="space-y-3">
                    {(recentProgress.results as any[]).map((p: any) => (
                      <a href={`/learn/chapter/${p.chapter_id}`} class="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 hover:bg-accent dark:hover:bg-slate-800 rounded-xl transition group">
                        <div class="w-12 h-12 rounded-xl flex items-center justify-center text-white text-lg font-black flex-shrink-0 shadow-soft" style={`background:${p.module_color}`}>
                          {p.chapter_num}
                        </div>
                        <div class="flex-1 min-w-0">
                          <div class="font-bold text-dark-text dark:text-slate-100 truncate">제{p.chapter_num}장. {p.chapter_title}</div>
                          <div class="text-xs text-slate-500 dark:text-slate-400 mb-1.5">{p.subtitle}</div>
                          <div class="progress-bar">
                            <div class="progress-bar-fill" style={`width:${p.progress_percent}%`}></div>
                          </div>
                        </div>
                        <div class="text-right flex-shrink-0">
                          <div class="text-sm font-bold text-primary dark:text-secondary-300">{p.progress_percent}%</div>
                          <div class="text-xs text-slate-400 group-hover:text-primary dark:group-hover:text-secondary-300 transition">계속하기 →</div>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div class="card">
              <div class="card-body">
                <h2 class="text-lg font-black text-dark-text dark:text-slate-100 mb-4 flex items-center gap-2">
                  <i class="fa-solid fa-list-check text-primary dark:text-secondary-300"></i>
                  전체 학습 진도
                </h2>
                <div class="space-y-2">
                  {(chapters.results as any[]).map((ch: any) => {
                    const prog = progressMap[ch.id]
                    const status = prog?.status || 'not_started'
                    const percent = prog?.progress_percent || 0

                    return (
                      <a href={`/learn/chapter/${ch.id}`} class="flex items-center gap-4 p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition border border-transparent hover:border-slate-200 dark:hover:border-slate-700">
                        <div class="w-10 h-10 rounded-full flex items-center justify-center font-black text-sm flex-shrink-0"
                             style={
                               status === 'completed' ? `background:${ch.module_color}; color:white`
                               : status === 'in_progress' ? `background:${ch.module_color}20; color:${ch.module_color}; border:2px solid ${ch.module_color}`
                               : `background:#f1f5f9; color:#94a3b8`
                             }>
                          {status === 'completed' ? <i class="fa-solid fa-check"></i> : ch.chapter_num}
                        </div>
                        <div class="flex-1 min-w-0">
                          <div class="flex items-center gap-2 flex-wrap">
                            <span class="font-bold text-sm text-dark-text dark:text-slate-100 truncate">{ch.title}</span>
                            {status === 'completed' && <span class="badge-success">완료</span>}
                            {status === 'in_progress' && <span class="badge-secondary">학습중</span>}
                          </div>
                          <div class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{ch.module_title} · {Math.floor(ch.duration_minutes/60)}시간 {ch.duration_minutes%60}분</div>
                        </div>
                        <div class="text-right flex-shrink-0 w-20">
                          <div class="text-xs font-bold text-slate-600 dark:text-slate-300">{percent}%</div>
                          <div class="bg-slate-100 dark:bg-slate-800 rounded-full h-1 mt-1 overflow-hidden">
                            <div class="h-full" style={`width:${percent}%; background:${ch.module_color}`}></div>
                          </div>
                        </div>
                      </a>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* 오른쪽: 사이드 정보 */}
          <div class="space-y-6">
            <div class="card">
              <div class="card-body">
                <h3 class="text-sm font-black text-slate-500 dark:text-slate-400 mb-4 uppercase tracking-wider">내 프로필</h3>
                <div class="flex items-center gap-3 mb-4">
                  <div class="w-12 h-12 rounded-full bg-gradient-brand text-white flex items-center justify-center text-xl font-black shadow-soft">
                    {user.name.charAt(0)}
                  </div>
                  <div>
                    <div class="font-bold text-dark-text dark:text-slate-100">{user.name}</div>
                    <div class="text-xs text-slate-500 dark:text-slate-400">{user.email}</div>
                  </div>
                </div>
                <a href="/dashboard/profile" class="text-xs text-primary dark:text-secondary-300 font-bold hover:underline inline-flex items-center gap-1">
                  프로필 편집 <i class="fa-solid fa-arrow-right text-[10px]"></i>
                </a>
              </div>
            </div>

            <div class="card">
              <div class="card-body">
                <h3 class="text-sm font-black text-slate-500 dark:text-slate-400 mb-4 uppercase tracking-wider">수강 과정</h3>
                {(enrollments.results as any[]).length > 0 ? (
                  <div class="space-y-3">
                    {(enrollments.results as any[]).map((e: any) => (
                      <div class="p-3 bg-accent dark:bg-primary-900/30 rounded-xl">
                        <div class="font-bold text-sm text-primary dark:text-secondary-200 mb-1">{e.course_title}</div>
                        <div class="text-xs text-slate-600 dark:text-slate-400">{e.cohort}</div>
                        <div class="mt-2 flex gap-1 flex-wrap">
                          <span class="badge-success">승인됨</span>
                          {e.payment_status === 'paid' && <span class="badge-secondary">결제완료</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div class="text-sm text-slate-500 dark:text-slate-400">등록된 과정이 없습니다.</div>
                )}
              </div>
            </div>

            <div class="card">
              <div class="card-body">
                <h3 class="text-sm font-black text-slate-500 dark:text-slate-400 mb-4 uppercase tracking-wider">
                  <i class="fa-solid fa-file-pen mr-1"></i> 최근 퀴즈 결과
                </h3>
                {(quizAttempts.results as any[]).length > 0 ? (
                  <div class="space-y-2">
                    {(quizAttempts.results as any[]).map((qa: any) => (
                      <div class="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <div class="flex-1 min-w-0">
                          <div class="text-sm font-bold truncate text-dark-text dark:text-slate-100">{qa.quiz_title}</div>
                          <div class="text-[10px] text-slate-400">{new Date(qa.attempted_at).toLocaleDateString('ko-KR')}</div>
                        </div>
                        <div class={`text-lg font-black ${qa.passed ? 'text-brand-green' : 'text-red-500'}`}>
                          {qa.percentage}%
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div class="text-xs text-slate-500 dark:text-slate-400">아직 응시한 퀴즈가 없습니다.</div>
                )}
              </div>
            </div>

            <div class="card bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-orange-950/30 dark:to-slate-900 border-orange-200 dark:border-orange-900/50">
              <div class="card-body">
                <div class="flex items-start gap-3">
                  <div class="w-10 h-10 rounded-xl bg-brand-orange text-white flex items-center justify-center flex-shrink-0 shadow-soft">
                    <i class="fa-solid fa-award"></i>
                  </div>
                  <div>
                    <div class="font-black text-dark-text dark:text-slate-100">수료증 발급</div>
                    <div class="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                      모든 챕터 완료 + 퀴즈 60점 이상 + 최종 프로젝트 제출 시 수료증이 자동 발급됩니다.
                    </div>
                    <div class="mt-3 text-xs font-bold text-brand-orange">
                      진행률: {overallProgress}%
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </>,
    { title: '내 학습' }
  )
})

// ============ 프로필 편집 ============
dashboardRoutes.get('/profile', async (c) => {
  const user = c.get('user')!
  const profile = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(user.id).first<any>()
  const saved = c.req.query('saved') === '1'

  return c.render(
    <>
      <Header user={user} current="dashboard" />
      <div class="container-narrow py-10">
        <h1 class="text-3xl font-black text-dark-text dark:text-slate-100 mb-6">프로필 편집</h1>
        {saved && (
          <div class="mb-4 p-3 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-300 text-sm rounded-lg">
            <i class="fa-solid fa-check-circle mr-2"></i> 프로필이 저장되었습니다.
          </div>
        )}
        <form method="POST" action="/dashboard/profile" class="card">
          <div class="card-body space-y-4">
            <div>
              <label class="form-label">이름</label>
              <input type="text" name="name" value={profile.name} class="form-input" />
            </div>
            <div>
              <label class="form-label">이메일</label>
              <input type="email" value={profile.email} disabled class="form-input bg-slate-100 dark:bg-slate-800 text-slate-500" />
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label class="form-label">소속</label>
                <input type="text" name="affiliation" value={profile.affiliation || ''} class="form-input" />
              </div>
              <div>
                <label class="form-label">전공</label>
                <input type="text" name="major" value={profile.major || ''} class="form-input" />
              </div>
            </div>
            <div>
              <label class="form-label">자기소개</label>
              <textarea name="bio" rows={3} class="form-input">{profile.bio || ''}</textarea>
            </div>
            <button type="submit" class="btn-primary btn-lg">
              <i class="fa-solid fa-check"></i>저장
            </button>
          </div>
        </form>
      </div>
      <Footer />
    </>,
    { title: '프로필 편집' }
  )
})

dashboardRoutes.post('/profile', async (c) => {
  const user = c.get('user')!
  const body = await c.req.parseBody()
  await c.env.DB.prepare(`
    UPDATE users SET name = ?, affiliation = ?, major = ?, bio = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).bind(body.name, body.affiliation || null, body.major || null, body.bio || null, user.id).run()
  return c.redirect('/dashboard/profile?saved=1')
})
