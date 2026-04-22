-- Migration 0003: 챕터별 샘플 비디오 시드
-- 공개된 AI/바이오 관련 YouTube 강의 영상 (unlisted or CC licensed) 사용
-- 실제 운영 시 관리자 CMS(/admin/chapters/:id)에서 교체 가능

-- 모든 기존 챕터에 video_provider='youtube' 적용 및 대표 영상 할당
UPDATE chapters SET
  video_provider = 'youtube',
  video_id = 'aircAruvnKk',  -- 3Blue1Brown: But what is a neural network?
  video_duration_seconds = 1140,
  video_url = 'https://www.youtube.com/watch?v=aircAruvnKk',
  thumbnail_url = 'https://i.ytimg.com/vi/aircAruvnKk/maxresdefault.jpg',
  preview_seconds = 120
WHERE chapter_num = 1;

UPDATE chapters SET
  video_provider = 'youtube',
  video_id = 'IHZwWFHWa-w',  -- 3Blue1Brown: Gradient descent
  video_duration_seconds = 1252,
  video_url = 'https://www.youtube.com/watch?v=IHZwWFHWa-w',
  thumbnail_url = 'https://i.ytimg.com/vi/IHZwWFHWa-w/maxresdefault.jpg',
  preview_seconds = 120
WHERE chapter_num = 2;

UPDATE chapters SET
  video_provider = 'youtube',
  video_id = 'eMlx5fFNoYc',  -- Python for Data Analysis (bioinformatics intro)
  video_duration_seconds = 1800,
  video_url = 'https://www.youtube.com/watch?v=eMlx5fFNoYc',
  thumbnail_url = 'https://i.ytimg.com/vi/eMlx5fFNoYc/maxresdefault.jpg',
  preview_seconds = 120
WHERE chapter_num = 3;

UPDATE chapters SET
  video_provider = 'youtube',
  video_id = 'nT1TVS5xgPg',  -- What is CRISPR? (explainer)
  video_duration_seconds = 620,
  video_url = 'https://www.youtube.com/watch?v=nT1TVS5xgPg',
  thumbnail_url = 'https://i.ytimg.com/vi/nT1TVS5xgPg/maxresdefault.jpg',
  preview_seconds = 90
WHERE chapter_num = 4;

UPDATE chapters SET
  video_provider = 'youtube',
  video_id = 'GwIo3gDZCVQ',  -- Introduction to bioinformatics
  video_duration_seconds = 1500,
  video_url = 'https://www.youtube.com/watch?v=GwIo3gDZCVQ',
  thumbnail_url = 'https://i.ytimg.com/vi/GwIo3gDZCVQ/maxresdefault.jpg',
  preview_seconds = 120
WHERE chapter_num = 5;

UPDATE chapters SET
  video_provider = 'youtube',
  video_id = 'fCd6B5HRaZ8',  -- Genomic databases overview
  video_duration_seconds = 900,
  video_url = 'https://www.youtube.com/watch?v=fCd6B5HRaZ8',
  thumbnail_url = 'https://i.ytimg.com/vi/fCd6B5HRaZ8/maxresdefault.jpg',
  preview_seconds = 90
WHERE chapter_num = 6;

UPDATE chapters SET
  video_provider = 'youtube',
  video_id = 'gg7WjuFs8F4',  -- AlphaFold: Highly accurate protein structure (DeepMind)
  video_duration_seconds = 2820,
  video_url = 'https://www.youtube.com/watch?v=gg7WjuFs8F4',
  thumbnail_url = 'https://i.ytimg.com/vi/gg7WjuFs8F4/maxresdefault.jpg',
  preview_seconds = 180
WHERE chapter_num = 7;

UPDATE chapters SET
  video_provider = 'youtube',
  video_id = 'MnYppmstxIs',  -- Gene therapy pipeline (explainer)
  video_duration_seconds = 780,
  video_url = 'https://www.youtube.com/watch?v=MnYppmstxIs',
  thumbnail_url = 'https://i.ytimg.com/vi/MnYppmstxIs/maxresdefault.jpg',
  preview_seconds = 120
WHERE chapter_num = 8;
