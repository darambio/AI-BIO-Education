-- 기본 배지 카탈로그 시드
-- 진행도 관련 배지
INSERT OR IGNORE INTO badges (code, name, description, tier, icon, color, category, criteria_type, criteria_value, points) VALUES
  ('first_step',       '첫 발걸음',        '첫 번째 챕터를 시작했습니다.',                    'bronze',  'fa-shoe-prints',    'from-amber-400 to-orange-500',    'progress', 'chapter_start',    1, 50),
  ('first_chapter',    '첫 챕터 완주',      '첫 번째 챕터를 완료했습니다.',                    'bronze',  'fa-flag-checkered', 'from-amber-500 to-orange-600',    'progress', 'chapter_complete', 1, 100),
  ('halfway_hero',     '절반의 영웅',       '전체 챕터의 절반(4개)을 완료했습니다.',             'silver',  'fa-mountain',       'from-slate-400 to-slate-600',     'progress', 'chapter_complete', 4, 300),
  ('course_complete',  '과정 수료',         '모든 챕터(8개)를 완료했습니다.',                   'gold',    'fa-graduation-cap', 'from-yellow-400 to-yellow-600',   'progress', 'course_complete',  8, 1000),
  ('speed_runner',     '스피드 러너',       '30일 이내에 전체 과정을 완료했습니다.',             'platinum','fa-bolt',           'from-cyan-400 to-blue-600',       'progress', 'speed_complete',   30, 1500);

-- 퀴즈 배지
INSERT OR IGNORE INTO badges (code, name, description, tier, icon, color, category, criteria_type, criteria_value, points) VALUES
  ('quiz_novice',      '퀴즈 입문자',      '첫 번째 퀴즈를 통과했습니다.',                      'bronze',  'fa-check-circle',   'from-emerald-400 to-green-500',   'quiz', 'quiz_pass',       1, 100),
  ('quiz_master',      '퀴즈 마스터',      '모든 챕터(8개)의 퀴즈를 통과했습니다.',              'gold',    'fa-trophy',         'from-yellow-300 to-amber-500',    'quiz', 'all_quiz_pass',   8, 800),
  ('perfect_score',    '퍼펙트 스코어',    '퀴즈에서 100점 만점을 받았습니다.',                  'silver',  'fa-star',           'from-fuchsia-400 to-purple-600',  'quiz', 'quiz_perfect',    100, 300),
  ('triple_perfect',   '트리플 퍼펙트',    '3개 이상의 퀴즈에서 100점을 획득했습니다.',           'platinum','fa-crown',          'from-pink-400 to-rose-600',       'quiz', 'quiz_perfect_count', 3, 1200);

-- 서술형 / 코드 리뷰 / 커뮤니티 배지
INSERT OR IGNORE INTO badges (code, name, description, tier, icon, color, category, criteria_type, criteria_value, points) VALUES
  ('essay_writer',     '논술가',          '첫 번째 서술형 문제를 통과했습니다.',                 'bronze',  'fa-pen-fancy',      'from-indigo-400 to-purple-600',   'essay',     'essay_pass',     1, 150),
  ('deep_thinker',     '깊이 있는 사고',   '서술형 문제에서 90점 이상을 획득했습니다.',            'gold',    'fa-brain',          'from-violet-500 to-fuchsia-600',  'essay',     'essay_high',     90, 500),
  ('code_reviewer',    '코드 리뷰 경험자', '첫 번째 AI 코드 리뷰를 받았습니다.',                   'bronze',  'fa-code',           'from-sky-400 to-blue-600',        'code',      'code_review',    1, 100),
  ('clean_coder',      '클린 코더',       '코드 리뷰에서 5점 만점을 획득했습니다.',               'gold',    'fa-laptop-code',    'from-blue-500 to-indigo-600',     'code',      'code_perfect',   5, 600),
  ('community_helper', '커뮤니티 헬퍼',    '커뮤니티에 첫 질문/답변을 작성했습니다.',              'bronze',  'fa-comments',       'from-teal-400 to-cyan-600',       'community', 'community_post', 1, 100);

-- 특별 배지
INSERT OR IGNORE INTO badges (code, name, description, tier, icon, color, category, criteria_type, criteria_value, points) VALUES
  ('early_bird',       '얼리 버드',       '베타 기간에 가입했습니다.',                           'silver',  'fa-feather',        'from-rose-400 to-pink-600',       'special', 'beta_user',     1, 200),
  ('all_rounder',      '올라운더',        '진행/퀴즈/서술/코드 모든 카테고리 배지 획득.',         'platinum','fa-medal',          'from-gradient-rainbow to-amber-500','special', 'all_categories', 4, 2000);
