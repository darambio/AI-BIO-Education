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
  if (user) {
    videoProgress = await db.prepare(`
      SELECT current_seconds, max_seconds, completed, playback_speed
      FROM video_progress
      WHERE user_id = ? AND chapter_id = ? AND lesson_id IS NULL
    `).bind(user.id, chapterId).first<any>()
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
          </div>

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
