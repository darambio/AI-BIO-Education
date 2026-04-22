/**
 * OpenAI API 클라이언트 (Cloudflare Workers / fetch 기반)
 * - Chat Completions API 호출 래퍼
 * - JSON 모드 지원
 * - 가격 추정 및 DB 로깅
 * - 데모 모드 (API 키 없을 때 스텁 응답)
 */

import type { Bindings } from '../types'

// gpt-4o-mini 기준 ($ / 1M tokens)
const PRICING: Record<string, { in: number; out: number }> = {
  'gpt-4o-mini': { in: 0.15, out: 0.60 },
  'gpt-4o': { in: 2.5, out: 10.0 },
  'gpt-4o-2024-08-06': { in: 2.5, out: 10.0 },
  'gpt-3.5-turbo': { in: 0.5, out: 1.5 },
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface ChatCompletionOptions {
  model?: string
  temperature?: number
  max_tokens?: number
  response_format?: { type: 'text' | 'json_object' }
  timeout_ms?: number
}

export interface ChatCompletionResult {
  content: string
  usage: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
    estimated_cost_usd: number
  }
  model: string
  finish_reason: string
  demo: boolean
}

/**
 * OpenAI Chat Completions 호출
 * - env.OPENAI_API_KEY가 없으면 데모 응답 반환
 */
export async function chatCompletion(
  env: Bindings,
  messages: ChatMessage[],
  options: ChatCompletionOptions = {}
): Promise<ChatCompletionResult> {
  const model = options.model || env.OPENAI_MODEL || 'gpt-4o-mini'
  const apiKey = env.OPENAI_API_KEY
  const baseUrl = env.OPENAI_BASE_URL || 'https://api.openai.com/v1'

  // ============ 데모 모드 ============
  if (!apiKey || apiKey.trim() === '' || apiKey === 'demo') {
    return demoResponse(messages, options.response_format?.type === 'json_object')
  }

  // ============ 실제 호출 ============
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), options.timeout_ms || 30_000)

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: options.temperature ?? 0.3,
        max_tokens: options.max_tokens ?? 1024,
        ...(options.response_format ? { response_format: options.response_format } : {}),
      }),
      signal: controller.signal,
    })

    clearTimeout(timeout)

    if (!res.ok) {
      const errText = await res.text()
      throw new Error(`OpenAI API error ${res.status}: ${errText.slice(0, 200)}`)
    }

    const data: any = await res.json()
    const choice = data.choices?.[0]
    const usage = data.usage || {}
    const price = PRICING[model] || PRICING['gpt-4o-mini']
    const cost = ((usage.prompt_tokens || 0) * price.in + (usage.completion_tokens || 0) * price.out) / 1_000_000

    return {
      content: choice?.message?.content || '',
      usage: {
        prompt_tokens: usage.prompt_tokens || 0,
        completion_tokens: usage.completion_tokens || 0,
        total_tokens: usage.total_tokens || 0,
        estimated_cost_usd: Number(cost.toFixed(6)),
      },
      model,
      finish_reason: choice?.finish_reason || 'stop',
      demo: false,
    }
  } catch (err: any) {
    clearTimeout(timeout)
    if (err.name === 'AbortError') {
      throw new Error('OpenAI API 호출 타임아웃 (30초)')
    }
    throw err
  }
}

/**
 * 데모 응답 (API 키 미설정 시)
 * - JSON 모드면 스키마 예시, 텍스트면 일반 안내 반환
 */
