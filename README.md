# AI-BIO 융합 교육 LMS

## Project Overview
- **이름**: AI-BIO 융합 교육 LMS
- **목표**: 바이오 전공자를 위한 AI 융합 교육 플랫폼 (RFP-AIBIO-2026-001 기반)
- **주요 기능**: 챕터 기반 LMS, 자동 채점 퀴즈, Python 실습(Colab/Pyodide), 진도 관리, 커뮤니티, 관리자 대시보드

## URLs
- **Development (Sandbox)**: https://3000-i3assvcqdueddb74v8zwc-5185f4aa.sandbox.novita.ai
- **Production**: (Cloudflare Pages 배포 예정 — Phase 2)
- **Health Check**: `/api/health`

## 완료된 기능 (Phase 1)

### 🎨 UI/UX (v1.1 - 2026-04-22 업데이트)
- ✅ **Tailwind 빌드 방식** (CDN 런타임 컴파일 제거, production warning 해결)
- ✅ **디자인 시스템**: 색상 팔레트(primary/secondary/accent/brand), 타이포그래피, 컴포넌트(card/button/badge/form) 통일
- ✅ **다크 모드** 완전 지원 (시스템 설정 감지 + localStorage 저장 + 헤더 토글)
- ✅ **반응형 레이아웃**: 모바일 햄버거 메뉴, 아이콘 포함 모바일 네비게이션
- ✅ **히어로 섹션 리디자인**: gradient-hero + bg-grid-pattern + 애니메이션 배지 + 코드 프리뷰 카드
- ✅ **접근성**: focus-visible ring, aria-label, HTML lang 속성
- ✅ **애니메이션**: fade-in, stagger children, float, pulse-slow

### 📚 LMS 코어
- ✅ 챕터 기반 학습 (8개 샘플 챕터 시드)
- ✅ 챕터 뷰어 (이론/코드/실습/퀴즈 4-step)
- ✅ 학습 진도 추적 (챕터별 %)
- ✅ 자동 채점 퀴즈 (MCQ, 통과 기준 70%)
- ✅ 실습: Google Colab 딥링크 + 브라우저 내 Pyodide

### 👥 사용자 & 인증
- ✅ 회원가입/로그인 (SHA-256 해싱 + JWT HttpOnly 쿠키)
- ✅ 역할 기반(student/instructor/admin)
- ✅ 프로필 편집

### 📢 공개 페이지
- ✅ 랜딩 (히어로·통계·로드맵·특징·CTA)
- ✅ 커리큘럼 (`/curriculum`)
- ✅ 강사/멘토 (`/instructors`)
- ✅ FAQ (`/faq`)

### 💬 커뮤니티
- ✅ Q&A 게시판 (카테고리/댓글/좋아요)

### 🛠 관리자
- ✅ 관리자 대시보드 (사용자·수강·콘텐츠 통계)
- ✅ **비디오 CMS** (챕터별 비디오 제공자/ID/URL/썸네일/자막/Colab 링크 편집 모달)
- ✅ **AI 모니터링 대시보드** (`/admin/ai`) — 총 호출·토큰·비용, 기능별·일별·TOP10 사용자, 최근 20건 로그

### 🏆 배지 & 수료증 시스템 (v1.4 - 2026-04-22 업데이트)
- ✅ **배지 카탈로그 (16종, 6 카테고리)**: 진행도 / 퀴즈 / 서술형 / 코드 / 커뮤니티 / 특별
  - Tier: Bronze (5) · Silver (3) · Gold (4) · Platinum (3) · 특별 (1)
  - 대표 배지: 첫 챕터 완주, 절반의 영웅, 과정 수료(Gold), 스피드 러너(30일 내), 퀴즈 마스터, 퍼펙트 스코어, 트리플 퍼펙트, 딥 씽커, 클린 코더, 올라운더
- ✅ **자동 수여 엔진** (`src/utils/badges.ts`)
  - 챕터 완료·퀴즈 통과·서술형 통과·코드 리뷰·커뮤니티 포스트·회원가입 이벤트 훅
  - 연쇄 수여: 예) 8번째 챕터 완료 시 `first_chapter`·`halfway_hero`·`course_complete` 동시 수여
  - API 응답에 `new_badges[]`로 즉시 반환 → UI 토스트 노티 가능
