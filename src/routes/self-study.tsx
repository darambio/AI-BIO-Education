import { Hono } from 'hono'
import { requireAuth } from '../utils/auth'
import { Header, Footer } from '../components/layout'
import { evaluateBadges } from '../utils/badges'
import type { Bindings, Variables } from '../types'

export const selfStudyRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>()

// ============================================================
// 허브: /self-study
// ============================================================
selfStudyRoutes.get('/', async (c) => {
  const user = c.get('user')
  const db = c.env.DB

  const tracks = await db
    .prepare(
      `SELECT t.*,
          (SELECT COUNT(*) FROM study_modules m WHERE m.track_id = t.id AND m.is_active = 1) AS module_count
       FROM study_tracks t
       WHERE t.is_active = 1
       ORDER BY t.order_num`
    )
    .all<any>()

  // 사용자 진행률 집계
  let progressMap: Record<number, { completed: number; total: number }> = {}
  if (user) {
    const prog = await db
      .prepare(
        `SELECT m.track_id, p.status
         FROM study_modules m
         LEFT JOIN study_progress p ON p.module_id = m.id AND p.user_id = ?
         WHERE m.is_active = 1`
      )
      .bind(user.id)
      .all<any>()

    for (const row of prog.results || []) {
      const tid = row.track_id
      if (!progressMap[tid]) progressMap[tid] = { completed: 0, total: 0 }
      progressMap[tid].total += 1
      if (row.status === 'completed') progressMap[tid].completed += 1
    }
  }

  // 스트릭
  let streak: any = null
  if (user) {
    streak = await db
      .prepare('SELECT * FROM study_streaks WHERE user_id = ?')
      .bind(user.id)
      .first()
  }

  // 오늘의 챌린지
  const today = new Date()
  const dayIdx = today.getDate() % 7 // 1-7 반복
  const todayChallenge = await db
    .prepare('SELECT id, day_code, title, category, difficulty, points FROM daily_challenges WHERE is_active = 1 ORDER BY id LIMIT 1 OFFSET ?')
    .bind(dayIdx)
    .first<any>()

  return c.render(
    <>
      <Header user={user} current="self-study" />

      {/* Hero */}
      <section class="relative bg-gradient-hero text-white overflow-hidden">
        <div class="absolute inset-0 bg-grid-pattern opacity-30"></div>
        <div class="container-wide relative py-12 md:py-16">
          <div class="max-w-3xl">
            <div class="inline-flex items-center gap-2 bg-white/10 backdrop-blur px-3 py-1 rounded-full text-xs font-medium mb-4">
              <i class="fa-solid fa-rocket"></i>
              <span>자기주도 학습 허브</span>
            </div>
            <h1 class="text-3xl md:text-5xl font-black leading-tight mb-4">
              내 속도로 배우는 <br class="hidden sm:block" />
              <span class="text-secondary-200">인터랙티브 자율학습</span>
            </h1>
            <p class="text-white/80 text-base md:text-lg">
              Python · ML · 바이오 데이터 · AI 응용까지 — 브라우저에서 바로 실행하는 코드, 드래그 퀴즈, 플래시카드, 데일리 챌린지로 손으로 익히는 학습.
            </p>

            {streak && (
              <div class="mt-6 inline-flex items-center gap-4 bg-white/10 backdrop-blur rounded-xl px-5 py-3">
                <div class="flex items-center gap-2">
                  <i class="fa-solid fa-fire text-orange-300 text-xl"></i>
                  <span class="font-bold text-2xl">{streak.current_streak}</span>
                  <span class="text-sm text-white/80">일 연속</span>
                </div>
                <div class="h-8 w-px bg-white/20"></div>
                <div class="text-sm text-white/80">
                  총 <span class="font-bold text-white">{streak.total_study_days}</span>일 학습
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section class="container-wide py-10 space-y-10">
        {/* 빠른 액션 */}
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
          <a href="/self-study/playground" class="card hover:shadow-brand transition group p-5">
            <div class="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 text-white flex items-center justify-center mb-3">
              <i class="fa-solid fa-terminal text-lg"></i>
            </div>
            <div class="font-bold text-slate-800 dark:text-slate-100 mb-1">플레이그라운드</div>
            <div class="text-xs text-slate-500 dark:text-slate-400">Python 즉시 실행</div>
          </a>
          <a href="/self-study/flashcards" class="card hover:shadow-brand transition group p-5">
            <div class="w-11 h-11 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 text-white flex items-center justify-center mb-3">
              <i class="fa-solid fa-clone text-lg"></i>
            </div>
            <div class="font-bold text-slate-800 dark:text-slate-100 mb-1">플래시카드</div>
            <div class="text-xs text-slate-500 dark:text-slate-400">40+ 개념 · 간격반복</div>
          </a>
          <a href="/self-study/daily" class="card hover:shadow-brand transition group p-5">
            <div class="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center mb-3">
              <i class="fa-solid fa-calendar-day text-lg"></i>
            </div>
            <div class="font-bold text-slate-800 dark:text-slate-100 mb-1">데일리 챌린지</div>
            <div class="text-xs text-slate-500 dark:text-slate-400">
              {todayChallenge ? `오늘: ${todayChallenge.title}` : '매일 한 문제'}
            </div>
          </a>
          <a href={user ? '/dashboard' : '/register'} class="card hover:shadow-brand transition group p-5">
            <div class="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white flex items-center justify-center mb-3">
              <i class="fa-solid fa-chart-line text-lg"></i>
            </div>
            <div class="font-bold text-slate-800 dark:text-slate-100 mb-1">학습 현황</div>
            <div class="text-xs text-slate-500 dark:text-slate-400">{user ? '내 대시보드' : '시작하기'}</div>
          </a>
        </div>

        {/* 트랙 */}
        <div>
          <div class="flex items-end justify-between mb-5">
            <div>
              <h2 class="text-2xl md:text-3xl font-black text-slate-900 dark:text-slate-100">학습 트랙</h2>
              <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">관심 주제를 골라 단계별로 학습하세요</p>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            {(tracks.results || []).map((t: any) => {
              const pm = progressMap[t.id] || { completed: 0, total: t.module_count || 0 }
              const pct = pm.total > 0 ? Math.round((pm.completed / pm.total) * 100) : 0
              return (
                <a
                  href={`/self-study/track/${t.id}`}
                  class="card hover:shadow-brand transition group overflow-hidden"
                >
                  <div class={`h-2 bg-gradient-to-r ${t.color}`}></div>
                  <div class="p-6">
                    <div class="flex items-start gap-4 mb-3">
                      <div class={`w-14 h-14 rounded-xl bg-gradient-to-br ${t.color} text-white flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform`}>
                        <i class={`fa-solid ${t.icon} text-2xl`}></i>
                      </div>
                      <div class="flex-1">
                        <div class="flex items-center gap-2 mb-1">
                          <span class="text-xs font-bold text-slate-400 dark:text-slate-500">{t.code.toUpperCase()}</span>
                          <span class="badge-outline text-[10px]">{t.level}</span>
                        </div>
                        <h3 class="font-black text-lg text-slate-900 dark:text-slate-100">{t.title}</h3>
                        <p class="text-xs text-slate-500 dark:text-slate-400">{t.subtitle}</p>
                      </div>
                    </div>

                    <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                      {t.description}
                    </p>

                    <div class="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 mb-3">
                      <span><i class="fa-regular fa-clock mr-1"></i>{t.estimated_hours}시간</span>
                      <span><i class="fa-solid fa-layer-group mr-1"></i>{t.module_count}개 모듈</span>
                    </div>

                    {user && (
                      <div>
                        <div class="flex items-center justify-between text-xs mb-1">
                          <span class="text-slate-500 dark:text-slate-400">진행률</span>
                          <span class="font-bold text-slate-700 dark:text-slate-200">{pm.completed}/{pm.total} · {pct}%</span>
                        </div>
                        <div class="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            class={`h-full bg-gradient-to-r ${t.color} transition-all`}
                            style={`width:${pct}%`}
                          ></div>
                        </div>
                      </div>
                    )}
                  </div>
                </a>
              )
            })}
          </div>
        </div>
      </section>

      <Footer />
    </>,
    { title: '자율학습 허브' }
  )
})

