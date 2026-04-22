-- Migration 0004: AI 기능 통합
-- 2026-04-22 (v1.3.0)
-- - 서술형 퀴즈 (essay) 문항 & 제출 테이블
-- - AI 코드 리뷰 제출 테이블
-- - AI 챗봇 대화 로그
-- - AI 사용량 / 비용 모니터링 로그

-- ============ 서술형 문항 ============
-- 기존 quiz_questions와 병행. 서술형 전용 테이블로 분리해 AI 채점 루브릭을 보관.
CREATE TABLE IF NOT EXISTS essay_questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chapter_id INTEGER NOT NULL,
  order_num INTEGER DEFAULT 0,
  title TEXT NOT NULL,
  prompt TEXT NOT NULL,            -- 학습자에게 보여줄 문제
  rubric TEXT NOT NULL,            -- JSON: [{criterion, max, description}]
  reference_answer TEXT,           -- AI 채점용 모범답안 (선택)
  min_chars INTEGER DEFAULT 200,   -- 최소 답안 길이
  max_chars INTEGER DEFAULT 2000,  -- 최대 답안 길이
  passing_score INTEGER DEFAULT 70,-- 통과 기준점
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (chapter_id) REFERENCES chapters(id)
);
CREATE INDEX IF NOT EXISTS idx_essay_questions_chapter ON essay_questions(chapter_id);

-- ============ 서술형 제출 & AI 채점 결과 ============
CREATE TABLE IF NOT EXISTS essay_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  question_id INTEGER NOT NULL,
  answer_text TEXT NOT NULL,
  ai_score INTEGER,                -- 0-100
  ai_feedback TEXT,                -- JSON: {rubric, strengths, improvements, suggested_answer}
  ai_model TEXT,                   -- 채점에 쓴 모델명
  ai_tokens_used INTEGER DEFAULT 0,
  ai_cost_usd REAL DEFAULT 0,
  human_score INTEGER,             -- 강사 재채점 (선택)
  human_feedback TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','grading','graded','failed','reviewed')),
  attempted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  graded_at DATETIME,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (question_id) REFERENCES essay_questions(id)
);
CREATE INDEX IF NOT EXISTS idx_essay_submissions_user ON essay_submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_essay_submissions_question ON essay_submissions(question_id);
CREATE INDEX IF NOT EXISTS idx_essay_submissions_status ON essay_submissions(status);

-- ============ AI 코드 리뷰 제출 ============
CREATE TABLE IF NOT EXISTS code_reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  chapter_id INTEGER,
  lesson_id INTEGER,
  language TEXT DEFAULT 'python',
  code_text TEXT NOT NULL,
  task_description TEXT,           -- 학습자가 입력한 문제 설명 (선택)
  ai_feedback TEXT,                -- JSON: {summary, issues[], suggestions[], improved_code}
  ai_rating INTEGER,               -- 1-5 별점
  ai_model TEXT,
  ai_tokens_used INTEGER DEFAULT 0,
  ai_cost_usd REAL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','reviewing','reviewed','failed')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  reviewed_at DATETIME,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
CREATE INDEX IF NOT EXISTS idx_code_reviews_user ON code_reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_code_reviews_chapter ON code_reviews(chapter_id);
CREATE INDEX IF NOT EXISTS idx_code_reviews_created ON code_reviews(created_at DESC);

-- ============ AI 챗봇 대화 세션 ============
CREATE TABLE IF NOT EXISTS chat_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  chapter_id INTEGER,              -- 특정 챕터 맥락 세션인 경우
  title TEXT DEFAULT '새 대화',
  message_count INTEGER DEFAULT 0,
  total_tokens INTEGER DEFAULT 0,
  total_cost_usd REAL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_user ON chat_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_updated ON chat_sessions(updated_at DESC);

CREATE TABLE IF NOT EXISTS chat_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id INTEGER NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('system','user','assistant')),
  content TEXT NOT NULL,
  tokens INTEGER DEFAULT 0,
  cost_usd REAL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_chat_messages_session ON chat_messages(session_id);

-- ============ AI 사용량 / 비용 모니터링 로그 ============
CREATE TABLE IF NOT EXISTS ai_usage_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  feature TEXT NOT NULL CHECK (feature IN ('essay_grading','code_review','chatbot','other')),
  model TEXT NOT NULL,
  prompt_tokens INTEGER DEFAULT 0,
  completion_tokens INTEGER DEFAULT 0,
  total_tokens INTEGER DEFAULT 0,
  cost_usd REAL DEFAULT 0,
  context TEXT,                    -- 참조 엔티티 (예: "essay:42" / "chat:17")
  success INTEGER DEFAULT 1,
  error TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_ai_usage_log_user_created ON ai_usage_log(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_usage_log_feature ON ai_usage_log(feature);
CREATE INDEX IF NOT EXISTS idx_ai_usage_log_created ON ai_usage_log(created_at DESC);
