(function () {
  'use strict';

  const editor = document.getElementById('code-editor');
  const output = document.getElementById('output');
  const statusEl = document.getElementById('status');
  const runBtn = document.getElementById('run-btn');
  const clearBtn = document.getElementById('clear-btn');
  const snippetBtns = document.querySelectorAll('.snippet-btn');

  function setStatus(txt) {
    if (statusEl) statusEl.textContent = txt;
  }

  async function runCode() {
    const code = editor.value;
    output.textContent = '';
    setStatus('실행 준비 중…');
    runBtn.disabled = true;

    // numpy / pandas 필요 판단
    const needs = [];
    if (/\bimport\s+numpy\b|\bfrom\s+numpy\b/.test(code)) needs.push('numpy');
    if (/\bimport\s+pandas\b|\bfrom\s+pandas\b/.test(code)) needs.push('pandas');

    try {
      if (needs.length > 0) {
        await PyodideRunner.loadPackages(needs, setStatus);
      }
      const res = await PyodideRunner.run(code, { onStatus: setStatus });
      if (res.success) {
        output.textContent = res.output || '(출력 없음)';
        setStatus('완료');
      } else {
        output.innerHTML = `<span class="text-red-400">${escapeHtml(res.output || '')}\nError: ${escapeHtml(res.error || '')}</span>`;
        setStatus('오류');
      }
    } catch (e) {
      output.innerHTML = `<span class="text-red-400">Error: ${escapeHtml(e.message || String(e))}</span>`;
      setStatus('오류');
    } finally {
      runBtn.disabled = false;
    }
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  }

  runBtn.addEventListener('click', runCode);
  clearBtn.addEventListener('click', () => {
    editor.value = '';
    output.textContent = '';
  });

  // Ctrl+Enter to run
  editor.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      runCode();
    }
    // Tab indent
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = editor.selectionStart;
      const end = editor.selectionEnd;
      editor.value = editor.value.substring(0, start) + '    ' + editor.value.substring(end);
      editor.selectionStart = editor.selectionEnd = start + 4;
    }
  });

  snippetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      editor.value = btn.dataset.code;
      editor.focus();
    });
  });

  // Preload Pyodide after 1s
  setTimeout(() => {
    PyodideRunner.preload(setStatus).catch(() => {});
  }, 1000);
})();