// ============================================================
// 트랙 상세: /self-study/track/:id
// ============================================================
selfStudyRoutes.get('/track/:id', async (c) => {
  const user = c.get('user')
  const db = c.env.DB
  const trackId = parseInt(c.req.param('id'))

  const track = await db.prepare('SELECT * FROM study_tracks WHERE id = ?').bind(trackId).first<any>()
  if (!track) {
    return c.render(
      <>
        <Header user={user} />
        <div class="container-wide py-20 text-center">
          <h1 class="text-2xl font-bold">트랙을 찾을 수 없습니다</h1>
          <a href="/self-study" class="btn-primary mt-6">돌아가기</a>
        </div>
        <Footer />
      </>,
      { title: '트랙 없음' }
    )
  }

  const modules = await db
    .prepare('SELECT * FROM study_modules WHERE track_id = ? AND is_active = 1 ORDER BY order_num')
    .bind(trackId)
    .all<any>()

  // 사용자 진행 상황
  let progressByModule: Record<number, any> = {}
  if (user) {
    const prog = await db
      .prepare('SELECT * FROM study_progress WHERE user_id = ? AND module_id IN (SELECT id FROM study_modules WHERE track_id = ?)')
      .bind(user.id, trackId)
      .all<any>()
    for (const p of prog.results || []) progressByModule[p.module_id] = p
  }

  const completed = Object.values(progressByModule).filter((p: any) => p.status === 'completed').length
  const total = modules.results?.length || 0
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0

  return c.render(
    <>
      <Header user={user} current="self-study" />

      <section class={`bg-gradient-to-br ${track.color} text-white`}>
        <div class="container-wide py-10">
          <a href="/self-study" class="inline-flex items-center gap-2 text-white/80 hover:text-white text-sm mb-4">
            <i class="fa-solid fa-arrow-left"></i>
            <span>자율학습 허브</span>
          </a>
          <div class="flex items-start gap-5">
            <div class="w-20 h-20 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center">
              <i class={`fa-solid ${track.icon} text-4xl`}></i>
            </div>
            <div class="flex-1">
              <div class="flex items-center gap-2 mb-1 text-white/80 text-xs font-bold">
                <span>{track.code.toUpperCase()}</span>
                <span>·</span>
                <span>{track.level}</span>
                <span>·</span>
                <span>{track.estimated_hours}시간</span>
              </div>
              <h1 class="text-3xl md:text-4xl font-black mb-2">{track.title}</h1>
              <p class="text-white/80 text-base">{track.description}</p>
            </div>
          </div>

          {user && total > 0 && (
            <div class="mt-6 bg-white/10 backdrop-blur rounded-xl p-4">
              <div class="flex items-center justify-between text-sm mb-2">
                <span class="text-white/80">전체 진행률</span>
                <span class="font-bold">{completed}/{total} · {pct}%</span>
              </div>
              <div class="h-2 bg-white/20 rounded-full overflow-hidden">
                <div class="h-full bg-white transition-all" style={`width:${pct}%`}></div>
              </div>
            </div>
          )}
        </div>
      </section>

      <section class="container-wide py-10">
        <h2 class="text-xl font-black text-slate-900 dark:text-slate-100 mb-5">
          <i class="fa-solid fa-list-ol mr-2 text-primary"></i>
          모듈 목록
        </h2>

        <div class="space-y-3">
          {(modules.results || []).map((m: any, idx: number) => {
            const p = progressByModule[m.id]
            const statusBadge = p?.status === 'completed'
              ? <span class="badge-success">완료</span>
              : p?.status === 'in_progress'
              ? <span class="badge-secondary">진행중 ({p.progress_percent}%)</span>
              : <span class="badge-outline">시작 전</span>

            return (
              <a
                href={`/self-study/module/${m.id}`}
                class="flex items-center gap-4 card p-4 hover:shadow-brand transition group"
              >
                <div class="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center font-bold">
                  {idx + 1}
                </div>
                <div class="flex-1 min-w-0">
                  <div class="font-bold text-slate-900 dark:text-slate-100 truncate">
                    {m.icon && <i class={`fa-solid ${m.icon} text-primary mr-2`}></i>}
                    {m.title}
                  </div>
                  <div class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {m.subtitle} · 약 {m.estimated_minutes}분
                  </div>
                </div>
                <div class="flex items-center gap-3 text-sm">
                  {statusBadge}
                  <i class="fa-solid fa-chevron-right text-slate-300 dark:text-slate-600 group-hover:text-primary transition"></i>
                </div>
              </a>
            )
          })}
        </div>

        {(!modules.results || modules.results.length === 0) && (
          <div class="text-center py-16 text-slate-400">
            <i class="fa-solid fa-book-open text-4xl mb-3"></i>
            <p>아직 준비중인 트랙입니다.</p>
          </div>
        )}
      </section>

      <Footer />
    </>,
    { title: track.title }
  )
})

