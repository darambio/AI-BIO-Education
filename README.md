# AI-BIO 융합 교육 프로그램 LMS

바이오 전공자를 위한 AI 융합 교육 플랫폼 — RFP-AIBIO-2026-001 기반 프로토타입.

## 📋 프로젝트 개요

- **프로젝트명**: AI-BIO 융합 교육 프로그램 웹사이트 (LMS 중심)
- **목표**: 바이오(생명과학/생명공학/의약학) 전공자를 위한 AI 융합 온라인 학습 플랫폼
- **기반 문서**: RFP-AIBIO-2026-001 v1.0 (2026-04-22)
- **구축 범위**: LMS(Learning Management System) 중심 프로토타입
- **기술 스택**: Hono + TypeScript + Cloudflare Pages/Workers + D1(SQLite) + TailwindCSS + Pyodide

## 🌐 접속 URL

- **로컬 개발**: http://localhost:3000
- **샌드박스 공개 URL**: https://3000-i3assvcqdueddb74v8zwc-5185f4aa.sandbox.novita.ai
- **API Health**: `/api/health`

## 🔑 데모 계정 (비밀번호: `password123`)

| 역할 | 이메일 | 용도 |
|------|--------|------|
| 관리자 | `admin@aibio.edu` | 관리자 콘솔, 통계, 수강신청 승인 |
| 강사 | `instructor@aibio.edu` | 게시판 답변, 강사 권한 |
| 수강생 | `student@aibio.edu` | LMS 학습, 퀴즈, 진도 (샘플 진도 보유) |
| 수강생 | `demo@aibio.edu` | 모듈 1만 수강 (신입 학습자) |

## ✅ 현재 완료된 기능

### 1. 공개 영역
- `/` — 랜딩 페이지 (Hero, 학습 로드맵, 통계, CTA)
- `/curriculum` — 전체 커리큘럼 (3개 모듈 × 8개 챕터 상세)
- `/instructors` — 강사진 & 산업 멘토 소개
- `/faq` — 카테고리별 FAQ (아코디언 UI)
- `/community` — 커뮤니티 (Q&A, 자유, 쇼케이스, 공지)

### 2. 회원 관리 & 수강 신청
- `/register` — 회원가입 (소속/전공/수강유형/학습목적 수집)
- `/login` — 로그인 (JWT HS256 + HttpOnly 쿠키)
- `/logout` — 로그아웃
- 자동 수강 등록 (회원가입 시 전체 과정 자동 등록)

### 3. LMS 핵심 (수강생 로그인 필요)
- `/dashboard` — 내 학습 대시보드
  - 전체 진도율, 완료/진행중 통계
  - 이어서 학습하기 (최근 학습 챕터)
  - 8개 챕터 진도 시각화
  - 최근 퀴즈 결과, 수료증 안내
- `/dashboard/profile` — 프로필 편집
- `/learn/chapter/:id` — 챕터 수강 페이지
  - YouTube 임베드 비디오 플레이어
  - 챕터 소개 & 학습 목표
  - 레슨 섹션 (이론/코드/실습 구분 표시)
  - Python 코드 스니펫 (복사 버튼)
  - **Pyodide 기반 웹 Python 실행 환경** (브라우저에서 바로 실행)
  - Google Colab 딥링크 (원클릭 실행)
  - 챕터별 Q&A 바로가기
  - 이전/다음 챕터 네비게이션
  - 완료 표시, 진도 자동 업데이트(5초 후)
- `/learn/quiz/:id` — 퀴즈 응시
  - 객관식 자동 채점
  - 합격/불합격 판정 (챕터별 60~70점 기준)
  - 퀴즈 통과 시 챕터 진도 자동 100%로 업데이트

### 4. 커뮤니티
- `/community` — 카테고리별 게시글 목록 (Q&A, 자유, 쇼케이스, 공지)
- `/community/new` — 게시글 작성 (챕터 연결 가능)
- `/community/post/:id` — 게시글 상세 + 댓글
- 챕터별 Q&A 필터링 (`/community?chapter=1`)
- 역할 배지 (강사/관리자 표시), 채택 답변 표시

