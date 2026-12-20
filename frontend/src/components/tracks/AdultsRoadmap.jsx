const TRACKS = [
  {
    id: 'fullstack',
    category: 'full-stack-web-engineering',
    tag: 'Track 01 · Web Engineering',
    title: 'Zero to Full-Stack Developer',
    stages: ['1. Semantic HTML & CSS', '2. JavaScript & React.js', '3. Node, Express & Databases'],
    query: '',
    difficulty: 'all',
  },
  {
    id: 'ai',
    category: 'ai-engineering-cloud',
    tag: 'Track 02 · AI & Cloud Engineering',
    title: 'AI, RAG & Agents Engineer',
    stages: ['1. Python, Git & FastAPI', '2. LLMs, Embeddings & RAG', '3. LangGraph Agents & Docker'],
    query: '',
    difficulty: 'all',
  },
  {
    id: 'mobile',
    category: 'mobile-app-development',
    tag: 'Track 03 · Mobile Apps',
    title: 'Cross-Platform & Native Mobile',
    stages: ['1. React Native & Expo', '2. Flutter & Dart', '3. Kotlin & Jetpack Compose'],
    query: '',
    difficulty: 'all',
  },
];

export default function AdultsRoadmap({ onSelectTrack }) {
  return (
    <section
      aria-labelledby="adults-roadmap-heading"
      className="rounded-3xl border border-line bg-ink-2 p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-lime">
            Adults / Pro · Structured Career Roadmaps
          </p>
          <h2 id="adults-roadmap-heading" className="mt-2 font-display text-2xl font-semibold text-white sm:text-3xl">
            Follow a zero-to-advanced path
          </h2>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {TRACKS.map((track) => (
          <div
            key={track.id}
            className="flex flex-col justify-between rounded-2xl border border-line bg-ink p-5"
          >
            <div>
              <span className="text-xs font-medium text-lime">{track.tag}</span>
              <h3 className="mt-1.5 font-display text-xl text-white">{track.title}</h3>
              <ul className="mt-4 space-y-2 border-t border-line pt-3 text-xs text-white/70">
                {track.stages.map((stage) => (
                  <li key={stage} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-lime" />
                    <span>{stage}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => onSelectTrack?.({ category: track.category, q: track.query, difficulty: track.difficulty })}
              className="mt-5 w-full rounded-xl border border-line bg-ink-2 px-4 py-2.5 text-xs font-semibold text-white transition hover:border-lime hover:text-lime"
            >
              Filter courses in this track
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
