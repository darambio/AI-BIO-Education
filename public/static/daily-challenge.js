(function () {
  'use strict';

  const card = document.querySelector('[data-challenge-id]');
  if (!card) return;
  const challengeId = parseInt(card.dataset.challengeId);

  const editor = document.getElementById('code-editor');
  const output = document.getElementById('output');
  const statusEl = document.getElementById('status');
  const runBtn = document.getElementById('run-btn');
  const submitBtn = document.getElementById('submit-btn');
  const resetBtn = document.getElementById('reset-btn');

  const starterCode = editor.dataset.starter || '';
  let lastOutput = '';

  function setStatus(txt) {
    if (statusEl) statusEl.textContent = txt;
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  }

  async function runCode() {
    const code = editor.value;
    output.textContent = '';
    runBtn.disabled = true;
    submitBtn.disabled = true;
    setStatus('실행 준비 중…');

    try {
      const needs = [];
      if (/\bimport\s+numpy\b|\bfrom\s+numpy\b/.test(code)) needs.push('numpy');
      if (/\bimport\s+pandas\b|\bfrom\s+pandas\b/.test(code)) needs.push('pandas');
      if (needs.length) await PyodideRunner.loadPackages(needs, setStatus);

      const res = await PyodideRunner.run(code, { onStatus: setStatus });
      if (res.success) {
        output.textContent = res.output || '(출력 없음)';
        lastOutput = res.output || '';
        setStatus('완료');
      } else {
        output.innerHTML = `<span class="text-red-400">${escapeHtml(res.output || '')}\nError: ${escapeHtml(res.error)}</span>`;
        lastOutput = '';
        setStatus('오류');
      }
    } catch (e) {
      output.innerHTML = `<span class="text-red-400">${escapeHtml(e.message)}</span>`;
      setStatus('오류');
    } finally {
      runBtn.disabled = false;
      submitBtn.disabled = false;
    }
  }

  async function submitSolution() {
    if (!lastOutput) {
      // 먼저 실행
      await runCode();
      if (!lastOutput) {
        setStatus('먼저 코드를 실행하세요');
        return;
      }
    }
    submitBtn.disabled = true;
    setStatus('제출 중…');

    try {
      const res = await fetch('/self-study/api/daily/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          challenge_id: challengeId,
          code_text: editor.value,
          output_text: lastOutput,
        }),
      });

      if (res.status === 401) {
        setStatus('');
        showResult(`<div class="p-4 rounded-lg bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300"><b>로그인이 필요합니다.</b> <a href="/login" class="underline">로그인</a> 후 다시 제출하세요.</div>`);
        submitBtn.disabled = false;
        return;
      }

      const data = await res.json();
      setStatus('');

      if (data.is_correct) {
        let html = `<div class="p-5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg">
          <div class="flex items-center gap-3 mb-2">
            <i class="fa-solid fa-trophy text-2xl"></i>
            <div class="font-black text-xl">정답! 🎉</div>
          </div>
          <p class="text-white/90">+${data.points_earned} 포인트 획득</p>`;
        if (data.new_badges && data.new_badges.length > 0) {
          html += '<div class="mt-3 pt-3 border-t border-white/20"><b>🏆 배지 획득:</b> ';
          html += data.new_badges.map((b) => b.name || b.code).join(', ');
          html += '</div>';
        }
        html += '</div>';
        showResult(html);
      } else {
        showResult(`<div class="p-4 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300">
          <b><i class="fa-solid fa-xmark mr-1"></i>틀렸어요.</b>
          <div class="mt-1 text-sm">기대 출력을 다시 확인해보세요.</div>
          <pre class="mt-2 p-2 bg-white/50 dark:bg-slate-900/50 rounded text-xs font-mono">${escapeHtml(data.expected_output || '')}</pre>
        </div>`);
      }
    } catch (e) {
      setStatus('네트워크 오류');
      showResult(`<div class="p-4 rounded-lg bg-red-50 text-red-700">제출 실패: ${escapeHtml(e.message)}</div>`);
    } finally {
      submitBtn.disabled = false;
    }
  }

  function showResult(html) {
    // result container
    let resultEl = document.getElementById('submission-result');
    if (!resultEl) {
      resultEl = document.createElement('div');
      resultEl.id = 'submission-result';
      resultEl.className = 'mt-4';
      submitBtn.closest('.card').insertAdjacentElement('afterend', resultEl);
    }
    resultEl.innerHTML = html;
    resultEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  runBtn.addEventListener('click', runCode);
  submitBtn.addEventListener('click', submitSolution);
  resetBtn.addEventListener('click', () => {
    editor.value = starterCode;
    output.textContent = '';
    lastOutput = '';
  });

  editor.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      runCode();
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = editor.selectionStart;
      const end = editor.selectionEnd;
      editor.value = editor.value.substring(0, start) + '    ' + editor.value.substring(end);
      editor.selectionStart = editor.selectionEnd = start + 4;
    }
  });

  // Preload
  setTimeout(() => PyodideRunner.preload(setStatus).catch(() => {}), 800);
})();
