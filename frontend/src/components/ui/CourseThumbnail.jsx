const META = {
  html: { bg: '#E44D26', fg: '#FFFFFF', tag: 'HTML5' },
  css: { bg: '#1572B6', fg: '#FFFFFF', tag: 'CSS3' },
  javascript: { bg: '#F7DF1E', fg: '#111827', tag: 'JS' },
  'react-js': { bg: '#0B192C', fg: '#61DAFB', tag: 'React' },
  'node-js': { bg: '#339933', fg: '#FFFFFF', tag: 'Node.js' },
  'express-js': { bg: '#1E293B', fg: '#FFFFFF', tag: 'Express' },
  mysql: { bg: '#00618A', fg: '#F29111', tag: 'MySQL' },
  mongodb: { bg: '#00684A', fg: '#00ED64', tag: 'MongoDB' },
  postgresql: { bg: '#336791', fg: '#FFFFFF', tag: 'PostgreSQL' },
  python: { bg: '#306998', fg: '#FFD43B', tag: 'Python' },
  'git-github-linux-apis': { bg: '#18181B', fg: '#F05032', tag: 'Git & Linux' },
  'python-fastapi': { bg: '#009688', fg: '#FFFFFF', tag: 'FastAPI' },
  'ai-ml-fundamentals': { bg: '#4338CA', fg: '#E0E7FF', tag: 'AI & ML' },
  'llms-prompt-engineering': { bg: '#6D28D9', fg: '#F3E8FF', tag: 'LLMs' },
  'llm-apis-hugging-face': { bg: '#B45309', fg: '#FEF3C7', tag: 'LLM APIs' },
  'embeddings-vector-db': { bg: '#0F766E', fg: '#CCFBF1', tag: 'Vectors' },
  'rag-development': { bg: '#1D4ED8', fg: '#DBEAFE', tag: 'RAG' },
  'ai-agents-langgraph': { bg: '#7E22CE', fg: '#F3E8FF', tag: 'LangGraph' },
  'docker-cloud-deployment': { bg: '#0284C7', fg: '#FFFFFF', tag: 'Docker' },
  'react-native-expo': { bg: '#0F172A', fg: '#38BDF8', tag: 'React Native' },
  'flutter-dart': { bg: '#02569B', fg: '#54C5F8', tag: 'Flutter' },
  'kotlin-jetpack-compose': { bg: '#7F52FF', fg: '#FFFFFF', tag: 'Kotlin' },
  'kids-logic-coding': { bg: '#EA580C', fg: '#FFF7ED', tag: 'Kids Logic' },
  'kids-web-creator': { bg: '#DB2777', fg: '#FDF2F8', tag: 'Kids Web' },
  'kids-python-game-lab': { bg: '#16A34A', fg: '#F0FDF4', tag: 'Kids Python' },
};

