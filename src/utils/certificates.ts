/**
 * 수료증 (Certificate) 유틸리티
 *
 * - 검증 코드 생성
 * - 수료 요건 검사 및 발급
 * - 등급 계산
 */

/**
 * 랜덤 검증 코드 생성 (AIBIO-YYYY-XXXXXXXX 형식)
 */
export function generateVerificationCode(): string {
  const year = new Date().getFullYear()
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // 헷갈리는 문자 제외 (I, O, 0, 1)
  let code = ''
  // Web Crypto API (Cloudflare Workers 지원)
  const bytes = new Uint8Array(8)
  crypto.getRandomValues(bytes)
  for (let i = 0; i < 8; i++) {
    code += chars[bytes[i] % chars.length]
  }
  return `AIBIO-${year}-${code}`
}

/**
 * 점수에 따른 등급 계산
 */
export function calculateGrade(avgScore: number): string {
  if (avgScore >= 95) return 'A+'
  if (avgScore >= 90) return 'A'
  if (avgScore >= 85) return 'B+'
  if (avgScore >= 80) return 'B'
  if (avgScore >= 75) return 'C+'
  if (avgScore >= 70) return 'C'
  return 'P'
}

export interface EligibilityResult {
  eligible: boolean
  completedChapters: number
  totalChapters: number
  passedQuizzes: number
  totalQuizzes: number
  avgScore: number
  studyMinutes: number
  reasons: string[]
}

/**
 * 수료 요건 검사
 * 요건: 모든 챕터 완료 + 모든 퀴즈 통과
 */
export async function checkEligibility(
  db: D1Database,
  userId: number
): Promise<EligibilityResult> {
  const reasons: string[] = []

  // 전체 챕터 수
  const totalChapterRow = await db
    .prepare(`SELECT COUNT(*) AS cnt FROM chapters`)
    .first<{ cnt: number }>()
  const totalChapters = totalChapterRow?.cnt || 8

  // 완료한 챕터 수
  const completedRow = await db
    .prepare(
      `SELECT COUNT(*) AS cnt FROM progress
       WHERE user_id = ? AND progress_percent >= 100`
    )
    .bind(userId)
    .first<{ cnt: number }>()
  const completedChapters = completedRow?.cnt || 0

  // 전체 퀴즈 수
  const totalQuizRow = await db
    .prepare(`SELECT COUNT(*) AS cnt FROM quizzes`)
    .first<{ cnt: number }>()
  const totalQuizzes = totalQuizRow?.cnt || 0

  // 통과한 퀴즈 수 및 평균 점수
  const quizStatsRow = await db
    .prepare(
      `SELECT COUNT(DISTINCT qa.quiz_id) AS passed_cnt,
              AVG(best.percentage) AS avg_score
       FROM (
         SELECT quiz_id, MAX(percentage) AS percentage
         FROM quiz_attempts
         WHERE user_id = ?
         GROUP BY quiz_id
       ) best
       JOIN quizzes q ON q.id = best.quiz_id
       JOIN quiz_attempts qa ON qa.quiz_id = best.quiz_id AND qa.percentage = best.percentage AND qa.user_id = ?
       WHERE best.percentage >= q.passing_score`
    )
    .bind(userId, userId)
    .first<{ passed_cnt: number; avg_score: number | null }>()

  const passedQuizzes = quizStatsRow?.passed_cnt || 0
  const avgScore = Math.round(quizStatsRow?.avg_score || 0)

  // 학습 시간 (video_progress에서 합산)
  const studyRow = await db
    .prepare(
      `SELECT COALESCE(SUM(total_watched_seconds), 0) AS total_secs
       FROM video_progress WHERE user_id = ?`
    )
    .bind(userId)
    .first<{ total_secs: number }>()
  const studyMinutes = Math.round((studyRow?.total_secs || 0) / 60)

  // 요건 검사
  if (completedChapters < totalChapters) {
    reasons.push(
      `모든 챕터를 완료해야 합니다. (현재 ${completedChapters}/${totalChapters})`
    )
  }
  if (passedQuizzes < totalQuizzes) {
    reasons.push(`모든 퀴즈를 통과해야 합니다. (현재 ${passedQuizzes}/${totalQuizzes})`)
  }

  return {
    eligible: reasons.length === 0,
    completedChapters,
    totalChapters,
    passedQuizzes,
    totalQuizzes,
    avgScore,
    studyMinutes,
    reasons,
  }
}

/**
 * 수료증 발급 (이미 있으면 기존 반환)
 */
export async function issueCertificate(
  db: D1Database,
  userId: number
): Promise<{ ok: boolean; certificate?: any; reason?: string; eligibility?: EligibilityResult }> {
  // 기존 수료증 확인
  const existing = await db
    .prepare(
      `SELECT * FROM certificates WHERE user_id = ? AND revoked = 0 ORDER BY issued_at DESC LIMIT 1`
    )
    .bind(userId)
    .first<any>()
  if (existing) {
    return { ok: true, certificate: existing }
  }

  // 요건 검사
  const eligibility = await checkEligibility(db, userId)
  if (!eligibility.eligible) {
    return { ok: false, reason: '수료 요건 미충족', eligibility }
  }

  // 발급
  const code = generateVerificationCode()
  const grade = calculateGrade(eligibility.avgScore)

  const result = await db
    .prepare(
      `INSERT INTO certificates
       (user_id, verification_code, total_chapters, completed_chapters,
        total_score, total_study_minutes, grade)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      userId,
      code,
      eligibility.totalChapters,
      eligibility.completedChapters,
      eligibility.avgScore,
      eligibility.studyMinutes,
      grade
    )
    .run()

  const cert = await db
    .prepare(`SELECT * FROM certificates WHERE id = ?`)
    .bind(result.meta.last_row_id)
    .first()

  return { ok: true, certificate: cert, eligibility }
}

/**
 * 검증 코드로 수료증 조회 (공개 엔드포인트용)
 */
export async function verifyCertificate(
  db: D1Database,
  code: string
): Promise<any | null> {
  const cert = await db
    .prepare(
      `SELECT c.*, u.name AS user_name, u.affiliation
       FROM certificates c
       JOIN users u ON u.id = c.user_id
       WHERE c.verification_code = ? AND c.revoked = 0`
    )
    .bind(code)
    .first()

  if (!cert) return null
  return cert
}