### 5. 관리자 콘솔 (관리자 로그인 필요)
- `/admin` — 대시보드 (통계 카드, 최근 가입/수강, 챕터별 완료율)
- `/admin/users` — 사용자 관리 (목록, 역할, 수강 수)
- `/admin/enrollments` — 수강신청 관리 (승인 처리)
- `/admin/content` — 콘텐츠 관리 (CMS 읽기전용 뷰)
- `/admin/analytics` — 데이터 분석 (수강 유형 분포, 퀴즈 성적/난이도 분석)

### 6. API 엔드포인트 (JSON)
| Method | Path | 설명 | 인증 |
|--------|------|------|------|
| GET | `/api/health` | 헬스체크 | - |
| GET | `/api/chapters` | 챕터 목록 | - |
| POST | `/api/progress/update` | 진도율 업데이트 `{chapter_id, percent}` | ✓ |
| POST | `/api/progress/complete` | 챕터 완료 `{chapter_id}` | ✓ |
| POST | `/api/quiz/submit` | 퀴즈 제출 `{quiz_id, answers}` → 자동채점 | ✓ |

## 🗄️ 데이터 아키텍처

### Cloudflare D1 (SQLite 기반 엣지 데이터베이스)
- **Database name**: `webapp-production`
- **Binding**: `DB`

### 주요 테이블 (15개)
| 테이블 | 설명 |
|--------|------|
| `users` | 수강생/강사/관리자 (역할 기반) |
| `modules` | 3개 모듈 (기초/바이오데이터/실전) |
| `chapters` | 8개 장 |
| `lessons` | 챕터 내 세부 학습 섹션 (이론/코드/실습) |
| `courses` | 판매 코스 (전체/모듈별/단체) |
| `enrollments` | 수강 등록 (승인/결제 상태) |
| `progress` | 학습 진도 (챕터별/레슨별) |
| `quizzes` | 퀴즈 |
| `quiz_questions` | 퀴즈 문제 |
| `quiz_attempts` | 응시 결과 |
| `posts` | 게시글 (Q&A/자유/쇼케이스/공지) |
| `comments` | 댓글 (채택 답변 지원) |
| `instructors` | 강사/멘토 |
| `certificates` | 수료 인증 |
| `faqs` | FAQ |

### 데이터 흐름
```
수강생 등록 → enrollments (approved)
   → 챕터 수강 → progress 업데이트
   → 퀴즈 응시 → quiz_attempts + progress 자동 동기화
   → Q&A 참여 → posts/comments
   → 전체 완료 → certificates 발급 (예정)
```

## 🚀 로컬 개발 가이드

### 1. 의존성 & DB 초기화
```bash
cd /home/user/webapp
npm install                   # 의존성 (이미 설치됨)
npm run db:migrate:local      # D1 마이그레이션 적용
npm run db:seed               # 시드 데이터 입력
```

### 2. 빌드 & 서비스 기동
```bash
npm run build                 # Vite + Cloudflare Pages 빌드
fuser -k 3000/tcp 2>/dev/null # 포트 클린업
pm2 start ecosystem.config.cjs # PM2로 기동
pm2 logs webapp --nostream    # 로그 확인
```

### 3. DB 관리 유틸
```bash
npm run db:console:local      # D1 로컬 콘솔 (대화형 SQL)
npm run db:reset              # 로컬 DB 전체 리셋 후 마이그레이션+시드
```

## 📚 교육 콘텐츠 (RFP 부록 A 반영)

### 모듈 1: AI 기초 (4주 × 4시간)
- **제1장** AI란 무엇인가? — AI/ML/DL 개념, Casgevy, AlphaFold 3 사례
- **제2장** 머신러닝의 기본 원리 — 지도/비지도/강화학습, K-fold
- **제3장** 주요 ML 알고리즘 — RF, SVM, 앙상블
- **제4장** 딥러닝 입문 — CNN, RNN, Transformer, 생성형 AI

### 모듈 2: 바이오데이터 (4주 × 4시간)
- **제5장** 바이오 데이터 전처리 — PCA, t-SNE, UMAP, 배치효과
- **제6장** 바이오데이터베이스 — NCBI/UniProt/PDB/GEO/KEGG/TCGA, Biopython