function BrandMark({ slug }) {
  switch (slug) {
    case 'html':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11" aria-hidden="true">
          <path d="M12 8h40l-3.6 40.5L32 54l-16.4-5.5L12 8z" fill="#E44D26" />
          <path d="M32 12v38.2l13.2-4.4L48 12H32z" fill="#F16529" />
          <path d="M21 21h22l-.6 6H27.5l.5 6h13.8l-1.2 13L32 48.8 23.4 46l-.6-7h5.8l.3 3.2 3.1.9 3.1-.9.4-4.2H22.2L21 21z" fill="#FFF" />
        </svg>
      );
    case 'css':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11" aria-hidden="true">
          <path d="M12 8h40l-3.6 40.5L32 54l-16.4-5.5L12 8z" fill="#1572B6" />
          <path d="M32 12v38.2l13.2-4.4L48 12H32z" fill="#33A9DC" />
          <path d="M21 21h22l-.6 6H32v5h9.8l-1.1 13L32 48.8 23.3 45l-.6-7h5.8l.3 3.2 3.2.9 3.2-.9.4-4.2H22.5l.5-5h9V27H21.6L21 21z" fill="#FFF" />
        </svg>
      );
    case 'javascript':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11" aria-hidden="true">
          <rect x="8" y="8" width="48" height="48" rx="8" fill="#F7DF1E" />
          <path d="M27 30v14c0 4-2.3 6-6 6-2.7 0-4.6-1.3-5.6-3.2l4-2.4c.5.9 1.1 1.5 2.1 1.5 1.1 0 1.8-.5 1.8-2.2V30H27zm15.8 4.4c-.8-1.4-1.8-2-3.3-2-1.5 0-2.4.7-2.4 1.7 0 1.2.8 1.7 2.8 2.5l1.1.5c3.5 1.5 5.4 3.1 5.4 6.6 0 3.8-3 6.3-7.4 6.3-4.2 0-6.8-2-8.1-4.6l3.9-2.3c.8 1.6 2 2.7 4 2.7 1.7 0 2.9-.8 2.9-2.1 0-1.4-.9-1.9-3.2-2.9l-1.1-.5c-3.1-1.3-5-3-5-6.4 0-3.5 2.7-6.1 6.9-6.1 3 0 5.1 1 6.6 3.7l-3.1 2.9z" fill="#111827" />
        </svg>
      );
    case 'react-js':
    case 'react-native-expo':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11" aria-hidden="true">
          <circle cx="32" cy="32" r="4.2" fill="#61DAFB" />
          <ellipse cx="32" cy="32" rx="22" ry="8.5" fill="none" stroke="#61DAFB" strokeWidth="2.4" />
          <ellipse cx="32" cy="32" rx="22" ry="8.5" transform="rotate(60 32 32)" fill="none" stroke="#61DAFB" strokeWidth="2.4" />
          <ellipse cx="32" cy="32" rx="22" ry="8.5" transform="rotate(120 32 32)" fill="none" stroke="#61DAFB" strokeWidth="2.4" />
        </svg>
      );
    case 'node-js':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11" aria-hidden="true">
          <polygon points="32,6 55,19 55,45 32,58 9,45 9,19" fill="#339933" />
          <path d="M25 40V24l14 16V24" fill="none" stroke="#FFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'express-js':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11" aria-hidden="true">
          <rect x="8" y="8" width="48" height="48" rx="12" fill="#1E293B" />
          <text x="32" y="39" textAnchor="middle" fill="#FFF" fontSize="22" fontWeight="700" fontFamily="system-ui, sans-serif">ex</text>
        </svg>
      );
    case 'mongodb':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11" aria-hidden="true">
          <path d="M32 8c-9 11-13 20-13 28 0 8 5 14 12 16v4h2v-4c7-2 12-8 12-16 0-8-4-17-13-28z" fill="#00ED64" />
          <path d="M32 14v38" stroke="#00684A" strokeWidth="2" />
        </svg>
      );
    case 'python':
    case 'kids-python-game-lab':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11" aria-hidden="true">
          <path d="M31 10c-8 0-11 3.5-11 8v5h12v2H17c-4.5 0-8 3.2-8 8.5S12.5 42 17 42h4v-5c0-4 3.2-7 7.5-7h10c3.5 0 6-2.5 6-6v-6c0-4.5-3.5-8-13.5-8zm-5 4.5a2 2 0 110 4 2 2 0 010-4z" fill="#3776AB" />
          <path d="M33 54c8 0 11-3.5 11-8v-5H32v-2h15c4.5 0 8-3.2 8-8.5S51.5 22 47 22h-4v5c0 4-3.2 7-7.5 7h-10c-3.5 0-6 2.5-6 6v6c0 4.5 3.5 8 13.5 8zm5-4.5a2 2 0 110-4 2 2 0 010 4z" fill="#FFD43B" />
        </svg>
      );
    case 'git-github-linux-apis':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11" aria-hidden="true">
          <rect x="13" y="13" width="38" height="38" rx="8" transform="rotate(45 32 32)" fill="#F05032" />
          <circle cx="27" cy="25" r="3.2" fill="#FFF" />
          <circle cx="27" cy="39" r="3.2" fill="#FFF" />
          <circle cx="38" cy="32" r="3.2" fill="#FFF" />
          <path d="M27 25v14M27 25l11 7" stroke="#FFF" strokeWidth="2.8" />
        </svg>
      );
    case 'python-fastapi':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11" aria-hidden="true">
          <circle cx="32" cy="32" r="24" fill="#009688" />
          <path d="M34 15L20 35h11l-2 14 15-20H33l1-14z" fill="#FFF" />
        </svg>
      );
    case 'flutter-dart':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11" aria-hidden="true">
          <path d="M36 10L14 32l7 7 29-29H36z" fill="#54C5F8" />
          <path d="M36 30L24 42l12 12h14L38 42l12-12H36z" fill="#01579B" />
          <path d="M24 42l7-7 7 7-7 7-7-7z" fill="#29B6F6" />
        </svg>
      );
    case 'kotlin-jetpack-compose':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11" aria-hidden="true">
          <defs>
            <linearGradient id="ktGrad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#7F52FF" />
              <stop offset="100%" stopColor="#E44857" />
            </linearGradient>
          </defs>
          <path d="M12 12h40L32 32l20 20H12V12z" fill="url(#ktGrad)" />
        </svg>
      );
    case 'docker-cloud-deployment':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11" aria-hidden="true">
          <g fill="#2496ED">
            <rect x="16" y="25" width="6" height="5" rx="1" />
            <rect x="24" y="25" width="6" height="5" rx="1" />
            <rect x="32" y="25" width="6" height="5" rx="1" />
            <rect x="24" y="18" width="6" height="5" rx="1" />
            <rect x="32" y="18" width="6" height="5" rx="1" />
            <path d="M10 33h41c-1.8 11-9.5 17-22 17-11 0-19-6-19-17z" />
          </g>
        </svg>
      );
    default: {
      const m = META[slug] || { bg: '#1E293B', fg: '#C6F432', tag: 'CODE' };
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11" aria-hidden="true">
          <rect x="8" y="8" width="48" height="48" rx="12" fill={m.bg} />
          <text x="32" y="37" textAnchor="middle" fill={m.fg} fontSize="13" fontWeight="800" fontFamily="system-ui, sans-serif">
            {m.tag.slice(0, 6)}
          </text>
        </svg>
      );
    }
  }
}

export default function CourseThumbnail({ slug, title, variant = 'badge', className = '' }) {
  const m = META[slug] || { tag: title || 'Course' };

  if (variant === 'banner') {
    return (
      <div className={`flex items-center gap-5 rounded-2xl border border-line bg-ink-2 p-6 sm:p-8 ${className}`}>
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-line bg-ink">
          <BrandMark slug={slug} />
        </div>
        <div>
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-lime">{m.tag}</span>
          <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">{title}</h2>
        </div>
      </div>
    );
  }

  return (
    <div className={`inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-line bg-ink transition-transform duration-300 group-hover:scale-105 ${className}`}>
      <BrandMark slug={slug} />
    </div>
  );
}