function demoResponse(messages: ChatMessage[], json: boolean): ChatCompletionResult {
  const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content || ''
  const topic = lastUser.slice(0, 60).replace(/\s+/g, ' ')

  let content: string
  if (json) {
    // 채점/피드백 기본 스켈레톤
    content = JSON.stringify(
      {
        score: 70,
        rubric: {
          accuracy: { score: 3, max: 5, comment: '핵심 개념 이해는 있으나 세부 근거가 부족합니다.' },
          completeness: { score: 3, max: 5, comment: '주요 요소를 다루었으나 누락된 내용이 있습니다.' },
          clarity: { score: 4, max: 5, comment: '문장이 명확하고 가독성이 좋습니다.' },
        },
        strengths: ['논리 전개가 깔끔합니다.', '용어 사용이 대체로 정확합니다.'],
        improvements: [
          '구체적인 예시(데이터·논문·사례)를 1가지 이상 추가해 보세요.',
          '정의 → 원리 → 예시 → 한계 순서로 구조화하면 더 좋습니다.',
        ],
        suggested_answer: '이 답변은 OpenAI API 키가 설정되지 않아 생성된 샘플 피드백입니다. 관리자가 환경변수 OPENAI_API_KEY를 설정하면 실제 AI 채점이 동작합니다.',
        demo: true,
      },
      null,
      2
    )
  } else {
    content = `(데모 모드) "${topic}..."에 대한 AI 응답 샘플입니다.\n\n관리자가 \`OPENAI_API_KEY\` 환경변수를 설정하면 실제 AI 응답으로 전환됩니다.`
  }

  return {
    content,
    usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0, estimated_cost_usd: 0 },
    model: 'demo',
    finish_reason: 'stop',
    demo: true,
  }
}

/**
 * 사용량 / 비용 로그를 D1에 기록
 */
export async function logAiUsage(
  db: D1Database,
  params: {
    user_id: number | null
    feature: 'essay_grading' | 'code_review' | 'chatbot' | 'other'
    model: string
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
    cost_usd: number
    context?: string
    success: boolean
    error?: string
  }
) {
  try {
    await db
      .prepare(
        `INSERT INTO ai_usage_log
          (user_id, feature, model, prompt_tokens, completion_tokens, total_tokens, cost_usd, context, success, error)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        params.user_id,
        params.feature,
        params.model,
        params.prompt_tokens,
        params.completion_tokens,
        params.total_tokens,
        params.cost_usd,
        params.context || null,
        params.success ? 1 : 0,
        params.error || null
      )
      .run()
  } catch (e) {
    console.error('logAiUsage failed:', e)
  }
}

/**
 * 사용자 / 전체 1일 AI 호출 한도 체크
 * 반환: { allowed: boolean, reason?: string }
 */
export async function checkAiQuota(
  env: Bindings,
  userId: number
): Promise<{ allowed: boolean; reason?: string; used_today?: number; user_limit?: number }> {
  const userLimit = Number(env.AI_USER_DAILY_LIMIT || '20')
  const dailyBudget = Number(env.AI_DAILY_BUDGET_USD || '5')

  const todayStart = new Date()
  todayStart.setUTCHours(0, 0, 0, 0)
  const iso = todayStart.toISOString()

  try {
    const userRow = await env.DB.prepare(
      `SELECT COUNT(*) AS cnt FROM ai_usage_log WHERE user_id = ? AND success = 1 AND created_at >= ?`
    )
      .bind(userId, iso)
      .first<{ cnt: number }>()

    const totalRow = await env.DB.prepare(
      `SELECT COALESCE(SUM(cost_usd), 0) AS total FROM ai_usage_log WHERE success = 1 AND created_at >= ?`
    )
      .bind(iso)
      .first<{ total: number }>()

    const usedToday = userRow?.cnt || 0
    const spentToday = totalRow?.total || 0

    if (usedToday >= userLimit) {
      return { allowed: false, reason: `1일 AI 사용 한도(${userLimit}회)에 도달했습니다.`, used_today: usedToday, user_limit: userLimit }
    }
    if (spentToday >= dailyBudget) {
      return { allowed: false, reason: '오늘 전체 AI 예산이 소진되었습니다. 내일 다시 시도해 주세요.', used_today: usedToday, user_limit: userLimit }
    }

    return { allowed: true, used_today: usedToday, user_limit: userLimit }
  } catch {
    // 테이블이 아직 없을 수 있음 — 허용
    return { allowed: true }
  }
}
