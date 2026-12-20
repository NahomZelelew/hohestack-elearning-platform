import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import CodeMirror from '@uiw/react-codemirror';
import { html as htmlLang } from '@codemirror/lang-html';
import { css as cssLang } from '@codemirror/lang-css';
import { javascript } from '@codemirror/lang-javascript';
import { vscodeDark } from '@uiw/codemirror-theme-vscode';
import { api, getErrorMessage } from '../../lib/api';
import { Alert, Button } from '../ui/ui';

const FILES = [
  { key: 'html', name: 'index.html', dot: 'bg-orange-400', extensions: [htmlLang()] },
  { key: 'css', name: 'styles.css', dot: 'bg-sky-400', extensions: [cssLang()] },
  { key: 'js', name: 'script.js', dot: 'bg-yellow-300', extensions: [javascript()] },
];

const BLOCKED_TAGS = new Set([
  'SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'LINK', 'META', 'BASE', 'FORM',
]);

function sanitizeHtml(dirty = '') {
  if (!dirty) return '';
  const doc = new DOMParser().parseFromString(String(dirty), 'text/html');
  doc.body.querySelectorAll('*').forEach((el) => {
    if (BLOCKED_TAGS.has(el.tagName)) {
      el.remove();
      return;
    }
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim().toLowerCase();
      if (
        name.startsWith('on') ||
        ((name === 'href' || name === 'src') && /^(javascript|data|vbscript):/.test(val))
      ) {
        el.removeAttribute(attr.name);
      }
    }
  });
  return doc.body.innerHTML;
}

const HARNESS = String.raw`
(function (cfg) {
  var send = parent.postMessage.bind(parent), logs = [], sent = 0, done = false;
  document.currentScript.remove();

  function post(msg) { msg.runId = cfg.runId; send(msg, '*'); }
  function fmt(v) {
    if (typeof v === 'string') return v;
    if (v instanceof Error) return v.name + ': ' + v.message;
    try { var s = JSON.stringify(v); return s === undefined ? String(v) : s; }
    catch (e) { return String(v); }
  }
  function emit(level, text) {
    if (level !== 'uncaught' && logs.length < 1000) logs.push(text);
    if (sent++ < 300) post({ type: 'console', level: level, text: text.slice(0, 2000) });
  }
  ['log', 'warn', 'error'].forEach(function (level) {
    console[level] = function () { emit(level, Array.from(arguments).map(fmt).join(' ')); };
  });
  window.addEventListener('error', function (e) { emit('uncaught', e.message); });
  window.addEventListener('unhandledrejection', function (e) { emit('uncaught', 'Unhandled rejection: ' + fmt(e.reason)); });

  function toRgb(color) {
    var probe = document.createElement('i');
    probe.style.color = color;
    document.documentElement.appendChild(probe);
    var out = getComputedStyle(probe).color;
    probe.remove();
    return out;
  }
  function normalize(value) {
    var v = String(value).trim();
    if (CSS.supports('color', v)) return toRgb(v);
    return v.replace(/#[0-9a-f]{3,8}\b/gi, function (hex) { return toRgb(hex); });
  }
  function same(a, b) {
    if (Object.is(a, b)) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    var keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every(function (k) {
      return Object.prototype.hasOwnProperty.call(b, k) && same(a[k], b[k]);
    });
  }
  function find(selector) { return document.querySelector(selector); }
  function textOf(selector) { var el = find(selector); return (el && el.textContent) || ''; }

  async function check(t) {
    switch (t.type) {
      case 'selector_exists':
        return [Boolean(find(t.selector)), 'No element matches ' + t.selector];
      case 'text_includes':
        return [textOf(t.selector).includes(t.value), t.selector + ' should include "' + t.value + '"'];
      case 'text_equals':
        return [textOf(t.selector).trim() === String(t.value).trim(), t.selector + ' should read "' + t.value + '"'];
      case 'css_property': {
        var el = find(t.selector);
        if (!el) return [false, 'No element matches ' + t.selector];
        var actual = getComputedStyle(el).getPropertyValue(t.property).trim();
        return [normalize(actual) === normalize(t.value), t.property + ' is "' + actual + '", expected "' + t.value + '"'];
      }
      case 'js_return': {
        var result = await Promise.race([
          Promise.resolve((0, eval)(t.call)),
          new Promise(function (_, reject) { setTimeout(function () { reject(new Error('Timed out')); }, 1000); })
        ]);
        return [same(result, t.expect), t.call + ' returned ' + fmt(result) + ', expected ' + fmt(t.expect)];
      }
      case 'console_includes':
        return [logs.join('\n').includes(String(t.value)), 'Console should include "' + t.value + '"'];
      case 'contains':
        return [String(cfg.source || '').includes(String(t.value)), 'Code should include "' + t.value + '"'];
      case 'regex':
        return [new RegExp(String(t.value), 'm').test(String(cfg.source || '')), 'Code did not match expected pattern'];
      default:
        return [false, 'Unknown test type: ' + t.type];
    }
  }

  async function run() {
    if (done) return;
    done = true;
    document.querySelectorAll('script[data-user]').forEach(function (s) { s.remove(); });
    var results = [];
    for (var i = 0; i < cfg.tests.length; i++) {
      var t = cfg.tests[i], passed = false, message = '';
      try { var out = await check(t); passed = out[0]; message = passed ? '' : out[1]; }
      catch (e) { message = fmt(e); }
      results.push({ name: t.label || t.name || t.description || 'Test ' + (i + 1), type: t.type, passed: passed, message: message });
    }
    post({ type: 'result', results: results });
  }
  window.addEventListener('load', function () { setTimeout(run, 100); });
  document.addEventListener('DOMContentLoaded', function () { setTimeout(run, 1500); });
})
`;

