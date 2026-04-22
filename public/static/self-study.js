(function () {
  'use strict';

  const container = document.getElementById('block-container');
  if (!container) return;

  const moduleId = parseInt(container.dataset.moduleId);
  const isLoggedIn = container.dataset.user === '1';
  const toast = document.getElementById('feedback-toast');
  const progressLabel = document.getElementById('progress-label');
  const progressBar = document.getElementById('progress-bar');
  const totalBlocks = parseInt(progressLabel?.dataset.total || '0');

  const completedSet = new Set();
  // Initialize from existing DOM state
  container.querySelectorAll('.study-block[data-completed="1"]').forEach((el) => {
    completedSet.add(parseInt(el.dataset.blockIdx));
  });

  function showToast(msg, type) {
    if (!toast) return;
    toast.textContent = msg;
    toast.className =
      'fixed bottom-6 left-1/2 -translate-x-1/2 px-5 py-3 rounded-xl shadow-xl text-sm font-medium opacity-100 transition-opacity duration-300 z-50 ' +
      (type === 'success'
        ? 'bg-emerald-600 text-white'
        : type === 'error'
        ? 'bg-red-600 text-white'
        : 'bg-slate-900 text-white');
    setTimeout(() => {
      toast.classList.remove('opacity-100');
      toast.classList.add('opacity-0');
    }, 2500);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  }

  function updateProgress() {
    const done = completedSet.size;
    if (progressLabel) progressLabel.textContent = `${done}/${totalBlocks}`;
    if (progressBar && totalBlocks > 0) {
      progressBar.style.width = `${(done / totalBlocks) * 100}%`;
    }
  }

  async function markCompleted(blockIdx) {
    if (completedSet.has(blockIdx)) return;
    completedSet.add(blockIdx);

    // UI 업데이트
    const blockEl = container.querySelector(`.study-block[data-block-idx="${blockIdx}"]`);
    if (blockEl) {
      blockEl.dataset.completed = '1';
      const status = blockEl.querySelector('.block-status');
      if (status) {
        status.innerHTML = '<i class="fa-solid fa-check-circle text-emerald-500 text-xl"></i>';
      }
    }
    updateProgress();

    if (!isLoggedIn) return;

    try {
      const res = await fetch('/self-study/api/block/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ module_id: moduleId, block_idx: blockIdx }),
      });
      const data = await res.json();
      if (data.new_badges && data.new_badges.length > 0) {
        data.new_badges.forEach((b) => {
          showToast(`🏆 배지 획득: ${b.name || b.code}`, 'success');
        });
      }
    } catch (e) {
      console.warn('진행 저장 실패', e);
    }
  }

  // ========== reading: 읽었어요 ==========
  container.querySelectorAll('.mark-read-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.blockIdx);
      markCompleted(idx);
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-check"></i>완료';
      btn.classList.remove('btn-primary');
      btn.classList.add('bg-emerald-500', 'text-white', 'px-3', 'py-1.5', 'rounded-lg', 'text-sm');
    });
  });

  // ========== code: 실행 ==========
  container.querySelectorAll('.run-code-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const idx = parseInt(btn.dataset.blockIdx);
      const editor = container.querySelector(`.block-code-editor[data-block-idx="${idx}"]`);
      const out = container.querySelector(`.code-output[data-block-idx="${idx}"]`);
      const code = editor.value;
      const expected = editor.dataset.expected || '';

      out.textContent = '실행 중…';
      btn.disabled = true;

      try {
        const needs = [];
        if (/\bimport\s+numpy\b|\bfrom\s+numpy\b/.test(code)) needs.push('numpy');
        if (/\bimport\s+pandas\b|\bfrom\s+pandas\b/.test(code)) needs.push('pandas');
        if (needs.length) await PyodideRunner.loadPackages(needs);

        const res = await PyodideRunner.run(code);
        if (res.success) {
          out.textContent = res.output || '(출력 없음)';
          // 기대 출력 포함 → 완료 처리
          if (!expected || (res.output && res.output.includes(expected))) {
            markCompleted(idx);
            if (expected) showToast('✅ 정답!', 'success');
          }
        } else {
          out.innerHTML = `<span class="text-red-400">${escapeHtml(res.output || '')}\nError: ${escapeHtml(res.error)}</span>`;
        }
      } catch (e) {
        out.innerHTML = `<span class="text-red-400">${escapeHtml(e.message || String(e))}</span>`;
      } finally {
        btn.disabled = false;
      }
    });
  });

  // ========== fill_blank ==========
  container.querySelectorAll('.check-fill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.blockIdx);
      const blanks = JSON.parse(btn.dataset.blanks || '[]');
      const tmpl = container.querySelector(`.fill-blank-template[data-block-idx="${idx}"]`);
      const inputs = tmpl.querySelectorAll('.fill-blank-input');
      const feedback = container.querySelector(`.fill-feedback[data-block-idx="${idx}"]`);

      let allCorrect = true;
      inputs.forEach((inp, i) => {
        const blank = blanks[i];
        if (!blank) return;
        const user = inp.value.trim();
        const correct = [blank.answer, ...(blank.alternatives || [])]
          .map((a) => a.trim());
        const ok = correct.some((a) => a === user);
        inp.classList.remove('border-primary', 'border-red-500', 'border-emerald-500', 'text-primary', 'text-red-600', 'text-emerald-600');
        if (ok) {
          inp.classList.add('border-emerald-500', 'text-emerald-600');
        } else {
          inp.classList.add('border-red-500', 'text-red-600');
          allCorrect = false;
        }
      });

      if (allCorrect) {
        feedback.innerHTML = '<span class="text-emerald-600 font-bold"><i class="fa-solid fa-check"></i> 모두 맞혔어요!</span>';
        markCompleted(idx);
      } else {
        feedback.innerHTML = '<span class="text-red-600"><i class="fa-solid fa-xmark"></i> 다시 확인해보세요.</span>';
      }
    });
  });

  // ========== mcq ==========
  container.querySelectorAll('.mcq-options').forEach((optsContainer) => {
    const idx = parseInt(optsContainer.dataset.blockIdx);
    const correct = optsContainer.dataset.correct;
    const explanation = optsContainer.dataset.explanation || '';
    const feedback = container.querySelector(`.mcq-feedback[data-block-idx="${idx}"]`);

    optsContainer.querySelectorAll('.mcq-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        const value = btn.dataset.value;
        // Reset all
        optsContainer.querySelectorAll('.mcq-option').forEach((b) => {
          b.classList.remove('border-emerald-500', 'border-red-500', 'bg-emerald-50', 'bg-red-50', 'dark:bg-emerald-900/30', 'dark:bg-red-900/30');
          b.disabled = false;
        });

        if (value === correct) {
          btn.classList.add('border-emerald-500', 'bg-emerald-50', 'dark:bg-emerald-900/30');
          feedback.innerHTML = `<div class="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300"><i class="fa-solid fa-circle-check mr-1"></i><b>정답!</b> ${escapeHtml(explanation)}</div>`;
          markCompleted(idx);
        } else {
          btn.classList.add('border-red-500', 'bg-red-50', 'dark:bg-red-900/30');
          // Highlight correct
          optsContainer.querySelector(`.mcq-option[data-value="${correct}"]`)
            ?.classList.add('border-emerald-500', 'bg-emerald-50', 'dark:bg-emerald-900/30');
          feedback.innerHTML = `<div class="p-3 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300"><i class="fa-solid fa-circle-xmark mr-1"></i><b>틀렸어요.</b> ${escapeHtml(explanation)}</div>`;
        }
      });
    });
  });

  // ========== drag_order (간단 구현: 클릭으로 위/아래 이동) ==========
  container.querySelectorAll('.drag-list').forEach((list) => {
    const idx = parseInt(list.dataset.blockIdx);
    const correct = JSON.parse(list.dataset.correct || '[]');

    // HTML5 drag-and-drop
    let draggingEl = null;
    list.querySelectorAll('.drag-item').forEach((item) => {
      item.addEventListener('dragstart', (e) => {
        draggingEl = item;
        item.classList.add('opacity-50');
        e.dataTransfer.effectAllowed = 'move';
      });
      item.addEventListener('dragend', () => {
        item.classList.remove('opacity-50');
        draggingEl = null;
      });
      item.addEventListener('dragover', (e) => {
        e.preventDefault();
        if (!draggingEl || draggingEl === item) return;
        const rect = item.getBoundingClientRect();
        const before = e.clientY < rect.top + rect.height / 2;
        list.insertBefore(draggingEl, before ? item : item.nextSibling);
      });
    });

    // Mobile touch fallback: 위/아래 버튼 추가
    list.querySelectorAll('.drag-item').forEach((item) => {
      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'md:hidden w-8 h-8 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs flex items-center justify-center';
      upBtn.innerHTML = '<i class="fa-solid fa-arrow-up"></i>';
      upBtn.addEventListener('click', () => {
        const prev = item.previousElementSibling;
        if (prev) list.insertBefore(item, prev);
      });
      const dnBtn = document.createElement('button');
      dnBtn.type = 'button';
      dnBtn.className = 'md:hidden w-8 h-8 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs flex items-center justify-center';
      dnBtn.innerHTML = '<i class="fa-solid fa-arrow-down"></i>';
      dnBtn.addEventListener('click', () => {
        const next = item.nextElementSibling;
        if (next) list.insertBefore(next, item);
      });
      item.appendChild(upBtn);
      item.appendChild(dnBtn);
    });
  });

  container.querySelectorAll('.check-drag-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.blockIdx);
      const list = container.querySelector(`.drag-list[data-block-idx="${idx}"]`);
      const correct = JSON.parse(list.dataset.correct || '[]');
      const feedback = container.querySelector(`.drag-feedback[data-block-idx="${idx}"]`);

      const current = Array.from(list.querySelectorAll('.drag-item')).map((el) => el.dataset.id);
      const ok = current.length === correct.length && current.every((v, i) => v === correct[i]);

      if (ok) {
        feedback.innerHTML = '<span class="text-emerald-600 font-bold"><i class="fa-solid fa-check"></i> 정답 순서!</span>';
        markCompleted(idx);
      } else {
        feedback.innerHTML = '<span class="text-red-600"><i class="fa-solid fa-xmark"></i> 순서를 다시 맞춰보세요.</span>';
      }
    });
  });

  // ========== reflection ==========
  container.querySelectorAll('.reflection-submit-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.blockIdx);
      const input = container.querySelector(`.reflection-input[data-block-idx="${idx}"]`);
      if (!input.value.trim()) {
        showToast('한 문장 이상 작성해주세요', 'error');
        return;
      }
      markCompleted(idx);
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-check"></i>저장됨';
      showToast('저장되었어요', 'success');
    });
  });

  // ========== 모듈 완료 버튼 ==========
  const completeBtn = document.getElementById('complete-module-btn');
  if (completeBtn) {
    completeBtn.addEventListener('click', async () => {
      if (!isLoggedIn) {
        showToast('로그인이 필요합니다', 'error');
        return;
      }
      completeBtn.disabled = true;
      try {
        const res = await fetch('/self-study/api/module/complete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ module_id: moduleId }),
        });
        const data = await res.json();
        if (data.success) {
          showToast('🎉 모듈 완료!', 'success');
          if (data.new_badges && data.new_badges.length > 0) {
            setTimeout(() => {
              data.new_badges.forEach((b) => {
                showToast(`🏆 배지 획득: ${b.name || b.code}`, 'success');
              });
            }, 1200);
          }
          setTimeout(() => {
            window.location.href = '/self-study';
          }, 3000);
        } else {
          showToast('저장 실패', 'error');
          completeBtn.disabled = false;
        }
      } catch (e) {
        showToast('네트워크 오류', 'error');
        completeBtn.disabled = false;
      }
    });
  }
})();
