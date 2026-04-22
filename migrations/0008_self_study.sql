-- ============================================================
-- 자율학습(Self-Study) 시스템
-- ============================================================

-- 학습 트랙 (4개: Python / ML / 바이오데이터 / AI응용)
CREATE TABLE IF NOT EXISTS study_tracks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  description TEXT NOT NULL,
  icon TEXT NOT NULL,
  color TEXT NOT NULL,            -- tailwind gradient (예: 'from-emerald-500 to-teal-600')
  level TEXT NOT NULL,            -- 초급/중급/고급
  estimated_hours INTEGER NOT NULL DEFAULT 10,
  order_num INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1
);

-- 학습 모듈 (트랙별 여러 개)
CREATE TABLE IF NOT EXISTS study_modules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  track_id INTEGER NOT NULL,
  order_num INTEGER NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT,
  description TEXT NOT NULL,
  estimated_minutes INTEGER NOT NULL DEFAULT 20,
  icon TEXT,
  content_json TEXT NOT NULL,     -- 인터랙티브 블록 JSON 배열
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (track_id) REFERENCES study_tracks(id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_study_modules_track ON study_modules(track_id, order_num);

-- 모듈 진행 상황
CREATE TABLE IF NOT EXISTS study_progress (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  module_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'in_progress',   -- in_progress | completed
  progress_percent INTEGER NOT NULL DEFAULT 0,  -- 0-100
  completed_blocks TEXT,                        -- JSON array of block indexes [0, 1, 3]
  score INTEGER NOT NULL DEFAULT 0,              -- 정답 점수 합계
  attempts INTEGER NOT NULL DEFAULT 0,           -- 총 상호작용 횟수
  last_accessed DATETIME DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME,
  UNIQUE(user_id, module_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (module_id) REFERENCES study_modules(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_study_progress_user ON study_progress(user_id);

-- 플래시카드 (용어/개념)
CREATE TABLE IF NOT EXISTS flashcards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  track_id INTEGER,
  front_text TEXT NOT NULL,
  back_text TEXT NOT NULL,
  hint TEXT,
  category TEXT NOT NULL,          -- python | ml | bio | ai_bio
  difficulty INTEGER NOT NULL DEFAULT 1,  -- 1-5
  is_active INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (track_id) REFERENCES study_tracks(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_flashcards_category ON flashcards(category);

-- 사용자 플래시카드 학습 진행 (SM-2 간격 반복)
CREATE TABLE IF NOT EXISTS flashcard_reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  flashcard_id INTEGER NOT NULL,
  ease_factor REAL NOT NULL DEFAULT 2.5,
  interval_days INTEGER NOT NULL DEFAULT 1,
  repetition INTEGER NOT NULL DEFAULT 0,
  last_result INTEGER,                    -- 1 (again) | 2 (hard) | 3 (good) | 4 (easy)
  last_reviewed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  next_review_at DATETIME,
  UNIQUE(user_id, flashcard_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (flashcard_id) REFERENCES flashcards(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_fc_reviews_next ON flashcard_reviews(user_id, next_review_at);

-- 데일리 챌린지
CREATE TABLE IF NOT EXISTS daily_challenges (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  day_code TEXT UNIQUE NOT NULL,           -- 'DAY-001', 'DAY-002'
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,                  -- python | ml | bio | ai_bio
  difficulty INTEGER NOT NULL DEFAULT 2,
  starter_code TEXT,                       -- 시작 코드 (Python)
  expected_output TEXT,                    -- 기대 출력 문자열
  solution TEXT,                           -- 해답 코드
  hint_json TEXT,                          -- JSON array of hints
  points INTEGER NOT NULL DEFAULT 10,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 데일리 챌린지 제출 내역
CREATE TABLE IF NOT EXISTS challenge_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  challenge_id INTEGER NOT NULL,
  code_text TEXT NOT NULL,
  output_text TEXT,
  is_correct INTEGER NOT NULL DEFAULT 0,
  submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (challenge_id) REFERENCES daily_challenges(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_challenge_sub_user ON challenge_submissions(user_id);

-- 학습 스트릭 (연속 학습 일수)
CREATE TABLE IF NOT EXISTS study_streaks (
  user_id INTEGER PRIMARY KEY,
  current_streak INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  last_study_date TEXT,                    -- 'YYYY-MM-DD'
  total_study_days INTEGER NOT NULL DEFAULT 0,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