function buildSrcDoc({ html, css, js }, tests, runId) {
  const source = [html, css, js].filter(Boolean).join('\n');
  const config = JSON.stringify({ runId, tests, source }).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<script>${HARNESS}(${config});</script>
<style>${css.replace(/<\/style/gi, '<\\/style')}</style>
</head>
<body>
${html}
<script data-user>${js.replace(/<\/script/gi, '<\\/script')}</script>
</body>
</html>`;
}

function Playground({ exercise, onSubmitted, onCodeChange }) {
  const [code, setCode] = useState(() => ({
    html: exercise.submittedHtml ?? exercise.starterHtml ?? '',
    css: exercise.submittedCss ?? exercise.starterCss ?? '',
    js: exercise.submittedJs ?? exercise.starterJs ?? '',
  }));
  const [file, setFile] = useState(() => {
    if (exercise.starterHtml) return 'html';
    if (exercise.starterCss && !exercise.starterJs) return 'css';
    return 'js';
  });
  const [fontSize, setFontSize] = useState(14);
  const [fullscreen, setFullscreen] = useState(false);
  const [panel, setPanel] = useState('tests');
  const [run, setRun] = useState(null);
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState(null);
  const [logs, setLogs] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [outcome, setOutcome] = useState(null);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    if (!onCodeChange) return;
    const activeCode =
      exercise.exerciseType === 'html_css_js'
        ? [
            code.html && `<!-- index.html -->\n${code.html}`,
            code.css && `/* styles.css */\n${code.css}`,
            code.js && `// script.js\n${code.js}`,
          ]
            .filter(Boolean)
            .join('\n\n')
        : code.js || code.html || code.css || '';
    onCodeChange(activeCode);
  }, [code, exercise.exerciseType, onCodeChange]);  

  const iframeRef = useRef(null);
  const runIdRef = useRef('');
  const pendingRef = useRef(null);

  const settle = useCallback((value) => {
    const pending = pendingRef.current;
    if (!pending) return;
    clearTimeout(pending.timer);
    pendingRef.current = null;
    setRunning(false);
    pending.resolve(value);
  }, []);

  /* Resolves with test results, or null on timeout / when replaced by a newer run. */
  const execute = useCallback(
    (source) => {
      settle(null);
      const runId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      runIdRef.current = runId;
      setLogs([]);
      setResults(null);
      setRunning(true);
      return new Promise((resolve) => {
        const timer = setTimeout(() => {
          settle(null);
          setError('The run timed out after 4 seconds. Check for long loops, then run again.');
        }, 4000);
        pendingRef.current = { resolve, timer };
        setRun({ id: runId, doc: buildSrcDoc(source, exercise.checkConfig?.tests ?? [], runId) });
      });
    },
    [exercise.checkConfig, settle],
  );

  useEffect(() => {
    const onMessage = (event) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data;
      if (!data || data.runId !== runIdRef.current) return;
      if (data.type === 'console') {
        setLogs((prev) => [...prev.slice(-299), { level: data.level, text: data.text }]);
      } else if (data.type === 'result') {
        setResults(data.results);
        settle(data.results);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [settle]);

  /* Show the initial preview once. */
  useEffect(() => {
    execute(code);
    return () => settle(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRun = () => {
    if (submitting) return;
    setError('');
    execute(code);
  };

  const handleSubmit = async () => {
    const snapshot = { ...code };
    setSubmitting(true);
    setError('');
    setOutcome(null);
    setPanel('tests');
    try {
      const testResults = await execute(snapshot);
      if (!testResults) return;
      const total = testResults.length;
      const passedCount = testResults.filter((t) => t.passed).length;
      const passed = total > 0 && passedCount === total;
      const score = passed ? exercise.points : 0;
      const feedback = passed
        ? `All ${total} tests passed.`
        : `${passedCount} of ${total} tests passed. Fix the failing checks and submit again.`;
      const res = await api.post(`/me/exercises/${exercise.id}/submit`, {
        ...snapshot, passed, score, testResults, feedback,
      });
      setOutcome(res.data.data);
      onSubmitted?.(exercise.id, res.data.data, snapshot);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    const starter = {
      html: exercise.starterHtml ?? '',
      css: exercise.starterCss ?? '',
      js: exercise.starterJs ?? '',
    };
    setCode(starter);
    setOutcome(null);
    setError('');
    execute(starter);
  };

  /* Capture phase, so CodeMirror does not also insert a blank line on Mod+Enter. */
  const runRef = useRef(handleRun);
  runRef.current = handleRun;
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        runRef.current();
      } else if (e.key === 'Escape' && !document.querySelector('.cm-tooltip-autocomplete')) {
        setFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  useEffect(() => {
    if (!fullscreen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [fullscreen]);

  const passedCount = results?.filter((t) => t.passed).length ?? 0;
  const safeInstructions = sanitizeHtml(exercise.instructions);
  const tool = 'rounded px-2 py-1 text-xs text-zinc-400 hover:bg-ink-3 hover:text-white focus-visible:outline-2 focus-visible:outline-lime';
  const tabClass = (active) =>
    `flex items-center gap-2 border-b-2 px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-lime ${
      active ? 'border-lime text-white' : 'border-transparent text-zinc-400 hover:text-white'
    }`;

  const content = (
    <section
      className={
        fullscreen
          ? 'fixed inset-0 z-50 flex w-full flex-col gap-3 overflow-auto bg-ink p-3 text-zinc-200'
          : 'flex w-full flex-col gap-3 text-zinc-200'
      }
    >
      <header className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-xl font-semibold text-white">{exercise.title}</h3>
          <p className="text-sm text-zinc-400">
            {exercise.points} points, {exercise.attemptsCount ?? 0} attempts, best score {exercise.bestScore ?? 0}
            {exercise.passed && <span className="ml-2 font-semibold text-lime">Passed</span>}
          </p>
        </div>
        <div
          className="max-h-40 overflow-auto text-sm leading-relaxed text-zinc-300 [&_code]:text-lime [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5"
          dangerouslySetInnerHTML={{ __html: safeInstructions }}
        />
        {exercise.hint && (
          <div className="text-sm">
            <button type="button" className={tool} aria-expanded={showHint} onClick={() => setShowHint((s) => !s)}>
              {showHint ? 'Hide hint' : 'Show hint'}
            </button>
            {showHint && <p className="mt-1 rounded-lg bg-ink-3 p-3 text-zinc-300">{exercise.hint}</p>}
          </div>
        )}
      </header>

      {error && <Alert type="error">{error}</Alert>}
      {outcome && (
        <div
          role="status"
          className={`rounded-xl border-2 px-4 py-3 text-sm font-semibold ${
            outcome.isCorrect
              ? 'border-lime bg-lime/15 text-lime'
              : 'border-amber-500 bg-amber-500/15 text-amber-200'
          }`}
        >
          Attempt {outcome.attemptNo}: {outcome.feedback} Score {outcome.score} of {exercise.points}.
        </div>
      )}

        <div className={`code-surface flex flex-col overflow-hidden rounded-xl border border-line bg-ink-2 ${
          fullscreen ? 'min-h-[560px] flex-1' : ''
        }`}
      >

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-2">
          <div role="tablist" aria-label="Files" className="flex">
            {FILES.map((f) => (
              <button key={f.key} type="button" role="tab" aria-selected={file === f.key} className={tabClass(file === f.key)} onClick={() => setFile(f.key)}>
                <span className={`size-2 rounded-full ${f.dot}`} />
                {f.name}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 py-2">
            <button type="button" className={tool} aria-label="Decrease font size" onClick={() => setFontSize((s) => Math.max(11, s - 1))}>A-</button>
            <button type="button" className={tool} aria-label="Increase font size" onClick={() => setFontSize((s) => Math.min(24, s + 1))}>A+</button>
            <Button variant="ghost" onClick={() => setFullscreen((f) => !f)}>{fullscreen ? 'Exit fullscreen' : 'Expand'}</Button>
            <Button variant="ghost" onClick={handleReset} disabled={submitting}>Reset</Button>
            <span title="Ctrl+Enter or Cmd+Enter">
              <Button variant="ghost" onClick={handleRun} loading={running && !submitting} disabled={submitting}>Run Code</Button>
            </span>
            <Button variant="primary" onClick={handleSubmit} loading={submitting} disabled={submitting}>Submit Solution</Button>
          </div>
        </div>

        <div
          className={`grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] lg:grid-rows-[minmax(0,1fr)] ${
            fullscreen ? 'lg:min-h-0 lg:flex-1' : 'lg:h-[75vh] lg:min-h-[560px]'
          }`}
        >
          <div className="h-[320px] min-w-0 border-line bg-[#1e1e1e] sm:h-[420px] lg:h-auto lg:min-h-0 lg:border-r">
            {FILES.map((f) => (
              <div key={f.key} className={file === f.key ? 'h-full' : 'hidden'}>
                <CodeMirror
                  value={code[f.key]}
                  height="100%"
                  className="h-full"
                  style={{ fontSize }}
                  theme={vscodeDark}
                  extensions={f.extensions}
                  aria-label={f.name}
                  onChange={(value) => setCode((prev) => ({ ...prev, [f.key]: value }))}
                />
              </div>
            ))}
          </div>

          <div className="grid min-h-[480px] min-w-0 grid-rows-2 border-t border-line sm:h-[600px] lg:h-auto lg:min-h-0 lg:border-t-0">
            <div className="min-h-0 bg-white">
              {run && (
                <iframe
                  key={run.id}
                  ref={iframeRef}
                  sandbox="allow-scripts"
                  title="Live preview"
                  srcDoc={run.doc}
                  className="h-full w-full border-0 bg-white"
                />
              )}
            </div>

            <div className="flex min-h-0 flex-col border-t border-line">
              <div className="flex items-center border-b border-line px-2">
                <button type="button" className={tabClass(panel === 'tests')} onClick={() => setPanel('tests')}>Test Results</button>
                <button type="button" className={tabClass(panel === 'console')} onClick={() => setPanel('console')}>
                  Console
                  <span className="rounded-full bg-ink-3 px-2 text-xs">{logs.length}</span>
                </button>
                {panel === 'console' && (
                  <button type="button" className={`${tool} ml-auto`} onClick={() => setLogs([])}>Clear</button>
                )}
              </div>

              <div className="min-h-0 flex-1 overflow-auto p-3 text-sm" aria-live="polite">
                {panel === 'tests' ? (
                  running ? (
                    <p className="text-zinc-400">Running tests…</p>
                  ) : !results?.length ? (
                    <p className="text-zinc-400">{results ? 'This exercise has no tests.' : 'Run your code to see results.'}</p>
                  ) : (
                    <>

                    <p className={`mb-2 font-semibold ${passedCount === results.length ? 'text-lime' : 'text-white'}`}>
                      {passedCount} of {results.length} tests passed
                    </p>
                    <ul className="space-y-2">
                      {results.map((t, i) => (
                        <li key={i} className="flex items-start gap-3 rounded-lg bg-ink-3 p-2">
                          <span className={`rounded px-2 py-0.5 text-xs font-bold ${t.passed ? 'bg-lime text-ink' : 'bg-red-500/20 text-red-300'}`}>
                            {t.passed ? 'Pass' : 'Fail'}
                          </span>
                          <div className="min-w-0 break-words">
                            <p>{t.name}</p>
                            {t.message && <p className="text-xs text-zinc-400">{t.message}</p>}
                          </div>
                        </li>
                      ))}
                    </ul>
                    </>
                  )
                ) : logs.length === 0 ? (
                  <p className="text-zinc-400">No messages yet. console.log output appears here.</p>
                ) : (
                  <ul className="font-mono text-xs">
                    {logs.map((log, i) => (
                      <li
                        key={i}
                        className={`whitespace-pre-wrap break-words border-b border-line py-1 ${
                          log.level === 'warn' ? 'text-amber-300' : log.level === 'log' ? 'text-zinc-200' : 'text-red-300'
                        }`}
                      >
                        {log.text}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );

  return fullscreen ? createPortal(content, document.body) : content;
}

export default function CodePlayground({ exercise, onSubmitted, onCodeChange }) {
  return <Playground key={exercise.id} exercise={exercise} onSubmitted={onSubmitted} onCodeChange={onCodeChange} />;
}