- ✅ **배지 컬렉션 페이지** (`/dashboard/badges`): 카테고리별 그리드, 획득/미획득 구분, 포인트 합계
- ✅ **대시보드 배지 위젯**: 최근 6개 배지 + 진행률·수료증 CTA
- ✅ **수료증 (Certificate)**
  - 발급 요건: 전체 챕터 완료 + 전체 퀴즈 통과 (수동 "발급받기" 클릭 플로우)
  - 등급 자동 계산: A+ (95+), A (90+), B+ (85+), B (80+), C+ (75+), C (70+), P (통과)
  - 고유 검증 코드: `AIBIO-YYYY-XXXXXXXX` (Web Crypto 기반 8자)
- ✅ **A4 가로 수료증 렌더**: 이중 보더·공식 도장·QR 검증 코드·A+ 등급·서명
  - `/certificate/render/:code?print=1` → 자동 `window.print()` (PDF 저장 가능)
- ✅ **공개 검증 페이지** (`/certificate/verify/:code`): 진위 확인 + 검증 로그 기록
- ✅ **검증 코드 입력 폼** (`/certificate/verify`): QR 인식이 안 될 때 수동 입력
- ✅ **관리자 수료증·배지 관리** (`/admin/certificates`)
  - 통계 5종 (유효/취소/배지 총 지급/수여자 수/검증 수)
  - 수료증 목록 + 취소(revoke) 기능 (사유 기록)
  - 배지 수여 Top 10 유저 + 배지별 지급 횟수 차트

### 🎮 인터랙티브 자율학습 (v1.5 - 2026-04-22 업데이트)
- **4개 학습 트랙**: Python for Bio / ML 핵심 / 바이오 데이터베이스 / AI 응용 (AlphaFold·CRISPR)
- **9개 인터랙티브 모듈**: 읽기·코드 실행·빈칸 채우기·객관식·드래그 순서·학습 정리 6가지 블록 타입
- **Pyodide 브라우저 실행**: 설치 없이 브라우저에서 Python 코드 실행 (numpy·pandas 자동 로딩)
- **Python 플레이그라운드**: 6개 스니펫(GC content·역상보·시그모이드·k-means·pandas 등) 포함 자유 코딩 환경
- **40개 플래시카드 + SM-2 간격 반복**: Python/ML/Bio/AI-BIO 4개 카테고리, 4단계 평가(다시/어려움/좋음/쉬움)로 개인별 복습 주기 자동 계산
- **7개 데일리 챌린지**: GC content·역상보·평균·상위 N개·FASTA·분류 정확도·코돈 번역 난이도별 문제, 힌트+예시 해답 제공
- **학습 스트릭**: 연속 학습 일수 자동 추적, 최장 기록/총 학습일 관리
- **배지 자동 수여**: 자율학습 모듈 완료(`self_learner` bronze → `self_study_master` gold), 데일리 챌린지(`daily_solver` bronze → `challenge_champion` platinum)
- **진행률 sticky bar**: 모듈 학습 중 실시간 진행률 표시, 블록별 완료 체크

### 🤖 AI 기능 통합 (v1.3 - 2026-04-22 업데이트)
- ✅ **OpenAI Chat Completions 클라이언트** (Cloudflare Workers fetch 기반, SDK 불필요)
  - 기본 모델 `gpt-4o-mini` (환경변수로 변경 가능), JSON 응답 모드, 30초 타임아웃
  - API 키 미설정 시 자동 **DEMO 모드** (샘플 응답 반환, 개발 중에도 UI 테스트 가능)
- ✅ **서술형 AI 채점** (`/api/ai/essay/grade`)
  - 8개 챕터 기본 서술형 문항 시드, 루브릭 기반 100점 환산 채점
  - 강점·개선점·모범답안 자동 생성, 통과 시 챕터 진도 80% 자동 반영
- ✅ **AI 코드 리뷰** (`/api/ai/code/review`)
  - Pyodide 편집기 하단 "AI 리뷰 받기" 버튼으로 제출
  - 별점(1-5) + 심각도별 이슈 리스트 + 개선된 코드 제시
