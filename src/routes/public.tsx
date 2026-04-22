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

      {/* Hero */}
      <section class="relative overflow-hidden bg-gradient-to-br from-primary via-secondary to-blue-500 text-white">
        <div class="absolute inset-0 opacity-10" style="background-image: radial-gradient(circle at 20% 50%, white 1px, transparent 1px), radial-gradient(circle at 80% 80%, white 1px, transparent 1px); background-size: 60px 60px;"></div>
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-28 relative">
          <div class="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <div class="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-medium mb-5 border border-white/20">
                <i class="fa-solid fa-sparkles text-yellow-300"></i>
                <span>2026년 1기 수강생 모집 중</span>
              </div>
              <h1 class="text-4xl md:text-5xl font-black leading-tight mb-4">
                바이오 전공자를 위한<br/>
                <span class="text-yellow-300">AI 융합 교육</span> 플랫폼
              </h1>
              <p class="text-lg text-white/80 mb-8 leading-relaxed">
                AlphaFold 3부터 CRISPR 유전자 치료제 파이프라인까지.<br/>
                이론·실습·프로젝트를 아우르는 통합 학습 경험.
              </p>
              <div class="flex flex-wrap gap-3">
                <a href="/register" class="px-6 py-3 bg-white text-primary font-bold rounded-lg hover:bg-yellow-300 transition shadow-lg">
                  <i class="fa-solid fa-rocket mr-2"></i>
                  수강 신청하기
                </a>
                <a href="/curriculum" class="px-6 py-3 bg-white/10 backdrop-blur-sm text-white font-bold rounded-lg hover:bg-white/20 transition border border-white/30">
                  <i class="fa-solid fa-book-open mr-2"></i>
                  커리큘럼 보기
                </a>
              </div>
              <div class="flex flex-wrap gap-6 mt-10 text-sm text-white/70">
                <div><i class="fa-solid fa-check-circle text-green-300 mr-2"></i>8주 → 14주 집중 과정</div>
                <div><i class="fa-solid fa-check-circle text-green-300 mr-2"></i>Python 실습 중심</div>
                <div><i class="fa-solid fa-check-circle text-green-300 mr-2"></i>수료증 발급</div>
              </div>
            </div>
            <div class="relative hidden md:block">
              <div class="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20 shadow-2xl">
                <div class="flex items-center gap-2 mb-4 pb-3 border-b border-white/10">
                  <div class="flex gap-1.5">
                    <div class="w-3 h-3 rounded-full bg-red-400"></div>
                    <div class="w-3 h-3 rounded-full bg-yellow-400"></div>
                    <div class="w-3 h-3 rounded-full bg-green-400"></div>
                  </div>
                  <div class="text-xs text-white/60 ml-2">alphafold_prediction.ipynb</div>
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
              <div class="absolute -bottom-6 -right-6 bg-yellow-400 text-primary font-black p-4 rounded-xl shadow-xl rotate-6">
                <div class="text-3xl">#1</div>
                <div class="text-xs">바이오 AI</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 통계 */}
      <section class="bg-white border-b border-slate-200">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div class="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { icon: 'fa-users', value: stats?.students || 0, suffix: '+', label: '수강생' },
              { icon: 'fa-book', value: stats?.chapters || 0, suffix: '개', label: '학습 챕터' },
              { icon: 'fa-chalkboard-teacher', value: stats?.instructors || 0, suffix: '명', label: '강사/멘토' },
              { icon: 'fa-award', value: 95, suffix: '%', label: '수료 만족도' },
            ].map((s) => (
              <div class="text-center">
                <div class="w-12 h-12 mx-auto mb-3 rounded-full bg-accent flex items-center justify-center text-primary text-xl">
                  <i class={`fa-solid ${s.icon}`}></i>
                </div>
                <div class="text-3xl font-black text-primary">
                  {s.value}<span class="text-lg">{s.suffix}</span>
                </div>
                <div class="text-sm text-slate-500">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 학습 로드맵 */}
      <section class="py-20 bg-slate-50">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center mb-12">
            <div class="inline-block px-3 py-1 bg-accent text-primary text-xs font-bold rounded-full mb-3">LEARNING ROADMAP</div>
            <h2 class="text-3xl md:text-4xl font-black text-dark-text mb-3">
              3개 모듈로 완성하는 <span class="text-primary">AI-BIO 역량</span>
            </h2>
            <p class="text-slate-600">기초부터 실전까지, 체계적인 14주 커리큘럼</p>
          </div>

          <div class="grid md:grid-cols-3 gap-6">
            {(modules.results as any[]).map((m, idx) => (
              <div class="group relative bg-white rounded-2xl p-6 shadow-sm hover:shadow-xl transition-all border border-slate-200 hover:border-transparent overflow-hidden">
                <div class="absolute top-0 left-0 right-0 h-1" style={`background:${m.color}`}></div>
                <div class="flex items-start justify-between mb-4">
                  <div class="w-14 h-14 rounded-xl flex items-center justify-center text-white text-2xl" style={`background:${m.color}`}>
                    <i class={`fa-solid ${m.icon}`}></i>
                  </div>
                  <span class="text-xs font-bold px-2 py-1 rounded" style={`background:${m.color}20; color:${m.color}`}>
                    {m.level === 'beginner' ? '초급' : m.level === 'intermediate' ? '중급' : '고급'}
                  </span>
                </div>
                <h3 class="text-xl font-black text-dark-text mb-1">{m.title}</h3>
                <div class="text-xs text-slate-400 mb-3 font-mono">{m.subtitle}</div>
                <p class="text-sm text-slate-600 mb-4 leading-relaxed min-h-[4.5rem]">{m.description}</p>
                <div class="flex items-center justify-between text-xs text-slate-500 pt-4 border-t border-slate-100">
                  <span><i class="fa-regular fa-clock mr-1"></i>{m.duration_weeks}주 ({m.duration_hours}시간)</span>
                  <a href={`/curriculum#module-${m.id}`} class="font-bold text-primary hover:underline">
                    상세보기 <i class="fa-solid fa-arrow-right ml-1"></i>
                  </a>
                </div>
              </div>
            ))}
          </div>

          <div class="mt-12 flex flex-wrap justify-center gap-6">
            {['AlphaFold 3', 'CRISPR-AI', 'Biopython', 'UniProt API', 'GEO', 'PDB', 'Transformer', 'RFdiffusion2'].map(tag => (
              <span class="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-full text-sm font-medium text-slate-700 shadow-sm">
                <i class="fa-solid fa-tag text-xs text-primary"></i>{tag}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 주요 특징 */}
      <section class="py-20 bg-white">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center mb-12">
            <h2 class="text-3xl md:text-4xl font-black text-dark-text mb-3">왜 AI-BIO LMS인가요?</h2>
            <p class="text-slate-600">바이오 전공자에게 최적화된 차별화된 학습 환경</p>
          </div>
          <div class="grid md:grid-cols-3 gap-6">
            {[
              { icon: 'fa-flask-vial', title: 'Python 실습 중심', desc: 'Google Colab 연동으로 브라우저에서 바로 실행. 설치 필요 없음.' },
              { icon: 'fa-user-graduate', title: '산업 전문가 멘토링', desc: '셀트리온, 바이오스타트업 CTO 등 현업 멘토의 1:1 코칭.' },
              { icon: 'fa-certificate', title: '수료증 자동 발급', desc: '퀴즈·과제·프로젝트 완료 시 고유 인증번호 PDF 자동 발급.' },
              { icon: 'fa-chart-line', title: '실시간 진도 관리', desc: '챕터별 학습 현황과 취약 영역을 대시보드로 한눈에.' },
              { icon: 'fa-users', title: '수강생 커뮤니티', desc: '챕터별 Q&A, 프로젝트 쇼케이스, 스터디 그룹 매칭.' },
              { icon: 'fa-shield-halved', title: '보안·개인정보 준수', desc: '개인정보보호법·정보통신망법 준수. TLS 1.3 + AES-256 암호화.' },
            ].map(f => (
              <div class="p-6 rounded-xl border border-slate-200 hover:border-primary hover:shadow-lg transition">
                <div class="w-12 h-12 rounded-lg bg-accent text-primary flex items-center justify-center text-xl mb-4">
                  <i class={`fa-solid ${f.icon}`}></i>
                </div>
                <h3 class="font-bold text-lg text-dark-text mb-2">{f.title}</h3>
                <p class="text-sm text-slate-600 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section class="py-16 bg-gradient-to-r from-primary to-secondary text-white">
        <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 class="text-3xl md:text-4xl font-black mb-4">지금 AI-BIO 여정을 시작하세요</h2>
          <p class="text-white/80 mb-8">2026년 1기 수강 신청 • 6월 30일 마감 • 100명 한정</p>
          <div class="flex flex-wrap justify-center gap-3">
            <a href="/register" class="px-8 py-4 bg-white text-primary font-black rounded-lg hover:bg-yellow-300 transition">
              무료 체험 시작 →
            </a>
            <a href="/curriculum" class="px-8 py-4 bg-white/10 backdrop-blur text-white font-bold rounded-lg hover:bg-white/20 border border-white/30">
              자세히 알아보기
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

      <section class="bg-gradient-to-br from-primary to-secondary text-white py-16">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-xs font-bold tracking-widest text-white/60 mb-3">CURRICULUM</div>
          <h1 class="text-4xl md:text-5xl font-black mb-3">전체 커리큘럼</h1>
          <p class="text-white/80 max-w-2xl">3개 모듈 · 8개 챕터 · 56시간의 체계적 학습 여정</p>
        </div>
      </section>

      <section class="py-12 bg-white">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {(modules.results as any[]).map((m) => {
            const modChapters = (chapters.results as any[]).filter(ch => ch.module_id === m.id)
            return (
              <div id={`module-${m.id}`} class="mb-16 scroll-mt-20">
                <div class="flex items-start gap-5 mb-8 pb-5 border-b-2" style={`border-color:${m.color}`}>
                  <div class="w-16 h-16 rounded-xl flex items-center justify-center text-white text-3xl flex-shrink-0" style={`background:${m.color}`}>
                    <i class={`fa-solid ${m.icon}`}></i>
                  </div>
                  <div class="flex-1">
                    <div class="flex items-center gap-2 mb-1 flex-wrap">
                      <span class="text-xs font-bold px-2 py-1 rounded" style={`background:${m.color}20; color:${m.color}`}>
                        {m.level === 'beginner' ? '초급' : m.level === 'intermediate' ? '중급' : '고급'}
                      </span>
                      <span class="text-xs text-slate-500">{m.duration_weeks}주 · {m.duration_hours}시간</span>
                    </div>
                    <h2 class="text-2xl font-black text-dark-text">{m.title}</h2>
                    <p class="text-sm text-slate-600 mt-1">{m.description}</p>
                  </div>
                </div>

                <div class="grid md:grid-cols-2 gap-4">
                  {modChapters.map((ch) => {
                    const objectives = JSON.parse(ch.learning_objectives || '[]')
                    return (
                      <article class="bg-slate-50 rounded-xl p-6 hover:bg-white hover:shadow-lg transition border border-slate-200">
                        <div class="flex items-start justify-between mb-3">
                          <div>
                            <div class="text-xs font-bold text-primary mb-1">제{ch.chapter_num}장</div>
                            <h3 class="text-lg font-black text-dark-text">{ch.title}</h3>
                            <div class="text-xs text-slate-400 font-mono">{ch.subtitle}</div>
                          </div>
                          <span class="text-xs text-slate-500 whitespace-nowrap">
                            <i class="fa-regular fa-clock"></i> {Math.floor(ch.duration_minutes / 60)}시간 {ch.duration_minutes % 60}분
                          </span>
                        </div>
                        <p class="text-sm text-slate-600 mb-4 leading-relaxed">{ch.description}</p>
                        <div class="mb-4">
                          <div class="text-xs font-bold text-slate-500 mb-2">학습 목표</div>
                          <ul class="space-y-1">
                            {objectives.slice(0, 3).map((obj: string) => (
                              <li class="text-xs text-slate-600 flex items-start gap-2">
                                <i class="fa-solid fa-check text-brand-green mt-0.5"></i>
                                <span>{obj}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div class="flex gap-2">
                          <a href={`/learn/chapter/${ch.id}`} class="flex-1 text-center text-sm font-bold text-primary bg-accent hover:bg-accent-strong py-2 rounded-md">
                            미리보기
                          </a>
                          {ch.colab_url && (
                            <a href={ch.colab_url} target="_blank" class="flex-1 text-center text-sm font-bold text-white bg-[#F9AB00] hover:bg-[#e69d00] py-2 rounded-md">
                              <i class="fa-brands fa-google mr-1"></i> Colab
                            </a>
                          )}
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

      <section class="bg-gradient-to-br from-primary to-secondary text-white py-16">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-xs font-bold tracking-widest text-white/60 mb-3">FACULTY & MENTORS</div>
          <h1 class="text-4xl md:text-5xl font-black mb-3">강사 & 멘토</h1>
          <p class="text-white/80 max-w-2xl">학계와 산업을 잇는 전문가 풀이 여러분의 학습을 지원합니다.</p>
        </div>
      </section>

      <section class="py-12 bg-white">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="mb-10">
            <h2 class="text-2xl font-black text-dark-text mb-1">
              <i class="fa-solid fa-chalkboard-teacher text-primary mr-2"></i> 강사진
            </h2>
            <p class="text-sm text-slate-500">학계 최고의 전문가들이 직접 강의합니다.</p>
          </div>
          <div class="grid md:grid-cols-3 gap-6 mb-16">
            {(instructors.results as any[]).filter(i => !i.is_mentor).map(ins => (
              <div class="bg-slate-50 rounded-2xl p-6 border border-slate-200">
                <div class="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-primary to-secondary text-white flex items-center justify-center text-3xl font-black mb-4">
                  {ins.name.charAt(0)}
                </div>
                <div class="text-center mb-3">
                  <h3 class="font-black text-lg text-dark-text">{ins.name} <span class="text-sm font-medium text-slate-500">{ins.title}</span></h3>
                  <div class="text-xs text-primary font-medium">{ins.affiliation}</div>
                </div>
                <p class="text-sm text-slate-600 leading-relaxed mb-3">{ins.bio}</p>
                <div class="flex flex-wrap gap-1">
                  {ins.specialty.split(',').map((s: string) => (
                    <span class="text-xs bg-accent text-primary px-2 py-0.5 rounded">{s.trim()}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div class="mb-10">
            <h2 class="text-2xl font-black text-dark-text mb-1">
              <i class="fa-solid fa-user-tie text-brand-orange mr-2"></i> 산업 멘토
            </h2>
            <p class="text-sm text-slate-500">현업 전문가의 실전 멘토링을 받아보세요.</p>
          </div>
          <div class="grid md:grid-cols-2 gap-6">
            {(instructors.results as any[]).filter(i => i.is_mentor).map(ins => (
              <div class="bg-gradient-to-br from-orange-50 to-white rounded-2xl p-6 border border-orange-200 flex items-start gap-4">
                <div class="w-16 h-16 rounded-xl bg-gradient-to-br from-brand-orange to-orange-600 text-white flex items-center justify-center text-2xl font-black flex-shrink-0">
                  {ins.name.charAt(0)}
                </div>
                <div class="flex-1">
                  <div class="flex items-center gap-2 mb-1">
                    <h3 class="font-black text-lg text-dark-text">{ins.name}</h3>
                    <span class="text-xs bg-brand-orange text-white px-2 py-0.5 rounded">MENTOR</span>
                  </div>
                  <div class="text-xs text-brand-orange font-medium mb-2">{ins.title} · {ins.affiliation}</div>
                  <p class="text-sm text-slate-600 leading-relaxed">{ins.bio}</p>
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

      <section class="bg-gradient-to-br from-primary to-secondary text-white py-16">
        <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-xs font-bold tracking-widest text-white/60 mb-3">FAQ</div>
          <h1 class="text-4xl md:text-5xl font-black mb-3">자주 묻는 질문</h1>
          <p class="text-white/80">궁금한 점을 카테고리별로 확인하세요.</p>
        </div>
      </section>

      <section class="py-12 bg-white">
        <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {Object.keys(grouped).map(cat => (
            <div class="mb-10">
              <h2 class="text-xl font-black text-primary mb-4 pb-2 border-b-2 border-primary/20">
                {categories[cat] || cat}
              </h2>
              <div class="space-y-3">
                {grouped[cat].map(f => (
                  <details class="group bg-slate-50 rounded-lg border border-slate-200 hover:border-primary transition">
                    <summary class="p-4 cursor-pointer font-bold text-dark-text flex items-center justify-between gap-4">
                      <span><i class="fa-solid fa-circle-question text-primary mr-2"></i>{f.question}</span>
                      <i class="fa-solid fa-chevron-down text-slate-400 group-open:rotate-180 transition"></i>
                    </summary>
                    <div class="px-4 pb-4 text-sm text-slate-600 leading-relaxed pl-10">{f.answer}</div>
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