### 모듈 3: 실전 응용 (6주 × 4시간)
- **제7장** 단백질 구조 예측 — AlphaFold 3, RFdiffusion2, ESM-3
- **제8장** 유전자 치료제 파이프라인 — CRISPR gRNA 설계, FDA AI 가이던스, 최종 프로젝트

## ⚠️ Cloudflare Pages 제약에 따른 설계 변경

RFP의 풀스펙 중 아래 항목은 Cloudflare 엣지 런타임 환경에서 구현 불가하여 대체했습니다.

| RFP 요구사항 | 제약 | 현재 구현 |
|---|---|---|
| JupyterHub 자체 호스팅 | 서버 프로세스 불가 | **Pyodide 웹 임베드 + Google Colab 딥링크** |
| HLS/DASH 영상 서버 | 스트리밍 서버 불가 | YouTube 임베드 (추후 CDN 교체) |
| Elasticsearch | 서버 미지원 | D1 LIKE 검색 (추후 FTS5) |
| PostgreSQL + Redis | DB 서버 불가 | D1 (SQLite) + 필요 시 KV |
| Kubernetes/Auto-scaling | 불필요 | Cloudflare 엣지 자동 스케일링 |
| 실 PG 결제 | 계약 필요 | 결제 상태 DB 관리 UI (시연용) |

## 📌 아직 구현되지 않은 기능 (Phase 2 이후)

- [ ] 실제 PG사 결제 연동 (토스, KG이니시스 등)
- [ ] 수료증 PDF 자동 생성 (전자서명 포함)
- [ ] 강의 동영상 자체 스트리밍 (HLS + Cloudflare Stream)
- [ ] 멘토링 예약 시스템 (Calendar 연동)
- [ ] 이메일/SMS 알림 발송 (Resend, Twilio API)
- [ ] 소셜 로그인 (Google, GitHub, Kakao)
- [ ] 다국어 지원 (영어)
- [ ] 모의침투 테스트 및 WAF 설정
- [ ] 관리자 콘텐츠 편집(CMS) 기능 활성화
- [ ] Google Analytics 4 연동
- [ ] 실시간 Q&A (WebSocket → Durable Objects 대체)
- [ ] 학습 추천 AI (개인화)

## 🛣️ 추천 다음 단계

1. **Cloudflare Pages 배포** — 프로덕션 배포로 실제 URL 발급
2. **실결제 연동** — 토스페이먼츠 API 연결
3. **수료증 PDF 생성** — `@pdf-lib/pdf-lib` 엣지 런타임 대응
4. **이메일 발송** — Resend API로 수강 안내/알림
5. **관리자 CMS** — 챕터/레슨/퀴즈 편집 UI 활성화
6. **검색 개선** — D1 FTS5로 전체 콘텐츠 검색

## 👥 사용자 가이드

### 수강생
1. `/register`에서 회원가입 (소속, 전공 입력)
2. `/dashboard`에서 학습 시작 (전체 진도 확인)
3. `/learn/chapter/1`부터 순차 수강
4. 각 챕터 마지막 퀴즈 응시 (자동 채점)
5. 실습 코드는 **Pyodide**(브라우저) 또는 **Google Colab**에서 실행
6. 궁금한 점은 챕터별 Q&A에 질문

### 관리자
1. `admin@aibio.edu / password123`으로 로그인
2. `/admin` 대시보드에서 전반 현황 확인
3. `/admin/enrollments`에서 수강신청 승인 처리
4. `/admin/analytics`에서 퀴즈 성적, 난이도 분석
5. `/admin/users`에서 사용자 목록 관리

## 📦 배포 상태

- **플랫폼**: Cloudflare Pages (개발 단계)
- **상태**: ✅ 로컬 완료, 프로덕션 배포 대기
- **Tech Stack**: Hono 4 + TypeScript + D1 + TailwindCSS + Pyodide + FontAwesome
- **빌드 크기**: 약 152KB (Cloudflare Pages `_worker.js`)
- **Last Updated**: 2026-04-22

## 📄 라이선스 / 출처

본 프로토타입은 RFP-AIBIO-2026-001 기반 제안 시연용으로 제작되었습니다.
