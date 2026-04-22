/**
 * VideoPlayer 컴포넌트
 * 여러 비디오 플랫폼을 통합 지원 (YouTube / Vimeo / Cloudflare Stream / Direct URL)
 *
 * 특징:
 * - 16:9 반응형 플레이어
 * - 사용자 이름 + 타임스탬프 워터마크 오버레이 (공유 억제)
 * - 클라이언트 측 JS로 YouTube IFrame API / Vimeo Player.js 통합
 * - 진도 추적 API (/api/video/progress)로 자동 저장
 * - 재개 지점 (resume) / 속도 / 자막 / 완료 표시
 */

interface VideoPlayerProps {
  provider: 'youtube' | 'vimeo' | 'cloudflare_stream' | 'direct' | 'none'
  videoId?: string | null
  videoUrl?: string | null
  captionsUrl?: string | null
  durationSeconds?: number
  chapterId: number
  lessonId?: number | null
  userName?: string | null
  userId?: number | null
  resumeSeconds?: number
  thumbnailUrl?: string | null
}

export const VideoPlayer = ({
  provider,
  videoId,
  videoUrl,
  captionsUrl,
  durationSeconds = 0,
  chapterId,
  lessonId = null,
  userName = null,
  userId = null,
  resumeSeconds = 0,
  thumbnailUrl,
}: VideoPlayerProps) => {
  if (!provider || provider === 'none') {
    return (
      <div class="bg-slate-100 dark:bg-slate-800 rounded-2xl aspect-video flex items-center justify-center border border-slate-200 dark:border-slate-700">
        <div class="text-center text-slate-500 dark:text-slate-400">
          <i class="fa-solid fa-video-slash text-4xl mb-3 opacity-50"></i>
          <p class="text-sm">이 챕터의 강의 영상은 아직 준비 중입니다.</p>
        </div>
      </div>
    )
  }

  // 플레이어 DOM id
  const playerId = `video-player-${chapterId}-${lessonId ?? 'main'}`
  const watermarkText = userName ? `${userName} · ${userId ?? ''}` : ''

  // 공통 속성
  const dataAttrs = {
    'data-provider': provider,
    'data-video-id': videoId || '',
    'data-video-url': videoUrl || '',
    'data-chapter-id': String(chapterId),
    'data-lesson-id': lessonId ? String(lessonId) : '',
    'data-duration': String(durationSeconds),
    'data-resume': String(resumeSeconds),
  }

  let playerElement: any = null

  if (provider === 'youtube' && videoId) {
    // YouTube IFrame (IFrame API가 포드캐스트 시 상호작용)
    const src = `https://www.youtube.com/embed/${videoId}?enablejsapi=1&rel=0&modestbranding=1&playsinline=1&origin=${encodeURIComponent('')}`
    playerElement = (
      <iframe
        id={playerId}
        src={src}
        class="absolute inset-0 w-full h-full"
        frameborder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowfullscreen
        title="강의 영상"
      ></iframe>
    )
  } else if (provider === 'vimeo' && videoId) {
    const src = `https://player.vimeo.com/video/${videoId}?api=1&player_id=${playerId}&title=0&byline=0&portrait=0`
    playerElement = (
      <iframe
        id={playerId}
        src={src}
        class="absolute inset-0 w-full h-full"
        frameborder="0"
        allow="autoplay; fullscreen; picture-in-picture"
        allowfullscreen
        title="강의 영상"
      ></iframe>
    )
  } else if (provider === 'cloudflare_stream' && videoId) {
    const src = `https://iframe.videodelivery.net/${videoId}?preload=true`
    playerElement = (
      <iframe
        id={playerId}
        src={src}
        class="absolute inset-0 w-full h-full"
        frameborder="0"
        allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
        allowfullscreen
        title="강의 영상"
      ></iframe>
    )
  } else if (provider === 'direct' && videoUrl) {
    playerElement = (
      <video
        id={playerId}
        class="absolute inset-0 w-full h-full bg-black"
        controls
        preload="metadata"
        poster={thumbnailUrl || undefined}
        crossorigin="anonymous"
      >
        <source src={videoUrl} type="video/mp4" />
        {captionsUrl && (
          <track kind="subtitles" src={captionsUrl} srclang="ko" label="한국어" default />
        )}
      </video>
    )
  } else {
    return (
      <div class="bg-slate-100 dark:bg-slate-800 rounded-2xl aspect-video flex items-center justify-center">
        <p class="text-sm text-slate-500 dark:text-slate-400">비디오 정보가 올바르지 않습니다.</p>
      </div>
    )
  }

  return (
    <div class="video-player-wrapper group" {...dataAttrs} data-player-id={playerId}>
      {/* 16:9 비율 컨테이너 */}
      <div class="relative w-full aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl">
        {playerElement}

        {/* 워터마크 오버레이 (공유 억제용) */}
        {watermarkText && (
          <div class="pointer-events-none absolute inset-0 z-10">
            <div class="absolute top-3 right-4 px-2.5 py-1 bg-black/30 backdrop-blur-sm text-white/70 text-[10px] font-mono rounded select-none">
              {watermarkText}
            </div>
            <div class="absolute bottom-3 left-4 px-2.5 py-1 bg-black/30 backdrop-blur-sm text-white/70 text-[10px] font-mono rounded select-none watermark-timestamp">
              {watermarkText}
            </div>
          </div>
        )}

        {/* 로딩 오버레이 */}
        <div id={`${playerId}-loading`} class="absolute inset-0 bg-black/60 flex items-center justify-center z-20 pointer-events-none transition-opacity opacity-0">
          <div class="text-white text-sm">
            <i class="fa-solid fa-spinner fa-spin mr-2"></i> 저장 중...
          </div>
        </div>
      </div>

      {/* 플레이어 컨트롤 바 (재개/속도/완료) */}
      <div class="mt-3 flex items-center justify-between flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-400">
        <div class="flex items-center gap-3">
          <span id={`${playerId}-status`} class="flex items-center gap-1.5">
            <span class="w-2 h-2 rounded-full bg-slate-400"></span>
            <span>대기 중</span>
          </span>
          {resumeSeconds > 0 && (
            <button
              type="button"
              data-resume-btn={playerId}
              data-resume-sec={resumeSeconds}
              class="px-2.5 py-1 bg-primary-50 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 rounded font-semibold hover:bg-primary-100 dark:hover:bg-primary-900/60 transition"
            >
              <i class="fa-solid fa-rotate-left mr-1"></i>
              {formatTime(resumeSeconds)}부터 이어보기
            </button>
          )}
        </div>
        <div class="flex items-center gap-2">
          <span id={`${playerId}-time`} class="font-mono text-[11px]">00:00 / {formatTime(durationSeconds)}</span>
          <span class="text-slate-300 dark:text-slate-600">|</span>
          <span id={`${playerId}-percent`} class="font-semibold">0%</span>
        </div>
      </div>
    </div>
  )
}

function formatTime(sec: number): string {
  if (!sec || sec < 0) return '00:00'
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = Math.floor(sec % 60)
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}
