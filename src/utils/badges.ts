/**
 * 배지 자동 수여 엔진
 *
 * 이벤트 발생 시(챕터 완료, 퀴즈 통과, 서술형 통과 등)
 * 조건을 평가해 해당하는 배지를 자동으로 지급한다.
 */

export type BadgeEvent =
  | { type: 'chapter_start'; chapterId: number }
  | { type: 'chapter_complete'; chapterId: number }
  | { type: 'quiz_pass'; chapterId: number; score: number; percentage: number }
  | { type: 'essay_pass'; chapterId: number; score: number }
  | { type: 'code_review'; chapterId: number; rating: number }
  | { type: 'community_post'; postId: number }
  | { type: 'self_study_module_complete'; moduleId: number }
  | { type: 'daily_challenge_solve'; challengeId: number }

export interface AwardedBadge {
  code: string
  name: string
  tier: string
  icon: string
  color: string
  points: number
}

interface Ctx {
  DB: D1Database
  userId: number
}

/**
 * 배지 수여 (이미 있으면 무시)
 */
async function awardBadge(
  ctx: Ctx,
  code: string,
  context: any = {}
): Promise<AwardedBadge | null> {
  const badge = await ctx.DB.prepare(
    `SELECT id, code, name, tier, icon, color, points FROM badges WHERE code = ? AND is_active = 1`
  )
    .bind(code)
    .first<any>()

  if (!badge) return null

  const result = await ctx.DB.prepare(
    `INSERT OR IGNORE INTO user_badges (user_id, badge_id, context_json, notified)
     VALUES (?, ?, ?, 0)`
  )
    .bind(ctx.userId, badge.id, JSON.stringify(context))
    .run()

  // 이미 가진 배지면 null 반환 (중복 알림 방지)
  if (result.meta.changes === 0) return null

  return {
    code: badge.code,
    name: badge.name,
    tier: badge.tier,
    icon: badge.icon,
    color: badge.color,
    points: badge.points,
  }
}

/**
 * 완료된 챕터 수를 조회
 */
async function getCompletedChapterCount(ctx: Ctx): Promise<number> {
  const row = await ctx.DB.prepare(
    `SELECT COUNT(*) AS cnt FROM progress
     WHERE user_id = ? AND progress_percent >= 100`
  )
    .bind(ctx.userId)
    .first<{ cnt: number }>()
  return row?.cnt || 0
}

/**
 * 통과한 서로 다른 챕터 퀴즈 수
 */
async function getPassedQuizCount(ctx: Ctx): Promise<number> {
  const row = await ctx.DB.prepare(
    `SELECT COUNT(DISTINCT qa.quiz_id) AS cnt
     FROM quiz_attempts qa
     JOIN quizzes q ON q.id = qa.quiz_id
     WHERE qa.user_id = ?
       AND qa.percentage >= q.passing_score`
  )
    .bind(ctx.userId)
    .first<{ cnt: number }>()
  return row?.cnt || 0
}

/**
 * 100점 만점 퀴즈 수
 */
async function getPerfectQuizCount(ctx: Ctx): Promise<number> {
  const row = await ctx.DB.prepare(
    `SELECT COUNT(DISTINCT quiz_id) AS cnt
     FROM quiz_attempts
     WHERE user_id = ? AND percentage >= 100`
  )
    .bind(ctx.userId)
    .first<{ cnt: number }>()
  return row?.cnt || 0
}

/**
 * 획득한 배지 카테고리 종류
 */
async function getOwnedCategories(ctx: Ctx): Promise<string[]> {
  const rows = await ctx.DB.prepare(
    `SELECT DISTINCT b.category FROM user_badges ub
     JOIN badges b ON b.id = ub.badge_id
     WHERE ub.user_id = ?`
  )
    .bind(ctx.userId)
    .all<{ category: string }>()
  return rows.results.map((r) => r.category)
}

/**
 * 배지 이벤트 평가 및 수여
 * @returns 새로 획득한 배지 목록
 */
