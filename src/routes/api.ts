import { Hono } from 'hono'
import { requireAuth } from '../utils/auth'
import type { Bindings, Variables } from '../types'

export const apiRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>()

// ============ 진도 업데이트 ============
apiRoutes.post('/progress/update', requireAuth, async (c) => {
  const user = c.get('user')!
  const { chapter_id, percent } = await c.req.json()

  const existing = await c.env.DB.prepare(`
    SELECT * FROM progress WHERE user_id = ? AND chapter_id = ? AND lesson_id IS NULL
  `).bind(user.id, chapter_id).first<any>()

  if (existing) {
    const newPercent = Math.max(existing.progress_percent, percent)
    const status = newPercent >= 100 ? 'completed' : 'in_progress'
    await c.env.DB.prepare(`
      UPDATE progress SET progress_percent = ?, status = ?, last_accessed = CURRENT_TIMESTAMP,
        completed_at = CASE WHEN ? = 'completed' AND completed_at IS NULL THEN CURRENT_TIMESTAMP ELSE completed_at END
      WHERE id = ?
    `).bind(newPercent, status, status, existing.id).run()
  } else {
    const status = percent >= 100 ? 'completed' : 'in_progress'
    await c.env.DB.prepare(`
      INSERT INTO progress (user_id, chapter_id, status, progress_percent, completed_at)
      VALUES (?, ?, ?, ?, ?)
    `).bind(user.id, chapter_id, status, percent, status === 'completed' ? new Date().toISOString() : null).run()
  }

  return c.json({ success: true })
})

// ============ 챕터 완료 ============
apiRoutes.post('/progress/complete', requireAuth, async (c) => {
  const user = c.get('user')!
  const { chapter_id } = await c.req.json()

  const existing = await c.env.DB.prepare(`
    SELECT id FROM progress WHERE user_id = ? AND chapter_id = ? AND lesson_id IS NULL
  `).bind(user.id, chapter_id).first<any>()

  if (existing) {
    await c.env.DB.prepare(`
      UPDATE progress SET progress_percent = 100, status = 'completed',
        completed_at = CURRENT_TIMESTAMP, last_accessed = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(existing.id).run()
  } else {
    await c.env.DB.prepare(`
      INSERT INTO progress (user_id, chapter_id, status, progress_percent, completed_at)
      VALUES (?, ?, 'completed', 100, CURRENT_TIMESTAMP)
    `).bind(user.id, chapter_id).run()
  }

  return c.json({ success: true })
})

// ============ 퀴즈 제출 ============
apiRoutes.post('/quiz/submit', requireAuth, async (c) => {
  const user = c.get('user')!
  const { quiz_id, answers } = await c.req.json()
  const db = c.env.DB

  const quiz = await db.prepare('SELECT * FROM quizzes WHERE id = ?').bind(quiz_id).first<any>()
  if (!quiz) return c.json({ error: 'Quiz not found' }, 404)

  const questions = await db.prepare('SELECT * FROM quiz_questions WHERE quiz_id = ?').bind(quiz_id).all()

  let score = 0
  let totalPoints = 0
  const details: any[] = []

  ;(questions.results as any[]).forEach((q: any) => {
    totalPoints += q.points
    const userAnswer = answers[String(q.id)]
    const correct = q.correct_answer
    const isCorrect = String(userAnswer) === String(correct)
    if (isCorrect) score += q.points
    details.push({ questionId: q.id, correct: isCorrect })
  })

  const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0
  const passed = percentage >= quiz.passing_score ? 1 : 0

  await db.prepare(`
    INSERT INTO quiz_attempts (user_id, quiz_id, score, total_points, percentage, passed, answers)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).bind(user.id, quiz_id, score, totalPoints, percentage, passed, JSON.stringify(answers)).run()

  // 퀴즈 통과 시 챕터 진도 100%로 업데이트
  if (passed) {
    const existing = await db.prepare(`
      SELECT id FROM progress WHERE user_id = ? AND chapter_id = ? AND lesson_id IS NULL
    `).bind(user.id, quiz.chapter_id).first<any>()

    if (existing) {
      await db.prepare(`
        UPDATE progress SET progress_percent = 100, status = 'completed',
          completed_at = CURRENT_TIMESTAMP WHERE id = ?
      `).bind(existing.id).run()
    } else {
      await db.prepare(`
        INSERT INTO progress (user_id, chapter_id, status, progress_percent, completed_at)
        VALUES (?, ?, 'completed', 100, CURRENT_TIMESTAMP)
      `).bind(user.id, quiz.chapter_id).run()
    }
  }

  return c.json({
    success: true,
    score,
    total_points: totalPoints,
    percentage,
    passed: !!passed,
    passing_score: quiz.passing_score,
    details,
  })
})

// ============ 챕터 조회 ============
apiRoutes.get('/chapters', async (c) => {
  const chapters = await c.env.DB.prepare(`
    SELECT ch.*, m.title AS module_title
    FROM chapters ch JOIN modules m ON m.id = ch.module_id
    ORDER BY ch.chapter_num
  `).all()
  return c.json(chapters.results)
})

// ============ 헬스체크 ============
apiRoutes.get('/health', async (c) => {
  try {
    await c.env.DB.prepare('SELECT 1').first()
    return c.json({ status: 'ok', time: new Date().toISOString() })
  } catch (e) {
    return c.json({ status: 'error', error: String(e) }, 500)
  }
})
