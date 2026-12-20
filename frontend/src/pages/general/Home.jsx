import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as THREE from 'three';
import { AnimatePresence, motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { roleHome } from '../../lib/roles';
import CourseThumbnail from '../../components/ui/CourseThumbnail';
import { TiltCard3D, RevealSection, StaggerGrid, StaggerItem } from '../../components/ui/MotionPrimitives';

// Data

const TRACKS = {
  'full-stack-web-engineering': {
    name: 'Full Stack Web',
    tag: 'Web Architecture',
    mode: 'web',
    blurb: 'Design responsive interfaces, build REST APIs, and model relational and document databases.',
    stack: ['HTML', 'CSS', 'JavaScript', 'React', 'Node.js', 'Express', 'MySQL', 'MongoDB', 'PostgreSQL'],
    slugs: ['html', 'css', 'javascript', 'react-js', 'node-js', 'express-js', 'mysql', 'mongodb', 'postgresql'],
  },
  'ai-engineering-cloud': {
    name: 'AI & Cloud Engineering',
    tag: 'Applied Intelligence',
    mode: 'ai',
    blurb: 'Build production Python services, vector retrieval pipelines, tool calling agents, and cloud containers.',
    stack: ['Python', 'FastAPI', 'LLM APIs', 'Embeddings', 'RAG', 'LangGraph', 'Docker'],
    slugs: ['python', 'git-github-linux-apis', 'python-fastapi', 'ai-ml-fundamentals', 'llms-prompt-engineering', 'llm-apis-hugging-face', 'embeddings-vector-db', 'rag-development', 'ai-agents-langgraph', 'docker-cloud-deployment'],
  },
  'mobile-app-development': {
    name: 'Mobile Apps',
    tag: 'iOS & Android',
    mode: 'web',
    blurb: 'Ship cross platform mobile apps with React Native and Flutter or build native Android UIs in Kotlin.',
    stack: ['React Native', 'Expo', 'Flutter', 'Dart', 'Kotlin'],
    slugs: ['react-native-expo', 'flutter-dart', 'kotlin-jetpack-compose'],
  },
  'kids-explorer': {
    name: 'Kids Explorer',
    tag: 'Ages 7 to 14',
    mode: 'kids',
    blurb: 'Guided coding quests covering logic, first websites, and Python games with built in family controls.',
    highlights: ['Parent PIN Protection', 'Daily Screen Time Guard'],
    stack: ['Logic Quests', 'Web Creator', 'Python Games'],
    slugs: ['kids-logic-coding', 'kids-web-creator', 'kids-python-game-lab'],
  },
};
const TRACK_ORDER = Object.keys(TRACKS);
const LEVELS = ['all', 'beginner', 'intermediate', 'advanced'];

const MODES = [
  {
    id: 'web',
    label: 'Web Stack',
    eyebrow: 'Hands on Engineering Platform',
    titlePrefix: 'Write code that ',
    titleAccent: 'ships',
    titleSuffix: '. Verify every skill.',
    summary: 'Practice frontend, backend, and database development inside a live browser sandbox. Pass automated checks to earn verifiable certificates.',
    cta: 'Explore Web & Mobile',
    track: 'full-stack-web-engineering',
    hud: ['Frontend UI & React', 'REST APIs & Node.js', 'SQL & NoSQL Databases'],
    stat: '9 courses',
  },
  {
    id: 'ai',
    label: 'AI & Cloud',
    eyebrow: 'Production AI Curriculum',
    titlePrefix: 'Build ',
    titleAccent: 'AI systems',
    titleSuffix: ' ready for real traffic.',
    summary: 'Move from Python fundamentals to vector search, retrieval pipelines, and cloud deployment through tested coding labs.',
    cta: 'Explore AI & Cloud',
    track: 'ai-engineering-cloud',
    hud: ['Python & FastAPI', 'RAG & Vector Search', 'Agents & Cloud Deploy'],
    stat: '10 courses',
  },
  {
    id: 'kids',
    label: 'Kids Explorer',
    eyebrow: 'Guided Track for Ages 7 to 14',
    titlePrefix: 'Turn curiosity into ',
    titleAccent: 'real code',
    titleSuffix: '.',
    summary: 'Young learners build logic puzzles, first web pages, and Python games with built in parent PIN controls and daily screen limits.',
    cta: 'Explore Kids Track',
    track: 'kids-explorer',
    hud: ['Visual Logic Quests', 'First Web Pages', 'Python Mini Games'],
    stat: 'Ages 7 to 14',
  },
];
const MODE_IDS = MODES.map((m) => m.id);

const NAV = [
  ['Architecture', 'architecture'],
  ['Tracks', 'tracks'],
  ['Curriculum', 'catalog'],
  ['Live Lab', 'sandbox'],
];

const STAGES = [
  ['01', 'Read & Watch', 'Short lessons with written explanations, code samples and safe video embeds.'],
  ['02', 'Code in Sandbox', 'Every lesson has an editor beside it. Change the code, run it, see what happens.'],
  ['03', 'Pass Automated Tests', 'Exercises are graded in a sandboxed iframe and quizzes check what stuck.'],
  ['04', 'Earn QR-Verified PDF', 'Finish a course, download your certificate, and anyone can scan it to verify.'],
];

function trackOf(c) {
  if (c.audience === 'kids') return 'kids-explorer';
  const bySlug = TRACK_ORDER.find((k) => TRACKS[k].slugs.includes(c.slug));
  if (bySlug) return bySlug;
  const cat = String(c.category_name || c.category_slug || '').toLowerCase();
  if (cat.includes('kid')) return 'kids-explorer';
  if (cat.includes('ai') || cat.includes('cloud') || cat.includes('data') || cat.includes('machine')) return 'ai-engineering-cloud';
  if (cat.includes('mobile') || cat.includes('android') || cat.includes('ios')) return 'mobile-app-development';
  return 'full-stack-web-engineering';
}

function fmtDuration(min) {
  if (!min) return '—';
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return m + 'm';
  return h + 'h' + (m ? ' ' + m + 'm' : '');
}

// 3D hero stage
const PAL = {
  dark: { line: 0xe8e8e2, dim: 0x7c7f73, accent: 0xc6f432 },
  light: { line: 0x15160f, dim: 0x7a7d70, accent: 0x4f6f00 },
};
const ease = (x) => x * x * (3 - 2 * x);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function HeroStage({ mode, theme, reduce, scrollRef, onCycle, children }) {
  const wrapRef = useRef(null);
  const hostRef = useRef(null);
  const live = useRef({ mode, theme, reduce, onCycle });
  const controls = useRef({ refresh() {} });
  const [noGL, setNoGL] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current;
    const host = hostRef.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (err) {
      setNoGL(true);
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.setAttribute('aria-hidden', 'true');
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 0.4, 9.5);
    const root = new THREE.Group();
    scene.add(root);

    const tracked = [];
    const fade = { web: 0, ai: 0, kids: 0 };
    const reg = (m, role, base, owner) => {
      m.transparent = true;
      m.opacity = base;
      tracked.push({ m, role, base, owner });
      return m;
    };
    const L = (role, base, owner) => reg(new THREE.LineBasicMaterial({ color: 0xffffff }), role, base, owner);
    const M = (role, base, owner) => reg(new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, depthWrite: false }), role, base, owner);
    const G = { web: new THREE.Group(), ai: new THREE.Group(), kids: new THREE.Group() };
    Object.values(G).forEach((g) => root.add(g));

    // Web: layered code planes 
    const planeGeo = new THREE.PlaneGeometry(4.4, 2.7);
    const edgeGeo = new THREE.EdgesGeometry(planeGeo);
    const barGeo = new THREE.BoxGeometry(1, 0.075, 0.012);
    const wLine = L('line', 0.75, 'web');
    const wFill = M('accent', 0.05, 'web');
    const wAcc = M('accent', 0.9, 'web');
    const wDim = M('dim', 0.7, 'web');
    const widths = [1.6, 0.9, 2.2, 1.2, 1.9, 0.7, 1.4];
    const layers = [];
    for (let i = 0; i < 5; i += 1) {
      const layer = new THREE.Group();
      layer.add(new THREE.LineSegments(edgeGeo, wLine), new THREE.Mesh(planeGeo, wFill));
      for (let k = 0; k < 5; k += 1) {
        const w = widths[(i * 3 + k * 2) % widths.length];
        const bar = new THREE.Mesh(barGeo, k % 3 === 0 ? wAcc : wDim);
        bar.scale.x = w;
        bar.position.set(-1.9 + w / 2 + (k % 2) * 0.35, 0.85 - k * 0.32, 0.01);
        layer.add(bar);
      }
      G.web.add(layer);
      layers.push(layer);
    }
    // AI: layered neural graph with travelling signals
    const nodeGeo = new THREE.SphereGeometry(0.1, 16, 12);
    const aiNode = M('accent', 0.95, 'ai');
    const aiEdge = L('dim', 0.35, 'ai');
    const nodes = [3, 5, 5, 3].map((n, li) => Array.from({ length: n }, (_, j) => {
      const p = new THREE.Vector3((li - 1.5) * 1.9, (j - (n - 1) / 2) * 0.85, Math.sin(li * 2.1 + j * 1.7) * 0.6);
      const s = new THREE.Mesh(nodeGeo, aiNode);
      s.position.copy(p);
      G.ai.add(s);
      return p;
    }));
    const pts = [];
    const edges = [];
    for (let li = 0; li < 3; li += 1) {
      nodes[li].forEach((a) => nodes[li + 1].forEach((b) => {
        pts.push(a.x, a.y, a.z, b.x, b.y, b.z);
        edges.push([a, b]);
      }));
    }
    G.ai.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), aiEdge));
    const sigGeo = new THREE.SphereGeometry(0.06, 12, 8);
    const sigMat = M('line', 1, 'ai');
    const signals = Array.from({ length: 7 }, (_, i) => {
      const s = new THREE.Mesh(sigGeo, sigMat);
      G.ai.add(s);
      return { s, e: (i * 13) % edges.length, t: i / 7 };
    });

    // Kids: toy block pyramid
    const boxGeo = new THREE.BoxGeometry(0.86, 0.86, 0.86);
    const boxEdge = new THREE.EdgesGeometry(boxGeo);
    const kLine = L('line', 0.8, 'kids');
    const kAcc = M('accent', 0.6, 'kids');
    const kDim = M('dim', 0.16, 'kids');
    [[3, 0], [2, 1], [1, 2]].forEach(([n, y]) => {
      for (let x = 0; x < n; x += 1) {
        for (let z = 0; z < n; z += 1) {
          const b = new THREE.Group();
          b.add(new THREE.Mesh(boxGeo, (x + z + y) % 3 === 0 ? kAcc : kDim), new THREE.LineSegments(boxEdge, kLine));
          b.position.set((x - (n - 1) / 2) * 0.95, (y - 1) * 0.95, (z - (n - 1) / 2) * 0.95);
          G.kids.add(b);
        }
      }
    });

    const ringMat = M('accent', 0.5, 'all');
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.012, 8, 160), ringMat);
    ring1.rotation.x = Math.PI / 2;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.01, 8, 140), ringMat);
    ring2.rotation.set(1.1, 0.5, 0);
    root.add(ring1, ring2);
    const orbitGeo = new THREE.OctahedronGeometry(0.09);
    const orbitMat = M('line', 0.9, 'all');
    const orbit = Array.from({ length: 8 }, () => {
      const o = new THREE.Mesh(orbitGeo, orbitMat);
      root.add(o);
      return o;
    });

    const recolor = () => {
      const p = PAL[live.current.theme === 'light' ? 'light' : 'dark'];
      tracked.forEach((t) => t.m.color.setHex(p[t.role] || p.line));
    };

    const st = { yaw: 0.5, pitch: 0.18, tyaw: 0.5, tpitch: 0.18, px: 0, py: 0, ptx: 0, pty: 0, drag: false, moved: 0, lx: 0, ly: 0, spread: 0 };

    const update = (dt, time) => {
      const { mode: active, reduce: still } = live.current;
      const k = (rate) => (still ? 1 : Math.min(1, dt * rate));
      Object.keys(G).forEach((key) => {
        const target = key === active ? 1 : 0;
        fade[key] += (target - fade[key]) * k(4.5);
        if (Math.abs(target - fade[key]) < 0.002) fade[key] = target;
        const f = ease(fade[key]);
        G[key].visible = f > 0.01;
        G[key].scale.setScalar(0.6 + 0.4 * f);
        G[key].rotation.y = (1 - f) * 1.4;
      });
      tracked.forEach((t) => {
        t.m.opacity = t.base * (t.owner === 'all' ? 1 : ease(fade[t.owner]));
      });
      st.spread += ((still ? 0 : scrollRef.current || 0) - st.spread) * k(6);
      layers.forEach((l, i) => {
        l.position.z = (i - 2) * (0.42 + st.spread * 1.1);
      });
      st.px += (st.ptx - st.px) * k(5);
      st.py += (st.pty - st.py) * k(5);
      if (!still && !st.drag) st.tyaw += dt * 0.12;
      st.yaw += (st.tyaw - st.yaw) * k(6);
      st.pitch += (st.tpitch - st.pitch) * k(6);
      root.rotation.y = st.yaw + st.px * 0.22;
      root.rotation.x = st.pitch + st.py * 0.1;
      ring1.rotation.z = time * 0.2;
      ring2.rotation.z = -time * 0.15;
      orbit.forEach((o, i) => {
        const a = time * 0.35 + (i / orbit.length) * Math.PI * 2;
        o.position.set(Math.cos(a) * 3.4, Math.sin(a * 2) * 0.3, Math.sin(a) * 3.4);
        o.rotation.set(time, time * 0.7, 0);
      });
      if (!still) {
        signals.forEach((g) => {
          g.t += dt * 0.5;
          if (g.t >= 1) {
            g.t = 0;
            g.e = (g.e + 17) % edges.length;
          }
          g.s.position.lerpVectors(edges[g.e][0], edges[g.e][1], g.t);
        });
      }
    };

    let raf = 0;
    let last = performance.now();
    let onScreen = true;
    const tick = (now) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      update(dt, now / 1000);
      renderer.render(scene, camera);
      if (!live.current.reduce && onScreen) raf = requestAnimationFrame(tick);
    };
    const kick = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const setVars = () => {
      wrap.style.setProperty('--px', st.ptx.toFixed(3));
      wrap.style.setProperty('--py', st.pty.toFixed(3));
    };
    const interactive = (t) => t.closest && t.closest('button,a,input,[data-nodrag]');
    const onDown = (e) => {
      if (interactive(e.target)) return;
      st.drag = true;
      st.moved = 0;
      st.lx = e.clientX;
      st.ly = e.clientY;
      if (wrap.setPointerCapture) wrap.setPointerCapture(e.pointerId);
    };
    const onMove = (e) => {
      const r = wrap.getBoundingClientRect();
      st.ptx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      st.pty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      setVars();
      if (st.drag) {
        const dx = e.clientX - st.lx;
        const dy = e.clientY - st.ly;
        st.moved += Math.abs(dx) + Math.abs(dy);
        st.lx = e.clientX;
        st.ly = e.clientY;
        st.tyaw += dx * 0.008;
        st.tpitch = clamp(st.tpitch + dy * 0.005, -0.6, 0.8);
      }
      kick();
    };
    const onUp = (e) => {
      if (!st.drag) return;
      st.drag = false;
      if (st.moved < 6) live.current.onCycle();
      if (wrap.releasePointerCapture) wrap.releasePointerCapture(e.pointerId);
      kick();
    };
    const onLeave = () => {
      st.ptx = 0;
      st.pty = 0;
      setVars();
      kick();
    };
    wrap.addEventListener('pointerdown', onDown);
    wrap.addEventListener('pointermove', onMove);
    wrap.addEventListener('pointerup', onUp);
    wrap.addEventListener('pointercancel', onUp);
    wrap.addEventListener('pointerleave', onLeave);

    const resize = () => {
      const w = host.clientWidth || 1;
      const h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = w / h < 0.9 ? 55 : 42;
      camera.updateProjectionMatrix();
      kick();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) kick();
    });
    io.observe(wrap);

    controls.current.refresh = () => {
      recolor();
      kick();
    };
    recolor();
    resize();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      wrap.removeEventListener('pointerdown', onDown);
      wrap.removeEventListener('pointermove', onMove);
      wrap.removeEventListener('pointerup', onUp);
      wrap.removeEventListener('pointercancel', onUp);
      wrap.removeEventListener('pointerleave', onLeave);
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) [].concat(o.material).forEach((m) => m.dispose());
      });
      renderer.dispose();
      if (renderer.forceContextLoss) renderer.forceContextLoss();
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
      controls.current.refresh = () => {};
    };
  }, [scrollRef]);

  useEffect(() => {
    live.current = { ...live.current, mode, theme, reduce };
    controls.current.refresh();
  }, [mode, theme, reduce]);

  useEffect(() => {
    live.current.onCycle = onCycle;
  });

  return (
    <div
    ref={wrapRef}
    className="relative h-[320px] w-full min-w-0 select-none overflow-hidden rounded-2xl border border-line bg-ink-2 sm:h-[460px] lg:h-[560px]"
      style={{ touchAction: 'pan-y' }}
      role="group"
      aria-label="Interactive 3D model of the current learning track. Drag to rotate."
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{ backgroundImage: 'linear-gradient(var(--color-line, rgba(128,128,128,.25)) 1px, transparent 1px), linear-gradient(90deg, var(--color-line, rgba(128,128,128,.25)) 1px, transparent 1px)', backgroundSize: '48px 48px' }}
      />
      <div ref={hostRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />
      {noGL && (
        <p className="absolute inset-0 grid place-items-center p-8 text-center font-mono text-sm text-fg-muted">
          WebGL is not available in this browser, so the 3D model can't load. The rest of the page works normally.
        </p>
      )}
      {children}
    </div>
  );
}

