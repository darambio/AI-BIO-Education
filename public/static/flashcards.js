(function () {
  'use strict';

  const cards = window.__FLASHCARDS__ || [];
  if (cards.length === 0) return;

  const stage = document.getElementById('fc-stage');
  const categoryEl = document.getElementById('fc-category');
  const frontEl = document.getElementById('fc-front');
  const hintEl = document.getElementById('fc-hint');
  const backEl = document.getElementById('fc-back');
  const ratingEl = document.getElementById('fc-rating');
  const progressEl = document.getElementById('fc-progress');
  const prevBtn = document.getElementById('fc-prev');
  const nextBtn = document.getElementById('fc-next');

  let idx = 0;
  let flipped = false;

  function render() {
    const card = cards[idx];
    categoryEl.textContent = card.category.toUpperCase();
    frontEl.textContent = card.front_text;
    hintEl.textContent = card.hint ? `힌트: ${card.hint}` : '';
    backEl.textContent = card.back_text;
    backEl.classList.add('hidden');
    ratingEl.classList.add('hidden');
    progressEl.textContent = idx + 1;
    flipped = false;
  }

  function flip() {
    if (flipped) return;
    flipped = true;
    backEl.classList.remove('hidden');
    ratingEl.classList.remove('hidden');
  }

  stage.addEventListener('click', flip);

  ratingEl.querySelectorAll('.fc-rate-btn').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const rating = parseInt(btn.dataset.rating);
      const card = cards[idx];

      // Send to server (if logged in)
      try {
        const res = await fetch('/self-study/api/flashcard/review', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ flashcard_id: card.id, rating }),
        });
        if (!res.ok && res.status !== 401) {
          console.warn('리뷰 저장 실패', res.status);
        }
      } catch (err) {
        console.warn('네트워크 오류', err);
      }

      // Next card
      if (idx < cards.length - 1) {
        idx++;
        render();
      } else {
        // Done: 완료 화면
        stage.innerHTML = `
          <div class="w-full text-center">
            <div class="w-20 h-20 mx-auto rounded-full bg-emerald-500 text-white flex items-center justify-center text-3xl mb-4">
              <i class="fa-solid fa-check"></i>
            </div>
            <div class="text-2xl font-black text-slate-900 dark:text-slate-100 mb-2">학습 세션 완료!</div>
            <p class="text-slate-500 dark:text-slate-400 mb-6">${cards.length}개의 카드를 학습했어요. 스트릭이 +1 되었습니다.</p>
            <div class="flex gap-2 justify-center">
              <a href="/self-study/flashcards" class="btn-primary">다시 학습</a>
              <a href="/self-study" class="btn-ghost">허브로</a>
            </div>
          </div>`;
        ratingEl.classList.add('hidden');
        prevBtn.style.display = 'none';
        nextBtn.style.display = 'none';
      }
    });
  });

  prevBtn.addEventListener('click', () => {
    if (idx > 0) { idx--; render(); }
  });
  nextBtn.addEventListener('click', () => {
    if (flipped) {
      // already rated via rating button if they want to save
      if (idx < cards.length - 1) { idx++; render(); }
    } else {
      flip();
    }
  });

  // Keyboard: Space=flip, Arrow keys
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.code === 'Space') { e.preventDefault(); flip(); }
    if (e.code === 'ArrowRight') { nextBtn.click(); }
    if (e.code === 'ArrowLeft') { prevBtn.click(); }
    if (flipped && ['1', '2', '3', '4'].includes(e.key)) {
      const btn = ratingEl.querySelector(`.fc-rate-btn[data-rating="${e.key}"]`);
      if (btn) btn.click();
    }
  });

  render();
})();
