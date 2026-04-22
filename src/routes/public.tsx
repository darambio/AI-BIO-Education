import { Hono } from 'hono'
import { Header, Footer } from '../components/layout'
import type { Bindings, Variables } from '../types'

export const publicRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>()

// ============ 랜딩 페이지 ============
publicRoutes.get('/', async (c) => {
  const user = c.get('user')
  const db = c.env.DB

  const modules = await db.prepare('SELECT * FROM modules ORDER BY order_num').all()
  const stats = await db.prepare(`
    SELECT
      (SELECT COUNT(*) FROM users WHERE role = 'student') AS students,
      (SELECT COUNT(*) FROM chapters) AS chapters,
      (SELECT COUNT(*) FROM instructors) AS instructors,
      (SELECT COUNT(*) FROM enrollments WHERE status = 'completed') AS completed
  `).first<any>()

  return c.render(
    <>
      <Header user={user} current="home" />

      {/* ===================== HERO ===================== */}
      <section class="relative overflow-hidden bg-gradient-hero text-white">
        {/* Layered background decorations */}
        <div class="absolute inset-0 bg-grid-pattern opacity-30"></div>
        <div class="absolute top-0 left-1/4 w-96 h-96 bg-secondary-400/20 rounded-full blur-3xl animate-pulse-slow"></div>
        <div class="absolute bottom-0 right-1/4 w-96 h-96 bg-primary-400/20 rounded-full blur-3xl animate-pulse-slow"></div>

        <div class="container-wide py-20 md:py-28 relative">
          <div class="grid md:grid-cols-2 gap-12 items-center">
            <div class="animate-on-load">
              <div class="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-3.5 py-1.5 rounded-full text-xs font-semibold mb-6 border border-white/20">
                <span class="relative flex h-2 w-2">
                  <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-300 opacity-75"></span>
                  <span class="relative inline-flex rounded-full h-2 w-2 bg-yellow-300"></span>
                </span>
                <span>2026년 1기 수강생 모집 중 · 마감 임박</span>
              </div>

              <h1 class="text-4xl md:text-5xl lg:text-6xl font-black leading-[1.1] mb-5 text-balance">
                바이오 전공자를 위한<br />
                <span class="relative inline-block">
                  <span class="bg-gradient-to-r from-yellow-200 via-yellow-300 to-orange-300 bg-clip-text text-transparent">
                    AI 융합 교육
                  </span>
                  <svg class="absolute -bottom-1 left-0 w-full" viewBox="0 0 200 8" fill="none"><path d="M2 5.5C50 1.5 150 1.5 198 5.5" stroke="currentColor" stroke-width="3" stroke-linecap="round" class="text-yellow-300/60" /></svg>
                </span>
                <span class="text-white"> 플랫폼</span>
              </h1>

              <p class="text-lg md:text-xl text-white/75 mb-8 leading-relaxed max-w-xl">
                AlphaFold 3부터 CRISPR 유전자 치료제 파이프라인까지.<br />
                이론 · 실습 · 프로젝트를 아우르는 <strong class="text-white">통합 학습 경험</strong>.
              </p>

              <div class="flex flex-wrap gap-3 mb-10">
                <a href="/register" class="inline-flex items-center gap-2 px-6 py-3.5 bg-white text-primary font-bold rounded-xl hover:bg-yellow-300 transition-all duration-300 shadow-brand-lg hover:scale-105 hover:-translate-y-0.5 text-base">
                  <i class="fa-solid fa-rocket"></i>
                  수강 신청하기
                </a>
                <a href="/curriculum" class="inline-flex items-center gap-2 px-6 py-3.5 bg-white/10 backdrop-blur-md text-white font-bold rounded-xl hover:bg-white/20 transition border border-white/30 text-base">
                  <i class="fa-solid fa-book-open"></i>
                  커리큘럼 보기
                </a>
              </div>

              <div class="flex flex-wrap gap-x-6 gap-y-3 text-sm text-white/70">
                <div class="flex items-center gap-2"><i class="fa-solid fa-check-circle text-green-300"></i>14주 집중 과정</div>
                <div class="flex items-center gap-2"><i class="fa-solid fa-check-circle text-green-300"></i>Python 실습 중심</div>
                <div class="flex items-center gap-2"><i class="fa-solid fa-check-circle text-green-300"></i>수료증 자동 발급</div>
              </div>
            </div>

            {/* Code preview card */}
            <div class="relative hidden md:block animate-on-load" style="animation-delay: 0.15s">
              <div class="absolute inset-0 bg-gradient-to-tr from-yellow-300/20 to-transparent rounded-3xl blur-2xl"></div>
              <div class="relative bg-slate-900/60 backdrop-blur-xl rounded-2xl p-6 border border-white/20 shadow-2xl">
                <div class="flex items-center gap-2 mb-4 pb-3 border-b border-white/10">
                  <div class="flex gap-1.5">
                    <div class="w-3 h-3 rounded-full bg-red-400"></div>
                    <div class="w-3 h-3 rounded-full bg-yellow-400"></div>
                    <div class="w-3 h-3 rounded-full bg-green-400"></div>
                  </div>
                  <div class="text-xs text-white/60 ml-2 font-mono">alphafold_prediction.ipynb</div>
                  <div class="ml-auto text-[10px] text-white/40 font-mono">Python 3.11</div>
                </div>
                <pre class="text-xs font-mono text-white/90 leading-relaxed overflow-x-auto"><code><span class="text-pink-300">from</span> alphafold <span class="text-pink-300">import</span> predict_structure
<span class="text-pink-300">import</span> requests

<span class="text-slate-400"># EGFR 단백질 구조 예측</span>
uniprot_id = <span class="text-yellow-300">"P00533"</span>
sequence = fetch_sequence(uniprot_id)

structure = predict_structure(
    sequence=sequence,
    model=<span class="text-yellow-300">"alphafold3"</span>,
    include_ligand=<span class="text-blue-300">True</span>
)

<span class="text-pink-300">print</span>(<span class="text-yellow-300">f"pLDDT: </span>{'{'}structure.plddt{'}'}<span class="text-yellow-300">"</span>)
<span class="text-green-300">{'# pLDDT: 89.3 (High confidence)'}</span></code></pre>
              </div>
              <div class="absolute -bottom-6 -right-6 bg-gradient-to-br from-yellow-300 to-orange-400 text-primary font-black p-4 rounded-2xl shadow-2xl rotate-6 hover:rotate-3 transition-transform">
                <div class="text-3xl leading-none">#1</div>
                <div class="text-xs mt-1">바이오 AI</div>
              </div>
              <div class="absolute -top-4 -left-4 bg-white/10 backdrop-blur-md text-white text-xs p-3 rounded-xl border border-white/20 shadow-lg -rotate-3">
                <div class="flex items-center gap-2">
                  <i class="fa-solid fa-robot text-yellow-300"></i>
                  <span class="font-semibold">AI 멘토 대기중</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom wave divider */}
        <div class="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 60" class="w-full h-auto text-slate-50 dark:text-slate-950" preserveAspectRatio="none">
            <path d="M0,32L60,29.3C120,27,240,21,360,26.7C480,32,600,48,720,48C840,48,960,32,1080,24C1200,16,1320,16,1380,16L1440,16L1440,60L0,60Z" fill="currentColor" />
          </svg>
        </div>
      </section>

      {/* ===================== STATS ===================== */}
      <section class="bg-slate-50 dark:bg-slate-950 relative -mt-1">
        <div class="container-wide pt-8 pb-16">
          <div class="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 stagger">
            {[
              { icon: 'fa-users', value: stats?.students || 0, suffix: '+', label: '수강생', color: 'text-secondary' },
              { icon: 'fa-book', value: stats?.chapters || 0, suffix: '개', label: '학습 챕터', color: 'text-brand-green' },
              { icon: 'fa-chalkboard-teacher', value: stats?.instructors || 0, suffix: '명', label: '강사/멘토', color: 'text-brand-purple' },
              { icon: 'fa-award', value: 95, suffix: '%', label: '수료 만족도', color: 'text-brand-orange' },
            ].map((s) => (
              <div class="card card-hover text-center py-6">
                <div class={`w-14 h-14 mx-auto mb-3 rounded-2xl bg-accent dark:bg-slate-800 flex items-center justify-center text-2xl ${s.color}`}>
                  <i class={`fa-solid ${s.icon}`}></i>
                </div>
                <div class="text-3xl md:text-4xl font-black text-primary dark:text-secondary-200">
                  {s.value}<span class="text-lg">{s.suffix}</span>
                </div>
                <div class="text-sm text-slate-500 dark:text-slate-400 mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===================== LEARNING ROADMAP ===================== */}
      <section class="section bg-white dark:bg-slate-900">
        <div class="container-wide">
          <div class="text-center mb-14">
            <div class="inline-block px-3 py-1 bg-accent dark:bg-primary-900/50 text-primary dark:text-secondary-300 text-xs font-bold rounded-full mb-4 tracking-widest">LEARNING ROADMAP</div>
            <h2 class="text-3xl md:text-4xl font-black text-dark-text dark:text-slate-100 mb-3 text-balance">
              3개 모듈로 완성하는 <span class="gradient-text">AI-BIO 역량</span>
            </h2>
            <p class="text-slate-600 dark:text-slate-400">기초부터 실전까지, 체계적인 14주 커리큘럼</p>
          </div>

          <div class="grid md:grid-cols-3 gap-6 stagger">
            {(modules.results as any[]).map((m) => (
              <div class="group relative card card-hover overflow-hidden">
                <div class="absolute top-0 left-0 right-0 h-1.5" style={`background:${m.color}`}></div>
                <div class="card-body">
                  <div class="flex items-start justify-between mb-4">
                    <div
                      class="w-14 h-14 rounded-2xl flex items-center justify-center text-white text-2xl shadow-soft group-hover:scale-110 transition-transform"
                      style={`background:${m.color}`}
                    >
                      <i class={`fa-solid ${m.icon}`}></i>
                    </div>
                    <span class="text-xs font-bold px-2.5 py-1 rounded-lg" style={`background:${m.color}20; color:${m.color}`}>
                      {m.level === 'beginner' ? '초급' : m.level === 'intermediate' ? '중급' : '고급'}
                    </span>
                  </div>
                  <h3 class="text-xl font-black text-dark-text dark:text-slate-100 mb-1">{m.title}</h3>
                  <div class="text-xs text-slate-400 dark:text-slate-500 mb-3 font-mono">{m.subtitle}</div>
                  <p class="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed min-h-[4.5rem]">{m.description}</p>
                  <div class="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-4 border-t border-slate-100 dark:border-slate-800">
                    <span class="flex items-center gap-1.5"><i class="fa-regular fa-clock"></i>{m.duration_weeks}주 ({m.duration_hours}시간)</span>
                    <a href={`/curriculum#module-${m.id}`} class="font-bold text-primary dark:text-secondary-300 hover:underline inline-flex items-center gap-1">
                      상세보기 <i class="fa-solid fa-arrow-right text-[10px] group-hover:translate-x-0.5 transition-transform"></i>
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div class="mt-14 flex flex-wrap justify-center gap-2.5">
            {['AlphaFold 3', 'CRISPR-AI', 'Biopython', 'UniProt API', 'GEO', 'PDB', 'Transformer', 'RFdiffusion2'].map(tag => (
              <span class="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full text-sm font-medium text-slate-700 dark:text-slate-300 shadow-soft hover:border-secondary hover:text-secondary dark:hover:text-secondary-300 transition">
                <i class="fa-solid fa-tag text-xs text-primary dark:text-secondary-300"></i>{tag}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ===================== FEATURES ===================== */}
      <section class="section bg-slate-50 dark:bg-slate-950">
        <div class="container-wide">
          <div class="text-center mb-14">
            <div class="inline-block px-3 py-1 bg-brand-green/10 text-brand-green text-xs font-bold rounded-full mb-4 tracking-widest">WHY AI-BIO LMS</div>
            <h2 class="text-3xl md:text-4xl font-black text-dark-text dark:text-slate-100 mb-3 text-balance">
              왜 <span class="gradient-text">AI-BIO LMS</span>인가요?
            </h2>
            <p class="text-slate-600 dark:text-slate-400">바이오 전공자에게 최적화된 차별화된 학습 환경</p>
          </div>
          <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-5 stagger">
            {[
              { icon: 'fa-flask-vial', title: 'Python 실습 중심', desc: 'Google Colab 연동으로 브라우저에서 바로 실행. 별도 설치 필요 없음.', color: 'text-brand-green', bg: 'bg-green-50 dark:bg-green-950/30' },
              { icon: 'fa-user-graduate', title: '산업 전문가 멘토링', desc: '셀트리온, 바이오스타트업 CTO 등 현업 멘토의 1:1 코칭.', color: 'text-brand-orange', bg: 'bg-orange-50 dark:bg-orange-950/30' },
              { icon: 'fa-certificate', title: '수료증 자동 발급', desc: '퀴즈·과제·프로젝트 완료 시 고유 인증번호 PDF 자동 발급.', color: 'text-brand-purple', bg: 'bg-purple-50 dark:bg-purple-950/30' },
              { icon: 'fa-chart-line', title: '실시간 진도 관리', desc: '챕터별 학습 현황과 취약 영역을 대시보드로 한눈에.', color: 'text-secondary', bg: 'bg-blue-50 dark:bg-blue-950/30' },
              { icon: 'fa-users', title: '수강생 커뮤니티', desc: '챕터별 Q&A, 프로젝트 쇼케이스, 스터디 그룹 매칭.', color: 'text-brand-teal', bg: 'bg-teal-50 dark:bg-teal-950/30' },
              { icon: 'fa-shield-halved', title: '보안·개인정보 준수', desc: '개인정보보호법·정보통신망법 준수. TLS 1.3 + AES-256 암호화.', color: 'text-brand-red', bg: 'bg-red-50 dark:bg-red-950/30' },
            ].map(f => (
              <div class="card card-hover">
                <div class="card-body">
                  <div class={`w-14 h-14 rounded-2xl ${f.bg} ${f.color} flex items-center justify-center text-2xl mb-4`}>
                    <i class={`fa-solid ${f.icon}`}></i>
                  </div>
                  <h3 class="font-bold text-lg text-dark-text dark:text-slate-100 mb-2">{f.title}</h3>
                  <p class="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===================== CTA ===================== */}
      <section class="relative overflow-hidden">
        <div class="absolute inset-0 bg-gradient-hero"></div>
        <div class="absolute inset-0 bg-grid-pattern opacity-30"></div>

        <div class="container-narrow py-16 md:py-20 text-center relative text-white">
          <div class="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-semibold mb-5 border border-white/20">
            <i class="fa-solid fa-calendar-day text-yellow-300"></i>
            <span>2026년 1기 · 6월 30일 마감</span>
          </div>
          <h2 class="text-3xl md:text-5xl font-black mb-4 text-balance">지금 AI-BIO 여정을 시작하세요</h2>
          <p class="text-white/75 mb-8 text-lg">100명 한정 조기 수강 · 20% 얼리버드 할인 진행 중</p>
          <div class="flex flex-wrap justify-center gap-3">
            <a href="/register" class="inline-flex items-center gap-2 px-8 py-4 bg-white text-primary font-black rounded-xl hover:bg-yellow-300 hover:scale-105 transition shadow-brand-lg text-base">
              <i class="fa-solid fa-rocket"></i>
              무료 체험 시작
            </a>
            <a href="/curriculum" class="inline-flex items-center gap-2 px-8 py-4 bg-white/10 backdrop-blur text-white font-bold rounded-xl hover:bg-white/20 border border-white/30 text-base">
              자세히 알아보기
              <i class="fa-solid fa-arrow-right"></i>
            </a>
          </div>
        </div>
      </section>

      <Footer />
    </>
  )
})

// ============ 커리큘럼 ============
publicRoutes.get('/curriculum', async (c) => {
  const user = c.get('user')
  const db = c.env.DB

  const modules = await db.prepare('SELECT * FROM modules ORDER BY order_num').all()
  const chapters = await db.prepare('SELECT * FROM chapters ORDER BY chapter_num').all()

  return c.render(
    <>
      <Header user={user} current="curriculum" />

      <section class="relative bg-gradient-hero text-white py-16 overflow-hidden">
        <div class="absolute inset-0 bg-grid-pattern opacity-30"></div>
        <div class="container-wide relative">
          <div class="text-xs font-bold tracking-widest text-white/60 mb-3">CURRICULUM</div>
          <h1 class="text-4xl md:text-5xl font-black mb-3">전체 커리큘럼</h1>
          <p class="text-white/80 max-w-2xl text-lg">3개 모듈 · 8개 챕터 · 56시간의 체계적 학습 여정</p>
        </div>
      </section>

      <section class="py-12 md:py-16 bg-white dark:bg-slate-900">
        <div class="container-wide">
          {(modules.results as any[]).map((m) => {
            const modChapters = (chapters.results as any[]).filter(ch => ch.module_id === m.id)
            return (
              <div id={`module-${m.id}`} class="mb-16 scroll-mt-20">
                <div class="flex items-start gap-5 mb-8 pb-5 border-b-2" style={`border-color:${m.color}`}>
                  <div class="w-16 h-16 rounded-2xl flex items-center justify-center text-white text-3xl flex-shrink-0 shadow-soft" style={`background:${m.color}`}>
                    <i class={`fa-solid ${m.icon}`}></i>
                  </div>
                  <div class="flex-1">
                    <div class="flex items-center gap-2 mb-1 flex-wrap">
                      <span class="text-xs font-bold px-2.5 py-1 rounded-lg" style={`background:${m.color}20; color:${m.color}`}>
                        {m.level === 'beginner' ? '초급' : m.level === 'intermediate' ? '중급' : '고급'}
                      </span>
                      <span class="text-xs text-slate-500 dark:text-slate-400">{m.duration_weeks}주 · {m.duration_hours}시간</span>
                    </div>
                    <h2 class="text-2xl font-black text-dark-text dark:text-slate-100">{m.title}</h2>
                    <p class="text-sm text-slate-600 dark:text-slate-400 mt-1">{m.description}</p>
                  </div>
                </div>

                <div class="grid md:grid-cols-2 gap-4">
                  {modChapters.map((ch) => {
                    const objectives = JSON.parse(ch.learning_objectives || '[]')
                    return (
                      <article class="card card-hover">
                        <div class="card-body">
                          <div class="flex items-start justify-between mb-3">
                            <div>
                              <div class="text-xs font-bold text-primary dark:text-secondary-300 mb-1">제{ch.chapter_num}장</div>
                              <h3 class="text-lg font-black text-dark-text dark:text-slate-100">{ch.title}</h3>
                              <div class="text-xs text-slate-400 dark:text-slate-500 font-mono">{ch.subtitle}</div>
                            </div>
                            <span class="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                              <i class="fa-regular fa-clock"></i> {Math.floor(ch.duration_minutes / 60)}시간 {ch.duration_minutes % 60}분
                            </span>
                          </div>
                          <p class="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">{ch.description}</p>
                          <div class="mb-4">
                            <div class="text-xs font-bold text-slate-500 dark:text-slate-400 mb-2">학습 목표</div>
                            <ul class="space-y-1">
                              {objectives.slice(0, 3).map((obj: string) => (
                                <li class="text-xs text-slate-600 dark:text-slate-400 flex items-start gap-2">
                                  <i class="fa-solid fa-check text-brand-green mt-0.5"></i>
                                  <span>{obj}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div class="flex gap-2">
                            <a href={`/learn/chapter/${ch.id}`} class="flex-1 text-center text-sm font-bold text-primary dark:text-secondary-300 bg-accent dark:bg-primary-900/50 hover:bg-accent-strong dark:hover:bg-primary-900 py-2 rounded-lg transition">
                              미리보기
                            </a>
                            {ch.colab_url && (
                              <a href={ch.colab_url} target="_blank" class="flex-1 text-center text-sm font-bold text-white bg-[#F9AB00] hover:bg-[#e69d00] py-2 rounded-lg transition">
                                <i class="fa-brands fa-google mr-1"></i> Colab
                              </a>
                            )}
                          </div>
                        </div>
                      </article>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <Footer />
    </>,
    { title: '커리큘럼' }
  )
})

// ============ 강사/멘토 ============
publicRoutes.get('/instructors', async (c) => {
  const user = c.get('user')
  const db = c.env.DB
  const instructors = await db.prepare('SELECT * FROM instructors ORDER BY order_num').all()

  return c.render(
    <>
      <Header user={user} current="instructors" />

      <section class="relative bg-gradient-hero text-white py-16 overflow-hidden">
        <div class="absolute inset-0 bg-grid-pattern opacity-30"></div>
        <div class="container-wide relative">
          <div class="text-xs font-bold tracking-widest text-white/60 mb-3">FACULTY & MENTORS</div>
          <h1 class="text-4xl md:text-5xl font-black mb-3">강사 &amp; 멘토</h1>
          <p class="text-white/80 max-w-2xl text-lg">학계와 산업을 잇는 전문가 풀이 여러분의 학습을 지원합니다.</p>
        </div>
      </section>

      <section class="py-12 md:py-16 bg-white dark:bg-slate-900">
        <div class="container-wide">
          <div class="mb-10">
            <h2 class="text-2xl font-black text-dark-text dark:text-slate-100 mb-1">
              <i class="fa-solid fa-chalkboard-teacher text-primary dark:text-secondary-300 mr-2"></i> 강사진
            </h2>
            <p class="text-sm text-slate-500 dark:text-slate-400">학계 최고의 전문가들이 직접 강의합니다.</p>
          </div>
          <div class="grid md:grid-cols-3 gap-6 mb-16 stagger">
            {(instructors.results as any[]).filter(i => !i.is_mentor).map(ins => (
              <div class="card card-hover">
                <div class="card-body">
                  <div class="w-20 h-20 mx-auto rounded-full bg-gradient-brand text-white flex items-center justify-center text-3xl font-black mb-4 shadow-brand">
                    {ins.name.charAt(0)}
                  </div>
                  <div class="text-center mb-3">
                    <h3 class="font-black text-lg text-dark-text dark:text-slate-100">{ins.name} <span class="text-sm font-medium text-slate-500 dark:text-slate-400">{ins.title}</span></h3>
                    <div class="text-xs text-primary dark:text-secondary-300 font-medium">{ins.affiliation}</div>
                  </div>
                  <p class="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-3">{ins.bio}</p>
                  <div class="flex flex-wrap gap-1">
                    {ins.specialty.split(',').map((s: string) => (
                      <span class="badge-primary">{s.trim()}</span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div class="mb-10">
            <h2 class="text-2xl font-black text-dark-text dark:text-slate-100 mb-1">
              <i class="fa-solid fa-user-tie text-brand-orange mr-2"></i> 산업 멘토
            </h2>
            <p class="text-sm text-slate-500 dark:text-slate-400">현업 전문가의 실전 멘토링을 받아보세요.</p>
          </div>
          <div class="grid md:grid-cols-2 gap-6 stagger">
            {(instructors.results as any[]).filter(i => i.is_mentor).map(ins => (
              <div class="card card-hover bg-gradient-to-br from-orange-50 to-white dark:from-orange-950/30 dark:to-slate-900 border-orange-200 dark:border-orange-900/50">
                <div class="card-body flex items-start gap-4">
                  <div class="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-orange to-orange-600 text-white flex items-center justify-center text-2xl font-black flex-shrink-0 shadow-soft">
                    {ins.name.charAt(0)}
                  </div>
                  <div class="flex-1">
                    <div class="flex items-center gap-2 mb-1">
                      <h3 class="font-black text-lg text-dark-text dark:text-slate-100">{ins.name}</h3>
                      <span class="badge-warning">MENTOR</span>
                    </div>
                    <div class="text-xs text-brand-orange font-medium mb-2">{ins.title} · {ins.affiliation}</div>
                    <p class="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{ins.bio}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </>,
    { title: '강사/멘토' }
  )
})

// ============ FAQ ============
publicRoutes.get('/faq', async (c) => {
  const user = c.get('user')
  const db = c.env.DB
  const faqs = await db.prepare('SELECT * FROM faqs ORDER BY category, order_num').all()

  const categories: Record<string, string> = {
    general: '일반 문의',
    curriculum: '커리큘럼',
    payment: '수강료/결제',
    technical: '기술/환경',
    certificate: '수료증',
  }

  const grouped: Record<string, any[]> = {}
  ;(faqs.results as any[]).forEach(f => {
    if (!grouped[f.category]) grouped[f.category] = []
    grouped[f.category].push(f)
  })

  return c.render(
    <>
      <Header user={user} current="faq" />

      <section class="relative bg-gradient-hero text-white py-16 overflow-hidden">
        <div class="absolute inset-0 bg-grid-pattern opacity-30"></div>
        <div class="container-narrow relative">
          <div class="text-xs font-bold tracking-widest text-white/60 mb-3">FAQ</div>
          <h1 class="text-4xl md:text-5xl font-black mb-3">자주 묻는 질문</h1>
          <p class="text-white/80 text-lg">궁금한 점을 카테고리별로 확인하세요.</p>
        </div>
      </section>

      <section class="py-12 md:py-16 bg-white dark:bg-slate-900">
        <div class="container-narrow">
          {Object.keys(grouped).map(cat => (
            <div class="mb-10">
              <h2 class="text-xl font-black text-primary dark:text-secondary-300 mb-4 pb-2 border-b-2 border-primary/20 dark:border-secondary-300/20">
                {categories[cat] || cat}
              </h2>
              <div class="space-y-3">
                {grouped[cat].map(f => (
                  <details class="group card hover:border-secondary dark:hover:border-secondary-400 transition">
                    <summary class="p-4 cursor-pointer font-bold text-dark-text dark:text-slate-100 flex items-center justify-between gap-4">
                      <span class="flex items-start gap-2"><i class="fa-solid fa-circle-question text-primary dark:text-secondary-300 mt-1"></i>{f.question}</span>
                      <i class="fa-solid fa-chevron-down text-slate-400 transition"></i>
                    </summary>
                    <div class="px-4 pb-4 pt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed pl-10">{f.answer}</div>
                  </details>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <Footer />
    </>,
    { title: 'FAQ' }
  )
})
