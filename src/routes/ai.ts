/**
 * AI Routes
 * - POST /ai/essay/grade         : 서술형 답안 제출 + AI 채점
 * - GET  /ai/essay/submissions/:qid : 내 제출 이력
 * - POST /ai/code/review         : 코드 AI 리뷰
 * - GET  /ai/code/reviews        : 내 코드 리뷰 이력
 * - POST /ai/chat/message        : 챗봇 메시지 (세션 자동 생성/재사용)
 * - GET  /ai/chat/sessions       : 내 세션 목록
 * - GET  /ai/chat/session/:id    : 세션 내 메시지 히스토리
 */

import { Hono } from 'hono'
import { requireAuth } from '../utils/auth'
import { chatCompletion, logAiUsage, checkAiQuota, type ChatMessage } from '../utils/openai'
import type { Bindings, Variables } from '../types'

export const aiRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>()

// ============================================================
// 1) 서술형 AI 채점
// ============================================================
aiRoutes.post('/essay/grade', requireAuth, async (c) => {
  const user = c.get('user')!
  const db = c.env.DB

  try {
    const { question_id, answer_text } = await c.req.json<{ question_id: number; answer_text: string }>()
    if (!question_id || !answer_text) {
      return c.json({ error: 'question_id와 answer_text가 필요합니다.' }, 400)
    }

    const question = await db
      .prepare(`SELECT * FROM essay_questions WHERE id = ?`)
      .bind(question_id)
      .first<any>()
    if (!question) return c.json({ error: '문항을 찾을 수 없습니다.' }, 404)

    const answerLen = answer_text.trim().length
    if (answerLen < (question.min_chars || 200)) {
      return c.json({ error: `최소 ${question.min_chars}자 이상 작성해 주세요. (현재 ${answerLen}자)` }, 400)
    }
    if (answerLen > (question.max_chars || 2000)) {
      return c.json({ error: `최대 ${question.max_chars}자까지 허용됩니다. (현재 ${answerLen}자)` }, 400)
    }

    // 할당량 체크
    const quota = await checkAiQuota(c.env, user.id)
    if (!quota.allowed) return c.json({ error: quota.reason }, 429)

    // 먼저 submission을 grading 상태로 생성
    const insertRes = await db
      .prepare(
        `INSERT INTO essay_submissions (user_id, question_id, answer_text, status) VALUES (?, ?, ?, 'grading')`
      )
      .bind(user.id, question_id, answer_text)
      .run()
    const submissionId = insertRes.meta.last_row_id as number

    // AI 채점
    const rubric = JSON.parse(question.rubric || '[]')
    const systemPrompt = `당신은 AI-BIO 융합 교육 과정의 엄정한 채점자입니다.
학습자의 서술형 답안을 아래 루브릭에 따라 정밀하게 평가하십시오.

**평가 원칙**
- 각 루브릭 항목별로 0~max 점 사이의 정수를 부여합니다.
- 총점은 100점 만점으로 자동 환산됩니다.
- 피드백은 한국어로 작성하되, 학습자가 즉시 실천할 수 있도록 구체적으로 작성합니다.
- 답변이 질문과 무관하거나 표절·AI 생성 의심이 있으면 score를 낮게 주고 improvements에 그 사유를 명시합니다.

**출력 형식 (JSON)**
{
  "score": <0-100 환산 총점>,
  "rubric": { "<항목명>": { "score": <int>, "max": <int>, "comment": "<1-2문장 평가>" }, ... },
  "strengths": ["<구체적 강점 2-3개>"],
  "improvements": ["<실천 가능한 개선점 2-3개>"],
  "suggested_answer": "<모범답안 or 핵심 포인트 요약, 4-6문장>"
}`

    const userPrompt = `# 문제 제목
${question.title}

# 문제
${question.prompt}

# 루브릭
${rubric.map((r: any) => `- ${r.criterion} (최대 ${r.max}점): ${r.description}`).join('\n')}

# 모범답안 (참고용)
${question.reference_answer || '(제공되지 않음)'}

# 학습자 답안 (${answerLen}자)
"""
${answer_text}
"""

위 루브릭에 따라 채점하고 JSON만 반환하세요.`

    let result
    try {
      result = await chatCompletion(
        c.env,
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        { temperature: 0.2, max_tokens: 1200, response_format: { type: 'json_object' } }
      )
    } catch (e: any) {
      await db
        .prepare(`UPDATE essay_submissions SET status = 'failed' WHERE id = ?`)
        .bind(submissionId)
        .run()
      await logAiUsage(db, {
        user_id: user.id,
        feature: 'essay_grading',
        model: c.env.OPENAI_MODEL || 'gpt-4o-mini',
        prompt_tokens: 0,
        completion_tokens: 0,
        total_tokens: 0,
        cost_usd: 0,
        context: `essay:${submissionId}`,
        success: false,
        error: String(e).slice(0, 500),
      })
      return c.json({ error: 'AI 채점 중 오류가 발생했습니다: ' + e.message }, 502)
    }

    // AI 응답 파싱
    let parsed: any
    try {
      parsed = JSON.parse(result.content)
    } catch {
      parsed = { score: 0, rubric: {}, strengths: [], improvements: ['AI 응답 파싱 실패'], suggested_answer: result.content }
    }

    const score = Math.max(0, Math.min(100, Math.round(Number(parsed.score) || 0)))
    const passed = score >= (question.passing_score || 70)

    await db
      .prepare(
        `UPDATE essay_submissions SET
          ai_score = ?, ai_feedback = ?, ai_model = ?,
          ai_tokens_used = ?, ai_cost_usd = ?,
          status = 'graded', graded_at = CURRENT_TIMESTAMP
         WHERE id = ?`
      )
      .bind(
        score,
        JSON.stringify(parsed),
        result.model,
        result.usage.total_tokens,
        result.usage.estimated_cost_usd,
        submissionId
      )
      .run()

    await logAiUsage(db, {
      user_id: user.id,
      feature: 'essay_grading',
      model: result.model,
      prompt_tokens: result.usage.prompt_tokens,
      completion_tokens: result.usage.completion_tokens,
      total_tokens: result.usage.total_tokens,
      cost_usd: result.usage.estimated_cost_usd,
      context: `essay:${submissionId}`,
      success: true,
    })

    // 챕터 진도 자동 반영 (통과 시)
    if (passed) {
      const existing = await db
        .prepare(`SELECT id, progress_percent FROM progress WHERE user_id = ? AND chapter_id = ? AND lesson_id IS NULL`)
        .bind(user.id, question.chapter_id)
        .first<any>()
      if (existing) {
        await db
          .prepare(
            `UPDATE progress SET progress_percent = MAX(progress_percent, 80), status = CASE WHEN progress_percent >= 100 THEN 'completed' ELSE 'in_progress' END, last_accessed = CURRENT_TIMESTAMP WHERE id = ?`
          )
          .bind(existing.id)
          .run()
      }
    }

    // 배지 평가 (서술형 통과)
    let newBadges: any[] = []
    if (passed) {
      const { evaluateBadges } = await import('../utils/badges')
      newBadges = await evaluateBadges(db, user.id, {
        type: 'essay_pass',
        chapterId: question.chapter_id,
        score,
      })
    }

    return c.json({
      success: true,
      submission_id: submissionId,
      score,
      passed,
      passing_score: question.passing_score,
      feedback: parsed,
      ai: { model: result.model, tokens: result.usage.total_tokens, cost: result.usage.estimated_cost_usd, demo: result.demo },
      new_badges: newBadges,
    })
  } catch (e: any) {
    return c.json({ error: String(e?.message || e) }, 500)
  }
})

