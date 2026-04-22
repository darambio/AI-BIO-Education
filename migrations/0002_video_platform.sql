-- Migration 0002: 비디오 플랫폼 통합 지원
-- 2026-04-22 (v1.2.0)

-- ============ chapters 테이블 확장 ============
-- 여러 비디오 플랫폼(YouTube/Vimeo/Cloudflare Stream/직접 URL) 통합
ALTER TABLE chapters ADD COLUMN video_provider TEXT
  CHECK (video_provider IN ('youtube','vimeo','cloudflare_stream','direct','none'))
  DEFAULT 'none';
ALTER TABLE chapters ADD COLUMN video_id TEXT;            -- provider별 ID (YouTube videoId 등)
ALTER TABLE chapters ADD COLUMN video_duration_seconds INTEGER DEFAULT 0;
ALTER TABLE chapters ADD COLUMN captions_url TEXT;        -- WebVTT 자막 URL
ALTER TABLE chapters ADD COLUMN preview_seconds INTEGER DEFAULT 0;  -- 비로그인 미리보기 초 (0 = 없음)

-- ============ lessons 테이블 확장 (레슨별 미니 비디오 지원) ============
ALTER TABLE lessons ADD COLUMN video_provider TEXT
  CHECK (video_provider IN ('youtube','vimeo','cloudflare_stream','direct','none'))
  DEFAULT 'none';
ALTER TABLE lessons ADD COLUMN video_id TEXT;
ALTER TABLE lessons ADD COLUMN video_url TEXT;
ALTER TABLE lessons ADD COLUMN video_duration_seconds INTEGER DEFAULT 0;

-- ============ 비디오 시청 진도 전용 테이블 ============
CREATE TABLE IF NOT EXISTS video_progress (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  chapter_id INTEGER NOT NULL,
  lesson_id INTEGER,                         -- NULL = 챕터 메인 비디오
  current_seconds INTEGER DEFAULT 0,         -- 마지막 재생 지점
  max_seconds INTEGER DEFAULT 0,             -- 가장 멀리 시청한 지점 (스킵 방지)
  total_watched_seconds INTEGER DEFAULT 0,   -- 누적 시청 시간
  completed INTEGER DEFAULT 0,               -- 1 = 90% 이상 시청 완료
  playback_speed REAL DEFAULT 1.0,           -- 사용자가 자주 쓰는 속도
  last_watched_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, chapter_id, lesson_id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (chapter_id) REFERENCES chapters(id)
);

CREATE INDEX IF NOT EXISTS idx_video_progress_user ON video_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_video_progress_chapter ON video_progress(chapter_id);
CREATE INDEX IF NOT EXISTS idx_video_progress_last_watched ON video_progress(last_watched_at DESC);

-- ============ 비디오 이벤트 로그 (분석용, 선택) ============
CREATE TABLE IF NOT EXISTS video_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  chapter_id INTEGER NOT NULL,
  lesson_id INTEGER,
  event_type TEXT NOT NULL CHECK (event_type IN ('play','pause','seek','ended','error','speed_change')),
  current_seconds INTEGER DEFAULT 0,
  metadata TEXT,                             -- JSON: { from, to, speed, error_code, ... }
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (chapter_id) REFERENCES chapters(id)
);

CREATE INDEX IF NOT EXISTS idx_video_events_user ON video_events(user_id);
CREATE INDEX IF NOT EXISTS idx_video_events_chapter ON video_events(chapter_id);
CREATE INDEX IF NOT EXISTS idx_video_events_created ON video_events(created_at DESC);
