/**
 * Pyodide 공용 러너
 * - 싱글턴 인스턴스 관리
 * - stdout/stderr 캡처
 * - 간단한 실행 API 제공
 */
(function () {
  'use strict';

  const PYODIDE_VERSION = 'v0.26.4';
  const PYODIDE_URL = `https://cdn.jsdelivr.net/pyodide/${PYODIDE_VERSION}/full/pyodide.js`;

  let pyodideInstance = null;
  let pyodideLoading = null;
  let capturedOutput = '';

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) return resolve();
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  async function getPyodide(statusFn) {
    if (pyodideInstance) return pyodideInstance;
    if (pyodideLoading) return pyodideLoading;

    pyodideLoading = (async () => {
      statusFn && statusFn('Pyodide 로딩 중… (최초 1회 ~5초)');
      await loadScript(PYODIDE_URL);
      const pyodide = await window.loadPyodide({
        indexURL: `https://cdn.jsdelivr.net/pyodide/${PYODIDE_VERSION}/full/`,
        stdout: (text) => {
          capturedOutput += text + '\n';
        },
        stderr: (text) => {
          capturedOutput += text + '\n';
        },
      });
      pyodideInstance = pyodide;
      statusFn && statusFn('');
      return pyodide;
    })();

    return pyodideLoading;
  }

  async function runPython(code, options) {
    options = options || {};
    const statusFn = options.onStatus;
    const py = await getPyodide(statusFn);

    capturedOutput = '';

    // Redirect stdout/stderr through Python
    const wrapped = `
import sys
from io import StringIO
_buf = StringIO()
_old_out, _old_err = sys.stdout, sys.stderr
sys.stdout = _buf
sys.stderr = _buf
try:
${code.split('\n').map(l => '    ' + l).join('\n')}
except Exception as e:
    import traceback
    traceback.print_exc()
finally:
    sys.stdout = _old_out
    sys.stderr = _old_err
_result = _buf.getvalue()
_result
`;

    try {
      statusFn && statusFn('실행 중…');
      const result = await py.runPythonAsync(wrapped);
      statusFn && statusFn('');
      return { success: true, output: result || capturedOutput, error: null };
    } catch (e) {
      statusFn && statusFn('');
      return { success: false, output: capturedOutput, error: e.message };
    }
  }

  // Load a Python package (e.g., numpy, pandas)
  async function loadPackages(packages, statusFn) {
    const py = await getPyodide(statusFn);
    statusFn && statusFn(`패키지 로딩: ${packages.join(', ')}…`);
    await py.loadPackage(packages);
    statusFn && statusFn('');
  }

  window.PyodideRunner = {
    run: runPython,
    ready: () => !!pyodideInstance,
    loadPackages: loadPackages,
    preload: (statusFn) => getPyodide(statusFn),
  };
})();
