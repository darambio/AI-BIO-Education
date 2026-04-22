import { Hono } from 'hono'
import { Header, Footer } from '../components/layout'
import { VideoPlayer } from '../components/video-player'
import type { Bindings, Variables } from '../types'

export const lmsRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>()

// ============ 챕터 수강 페이지 ============
lmsRoutes.get('/chapter/:id', async (c) => {
  const user = c.get('user')
  const chapterId = parseInt(c.req.param('id'))
  const db = c.env.DB

  const chapter = await db.prepare(`
    SELECT ch.*, m.title AS module_title, m.color AS module_color, m.icon AS module_icon, m.id AS module_id
    FROM chapters ch
    JOIN modules m ON m.id = ch.module_id
    WHERE ch.id = ?
  `).bind(chapterId).first<any>()

  if (!chapter) {
    return c.render(<div class="p-10 text-center">챕터를 찾을 수 없습니다.</div>)
  }

  const lessons = await db.prepare(`
    SELECT * FROM lessons WHERE chapter_id = ? ORDER BY order_num
  `).bind(chapterId).all()

  // 이전/다음 챕터
  const prevChapter = await db.prepare(`
    SELECT id, chapter_num, title FROM chapters WHERE chapter_num < ? ORDER BY chapter_num DESC LIMIT 1
  `).bind(chapter.chapter_num).first<any>()

  const nextChapter = await db.prepare(`
    SELECT id, chapter_num, title FROM chapters WHERE chapter_num > ? ORDER BY chapter_num ASC LIMIT 1
  `).bind(chapter.chapter_num).first<any>()

  // 진도 정보
  let progress: any = null
  let quizAttempt: any = null
  if (user) {
    progress = await db.prepare(`
      SELECT * FROM progress WHERE user_id = ? AND chapter_id = ? AND lesson_id IS NULL
    `).bind(user.id, chapterId).first<any>()

    quizAttempt = await db.prepare(`
      SELECT qa.*, q.id AS quiz_id
      FROM quiz_attempts qa
      JOIN quizzes q ON q.id = qa.quiz_id
      WHERE qa.user_id = ? AND q.chapter_id = ?
      ORDER BY qa.attempted_at DESC
      LIMIT 1
    `).bind(user.id, chapterId).first<any>()
  }

  // 비디오 이어보기 정보
  let videoProgress: any = null
  let essayQuestion: any = null
  let lastEssay: any = null
  if (user) {
    videoProgress = await db.prepare(`
      SELECT current_seconds, max_seconds, completed, playback_speed
      FROM video_progress
      WHERE user_id = ? AND chapter_id = ? AND lesson_id IS NULL
    `).bind(user.id, chapterId).first<any>()
  }

  // 서술형 문항 (모든 사용자에게 표시, 제출은 로그인 시)
  essayQuestion = await db.prepare(`
    SELECT * FROM essay_questions WHERE chapter_id = ? ORDER BY order_num LIMIT 1
  `).bind(chapterId).first<any>()

  if (user && essayQuestion) {
    lastEssay = await db.prepare(`
      SELECT id, ai_score, ai_feedback, status, attempted_at FROM essay_submissions
      WHERE user_id = ? AND question_id = ? ORDER BY attempted_at DESC LIMIT 1
    `).bind(user.id, essayQuestion.id).first<any>()
  }

  const quiz = await db.prepare(`SELECT * FROM quizzes WHERE chapter_id = ?`).bind(chapterId).first<any>()
  const objectives = JSON.parse(chapter.learning_objectives || '[]')

  return c.render(
    <>
      <Header user={user} current="dashboard" />

      {/* 챕터 헤더 */}
      <div class="bg-gradient-to-br from-slate-900 to-slate-700 text-white border-b-4" style={`border-color:${chapter.module_color}`}>
        <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div class="flex items-center gap-2 text-xs text-white/60 mb-2">
            <a href="/curriculum" class="hover:text-white"><i class="fa-solid fa-book-open mr-1"></i> 커리큘럼</a>
            <span>/</span>
            <span style={`color:${chapter.module_color}`}><i class={`fa-solid ${chapter.module_icon} mr-1`}></i>{chapter.module_title}</span>
            <span>/</span>
            <span>제{chapter.chapter_num}장</span>
          </div>
          <div class="flex items-start justify-between gap-4 flex-wrap">
            <div class="flex-1 min-w-0">
              <h1 class="text-3xl md:text-4xl font-black mb-1">
                <span style={`color:${chapter.module_color}`}>제{chapter.chapter_num}장.</span> {chapter.title}
              </h1>
              <p class="text-white/70 mt-1">{chapter.subtitle}</p>
            </div>
            {user && (
              <div class="flex items-center gap-3">
                {progress?.status === 'completed' ? (
                  <span class="px-4 py-2 bg-brand-green text-white text-sm font-bold rounded-lg">
                    <i class="fa-solid fa-check-circle mr-2"></i> 완료
                  </span>
                ) : (
                  <button onclick="markComplete()" class="px-4 py-2 bg-white dark:bg-slate-900 text-primary font-bold rounded-lg hover:bg-yellow-300">
                    <i class="fa-solid fa-check mr-2"></i> 완료 표시
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 메인 레이아웃 */}
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid lg:grid-cols-4 gap-6">

        {/* 메인 학습 영역 */}
        <div class="lg:col-span-3 space-y-6">
          {/* 비디오 플레이어 (통합 컴포넌트) */}
          <VideoPlayer
            provider={chapter.video_provider || 'none'}
            videoId={chapter.video_id}
            videoUrl={chapter.video_url}
            captionsUrl={chapter.captions_url}
            durationSeconds={chapter.video_duration_seconds || 0}
            chapterId={chapter.id}
            userName={user?.name}
            userId={user?.id}
            resumeSeconds={videoProgress?.current_seconds || 0}
            thumbnailUrl={chapter.thumbnail_url}
          />

          {/* 챕터 소개 */}
          <div class="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800">
            <div class="flex items-center gap-2 mb-3">
              <span class="text-xs font-bold px-2 py-1 rounded" style={`background:${chapter.module_color}20; color:${chapter.module_color}`}>
                {chapter.level === 'beginner' ? '초급' : chapter.level === 'intermediate' ? '중급' : '고급'}
              </span>
              <span class="text-xs text-slate-500 dark:text-slate-400">
                <i class="fa-regular fa-clock"></i> {Math.floor(chapter.duration_minutes/60)}시간 {chapter.duration_minutes%60}분
              </span>
            </div>
            <h2 class="text-xl font-black text-dark-text dark:text-slate-100 mb-3">챕터 소개</h2>
            <p class="text-slate-600 dark:text-slate-400 leading-relaxed mb-4">{chapter.description}</p>
            <div>
              <h3 class="text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">학습 목표</h3>
              <ul class="space-y-2">
                {objectives.map((obj: string) => (
                  <li class="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-400">
                    <i class="fa-solid fa-circle-check text-brand-green mt-1"></i>
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 레슨 섹션들 */}
          {(lessons.results as any[]).map((lesson: any, idx: number) => (
            <div id={`lesson-${lesson.id}`} class="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 scroll-mt-20">
              <div class="flex items-center gap-3 mb-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div class="w-10 h-10 rounded-lg flex items-center justify-center font-black text-sm flex-shrink-0"
                  style={
                    lesson.type === 'theory' ? 'background:#e3f2fd; color:#1565c0'
                    : lesson.type === 'code' ? 'background:#f3e5f5; color:#6a1b9a'
                    : 'background:#fff3e0; color:#e65100'
                  }>
                  {lesson.type === 'theory' ? <i class="fa-solid fa-book"></i>
                   : lesson.type === 'code' ? <i class="fa-solid fa-code"></i>
                   : <i class="fa-solid fa-flask"></i>}
                </div>
                <div class="flex-1">
                  <div class="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase">
                    {lesson.type === 'theory' ? '이론' : lesson.type === 'code' ? '코드 예제' : lesson.type === 'practice' ? '실습' : '읽기'}
                  </div>
                  <h3 class="text-lg font-black text-dark-text dark:text-slate-100">{idx + 1}. {lesson.title}</h3>
                </div>
                <span class="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap"><i class="fa-regular fa-clock"></i> {lesson.duration_minutes}분</span>
              </div>
              <div class="prose prose-slate max-w-none text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: lesson.content || '' }}></div>
              {lesson.code_snippet && (
                <div class="mt-4">
                  <div class="flex items-center justify-between bg-slate-800 text-white px-4 py-2 rounded-t-lg text-xs">
                    <span class="font-mono"><i class="fa-brands fa-python mr-1 text-yellow-300"></i> python</span>
                    <button onclick={`copyCode(${lesson.id})`} class="hover:text-yellow-300">
                      <i class="fa-solid fa-copy mr-1"></i> 복사
                    </button>
                  </div>
                  <pre id={`code-${lesson.id}`} class="bg-slate-900 text-slate-100 p-4 rounded-b-lg overflow-x-auto text-xs leading-relaxed font-mono"><code>{lesson.code_snippet}</code></pre>
                  {chapter.colab_url && (
                    <a href={chapter.colab_url} target="_blank" class="mt-2 inline-flex items-center gap-2 px-4 py-2 bg-[#F9AB00] hover:bg-[#e69d00] text-white text-sm font-bold rounded-lg">
                      <i class="fa-brands fa-google"></i> Google Colab에서 실행
                    </a>
                  )}
                </div>
              )}
            </div>
          ))}

          {/* 실습 환경 (Pyodide) */}
          <div class="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800">
            <h2 class="text-xl font-black text-dark-text dark:text-slate-100 mb-3 flex items-center gap-2">
              <i class="fa-solid fa-terminal text-primary"></i> 웹 Python 실습 환경
            </h2>
            <p class="text-sm text-slate-600 dark:text-slate-400 mb-4">아래 에디터에서 Python 코드를 바로 실행해볼 수 있습니다. (Pyodide 기반)</p>
            <div class="bg-slate-900 rounded-lg overflow-hidden">
              <div class="flex items-center justify-between bg-slate-800 text-white px-4 py-2 text-xs">
                <span class="font-mono"><i class="fa-brands fa-python text-yellow-300 mr-1"></i> main.py</span>
                <button id="run-btn" class="px-3 py-1 bg-brand-green text-white rounded font-bold hover:bg-green-700 disabled:opacity-50" disabled>
                  <i class="fa-solid fa-play mr-1"></i> <span id="run-label">로딩 중...</span>
                </button>
              </div>
              <textarea id="py-editor" class="w-full p-4 bg-slate-900 text-slate-100 font-mono text-xs leading-relaxed focus:outline-none" rows={10}>{`# 간단한 바이오 데이터 분석
import numpy as np

genes = ['BRCA1', 'TP53', 'EGFR', 'KRAS']
expression = np.array([5.2, 3.8, 7.1, 2.4])

print("유전자 발현 데이터")
print("-" * 30)
for gene, expr in zip(genes, expression):
    print(f"{gene:8s}: {expr:.2f}")
print(f"\\n평균: {expression.mean():.2f}")
print(f"최대: {expression.max():.2f} ({genes[expression.argmax()]})")
`}</textarea>
              <div class="bg-black text-green-300 p-4 font-mono text-xs min-h-[120px] max-h-[240px] overflow-auto whitespace-pre" id="py-output">▶ 출력 결과가 여기에 표시됩니다.</div>
            </div>

            {/* AI 코드 리뷰 */}
            <div class="mt-4 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 border border-purple-200 dark:border-purple-800 rounded-xl p-4">
              <div class="flex items-start justify-between gap-3 flex-wrap">
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-2 mb-1">
                    <span class="w-6 h-6 rounded bg-gradient-to-br from-purple-500 to-pink-500 text-white flex items-center justify-center text-xs">
                      <i class="fa-solid fa-wand-magic-sparkles"></i>
                    </span>
                    <span class="text-sm font-black text-slate-800 dark:text-slate-100">AI 코드 리뷰</span>
                    <span id="ai-status-badge" class="text-[10px] px-1.5 py-0.5 bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded font-bold">확인 중...</span>
                  </div>
                  <p class="text-xs text-slate-600 dark:text-slate-400">위 에디터의 코드를 AI에게 리뷰 요청하면 개선점·버그·스타일 피드백을 받을 수 있습니다.</p>
                </div>
                {user ? (
                  <button id="ai-review-btn" type="button" class="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white text-sm font-bold rounded-lg shadow">
                    <i class="fa-solid fa-robot mr-1"></i> AI 리뷰 받기
                  </button>
                ) : (
                  <a href="/login" class="px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-sm font-bold rounded-lg">로그인 필요</a>
                )}
              </div>
              <div id="ai-review-result" class="hidden mt-3"></div>
            </div>
          </div>

          {/* 서술형 AI 채점 문제 */}
          {essayQuestion && (
            <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div class="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-5">
                <div class="flex items-center gap-2 mb-2">
                  <span class="text-[10px] font-bold tracking-widest bg-white/20 px-2 py-0.5 rounded">
                    <i class="fa-solid fa-robot mr-1"></i> AI 채점 서술형
                  </span>
                  {lastEssay && (
                    <span class={`text-[10px] font-bold px-2 py-0.5 rounded ${(lastEssay.ai_score || 0) >= (essayQuestion.passing_score || 70) ? 'bg-green-400/30 text-green-100' : 'bg-red-400/30 text-red-100'}`}>
                      이전 응시: {lastEssay.ai_score ?? '-'}점
                    </span>
                  )}
                </div>
                <h2 class="text-xl font-black">{essayQuestion.title}</h2>
                <p class="text-sm text-white/90 mt-1">{essayQuestion.prompt}</p>
              </div>
              <div class="p-5">
                {user ? (
                  <form id="essay-form" data-question-id={essayQuestion.id} data-min={essayQuestion.min_chars} data-max={essayQuestion.max_chars} class="space-y-3">
                    <div>
                      <label class="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">내 답안</label>
                      <textarea id="essay-answer" rows={8}
                        class="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary text-sm leading-relaxed"
                        placeholder={`최소 ${essayQuestion.min_chars}자 이상 작성해 주세요.`}></textarea>
                      <div class="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-1">
                        <span>루브릭 기반 AI 채점 · 합격 {essayQuestion.passing_score}점</span>
                        <span><span id="essay-char-count">0</span> / {essayQuestion.max_chars}자</span>
                      </div>
                    </div>
                    <button type="submit" id="essay-submit-btn" class="w-full py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-black rounded-lg">
                      <i class="fa-solid fa-paper-plane mr-2"></i> AI 채점 요청
                    </button>
                  </form>
                ) : (
                  <div class="p-6 text-center bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                    <p class="text-sm text-slate-600 dark:text-slate-400 mb-3">서술형 문제는 로그인 후 작성·제출할 수 있습니다.</p>
                    <a href="/login" class="inline-block px-6 py-2 bg-primary text-white font-bold rounded-lg">로그인</a>
                  </div>
                )}
                <div id="essay-result" class="hidden mt-4"></div>
              </div>
            </div>
          )}

          {/* 퀴즈 진입 */}
          {quiz && (
            <div class="bg-gradient-to-br from-primary to-secondary text-white rounded-2xl p-6">
              <div class="flex items-start justify-between gap-4 flex-wrap">
                <div class="flex-1">
                  <div class="text-xs font-bold tracking-widest text-white/60 mb-1">CHAPTER QUIZ</div>
                  <h2 class="text-xl font-black mb-2">{quiz.title}</h2>
                  <p class="text-sm text-white/80 mb-3">{quiz.description}</p>
                  <div class="flex flex-wrap gap-3 text-xs text-white/80">
                    <span><i class="fa-regular fa-clock mr-1"></i> {quiz.time_limit_minutes}분</span>
                    <span><i class="fa-solid fa-trophy mr-1"></i> 합격 {quiz.passing_score}점</span>
                  </div>
                </div>
                <div class="text-right">
                  {quizAttempt ? (
                    <div>
                      <div class={`text-4xl font-black mb-1 ${quizAttempt.passed ? 'text-yellow-300' : 'text-red-300'}`}>
                        {quizAttempt.percentage}%
                      </div>
                      <div class="text-xs text-white/70">최근 응시</div>
                    </div>
                  ) : null}
                  <a href={`/learn/quiz/${quiz.id}`} class="mt-3 inline-block px-6 py-3 bg-white dark:bg-slate-900 text-primary font-black rounded-lg hover:bg-yellow-300">
                    {quizAttempt ? '재도전' : '퀴즈 응시'} →
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* 이전/다음 챕터 네비게이션 */}
          <div class="flex gap-3">
            {prevChapter ? (
              <a href={`/learn/chapter/${prevChapter.id}`} class="flex-1 p-4 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-800 group">
                <div class="text-xs text-slate-500 dark:text-slate-400 mb-1"><i class="fa-solid fa-arrow-left mr-1"></i> 이전 챕터</div>
                <div class="font-bold text-dark-text dark:text-slate-100 truncate group-hover:text-primary">제{prevChapter.chapter_num}장. {prevChapter.title}</div>
              </a>
            ) : <div class="flex-1"></div>}
            {nextChapter ? (
              <a href={`/learn/chapter/${nextChapter.id}`} class="flex-1 p-4 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-800 text-right group">
                <div class="text-xs text-slate-500 dark:text-slate-400 mb-1">다음 챕터 <i class="fa-solid fa-arrow-right ml-1"></i></div>
                <div class="font-bold text-dark-text dark:text-slate-100 truncate group-hover:text-primary">제{nextChapter.chapter_num}장. {nextChapter.title}</div>
              </a>
            ) : <div class="flex-1"></div>}
          </div>
        </div>

        {/* 사이드바 */}
        <aside class="lg:col-span-1 space-y-4">
          {/* 진도 */}
          {user && (
            <div class="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 sticky top-20">
              <h3 class="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">내 진도</h3>
              <div class="text-center mb-3">
                <div class="text-4xl font-black" style={`color:${chapter.module_color}`}>
                  {progress?.progress_percent || 0}%
                </div>
                <div class="text-xs text-slate-500 dark:text-slate-400">
                  {progress?.status === 'completed' ? '완료' : progress?.status === 'in_progress' ? '학습 중' : '시작 전'}
                </div>
              </div>
              <div class="bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden mb-4">
                <div class="h-full transition-all" style={`width:${progress?.progress_percent || 0}%; background:${chapter.module_color}`}></div>
              </div>
              <div class="space-y-2 text-xs">
                {(lessons.results as any[]).map((l: any, i: number) => (
                  <a href={`#lesson-${l.id}`} class="flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:text-primary">
                    <span class="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[10px] font-bold">{i+1}</span>
                    <span class="truncate flex-1">{l.title}</span>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* AI 학습 도우미 */}
          {user && (
            <div class="bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 rounded-2xl p-5 text-white relative overflow-hidden">
              <div class="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
              <div class="relative">
                <h3 class="text-xs font-black uppercase tracking-wider mb-2 flex items-center gap-1">
                  <i class="fa-solid fa-wand-magic-sparkles"></i> AI 학습 도우미
                </h3>
                <p class="text-xs text-white/85 mb-3">이 챕터 내용에 대해 무엇이든 물어보세요.</p>
                <button type="button" id="open-chatbot-btn"
                  class="w-full px-4 py-2 bg-white/95 hover:bg-white text-purple-700 text-sm font-black rounded-lg shadow">
                  <i class="fa-solid fa-comments mr-1"></i> AI 챗봇 열기
                </button>
              </div>
            </div>
          )}

          {/* 챕터 Q&A 링크 */}
          <div class="bg-accent dark:bg-primary-900/30 rounded-2xl p-5">
            <h3 class="text-xs font-black text-primary uppercase tracking-wider mb-3">
              <i class="fa-solid fa-comments mr-1"></i> 챕터 Q&A
            </h3>
            <p class="text-xs text-slate-600 dark:text-slate-400 mb-3">이 챕터에 대해 질문이 있나요?</p>
            <a href={`/community?chapter=${chapter.id}`} class="block text-center px-4 py-2 bg-primary text-white text-sm font-bold rounded-lg hover:bg-secondary">
              질문/토론 보기
            </a>
          </div>

          {/* Colab 바로가기 */}
          {chapter.colab_url && (
            <a href={chapter.colab_url} target="_blank" class="block bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 hover:shadow-lg transition">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-lg bg-[#F9AB00] text-white flex items-center justify-center">
                  <i class="fa-brands fa-google text-lg"></i>
                </div>
                <div>
                  <div class="font-bold text-sm text-dark-text dark:text-slate-100">Colab 실습</div>
                  <div class="text-xs text-slate-500 dark:text-slate-400">클라우드에서 실행</div>
                </div>
              </div>
            </a>
          )}
        </aside>
      </div>

      {/* 비디오 플레이어 진도 추적 스크립트 */}
      <script src="/static/video-player.js" defer></script>

      {/* Pyodide 스크립트 */}
      <script src="https://cdn.jsdelivr.net/pyodide/v0.26.2/full/pyodide.js"></script>
      <script dangerouslySetInnerHTML={{ __html: `
        // 완료 처리
        async function markComplete() {
          const res = await fetch('/api/progress/complete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chapter_id: ${chapterId} })
          });
          if (res.ok) location.reload();
        }
        // 코드 복사
        function copyCode(id) {
          const el = document.getElementById('code-' + id);
          navigator.clipboard.writeText(el.textContent);
          alert('코드가 복사되었습니다.');
        }
        // Pyodide
        let pyodide = null;
        async function initPyodide() {
          pyodide = await loadPyodide();
          await pyodide.loadPackage(['numpy']);
          document.getElementById('run-btn').disabled = false;
          document.getElementById('run-label').textContent = '실행';
        }
        initPyodide();
        document.getElementById('run-btn').addEventListener('click', async () => {
          const code = document.getElementById('py-editor').value;
          const output = document.getElementById('py-output');
          output.textContent = '▶ 실행 중...';
          try {
            pyodide.setStdout({ batched: (s) => { output.textContent = s; } });
            let stdout = '';
            pyodide.setStdout({ batched: (s) => { stdout += s + '\\n'; }});
            await pyodide.runPythonAsync(code);
            output.textContent = stdout || '(출력 없음)';
          } catch (e) {
            output.textContent = '❌ 오류:\\n' + e.message;
          }
        });

        // 자동 진도 업데이트 (5초 후 "in_progress" 표시)
        ${user ? `
        setTimeout(() => {
          fetch('/api/progress/update', {
            method: 'POST',
            headers: {'Content-Type':'application/json'},
            body: JSON.stringify({ chapter_id: ${chapterId}, percent: Math.max(${progress?.progress_percent || 0}, 20) })
          });
        }, 5000);
        ` : ''}
      ` }} />

      {/* ============ AI 챗봇 모달 ============ */}
      {user && (
        <div id="chatbot-modal" class="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 hidden items-end md:items-center justify-center md:p-4">
          <div class="bg-white dark:bg-slate-900 rounded-t-2xl md:rounded-2xl shadow-2xl w-full md:max-w-2xl h-[80vh] md:h-[600px] flex flex-col">
            {/* 헤더 */}
            <div class="flex items-center justify-between px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white rounded-t-2xl">
              <div class="flex items-center gap-2">
                <div class="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                  <i class="fa-solid fa-robot"></i>
                </div>
                <div>
                  <div class="font-black text-sm">AI 학습 도우미</div>
                  <div class="text-xs text-white/80">제{chapter.chapter_num}장 · {chapter.title}</div>
                </div>
              </div>
              <button type="button" id="close-chatbot" class="w-8 h-8 rounded-lg hover:bg-white/20"><i class="fa-solid fa-xmark"></i></button>
            </div>
            {/* 메시지 영역 */}
            <div id="chatbot-messages" class="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50 dark:bg-slate-950">
              <div class="flex gap-2">
                <div class="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-pink-500 text-white flex items-center justify-center flex-shrink-0 text-xs">
                  <i class="fa-solid fa-robot"></i>
                </div>
                <div class="bg-white dark:bg-slate-800 rounded-2xl rounded-tl-none p-3 text-sm text-slate-700 dark:text-slate-300 max-w-[80%]">
                  안녕하세요! 제{chapter.chapter_num}장 <strong>"{chapter.title}"</strong>에 대해 궁금한 점을 물어보세요. 예: "이 챕터의 핵심 개념을 3줄로 요약해줘", "{chapter.title}와 관련된 대표 논문 추천해줘"
                </div>
              </div>
            </div>
            {/* 입력 */}
            <form id="chatbot-form" class="p-3 border-t border-slate-200 dark:border-slate-800 flex gap-2">
              <input type="text" id="chatbot-input" placeholder="무엇이든 물어보세요..." maxlength="2000" autocomplete="off"
                class="flex-1 px-4 py-2.5 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary text-sm" />
              <button type="submit" id="chatbot-send" class="px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-pink-600 hover:from-indigo-700 hover:to-pink-700 text-white font-bold rounded-full">
                <i class="fa-solid fa-paper-plane"></i>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ============ AI 기능 통합 스크립트 ============ */}
      <script dangerouslySetInnerHTML={{ __html: `
        (function(){
          const CHAPTER_ID = ${chapterId};
          const USER_LOGGED_IN = ${user ? 'true' : 'false'};

          // AI 상태 뱃지
          fetch('/api/ai/status').then(r => r.json()).then(s => {
            const el = document.getElementById('ai-status-badge');
            if (!el) return;
            if (s.enabled) {
              el.textContent = 'AI 활성';
              el.className = 'text-[10px] px-1.5 py-0.5 bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300 rounded font-bold';
            } else {
              el.textContent = '데모 모드';
              el.className = 'text-[10px] px-1.5 py-0.5 bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 rounded font-bold';
              el.title = 'OPENAI_API_KEY가 설정되지 않아 샘플 응답을 반환합니다.';
            }
          }).catch(() => {});

          // ===== AI 코드 리뷰 =====
          const reviewBtn = document.getElementById('ai-review-btn');
          if (reviewBtn && USER_LOGGED_IN) {
            reviewBtn.addEventListener('click', async () => {
              const code = document.getElementById('py-editor').value;
              const resultEl = document.getElementById('ai-review-result');
              if (!code || code.trim().length < 10) {
                alert('리뷰할 코드가 너무 짧습니다.'); return;
              }
              resultEl.classList.remove('hidden');
              resultEl.innerHTML = '<div class="text-xs text-slate-500 dark:text-slate-400"><i class="fa-solid fa-spinner fa-spin mr-1"></i> AI가 코드를 분석하는 중입니다... (약 5-15초)</div>';
              reviewBtn.disabled = true; reviewBtn.classList.add('opacity-50');
              try {
                const res = await fetch('/api/ai/code/review', {
                  method: 'POST', headers: {'Content-Type': 'application/json'},
                  body: JSON.stringify({ code_text: code, language: 'python', chapter_id: CHAPTER_ID })
                });
                const data = await res.json();
                if (!res.ok) {
                  resultEl.innerHTML = '<div class="text-sm text-red-600 dark:text-red-400"><i class="fa-solid fa-circle-exclamation mr-1"></i> ' + (data.error || '리뷰 요청 실패') + '</div>';
                } else {
                  renderCodeReview(resultEl, data);
                }
              } catch (e) {
                resultEl.innerHTML = '<div class="text-sm text-red-600">네트워크 오류: ' + e.message + '</div>';
              } finally {
                reviewBtn.disabled = false; reviewBtn.classList.remove('opacity-50');
              }
            });
          }

          function renderCodeReview(el, data) {
            const fb = data.feedback || {};
            const issues = (fb.issues || []).map(i => {
              const sev = i.severity === 'high' ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
                : i.severity === 'medium' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
              return '<li class="flex gap-2 text-xs"><span class="shrink-0 px-1.5 py-0.5 rounded font-bold ' + sev + '">' + i.severity + '</span><span>' + (i.line ? '(L' + i.line + ') ' : '') + escapeHtml(i.message) + '</span></li>';
            }).join('');
            const sugs = (fb.suggestions || []).map(s => '<li class="text-xs text-slate-700 dark:text-slate-300 flex gap-1"><i class="fa-solid fa-lightbulb text-amber-500 mt-0.5"></i><span>' + escapeHtml(s) + '</span></li>').join('');
            const praise = (fb.praise || []).map(p => '<li class="text-xs text-emerald-700 dark:text-emerald-300 flex gap-1"><i class="fa-solid fa-circle-check mt-0.5"></i><span>' + escapeHtml(p) + '</span></li>').join('');
            const stars = '⭐'.repeat(Math.max(1, Math.min(5, data.rating || 3))) + '☆'.repeat(5 - Math.max(1, Math.min(5, data.rating || 3)));
            el.innerHTML =
              '<div class="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800 text-sm">' +
                '<div class="flex items-center justify-between mb-2">' +
                  '<div class="font-bold text-slate-900 dark:text-slate-100"><i class="fa-solid fa-star text-amber-400 mr-1"></i>' + stars + '</div>' +
                  (data.ai && data.ai.demo ? '<span class="text-[10px] px-1.5 py-0.5 bg-amber-100 text-amber-700 rounded font-bold">데모</span>' : '') +
                '</div>' +
                '<div class="text-slate-700 dark:text-slate-300 mb-3">' + escapeHtml(fb.summary || '') + '</div>' +
                (praise ? '<div class="mb-2"><div class="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase mb-1">잘한 점</div><ul class="space-y-1">' + praise + '</ul></div>' : '') +
                (issues ? '<div class="mb-2"><div class="text-[10px] font-black text-red-600 dark:text-red-400 uppercase mb-1">문제점</div><ul class="space-y-1">' + issues + '</ul></div>' : '') +
                (sugs ? '<div class="mb-2"><div class="text-[10px] font-black text-amber-600 dark:text-amber-400 uppercase mb-1">개선 제안</div><ul class="space-y-1">' + sugs + '</ul></div>' : '') +
                (fb.improved_code ? '<details class="mt-3"><summary class="text-xs font-bold cursor-pointer text-primary hover:text-secondary">개선된 코드 보기 →</summary><pre class="mt-2 bg-slate-900 text-slate-100 p-3 rounded-lg overflow-x-auto text-xs font-mono">' + escapeHtml(fb.improved_code) + '</pre></details>' : '') +
              '</div>';
          }

          function escapeHtml(s) {
            return String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
          }

          // ===== 서술형 AI 채점 =====
          const essayForm = document.getElementById('essay-form');
          if (essayForm) {
            const ta = document.getElementById('essay-answer');
            const counter = document.getElementById('essay-char-count');
            const minLen = Number(essayForm.dataset.min) || 200;
            const maxLen = Number(essayForm.dataset.max) || 2000;
            ta.addEventListener('input', () => {
              counter.textContent = ta.value.length;
              counter.className = ta.value.length < minLen ? 'text-red-500' : (ta.value.length > maxLen ? 'text-red-500' : 'text-emerald-600');
            });
            essayForm.addEventListener('submit', async (e) => {
              e.preventDefault();
              const qid = Number(essayForm.dataset.questionId);
              const answer = ta.value.trim();
              const btn = document.getElementById('essay-submit-btn');
              const resultEl = document.getElementById('essay-result');
              if (answer.length < minLen) { alert('최소 ' + minLen + '자 이상 작성해 주세요.'); return; }
              btn.disabled = true;
              btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-2"></i> AI가 채점 중입니다... (10-20초)';
              resultEl.classList.add('hidden');
              try {
                const res = await fetch('/api/ai/essay/grade', {
                  method: 'POST', headers: {'Content-Type': 'application/json'},
                  body: JSON.stringify({ question_id: qid, answer_text: answer })
                });
                const data = await res.json();
                if (!res.ok) {
                  resultEl.innerHTML = '<div class="p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-700 dark:text-red-300"><i class="fa-solid fa-circle-exclamation mr-1"></i>' + (data.error || '채점 실패') + '</div>';
                } else {
                  renderEssayResult(resultEl, data);
                }
                resultEl.classList.remove('hidden');
                resultEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
              } catch (e) {
                resultEl.innerHTML = '<div class="p-4 bg-red-50 rounded-lg text-sm text-red-700">네트워크 오류: ' + e.message + '</div>';
                resultEl.classList.remove('hidden');
              } finally {
                btn.disabled = false;
                btn.innerHTML = '<i class="fa-solid fa-paper-plane mr-2"></i> AI 채점 요청';
              }
            });
          }

          function renderEssayResult(el, data) {
            const fb = data.feedback || {};
            const passed = data.passed;
            const rubricRows = Object.entries(fb.rubric || {}).map(([name, r]) =>
              '<tr class="border-b border-slate-100 dark:border-slate-800">' +
                '<td class="py-2 pr-2 font-bold text-slate-700 dark:text-slate-300">' + escapeHtml(name) + '</td>' +
                '<td class="py-2 pr-2 font-mono text-primary">' + (r.score || 0) + ' / ' + (r.max || 0) + '</td>' +
                '<td class="py-2 text-slate-600 dark:text-slate-400">' + escapeHtml(r.comment || '') + '</td>' +
              '</tr>').join('');
            const strengths = (fb.strengths || []).map(s => '<li class="text-xs text-emerald-700 dark:text-emerald-300 flex gap-1"><i class="fa-solid fa-plus mt-0.5"></i><span>' + escapeHtml(s) + '</span></li>').join('');
            const improvements = (fb.improvements || []).map(s => '<li class="text-xs text-amber-700 dark:text-amber-300 flex gap-1"><i class="fa-solid fa-arrow-up mt-0.5"></i><span>' + escapeHtml(s) + '</span></li>').join('');
            el.innerHTML =
              '<div class="bg-white dark:bg-slate-900 rounded-xl border-2 ' + (passed ? 'border-emerald-500' : 'border-amber-500') + ' overflow-hidden">' +
                '<div class="p-5 text-center ' + (passed ? 'bg-emerald-50 dark:bg-emerald-900/20' : 'bg-amber-50 dark:bg-amber-900/20') + '">' +
                  '<div class="text-5xl mb-2">' + (passed ? '🎉' : '💪') + '</div>' +
                  '<div class="text-4xl font-black ' + (passed ? 'text-emerald-600' : 'text-amber-600') + '">' + data.score + '<span class="text-lg">/100</span></div>' +
                  '<div class="text-sm font-bold mt-1 ' + (passed ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300') + '">' + (passed ? '합격! (기준 ' + data.passing_score + '점)' : '재도전 권장 (기준 ' + data.passing_score + '점)') + '</div>' +
                  (data.ai && data.ai.demo ? '<div class="mt-2 text-[10px] text-amber-600">※ 데모 모드 (OPENAI_API_KEY 미설정)</div>' : '') +
                '</div>' +
                '<div class="p-5 space-y-4">' +
                  (rubricRows ? '<div><div class="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">루브릭 평가</div>' +
                    '<table class="w-full text-xs"><tbody>' + rubricRows + '</tbody></table></div>' : '') +
                  (strengths ? '<div><div class="text-xs font-black text-emerald-600 dark:text-emerald-400 uppercase mb-2">강점</div><ul class="space-y-1">' + strengths + '</ul></div>' : '') +
                  (improvements ? '<div><div class="text-xs font-black text-amber-600 dark:text-amber-400 uppercase mb-2">개선점</div><ul class="space-y-1">' + improvements + '</ul></div>' : '') +
                  (fb.suggested_answer ? '<details class="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-3"><summary class="text-xs font-bold cursor-pointer text-primary">모범답안 / 핵심 포인트 보기 →</summary><div class="mt-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">' + escapeHtml(fb.suggested_answer) + '</div></details>' : '') +
                '</div>' +
              '</div>';
          }

          // ===== AI 챗봇 =====
          const chatModal = document.getElementById('chatbot-modal');
          const openBtn = document.getElementById('open-chatbot-btn');
          const closeBtn = document.getElementById('close-chatbot');
          const chatForm = document.getElementById('chatbot-form');
          const chatInput = document.getElementById('chatbot-input');
          const chatMsgs = document.getElementById('chatbot-messages');
          let chatSessionId = null;

          if (openBtn && chatModal) {
            openBtn.addEventListener('click', () => {
              chatModal.classList.remove('hidden');
              chatModal.classList.add('flex');
              chatInput?.focus();
            });
            closeBtn?.addEventListener('click', () => {
              chatModal.classList.add('hidden');
              chatModal.classList.remove('flex');
            });
            chatModal.addEventListener('click', (e) => {
              if (e.target === chatModal) {
                chatModal.classList.add('hidden');
                chatModal.classList.remove('flex');
              }
            });

            chatForm.addEventListener('submit', async (e) => {
              e.preventDefault();
              const msg = chatInput.value.trim();
              if (!msg) return;
              appendMsg('user', msg);
              chatInput.value = '';
              const thinkingEl = appendMsg('assistant', '<i class="fa-solid fa-spinner fa-spin"></i> 생각 중...');
              try {
                const res = await fetch('/api/ai/chat/message', {
                  method: 'POST', headers: {'Content-Type': 'application/json'},
                  body: JSON.stringify({ message: msg, session_id: chatSessionId, chapter_id: CHAPTER_ID })
                });
                const data = await res.json();
                thinkingEl.remove();
                if (!res.ok) {
                  appendMsg('assistant', '<span class="text-red-500">⚠ ' + (data.error || '오류') + '</span>');
                } else {
                  chatSessionId = data.session_id;
                  appendMsg('assistant', escapeHtml(data.reply).replace(/\\n/g, '<br>'));
                }
              } catch (err) {
                thinkingEl.remove();
                appendMsg('assistant', '<span class="text-red-500">네트워크 오류: ' + err.message + '</span>');
              }
            });
          }

          function appendMsg(role, html) {
            const wrap = document.createElement('div');
            wrap.className = 'flex gap-2 ' + (role === 'user' ? 'flex-row-reverse' : '');
            const avatar = role === 'user'
              ? '<div class="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center flex-shrink-0 text-xs"><i class="fa-solid fa-user"></i></div>'
              : '<div class="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-pink-500 text-white flex items-center justify-center flex-shrink-0 text-xs"><i class="fa-solid fa-robot"></i></div>';
            const bubble = role === 'user'
              ? '<div class="bg-primary text-white rounded-2xl rounded-tr-none p-3 text-sm max-w-[80%]">' + escapeHtml(html) + '</div>'
              : '<div class="bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-2xl rounded-tl-none p-3 text-sm max-w-[80%] leading-relaxed">' + html + '</div>';
            wrap.innerHTML = avatar + bubble;
            chatMsgs.appendChild(wrap);
            chatMsgs.scrollTop = chatMsgs.scrollHeight;
            return wrap;
          }
        })();
      `}} />

      <Footer />
    </>,
    { title: `제${chapter.chapter_num}장. ${chapter.title}` }
  )
})

// ============ 퀴즈 응시 페이지 ============
lmsRoutes.get('/quiz/:id', async (c) => {
  const user = c.get('user')
  if (!user) return c.redirect('/login')

  const quizId = parseInt(c.req.param('id'))
  const db = c.env.DB

  const quiz = await db.prepare(`
    SELECT q.*, ch.title AS chapter_title, ch.chapter_num, m.color AS module_color
    FROM quizzes q
    JOIN chapters ch ON ch.id = q.chapter_id
    JOIN modules m ON m.id = ch.module_id
    WHERE q.id = ?
  `).bind(quizId).first<any>()

  if (!quiz) return c.render(<div class="p-10 text-center">퀴즈를 찾을 수 없습니다.</div>)

  const questions = await db.prepare(`
    SELECT id, order_num, question, question_type, options, points
    FROM quiz_questions
    WHERE quiz_id = ?
    ORDER BY order_num
  `).bind(quizId).all()

  return c.render(
    <>
      <Header user={user} current="dashboard" />
      <div class="max-w-3xl mx-auto px-4 py-8">
        <a href={`/learn/chapter/${quiz.chapter_id}`} class="inline-flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400 hover:text-primary mb-4">
          <i class="fa-solid fa-arrow-left"></i> 챕터로 돌아가기
        </a>

        <div class="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 mb-6">
          <div class="text-xs font-bold tracking-widest mb-2" style={`color:${quiz.module_color}`}>
            제{quiz.chapter_num}장 퀴즈
          </div>
          <h1 class="text-2xl font-black text-dark-text dark:text-slate-100 mb-2">{quiz.title}</h1>
          <p class="text-sm text-slate-600 dark:text-slate-400 mb-4">{quiz.description}</p>
          <div class="flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-400 pt-4 border-t border-slate-100 dark:border-slate-800">
            <span><i class="fa-regular fa-clock text-primary mr-1"></i> 제한시간: {quiz.time_limit_minutes}분</span>
            <span><i class="fa-solid fa-trophy text-primary mr-1"></i> 합격 점수: {quiz.passing_score}점</span>
            <span><i class="fa-solid fa-list text-primary mr-1"></i> 문항 수: {(questions.results as any[]).length}개</span>
          </div>
        </div>

        <form id="quiz-form" class="space-y-4">
          <input type="hidden" name="quiz_id" value={quizId} />
          {(questions.results as any[]).map((q: any, idx: number) => {
            const opts = JSON.parse(q.options || '[]')
            return (
              <div class="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800">
                <div class="flex items-start gap-3 mb-4">
                  <div class="w-9 h-9 rounded-lg bg-primary text-white font-black flex items-center justify-center flex-shrink-0">
                    {idx + 1}
                  </div>
                  <div class="flex-1">
                    <div class="text-xs text-slate-400 dark:text-slate-500 mb-1">{q.points}점</div>
                    <div class="font-bold text-dark-text dark:text-slate-100">{q.question}</div>
                  </div>
                </div>
                <div class="space-y-2 ml-12">
                  {opts.map((opt: string, oi: number) => (
                    <label class="flex items-center gap-3 p-3 border border-slate-200 dark:border-slate-800 rounded-lg cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 has-[:checked]:bg-accent has-[:checked]:border-primary">
                      <input type="radio" name={`q_${q.id}`} value={String(oi)} class="text-primary" required />
                      <span class="text-sm"><span class="font-bold text-slate-400 dark:text-slate-500 mr-2">{['A','B','C','D','E'][oi]}</span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            )
          })}

          <button type="submit" class="w-full bg-primary hover:bg-secondary text-white font-black py-4 rounded-xl text-lg">
            답안 제출 <i class="fa-solid fa-paper-plane ml-2"></i>
          </button>
        </form>

        <div id="result" class="hidden mt-6"></div>
      </div>

      <script dangerouslySetInnerHTML={{ __html: `
        document.getElementById('quiz-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const form = e.target;
          const answers = {};
          form.querySelectorAll('input[name^="q_"]:checked').forEach(inp => {
            const qid = inp.name.substring(2);
            answers[qid] = inp.value;
          });
          const res = await fetch('/api/quiz/submit', {
            method: 'POST',
            headers: {'Content-Type':'application/json'},
            body: JSON.stringify({ quiz_id: ${quizId}, answers })
          });
          const data = await res.json();
          const resultDiv = document.getElementById('result');
          resultDiv.innerHTML = \`
            <div class="bg-white dark:bg-slate-900 rounded-2xl p-8 border-2 \${data.passed ? 'border-green-500' : 'border-red-500'} text-center">
              <div class="text-6xl mb-4">\${data.passed ? '🎉' : '💪'}</div>
              <div class="text-5xl font-black mb-2 \${data.passed ? 'text-brand-green' : 'text-red-500'}">\${data.percentage}점</div>
              <div class="text-lg font-bold mb-2">\${data.passed ? '합격!' : '불합격'}</div>
              <div class="text-sm text-slate-600 dark:text-slate-400 mb-6">\${data.score} / \${data.total_points} 점</div>
              <div class="flex gap-2 justify-center">
                <a href="/learn/chapter/${quiz.chapter_id}" class="px-5 py-2 bg-primary text-white rounded-lg font-bold">챕터로</a>
                <button onclick="location.reload()" class="px-5 py-2 bg-slate-200 dark:bg-slate-800 rounded-lg font-bold">다시 풀기</button>
              </div>
            </div>
          \`;
          resultDiv.classList.remove('hidden');
          form.style.display = 'none';
          resultDiv.scrollIntoView({behavior:'smooth'});
        });
      ` }} />
      <Footer />
    </>,
    { title: quiz.title }
  )
})