// Live lab: split-pane editor + runner

const STARTERS = {
  html: [
    '<style>',
    '  body { font-family: system-ui, sans-serif; margin: 0; padding: 24px; background: #0e0f0a; color: #f2f2ec; }',
    '  .card { max-width: 280px; padding: 20px; border: 1px solid #c6f432; }',
    '  button { background: #c6f432; border: 0; padding: 8px 14px; font-weight: 600; }',
    '</style>',
    '<div class="card">',
    '  <h2>Hello, HoheStack</h2>',
    '  <p>Edit the HTML or CSS on the left.</p>',
    '  <button>Start lesson</button>',
    '</div>',
  ].join('\n'),
  js: [
    "const lessons = [",
    "  { title: 'HTML basics', minutes: 40 },",
    "  { title: 'CSS layout', minutes: 55 },",
    "  { title: 'JavaScript functions', minutes: 70 },",
    "];",
    "",
    "const total = lessons.reduce((sum, l) => sum + l.minutes, 0);",
    "lessons.forEach((l) => console.log(l.title + ': ' + l.minutes + ' min'));",
    "console.log('Total: ' + total + ' minutes');",
  ].join('\n'),
  py: [
    'def fizzbuzz(n):',
    '    for i in range(1, n + 1):',
    '        if i % 15 == 0:',
    '            print("FizzBuzz")',
    '        elif i % 3 == 0:',
    '            print("Fizz")',
    '        elif i % 5 == 0:',
    '            print("Buzz")',
    '        else:',
    '            print(i)',
    '',
    'fizzbuzz(15)',
  ].join('\n'),
};
const LAB_TABS = [['html', 'HTML/CSS'], ['js', 'JavaScript'], ['py', 'Python']];