- ✅ **학습 도우미 챗봇** (`/api/ai/chat/message`)
  - 사이드바 모달, 현재 챕터 맥락(제목/목표/설명) 자동 주입
  - 세션 지속 대화, 최근 12개 메시지 히스토리 관리, 부정행위 방지 시스템 프롬프트
- ✅ **비용 가드**: 1인 1일 20회 + 전체 1일 $5 예산 한도 (환경변수로 조정)
- ✅ **전체 AI 호출 로그**: `ai_usage_log` 테이블에 기능·모델·토큰·비용·성공 여부 기록

### 🎥 비디오 플랫폼 통합 (v1.2 - 2026-04-22 업데이트)
- ✅ **멀티 플랫폼 지원**: YouTube / Vimeo / Cloudflare Stream / 직접 URL
- ✅ **VideoPlayer 컴포넌트**: 16:9 반응형, provider 별 자동 iframe/video 선택
- ✅ **진도 추적**: YouTube IFrame API, Vimeo Player.js, HTML5 이벤트 통합
  - 10초 주기 자동 저장 / pause·ended 시 즉시 저장 / 이탈 시 `beforeunload` 저장
  - 90% 이상 시청 시 챕터 완료 자동 반영
- ✅ **이어보기**: 마지막 재생 지점 저장 → 사이드 버튼으로 복귀
- ✅ **워터마크 오버레이**: 사용자 이름 + 실시간 타임스탬프 (공유 억제)
- ✅ **자막(WebVTT) 지원**: 직접 비디오 모드에서 `<track>` 자동 부착
- ✅ **8개 챕터 기본 영상 시드**: 3Blue1Brown·딥러닝 관련 YouTube 강의 연결

## 기능 엔트리 URL 정리