// ============================================================
// 모듈 뷰어: /self-study/module/:id
// ============================================================
selfStudyRoutes.get('/module/:id', async (c) => {
  const user = c.get('user')
  const db = c.env.DB
  const moduleId = parseInt(c.req.param('id'))

  const mod = await db
    .prepare(
      `SELECT m.*, t.title AS track_title, t.color AS track_color, t.icon AS track_icon, t.id AS track_id
       FROM study_modules m
       JOIN study_tracks t ON t.id = m.track_id
       WHERE m.id = ?`
    )
    .bind(moduleId)
    .first<any>()

  if (!mod) {
    return c.render(
      <>
        <Header user={user} />
        <div class="container-wide py-20 text-center">
          <h1 class="text-2xl font-bold">모듈을 찾을 수 없습니다</h1>
          <a href="/self-study" class="btn-primary mt-6">돌아가기</a>
        </div>
        <Footer />
      </>,
      { title: '모듈 없음' }
    )
  }

  let prog: any = null
  if (user) {
    prog = await db
      .prepare('SELECT * FROM study_progress WHERE user_id = ? AND module_id = ?')
      .bind(user.id, moduleId)
      .first()
  }

  // content_json 파싱
  let blocks: any[] = []
  try {
    blocks = JSON.parse(mod.content_json)
  } catch (e) {
    blocks = []
  }

  const completedBlocks: number[] = prog?.completed_blocks ? JSON.parse(prog.completed_blocks) : []

  return c.render(
    <>
      <Header user={user} current="self-study" />

      <section class={`bg-gradient-to-br ${mod.track_color} text-white py-6`}>
        <div class="container-narrow">
          <a href={`/self-study/track/${mod.track_id}`} class="inline-flex items-center gap-2 text-white/80 hover:text-white text-sm mb-3">
            <i class="fa-solid fa-arrow-left"></i>
            <span>{mod.track_title}</span>
          </a>
          <h1 class="text-2xl md:text-3xl font-black mb-1">
            <i class={`fa-solid ${mod.icon || 'fa-book'} mr-2`}></i>
            {mod.title}
          </h1>
          <p class="text-white/80 text-sm">{mod.subtitle}</p>
        </div>
      </section>

      <section class="container-narrow py-8">
        {/* 진행률 바 */}
        <div class="sticky top-16 z-30 mb-6 bg-white/90 dark:bg-slate-900/90 backdrop-blur rounded-xl shadow-soft p-3 border border-slate-200 dark:border-slate-800">
          <div class="flex items-center justify-between text-xs mb-1.5">
            <span class="font-bold text-slate-700 dark:text-slate-200">
              <i class="fa-solid fa-chart-simple text-primary mr-1"></i>
              학습 진행률
            </span>
            <span id="progress-label" class="font-black text-primary" data-total={blocks.length}>
              {completedBlocks.length}/{blocks.length}
            </span>
          </div>
          <div class="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              id="progress-bar"
              class={`h-full bg-gradient-to-r ${mod.track_color} transition-all`}
              style={`width:${blocks.length ? (completedBlocks.length / blocks.length) * 100 : 0}%`}
            ></div>
          </div>
        </div>

        {/* 블록들 */}
        <div id="block-container" class="space-y-6" data-module-id={moduleId} data-user={user ? '1' : '0'}>
          {blocks.map((b: any, idx: number) => (
            <div
              class="study-block card p-6"
              data-block-idx={idx}
              data-block-type={b.type}
              data-completed={completedBlocks.includes(idx) ? '1' : '0'}
            >
              <div class="flex items-start gap-3 mb-4">
                <div class="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold text-sm flex-shrink-0">
                  {idx + 1}
                </div>
                <div class="flex-1">
                  <div class="text-xs text-slate-400 font-bold uppercase tracking-wide">
                    {blockTypeLabel(b.type)}
                  </div>
                  <h3 class="font-black text-lg text-slate-900 dark:text-slate-100 mt-0.5">{b.title}</h3>
                </div>
                <div class="block-status text-sm">
                  {completedBlocks.includes(idx) ? (
                    <i class="fa-solid fa-check-circle text-emerald-500 text-xl"></i>
                  ) : (
                    <i class="fa-regular fa-circle text-slate-300 dark:text-slate-600 text-xl"></i>
                  )}
                </div>
              </div>

              <div class="block-body">
                {renderBlock(b, idx)}
              </div>
            </div>
          ))}
        </div>

        {/* 완료 CTA */}
        <div class="mt-10 flex items-center justify-between gap-4 flex-wrap">
          <a href={`/self-study/track/${mod.track_id}`} class="btn-ghost">
            <i class="fa-solid fa-arrow-left"></i>
            <span>트랙으로</span>
          </a>
          <button id="complete-module-btn" type="button" class="btn-primary">
            <i class="fa-solid fa-flag-checkered"></i>
            <span>모듈 완료하기</span>
          </button>
        </div>

        {/* 피드백 모달 */}
        <div id="feedback-toast" class="fixed bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-xl text-sm font-medium opacity-0 pointer-events-none transition-opacity duration-300 z-50"></div>
      </section>

      <script src="/static/pyodide-runner.js"></script>
      <script src="/static/self-study.js"></script>

      <Footer />
    </>,
    { title: mod.title }
  )
})

// ============================================================
// 플레이그라운드: /self-study/playground
// ============================================================
selfStudyRoutes.get('/playground', async (c) => {
  const user = c.get('user')

  return c.render(
    <>
      <Header user={user} current="self-study" />

      <section class="container-wide py-8">
        <div class="mb-6">
          <a href="/self-study" class="text-sm text-slate-500 hover:text-primary">
            <i class="fa-solid fa-arrow-left mr-1"></i>자율학습 허브
          </a>
          <h1 class="text-3xl font-black text-slate-900 dark:text-slate-100 mt-2">
            <i class="fa-solid fa-terminal text-primary mr-2"></i>Python 플레이그라운드
          </h1>
          <p class="text-slate-500 dark:text-slate-400 text-sm mt-1">
            브라우저에서 바로 실행 (Pyodide · numpy, pandas 지원)
          </p>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {/* 스니펫 */}
          <aside class="lg:col-span-1 space-y-2">
            <h3 class="text-xs font-black uppercase text-slate-400 tracking-wide mb-2">스니펫</h3>
            {snippets.map((s) => (
              <button
                type="button"
                class="snippet-btn w-full text-left card p-3 hover:shadow-brand transition text-sm"
                data-code={s.code}
              >
                <div class="font-bold text-slate-800 dark:text-slate-100">
                  <i class={`fa-solid ${s.icon} mr-2 text-primary`}></i>
                  {s.title}
                </div>
                <div class="text-xs text-slate-500 dark:text-slate-400 mt-1">{s.desc}</div>
              </button>
            ))}
          </aside>

          {/* 에디터 + 출력 */}
          <div class="lg:col-span-3 space-y-3">
            <div class="card overflow-hidden">
              <div class="flex items-center justify-between px-4 py-2 bg-slate-900 text-slate-200 text-xs">
                <span class="font-mono">main.py</span>
                <div class="flex items-center gap-2">
                  <button id="clear-btn" type="button" class="hover:text-white">
                    <i class="fa-solid fa-eraser mr-1"></i>지우기
                  </button>
                  <button id="run-btn" type="button" class="bg-primary hover:bg-primary-600 text-white px-3 py-1 rounded font-bold">
                    <i class="fa-solid fa-play mr-1"></i>실행 (Ctrl+Enter)
                  </button>
                </div>
              </div>
              <textarea
                id="code-editor"
                class="w-full h-80 p-4 font-mono text-sm bg-slate-950 text-slate-100 border-0 focus:outline-none resize-y"
                spellcheck={false}
              >{`# Python 플레이그라운드
# 예: 유전자 발현값 평균

genes = ["BRCA1", "TP53", "EGFR", "KRAS"]
exprs = [5.2, 3.8, 7.1, 2.4]

avg = sum(exprs) / len(exprs)
print(f"평균 발현값: {avg:.2f}")

for g, e in zip(genes, exprs):
    bar = "█" * int(e * 3)
    print(f"{g:6s} | {bar} {e}")
`}</textarea>
            </div>

            <div class="card">
              <div class="flex items-center justify-between px-4 py-2 bg-slate-100 dark:bg-slate-800 text-xs border-b border-slate-200 dark:border-slate-700">
                <span class="font-bold text-slate-600 dark:text-slate-300">
                  <i class="fa-solid fa-terminal mr-1"></i>출력
                </span>
                <span id="status" class="text-slate-400"></span>
              </div>
              <pre id="output" class="p-4 font-mono text-sm text-slate-800 dark:text-slate-100 whitespace-pre-wrap min-h-[8rem] max-h-80 overflow-auto"></pre>
            </div>
          </div>
        </div>
      </section>

      <script src="/static/pyodide-runner.js"></script>
      <script src="/static/playground.js"></script>

      <Footer />
    </>,
    { title: 'Python 플레이그라운드' }
  )
})