const WORKER_SRC = [
  "var fetch=undefined,XMLHttpRequest=undefined,importScripts=undefined,WebSocket=undefined;",
  "var send=function(l,a){postMessage({level:l,text:a.map(function(x){try{return typeof x==='string'?x:JSON.stringify(x)}catch(e){return String(x)}}).join(' ')})};",
  "['log','info','warn','error'].forEach(function(k){console[k]=function(){send(k,[].slice.call(arguments))}});",
  "onmessage=function(e){try{(0,eval)(e.data)}catch(err){send('error',[String(err)])}postMessage({done:1})};",
].join('\n');

const PY_PRELUDE = "var print=function(){console.log([].slice.call(arguments).map(function(x){return x===true?'True':x===false?'False':x===null?'None':Array.isArray(x)?'['+x.map(function(y){return typeof y==='string'?\"'\"+y+\"'\":y}).join(', ')+']':String(x)}).join(' '))};var len=function(x){return x.length};var str=String;var int=function(x){return parseInt(x,10)};var float=Number;var abs=Math.abs;var round=Math.round;var range=function(a,b,s){if(b===undefined){b=a;a=0}s=s||1;var r=[];for(var i=a;s>0?i<b:i>b;i+=s)r.push(i);return r};var sum=function(a){return a.reduce(function(p,c){return p+c},0)};\n";

