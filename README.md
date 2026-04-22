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
| `GET /community` | 커뮤니티 목록 | 공개 |
| `GET /community/new` | 새 글 작성 | 로그인 필요 |
| `GET /community/post/:id` | 게시글 상세 | 공개 |
| `GET /admin` | 관리자 대시보드 | admin |
| `GET /api/health` | 헬스 체크 | 공개 |
| `GET /api/chapters` | 챕터 목록 | 공개 |

## 테스트 계정 (데모)
| 역할 | 이메일 | 비밀번호 |
|------|--------|----------|
| 관리자 | `admin@aibio.edu` | `password123` |
| 강사 | `instructor@aibio.edu` | `password123` |
| 수강생 | `student@aibio.edu` | `password123` |
| 데모 | `demo@aibio.edu` | `password123` |

## Data Architecture
- **Storage**: Cloudflare D1 (SQLite)
- **Tables**: `users`, `courses`, `modules`, `chapters`, `lessons`, `enrollments`, `progress`, `quizzes`, `quiz_questions`, `quiz_attempts`, `posts`, `comments`, `instructors`, `faqs`, `certificates`, `video_progress`, `video_events`
- **Video columns**: `chapters.video_provider` (youtube|vimeo|cloudflare_stream|direct|none), `video_id`, `video_duration_seconds`, `captions_url`, `preview_seconds`, `thumbnail_url`
- **Migrations**: `0001_initial_schema.sql`, `0002_video_platform.sql`, `0003_seed_videos.sql`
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
- [ ] HLS/DASH 적응형 스트리밍 최적화 (Cloudflare Stream 실제 UID 연결 필요)
- [ ] AI 기반 서술형 자동 채점 (OpenAI API)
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
- **Tech Stack**: Hono + TypeScript + Tailwind + D1
- **Last Updated**: 2026-04-22 (v1.2.0 — 비디오 플랫폼 통합)