// ============================================================
// 플래시카드: /self-study/flashcards
// ============================================================
selfStudyRoutes.get('/flashcards', async (c) => {
  const user = c.get('user')
  const db = c.env.DB
  const category = c.req.query('category') || 'all'

  let cards: any
  if (category === 'all') {
    cards = await db.prepare('SELECT * FROM flashcards WHERE is_active = 1 ORDER BY RANDOM() LIMIT 20').all<any>()
  } else {
    cards = await db.prepare('SELECT * FROM flashcards WHERE is_active = 1 AND category = ? ORDER BY RANDOM() LIMIT 20').bind(category).all<any>()
  }

  // 리뷰 상태
  let reviewMap: Record<number, any> = {}
  if (user) {
    const revs = await db.prepare('SELECT * FROM flashcard_reviews WHERE user_id = ?').bind(user.id).all<any>()
    for (const r of revs.results || []) reviewMap[r.flashcard_id] = r
  }

  const cardsWithReview = (cards.results || []).map((c: any) => ({
    ...c,
    review: reviewMap[c.id] || null,
  }))

  const categories = [
    { code: 'all', label: '전체', icon: 'fa-layer-group', color: 'bg-slate-500' },
    { code: 'python', label: 'Python', icon: 'fa-python', color: 'bg-blue-500' },
    { code: 'ml', label: 'ML', icon: 'fa-brain', color: 'bg-purple-500' },
    { code: 'bio', label: 'Bio', icon: 'fa-dna', color: 'bg-emerald-500' },
    { code: 'ai_bio', label: 'AI-BIO', icon: 'fa-microscope', color: 'bg-amber-500' },
  ]

  return c.render(
    <>
      <Header user={user} current="self-study" />

      <section class="container-narrow py-8">
        <a href="/self-study" class="text-sm text-slate-500 hover:text-primary">
          <i class="fa-solid fa-arrow-left mr-1"></i>자율학습 허브
        </a>
        <h1 class="text-3xl font-black text-slate-900 dark:text-slate-100 mt-2 mb-1">
          <i class="fa-solid fa-clone text-purple-500 mr-2"></i>
          플래시카드
        </h1>
        <p class="text-slate-500 dark:text-slate-400 text-sm mb-6">
          카드를 클릭해 뒤집고, 난이도를 평가하여 간격 반복으로 학습하세요.
        </p>

        {/* 카테고리 필터 */}
        <div class="flex flex-wrap gap-2 mb-8">
          {categories.map((cat) => (
            <a
              href={`/self-study/flashcards?category=${cat.code}`}
              class={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition ${
                category === cat.code
                  ? `${cat.color} text-white shadow-lg`
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              <i class={`fa-solid ${cat.icon}`}></i>
              <span>{cat.label}</span>
            </a>
          ))}
        </div>

        {cardsWithReview.length === 0 ? (
          <div class="card p-10 text-center text-slate-500">
            <i class="fa-solid fa-inbox text-4xl mb-3"></i>
            <p>이 카테고리에 카드가 없습니다.</p>
          </div>
        ) : (
          <>
            <div id="fc-stage" class="card p-8 min-h-[320px] flex items-center justify-center text-center cursor-pointer select-none shadow-brand"
              data-total={cardsWithReview.length}
            >
              <div id="fc-content" class="w-full">
                <div class="text-xs text-slate-400 uppercase font-bold mb-3" id="fc-category"></div>
                <div id="fc-front" class="text-2xl md:text-4xl font-black text-slate-900 dark:text-slate-100 mb-4"></div>
                <div id="fc-hint" class="text-xs text-slate-400 italic"></div>
                <div id="fc-back" class="text-base md:text-lg text-slate-700 dark:text-slate-200 leading-relaxed hidden"></div>
                <div class="mt-6 text-xs text-slate-400">
                  <i class="fa-solid fa-hand-pointer mr-1"></i>카드를 클릭하면 뒤집힙니다
                </div>
              </div>
            </div>

            <div id="fc-rating" class="hidden mt-6 grid grid-cols-4 gap-2">
              <button data-rating="1" class="fc-rate-btn py-3 rounded-lg bg-red-100 hover:bg-red-200 text-red-700 font-bold text-sm dark:bg-red-900/30 dark:text-red-300">
                <i class="fa-solid fa-redo mr-1"></i>다시
              </button>
              <button data-rating="2" class="fc-rate-btn py-3 rounded-lg bg-orange-100 hover:bg-orange-200 text-orange-700 font-bold text-sm dark:bg-orange-900/30 dark:text-orange-300">
                <i class="fa-solid fa-hourglass-half mr-1"></i>어려움
              </button>
              <button data-rating="3" class="fc-rate-btn py-3 rounded-lg bg-blue-100 hover:bg-blue-200 text-blue-700 font-bold text-sm dark:bg-blue-900/30 dark:text-blue-300">
                <i class="fa-solid fa-check mr-1"></i>좋음
              </button>
              <button data-rating="4" class="fc-rate-btn py-3 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-700 font-bold text-sm dark:bg-emerald-900/30 dark:text-emerald-300">
                <i class="fa-solid fa-star mr-1"></i>쉬움
              </button>
            </div>

            <div class="mt-6 flex items-center justify-between text-sm">
              <div class="text-slate-500">
                <span id="fc-progress">1</span> / {cardsWithReview.length}
              </div>
              <div class="flex gap-2">
                <button id="fc-prev" type="button" class="btn-ghost btn-sm">
                  <i class="fa-solid fa-chevron-left"></i>이전
                </button>
                <button id="fc-next" type="button" class="btn-primary btn-sm">
                  다음<i class="fa-solid fa-chevron-right"></i>
                </button>
              </div>
            </div>

            <script
              dangerouslySetInnerHTML={{
                __html: `window.__FLASHCARDS__ = ${JSON.stringify(cardsWithReview)}; window.__FC_CATEGORY__ = ${JSON.stringify(category)};`,
              }}
            ></script>
            <script src="/static/flashcards.js"></script>
          </>
        )}
      </section>

      <Footer />
    </>,
    { title: '플래시카드' }
  )
})

// ============================================================
// 데일리 챌린지: /self-study/daily
// ============================================================
selfStudyRoutes.get('/daily', async (c) => {
  const user = c.get('user')
  const db = c.env.DB

  const challenges = await db
    .prepare('SELECT * FROM daily_challenges WHERE is_active = 1 ORDER BY id')
    .all<any>()

  // 사용자 제출 상태
  let submissionMap: Record<number, any> = {}
  if (user) {
    const subs = await db
      .prepare(
        `SELECT challenge_id, MAX(is_correct) AS best, COUNT(*) AS attempts
         FROM challenge_submissions
         WHERE user_id = ?
         GROUP BY challenge_id`
      )
      .bind(user.id)
      .all<any>()
    for (const s of subs.results || []) submissionMap[s.challenge_id] = s
  }

  const total = challenges.results?.length || 0
  const solved = Object.values(submissionMap).filter((s: any) => s.best === 1).length

  return c.render(
    <>
      <Header user={user} current="self-study" />

      <section class="container-narrow py-8">
        <a href="/self-study" class="text-sm text-slate-500 hover:text-primary">
          <i class="fa-solid fa-arrow-left mr-1"></i>자율학습 허브
        </a>
        <h1 class="text-3xl font-black text-slate-900 dark:text-slate-100 mt-2 mb-1">
          <i class="fa-solid fa-calendar-day text-orange-500 mr-2"></i>
          데일리 챌린지
        </h1>
        <p class="text-slate-500 dark:text-slate-400 text-sm mb-6">
          매일 바이오+Python 문제를 풀며 실력을 쌓아보세요. 연속 풀이로 스트릭을 유지!
        </p>

        {user && (
          <div class="card p-5 mb-6 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 border-orange-200 dark:border-orange-800">
            <div class="flex items-center gap-4">
              <div class="w-12 h-12 rounded-xl bg-orange-500 text-white flex items-center justify-center">
                <i class="fa-solid fa-trophy text-xl"></i>
              </div>
              <div class="flex-1">
                <div class="font-bold text-slate-900 dark:text-slate-100">해결한 챌린지</div>
                <div class="text-sm text-slate-600 dark:text-slate-300">
                  {solved} / {total} 완료
                </div>
              </div>
              <div class="text-3xl font-black text-orange-600">{total ? Math.round((solved / total) * 100) : 0}%</div>
            </div>
          </div>
        )}

        <div class="space-y-3">
          {(challenges.results || []).map((ch: any) => {
            const s = submissionMap[ch.id]
            const solvedFlag = s?.best === 1
            const diffStars = '★'.repeat(ch.difficulty) + '☆'.repeat(5 - ch.difficulty)
            return (
              <a
                href={`/self-study/daily/${ch.id}`}
                class="flex items-center gap-4 card p-4 hover:shadow-brand transition group"
              >
                <div class={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-sm flex-shrink-0 ${
                  solvedFlag
                    ? 'bg-emerald-500 text-white'
                    : s ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}>
                  {solvedFlag ? <i class="fa-solid fa-check"></i> : ch.day_code.split('-')[1]}
                </div>
                <div class="flex-1 min-w-0">
                  <div class="font-bold text-slate-900 dark:text-slate-100">{ch.title}</div>
                  <div class="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {ch.description}
                  </div>
                  <div class="flex items-center gap-3 mt-1.5 text-xs">
                    <span class="text-amber-500">{diffStars}</span>
                    <span class="text-slate-400">{ch.points} pt</span>
                    {s && (
                      <span class="text-slate-400">· {s.attempts}회 시도</span>
                    )}
                  </div>
                </div>
                <i class="fa-solid fa-chevron-right text-slate-300 dark:text-slate-600 group-hover:text-primary transition"></i>
              </a>
            )
          })}
        </div>
      </section>

      <Footer />
    </>,
    { title: '데일리 챌린지' }
  )
})

// 개별 챌린지
selfStudyRoutes.get('/daily/:id', async (c) => {
  const user = c.get('user')
  const db = c.env.DB
  const chId = parseInt(c.req.param('id'))

  const ch = await db.prepare('SELECT * FROM daily_challenges WHERE id = ?').bind(chId).first<any>()
  if (!ch) {
    return c.render(
      <>
        <Header user={user} />
        <div class="container-wide py-20 text-center">
          <h1 class="text-2xl font-bold">챌린지를 찾을 수 없습니다</h1>
          <a href="/self-study/daily" class="btn-primary mt-6">돌아가기</a>
        </div>
        <Footer />
      </>,
      { title: '챌린지 없음' }
    )
  }

  const hints: string[] = ch.hint_json ? JSON.parse(ch.hint_json) : []
  let bestSubmission: any = null
  if (user) {
    bestSubmission = await db
      .prepare('SELECT * FROM challenge_submissions WHERE user_id = ? AND challenge_id = ? AND is_correct = 1 LIMIT 1')
      .bind(user.id, chId)
      .first()
  }

  const diffStars = '★'.repeat(ch.difficulty) + '☆'.repeat(5 - ch.difficulty)

  return c.render(
    <>
      <Header user={user} current="self-study" />

      <section class="container-narrow py-8">
        <a href="/self-study/daily" class="text-sm text-slate-500 hover:text-primary">
          <i class="fa-solid fa-arrow-left mr-1"></i>데일리 챌린지 목록
        </a>

        <div class="flex items-center gap-4 mt-3 mb-5">
          <div class="w-14 h-14 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center">
            <i class="fa-solid fa-flag-checkered text-2xl"></i>
          </div>
          <div>
            <div class="text-xs font-bold text-slate-400">{ch.day_code} · {ch.category.toUpperCase()}</div>
            <h1 class="text-2xl md:text-3xl font-black text-slate-900 dark:text-slate-100">{ch.title}</h1>
            <div class="text-sm text-amber-500 mt-1">{diffStars} · {ch.points}pt</div>
          </div>
        </div>

        <div class="card p-5 mb-5">
          <h3 class="text-xs font-black uppercase text-slate-400 mb-2">문제</h3>
          <p class="text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">{ch.description}</p>
          <div class="mt-4 bg-slate-50 dark:bg-slate-800 rounded-lg p-3">
            <div class="text-xs font-bold text-slate-500 mb-1">기대 출력</div>
            <pre class="text-sm font-mono text-slate-900 dark:text-slate-100 whitespace-pre-wrap">{ch.expected_output}</pre>
          </div>
        </div>

        {bestSubmission && (
          <div class="mb-5 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl p-4 flex items-center gap-3">
            <i class="fa-solid fa-trophy text-emerald-500 text-xl"></i>
            <div class="text-sm text-emerald-700 dark:text-emerald-300 font-bold">
              이미 해결한 챌린지입니다! 다시 풀어볼 수 있습니다.
            </div>
          </div>
        )}

        {/* 에디터 */}
        <div class="card overflow-hidden mb-5" data-challenge-id={chId}>
          <div class="flex items-center justify-between px-4 py-2 bg-slate-900 text-slate-200 text-xs">
            <span class="font-mono">solution.py</span>
            <div class="flex items-center gap-2">
              <button id="reset-btn" type="button" class="hover:text-white">
                <i class="fa-solid fa-rotate-left mr-1"></i>초기 코드
              </button>
              <button id="run-btn" type="button" class="bg-primary hover:bg-primary-600 text-white px-3 py-1 rounded font-bold">
                <i class="fa-solid fa-play mr-1"></i>실행
              </button>
              <button id="submit-btn" type="button" class="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded font-bold">
                <i class="fa-solid fa-paper-plane mr-1"></i>제출
              </button>
            </div>
          </div>
          <textarea
            id="code-editor"
            class="w-full h-64 p-4 font-mono text-sm bg-slate-950 text-slate-100 border-0 focus:outline-none resize-y"
            data-starter={ch.starter_code}
            spellcheck={false}
          >{ch.starter_code || ''}</textarea>
        </div>

        <div class="card mb-5">
          <div class="flex items-center justify-between px-4 py-2 bg-slate-100 dark:bg-slate-800 text-xs border-b border-slate-200 dark:border-slate-700">
            <span class="font-bold text-slate-600 dark:text-slate-300">
              <i class="fa-solid fa-terminal mr-1"></i>출력
            </span>
            <span id="status" class="text-slate-400"></span>
          </div>
          <pre id="output" class="p-4 font-mono text-sm text-slate-800 dark:text-slate-100 whitespace-pre-wrap min-h-[6rem] max-h-64 overflow-auto"></pre>
        </div>

        {/* 힌트 */}
        {hints.length > 0 && (
          <details class="card p-5 mb-5">
            <summary class="font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
              <i class="fa-solid fa-lightbulb text-amber-500 mr-2"></i>
              힌트 보기 ({hints.length}개)
            </summary>
            <ul class="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
              {hints.map((h, i) => (
                <li class="flex items-start gap-2">
                  <span class="w-5 h-5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 flex items-center justify-center text-xs font-bold flex-shrink-0">
                    {i + 1}
                  </span>
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </details>
        )}

        {ch.solution && (
          <details class="card p-5">
            <summary class="font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
              <i class="fa-solid fa-key text-purple-500 mr-2"></i>
              예시 해답 (스스로 풀어본 후 확인)
            </summary>
            <pre class="mt-3 p-3 bg-slate-900 text-slate-100 rounded-lg text-xs font-mono overflow-auto">{ch.solution}</pre>
          </details>
        )}
      </section>

      <script src="/static/pyodide-runner.js"></script>
      <script src="/static/daily-challenge.js"></script>

      <Footer />
    </>,
    { title: ch.title }
  )
})

// ============================================================
// API: 모듈 블록 완료
// ============================================================
selfStudyRoutes.post('/api/block/complete', requireAuth, async (c) => {
  const user = c.get('user')!
  const db = c.env.DB
  const { module_id, block_idx } = await c.req.json<any>()

  if (module_id == null || block_idx == null) return c.json({ error: 'bad request' }, 400)

  const mod = await db.prepare('SELECT content_json FROM study_modules WHERE id = ?').bind(module_id).first<any>()
  if (!mod) return c.json({ error: 'module not found' }, 404)

  let blocks: any[] = []
  try { blocks = JSON.parse(mod.content_json) } catch { blocks = [] }
  const total = blocks.length

  const existing = await db
    .prepare('SELECT * FROM study_progress WHERE user_id = ? AND module_id = ?')
    .bind(user.id, module_id)
    .first<any>()

  let completedArr: number[] = existing?.completed_blocks ? JSON.parse(existing.completed_blocks) : []
  if (!completedArr.includes(block_idx)) completedArr.push(block_idx)

  const pct = total > 0 ? Math.round((completedArr.length / total) * 100) : 0
  const status = pct >= 100 ? 'completed' : 'in_progress'

  if (existing) {
    await db
      .prepare(
        `UPDATE study_progress
         SET completed_blocks = ?, progress_percent = ?, status = ?,
             attempts = attempts + 1, last_accessed = CURRENT_TIMESTAMP,
             completed_at = CASE WHEN ? = 'completed' AND completed_at IS NULL THEN CURRENT_TIMESTAMP ELSE completed_at END
         WHERE user_id = ? AND module_id = ?`
      )
      .bind(JSON.stringify(completedArr), pct, status, status, user.id, module_id)
      .run()
  } else {
    await db
      .prepare(
        `INSERT INTO study_progress (user_id, module_id, status, progress_percent, completed_blocks, attempts, completed_at)
         VALUES (?, ?, ?, ?, ?, 1, ${status === 'completed' ? 'CURRENT_TIMESTAMP' : 'NULL'})`
      )
      .bind(user.id, module_id, status, pct, JSON.stringify(completedArr))
      .run()
  }

  // 스트릭 업데이트
  await updateStreak(db, user.id)

  // 모듈 완료시 배지 체크
  let newBadges: any[] = []
  if (status === 'completed') {
    newBadges = await evaluateBadges(db, user.id, { type: 'self_study_module_complete', moduleId: module_id })
  }

  return c.json({ success: true, progress_percent: pct, status, completed_blocks: completedArr, new_badges: newBadges })
})

// API: 모듈 완료 강제 표시
selfStudyRoutes.post('/api/module/complete', requireAuth, async (c) => {
  const user = c.get('user')!
  const db = c.env.DB
  const { module_id } = await c.req.json<any>()

  if (!module_id) return c.json({ error: 'bad request' }, 400)

  const existing = await db
    .prepare('SELECT * FROM study_progress WHERE user_id = ? AND module_id = ?')
    .bind(user.id, module_id)
    .first<any>()

  if (existing) {
    await db
      .prepare(
        `UPDATE study_progress SET status='completed', progress_percent=100, last_accessed=CURRENT_TIMESTAMP,
          completed_at=COALESCE(completed_at, CURRENT_TIMESTAMP) WHERE user_id=? AND module_id=?`
      )
      .bind(user.id, module_id)
      .run()
  } else {
    await db
      .prepare(
        `INSERT INTO study_progress (user_id, module_id, status, progress_percent, completed_blocks, completed_at)
         VALUES (?, ?, 'completed', 100, '[]', CURRENT_TIMESTAMP)`
      )
      .bind(user.id, module_id)
      .run()
  }

  await updateStreak(db, user.id)
  const newBadges = await evaluateBadges(db, user.id, { type: 'self_study_module_complete', moduleId: module_id })

  return c.json({ success: true, new_badges: newBadges })
})

// API: 플래시카드 리뷰 제출 (SM-2)
selfStudyRoutes.post('/api/flashcard/review', requireAuth, async (c) => {
  const user = c.get('user')!
  const db = c.env.DB
  const { flashcard_id, rating } = await c.req.json<any>() // rating: 1-4

  if (!flashcard_id || !rating) return c.json({ error: 'bad request' }, 400)

  // SM-2 간단화: rating 1(again), 2(hard), 3(good), 4(easy)
  const existing = await db
    .prepare('SELECT * FROM flashcard_reviews WHERE user_id = ? AND flashcard_id = ?')
    .bind(user.id, flashcard_id)
    .first<any>()

  let ease = existing?.ease_factor || 2.5
  let interval = existing?.interval_days || 1
  let rep = existing?.repetition || 0

  if (rating === 1) {
    rep = 0
    interval = 1
  } else {
    rep += 1
    if (rep === 1) interval = 1
    else if (rep === 2) interval = 6
    else interval = Math.round(interval * ease)
    // ease adjust: 2→-0.15, 3→0, 4→+0.15
    ease = Math.max(1.3, ease + (rating === 2 ? -0.15 : rating === 4 ? 0.15 : 0))
  }

  const nextReview = new Date(Date.now() + interval * 24 * 3600 * 1000).toISOString()

  if (existing) {
    await db
      .prepare(
        `UPDATE flashcard_reviews SET ease_factor=?, interval_days=?, repetition=?, last_result=?,
          last_reviewed_at=CURRENT_TIMESTAMP, next_review_at=? WHERE user_id=? AND flashcard_id=?`
      )
      .bind(ease, interval, rep, rating, nextReview, user.id, flashcard_id)
      .run()
  } else {
    await db
      .prepare(
        `INSERT INTO flashcard_reviews (user_id, flashcard_id, ease_factor, interval_days, repetition, last_result, next_review_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(user.id, flashcard_id, ease, interval, rep, rating, nextReview)
      .run()
  }

  await updateStreak(db, user.id)
  return c.json({ success: true, interval_days: interval, next_review_at: nextReview })
})

// API: 데일리 챌린지 제출
selfStudyRoutes.post('/api/daily/submit', requireAuth, async (c) => {
  const user = c.get('user')!
  const db = c.env.DB
  const { challenge_id, code_text, output_text } = await c.req.json<any>()

  if (!challenge_id || typeof code_text !== 'string') return c.json({ error: 'bad request' }, 400)

  const ch = await db.prepare('SELECT * FROM daily_challenges WHERE id = ?').bind(challenge_id).first<any>()
  if (!ch) return c.json({ error: 'challenge not found' }, 404)

  // 정답 비교: 기대 출력이 결과에 포함되는지
  const expected = (ch.expected_output || '').trim()
  const actual = (output_text || '').trim()
  const isCorrect = expected && actual.includes(expected) ? 1 : 0

  await db
    .prepare(
      `INSERT INTO challenge_submissions (user_id, challenge_id, code_text, output_text, is_correct)
       VALUES (?, ?, ?, ?, ?)`
    )
    .bind(user.id, challenge_id, code_text, output_text || '', isCorrect)
    .run()

  let newBadges: any[] = []
  if (isCorrect) {
    await updateStreak(db, user.id)
    newBadges = await evaluateBadges(db, user.id, { type: 'daily_challenge_solve', challengeId: challenge_id })
  }

  return c.json({
    success: true,
    is_correct: !!isCorrect,
    expected_output: ch.expected_output,
    points_earned: isCorrect ? ch.points : 0,
    new_badges: newBadges,
  })
})

// ============================================================
// 유틸: 스트릭 업데이트
// ============================================================
async function updateStreak(db: D1Database, userId: number) {
  const today = new Date().toISOString().slice(0, 10) // YYYY-MM-DD (UTC)

  const existing = await db.prepare('SELECT * FROM study_streaks WHERE user_id = ?').bind(userId).first<any>()

  if (!existing) {
    await db
      .prepare(
        `INSERT INTO study_streaks (user_id, current_streak, longest_streak, last_study_date, total_study_days)
         VALUES (?, 1, 1, ?, 1)`
      )
      .bind(userId, today)
      .run()
    return
  }

  if (existing.last_study_date === today) return // 이미 오늘 업데이트됨

  const last = existing.last_study_date ? new Date(existing.last_study_date) : null
  const now = new Date(today)
  const diffDays = last ? Math.round((now.getTime() - last.getTime()) / 86400000) : 999

  let newCurrent = 1
  if (diffDays === 1) newCurrent = existing.current_streak + 1
  const newLongest = Math.max(existing.longest_streak, newCurrent)

  await db
    .prepare(
      `UPDATE study_streaks SET current_streak=?, longest_streak=?, last_study_date=?,
        total_study_days = total_study_days + 1, updated_at=CURRENT_TIMESTAMP WHERE user_id=?`
    )
    .bind(newCurrent, newLongest, today, userId)
    .run()
}

// ============================================================
// 블록 렌더러 (SSR)
// ============================================================
function blockTypeLabel(type: string) {
  const labels: Record<string, string> = {
    reading: '📖 읽기',
    code: '💻 코드 실행',
    fill_blank: '✏️ 빈칸 채우기',
    mcq: '❓ 선택 문제',
    drag_order: '🔀 순서 맞추기',
    reflection: '💭 학습 정리',
  }
  return labels[type] || type
}

function renderBlock(b: any, idx: number): any {
  switch (b.type) {
    case 'reading':
      return (
        <div>
          <div class="prose-block text-slate-700 dark:text-slate-200 leading-relaxed" dangerouslySetInnerHTML={{ __html: b.body }}></div>
          <button type="button" class="btn-primary btn-sm mt-4 mark-read-btn" data-block-idx={idx}>
            <i class="fa-solid fa-check"></i>읽었어요
          </button>
        </div>
      )

    case 'code':
      return (
        <div>
          <p class="text-sm text-slate-600 dark:text-slate-300 mb-3">{b.instruction}</p>
          <div class="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
            <div class="flex items-center justify-between px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-xs">
              <span class="font-mono text-slate-600 dark:text-slate-300">Python</span>
              <div class="flex items-center gap-2">
                <button type="button" class="run-code-btn bg-primary text-white px-3 py-1 rounded text-xs font-bold hover:bg-primary-600" data-block-idx={idx}>
                  <i class="fa-solid fa-play mr-1"></i>실행
                </button>
              </div>
            </div>
            <textarea
              class="block-code-editor w-full h-36 p-3 font-mono text-xs bg-slate-950 text-slate-100 focus:outline-none resize-y"
              data-block-idx={idx}
              data-expected={b.expected_output_contains || ''}
              spellcheck={false}
            >{b.starter || ''}</textarea>
          </div>
          <pre class="code-output mt-2 p-3 bg-slate-50 dark:bg-slate-800 rounded-lg font-mono text-xs whitespace-pre-wrap min-h-[2rem]" data-block-idx={idx}></pre>
        </div>
      )

    case 'fill_blank':
      return (
        <div>
          <p class="text-sm text-slate-600 dark:text-slate-300 mb-3">{b.instruction}</p>
          <div class="bg-slate-50 dark:bg-slate-800 rounded-lg p-4 font-mono text-sm text-slate-800 dark:text-slate-100 fill-blank-template" data-block-idx={idx}>
            {renderFillBlankTemplate(b, idx)}
          </div>
          <button type="button" class="btn-primary btn-sm mt-3 check-fill-btn" data-block-idx={idx} data-blanks={JSON.stringify(b.blanks)}>
            <i class="fa-solid fa-check"></i>정답 확인
          </button>
          <div class="fill-feedback mt-2 text-sm" data-block-idx={idx}></div>
        </div>
      )

    case 'mcq':
      return (
        <div>
          <p class="text-base text-slate-800 dark:text-slate-100 font-bold mb-4">{b.question}</p>
          <div class="space-y-2 mcq-options" data-block-idx={idx} data-correct={b.correct} data-explanation={b.explanation || ''}>
            {(b.options || []).map((opt: any) => (
              <button type="button" class="mcq-option w-full text-left p-3 rounded-lg border-2 border-slate-200 dark:border-slate-700 hover:border-primary hover:bg-accent/30 transition" data-value={opt.id}>
                <span class="font-bold mr-2">{opt.id.toUpperCase()}.</span>
                <span>{opt.text}</span>
              </button>
            ))}
          </div>
          <div class="mcq-feedback mt-3 text-sm" data-block-idx={idx}></div>
        </div>
      )

    case 'drag_order':
      return (
        <div>
          <p class="text-sm text-slate-600 dark:text-slate-300 mb-3">{b.instruction}</p>
          <ul class="drag-list space-y-2" data-block-idx={idx} data-correct={JSON.stringify(b.correct_order)}>
            {(b.items || []).map((item: any) => (
              <li class="drag-item flex items-center gap-2 p-3 bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-lg cursor-move hover:border-primary transition" draggable="true" data-id={item.id}>
                <i class="fa-solid fa-grip-vertical text-slate-400"></i>
                <code class="text-sm font-mono text-slate-800 dark:text-slate-100 flex-1">{item.text}</code>
              </li>
            ))}
          </ul>
          <button type="button" class="btn-primary btn-sm mt-3 check-drag-btn" data-block-idx={idx}>
            <i class="fa-solid fa-check"></i>순서 확인
          </button>
          <div class="drag-feedback mt-2 text-sm" data-block-idx={idx}></div>
        </div>
      )

    case 'reflection':
      return (
        <div>
          <p class="text-sm text-slate-600 dark:text-slate-300 mb-3">{b.prompt}</p>
          <textarea
            class="reflection-input w-full h-24 p-3 rounded-lg border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm resize-y focus:border-primary outline-none"
            placeholder="자유롭게 적어보세요..."
            data-block-idx={idx}
          ></textarea>
          <button type="button" class="btn-primary btn-sm mt-2 reflection-submit-btn" data-block-idx={idx}>
            <i class="fa-solid fa-save"></i>저장하고 완료
          </button>
        </div>
      )

    default:
      return <div class="text-sm text-slate-500">알 수 없는 블록 타입: {b.type}</div>
  }
}

function renderFillBlankTemplate(b: any, idx: number): any {
  // "gene = ___\nexpression = ___" 형식의 템플릿을 ___를 input으로 변환
  const tmpl = b.template || ''
  const blanks = b.blanks || []
  const parts = tmpl.split('___')
  const nodes: any[] = []
  for (let i = 0; i < parts.length; i++) {
    nodes.push(<span>{parts[i]}</span>)
    if (i < parts.length - 1 && i < blanks.length) {
      nodes.push(
        <input
          type="text"
          class="fill-blank-input inline-block px-2 py-0.5 mx-1 border-b-2 border-primary bg-transparent font-mono text-primary focus:outline-none min-w-[6rem]"
          data-blank-idx={i}
          spellcheck={false}
        />
      )
    }
  }
  return <pre class="whitespace-pre-wrap leading-loose">{nodes}</pre>
}

// ============================================================
// 스니펫 라이브러리
// ============================================================
const snippets = [
  {
    title: 'GC content',
    desc: 'DNA 서열의 GC 비율 계산',
    icon: 'fa-dna',
    code: `dna = "ATGCGTAAGCTAGCTAGCGCGC"
gc = (dna.count("G") + dna.count("C")) / len(dna) * 100
print(f"GC content: {gc:.1f}%")`,
  },
  {
    title: '역상보 서열',
    desc: 'DNA 상보 서열 생성',
    icon: 'fa-arrows-rotate',
    code: `dna = "ATGCGTAAG"
complement = {"A":"T", "T":"A", "G":"C", "C":"G"}
rc = "".join(complement[b] for b in reversed(dna))
print(f"원본:  {dna}")
print(f"역상보: {rc}")`,
  },
  {
    title: '발현값 정규화',
    desc: '리스트를 비율로 변환',
    icon: 'fa-chart-bar',
    code: `exprs = [5.2, 3.8, 7.1, 2.4, 6.0]
total = sum(exprs)
normalized = [e / total for e in exprs]
for i, n in enumerate(normalized):
    print(f"유전자{i+1}: {n:.3f}")`,
  },
  {
    title: 'k-평균 데모',
    desc: 'numpy로 간단 군집화',
    icon: 'fa-circle-nodes',
    code: `import numpy as np
np.random.seed(0)
# 2개 그룹 생성
X = np.vstack([
    np.random.randn(10, 2) + [0, 0],
    np.random.randn(10, 2) + [5, 5]
])
# 중심점
c1, c2 = X[0], X[10]
for _ in range(3):
    d1 = np.linalg.norm(X - c1, axis=1)
    d2 = np.linalg.norm(X - c2, axis=1)
    labels = (d2 < d1).astype(int)
    c1 = X[labels == 0].mean(axis=0)
    c2 = X[labels == 1].mean(axis=0)
print(f"중심1: {c1.round(2)}, 중심2: {c2.round(2)}")
print(f"클러스터: {labels.tolist()}")`,
  },
  {
    title: '시그모이드',
    desc: '로지스틱 회귀 함수',
    icon: 'fa-wave-square',
    code: `import numpy as np
z = np.linspace(-5, 5, 11)
s = 1 / (1 + np.exp(-z))
for zi, si in zip(z, s):
    bar = "█" * int(si * 30)
    print(f"{zi:+.1f} | {bar} {si:.3f}")`,
  },
  {
    title: 'pandas 기초',
    desc: 'DataFrame 생성과 필터',
    icon: 'fa-table',
    code: `import pandas as pd
df = pd.DataFrame({
    "gene": ["BRCA1", "TP53", "EGFR", "KRAS"],
    "expr": [5.2, 3.8, 7.1, 2.4],
    "mutation": [True, False, True, False]
})
print(df)
print()
print("발현값 5 이상:")
print(df[df["expr"] >= 5])`,
  },
]