// Small Python-subset translator: def, for/while/if/elif/else, f-strings, print, lists, dicts.
function pyToJs(src) {
  const swap = (s) => s
    .replace(/\bTrue\b/g, 'true').replace(/\bFalse\b/g, 'false').replace(/\bNone\b/g, 'null')
    .replace(/\band\b/g, '&&').replace(/\bor\b/g, '||').replace(/\bnot\s+/g, '!')
    .replace(/\.append\(/g, '.push(')
    .replace(/\bf(["'])(.*?)\1/g, (_, q, body) => '`' + body.replace(/\{/g, '${') + '`');
  const out = [];
  const stack = [0];
  let opened = false;
  src.split('\n').forEach((raw) => {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const indent = raw.match(/^\s*/)[0].replace(/\t/g, '    ').length;
    const line = trimmed.replace(/\s+#.*$/, '');
    if (opened) {
      stack.push(indent);
      opened = false;
    } else {
      while (stack.length > 1 && indent < stack[stack.length - 1]) {
        stack.pop();
        out.push('}');
      }
    }
    let m;
    if ((m = line.match(/^def\s+(\w+)\((.*)\):$/))) {
      out.push('function ' + m[1] + '(' + m[2] + ') {');
      opened = true;
    } else if ((m = line.match(/^for\s+(\w+)\s+in\s+range\((.*)\):$/))) {
      const a = m[2].split(',').map((s) => swap(s.trim()));
      const [from, to, step] = a.length === 1 ? ['0', a[0], '1'] : [a[0], a[1], a[2] || '1'];
      out.push('for (var ' + m[1] + ' = ' + from + '; (' + step + ') > 0 ? ' + m[1] + ' < ' + to + ' : ' + m[1] + ' > ' + to + '; ' + m[1] + ' += ' + step + ') {');
      opened = true;
    } else if ((m = line.match(/^for\s+(\w+)\s+in\s+(.*):$/))) {
      out.push('for (var ' + m[1] + ' of ' + swap(m[2]) + ') {');
      opened = true;
    } else if ((m = line.match(/^while\s+(.*):$/))) {
      out.push('while (' + swap(m[1]) + ') {');
      opened = true;
    } else if ((m = line.match(/^if\s+(.*):$/))) {
      out.push('if (' + swap(m[1]) + ') {');
      opened = true;
    } else if ((m = line.match(/^elif\s+(.*):$/))) {
      out.push('else if (' + swap(m[1]) + ') {');
      opened = true;
    } else if (/^else:$/.test(line)) {
      out.push('else {');
      opened = true;
    } else if (line === 'pass') {
      out.push(';');
    } else if ((m = line.match(/^(\w+)\s*=(?!=)\s*(.*)$/))) {
      out.push('var ' + m[1] + ' = ' + swap(m[2]) + ';');
    } else {
      out.push(swap(line) + ';');
    }
  });
  for (let i = stack.length - 1; i > 0; i -= 1) out.push('}');
  return out.join('\n');
}

function LiveLab() {
  const [tab, setTab] = useState('html');
  const [code, setCode] = useState(STARTERS);
  const [htmlDoc, setHtmlDoc] = useState(STARTERS.html);
  const [lines, setLines] = useState([]);
  const [running, setRunning] = useState(false);
  const workerRef = useRef(null);
  const gutterRef = useRef(null);
  const tabTrap = useRef(true);

  useEffect(() => {
    const t = setTimeout(() => setHtmlDoc(code.html), 400);
    return () => clearTimeout(t);
  }, [code.html]);

  useEffect(() => () => {
    if (workerRef.current) workerRef.current.terminate();
  }, []);

  const push = (entry) => setLines((l) => [...l, entry].slice(-200));

  const run = () => {
    if (tab === 'html') {
      setHtmlDoc(code.html);
      return;
    }
    if (workerRef.current) workerRef.current.terminate();
    setLines([]);
    let src = code[tab];
    if (tab === 'py') {
      try {
        src = PY_PRELUDE + pyToJs(src);
      } catch (err) {
        push({ level: 'error', text: String(err) });
        return;
      }
    }
    const url = URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }));
    const w = new Worker(url);
    URL.revokeObjectURL(url);
    workerRef.current = w;
    setRunning(true);
    const finish = () => {
      clearTimeout(timer);
      w.terminate();
      setRunning(false);
    };
    const timer = setTimeout(() => {
      push({ level: 'error', text: 'Stopped: the code ran for more than 3 seconds. Check for an infinite loop.' });
      finish();
    }, 3000);
    w.onmessage = (e) => {
      if (e.data && e.data.done) {
        push({ level: 'meta', text: 'Finished.' });
        finish();
      } else {
        push(e.data);
      }
    };
    w.onerror = (e) => {
      push({ level: 'error', text: e.message || 'Runtime error' });
      finish();
    };
    w.postMessage(src);
  };

  const onKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      run();
    } else if (e.key === 'Escape') {
      tabTrap.current = false;
    } else if (e.key === 'Tab' && tabTrap.current && !e.shiftKey) {
      e.preventDefault();
      e.target.setRangeText('  ', e.target.selectionStart, e.target.selectionEnd, 'end');
      setCode((c) => ({ ...c, [tab]: e.target.value }));
    }
  };

  const lineCount = code[tab].split('\n').length;

  return (
    <div className="grid overflow-hidden rounded-2xl border border-line bg-ink-2 lg:grid-cols-2">
    <div className="flex min-w-0 flex-col border-b border-line lg:border-b-0 lg:border-r">
      <div className="flex flex-wrap items-center justify-between gap-1 border-b border-line bg-ink-3 pr-1.5">
        <div role="tablist" aria-label="Language" className="flex overflow-x-auto">
          {LAB_TABS.map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={'min-h-10 shrink-0 px-3 font-mono text-xs transition sm:px-4 ' + (tab === id ? 'border-b-2 border-lime text-fg' : 'border-b-2 border-transparent text-fg-muted hover:text-fg')}
            >
              {label}
            </button>
          ))}
        </div>
        <button onClick={run} disabled={running} className="my-1 min-h-8 shrink-0 rounded-lg bg-lime px-3 font-mono text-xs font-semibold text-ink transition hover:opacity-90 disabled:opacity-50">
          {tab === 'html' ? 'Refresh' : running ? 'Running' : 'Run code'}
        </button>
      </div>
      <div className="flex h-[260px] min-h-0 font-mono text-xs leading-6 sm:h-[380px] sm:text-[13px]">
          <div ref={gutterRef} aria-hidden="true" className="w-10 shrink-0 overflow-hidden bg-ink-3 py-3 pr-2 text-right text-fg-muted">
            {Array.from({ length: lineCount }, (_, i) => <div key={i}>{i + 1}</div>)}
          </div>
          <textarea
            aria-label={'Code editor, ' + tab}
            value={code[tab]}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            onChange={(e) => setCode((c) => ({ ...c, [tab]: e.target.value }))}
            onKeyDown={onKeyDown}
            onBlur={() => { tabTrap.current = true; }}
            onScroll={(e) => { if (gutterRef.current) gutterRef.current.scrollTop = e.target.scrollTop; }}
            wrap="off"
            className="h-full w-full resize-none overflow-auto whitespace-pre bg-transparent p-3 text-fg outline-none focus-visible:bg-ink-3/40"
          />
        </div>
        <p className="border-t border-line px-3 py-2 font-mono text-[11px] text-fg-muted">
          Ctrl or Cmd + Enter runs the code. Press Esc, then Tab, to leave the editor.
        </p>
      </div>

      <div className="flex min-w-0 flex-col">
        <div className="flex min-h-10 items-center border-b border-line bg-ink-3 px-4 font-mono text-xs text-fg-muted">
          {tab === 'html' ? 'Live preview' : 'Console'}
        </div>
        {tab === 'html' ? (
          <iframe title="Live preview" sandbox="" srcDoc={htmlDoc} className="h-[260px] w-full bg-white sm:h-[380px]" />
        ) : (
          <div className="h-[260px] overflow-auto bg-ink p-4 font-mono text-xs leading-6 sm:h-[380px] sm:text-[13px]" role="log" aria-live="polite">
            {lines.length === 0 && <p className="text-fg-muted">Run the code to see its output here.</p>}
            {lines.map((l, i) => (
              <div key={i} className={l.level === 'error' ? 'text-red-400' : l.level === 'warn' ? 'text-amber-400' : l.level === 'meta' ? 'text-fg-muted' : 'text-fg'}>
                {l.level === 'meta' ? l.text : '> ' + l.text}
              </div>
            ))}
          </div>
        )}
        {tab === 'py' && (
          <p className="border-t border-line px-3 py-2 font-mono text-[11px] text-fg-muted">
            Python runs through a small in-browser translator covering def, loops, if/elif/else, f-strings, lists and dicts.
          </p>
        )}
      </div>
    </div>
  );
}

