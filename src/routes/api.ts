import { Hono } from 'hono'
import { requireAuth } from '../utils/auth'
import { evaluateBadges } from '../utils/badges'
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

  // 배지 평가
  const newBadges = await evaluateBadges(c.env.DB, user.id, {
    type: 'chapter_complete',
    chapterId: chapter_id,
  })

  return c.json({ success: true, new_badges: newBadges })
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

  // 배지 평가 (통과 시)
  let newBadges: any[] = []
  if (passed) {
    newBadges = await evaluateBadges(db, user.id, {
      type: 'quiz_pass',
      chapterId: quiz.chapter_id,
      score,
      percentage,
    })
  }

  return c.json({
    success: true,
    score,
    total_points: totalPoints,
    percentage,
    passed: !!passed,
    passing_score: quiz.passing_score,
    details,
    new_badges: newBadges,
  })
})

// ============ 비디오 시청 진도 저장 ============
apiRoutes.post('/video/progress', requireAuth, async (c) => {
  const user = c.get('user')!
  try {
    const {
      chapter_id,
      lesson_id = null,
      current_seconds = 0,
      max_seconds = 0,
      duration_seconds = 0,
      playback_speed = 1.0,
      completed = 0,
    } = await c.req.json<any>()

    if (!chapter_id) return c.json({ error: 'chapter_id required' }, 400)

    const db = c.env.DB
    // UPSERT (SQLite)
    const existing = await db.prepare(`
      SELECT * FROM video_progress
      WHERE user_id = ? AND chapter_id = ? AND COALESCE(lesson_id, 0) = COALESCE(?, 0)
    `).bind(user.id, chapter_id, lesson_id).first<any>()

    if (existing) {
      const newMax = Math.max(existing.max_seconds || 0, max_seconds, current_seconds)
      const watchedDelta = Math.max(0, current_seconds - (existing.current_seconds || 0))
      const newTotal = (existing.total_watched_seconds || 0) + Math.min(watchedDelta, 30) // 세이프가드
      await db.prepare(`
        UPDATE video_progress SET
          current_seconds = ?,
          max_seconds = ?,
          total_watched_seconds = ?,
          completed = CASE WHEN ? = 1 THEN 1 ELSE completed END,
          playback_speed = ?,
          last_watched_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).bind(current_seconds, newMax, newTotal, completed, playback_speed, existing.id).run()
    } else {
      await db.prepare(`
        INSERT INTO video_progress
          (user_id, chapter_id, lesson_id, current_seconds, max_seconds, total_watched_seconds, completed, playback_speed)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(user.id, chapter_id, lesson_id, current_seconds, Math.max(max_seconds, current_seconds), 0, completed, playback_speed).run()
    }

    // 비디오 시청률 → 챕터 진도 자동 반영 (완료 시 최소 70%, 90%+ 시 100%)
    if (duration_seconds > 0) {
      const watchPct = Math.min(100, Math.floor((current_seconds / duration_seconds) * 100))
      const progressPct = completed === 1 ? 100 : Math.min(90, watchPct)

      const prog = await db.prepare(`
        SELECT * FROM progress WHERE user_id = ? AND chapter_id = ? AND lesson_id IS NULL
      `).bind(user.id, chapter_id).first<any>()

      if (prog) {
        const newPct = Math.max(prog.progress_percent || 0, progressPct)
        const status = newPct >= 100 ? 'completed' : 'in_progress'
        await db.prepare(`
          UPDATE progress SET progress_percent = ?, status = ?, last_accessed = CURRENT_TIMESTAMP,
            completed_at = CASE WHEN ? = 'completed' AND completed_at IS NULL THEN CURRENT_TIMESTAMP ELSE completed_at END
          WHERE id = ?
        `).bind(newPct, status, status, prog.id).run()
      } else {
        const status = progressPct >= 100 ? 'completed' : 'in_progress'
        await db.prepare(`
          INSERT INTO progress (user_id, chapter_id, status, progress_percent, completed_at)
          VALUES (?, ?, ?, ?, ?)
        `).bind(user.id, chapter_id, status, progressPct, status === 'completed' ? new Date().toISOString() : null).run()
      }
    }

    return c.json({ success: true })
  } catch (e) {
    return c.json({ error: String(e) }, 500)
  }
})

// ============ 비디오 이어보기 조회 ============
apiRoutes.get('/video/progress/:chapterId', requireAuth, async (c) => {
  const user = c.get('user')!
  const chapterId = parseInt(c.req.param('chapterId'))
  const row = await c.env.DB.prepare(`
    SELECT current_seconds, max_seconds, total_watched_seconds, completed, playback_speed, last_watched_at
    FROM video_progress
    WHERE user_id = ? AND chapter_id = ? AND lesson_id IS NULL
  `).bind(user.id, chapterId).first<any>()
  return c.json({ progress: row || null })
})

// ============ 관리자: 챕터 비디오 업데이트 ============
apiRoutes.put('/admin/chapters/:id/video', requireAuth, async (c) => {
  const user = c.get('user')!
  if (user.role !== 'admin' && user.role !== 'instructor') {
    return c.json({ error: 'forbidden' }, 403)
  }
  const id = parseInt(c.req.param('id'))
  const { video_provider, video_id, video_url, video_duration_seconds, thumbnail_url, captions_url, preview_seconds, colab_url } =
    await c.req.json<any>()

  await c.env.DB.prepare(`
    UPDATE chapters SET
      video_provider = COALESCE(?, video_provider),
      video_id = COALESCE(?, video_id),
      video_url = COALESCE(?, video_url),
      video_duration_seconds = COALESCE(?, video_duration_seconds),
      thumbnail_url = COALESCE(?, thumbnail_url),
      captions_url = COALESCE(?, captions_url),
      preview_seconds = COALESCE(?, preview_seconds),
      colab_url = COALESCE(?, colab_url)
    WHERE id = ?
  `).bind(
    video_provider ?? null,
    video_id ?? null,
    video_url ?? null,
    video_duration_seconds ?? null,
    thumbnail_url ?? null,
    captions_url ?? null,
    preview_seconds ?? null,
    colab_url ?? null,
    id,
  ).run()

  return c.json({ success: true })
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
