import { Hono } from 'hono'
import { requireAuth } from '../utils/auth'
import {
  checkEligibility,
  issueCertificate,
  verifyCertificate,
} from '../utils/certificates'
import { getUserBadges, getBadgeCatalog } from '../utils/badges'
import { Header, Footer } from '../components/layout'
import type { Bindings, Variables } from '../types'

export const certificateRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>()

// ============ API: 수료 요건 조회 ============
certificateRoutes.get('/api/eligibility', requireAuth, async (c) => {
  const user = c.get('user')!
  const eligibility = await checkEligibility(c.env.DB, user.id)

  // 기존 수료증 여부
  const existing = await c.env.DB.prepare(
    `SELECT verification_code, grade, issued_at FROM certificates
     WHERE user_id = ? AND revoked = 0 LIMIT 1`
  )
    .bind(user.id)
    .first()

  return c.json({ eligibility, certificate: existing })
})

// ============ API: 수료증 발급 요청 ============
certificateRoutes.post('/api/issue', requireAuth, async (c) => {
  const user = c.get('user')!
  const result = await issueCertificate(c.env.DB, user.id)
  if (!result.ok) {
    return c.json({ error: result.reason, eligibility: result.eligibility }, 400)
  }
  return c.json({ success: true, certificate: result.certificate })
})

// ============ API: 내 배지 조회 ============
certificateRoutes.get('/api/my-badges', requireAuth, async (c) => {
  const user = c.get('user')!
  const badges = await getUserBadges(c.env.DB, user.id)
  const catalog = await getBadgeCatalog(c.env.DB, user.id)
  return c.json({ badges, catalog })
})