// Certificate QR placeholde

function BrandLogo({ size = 34 }) {
  const [imgErr, setImgErr] = useState(false);
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-lime/40 bg-ink-2"
      style={{ width: size, height: size }}
    >
      {!imgErr ? (
        <img
          src="/HoheStack_logo.jpeg"
          alt="HoheStack logo"
          width={size}
          height={size}
          onError={() => setImgErr(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <svg viewBox="0 0 36 36" width={size} height={size} fill="none" aria-hidden="true">
          <rect width="36" height="36" rx="8" fill="#12130D" />
          <path d="M18 6L29 12.2L18 18.4L7 12.2L18 6Z" fill="#C6F432" />
          <path d="M7 18L18 24.2L29 18" stroke="#C6F432" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M7 23.8L18 30L29 23.8" stroke="#F2F2EC" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  );
}

function QrMark() {
  return (
    <div aria-hidden="true" className="shrink-0 rounded-lg border border-line bg-white p-2 shadow-sm">
      <svg viewBox="0 0 84 84" width="68" height="68" fill="none">
        <rect width="84" height="84" fill="#FFFFFF" />
        {/* Top-left finder */}
        <rect x="4" y="4" width="24" height="24" rx="3" stroke="#0E0F0A" strokeWidth="4" />
        <rect x="11" y="11" width="10" height="10" rx="1.5" fill="#0E0F0A" />
        {/* Top-right finder */}
        <rect x="56" y="4" width="24" height="24" rx="3" stroke="#0E0F0A" strokeWidth="4" />
        <rect x="63" y="11" width="10" height="10" rx="1.5" fill="#0E0F0A" />
        {/* Bottom-left finder */}
        <rect x="4" y="56" width="24" height="24" rx="3" stroke="#0E0F0A" strokeWidth="4" />
        <rect x="11" y="63" width="10" height="10" rx="1.5" fill="#0E0F0A" />
        {/* Precision data modules */}
        <rect x="34" y="6" width="6" height="6" rx="1" fill="#0E0F0A" />
        <rect x="44" y="6" width="6" height="14" rx="1" fill="#0E0F0A" />
        <rect x="34" y="18" width="6" height="6" rx="1" fill="#0E0F0A" />
        <rect x="6" y="34" width="14" height="6" rx="1" fill="#0E0F0A" />
        <rect x="26" y="34" width="14" height="6" rx="1" fill="#0E0F0A" />
        <rect x="46" y="34" width="6" height="14" rx="1" fill="#0E0F0A" />
        <rect x="58" y="34" width="12" height="6" rx="1" fill="#0E0F0A" />
        <rect x="74" y="34" width="6" height="14" rx="1" fill="#0E0F0A" />
        <rect x="12" y="44" width="10" height="6" rx="1" fill="#0E0F0A" />
        <rect x="34" y="46" width="6" height="12" rx="1" fill="#0E0F0A" />
        <rect x="56" y="46" width="12" height="6" rx="1" fill="#0E0F0A" />
        <rect x="34" y="64" width="14" height="6" rx="1" fill="#0E0F0A" />
        <rect x="54" y="58" width="8" height="8" rx="1" fill="#0E0F0A" />
        <rect x="68" y="58" width="12" height="6" rx="1" fill="#0E0F0A" />
        <rect x="44" y="74" width="14" height="6" rx="1" fill="#0E0F0A" />
        <rect x="64" y="70" width="16" height="10" rx="1" fill="#0E0F0A" />
      </svg>
    </div>
  );
}

// Page 

export default function Home() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const reduce = !!useReducedMotion();

  const heroRef = useRef(null);
  const scrollRef = useRef(0);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const textY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 70]);
  useEffect(() => scrollYProgress.on('change', (v) => { scrollRef.current = v; }), [scrollYProgress]);

  const [courses, setCourses] = useState([]);
  const [status, setStatus] = useState('loading');
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState('');
  const [track, setTrack] = useState('all');
  const [level, setLevel] = useState('all');
  const [mode, setMode] = useState('web');
  const [heroPaused, setHeroPaused] = useState(false);

  useEffect(() => {
    if (heroPaused) {
      const resume = setTimeout(() => setHeroPaused(false), 8000);
      return () => clearTimeout(resume);
    }
    const timer = setInterval(() => {
      setMode((m) => MODE_IDS[(MODE_IDS.indexOf(m) + 1) % MODE_IDS.length]);
    }, 4500);
    return () => clearInterval(timer);
  }, [heroPaused]);

  useEffect(() => {
    let alive = true;
    setStatus('loading');
    Promise.all([
      api.get('/courses', { params: { page: 1, limit: 20 } }),
      api.get('/courses', { params: { page: 2, limit: 20 } }),
    ])
      .then((responses) => {
        if (!alive) return;
        const seen = new Map();
        responses.forEach((res) => {
          const raw = res.data?.data || res.data?.courses || [];
          (Array.isArray(raw) ? raw : []).forEach((c) => {
            const key = c.slug || c.id;
            if (!seen.has(key)) seen.set(key, c);
          });
        });
        setCourses([...seen.values()]);
        setStatus('ready');
      })
      .catch(() => {
        if (alive) setStatus('error');
      });
    return () => { alive = false; };
  }, [reloadKey]);

  const tagged = useMemo(() => courses.map((c) => ({ ...c, _track: trackOf(c) })), [courses]);
  const counts = useMemo(() => {
    const out = {};
    TRACK_ORDER.forEach((k) => { out[k] = tagged.filter((c) => c._track === k).length; });
    return out;
  }, [tagged]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tagged.filter((c) => {
      if (track !== 'all' && c._track !== track) return false;
      if (level !== 'all' && c.difficulty !== level) return false;
      if (!q) return true;
      return [c.title, c.short_description, c.category_name, c.instructor_name].some((v) => (v || '').toLowerCase().includes(q));
    });
  }, [tagged, query, track, level]);

  const goTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };
  const selectTrack = (key) => {
    setTrack(key);
    setMode(TRACKS[key].mode);
    setQuery('');
    setLevel('all');
    setTimeout(() => goTo('catalog'), 0);
  };
  const cycleMode = () => setMode((m) => MODE_IDS[(MODE_IDS.indexOf(m) + 1) % MODE_IDS.length]);
  const activeMode = MODES.find((m) => m.id === mode) || MODES[0];
  const activeTrack = TRACKS[activeMode.track];
  const hudShift = (x, y) => ({ transform: 'translate3d(calc(var(--px, 0) * ' + x + 'px), calc(var(--py, 0) * ' + y + 'px), 0)' });

  const btnPrimary = 'inline-flex min-h-11 items-center justify-center bg-lime px-5 font-mono text-sm font-semibold text-ink transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime motion-reduce:transition-none';
  const btnGhost = 'inline-flex min-h-11 items-center justify-center border border-line px-5 font-mono text-sm text-fg transition hover:border-lime focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime motion-reduce:transition-none';
  const pill = (on) => 'min-h-9 border px-3 font-mono text-xs transition motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-lime ' + (on ? 'border-lime bg-lime text-ink' : 'border-line text-fg-muted hover:border-lime hover:text-fg');

  return (
    <div className="min-h-screen bg-ink text-fg">
      {}
      <header className="sticky top-0 z-50 border-b border-line bg-ink/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link to="/" className="flex items-center gap-2.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-lime">
            <BrandLogo size={34} />
            <span className="font-sans text-lg font-extrabold tracking-tight text-fg sm:text-xl">
              Hohe<span className="text-lime">Stack</span>
            </span>
          </Link>
          <nav aria-label="Sections" className="hidden items-center gap-7 lg:flex">
            {NAV.map(([label, id]) => (
              <a key={id} href={'#' + id} onClick={(e) => { e.preventDefault(); goTo(id); }} className="font-mono text-sm text-fg-muted transition hover:text-fg motion-reduce:transition-none">
                {label}
              </a>
            ))}
            <Link to="/courses" className="font-mono text-sm text-fg-muted transition hover:text-lime">
              Full Catalog
            </Link>
          </nav>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button onClick={toggleTheme} className="min-h-9 rounded-lg border border-line px-2.5 font-mono text-xs text-fg-muted transition hover:border-lime hover:text-fg sm:min-h-10 sm:px-3" aria-label={'Switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' theme'}>
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
            {user ? (
              <>
                <Link to={roleHome(user.role)} className={btnPrimary + ' min-h-9 rounded-lg px-3 text-xs sm:min-h-10 sm:px-4 sm:text-sm'}>Dashboard</Link>
                <button onClick={logout} className={btnGhost + ' hidden min-h-10 rounded-lg px-4 sm:inline-flex'}>Log out</button>
              </>
            ) : (
              <>
                <Link to="/login" className={btnGhost + ' min-h-9 rounded-lg px-3 text-xs sm:min-h-10 sm:px-4 sm:text-sm'}>Log in</Link>
                <Link to="/register" className={btnPrimary + ' min-h-9 rounded-lg px-3 text-xs sm:min-h-10 sm:px-4 sm:text-sm'}>Start Free</Link>
              </>
            )}
          </div>
        </div>
        <nav aria-label="Sections" className="flex gap-2 overflow-x-auto border-t border-line px-4 py-2 lg:hidden">
          {NAV.map(([label, id]) => (
            <a key={id} href={'#' + id} onClick={(e) => { e.preventDefault(); goTo(id); }} className="shrink-0 rounded-md px-2.5 py-1 font-mono text-xs text-fg-muted hover:text-fg">{label}</a>
          ))}
          <Link to="/courses" className="shrink-0 rounded-md px-2.5 py-1 font-mono text-xs text-lime">Full Catalog</Link>
        </nav>
      </header>

      <main className="overflow-x-clip">
      {}
        <section id="architecture" ref={heroRef} className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-8 sm:px-8 sm:py-12 lg:grid-cols-[1fr_1.15fr] lg:gap-12 lg:py-16">
          <motion.div
            style={{ y: textY }}
            onMouseEnter={() => setHeroPaused(true)}
            onMouseLeave={() => setHeroPaused(false)}
            className="min-w-0 max-w-xl"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeMode.id}
                initial={reduce ? { opacity: 0 } : { opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, x: -24 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              >
                <span className="inline-flex items-center gap-2 rounded-full border border-lime/30 bg-lime/10 px-3 py-1 font-mono text-[11px] font-medium tracking-wider text-lime uppercase">
                  <span className="h-1.5 w-1.5 rounded-full bg-lime" />
                  {activeMode.eyebrow}
                </span>
                <h1 className="mt-5 font-sans text-3xl font-extrabold leading-[1.08] tracking-tight text-fg sm:text-5xl lg:text-[3.5rem]">
                  {activeMode.titlePrefix}
                  <span className="text-lime">{activeMode.titleAccent}</span>
                  {activeMode.titleSuffix}
                </h1>
                <p className="mt-5 text-sm leading-relaxed text-fg-muted sm:text-base lg:text-lg">
                  {activeMode.summary}
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="mt-5 flex items-center gap-2" aria-label="Hero slide indicators">
              {MODES.map((m) => {
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-label={'Show ' + m.label}
                    aria-pressed={active}
                    onClick={() => { setMode(m.id); setHeroPaused(true); }}
                    className={'h-1.5 rounded-full transition-all duration-500 ' + (active ? 'w-10 bg-lime' : 'w-3 bg-line hover:bg-fg-muted')}
                  />
                );
              })}
            </div>

            <form
              role="search"
              onSubmit={(e) => { e.preventDefault(); setTrack('all'); goTo('catalog'); }}
              className="mt-6 flex flex-col gap-2 sm:flex-row sm:gap-0 sm:rounded-xl sm:border sm:border-line sm:bg-ink-2 sm:focus-within:border-lime"
            >
              <label htmlFor="hero-search" className="sr-only">Search courses</label>
              <input
                id="hero-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search React, Python, RAG, Flutter..."
                className="min-h-12 w-full rounded-xl border border-line bg-ink-2 px-4 font-mono text-sm text-fg outline-none placeholder:text-fg-muted focus:border-lime sm:rounded-none sm:border-0 sm:bg-transparent"
              />
              <button type="submit" className="min-h-12 shrink-0 rounded-xl bg-lime px-6 font-mono text-sm font-semibold text-ink transition hover:opacity-90 sm:rounded-l-none sm:rounded-r-[11px]">
                Search
              </button>
            </form>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <button onClick={() => selectTrack(activeMode.track)} className={btnPrimary + ' rounded-xl'}>{activeMode.cta}</button>
              <button onClick={() => goTo('sandbox')} className={btnGhost + ' rounded-xl'}>Try Live Sandbox</button>
            </div>
          </motion.div>

          <div
            className="min-w-0"
            onMouseEnter={() => setHeroPaused(true)}
            onMouseLeave={() => setHeroPaused(false)}
            onPointerDown={() => setHeroPaused(true)}
          >
            <HeroStage mode={mode} theme={theme} reduce={reduce} scrollRef={scrollRef} onCycle={cycleMode}>
              <motion.div
                key={'track-' + mode}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute left-3 top-3 max-w-[210px] rounded-xl border border-line bg-ink/85 p-3 shadow-lg backdrop-blur-md sm:left-5 sm:top-5 sm:max-w-[230px] sm:p-3.5"
                style={hudShift(-10, -8)}
              >
                <p className="font-mono text-[10px] tracking-wider text-fg-muted uppercase">Active Track</p>
                <p className="mt-0.5 font-sans text-base font-bold text-fg sm:text-lg">{activeTrack.name}</p>
                <p className="mt-1 font-mono text-xs font-medium text-lime">{counts[activeMode.track] || 0} courses · {activeMode.stat}</p>
              </motion.div>
              <motion.div
                key={'hud-' + mode}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute right-5 top-1/2 hidden w-56 -translate-y-1/2 rounded-xl border border-line bg-ink/85 p-3.5 shadow-lg backdrop-blur-md md:block"
                style={hudShift(12, 6)}
              >
                <p className="font-mono text-[10px] tracking-wider text-fg-muted uppercase">What You Build</p>
                <ul className="mt-2 space-y-1.5">
                  {activeMode.hud.map((l) => (
                    <li key={l} className="flex items-center gap-2 font-mono text-xs text-fg">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-lime" />
                      <span className="truncate">{l}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
              <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center gap-1.5 sm:bottom-5 sm:left-5 sm:right-5 sm:gap-2" data-nodrag>
                <div role="group" aria-label="3D view" className="flex flex-wrap gap-1.5 sm:gap-2">
                  {MODES.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => { setMode(m.id); setHeroPaused(true); }}
                      aria-pressed={mode === m.id}
                      className={pill(mode === m.id) + ' rounded-lg'}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <span className="ml-auto hidden font-mono text-[11px] text-fg-muted sm:inline">Drag to orbit · Auto-cycles</span>
              </div>
            </HeroStage>
          </div>
        </section>

        {/* Tracks */}
        <section id="tracks" className="mx-auto max-w-7xl scroll-mt-28 px-4 py-16 sm:px-8">
          <RevealSection>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-xl">
                <p className="font-mono text-xs tracking-wider text-lime uppercase">Learning Paths</p>
                <h2 className="mt-2 font-sans text-2xl font-extrabold tracking-tight text-fg sm:text-4xl">
                  Four tracks, one hands on loop
                </h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-fg-muted">
                Select any track to filter the curriculum below and launch interactive labs.
              </p>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-2">
              {TRACK_ORDER.map((key, i) => {
                const t = TRACKS[key];
                const on = track === key;
                const icons = [
                  <path key="web" strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h10" />,
                  <path key="ai" strokeLinecap="round" strokeLinejoin="round" d="M12 3v3m0 12v3m9-9h-3M6 12H3m15.36-6.36-2.12 2.12M7.76 16.24l-2.12 2.12m12.72 0-2.12-2.12M7.76 7.76 5.64 5.64" />,
                  <path key="mob" strokeLinecap="round" strokeLinejoin="round" d="M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm5 14h.01" />,
                  <path key="kid" strokeLinecap="round" strokeLinejoin="round" d="M12 3 4 7v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V7l-8-4z" />,
                ];
                return (
                  <TiltCard3D key={key} className="min-w-0">
                    <button
                      onClick={() => selectTrack(key)}
                      aria-pressed={on}
                      className={
                        'group relative flex h-full w-full flex-col justify-between gap-6 rounded-2xl border bg-ink-2 p-6 text-left transition duration-300 sm:p-7 ' +
                        (on ? 'border-lime shadow-[0_0_0_1px_var(--lime)]' : 'border-line hover:border-lime/70')
                      }
                    >
                      <div>
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-lime/30 bg-lime/10 text-lime">
                              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                                {icons[i]}
                              </svg>
                            </span>
                            <div>
                              <span className="block font-mono text-[11px] tracking-wider text-fg-muted uppercase">
                                0{i + 1} · {t.tag}
                              </span>
                              <h3 className="font-sans text-xl font-extrabold tracking-tight text-fg sm:text-2xl">
                                {t.name}
                              </h3>
                            </div>
                          </div>
                          <span className="shrink-0 rounded-full border border-lime/30 bg-lime/10 px-3 py-1 font-mono text-xs font-semibold text-lime">
                            {counts[key] || 0} courses
                          </span>
                        </div>

                        <p className="mt-4 text-sm leading-relaxed text-fg-muted">
                          {t.blurb}
                        </p>

                        {t.highlights && (
                          <div className="mt-4 flex flex-wrap gap-2">
                            {t.highlights.map((item) => (
                              <span key={item} className="inline-flex items-center gap-1.5 rounded-lg border border-lime/30 bg-ink px-2.5 py-1 font-mono text-[11px] font-medium text-fg">
                                <span className="h-1.5 w-1.5 rounded-full bg-lime" />
                                {item}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="space-y-4 border-t border-line pt-4">
                        <div className="flex flex-wrap gap-1.5">
                          {t.stack.map((tech) => (
                            <span
                              key={tech}
                              className="rounded-md border border-line bg-ink px-2.5 py-1 font-mono text-[11px] text-fg-muted transition group-hover:border-line/80 group-hover:text-fg"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                        <div className="flex items-center justify-between font-mono text-xs">
                          <span className="text-fg-muted">Includes sandbox labs &amp; certificate</span>
                          <span className="font-semibold text-lime transition-transform group-hover:translate-x-1">
                            View courses →
                          </span>
                        </div>
                      </div>
                    </button>
                  </TiltCard3D>
                );
              })}
            </div>
          </RevealSection>
        </section>

        {}
        <section id="catalog" className="mx-auto max-w-7xl scroll-mt-28 px-5 py-16 sm:px-8">
        <h2 className="font-sans text-2xl font-extrabold tracking-tight text-fg sm:text-4xl">Curriculum</h2>
          <div className="mt-8 grid gap-4 border border-line bg-ink-2 p-4 sm:p-5">
            <div>
              <label htmlFor="catalog-search" className="sr-only">Filter courses</label>
              <input
                id="catalog-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter by title, topic or instructor"
                className="min-h-11 w-full border border-line bg-ink px-4 font-mono text-sm text-fg outline-none placeholder:text-fg-muted focus:border-lime"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0" role="group" aria-label="Track">
              <button onClick={() => setTrack('all')} aria-pressed={track === 'all'} className={pill(track === 'all') + ' shrink-0 rounded-lg'}>All tracks</button>
              {TRACK_ORDER.map((k) => (
                <button key={k} onClick={() => setTrack(k)} aria-pressed={track === k} className={pill(track === k) + ' shrink-0 rounded-lg'}>{TRACKS[k].name} ({counts[k] || 0})</button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Difficulty">
              {LEVELS.map((l) => (
                <button key={l} onClick={() => setLevel(l)} aria-pressed={level === l} className={pill(level === l) + ' rounded-lg'}>{l === 'all' ? 'Any level' : l[0].toUpperCase() + l.slice(1)}</button>
              ))}
              <span className="w-full font-mono text-xs text-fg-muted sm:ml-auto sm:w-auto" aria-live="polite">{status === 'ready' ? filtered.length + ' of ' + courses.length + ' courses' : ''}</span>
            </div>
          </div>

          {status === 'loading' && (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true">
              {Array.from({ length: 8 }, (_, i) => <div key={i} className="h-72 animate-pulse border border-line bg-ink-2 motion-reduce:animate-none" />)}
            </div>
          )}
          {status === 'error' && (
            <div className="mt-6 border border-line bg-ink-2 p-8 text-center" role="alert">
              <p className="text-fg">The course list didn't load. Check that the API is running, then try again.</p>
              <button onClick={() => setReloadKey((k) => k + 1)} className={btnPrimary + ' mt-4'}>Reload courses</button>
            </div>
          )}
          {status === 'ready' && filtered.length === 0 && (
            <div className="mt-6 border border-line bg-ink-2 p-8 text-center">
              <p className="text-fg">No courses match these filters.</p>
              <button onClick={() => { setQuery(''); setTrack('all'); setLevel('all'); }} className={btnGhost + ' mt-4'}>Clear filters</button>
            </div>
          )}
          {status === 'ready' && filtered.length > 0 && (
            <StaggerGrid key={track + level + query} className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {filtered.map((c) => (
                <StaggerItem key={c.slug || c.id}>
                  <button
                    type="button"
                    onClick={() => navigate('/courses/' + c.slug)}
                    className="group flex h-full w-full flex-col overflow-hidden border border-line bg-ink-2 text-left transition hover:border-lime focus-visible:outline focus-visible:outline-2 focus-visible:outline-lime motion-reduce:transition-none"
                  >
                                        <div className="flex aspect-[16/9] w-full items-center justify-center overflow-hidden border-b border-line bg-ink">
                      <div className="transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none">
                        <CourseThumbnail slug={c.slug} title={c.title} variant="badge" />
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col gap-3 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="border border-line px-2 py-0.5 font-mono text-[11px] text-fg">{c.difficulty}</span>
                        {c.is_featured ? <span className="bg-lime px-2 py-0.5 font-mono text-[11px] font-semibold text-ink">Featured</span> : <span className="truncate font-mono text-[11px] text-fg-muted">{c.category_name}</span>}
                      </div>
                      <h3 className="font-sans text-base font-bold leading-snug tracking-tight text-fg sm:text-lg">{c.title}</h3>
                      <p className="line-clamp-2 text-sm text-fg-muted">{c.short_description}</p>
                      <div className="mt-auto flex items-center justify-between border-t border-line pt-3 font-mono text-xs text-fg-muted">
                        <span>{c.lesson_count || 0} lessons</span>
                        <span>{fmtDuration(c.estimated_duration_minutes)}</span>
                      </div>
                    </div>
                  </button>
                </StaggerItem>
              ))}
            </StaggerGrid>
          )}
        </section>

        {}
        <section id="sandbox" className="mx-auto max-w-7xl scroll-mt-28 px-5 py-16 sm:px-8">
          <div className="mb-8 max-w-2xl">
          <h2 className="font-sans text-2xl font-extrabold tracking-tight text-fg sm:text-4xl">Live Lab</h2>
            <p className="mt-3 text-fg-muted">Write code and run it right here, no account needed. HTML previews in a locked iframe. JavaScript and Python run in an isolated worker that stops after 3 seconds.</p>
          </div>
          <LiveLab />
        </section>

        {}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-12">
            <div className="min-w-0">
            <h2 className="font-sans text-2xl font-extrabold tracking-tight text-fg sm:text-4xl">The loop every lesson follows</h2>
              <ol className="mt-8 border-t border-line">
                {STAGES.map(([n, title, text]) => (
                  <li key={n} className="grid grid-cols-[2.25rem_1fr] gap-3 border-b border-line py-4 sm:grid-cols-[3rem_1fr] sm:gap-4 sm:py-5">
                    <span className="font-mono text-sm font-semibold text-lime">{n}</span>
                    <div className="min-w-0">
                      <h3 className="font-sans text-lg font-bold tracking-tight text-fg sm:text-xl">{title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-fg-muted">{text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <RevealSection>
              <TiltCard3D className="mx-auto w-full max-w-lg">
              <Link to="/courses" aria-label="Browse courses to earn a HoheStack certificate" className="block rounded-2xl border border-lime bg-ink-2 p-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime sm:p-8">
              <div className="flex items-center gap-2.5">
                    <BrandLogo size={36} />
                    <span className="font-sans text-lg font-extrabold tracking-tight text-fg">
                      Hohe<span className="text-lime">Stack</span>
                    </span>
                  </div>
                  <p className="mt-6 font-mono text-xs text-fg-muted sm:mt-8">Certificate of completion</p>
                  <p className="mt-1.5 font-sans text-2xl font-extrabold tracking-tight text-fg sm:text-3xl">Your Name</p>
                  <p className="mt-2.5 text-sm text-fg-muted">has completed every lesson, exercise and quiz in</p>
                  <p className="mt-1 font-sans text-lg font-bold tracking-tight text-lime sm:text-xl">Full-Stack Web Engineering</p>
                  <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-line pt-4 sm:mt-8 sm:pt-5">
                    <div className="font-mono text-[11px] leading-5 text-fg-muted">
                      <p>Credential ID HS-XXXX-0000</p>
                      <p>Scan to verify on hohestack</p>
                    </div>
                    <QrMark />
                  </div>
                </Link>
              </TiltCard3D>
            </RevealSection>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-ink-2/50">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-5 py-8 font-mono text-xs text-fg-muted sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-center gap-2.5">
            <BrandLogo size={24} />
            <span>HoheStack {new Date().getFullYear()} · Interactive Coding Platform</span>
          </div>
          <div className="flex flex-wrap gap-6">
            <Link to="/courses" className="hover:text-lime">All Courses</Link>
            <a href="#sandbox" onClick={(e) => { e.preventDefault(); goTo('sandbox'); }} className="hover:text-lime">Live Sandbox</a>
            {user ? (
              <Link to={roleHome(user.role)} className="hover:text-lime">My Dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="hover:text-lime">Log In</Link>
                <Link to="/register" className="hover:text-lime">Create Account</Link>
              </>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}