| 경로 | 설명 | 권한 |
|------|------|------|
| `GET /` | 랜딩 페이지 | 공개 |
| `GET /curriculum` | 전체 커리큘럼 | 공개 |
| `GET /instructors` | 강사/멘토 | 공개 |
| `GET /faq` | FAQ | 공개 |
| `GET /login` | 로그인 | 공개 |
| `POST /login` | 로그인 처리 | 공개 |
| `GET /register` | 회원가입 | 공개 |
| `POST /register` | 회원가입 처리 | 공개 |
| `GET /logout` | 로그아웃 | 공개 |
| `GET /dashboard` | 내 학습 대시보드 | 로그인 필요 |
| `GET /dashboard/profile` | 프로필 편집 | 로그인 필요 |
| `GET /learn/chapter/:id` | 챕터 뷰어 | 공개 (진도 기록은 로그인 시) |
| `GET /learn/quiz/:chapterId` | 퀴즈 응시 | 로그인 필요 |
| `POST /api/quiz/submit` | 퀴즈 제출 (자동 채점) | 로그인 필요 |
| `POST /api/progress/update` | 진도 업데이트 | 로그인 필요 |
| `POST /api/video/progress` | 비디오 시청 진도 저장 | 로그인 필요 |
| `GET /api/video/progress/:chapterId` | 비디오 이어보기 정보 조회 | 로그인 필요 |
| `PUT /api/admin/chapters/:id/video` | 챕터 비디오 정보 수정 | admin/instructor |
| `GET /admin/content` | 비디오 CMS (챕터별 편집 모달) | admin |
| `GET /admin/ai` | AI 사용량/비용 모니터링 대시보드 | admin |
| `GET /api/ai/status` | AI 활성화 상태 조회 | 공개 |
| `POST /api/ai/essay/grade` | 서술형 답안 AI 채점 | 로그인 필요 |
| `GET /api/ai/essay/submissions/:qid` | 내 서술형 제출 이력 | 로그인 필요 |
| `POST /api/ai/code/review` | AI 코드 리뷰 | 로그인 필요 |
| `GET /api/ai/code/reviews` | 내 코드 리뷰 이력 | 로그인 필요 |
| `GET /api/ai/code/review/:id` | 코드 리뷰 상세 | 로그인 필요 |
| `POST /api/ai/chat/message` | 챗봇 메시지 전송 | 로그인 필요 |
| `GET /api/ai/chat/sessions` | 내 챗봇 세션 목록 | 로그인 필요 |
| `GET /api/ai/chat/session/:id` | 세션 메시지 히스토리 | 로그인 필요 |
| `DELETE /api/ai/chat/session/:id` | 세션 삭제 | 로그인 필요 |
| `GET /community` | 커뮤니티 목록 | 공개 |
| `GET /community/new` | 새 글 작성 | 로그인 필요 |
| `GET /community/post/:id` | 게시글 상세 | 공개 |
| `GET /admin` | 관리자 대시보드 | admin |
| `GET /admin/certificates` | 수료증·배지 관리 | admin |
| `POST /admin/certificates/:id/revoke` | 수료증 취소 | admin |
| `GET /dashboard/badges` | 내 배지 컬렉션 | 로그인 필요 |
| `GET /certificate/my` | 내 수료증 (발급/조회) | 로그인 필요 |
| `GET /certificate/api/eligibility` | 수료 요건 현황 조회 | 로그인 필요 |
| `POST /certificate/api/issue` | 수료증 발급 요청 | 로그인 필요 |
| `GET /certificate/api/my-badges` | 내 배지 + 전체 카탈로그 | 로그인 필요 |
| `GET /certificate/render/:code` | 수료증 A4 렌더 (iframe/인쇄) | 공개 |
| `GET /certificate/verify/:code` | 수료증 공개 검증 페이지 | 공개 |
| `GET /certificate/verify` | 검증 코드 수동 입력 폼 | 공개 |
| `GET /api/health` | 헬스 체크 | 공개 |
| `GET /api/chapters` | 챕터 목록 | 공개 |
| `GET /self-study` | 자율학습 허브 (4개 트랙 · 빠른 액션) | 공개 |
| `GET /self-study/track/:id` | 트랙 상세 (모듈 목록·진행률) | 공개 |
| `GET /self-study/module/:id` | 인터랙티브 모듈 뷰어 | 공개 |
| `GET /self-study/playground` | Python 플레이그라운드 (Pyodide) | 공개 |
| `GET /self-study/flashcards?category=...` | 플래시카드 학습 | 공개 |
| `GET /self-study/daily` | 데일리 챌린지 목록 | 공개 |
| `GET /self-study/daily/:id` | 데일리 챌린지 상세·제출 | 공개 |
| `POST /self-study/api/block/complete` | 블록 단위 진행 저장 | 로그인 필요 |
| `POST /self-study/api/module/complete` | 모듈 완료 기록 + 배지 | 로그인 필요 |
| `POST /self-study/api/flashcard/review` | 플래시카드 SM-2 평가 저장 | 로그인 필요 |
| `POST /self-study/api/daily/submit` | 데일리 챌린지 제출·채점 | 로그인 필요 |

## 테스트 계정 (데모)
| 역할 | 이메일 | 비밀번호 |
|------|--------|----------|
| 관리자 | `admin@aibio.edu` | `password123` |
| 강사 | `instructor@aibio.edu` | `password123` |
| 수강생 | `student@aibio.edu` | `password123` |
| 데모 | `demo@aibio.edu` | `password123` |

## Data Architecture
- **Storage**: Cloudflare D1 (SQLite)
- **Tables**: `users`, `courses`, `modules`, `chapters`, `lessons`, `enrollments`, `progress`, `quizzes`, `quiz_questions`, `quiz_attempts`, `posts`, `comments`, `instructors`, `faqs`, `video_progress`, `video_events`, `essay_questions`, `essay_submissions`, `code_reviews`, `chat_sessions`, `chat_messages`, `ai_usage_log`, `badges`, `user_badges`, `certificates`, `certificate_verifications`
- **Video columns**: `chapters.video_provider` (youtube|vimeo|cloudflare_stream|direct|none), `video_id`, `video_duration_seconds`, `captions_url`, `preview_seconds`, `thumbnail_url`
- **Migrations**: `0001_initial_schema.sql`, `0002_video_platform.sql`, `0003_seed_videos.sql`, `0004_ai_features.sql`, `0005_seed_essays.sql`
- **AI Integration**: OpenAI Chat Completions API (`gpt-4o-mini` 기본), fetch 기반 래퍼 `src/utils/openai.ts`
- **Auth**: JWT (HS256) stored in HttpOnly cookie `auth_token`, 7-day expiry

