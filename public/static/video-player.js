/**
 * AI-BIO LMS Video Player Client Script
 * - YouTube IFrame API / Vimeo Player.js / HTML5 Video 이벤트 통합
 * - 주기적 진도 저장 (/api/video/progress)
 * - 이어보기 / 완료 감지 / 속도 로깅
 */
(function () {
  'use strict';

  const SAVE_INTERVAL_MS = 10_000; // 10초마다 저장
  const COMPLETE_THRESHOLD = 0.9; // 90% 시청 시 완료
  const players = new Map(); // playerId -> state

  // ============ 공통 유틸 ============
  function log(...args) {
    if (window.DEBUG_VIDEO) console.log('[VideoPlayer]', ...args);
  }

  function formatTime(sec) {
    if (!sec || sec < 0) return '00:00';
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function updateUI(playerId, state) {
    const timeEl = document.getElementById(`${playerId}-time`);
    const percentEl = document.getElementById(`${playerId}-percent`);
    const statusEl = document.getElementById(`${playerId}-status`);

    if (timeEl) {
      timeEl.textContent = `${formatTime(state.current)} / ${formatTime(state.duration)}`;
    }
    if (percentEl && state.duration > 0) {
      const pct = Math.min(100, Math.floor((state.current / state.duration) * 100));
      percentEl.textContent = `${pct}%`;
      if (pct >= 90) percentEl.classList.add('text-brand-green');
    }
    if (statusEl) {
      const dot = statusEl.querySelector('span:first-child');
      const label = statusEl.querySelector('span:last-child');
      if (state.playing) {
        dot.className = 'w-2 h-2 rounded-full bg-brand-green animate-pulse';
        label.textContent = '재생 중';
      } else if (state.current > 0) {
        dot.className = 'w-2 h-2 rounded-full bg-amber-400';
        label.textContent = '일시정지';
      } else {
        dot.className = 'w-2 h-2 rounded-full bg-slate-400';
        label.textContent = '대기 중';
      }
    }
  }

  async function saveProgress(state, force = false) {
    if (!state.chapterId) return;
    if (!force && Date.now() - state.lastSave < SAVE_INTERVAL_MS) return;
    state.lastSave = Date.now();

    try {
      const body = {
        chapter_id: Number(state.chapterId),
        lesson_id: state.lessonId ? Number(state.lessonId) : null,
        current_seconds: Math.floor(state.current),
        max_seconds: Math.floor(state.max),
        duration_seconds: Math.floor(state.duration),
        playback_speed: state.speed || 1.0,
        completed: state.duration > 0 && state.current / state.duration >= COMPLETE_THRESHOLD ? 1 : 0,
      };
      const res = await fetch('/api/video/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      });
      if (!res.ok) log('progress save failed', res.status);
      else log('progress saved', body);
    } catch (e) {
      log('progress save error', e);
    }
  }

  function tick(playerId) {
    const state = players.get(playerId);
    if (!state) return;
    if (state.current > state.max) state.max = state.current;
    updateUI(playerId, state);
    saveProgress(state);
  }

  // ============ YouTube IFrame API ============
  let ytApiReady = false;
  const ytQueue = [];

  window.onYouTubeIframeAPIReady = function () {
    ytApiReady = true;
    ytQueue.forEach((fn) => fn());
    ytQueue.length = 0;
  };

  function loadYouTubeAPI() {
    if (window.YT && window.YT.Player) {
      ytApiReady = true;
      return;
    }
    if (document.getElementById('youtube-iframe-api')) return;
    const tag = document.createElement('script');
    tag.id = 'youtube-iframe-api';
    tag.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(tag);
  }

  function initYouTubePlayer(wrapper) {
    const playerId = wrapper.dataset.playerId;
    const iframe = document.getElementById(playerId);
    if (!iframe) return;

    const state = {
      provider: 'youtube',
      chapterId: wrapper.dataset.chapterId,
      lessonId: wrapper.dataset.lessonId || null,
      duration: Number(wrapper.dataset.duration) || 0,
      resume: Number(wrapper.dataset.resume) || 0,
      current: 0,
      max: 0,
      speed: 1.0,
      playing: false,
      lastSave: 0,
      player: null,
    };
    players.set(playerId, state);

    const init = () => {
      state.player = new YT.Player(playerId, {
        events: {
          onReady: (e) => {
            const dur = e.target.getDuration();
            if (dur > 0) state.duration = dur;
            // 이어보기 (자동 재생은 하지 않음 - 사용자 버튼 클릭 시에만)
            updateUI(playerId, state);
          },
          onStateChange: (e) => {
            const s = e.data;
            if (s === YT.PlayerState.PLAYING) {
              state.playing = true;
              state.speed = state.player.getPlaybackRate() || 1.0;
              startPolling(playerId);
            } else if (s === YT.PlayerState.PAUSED) {
              state.playing = false;
              stopPolling(playerId);
              state.current = state.player.getCurrentTime();
              tick(playerId);
              saveProgress(state, true);
            } else if (s === YT.PlayerState.ENDED) {
              state.playing = false;
              state.current = state.duration;
              stopPolling(playerId);
              tick(playerId);
              saveProgress(state, true);
            }
          },
          onPlaybackRateChange: (e) => {
            state.speed = e.data;
          },
        },
      });
    };

    if (ytApiReady) init();
    else ytQueue.push(init);
  }

  // Polling: YouTube는 currentTime 이벤트가 없으므로 주기적으로 폴링
  const pollingIntervals = new Map();
  function startPolling(playerId) {
    if (pollingIntervals.has(playerId)) return;
    const intv = setInterval(() => {
      const state = players.get(playerId);
      if (!state || !state.player) return;
      if (state.provider === 'youtube') {
        try {
          state.current = state.player.getCurrentTime();
          tick(playerId);
        } catch (e) {}
      }
    }, 2000);
    pollingIntervals.set(playerId, intv);
  }
  function stopPolling(playerId) {
    const intv = pollingIntervals.get(playerId);
    if (intv) {
      clearInterval(intv);
      pollingIntervals.delete(playerId);
    }
  }

  // ============ Vimeo Player ============
  function loadVimeoAPI() {
    if (window.Vimeo) return Promise.resolve();
    return new Promise((resolve) => {
      const tag = document.createElement('script');
      tag.src = 'https://player.vimeo.com/api/player.js';
      tag.onload = resolve;
      document.head.appendChild(tag);
    });
  }

  async function initVimeoPlayer(wrapper) {
    await loadVimeoAPI();
    const playerId = wrapper.dataset.playerId;
    const iframe = document.getElementById(playerId);
    if (!iframe) return;

    const state = {
      provider: 'vimeo',
      chapterId: wrapper.dataset.chapterId,
      lessonId: wrapper.dataset.lessonId || null,
      duration: Number(wrapper.dataset.duration) || 0,
      resume: Number(wrapper.dataset.resume) || 0,
      current: 0,
      max: 0,
      speed: 1.0,
      playing: false,
      lastSave: 0,
      player: null,
    };
    players.set(playerId, state);

    const player = new Vimeo.Player(iframe);
    state.player = player;

    player.getDuration().then((d) => {
      if (d > 0) state.duration = d;
      updateUI(playerId, state);
    });

    player.on('play', () => {
      state.playing = true;
      updateUI(playerId, state);
    });
    player.on('pause', () => {
      state.playing = false;
      saveProgress(state, true);
      updateUI(playerId, state);
    });
    player.on('ended', () => {
      state.playing = false;
      state.current = state.duration;
      saveProgress(state, true);
    });
    player.on('timeupdate', (data) => {
      state.current = data.seconds;
      state.duration = data.duration;
      tick(playerId);
    });
    player.on('playbackratechange', (data) => {
      state.speed = data.playbackRate;
    });
  }

  // ============ HTML5 Video (direct / cloudflare_stream) ============
  function initHtml5Player(wrapper) {
    const playerId = wrapper.dataset.playerId;
    const video = document.getElementById(playerId);
    if (!video || video.tagName !== 'VIDEO') return;

    const state = {
      provider: wrapper.dataset.provider,
      chapterId: wrapper.dataset.chapterId,
      lessonId: wrapper.dataset.lessonId || null,
      duration: Number(wrapper.dataset.duration) || 0,
      resume: Number(wrapper.dataset.resume) || 0,
      current: 0,
      max: 0,
      speed: 1.0,
      playing: false,
      lastSave: 0,
      player: video,
    };
    players.set(playerId, state);

    video.addEventListener('loadedmetadata', () => {
      if (video.duration > 0) state.duration = video.duration;
      updateUI(playerId, state);
    });
    video.addEventListener('play', () => {
      state.playing = true;
      updateUI(playerId, state);
    });
    video.addEventListener('pause', () => {
      state.playing = false;
      saveProgress(state, true);
      updateUI(playerId, state);
    });
    video.addEventListener('ended', () => {
      state.playing = false;
      state.current = state.duration;
      saveProgress(state, true);
    });
    video.addEventListener('timeupdate', () => {
      state.current = video.currentTime;
      tick(playerId);
    });
    video.addEventListener('ratechange', () => {
      state.speed = video.playbackRate;
    });
  }

  // ============ 이어보기 버튼 ============
  function bindResumeButtons() {
    document.querySelectorAll('[data-resume-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const playerId = btn.dataset.resumeBtn;
        const sec = Number(btn.dataset.resumeSec) || 0;
        const state = players.get(playerId);
        if (!state || !state.player) return;
        try {
          if (state.provider === 'youtube') {
            state.player.seekTo(sec, true);
            state.player.playVideo();
          } else if (state.provider === 'vimeo') {
            state.player.setCurrentTime(sec).then(() => state.player.play());
          } else {
            state.player.currentTime = sec;
            state.player.play();
          }
          btn.style.display = 'none';
        } catch (e) {
          log('resume failed', e);
        }
      });
    });
  }

  // ============ 워터마크 타임스탬프 주기 갱신 ============
  function updateWatermarks() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    document.querySelectorAll('.watermark-timestamp').forEach((el) => {
      const base = el.textContent.split(' @ ')[0];
      el.textContent = `${base} @ ${hh}:${mm}:${ss}`;
    });
  }

  // ============ 페이지 이탈 시 최종 저장 ============
  function bindUnload() {
    window.addEventListener('beforeunload', () => {
      players.forEach((state) => {
        if (state.current > 0) saveProgress(state, true);
      });
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        players.forEach((state) => {
          if (state.current > 0) saveProgress(state, true);
        });
      }
    });
  }

  // ============ 진입점 ============
  function init() {
    const wrappers = document.querySelectorAll('.video-player-wrapper');
    if (wrappers.length === 0) return;

    let needsYouTube = false;
    wrappers.forEach((w) => {
      const provider = w.dataset.provider;
      if (provider === 'youtube') needsYouTube = true;
    });
    if (needsYouTube) loadYouTubeAPI();

    wrappers.forEach((w) => {
      const provider = w.dataset.provider;
      if (provider === 'youtube') initYouTubePlayer(w);
      else if (provider === 'vimeo') initVimeoPlayer(w);
      else if (provider === 'direct' || provider === 'cloudflare_stream') initHtml5Player(w);
    });

    bindResumeButtons();
    bindUnload();
    setInterval(updateWatermarks, 1000);
    updateWatermarks();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
