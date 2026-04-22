-- 자율학습 관련 배지 추가
INSERT OR IGNORE INTO badges (code, name, description, tier, icon, color, category, criteria_type, criteria_value, points) VALUES
  ('self_learner',       '자기주도 학습자',   '첫 자율학습 모듈을 완료했습니다.',                'bronze',   'fa-book-reader',    'from-sky-400 to-blue-500',         'self_study', 'module_complete',   1, 100),
  ('self_study_master',  '자율학습 마스터',   '자율학습 모듈 5개를 완료했습니다.',                'gold',     'fa-user-graduate',  'from-blue-500 to-indigo-600',      'self_study', 'module_complete',   5, 500),
  ('daily_solver',       '데일리 솔버',       '첫 번째 데일리 챌린지를 해결했습니다.',            'bronze',   'fa-calendar-check', 'from-orange-400 to-red-500',       'self_study', 'daily_solve',       1, 80),
  ('challenge_champion', '챌린지 챔피언',     '데일리 챌린지 5개를 해결했습니다.',                'platinum', 'fa-crown',          'from-amber-400 to-orange-600',     'self_study', 'daily_solve',       5, 800);