aiRoutes.get('/essay/submissions/:qid', requireAuth, async (c) => {
  const user = c.get('user')!
  const qid = parseInt(c.req.param('qid'))
  const rows = await c.env.DB.prepare(
    `SELECT id, ai_score, ai_feedback, status, attempted_at, graded_at
     FROM essay_submissions WHERE user_id = ? AND question_id = ?
     ORDER BY attempted_at DESC LIMIT 10`
  )
    .bind(user.id, qid)
    .all()
  return c.json({ submissions: rows.results })
})

// ============================================================
// 2) AI 코드 리뷰
// ============================================================
aiRoutes.post('/code/review', requireAuth, async (c) => {
  const user = c.get('user')!
  const db = c.env.DB

  try {
    const { code_text, language = 'python', chapter_id = null, task_description = '' } = await c.req.json<any>()
    if (!code_text || code_text.trim().length < 10) {
      return c.json({ error: '리뷰할 코드가 너무 짧습니다. (최소 10자)' }, 400)
    }
    if (code_text.length > 8000) {
      return c.json({ error: '코드가 너무 깁니다. (최대 8000자)' }, 400)
    }

    const quota = await checkAiQuota(c.env, user.id)
    if (!quota.allowed) return c.json({ error: quota.reason }, 429)

    const insertRes = await db
      .prepare(
        `INSERT INTO code_reviews (user_id, chapter_id, language, code_text, task_description, status)
         VALUES (?, ?, ?, ?, ?, 'reviewing')`
      )
      .bind(user.id, chapter_id, language, code_text, task_description)
      .run()
    const reviewId = insertRes.meta.last_row_id as number

    const systemPrompt = `당신은 AI-BIO 융합 교육의 시니어 파이썬·바이오 데이터 분석 멘토입니다.
학습자의 코드를 리뷰하고 친절하고 구체적인 피드백을 제공합니다.

**리뷰 기준**
1. 정확성: 의도를 올바르게 구현했는가
2. 가독성: 변수명·들여쓰기·주석
3. 효율성: 불필요한 반복·벡터화 기회
4. 바이오 데이터 관점: 안전한 전처리, 재현성, 타입 처리

**출력 (JSON만)**
{
  "summary": "<2-3문장 전체 평가>",
  "rating": <1-5 정수>,
  "issues": [{ "severity": "high|medium|low", "line": <선택적 번호>, "message": "<문제>" }],
  "suggestions": ["<구체적 개선 제안 2-4개>"],
  "improved_code": "<개선된 전체 코드, 언어는 그대로 유지>",
  "praise": ["<잘한 점 1-2개>"]
}`

    const userPrompt = `# 언어
${language}

# 과제 설명 (학습자 입력)
${task_description || '(없음)'}

# 학습자 코드
\`\`\`${language}
${code_text}
\`\`\`

위 코드를 리뷰하고 JSON만 반환하세요.`

    let result
    try {
      result = await chatCompletion(
        c.env,
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        { temperature: 0.3, max_tokens: 1800, response_format: { type: 'json_object' } }
      )
    } catch (e: any) {
      await db.prepare(`UPDATE code_reviews SET status = 'failed' WHERE id = ?`).bind(reviewId).run()
      return c.json({ error: 'AI 리뷰 오류: ' + e.message }, 502)
    }

    let parsed: any
    try {
      parsed = JSON.parse(result.content)
    } catch {
      parsed = { summary: result.content, rating: 3, issues: [], suggestions: [], improved_code: '', praise: [] }
    }

    const rating = Math.max(1, Math.min(5, Math.round(Number(parsed.rating) || 3)))

    await db
      .prepare(
        `UPDATE code_reviews SET
          ai_feedback = ?, ai_rating = ?, ai_model = ?,
          ai_tokens_used = ?, ai_cost_usd = ?,
          status = 'reviewed', reviewed_at = CURRENT_TIMESTAMP
         WHERE id = ?`
      )
      .bind(JSON.stringify(parsed), rating, result.model, result.usage.total_tokens, result.usage.estimated_cost_usd, reviewId)
      .run()

    await logAiUsage(db, {
      user_id: user.id,
      feature: 'code_review',
      model: result.model,
      prompt_tokens: result.usage.prompt_tokens,
      completion_tokens: result.usage.completion_tokens,
      total_tokens: result.usage.total_tokens,
      cost_usd: result.usage.estimated_cost_usd,
      context: `code:${reviewId}`,
      success: true,
    })

    // 배지 평가 (코드 리뷰)
    const { evaluateBadges: evalCode } = await import('../utils/badges')
    const newBadges = await evalCode(db, user.id, {
      type: 'code_review',
      chapterId: chapter_id || 0,
      rating,
    })

    return c.json({
      success: true,
      review_id: reviewId,
      rating,
      feedback: parsed,
      ai: { model: result.model, tokens: result.usage.total_tokens, cost: result.usage.estimated_cost_usd, demo: result.demo },
      new_badges: newBadges,
    })
  } catch (e: any) {
    return c.json({ error: String(e?.message || e) }, 500)
  }
})