// ============ 페이지: 내 수료증 ============
certificateRoutes.get('/my', requireAuth, async (c) => {
  const user = c.get('user')!
  const cert = await c.env.DB.prepare(
    `SELECT * FROM certificates WHERE user_id = ? AND revoked = 0 ORDER BY issued_at DESC LIMIT 1`
  )
    .bind(user.id)
    .first<any>()

  const eligibility = await checkEligibility(c.env.DB, user.id)

  return c.render(
    <>
      <Header user={user} />
      <main class="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50 dark:from-slate-950 dark:to-slate-900 py-12">
        <div class="container mx-auto px-4 max-w-4xl">
          <div class="mb-8">
            <h1 class="text-3xl md:text-4xl font-black text-slate-900 dark:text-white">
              <i class="fas fa-certificate text-indigo-600 mr-3"></i>
              수료증
            </h1>
            <p class="text-slate-600 dark:text-slate-400 mt-2">
              AI-BIO 융합 교육 과정 수료 현황 및 공식 수료증 발급
            </p>
          </div>

          {cert ? (
            <div class="space-y-6">
              {/* 수료증 미리보기 */}
              <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-xl overflow-hidden">
                <iframe
                  src={`/certificate/render/${cert.verification_code}`}
                  class="w-full border-0"
                  style="height: 600px;"
                  title="수료증"
                ></iframe>
              </div>

              <div class="flex flex-col md:flex-row gap-3">
                <a
                  href={`/certificate/render/${cert.verification_code}?print=1`}
                  target="_blank"
                  class="flex-1 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold text-center"
                >
                  <i class="fas fa-print mr-2"></i>
                  인쇄 / PDF 저장
                </a>
                <a
                  href={`/certificate/verify/${cert.verification_code}`}
                  target="_blank"
                  class="flex-1 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold text-center"
                >
                  <i class="fas fa-shield-alt mr-2"></i>
                  검증 페이지 보기
                </a>
                <button
                  id="share-btn"
                  data-code={cert.verification_code}
                  class="flex-1 px-6 py-3 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-white rounded-xl font-semibold"
                >
                  <i class="fas fa-share-alt mr-2"></i>
                  링크 복사
                </button>
              </div>

              <div class="bg-emerald-50 dark:bg-emerald-900/20 border-l-4 border-emerald-500 p-5 rounded-lg">
                <h3 class="font-bold text-emerald-900 dark:text-emerald-200">
                  <i class="fas fa-check-circle mr-2"></i>발급 완료
                </h3>
                <dl class="mt-3 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <dt class="text-slate-500 dark:text-slate-400">검증 코드</dt>
                    <dd class="font-mono font-bold text-slate-900 dark:text-white">{cert.verification_code}</dd>
                  </div>
                  <div>
                    <dt class="text-slate-500 dark:text-slate-400">등급</dt>
                    <dd class="font-bold text-indigo-600">{cert.grade}</dd>
                  </div>
                  <div>
                    <dt class="text-slate-500 dark:text-slate-400">평균 점수</dt>
                    <dd class="font-bold text-slate-900 dark:text-white">{cert.total_score}점</dd>
                  </div>
                  <div>
                    <dt class="text-slate-500 dark:text-slate-400">발급일</dt>
                    <dd class="font-bold text-slate-900 dark:text-white">
                      {new Date(cert.issued_at).toLocaleDateString('ko-KR')}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          ) : (
            <div class="space-y-6">
              {/* 진도 요약 */}
              <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-lg p-6">
                <h2 class="text-xl font-bold text-slate-900 dark:text-white mb-4">
                  <i class="fas fa-chart-line text-indigo-600 mr-2"></i>
                  수료 요건 충족 현황
                </h2>

                <div class="space-y-5">
                  {/* 챕터 완료 진행률 */}
                  <div>
                    <div class="flex justify-between items-center mb-2">
                      <span class="font-semibold text-slate-700 dark:text-slate-200">
                        챕터 완료
                      </span>
                      <span class="font-bold text-indigo-600">
                        {eligibility.completedChapters} / {eligibility.totalChapters}
                      </span>
                    </div>
                    <div class="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-3">
                      <div
                        class="bg-gradient-to-r from-indigo-500 to-purple-600 h-3 rounded-full transition-all"
                        style={`width: ${Math.round(
                          (eligibility.completedChapters / eligibility.totalChapters) * 100
                        )}%`}
                      ></div>
                    </div>
                  </div>

                  {/* 퀴즈 통과 진행률 */}
                  <div>
                    <div class="flex justify-between items-center mb-2">
                      <span class="font-semibold text-slate-700 dark:text-slate-200">
                        퀴즈 통과
                      </span>
                      <span class="font-bold text-emerald-600">
                        {eligibility.passedQuizzes} / {eligibility.totalQuizzes}
                      </span>
                    </div>
                    <div class="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-3">
                      <div
                        class="bg-gradient-to-r from-emerald-500 to-teal-600 h-3 rounded-full transition-all"
                        style={`width: ${
                          eligibility.totalQuizzes > 0
                            ? Math.round(
                                (eligibility.passedQuizzes / eligibility.totalQuizzes) * 100
                              )
                            : 0
                        }%`}
                      ></div>
                    </div>
                  </div>

                  {/* 요약 수치 */}
                  <div class="grid grid-cols-2 md:grid-cols-3 gap-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                    <div>
                      <div class="text-xs text-slate-500 dark:text-slate-400">평균 점수</div>
                      <div class="text-2xl font-bold text-slate-900 dark:text-white">
                        {eligibility.avgScore}
                        <span class="text-sm font-normal">점</span>
                      </div>
                    </div>
                    <div>
                      <div class="text-xs text-slate-500 dark:text-slate-400">학습 시간</div>
                      <div class="text-2xl font-bold text-slate-900 dark:text-white">
                        {Math.floor(eligibility.studyMinutes / 60)}
                        <span class="text-sm font-normal">시간</span>
                      </div>
                    </div>
                    <div>
                      <div class="text-xs text-slate-500 dark:text-slate-400">예상 등급</div>
                      <div class="text-2xl font-bold text-indigo-600">
                        {eligibility.avgScore >= 95
                          ? 'A+'
                          : eligibility.avgScore >= 90
                          ? 'A'
                          : eligibility.avgScore >= 85
                          ? 'B+'
                          : eligibility.avgScore >= 80
                          ? 'B'
                          : 'P'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 발급 버튼 / 안내 */}
              {eligibility.eligible ? (
                <div class="bg-gradient-to-br from-indigo-600 to-purple-700 text-white rounded-2xl p-8 text-center shadow-xl">
                  <i class="fas fa-award text-6xl text-yellow-300 mb-4"></i>
                  <h2 class="text-2xl font-black mb-2">수료 요건 충족!</h2>
                  <p class="text-indigo-100 mb-6">
                    AI-BIO 융합 교육 과정의 모든 요건을 완료했습니다. 지금 수료증을 발급받으세요.
                  </p>
                  <button
                    id="issue-cert-btn"
                    class="px-8 py-4 bg-white text-indigo-700 font-black text-lg rounded-xl hover:bg-indigo-50 transition"
                  >
                    <i class="fas fa-certificate mr-2"></i>
                    수료증 발급받기
                  </button>
                </div>
              ) : (
                <div class="bg-amber-50 dark:bg-amber-900/20 border-l-4 border-amber-500 p-5 rounded-lg">
                  <h3 class="font-bold text-amber-900 dark:text-amber-200 mb-2">
                    <i class="fas fa-hourglass-half mr-2"></i>
                    수료 요건 미충족
                  </h3>
                  <ul class="list-disc list-inside text-sm text-amber-800 dark:text-amber-300 space-y-1">
                    {eligibility.reasons.map((r) => (
                      <li>{r}</li>
                    ))}
                  </ul>
                  <a
                    href="/dashboard"
                    class="inline-block mt-4 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold rounded-lg"
                  >
                    학습 계속하기 <i class="fas fa-arrow-right ml-1"></i>
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
      <Footer />
      <script
        dangerouslySetInnerHTML={{
          __html: `
            document.getElementById('issue-cert-btn')?.addEventListener('click', async () => {
              const btn = document.getElementById('issue-cert-btn');
              btn.disabled = true;
              btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>발급 중...';
              try {
                const r = await fetch('/certificate/api/issue', { method: 'POST' });
                const data = await r.json();
                if (data.success) {
                  location.reload();
                } else {
                  alert(data.error || '발급 실패');
                  btn.disabled = false;
                  btn.innerHTML = '<i class="fas fa-certificate mr-2"></i>수료증 발급받기';
                }
              } catch (e) {
                alert('오류: ' + e.message);
                btn.disabled = false;
              }
            });

            document.getElementById('share-btn')?.addEventListener('click', (e) => {
              const code = e.currentTarget.dataset.code;
              const url = location.origin + '/certificate/verify/' + code;
              navigator.clipboard.writeText(url).then(() => {
                const btn = e.currentTarget;
                const orig = btn.innerHTML;
                btn.innerHTML = '<i class="fas fa-check mr-2"></i>복사됨!';
                setTimeout(() => { btn.innerHTML = orig; }, 2000);
              });
            });
          `,
        }}
      ></script>
    </>,
    { title: '내 수료증' }
  )
})

// ============ 페이지: 수료증 렌더링 (iframe용, 인쇄 가능) ============
certificateRoutes.get('/render/:code', async (c) => {
  const code = c.req.param('code')
  const cert = await verifyCertificate(c.env.DB, code)
  if (!cert) return c.text('Certificate not found', 404)

  const isPrint = c.req.query('print') === '1'
  const issuedDate = new Date(cert.issued_at).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  // QR 코드 URL (Google Charts API)
  const verifyUrl = `${new URL(c.req.url).origin}/certificate/verify/${cert.verification_code}`
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(
    verifyUrl
  )}`

  return c.html(`<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <title>수료증 - ${cert.user_name}</title>
  <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    @page { size: A4 landscape; margin: 0; }
    body {
      font-family: 'Noto Sans KR', 'Malgun Gothic', sans-serif;
      background: #f1f5f9;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      padding: 20px;
    }
    .certificate {
      width: 1000px;
      max-width: 100%;
      aspect-ratio: 1.414 / 1;
      background: white;
      position: relative;
      border: 15px double #4338ca;
      padding: 40px 60px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.15);
      background-image:
        radial-gradient(circle at 10% 10%, rgba(79,70,229,0.05) 0%, transparent 40%),
        radial-gradient(circle at 90% 90%, rgba(124,58,237,0.05) 0%, transparent 40%);
    }
    .cert-inner {
      border: 2px solid #818cf8;
      height: 100%;
      padding: 30px 50px;
      display: flex;
      flex-direction: column;
    }
    .cert-header {
      text-align: center;
      border-bottom: 2px solid #e0e7ff;
      padding-bottom: 15px;
      margin-bottom: 20px;
    }
    .cert-logo {
      font-size: 36px;
      color: #4338ca;
      margin-bottom: 5px;
    }
    .cert-issuer {
      font-size: 14px;
      color: #64748b;
      letter-spacing: 2px;
    }
    .cert-title {
      font-size: 48px;
      font-weight: 900;
      color: #1e1b4b;
      text-align: center;
      margin: 20px 0 10px;
      letter-spacing: 4px;
    }
    .cert-title-en {
      font-size: 14px;
      color: #6366f1;
      text-align: center;
      letter-spacing: 3px;
      margin-bottom: 30px;
    }
    .cert-body {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
      text-align: center;
    }
    .cert-recipient-label {
      font-size: 14px;
      color: #64748b;
      margin-bottom: 8px;
    }
    .cert-recipient {
      font-size: 42px;
      font-weight: 900;
      color: #312e81;
      margin-bottom: 6px;
      border-bottom: 3px solid #c7d2fe;
      display: inline-block;
      padding: 0 30px 5px;
    }
    .cert-affiliation {
      font-size: 13px;
      color: #64748b;
      margin-top: 8px;
      margin-bottom: 20px;
    }
    .cert-statement {
      font-size: 16px;
      line-height: 1.8;
      color: #334155;
      max-width: 700px;
      margin: 0 auto 20px;
    }
    .cert-course {
      font-weight: bold;
      color: #4338ca;
    }
    .cert-stats {
      display: flex;
      justify-content: center;
      gap: 40px;
      margin: 20px 0;
      padding: 15px 0;
      border-top: 1px solid #e0e7ff;
      border-bottom: 1px solid #e0e7ff;
    }
    .cert-stat {
      text-align: center;
    }
    .cert-stat-label {
      font-size: 11px;
      color: #64748b;
      letter-spacing: 1px;
    }
    .cert-stat-value {
      font-size: 24px;
      font-weight: bold;
      color: #1e1b4b;
    }
    .cert-grade { color: #4338ca; }
    .cert-footer {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      margin-top: 20px;
    }
    .cert-date {
      text-align: left;
    }
    .cert-date-label {
      font-size: 11px;
      color: #64748b;
    }
    .cert-date-value {
      font-size: 14px;
      font-weight: bold;
      color: #1e1b4b;
    }
    .cert-signature {
      text-align: center;
    }
    .cert-signature-img {
      font-family: 'Brush Script MT', cursive;
      font-size: 32px;
      color: #4338ca;
      border-bottom: 2px solid #1e1b4b;
      padding-bottom: 4px;
      min-width: 200px;
    }
    .cert-signature-label {
      font-size: 12px;
      color: #334155;
      margin-top: 6px;
      font-weight: bold;
    }
    .cert-qr {
      text-align: right;
    }
    .cert-qr img {
      width: 90px;
      height: 90px;
      border: 3px solid #e0e7ff;
      background: white;
    }
    .cert-code {
      font-family: monospace;
      font-size: 10px;
      color: #64748b;
      margin-top: 4px;
    }
    .cert-seal {
      position: absolute;
      top: 50px;
      right: 50px;
      width: 100px;
      height: 100px;
      border-radius: 50%;
      background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 10px;
      font-weight: bold;
      text-align: center;
      box-shadow: 0 4px 10px rgba(245,158,11,0.4);
      transform: rotate(-10deg);
      border: 4px double white;
    }
    @media print {
      body { background: white; padding: 0; }
      .certificate { box-shadow: none; margin: 0; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body ${isPrint ? 'onload="window.print()"' : ''}>
  <div class="certificate">
    <div class="cert-inner">
      <div class="cert-seal">
        <div>OFFICIAL<br>AI-BIO<br>${new Date(cert.issued_at).getFullYear()}</div>
      </div>

      <div class="cert-header">
        <div class="cert-logo"><i class="fas fa-dna"></i> <i class="fas fa-brain"></i></div>
        <div class="cert-issuer">${cert.issuer_name} · AI-BIO EDUCATION CENTER</div>
      </div>

      <h1 class="cert-title">수 료 증</h1>
      <div class="cert-title-en">CERTIFICATE OF COMPLETION</div>

      <div class="cert-body">
        <div class="cert-recipient-label">수여자 / THIS IS AWARDED TO</div>
        <div class="cert-recipient">${escapeHtml(cert.user_name)}</div>
        ${cert.affiliation ? `<div class="cert-affiliation">${escapeHtml(cert.affiliation)}</div>` : ''}

        <p class="cert-statement">
          귀하는 <span class="cert-course">${escapeHtml(cert.course_title)}</span>을(를)
          성실히 이수하고 모든 과정 평가를 통과하여
          그 수료를 증명하기 위해 이 증서를 수여합니다.
        </p>

        <div class="cert-stats">
          <div class="cert-stat">
            <div class="cert-stat-label">COMPLETED CHAPTERS</div>
            <div class="cert-stat-value">${cert.completed_chapters} / ${cert.total_chapters}</div>
          </div>
          <div class="cert-stat">
            <div class="cert-stat-label">AVERAGE SCORE</div>
            <div class="cert-stat-value">${cert.total_score}<span style="font-size:14px">점</span></div>
          </div>
          <div class="cert-stat">
            <div class="cert-stat-label">GRADE</div>
            <div class="cert-stat-value cert-grade">${cert.grade}</div>
          </div>
          <div class="cert-stat">
            <div class="cert-stat-label">STUDY HOURS</div>
            <div class="cert-stat-value">${Math.floor((cert.total_study_minutes || 0) / 60)}h</div>
          </div>
        </div>
      </div>

      <div class="cert-footer">
        <div class="cert-date">
          <div class="cert-date-label">ISSUED ON</div>
          <div class="cert-date-value">${issuedDate}</div>
        </div>
        <div class="cert-signature">
          <div class="cert-signature-img">${escapeHtml(cert.issuer_signature)}</div>
          <div class="cert-signature-label">${escapeHtml(cert.issuer_name)}</div>
        </div>
        <div class="cert-qr">
          <img src="${qrUrl}" alt="Verification QR">
          <div class="cert-code">${cert.verification_code}</div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`)
})

// ============ 페이지: 공개 검증 페이지 ============
certificateRoutes.get('/verify/:code', async (c) => {
  const code = c.req.param('code')
  const cert = await verifyCertificate(c.env.DB, code)

  // 검증 로그 기록
  if (cert) {
    const ip = c.req.header('CF-Connecting-IP') || c.req.header('X-Forwarded-For') || ''
    const ua = c.req.header('User-Agent') || ''
    try {
      await c.env.DB.prepare(
        `INSERT INTO certificate_verifications (certificate_id, verifier_ip, verifier_ua) VALUES (?, ?, ?)`
      )
        .bind(cert.id, ip.slice(0, 64), ua.slice(0, 255))
        .run()
    } catch (e) {
      console.error('verify log error:', e)
    }
  }

  const user = c.get('user')
  return c.render(
    <>
      <Header user={user} />
      <main class="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50 dark:from-slate-950 dark:to-slate-900 py-12">
        <div class="container mx-auto px-4 max-w-3xl">
          {cert ? (
            <div class="space-y-6">
              <div class="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl p-8 text-white shadow-xl">
                <div class="flex items-center gap-4 mb-4">
                  <div class="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
                    <i class="fas fa-shield-check text-4xl"></i>
                  </div>
                  <div>
                    <h1 class="text-2xl md:text-3xl font-black">유효한 수료증</h1>
                    <p class="text-emerald-100 text-sm">VERIFIED · AUTHENTIC CERTIFICATE</p>
                  </div>
                </div>
                <p class="text-emerald-50">
                  이 수료증은 AI-BIO 융합 교육원에서 공식 발급한 유효한 수료증입니다.
                </p>
              </div>

              <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-lg overflow-hidden">
                <div class="bg-indigo-600 text-white px-6 py-4">
                  <h2 class="text-lg font-bold">
                    <i class="fas fa-certificate mr-2"></i>
                    수료증 정보
                  </h2>
                </div>
                <dl class="divide-y divide-slate-200 dark:divide-slate-700">
                  <div class="px-6 py-4 flex justify-between">
                    <dt class="text-slate-500 dark:text-slate-400 font-medium">수여자</dt>
                    <dd class="text-slate-900 dark:text-white font-bold">{cert.user_name}</dd>
                  </div>
                  {cert.affiliation && (
                    <div class="px-6 py-4 flex justify-between">
                      <dt class="text-slate-500 dark:text-slate-400 font-medium">소속</dt>
                      <dd class="text-slate-900 dark:text-white">{cert.affiliation}</dd>
                    </div>
                  )}
                  <div class="px-6 py-4 flex justify-between">
                    <dt class="text-slate-500 dark:text-slate-400 font-medium">과정명</dt>
                    <dd class="text-slate-900 dark:text-white">{cert.course_title}</dd>
                  </div>
                  <div class="px-6 py-4 flex justify-between">
                    <dt class="text-slate-500 dark:text-slate-400 font-medium">이수 챕터</dt>
                    <dd class="text-slate-900 dark:text-white font-bold">
                      {cert.completed_chapters} / {cert.total_chapters}
                    </dd>
                  </div>
                  <div class="px-6 py-4 flex justify-between">
                    <dt class="text-slate-500 dark:text-slate-400 font-medium">평균 점수</dt>
                    <dd class="text-slate-900 dark:text-white font-bold">{cert.total_score}점</dd>
                  </div>
                  <div class="px-6 py-4 flex justify-between">
                    <dt class="text-slate-500 dark:text-slate-400 font-medium">등급</dt>
                    <dd class="text-2xl font-black text-indigo-600">{cert.grade}</dd>
                  </div>
                  <div class="px-6 py-4 flex justify-between">
                    <dt class="text-slate-500 dark:text-slate-400 font-medium">발급일</dt>
                    <dd class="text-slate-900 dark:text-white">
                      {new Date(cert.issued_at).toLocaleDateString('ko-KR')}
                    </dd>
                  </div>
                  <div class="px-6 py-4 flex justify-between">
                    <dt class="text-slate-500 dark:text-slate-400 font-medium">검증 코드</dt>
                    <dd class="font-mono font-bold text-indigo-600">{cert.verification_code}</dd>
                  </div>
                  <div class="px-6 py-4 flex justify-between">
                    <dt class="text-slate-500 dark:text-slate-400 font-medium">발급 기관</dt>
                    <dd class="text-slate-900 dark:text-white">{cert.issuer_name}</dd>
                  </div>
                </dl>
                <div class="px-6 py-4 bg-slate-50 dark:bg-slate-900">
                  <a
                    href={`/certificate/render/${cert.verification_code}`}
                    target="_blank"
                    class="inline-flex items-center px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg"
                  >
                    <i class="fas fa-eye mr-2"></i>
                    수료증 원본 보기
                  </a>
                </div>
              </div>

              <div class="bg-slate-100 dark:bg-slate-800 rounded-xl p-5 text-sm text-slate-600 dark:text-slate-400">
                <p>
                  <i class="fas fa-info-circle mr-2"></i>
                  이 페이지는 {cert.issuer_name}이(가) 운영하는 공식 검증 페이지입니다. 본 수료증의
                  진위는 언제든지{' '}
                  <code class="bg-white dark:bg-slate-700 px-2 py-0.5 rounded text-indigo-600">
                    /certificate/verify/{cert.verification_code}
                  </code>{' '}
                  URL로 확인할 수 있습니다.
                </p>
              </div>
            </div>
          ) : (
            <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-lg p-8 text-center">
              <div class="w-20 h-20 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-5">
                <i class="fas fa-times-circle text-5xl text-red-600"></i>
              </div>
              <h1 class="text-2xl font-black text-slate-900 dark:text-white mb-2">
                검증 실패
              </h1>
              <p class="text-slate-600 dark:text-slate-400 mb-6">
                입력하신 코드(<code class="font-mono font-bold">{code}</code>)에 해당하는
                유효한 수료증을 찾을 수 없습니다.
              </p>
              <div class="bg-amber-50 dark:bg-amber-900/20 border-l-4 border-amber-500 p-4 rounded text-left text-sm text-amber-800 dark:text-amber-300">
                <p class="font-bold mb-1">가능한 원인:</p>
                <ul class="list-disc list-inside space-y-1">
                  <li>검증 코드를 잘못 입력했습니다.</li>
                  <li>수료증이 취소/철회되었습니다.</li>
                  <li>위조된 수료증일 수 있습니다.</li>
                </ul>
              </div>
              <a
                href="/certificate/verify"
                class="inline-block mt-6 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg"
              >
                다른 코드 입력
              </a>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>,
    { title: cert ? `수료증 검증 - ${cert.user_name}` : '수료증 검증 실패' }
  )
})

// ============ 페이지: 검증 코드 입력 폼 ============
certificateRoutes.get('/verify', async (c) => {
  const user = c.get('user')
  return c.render(
    <>
      <Header user={user} />
      <main class="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50 dark:from-slate-950 dark:to-slate-900 py-12">
        <div class="container mx-auto px-4 max-w-xl">
          <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-lg p-8">
            <div class="text-center mb-6">
              <div class="w-16 h-16 bg-indigo-100 dark:bg-indigo-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <i class="fas fa-shield-alt text-3xl text-indigo-600"></i>
              </div>
              <h1 class="text-2xl font-black text-slate-900 dark:text-white">
                수료증 진위 확인
              </h1>
              <p class="text-slate-600 dark:text-slate-400 mt-2 text-sm">
                수료증에 기재된 검증 코드를 입력하세요.
              </p>
            </div>
            <form id="verify-form" class="space-y-4">
              <div>
                <label class="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  검증 코드
                </label>
                <input
                  type="text"
                  id="verify-code"
                  name="code"
                  placeholder="예: AIBIO-2026-AB3F7K9X"
                  class="w-full px-4 py-3 border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-lg font-mono uppercase focus:border-indigo-500 focus:outline-none"
                  required
                />
              </div>
              <button
                type="submit"
                class="w-full px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg"
              >
                <i class="fas fa-search mr-2"></i>
                검증하기
              </button>
            </form>
          </div>
        </div>
      </main>
      <Footer />
      <script
        dangerouslySetInnerHTML={{
          __html: `
            document.getElementById('verify-form').addEventListener('submit', (e) => {
              e.preventDefault();
              const code = document.getElementById('verify-code').value.trim().toUpperCase();
              if (code) location.href = '/certificate/verify/' + encodeURIComponent(code);
            });
          `,
        }}
      ></script>
    </>,
    { title: '수료증 진위 확인' }
  )
})

// HTML escape helper
function escapeHtml(s: string): string {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