export async function evaluateBadges(
  db: D1Database,
  userId: number,
  event: BadgeEvent
): Promise<AwardedBadge[]> {
  const ctx: Ctx = { DB: db, userId }
  const awarded: AwardedBadge[] = []

  try {
    switch (event.type) {
      case 'chapter_start': {
        const b = await awardBadge(ctx, 'first_step', event)
        if (b) awarded.push(b)
        break
      }

      case 'chapter_complete': {
        // 첫 챕터 완주
        const first = await awardBadge(ctx, 'first_chapter', event)
        if (first) awarded.push(first)

        const completedCount = await getCompletedChapterCount(ctx)

        // 절반의 영웅 (4개 완료)
        if (completedCount >= 4) {
          const b = await awardBadge(ctx, 'halfway_hero', { count: completedCount })
          if (b) awarded.push(b)
        }

        // 과정 수료 (8개 완료)
        if (completedCount >= 8) {
          const b = await awardBadge(ctx, 'course_complete', { count: completedCount })
          if (b) awarded.push(b)

          // 스피드 러너 체크 (첫 진행 이후 30일 이내)
          const firstProgress = await ctx.DB.prepare(
            `SELECT MIN(created_at) AS first_at FROM progress WHERE user_id = ?`
          )
            .bind(userId)
            .first<{ first_at: string | null }>()
          if (firstProgress?.first_at) {
            const days =
              (Date.now() - new Date(firstProgress.first_at).getTime()) / 86400000
            if (days <= 30) {
              const sb = await awardBadge(ctx, 'speed_runner', {
                days: Math.round(days),
              })
              if (sb) awarded.push(sb)
            }
          }
        }
        break
      }

      case 'quiz_pass': {
        // 퀴즈 입문자
        const novice = await awardBadge(ctx, 'quiz_novice', event)
        if (novice) awarded.push(novice)

        // 퍼펙트 스코어
        if (event.percentage >= 100) {
          const p = await awardBadge(ctx, 'perfect_score', event)
          if (p) awarded.push(p)

          const perfectCnt = await getPerfectQuizCount(ctx)
          if (perfectCnt >= 3) {
            const tp = await awardBadge(ctx, 'triple_perfect', { count: perfectCnt })
            if (tp) awarded.push(tp)
          }
        }

        // 퀴즈 마스터 (8개 모두 통과)
        const passedCnt = await getPassedQuizCount(ctx)
        if (passedCnt >= 8) {
          const m = await awardBadge(ctx, 'quiz_master', { count: passedCnt })
          if (m) awarded.push(m)
        }
        break
      }

      case 'essay_pass': {
        const w = await awardBadge(ctx, 'essay_writer', event)
        if (w) awarded.push(w)

        if (event.score >= 90) {
          const dt = await awardBadge(ctx, 'deep_thinker', event)
          if (dt) awarded.push(dt)
        }
        break
      }

      case 'code_review': {
        const cr = await awardBadge(ctx, 'code_reviewer', event)
        if (cr) awarded.push(cr)

        if (event.rating >= 5) {
          const cc = await awardBadge(ctx, 'clean_coder', event)
          if (cc) awarded.push(cc)
        }
        break
      }

      case 'community_post': {
        const ch = await awardBadge(ctx, 'community_helper', event)
        if (ch) awarded.push(ch)
        break
      }

      case 'self_study_module_complete': {
        // 자율학습 모듈 첫 완료 배지
        const b = await awardBadge(ctx, 'self_learner', event)
        if (b) awarded.push(b)

        // 5개 이상 모듈 완료 시 고급 배지
        const count = await ctx.DB.prepare(
          "SELECT COUNT(*) as c FROM study_progress WHERE user_id = ? AND status = 'completed'"
        ).bind(ctx.userId).first<any>()
        if ((count?.c || 0) >= 5) {
          const b2 = await awardBadge(ctx, 'self_study_master', { count: count.c })
          if (b2) awarded.push(b2)
        }
        break
      }

      case 'daily_challenge_solve': {
        const b = await awardBadge(ctx, 'daily_solver', event)
        if (b) awarded.push(b)

        // 5개 이상 챌린지 해결 시 고급 배지
        const count = await ctx.DB.prepare(
          "SELECT COUNT(DISTINCT challenge_id) as c FROM challenge_submissions WHERE user_id = ? AND is_correct = 1"
        ).bind(ctx.userId).first<any>()
        if ((count?.c || 0) >= 5) {
          const b2 = await awardBadge(ctx, 'challenge_champion', { count: count.c })
          if (b2) awarded.push(b2)
        }
        break
      }
    }

    // 올라운더 체크 (progress/quiz/essay/code 4개 카테고리 모두 배지 획득)
    const owned = await getOwnedCategories(ctx)
    const required = ['progress', 'quiz', 'essay', 'code']
    if (required.every((c) => owned.includes(c))) {
      const ar = await awardBadge(ctx, 'all_rounder', { categories: owned })
      if (ar) awarded.push(ar)
    }
  } catch (e) {
    console.error('[badges] evaluate error:', e)
  }

  return awarded
}

/**
 * 신규 회원 가입 시 early_bird 배지 부여 (베타 기간)
 */
export async function awardSignupBadges(
  db: D1Database,
  userId: number
): Promise<AwardedBadge[]> {
  const ctx: Ctx = { DB: db, userId }
  const awarded: AwardedBadge[] = []
  const b = await awardBadge(ctx, 'early_bird', { signup_at: new Date().toISOString() })
  if (b) awarded.push(b)
  return awarded
}

/**
 * 사용자의 모든 배지 조회
 */
export async function getUserBadges(db: D1Database, userId: number) {
  const rows = await db
    .prepare(
      `SELECT b.*, ub.awarded_at, ub.context_json
       FROM user_badges ub
       JOIN badges b ON b.id = ub.badge_id
       WHERE ub.user_id = ?
       ORDER BY ub.awarded_at DESC`
    )
    .bind(userId)
    .all()
  return rows.results
}

/**
 * 획득 가능한 전체 배지 카탈로그 (획득 여부 포함)
 */
export async function getBadgeCatalog(db: D1Database, userId: number) {
  const rows = await db
    .prepare(
      `SELECT b.*,
              ub.awarded_at,
              CASE WHEN ub.id IS NULL THEN 0 ELSE 1 END AS owned
       FROM badges b
       LEFT JOIN user_badges ub ON ub.badge_id = b.id AND ub.user_id = ?
       WHERE b.is_active = 1
       ORDER BY b.category, b.criteria_value`
    )
    .bind(userId)
    .all()
  return rows.results
}