aiRoutes.get('/code/reviews', requireAuth, async (c) => {
  const user = c.get('user')!
  const rows = await c.env.DB.prepare(
    `SELECT id, chapter_id, language, ai_rating, status, created_at, reviewed_at
     FROM code_reviews WHERE user_id = ?
     ORDER BY created_at DESC LIMIT 20`
  )
    .bind(user.id)
    .all()
  return c.json({ reviews: rows.results })
})

aiRoutes.get('/code/review/:id', requireAuth, async (c) => {
  const user = c.get('user')!
  const id = parseInt(c.req.param('id'))
  const row = await c.env.DB.prepare(
    `SELECT * FROM code_reviews WHERE id = ? AND user_id = ?`
  )
    .bind(id, user.id)
    .first<any>()
  if (!row) return c.json({ error: 'Not found' }, 404)
  try {
    row.ai_feedback = row.ai_feedback ? JSON.parse(row.ai_feedback) : null
  } catch {}
  return c.json({ review: row })
})

// ============================================================
// 3) 챗봇
// ============================================================
aiRoutes.post('/chat/message', requireAuth, async (c) => {
  const user = c.get('user')!
  const db = c.env.DB

  try {
    const { message, session_id = null, chapter_id = null } = await c.req.json<any>()
    if (!message || message.trim().length === 0) return c.json({ error: '메시지가 비어있습니다.' }, 400)
    if (message.length > 2000) return c.json({ error: '메시지가 너무 깁니다. (최대 2000자)' }, 400)

    const quota = await checkAiQuota(c.env, user.id)
    if (!quota.allowed) return c.json({ error: quota.reason }, 429)

    // 세션 로드 or 생성
    let sessionId = session_id
    if (!sessionId) {
      const title = message.slice(0, 40).replace(/\s+/g, ' ')
      const res = await db
        .prepare(`INSERT INTO chat_sessions (user_id, chapter_id, title) VALUES (?, ?, ?)`)
        .bind(user.id, chapter_id, title)
        .run()
      sessionId = res.meta.last_row_id as number
    } else {
      // 세션 소유자 확인
      const s = await db
        .prepare(`SELECT id FROM chat_sessions WHERE id = ? AND user_id = ?`)
        .bind(sessionId, user.id)
        .first<any>()
      if (!s) return c.json({ error: '세션을 찾을 수 없습니다.' }, 404)
    }

    // 챕터 맥락
    let chapterContext = ''
    if (chapter_id) {
      const ch = await db
        .prepare(
          `SELECT ch.title, ch.subtitle, ch.description, ch.learning_objectives, m.title AS module_title
           FROM chapters ch JOIN modules m ON m.id = ch.module_id WHERE ch.id = ?`
        )
        .bind(chapter_id)
        .first<any>()
      if (ch) {
        const objs = JSON.parse(ch.learning_objectives || '[]')
        chapterContext = `\n\n# 현재 학습 맥락
- 모듈: ${ch.module_title}
- 챕터: ${ch.title} — ${ch.subtitle}
- 설명: ${ch.description}
- 학습 목표: ${objs.join(', ')}`
      }
    }

    // 사용자 메시지 저장
    await db
      .prepare(`INSERT INTO chat_messages (session_id, role, content) VALUES (?, 'user', ?)`)
      .bind(sessionId, message)
      .run()

    // 히스토리 최근 12개 로드 (토큰 예산)
    const history = await db
      .prepare(
        `SELECT role, content FROM chat_messages WHERE session_id = ? ORDER BY id DESC LIMIT 12`
      )
      .bind(sessionId)
      .all()
    const messages: ChatMessage[] = [
      {
        role: 'system',
        content: `당신은 AI-BIO 융합 교육 LMS의 학습 도우미 튜터입니다.
- 한국어로 친절하고 정확하게 답합니다.
- 바이오 전공자 대상이므로 비전공자도 이해할 수 있도록 용어를 풀어서 설명합니다.
- 답이 불확실하면 솔직하게 모른다고 하고, 학습자에게 신뢰할 수 있는 자료(NCBI, UniProt, 논문 등)를 참고하도록 안내합니다.
- 학습자가 부정행위(퀴즈 답안 대신 풀어달라는 요청 등)를 시도하면 정중히 거절하고, 원리 학습 방법을 제안합니다.${chapterContext}`,
      },
      ...((history.results as any[]).reverse().map((m: any) => ({ role: m.role, content: m.content })) as ChatMessage[]),
    ]

    let result
    try {
      result = await chatCompletion(c.env, messages, { temperature: 0.5, max_tokens: 800 })
    } catch (e: any) {
      return c.json({ error: 'AI 응답 오류: ' + e.message }, 502)
    }

    // 어시스턴트 메시지 저장
    await db
      .prepare(
        `INSERT INTO chat_messages (session_id, role, content, tokens, cost_usd) VALUES (?, 'assistant', ?, ?, ?)`
      )
      .bind(sessionId, result.content, result.usage.total_tokens, result.usage.estimated_cost_usd)
      .run()

    // 세션 통계 업데이트
    await db
      .prepare(
        `UPDATE chat_sessions SET
          message_count = message_count + 2,
          total_tokens = total_tokens + ?,
          total_cost_usd = total_cost_usd + ?,
          updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`
      )
      .bind(result.usage.total_tokens, result.usage.estimated_cost_usd, sessionId)
      .run()

    await logAiUsage(db, {
      user_id: user.id,
      feature: 'chatbot',
      model: result.model,
      prompt_tokens: result.usage.prompt_tokens,
      completion_tokens: result.usage.completion_tokens,
      total_tokens: result.usage.total_tokens,
      cost_usd: result.usage.estimated_cost_usd,
      context: `chat:${sessionId}`,
      success: true,
    })

    return c.json({
      success: true,
      session_id: sessionId,
      reply: result.content,
      ai: { model: result.model, tokens: result.usage.total_tokens, cost: result.usage.estimated_cost_usd, demo: result.demo },
    })
  } catch (e: any) {
    return c.json({ error: String(e?.message || e) }, 500)
  }
})