## 기술 스택
- **Framework**: Hono 4.x (Edge runtime)
- **Language**: TypeScript + JSX
- **Styling**: Tailwind CSS 3.4 (빌드 방식) + 커스텀 디자인 시스템
- **Database**: Cloudflare D1 (로컬: SQLite via `--local`)
- **Build**: Vite 6 + @hono/vite-build
- **Deployment**: Cloudflare Pages (예정)

## 미구현 / 추후 진행 (Phase 2+)
- [x] ~~비디오 스트리밍(Cloudflare Stream 연동)~~ → ✅ v1.2에서 멀티 플랫폼(YouTube/Vimeo/CF Stream/직접) 완료
- [x] ~~AI 기반 서술형 자동 채점 (OpenAI API)~~ → ✅ v1.3에서 서술형 채점·코드 리뷰·챗봇 완료
- [ ] HLS/DASH 적응형 스트리밍 최적화 (Cloudflare Stream 실제 UID 연결 필요)
- [ ] AI 답변 스트리밍 (SSE) — 챗봇 응답 실시간 출력
- [ ] 인증서 PDF 자동 발급 (jsPDF)
- [ ] 실제 결제 연동 (Stripe/토스페이먼츠)
- [ ] 멘토 예약 시스템
- [ ] 모바일 푸시/이메일 알림
- [ ] Cloudflare Pages 프로덕션 배포 + 커스텀 도메인 + CI/CD

## 개발 환경 실행
```bash
# 최초 1회
npm install
npm run css:build          # Tailwind 빌드
npm run build              # Vite 빌드
npm run db:migrate:local   # D1 로컬 마이그레이션
npm run db:seed            # 시드 데이터

# 서비스 시작 (PM2)
fuser -k 3000/tcp 2>/dev/null || true
pm2 start ecosystem.config.cjs

# 접속: http://localhost:3000
pm2 logs webapp --nostream  # 로그 확인
```

## User Guide
1. `/register`에서 회원가입 또는 데모 계정으로 `/login`
2. `/dashboard`에서 전체 학습 진도 확인
3. `/curriculum`에서 챕터 선택 → `/learn/chapter/:id`에서 학습
4. 각 챕터의 4단계(이론·코드·실습·퀴즈) 진행
5. `/community`에서 질문/쇼케이스 공유
6. 우측 상단 🌙/☀️ 버튼으로 다크/라이트 모드 전환

## Deployment
- **Platform**: Cloudflare Pages (예정)
- **Status**: ✅ Development active (sandbox)
- **Tech Stack**: Hono + TypeScript + Tailwind + D1 + OpenAI
- **Last Updated**: 2026-04-22 (v1.3.0 — AI 기능 통합)

## 환경변수 (Cloudflare Pages secrets)
로컬 개발은 `.dev.vars`, 프로덕션은 `wrangler pages secret put`로 설정합니다.
| 변수 | 필수 | 기본값 | 설명 |
|------|------|--------|------|
| `JWT_SECRET` | ✅ | - | JWT 서명용 랜덤 문자열 |
| `OPENAI_API_KEY` | ❌ | - | OpenAI API 키 (미설정 시 DEMO 모드) |
| `OPENAI_MODEL` | ❌ | `gpt-4o-mini` | 사용할 모델 |
| `OPENAI_BASE_URL` | ❌ | `https://api.openai.com/v1` | 대체 엔드포인트 (Azure 등) |
| `AI_DAILY_BUDGET_USD` | ❌ | `5` | 일일 전체 AI 비용 한도 |
| `AI_USER_DAILY_LIMIT` | ❌ | `20` | 1인 1일 AI 호출 한도 |

```bash
# 프로덕션 배포 시 AI 키 설정
npx wrangler pages secret put OPENAI_API_KEY --project-name <project>
```
