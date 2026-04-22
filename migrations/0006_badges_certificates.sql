-- 배지 시스템
CREATE TABLE IF NOT EXISTS badges (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  tier TEXT NOT NULL,
  icon TEXT NOT NULL,
  color TEXT NOT NULL,
  category TEXT NOT NULL,
  criteria_type TEXT NOT NULL,
  criteria_value INTEGER,
  points INTEGER NOT NULL DEFAULT 100,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_badges_category ON badges(category);
CREATE INDEX IF NOT EXISTS idx_badges_criteria ON badges(criteria_type, criteria_value);

-- 사용자 배지 획득 내역
CREATE TABLE IF NOT EXISTS user_badges (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  badge_id INTEGER NOT NULL,
  awarded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  context_json TEXT,
  notified INTEGER NOT NULL DEFAULT 0,
  UNIQUE(user_id, badge_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (badge_id) REFERENCES badges(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_user_badges_user ON user_badges(user_id);
CREATE INDEX IF NOT EXISTS idx_user_badges_badge ON user_badges(badge_id);
CREATE INDEX IF NOT EXISTS idx_user_badges_notified ON user_badges(user_id, notified);

-- 수료증 (Certificate)
CREATE TABLE IF NOT EXISTS certificates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  verification_code TEXT UNIQUE NOT NULL,
  course_title TEXT NOT NULL DEFAULT 'AI-BIO 융합 교육 과정',
  total_chapters INTEGER NOT NULL DEFAULT 8,
  completed_chapters INTEGER NOT NULL,
  total_score INTEGER NOT NULL,
  total_study_minutes INTEGER NOT NULL DEFAULT 0,
  grade TEXT NOT NULL,
  issuer_name TEXT NOT NULL DEFAULT 'AI-BIO 융합 교육원',
  issuer_signature TEXT NOT NULL DEFAULT '교육원장 김AI박사',
  issued_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  revoked INTEGER NOT NULL DEFAULT 0,
  revoked_reason TEXT,
  revoked_at DATETIME,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_certificates_user ON certificates(user_id);
CREATE INDEX IF NOT EXISTS idx_certificates_code ON certificates(verification_code);
CREATE INDEX IF NOT EXISTS idx_certificates_issued ON certificates(issued_at DESC);

-- 수료증 검증 로그
CREATE TABLE IF NOT EXISTS certificate_verifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  certificate_id INTEGER NOT NULL,
  verified_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  verifier_ip TEXT,
  verifier_ua TEXT,
  FOREIGN KEY (certificate_id) REFERENCES certificates(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_cert_verifications_cert ON certificate_verifications(certificate_id);