aiRoutes.get('/chat/sessions', requireAuth, async (c) => {
  const user = c.get('user')!
  const rows = await c.env.DB.prepare(
    `SELECT s.id, s.title, s.chapter_id, s.message_count, s.updated_at, ch.title AS chapter_title
     FROM chat_sessions s LEFT JOIN chapters ch ON ch.id = s.chapter_id
     WHERE s.user_id = ?
     ORDER BY s.updated_at DESC LIMIT 30`
  )
    .bind(user.id)
    .all()
  return c.json({ sessions: rows.results })
})

aiRoutes.get('/chat/session/:id', requireAuth, async (c) => {
  const user = c.get('user')!
  const sid = parseInt(c.req.param('id'))
  const session = await c.env.DB.prepare(
    `SELECT * FROM chat_sessions WHERE id = ? AND user_id = ?`
  )
    .bind(sid, user.id)
    .first<any>()
  if (!session) return c.json({ error: 'Not found' }, 404)
  const msgs = await c.env.DB.prepare(
    `SELECT role, content, created_at FROM chat_messages WHERE session_id = ? ORDER BY id`
  )
    .bind(sid)
    .all()
  return c.json({ session, messages: msgs.results })
})

aiRoutes.delete('/chat/session/:id', requireAuth, async (c) => {
  const user = c.get('user')!
  const sid = parseInt(c.req.param('id'))
  await c.env.DB.prepare(`DELETE FROM chat_sessions WHERE id = ? AND user_id = ?`).bind(sid, user.id).run()
  await c.env.DB.prepare(`DELETE FROM chat_messages WHERE session_id = ?`).bind(sid).run()
  return c.json({ success: true })
})

// ============================================================
// 4) AI 기능 상태 (API 키 설정 여부 등 공개 정보)
// ============================================================
aiRoutes.get('/status', async (c) => {
  const hasKey = !!(c.env.OPENAI_API_KEY && c.env.OPENAI_API_KEY.trim() !== '' && c.env.OPENAI_API_KEY !== 'demo')
  return c.json({
    enabled: hasKey,
    mode: hasKey ? 'live' : 'demo',
    model: c.env.OPENAI_MODEL || 'gpt-4o-mini',
  })
})
